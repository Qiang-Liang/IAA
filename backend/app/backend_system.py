import requests
from flask import Flask, jsonify, request, Response, stream_with_context, send_from_directory
from flask_cors import CORS
from db_manager import db, MockCollection
from datetime import datetime, timedelta
import jwt
import bcrypt
import re
import pdfplumber
import json
import random
import string
import pytz
import os
import sys
import redis
import threading

# Add agent module path
# Agent location: project_root/agent/ instead of backend/app/agent/
# From backend/app/backend_system.py to ../../agent/
project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
agent_path = os.path.join(project_root, 'agent')
sys.path.insert(0, agent_path)

print(f"Agent Path: {agent_path}")

# Import agent runner
try:
    print("Loading AI Agent module (this may take a minute on first run)...")
    from langgraph_runner import run_agent  # type: ignore[import]
    AGENT_AVAILABLE = True
    print("AI Agent module loaded successfully")

    # Set up user info retrieval for UserInfoTool
    try:
        from tools.UserInfoTool import set_user_info_retriever  # type: ignore[import]

        def get_user_info_from_db(user_id: str):
            """Retrieve user info from database for UserInfoTool"""
            from backend.app.db_manager import db
            user_collection = db.find_user({"user_id": user_id})
            return user_collection

        set_user_info_retriever(get_user_info_from_db)
        print("UserInfoTool database retriever configured")
    except Exception as e:
        print(f"Warning: Could not configure UserInfoTool retriever: {e}")
    
    # Import user uploads index manager
    try:
        from user_uploads_index import get_user_index_manager
        print("[UserIndex] User uploads index manager imported successfully")
    except Exception as e:
        print(f"[UserIndex] Failed to import user uploads index manager: {e}")
        get_user_index_manager = None

except ImportError as e:
    AGENT_AVAILABLE = False
    get_user_index_manager = None
    print(f"AI Agent module failed to load: {e}")
    print(f"   Agent path: {agent_path}")
except Exception as e:
    AGENT_AVAILABLE = False
    print(f"AI Agent module crashed during initialization: {e}")
    print(f"   This is often caused by incompatible FAISS index or missing dependencies")
    import traceback
    traceback.print_exc()
    print("   System will run in fallback mode")

# Detect if running in Docker container
if os.path.exists('/app/frontend/dist'):
    # Docker environment - absolute path
    static_folder = '/app/frontend/dist'
else:
    # Local development - relative path
    static_folder = '../../frontend/dist'

app = Flask(__name__, static_folder=static_folder, static_url_path='')
CORS(app)

# ==================== Redis Setup ====================
# Initialize Redis for verification code storage
redis_host = os.getenv("REDIS_HOST", "redis")
redis_port = int(os.getenv("REDIS_PORT", 6379))
redis_db = int(os.getenv("REDIS_DB", 0))
try:
    redis_client = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=True)
    redis_client.ping()  # Test connection
    print(f"[Redis] Connected to Redis at {redis_host}:{redis_port} (db={redis_db})")
except Exception as e:
    print(f"[Redis] Warning: Could not connect to Redis: {e}")
    redis_client = None

# ==================== DB Setup - SQLite ====================
# Migrated from MongoDB to SQLite (fully localized)

user_collection = MockCollection('user', db)
program_list_collection = MockCollection('program_list', db)
courses_collection = MockCollection('courses_2023_2025', db)

# Helper class for dynamically creating program structure tables
class AcademicDB:
    """Simulates MongoDB's academic_db, supports dynamic collection creation"""
    def __init__(self, db_manager):
        self.db = db_manager
    
    def __getitem__(self, collection_name):
        """Dynamically get collection"""
        return MockCollection(collection_name, self.db)

academic_db = AcademicDB(db)

print("SQLite database connected successfully")
#######################################################

# API and KEY set up

SECRET_KEY = '9900_F12A_CAKE'  # set a secret env
EMAIL_API_KEY = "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"  # Brevo API Key 

# token set up
def generate_token(user_id):
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(hours=2)  # Set to expire in 2 hours
    }
    token = jwt.encode(payload, SECRET_KEY, algorithm='HS256')
    return token

def verify_token(token):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        return payload['user_id']
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def check_admin_permission(user_id, subject_code=None):
    """
    Check if user has permission to access/modify resources for a specific college
    
    Args:
        user_id: User ID to check
        subject_code: College/Subject code (e.g., 'COMP', 'MATH'). None means check general admin access
    
    Returns:
        tuple: (has_permission: bool, user_info: dict, error_msg: str)
    """
    user = user_collection.find_one({"user_id": user_id})
    
    if not user:
        return False, None, "User not found"
    
    # Allow both sadmin (super admin) and cadmin (college admin)
    user_type = user.get('userType')
    if user_type not in ['sadmin', 'cadmin']:
        return False, user, "User is not an admin"
    
    admin_role = user.get('admin_role')
    user_college = user.get('college')
    
    # Super admin (sadmin) has access to everything
    if user_type == 'sadmin' or admin_role == 'super_admin':
        return True, user, None
    
    # College admin - check college restriction
    if admin_role == 'college_admin':
        # If no subject_code specified, college admin has limited general access
        if subject_code is None:
            return True, user, None
        
        # Check if the subject_code matches user's college
        if user_college and user_college.upper() == subject_code.upper():
            return True, user, None
        else:
            return False, user, f"Access denied: You can only manage {user_college} files"
    
    # Default: no admin_role set, treat as super_admin for backward compatibility
    return True, user, None


# API Homepage
@app.route('/api', methods=['GET'])
def api_homepage():
    response = {
        "status": "working"
    }
    return jsonify(response),200

# Serve React app root
@app.route('/')
def serve_root():
    return send_from_directory(static_folder, 'index.html')

# Frontend routes - return index.html for client-side routing
@app.route('/cadmin/<path:subpath>')
def serve_cadmin(subpath):
    return send_from_directory(static_folder, 'index.html')

@app.route('/sadmin/<path:subpath>')
def serve_sadmin(subpath):
    return send_from_directory(static_folder, 'index.html')

# Serve static files (React app) - Put it last as a catch-all route
@app.route('/<path:path>')
def serve(path):
    # Check if it's a static file (in assets folder or specific files)
    if path.startswith('assets/') or path in ['vite.svg', 'course_sample.json', 'program_sample.json']:
        file_path = os.path.join(static_folder, path)
        if os.path.exists(file_path):
            return send_from_directory(static_folder, path)
    
    # For all other paths, return index.html for React Router
    return send_from_directory(static_folder, 'index.html')

# Get user list
@app.route('/users', methods=['GET'])
def get_users():
    page = max(int(request.args.get("page",1)),1)
    size = min(max(int(request.args.get("size",20)),1),100)
    
    # For SQLite: find() returns a list directly, apply pagination manually
    skip = (page - 1) * size
    all_users = user_collection.find({})
    
    user_list = []
    for user in all_users[skip:skip+size]:
        if 'password' in user:
            del user['password']
        user_list.append(user)

    users_list = {
        "page" : page,
        "size" : size,
        "user" : user_list
    }
    return jsonify(users_list),200

# Add a new acount
@app.route('/users', methods=['POST'])
def user_register():
    user_data = request.json
    print(user_data)

    # Check if the email address is registered
    existing_user = user_collection.find_one({
        "$or": [
            {"email": user_data.get("email")},
            {"accountName": user_data.get("accountName")}
        ]
    })
    if existing_user:
        return jsonify({"status": "error", "msg": "User already exists"}), 400


    # Email verification code verification (if provided)
    if user_data.get("emailCode"):
        email = user_data.get("email")
        email_code = user_data.get("emailCode")  # Verification code sent from the frontend

        # Verify email and verification code
        if not email or not email_code:
            return jsonify({"status": "error", "msg": "Missing email or code"}), 400

        # Try to get code from Redis first, then fallback to memory
        stored_code = None
        if redis_client:
            try:
                redis_key = f"email_code:{email}"
                stored_code = redis_client.get(redis_key)
            except Exception as e:
                print(f"[Redis] Error retrieving code: {e}, falling back to memory")
                cache = email_code_cache.get(email)
                if cache:
                    stored_code = cache["code"]
                    # Check expiry for memory cache
                    if cache.get("expires") and cache["expires"] < datetime.utcnow():
                        return jsonify({"status": "error", "msg": "Verification code expired"}), 400
        else:
            cache = email_code_cache.get(email)
            if cache:
                stored_code = cache["code"]
                # Check expiry for memory cache
                if cache.get("expires") and cache["expires"] < datetime.utcnow():
                    return jsonify({"status": "error", "msg": "Verification code expired"}), 400

        # Validate the code
        if not stored_code or stored_code != email_code:
            return jsonify({"status": "error", "msg": "Invalid or expired verification code"}), 400

        # After verification, delete the verification code to prevent repeated registration
        if redis_client:
            try:
                redis_key = f"email_code:{email}"
                redis_client.delete(redis_key)
            except Exception as e:
                print(f"[Redis] Error deleting code: {e}")
        if email in email_code_cache:
            del email_code_cache[email]
    
    # Remove emailCode from user_data before saving to database
    user_data.pop("emailCode", None)
    
    # Store password with encrypt
    user_data["password"] = bcrypt.hashpw(user_data["password"].encode(),bcrypt.gensalt())

    # Generate user ID: 99000000
    user_type = user_data["userType"]

    # Complete fields only for student users
    if user_type in ["Enrolled", "Prospective"]:
        # Autocomplete fields (default)
        user_data.setdefault("degree", "")
        user_data.setdefault("program", "")
        user_data.setdefault("enroll_year", "")
        user_data.setdefault("specialization", "")
        user_data.setdefault("courses", [])

        user_data.setdefault("academic_background", "")
        user_data.setdefault("interest", "")
        user_data.setdefault("career_aspirations", "")
        user_data.setdefault("favorite_program", [])

        user_data.setdefault("history", [])
    elif user_type == "cadmin":
        user_data.setdefault("course_log", [])
        user_data.setdefault("program_log", [])


    try: 
        # Find last user ID starting with 99 (SQLite version)
        last_user = db.find_last_user_by_pattern("^99")

        if last_user and "user_id" in last_user:
            last_id = int(last_user["user_id"])
            new_id = last_id + 1
        else:
            new_id = 99000000  

        user_data["user_id"] = str(new_id)
        user_data["created_at"] = datetime.now(pytz.timezone("Australia/Sydney")).isoformat()
        user_collection.insert_one(user_data)
        response = {
            "status": "Success",
            "user_id": user_data["user_id"]
        }
        return jsonify(response), 201
    except Exception as e:
        print(f"User registration error: {e}")
        return jsonify({"status": "error", "msg": str(e)}), 500


# Delete a user
@app.route('/users/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    user_id = str(user_id)
    delete_user = user_collection.find_one({"user_id": user_id})
    if delete_user is None:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404
   
    if delete_user.get("userType") == "sadmin":
        if user_collection.count_documents({"userType":"sadmin"})<=1:
            response = {
            "status": "error", 
            "msg": "Not able to delete the last admin"
        }
        return jsonify(response), 403
    
    user_collection.delete_one({"user_id": user_id})
    return '', 204  

# reset user password
@app.route('/users/<user_id>/reset-password', methods=['PATCH'])
def reset_password(user_id):
    # Encrypted default password
    default_password = "default123"
    hashed_password = bcrypt.hashpw(default_password.encode(), bcrypt.gensalt())

    result = user_collection.update_one(
        {"user_id": user_id},
        {"$set": {"password": hashed_password}, "$currentDate": {"update_at": True}}
    )

    if result.matched_count == 0:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404

    return jsonify({"status": "Success", "msg": "Password has been reset"}), 200


# Get current user information (via token)
@app.route('/users/me', methods=['GET'])
def get_current_user():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)

    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    user_info = user_collection.find_one({"user_id": user_id}, {"_id": 0})
    if user_info is None:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404

    # Remove sensitive fields
    user_info.pop('password', None)
    
    # Ensure admin_role and college are included for admin users
    if not user_info.get('admin_role') and user_info.get('userType') == 'cadmin':
        # Backward compatibility: treat old admins as super_admin
        user_info['admin_role'] = 'super_admin'

    return jsonify(user_info), 200


@app.route('/users/me', methods=['PUT'])
def update_current_user():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    patch = request.get_json(force=True, silent=True)
    
    if not patch:
        response = {
            "status": "error", 
            "msg": "No information being updated"
        }
        return jsonify(response), 400

    # Email verification code verification
    email = patch.get("email")
    email_code = patch.get("emailCode")
    if email_code:
        # Try to get code from Redis first, then fallback to memory
        stored_code = None
        if redis_client:
            try:
                redis_key = f"email_code:{email}"
                stored_code = redis_client.get(redis_key)
            except Exception as e:
                print(f"[Redis] Error retrieving code: {e}, falling back to memory")
                cache = email_code_cache.get(email)
                if cache:
                    stored_code = cache["code"]
                    # Check expiry for memory cache
                    if cache.get("expires") and cache["expires"] < datetime.utcnow():
                        return jsonify({"status": "error", "msg": "Verification code expired"}), 400
        else:
            cache = email_code_cache.get(email)
            if cache:
                stored_code = cache["code"]
                # Check expiry for memory cache
                if cache.get("expires") and cache["expires"] < datetime.utcnow():
                    return jsonify({"status": "error", "msg": "Verification code expired"}), 400
        
        # Validate the code
        if not stored_code or stored_code != email_code:
            return jsonify({"status": "error", "msg": "Invalid or expired verification code"}), 400
        
        # Delete the code after successful verification
        if redis_client:
            try:
                redis_key = f"email_code:{email}"
                redis_client.delete(redis_key)
            except Exception as e:
                print(f"[Redis] Error deleting code: {e}")
        if email in email_code_cache:
            del email_code_cache[email]
        
        del patch["emailCode"]

    # Encrypted password
    if patch.get("password"):
        patch["password"] = bcrypt.hashpw(patch["password"].encode(), bcrypt.gensalt())
    match = user_collection.update_one({"user_id": user_id},{"$set": patch, "$currentDate": {"update_at": True}})


    if match.matched_count == 0:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404

    return jsonify({"status": "Success"}), 200


# user profile update for course
@app.route('/course_profile_upload', methods=['POST'])
def student_courses_upload():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401
    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    if 'file' not in request.files:
        response = {
            "status": "error", 
            "msg": "No file uploaded"
        }
        return jsonify(response), 400
    file = request.files['file']
    
    # reading pdf
    text = ""  # all text recording
    # with pdfplumber.open("example.pdf") as pdf:   test sample
    with pdfplumber.open(file.stream) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            # print(page_text)  
            if page_text:
                text +=  page_text

    lines = text.splitlines()
    results = []
    transfered = []  # False
    new_course = set()

    for line in lines:
        line = line.strip()

        # credit transfer
       
        match = re.match(r"([A-Z]{4} \d{4})\s+.+?\s+(\d+\.\d{2})(?:\s+(\d+\.\d{2}))?(?:\s+(\d+|T))?", line)

        # course information format match
        if match:

            code, attempted, passed, mark = match.groups()
            code = code.replace(" ", "")
            if code not in new_course:
                new_course.add(code)
            if  mark != "T":  # float(attempted) == 0 or
                if passed is None:
                    state = "Enrolled"
                    pass_state = None

                elif float(attempted) == 0 or float(attempted) == float(passed):
                    state = "Taken"
                    pass_state = "Pass"
                else:
                    state = "Taken"
                    pass_state = "Failed"

                course = {
                    "code": code,
                    "status": state,
                    "grade": pass_state
                }
                results.append(course)
            elif mark == "T":
                if not passed:
                    state = "Taking"
                    pass_state = None
                elif float(attempted) == 0 or float(attempted) == float(passed):
                    state = "Taken"
                    pass_state = "Pass"
                else:
                    state = "Taken"
                    pass_state = "Failed"

                course = {
                    "code": code,
                    "status": state,
                    "grade": pass_state
                }
                results.append(course)
                transfered.append(code)
    
    user_info = user_collection.find_one({"user_id": user_id})
    saved_courses = user_info.get("courses",[])


    for saved_course in saved_courses:
        code_check = saved_course.get("code")
        if code_check not in new_course:
            results.append(saved_course)


    responese = {
        "results": results,
        "transfered": transfered
    }

    return jsonify(responese), 200
    


# Update user's fields
@app.route('/users/<user_id>', methods=['PUT'])
def update_user_by_admin(user_id):
    patch = request.json
    update_fields = {}

    if patch.get("accountName"):
        update_fields["accountName"] = patch["accountName"]
    if patch.get("userType"):
        update_fields["userType"] = patch["userType"]

    if not update_fields:
        return jsonify({"status": "error", "msg": "No valid fields to update"}), 400

    result = user_collection.update_one({"user_id": user_id}, {"$set": update_fields})

    if result.matched_count == 0:
        return jsonify({"status": "error", "msg": "User not found"}), 404

    return jsonify({"status": "success"}), 200


# User login
@app.route('/users/login', methods=['POST'])
def login():
    data = request.get_json(force =True)
    user_id_or_email = data.get("user_id") or data.get("email")
    input_password = data.get("password")
    
    if not input_password:
        return jsonify({"status": "error", "msg": "No password input"}), 404
    
    if not user_id_or_email:
        return jsonify({"status": "error", "msg": "User ID or Email required"}), 400
    
    input_password = input_password.encode()
    
    # Auto-detect if input is email or user_id
    if '@' in str(user_id_or_email):
        # It's an email
        user_info = user_collection.find_one({"email": user_id_or_email})
    else:
        # It's a user_id
        user_info = user_collection.find_one({"user_id": str(user_id_or_email)})

    # Check if user exists first
    if user_info is None:
        return jsonify({"status": "error", "msg": "User not found"}), 404

    saved_password = user_info["password"]

    # Handle password that might be stored as string or bytes
    if isinstance(saved_password, str):
        saved_password = saved_password.encode()

    # Try to verify the password
    try:
        password_valid = bcrypt.checkpw(input_password, saved_password)
    except (ValueError, Exception) as e:
        print(f"Password verification error for user {user_info.get('user_id', 'unknown')}: {e}")
        print(f"Password data type: {type(user_info['password'])}")
        print(f"Password value (truncated): {str(user_info['password'])[:50]}...")
        password_valid = False

    if password_valid:
        token = generate_token(user_info['user_id'])
        response = {
            "status": "Success",
            "token": token
        }
        return jsonify(response), 200
    
    else:
        return jsonify({"status": "error", "msg": "Wrong password"}), 401


@app.route("/chat", methods=['GET'])
def chat_welcome():
    
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)

    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401
    """
    user_id = "99000004"
    """
    user_info = user_collection.find_one({"user_id": user_id}, {"_id": 0})  
    if user_info is None:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404

    passed_conversation = None
    passed_conversation = user_info.get("history")
    
    # Debug: check history content
    print(f"[DEBUG] User history type: {type(passed_conversation)}")
    print(f"[DEBUG] User history content: {passed_conversation}")
    print(f"[DEBUG] History is truthy: {bool(passed_conversation)}")
    
    if passed_conversation:
        response = {"start_information":"recall"}
    else:
        response = {"start_information":"welcome"}

    print(response)

    return jsonify(response), 200

@app.route("/chat_recall", methods=['GET'])
def chat_recall():

    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error",
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)

    if not user_id:
        response = {
            "status": "error",
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    """
    user_id = "99000004"
    """
    user_info = user_collection.find_one({"user_id": user_id},{"history":{"$slice": -1}})
    user_history = user_info.get("history",[])[0] if user_info else None
    #user_history = user_info.get("history",[]) # check

    response = {
        "status": "Success",
        "user_history": user_history
    }
    print(response)

    return jsonify(response), 200


@app.route("/chat/new", methods=['DELETE', 'POST'])
def chat_new():
    """Clear chat history and start a new chat session

    This clears:
    1. SQL database history
    2. Redis ShortMemory (RedisChatMessageHistory)
    """
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error",
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)

    if not user_id:
        response = {
            "status": "error",
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    # Get optional conversation_id from query params or body
    data = request.json if request.json else {}
    conversation_id = request.args.get('conversation_id') or data.get('conversation_id')

    try:
        # Import ShortMemory to clear Redis chat history
        sys.path.insert(0, agent_path)
        from memory.RedisMemory import ShortMemory

        import redis
        redis_host = os.getenv("REDIS_HOST", "localhost")
        redis_port = int(os.getenv("REDIS_PORT", 6379))
        redis_db = int(os.getenv("REDIS_DB", 0))
        redis_client = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=False)

        if conversation_id:
            # Clear specific conversation from SQL
            result = user_collection.update_one(
                {"user_id": user_id},
                {"$pull": {"history": {"conversation_id": conversation_id}}}
            )

            # Clear specific conversation from Redis using ShortMemory
            short_memory = ShortMemory(session_id=conversation_id)
            short_memory.clear_history()

            print(f"[CHAT NEW] Cleared conversation {conversation_id} for user {user_id}")
            msg = f"Conversation {conversation_id} cleared successfully"
            new_conversation_id = user_id  # Start fresh with user_id
        else:
            # Clear all conversations from SQL
            result = user_collection.update_one(
                {"user_id": user_id},
                {"$set": {"history": []}}
            )

            # Clear the default user conversation from Redis
            default_conversation_id = user_id
            short_memory = ShortMemory(session_id=default_conversation_id)
            short_memory.clear_history()

            # Also clear any other Redis keys for this user
            # RedisChatMessageHistory uses keys with pattern like "message_store:*"
            patterns = [f"*{user_id}*", f"message_store:{user_id}"]
            deleted_count = 0
            for pattern in patterns:
                keys = redis_client.keys(pattern)
                if keys:
                    redis_client.delete(*keys)
                    deleted_count += len(keys)

            if deleted_count > 0:
                print(f"[CHAT NEW] Deleted {deleted_count} additional Redis keys")

            print(f"[CHAT NEW] Cleared all conversations for user {user_id}")
            msg = "All chat history cleared successfully. Starting new chat."
            new_conversation_id = user_id

        if result.matched_count == 0:
            return jsonify({"status": "error", "msg": "User not found"}), 404

        return jsonify({
            "status": "success",
            "msg": msg,
            "conversation_id": new_conversation_id
        }), 200

    except Exception as e:
        print(f"[CHAT NEW ERROR] {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "status": "error",
            "msg": f"Failed to clear chat history: {str(e)}"
        }), 500


@app.route("/chat/clear-all", methods=['POST', 'DELETE'])
def clear_all_chat_history():
    """Clear all chat history including SQL, Redis short memory, and profile cache

    This is a comprehensive cleanup that clears:
    1. SQL database chat history
    2. Redis short-term memory (RedisChatMessageHistory)
    3. Redis user profile cache
    """
    print(f"\n{'='*60}")
    print(f"[CLEAR ALL] ⚡ Endpoint called: /chat/clear-all")
    print(f"{'='*60}")

    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        print(f"[CLEAR ALL] ❌ Missing or invalid authorization header")
        return jsonify({
            "status": "error",
            "msg": "Missing or invalid token"
        }), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)

    if not user_id:
        print(f"[CLEAR ALL] ❌ Invalid or expired token")
        return jsonify({
            "status": "error",
            "msg": "Invalid or expired token"
        }), 401

    print(f"[CLEAR ALL] 👤 User ID: {user_id}")

    try:
        # Import memory classes
        sys.path.insert(0, agent_path)
        from memory.RedisMemory import ShortMemory, UserProfileMemory

        import redis
        redis_host = os.getenv("REDIS_HOST", "localhost")
        redis_port = int(os.getenv("REDIS_PORT", 6379))
        redis_db = int(os.getenv("REDIS_DB", 0))
        print(f"[CLEAR ALL] 🔌 Connecting to Redis at {redis_host}:{redis_port} (db={redis_db})")
        redis_client = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=False)

        # 1. Clear SQL database history
        print(f"[CLEAR ALL] 📊 Step 1/3: Clearing SQL database history...")
        result = user_collection.update_one(
            {"user_id": user_id},
            {"$set": {"history": []}}
        )

        if result.matched_count == 0:
            print(f"[CLEAR ALL] ❌ User {user_id} not found in database")
            return jsonify({"status": "error", "msg": "User not found"}), 404

        print(f"[CLEAR ALL] ✅ Step 1/3: SQL history cleared (matched={result.matched_count}, modified={result.modified_count})")

        # 2. Clear Redis short-term memory
        print(f"[CLEAR ALL] 🔴 Step 2/3: Clearing Redis short-term memory...")
        default_conversation_id = user_id
        short_memory = ShortMemory(session_id=default_conversation_id)
        short_memory.clear_history()
        print(f"[CLEAR ALL]   - ShortMemory.clear_history() called for session: {default_conversation_id}")

        # Clear all Redis keys related to this user
        patterns = [f"*{user_id}*", f"message_store:{user_id}"]
        deleted_count = 0
        for pattern in patterns:
            keys = redis_client.keys(pattern)
            if keys:
                print(f"[CLEAR ALL]   - Found {len(keys)} keys matching pattern '{pattern}'")
                for key in keys:
                    key_str = key.decode('utf-8') if isinstance(key, bytes) else key
                    print(f"[CLEAR ALL]   - Deleting key: {key_str}")
                redis_client.delete(*keys)
                deleted_count += len(keys)

        print(f"[CLEAR ALL] ✅ Step 2/3: Redis short memory cleared ({deleted_count} keys deleted)")

        # 3. Clear Redis user profile cache
        print(f"[CLEAR ALL] 👤 Step 3/3: Clearing Redis profile cache...")
        user_profile_mem = UserProfileMemory(user_id=user_id)
        user_profile_mem.clear_user_info()
        print(f"[CLEAR ALL] ✅ Step 3/3: Redis profile cache cleared")

        print(f"\n{'='*60}")
        print(f"[CLEAR ALL] ✅ ALL OPERATIONS COMPLETED SUCCESSFULLY")
        print(f"{'='*60}\n")

        return jsonify({
            "status": "success",
            "msg": "All chat history and memory cleared successfully",
            "conversation_id": user_id,
            "details": {
                "sql_cleared": True,
                "redis_keys_deleted": deleted_count,
                "profile_cache_cleared": True
            }
        }), 200

    except Exception as e:
        print(f"\n{'='*60}")
        print(f"[CLEAR ALL] ❌ ERROR OCCURRED")
        print(f"[CLEAR ALL] Error: {e}")
        print(f"{'='*60}")
        import traceback
        traceback.print_exc()
        print(f"{'='*60}\n")
        return jsonify({
            "status": "error",
            "msg": f"Failed to clear all chat history: {str(e)}"
        }), 500


    

@app.route("/chat", methods=["POST"])
def chat_ai():
    """AI chat interface - using local LangGraph Agent"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error",
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error",
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    user_input = request.json.get("message")
    if not user_input:
        response = {
            "status": "error",
            "msg": "Missing 'message' in request body"
        }
        return jsonify(response), 400

    # Check if Agent is available
    if not AGENT_AVAILABLE:
        return jsonify({
            "status": "error",
            "msg": "AI Agent module is not available"
        }), 503

    user_info = user_collection.find_one({"user_id": user_id})
    if not user_info:
        return jsonify({"status": "error", "msg": "User not found"}), 404
    
    # Handle empty conversation_id string
    conversation_id = request.json.get("conversation_id") or user_id

    # Only send user info on first query of the session (not in query anymore)
    # The agent will use UserInfoTool to retrieve user information when needed

    try:
        # Call LangGraph Agent with just the user query (no user info in context)
        print(f"Calling Agent - User: {user_id}, Query: {user_input[:50]}...")
        result = run_agent(query=user_input, session_id=conversation_id, user_id=user_id)

        # Extract answer from agent result
        model_answer = result.get("output", "Sorry, I cannot answer this question right now.")
        suggest_questions = result.get("suggest_question", [])

        print(f"Agent response success (length: {len(model_answer)})")

        # Save chat history to database
        add_history = user_collection.update_one(
            {
                "user_id": user_id,
                "history.conversation_id": conversation_id
            },
            {
                "$push": {
                    "history.$.details": {
                        "user": user_input,
                        "model": model_answer
                    }
                }
            }
        )

        # If no existing session found, create new session
        if add_history.modified_count == 0:
            user_collection.update_one(
                {"user_id": user_id},
                {
                    "$push": {
                        "history": {
                            "conversation_id": conversation_id,
                            "start time": datetime.now(pytz.timezone("Australia/Sydney")).isoformat(),
                            "details": [
                                {
                                    "user": user_input,
                                    "model": model_answer
                                }
                            ]
                        }
                    }
                }
            )

        response = {
            "model_answer": model_answer,
            "conversation_id": conversation_id
        }

        # Add suggested questions if available
        if suggest_questions:
            response["suggest_questions"] = suggest_questions

        return jsonify(response), 200

    except Exception as e:
        print(f"Agent error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            "status": "error",
            "msg": f"AI Agent error: {str(e)}"
        }), 500
    

@app.route('/course_info_upload', methods=['GET'])
def course_info_upload_log():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    user_data = user_collection.find_one({"user_id": user_id})  
    
    if user_data is None:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404
    
    # Get course_log and convert datetime to ISO string
    course_log = user_data.get("course_log", [])
    # Handle None case
    if course_log is None:
        course_log = []
    
    # Convert datetime objects to ISO strings
    serializable_log = []
    for log_entry in course_log:
        entry_copy = log_entry.copy() if isinstance(log_entry, dict) else {}
        if "time" in entry_copy:
            if hasattr(entry_copy["time"], "isoformat"):
                entry_copy["time"] = entry_copy["time"].isoformat()
            elif isinstance(entry_copy["time"], str):
                # Already a string, keep it
                pass
        serializable_log.append(entry_copy)

    response = {
        "log_list": {
            "course_log": serializable_log
        }
    }
    return jsonify(response),200

    


# school admin upload more course information
@app.route('/course_info_upload', methods=['POST'])
def course_info_upload():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401


    if 'file' not in request.files:
        response = {
            "status": "error", 
            "msg": "No file upload"
        }
        return jsonify(response), 400
        
    file = request.files['file']

    try:
        # Get uploader info
        user = user_collection.find_one({"user_id": user_id})
        if not user:
            return jsonify({"status": "error", "msg": "User not found"}), 404
        uploader_name = user.get("accountName", "Unknown")
        
        # Generate timestamp for file renaming
        current_time = datetime.now(pytz.timezone("Australia/Sydney"))
        timestamp_str = current_time.strftime("%Y%m%d_%H%M%S")
        
        data = json.load(file)
        original_filename = file.filename
        course_code = data.get('course_code', 'UNKNOWN')
        
        print(f"[Course Upload] Original File: {original_filename}")
        print(f"[Course Upload] Data: {course_code} - {data.get('course_name')}")
        print(f"[Course Upload] Uploader: {uploader_name} (ID: {user_id})")

        ################ update ##################################
        requireds = [
            "implementation_year", "course_code", "course_name", "course_uoc", "course_link", 
            "offering_terms", "campus", "undergraduate_course", "postgraduate_course", 
            "course_description","prerequisites", "exclusion_courses", "course_outline_url",
            "source_programs"
        ]
        # Allow empty strings for optional fields
        missing = [required for required in requireds if required not in data]
        if missing:
            print(f"[Course Upload] Missing fields: {missing}")
            response = {
            "status": "error", 
            "msg": "Missing required information, please check"
            }
            return jsonify(response), 404

        implementation_year = data.get("implementation_year","2025")
        course_code = data.get("course_code")
        print(f"[Course Upload] Inserting: {course_code} ({implementation_year})")

        
        query = {
            "implementation_year": implementation_year,
            "course_code": course_code
        }

        # Use insert_or_update (handles both insert and replace)
        courses_collection.insert_one(data)
        print(f"[Course Upload] Successfully inserted {course_code}")

        # New filename format: COURSE_{course_code}_{original_filename}_{timestamp}.json
        original_name_without_ext = original_filename.rsplit('.', 1)[0] if '.' in original_filename else original_filename
        renamed_filename = f"COURSE_{course_code}_{original_name_without_ext}_{timestamp_str}.json"
        
        # Store datetime as ISO string in database
        log = {
            "original_file_name": original_filename,
            "renamed_file_name": renamed_filename,
            "file_type": "json",
            "course_code": course_code,
            "uploaded_by": uploader_name,
            "uploader_id": user_id,
            "time": current_time.isoformat(),  # Store as ISO string
            "status": "success"
        }
        match = user_collection.update_one(
            {"user_id": user_id},
            {
                "$push": {"course_log": log}, 
                "$currentDate": {"update_at": True}
            }
        )
        if match.matched_count == 0:
            response = {
                "status": "error", 
                "msg": "User not found"
            }
            return jsonify(response),404
        
        # Log already has ISO string, return directly
        return jsonify(log),200
    except Exception as e:
        print("Upload Error:", e)
        return jsonify({"error": str(e)}), 500


@app.route('/program_info_upload', methods=['GET'])
def program_info_upload_log():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    user_data = user_collection.find_one({"user_id": user_id})  
    
    if user_data is None:
        response = {
            "status": "error", 
            "msg": "User not found"
        }
        return jsonify(response), 404
    
    # Get program_log and convert datetime to ISO string
    program_log = user_data.get("program_log", [])
    # Handle None case
    if program_log is None:
        program_log = []
    
    # Convert datetime objects to ISO strings
    serializable_log = []
    for log_entry in program_log:
        entry_copy = log_entry.copy() if isinstance(log_entry, dict) else {}
        if "time" in entry_copy:
            if hasattr(entry_copy["time"], "isoformat"):
                entry_copy["time"] = entry_copy["time"].isoformat()
            elif isinstance(entry_copy["time"], str):
                # Already a string, keep it
                pass
        serializable_log.append(entry_copy)

    response = {
        "log_list": {
            "program_log": serializable_log
        }
    }
    return jsonify(response),200


# school admin upload more program information
@app.route('/program_info_upload', methods=['POST'])
def program_info_upload():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    if 'file' not in request.files:
        response = {
            "status": "error", 
            "msg": "No file uploaded"
        }
        return jsonify(response), 400
    file = request.files['file']

    try:
        # Get uploader info
        user = user_collection.find_one({"user_id": user_id})
        if not user:
            return jsonify({"status": "error", "msg": "User not found"}), 404
        uploader_name = user.get("accountName", "Unknown")
        
        # Generate timestamp for file renaming
        current_time = datetime.now(pytz.timezone("Australia/Sydney"))
        timestamp_str = current_time.strftime("%Y%m%d_%H%M%S")
        
        data = json.load(file)
        original_filename = file.filename
        print(f"[Program Upload] Original File: {original_filename}")
        print(f"[Program Upload] Uploader: {uploader_name} (ID: {user_id})")
        
        #################update######################################
        #new_collection = program_collection

        program_code = data.get("program_code")
        if not program_code:
            response = {
                "status": "error", 
                "msg": "Missing required information, please check"
            }
            return jsonify(response), 404

        collection_name = f"program_{program_code}_2023_2025_structure"
        new_collection =academic_db[collection_name]
        print(f"[Program Upload] Collection: {collection_name}")
        print(f"[Program Upload] Program: {program_code} - {data.get('program_name')}")
        print(f"[Program Upload] Specializations: {len(data.get('specializations', []))}")
        requireds = [
            "area","study_level","program_code","program_name",
            "program_uoc","program_link","program_faculty"
        ]
        missing = [required for required in requireds if not data.get(required)]
        if missing:
            response = {
            "status": "error", 
            "msg": "Missing required information, please check"
            }
            return jsonify(response), 404

        
        area = data.get("area","")
        study_level = data.get("study_level","")
        program_code = data.get("program_code","")
        program_name = data.get("program_name","")
        program_uoc = data.get("program_uoc","")
        program_link = data.get("program_link","")
        program_faculty = data.get("program_faculty","")

        year = data.get("year","2025")
        ####################################################### 

        for specialization in data.get("specializations",[]):
            specialization_code = specialization.get("specialization_code","")
            specialization_name = specialization.get("specialization_name","")
            specialization_uoc = specialization.get("specialization_uoc","")
            specialization_link = specialization.get("specialization_link","")

            for structure in specialization.get("structures",[]):
                course_category = structure.get("course_category","")
                credit_requirement = structure.get("credit_requirement","")

                for sub_option in structure.get("sub_option",[]):
                    sub_category = sub_option.get("sub_category","")
                    sub_credit_requirement = sub_option.get("sub_credit_requirement","")

                    for course in sub_option.get("courses",[]):
                        info = {
                            "area": area, 
                            "study_level": study_level, 
                            "program_code": program_code, 
                            "program_name": program_name, 
                            "program_uoc": program_uoc, 
                            "program_link": program_link, 
                            "program_faculty": program_faculty, 
                            "implementation_year": year,
                            
                            "specialization_code": specialization_code, 
                            "specialization_name": specialization_name, 
                            "specialization_uoc": specialization_uoc, 
                            "specialization_link": specialization_link, 
                            
                            "course_category": course_category, 
                            "credit_requirement": credit_requirement, 
                            
                            "sub_category": sub_category, 
                            "sub_credit_requirement": sub_credit_requirement, 
                            "course_code": course
                        }
                        try:
                            existing = None
                            for existing in new_collection.find(info):
                                new_collection.replace_one(existing, info)
                                print(f"[Program Upload] Replaced: {course}")

                            if existing is None:
                                new_collection.insert_one(info)
                                print(f"[Program Upload] Inserted: {course}")
                        
                        except Exception as e:
                            print(f"[Program Upload] Database Error for {course}: {e}")
                            return jsonify({"Database error": str(e)}), 500
                        #except DuplicateKeyError as e:
                        #    print("DuplicateKey Error:", e)
                            #return jsonify({"error": "this information has stored",
                            #                "data": info}), 500. #str(e)
        #response = {
        #    "status": "Upload success"
        #    }
        #return jsonify(response),200
        
        # New filename format: PROGRAM_{program_code}_{original_filename}_{timestamp}.json
        original_name_without_ext = original_filename.rsplit('.', 1)[0] if '.' in original_filename else original_filename
        renamed_filename = f"PROGRAM_{program_code}_{original_name_without_ext}_{timestamp_str}.json"
        
        # Store datetime as ISO string in database
        log = {
            "original_file_name": original_filename,
            "renamed_file_name": renamed_filename,
            "file_type": "json",
            "program_code": program_code,
            "uploaded_by": uploader_name,
            "uploader_id": user_id,
            "time": current_time.isoformat(),  # Store as ISO string
            "status": "success"
        }
        match = user_collection.update_one(
            {"user_id": user_id},
            {
                "$push": {"program_log": log}, 
                "$currentDate": {"update_at": True}
            }
        )
        if match.matched_count == 0:
            response = {
                "status": "error", 
                "msg": "User not found"
            }
            return jsonify(response),404
        
        # Log already has ISO string, return directly
        return jsonify(log),200                
    except Exception as e:
        print("Upload Error:", e)
        return jsonify({"error": str(e)}), 500


# PDF file upload for course materials
@app.route('/course_pdf_upload', methods=['POST'])
def course_pdf_upload():
    """Upload PDF files for specific subjects/courses"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"status": "error", "msg": "Missing or invalid token"}), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        return jsonify({"status": "error", "msg": "Invalid or expired token"}), 401

    if 'file' not in request.files:
        return jsonify({"status": "error", "msg": "No file uploaded"}), 400
        
    file = request.files['file']
    subject_code = request.form.get('subject_code', '').upper()  # e.g., COMP, MATH
    
    if not file.filename.endswith('.pdf'):
        return jsonify({"status": "error", "msg": "Only PDF files are allowed"}), 400
    
    if not subject_code:
        return jsonify({"status": "error", "msg": "Subject code is required"}), 400

    # Check admin permission for this subject
    has_permission, user, error_msg = check_admin_permission(user_id, subject_code)
    if not has_permission:
        return jsonify({"status": "error", "msg": error_msg}), 403

    try:
        # Get uploader info
        uploader_name = user.get("accountName", "Unknown")
        
        # Generate timestamp and new filename
        current_time = datetime.now(pytz.timezone("Australia/Sydney"))
        timestamp_str = current_time.strftime("%Y%m%d_%H%M%S")
        original_filename = file.filename
        original_name_without_ext = original_filename.rsplit('.', 1)[0]
        
        # New filename format: {subject_code}_{original_filename}_{timestamp}.pdf
        pdf_filename = f"{subject_code}_{original_name_without_ext}_{timestamp_str}.pdf"
        txt_filename = f"{subject_code}_{original_name_without_ext}_{timestamp_str}.txt"
        
        # Define upload directory
        upload_dir = os.path.join(agent_path, 'data', subject_code)
        os.makedirs(upload_dir, exist_ok=True)
        
        # Save PDF file with new name
        pdf_path = os.path.join(upload_dir, pdf_filename)
        file.save(pdf_path)
        print(f"[PDF Upload] Saved: {pdf_path}")
        print(f"[PDF Upload] Uploader: {uploader_name} (ID: {user_id})")
        
        # Extract text from PDF and save as TXT
        txt_path = os.path.join(upload_dir, txt_filename)
        
        extracted_text = ""
        with pdfplumber.open(pdf_path) as pdf:
            for page in pdf.pages:
                extracted_text += page.extract_text() or ""
                extracted_text += "\n\n"
        
        with open(txt_path, 'w', encoding='utf-8') as f:
            f.write(f"Original Filename: {original_filename}\n")
            f.write(f"Renamed As: {pdf_filename}\n")
            f.write(f"Subject: {subject_code}\n")
            f.write(f"Uploaded By: {uploader_name} (ID: {user_id})\n")
            f.write(f"Upload Time: {current_time.isoformat()}\n")
            f.write("=" * 80 + "\n\n")
            f.write(extracted_text)
        
        print(f"[PDF Upload] Text extracted: {txt_path}")
        
        # Add to user uploads FAISS index (asynchronously to avoid blocking)
        doc_id = None
        if get_user_index_manager:
            try:
                def add_to_index():
                    try:
                        index_manager = get_user_index_manager()
                        doc_id = index_manager.add_document(
                            file_path=txt_path,
                            user_id=user_id,
                            subject_code=subject_code,
                            course_code="",  # PDF uploads don't have course code
                            metadata={
                                "original_filename": original_filename,
                                "renamed_filename": pdf_filename,
                                "uploader_name": uploader_name,
                                "upload_time": current_time.isoformat()
                            }
                        )
                        print(f"[PDF Upload] Added to user index with doc_id: {doc_id}")
                    except Exception as e:
                        print(f"[PDF Upload] Failed to add to user index: {e}")
                
                # Run in background thread to avoid blocking
                index_thread = threading.Thread(target=add_to_index)
                index_thread.start()
            except Exception as e:
                print(f"[PDF Upload] Error starting index thread: {e}")
        
        # Log the upload with uploader info
        log = {
            "original_file_name": original_filename,
            "renamed_file_name": pdf_filename,
            "file_type": "pdf",
            "subject_code": subject_code,
            "uploaded_by": uploader_name,
            "uploader_id": user_id,
            "time": current_time.isoformat(),
            "status": "success",
            "text_file": txt_filename
        }
        
        user_collection.update_one(
            {"user_id": user_id},
            {
                "$push": {"pdf_upload_log": log}, 
                "$currentDate": {"update_at": True}
            }
        )
        
        return jsonify({
            "status": "success",
            "message": f"PDF uploaded and processed successfully",
            "original_name": original_filename,
            "renamed_name": pdf_filename,
            "text_file": txt_filename,
            "subject_code": subject_code,
            "uploaded_by": uploader_name,
            "upload_time": current_time.isoformat()
        }), 200
        
    except Exception as e:
        print(f"[PDF Upload Error]: {e}")
        return jsonify({"status": "error", "msg": str(e)}), 500


# Get PDF upload log
@app.route('/course_pdf_upload', methods=['GET'])
def get_pdf_upload_log():
    """Get PDF upload history for the logged-in user (filtered by college for college admins)"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"status": "error", "msg": "Missing or invalid token"}), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        return jsonify({"status": "error", "msg": "Invalid or expired token"}), 401

    # Check permission (general check, no specific subject)
    has_permission, user, error_msg = check_admin_permission(user_id, None)
    if not has_permission:
        return jsonify({"status": "error", "msg": error_msg}), 403

    pdf_log = user.get("pdf_upload_log", [])
    
    # Handle None case
    if pdf_log is None:
        pdf_log = []
    
    # Filter by college for college admins
    admin_role = user.get('admin_role')
    user_college = user.get('college')
    
    if admin_role == 'college_admin' and user_college:
        # Filter to only show files for their college
        pdf_log = [entry for entry in pdf_log if entry.get('subject_code', '').upper() == user_college.upper()]
    # Super admin can see all files (no filtering needed)
    
    # Convert datetime to ISO string if needed
    serializable_log = []
    for entry in pdf_log:
        entry_copy = entry.copy()
        if "time" in entry_copy:
            if isinstance(entry_copy["time"], datetime):
                entry_copy["time"] = entry_copy["time"].isoformat()
        serializable_log.append(entry_copy)

    return jsonify({
        "log_list": {
            "pdf_log": serializable_log
        }
    }), 200


@app.route('/course_pdf_upload/<path:filename>', methods=['DELETE'])
def delete_pdf_upload(filename):
    """Delete a specific PDF upload and its associated text file"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"status": "error", "msg": "Missing or invalid token"}), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        return jsonify({"status": "error", "msg": "Invalid or expired token"}), 401

    try:
        user = user_collection.find_one({"user_id": user_id})
        if not user:
            return jsonify({"status": "error", "msg": "User not found"}), 404

        pdf_log = user.get("pdf_upload_log", [])
        target_log = None
        for log in pdf_log:
            # Check both renamed_file_name (new format) and file_name (old format) for compatibility
            if log.get("renamed_file_name") == filename or log.get("file_name") == filename:
                target_log = log
                break

        if not target_log:
            return jsonify({"status": "error", "msg": "File not found in upload log"}), 404

        subject_code = target_log.get("subject_code")
        
        # Check admin permission for this subject
        has_permission, _, error_msg = check_admin_permission(user_id, subject_code)
        if not has_permission:
            return jsonify({"status": "error", "msg": error_msg}), 403
        text_file = target_log.get("text_file")
        
        # Use the renamed filename from log for deletion
        actual_filename = target_log.get("renamed_file_name") or target_log.get("file_name") or filename
        
        if subject_code:
            pdf_path = os.path.join(agent_path, 'data', subject_code, actual_filename)
            if os.path.exists(pdf_path):
                os.remove(pdf_path)
                print(f"[PDF Delete] Removed: {pdf_path}")
            
            if text_file:
                txt_path = os.path.join(agent_path, 'data', subject_code, text_file)
                if os.path.exists(txt_path):
                    # Remove from user uploads FAISS index before deleting file
                    if get_user_index_manager:
                        try:
                            index_manager = get_user_index_manager()
                            # Generate the same doc_id that was used when adding
                            import hashlib
                            mtime = os.path.getmtime(txt_path) if os.path.exists(txt_path) else ''
                            content = f"{user_id}_{txt_path}_{mtime}"
                            doc_id = hashlib.md5(content.encode()).hexdigest()
                            
                            success = index_manager.delete_document(doc_id)
                            if success:
                                print(f"[PDF Delete] Removed from user index: {doc_id}")
                            else:
                                print(f"[PDF Delete] Document not found in user index: {doc_id}")
                        except Exception as e:
                            print(f"[PDF Delete] Error removing from user index: {e}")
                    
                    os.remove(txt_path)
                    print(f"[PDF Delete] Removed: {txt_path}")

        # Remove the target log entry from the array
        updated_pdf_log = [log for log in pdf_log if log != target_log]
        
        user_collection.update_one(
            {"user_id": user_id},
            {
                "$set": {"pdf_upload_log": updated_pdf_log},
                "$currentDate": {"update_at": True}
            }
        )
        
        return jsonify({
            "status": "success",
            "message": f"PDF {filename} deleted successfully"
        }), 200

    except Exception as e:
        print(f"[PDF Delete Error]: {e}")
        return jsonify({"status": "error", "msg": str(e)}), 500


@app.route('/course_info_upload/<path:filename>', methods=['DELETE'])
def delete_course_info_upload(filename):
    """Delete a course JSON upload from the log"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        return jsonify({"status": "error", "msg": "Missing or invalid token"}), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        return jsonify({"status": "error", "msg": "Invalid or expired token"}), 401

    try:
        user = user_collection.find_one({"user_id": user_id})
        if not user:
            return jsonify({"status": "error", "msg": "User not found"}), 404

        # Check if course_log is a list or dict (for compatibility)
        course_log_data = user.get("course_log", [])
        if isinstance(course_log_data, dict):
            course_log = course_log_data.get("course_log", [])
        else:
            course_log = course_log_data
        
        target_log = None
        for log in course_log:
            # Check both renamed_file_name (new format) and file_name (old format)
            if log.get("renamed_file_name") == filename or log.get("file_name") == filename:
                target_log = log
                break

        if not target_log:
            return jsonify({"status": "error", "msg": "File not found in upload log"}), 404

        # Remove the target log entry
        updated_course_log = [log for log in course_log if log != target_log]
        
        # Update based on structure type
        if isinstance(course_log_data, dict):
            user_collection.update_one(
                {"user_id": user_id},
                {
                    "$set": {"course_log.course_log": updated_course_log},
                    "$currentDate": {"update_at": True}
                }
            )
        else:
            user_collection.update_one(
                {"user_id": user_id},
                {
                    "$set": {"course_log": updated_course_log},
                    "$currentDate": {"update_at": True}
                }
            )
        
        return jsonify({
            "status": "success",
            "message": f"Course upload record {filename} deleted successfully"
        }), 200

    except Exception as e:
        print(f"[Course Delete Error]: {e}")
        return jsonify({"status": "error", "msg": str(e)}), 500


@app.route('/program_list', methods=['GET'])
def program_list():

    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]

    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    try:
        # All data
        programs_list = list(program_list_collection.find({},{"_id": 0}))
        return jsonify(programs_list),200
    
    except Exception as e:
        
        return jsonify({"error": str(e)}), 500

@app.route('/program_list/search', methods=['POST'])
def program_search():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]

    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    # Program research
    
    # data sample
    # {"search":"6114"}
    # test input = 6114 /University Preparation Program
    data = request.get_json()
    input_data = data.get("search","")
    if input_data:
        input_data = input_data.strip()
    else:
        response = {
            "status": "error", 
            "msg": "No search input"
        }
        return jsonify(response), 400


    #query = {
    #    "$or":[
    #        {"Program Code": input_data},
    #        {"Program Name":input_data}
    #        ]
    #    }
    
    query = {
        "$or": [
            {"Program Code": {"$regex": input_data, "$options": "i"}},
            {"Program Name": {"$regex": input_data, "$options": "i"}}
        ]
    }


    #results = None
    results = list(program_list_collection.find(query, {"_id": 0}))
    
    if results:
        return jsonify(results),200
    else:
        response = {
            "status": "error", 
            "msg": "Program not find"
        }
        return jsonify(response),404
    

@app.route('/users/me/bookmark', methods=['POST'])
def program_bookmark():
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        
        return jsonify(response), 401
    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        
        return jsonify(response), 401
    
    # test sample {"Program Code":"Program Code", "bookmark":"bookmark"}

    data = request.get_json()
    code = data.get("Program Code","")
    tag = data.get("bookmark","") 

    if not data or not code:
        response = {
            "status": "error", 
            "msg": "No information uploaded"
        }
        return jsonify(response), 400
    

    if not tag:
        response = {
            "status": "error", 
            "msg": "Missing data"
        }
        return jsonify(response), 404

    #query = {{"Program Code": {"$regex": code, "$options": "i"}}}

    result = None
    for result in program_list_collection.find({"Program Code": code},{"_id": 0}):

        if tag == "bookmark":
            update_op = {
                "$push": {"favorite_program": result},
                "$currentDate": {"update_at": True}
            }
        elif tag == "unbookmark":
            update_op = {
                "$pull": {"favorite_program": result},
                "$currentDate": {"update_at": True}
            }
        else:
            response = {
                "status": "error", 
                "msg": "Invalid bookmark tag"
            }
            return jsonify(response), 400

        match = user_collection.update_one(
            {"user_id": user_id},
            update_op
        )
        
        """
        match = user_collection.update_one(
            {"user_id": user_id},
            {"$push": {
                "favorite_program": [result]
                }, 
                "$currentDate": {"update_at": True}
            }
        )
        """
        if match.matched_count == 0:
            response = {
                "status": "error", 
                "msg": "User not found"
            }
            return jsonify(response),404
        
        response = {
            "status": "Success",
            "msg": f"The program has been {'bookmarked' if tag == 'bookmark' else 'removed from favorites'}!"
            #"msg": "The program has been bookmarked!"
        }
        print(result)
        return jsonify(response), 200

    if result is None:
        
        response = {
            "status": "error", 
            "msg": "Program not find"
        }
        return jsonify(response),404


@app.route('/program_check', methods=['GET'])
def program_check():
    
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    """
    user_id = "99000004"
    """
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    user_info = user_collection.find_one({"user_id": user_id}, {"_id": 0}) 
    if user_info is None:
        response = {
            "status": "error", 
            "msg": "No file upload"
        }
        return jsonify(response), 400

    print(f"[Progress Check] User: {user_id}")
    
    # Get courses (can be empty for new students)
    courses = user_info.get("courses")
    if not courses:
        courses = []  # Initialize as empty list for new students
        print(f"[Progress Check] New student with no enrolled courses yet")
        
    program = user_info.get("program")
    enroll_year = user_info.get("enroll_year")
    specialization = user_info.get("specialization")
    
    # For new students without academic info, return empty structure with guidance message
    if not program or not enroll_year or not specialization:
        print(f"[Progress Check] New student without complete academic info: program={program}, year={enroll_year}, spec={specialization}")
        response = {
            "total_uoc": 0,
            "result": [],
            "structure": [],
            "msg": "Please set your academic information in Program List page first.",
            "need_setup": True
        }
        return jsonify(response), 200
    
    print(f"[Progress Check] Program: {program}, Year: {enroll_year}, Spec: {specialization}")
    print(f"[Progress Check] Student Courses: {[c.get('code') for c in courses]}")


    total_uoc = 0

    courses_collection_name = "courses_2023_2025"
    structure_collection_name = f"program_{program}_2023_2025_structure"

    user_courses_collection = academic_db[courses_collection_name]
    user_program_collection = academic_db[structure_collection_name]

    enrolled_courses = []
    

    for input_course in courses:
        input_course_code = input_course.get("code","")
        
        course_query = {
            "course_code":{"$regex": f"^{input_course_code}$", "$options": "i"}, #input_course_code
            "implementation_year": enroll_year
        }
        print(f"[Progress Check] Searching course: {input_course_code} (year={enroll_year})")
        found_courses = list(user_courses_collection.find(course_query))
        print(f"[Progress Check] Found {len(found_courses)} course(s) for {input_course_code}")
        
        if found_courses:
            # Found detailed course information
            for course in found_courses:
                input_course["course_uoc"]= course.get("course_uoc","")
                input_course["course_name"]= course.get("course_name","")
                enrolled_courses.append(input_course)
                print(f"[Progress Check] Added to enrolled_courses with details: {input_course_code}")
        else:
            # No detailed information found, add course with default values
            input_course["course_uoc"]= "6 UOC"  # Default credits
            input_course["course_name"]= input_course_code  # Use course code as name
            enrolled_courses.append(input_course)
            print(f"[Progress Check] Added to enrolled_courses without details: {input_course_code}")
                
        
    unique_courses = []
    seen = set()
    for enrolled_course in enrolled_courses:
        identifier = tuple(sorted(enrolled_course.items()))  
        if identifier not in seen:
            seen.add(identifier)
            unique_courses.append(enrolled_course)


    enrolled_courses = unique_courses
    print(f"[Progress Check] Unique enrolled courses: {len(enrolled_courses)}")
    
    # Get program name from program_list table as fallback
    program_info = program_list_collection.find_one({"program_code": program})
    default_program_name = program_info.get("program_name", "Unknown Program") if program_info else "Unknown Program"
    default_specialization_name = specialization  # Use specialization code as name
    print(f"[Progress Check] Fallback program info: {default_program_name}, {default_specialization_name}")
    
    result = []
    
    for enrolled_course in enrolled_courses:
        enrolled_course_code = enrolled_course.get("code","")
        
        query = {
            "program_code": program,
            "specialization_code": specialization.upper(),
            "course_code": {"$regex": f"^{enrolled_course_code}$", "$options": "i"}
            # Removed implementation_year filter - table name already specifies year range
        }
        
        print(f"[Progress Check] Matching {enrolled_course_code} in structure with query: {query}")
        structure_matches = list(user_program_collection.find(query))
        print(f"[Progress Check] Found {len(structure_matches)} structure match(es) for {enrolled_course_code}")

        if structure_matches:
            # Use data from structure table if available
            for program_result in structure_matches:
                enrolled_course["program_uoc"] = program_result.get("program_uoc","")
                enrolled_course["course_category"] = program_result.get("course_category","")
                enrolled_course["program_name"] = program_result.get("program_name","")
                enrolled_course["specialization_name"] = program_result.get("specialization_name","")

                result.append(enrolled_course.copy())
                print(f"[Progress Check] Added to result: {enrolled_course_code} -> {enrolled_course.get('course_category')}")
        else:
            # Use fallback data if no structure table exists
            enrolled_course["program_uoc"] = "96"  # Default UOC for postgraduate programs
            enrolled_course["course_category"] = "Electives"  # Default category
            enrolled_course["program_name"] = default_program_name
            enrolled_course["specialization_name"] = default_specialization_name
            
            result.append(enrolled_course.copy())
            print(f"[Progress Check] Added to result (fallback): {enrolled_course_code} -> Electives")

    
    passed_courses = []
    seen_codes = set()
    total_uoc = 0
    
    for result_course in result:
        code = result_course.get("code")
        if code not in seen_codes:
            if result_course.get("status") == "Taken" and result_course.get("grade") == "Pass":
                seen_codes.add(code)
                uoc_str = result_course.get("course_uoc", "")
                match = re.search(r"\d+", uoc_str)
                if match:
                    total_uoc += int(match.group())
                    
            passed_courses.append(result_course)


    print(f"[Progress Check] Querying aggregate with: program={program}, spec={specialization}")
    
    structure = list(user_program_collection.aggregate([
        {"$match": {
            "program_code": program, "specialization_code": specialization
            # Removed implementation_year filter - table name already specifies year range
        }
        },
        {"$group": {
            "_id": {"course_category": "$course_category", "credit_requirement": "$credit_requirement"}
        }
        },
        {"$project": {
            "_id": 0,
            "course_category": "$_id.course_category",
            "credit_requirement": "$_id.credit_requirement" 
        }
        }
    ]))

    print(f"[Progress Check] Passed courses count: {len(passed_courses)}, Structure count: {len(structure)}")
    print(f"[Progress Check] Total UOC: {total_uoc}")
    print(f"[Progress Check] Structure categories: {[s.get('course_category') for s in structure]}")
    
    response = {
        "total_uoc": total_uoc,
        "result": passed_courses,
        "structure": structure
    }
    print(f"[Progress Check] Response keys: {list(response.keys())}, structure type: {type(structure)}")
    return jsonify(response), 200


# Send verification code
def send_verification(to_email, code):
    brevo_url = "https://api.brevo.com/v3/smtp/email"
    
    sender_email = "xa8github@outlook.com"   # TODO: Replace with your Brevo verified email
    sender_name = "UNSW AI Assistant"

    headers = {
        "accept": "application/json",
        "content-type": "application/json",
        "api-key": f"{EMAIL_API_KEY}"
    }

    data = {
        "sender": {
            "name": sender_name,
            "email": sender_email
        },
        "to": [{"email": to_email}],
        "subject": "Your Verification Code",
        "htmlContent": f"<p>Hello,<br>Your verification code is: <strong>{code}</strong><br>It is valid for 5 minutes.</p>"
    }

    try:
        print(f"[EMAIL DEBUG] Sending verification code to: {to_email}")
        print(f"[EMAIL DEBUG] Sender: {sender_email}")
        print(f"[EMAIL DEBUG] Code: {code}")
        print(f"[EMAIL DEBUG] API Key: {EMAIL_API_KEY[:20]}...{EMAIL_API_KEY[-10:]}")
        
        response = requests.post(brevo_url, json=data, headers=headers)
        
        print(f"[EMAIL DEBUG] Response status code: {response.status_code}")
        print(f"[EMAIL DEBUG] Response body: {response.text}")
        
        response.raise_for_status()
        print(f"[EMAIL DEBUG] ✅ Email sent successfully!")
        return True
    except requests.exceptions.HTTPError as e:
        print(f"[EMAIL ERROR] HTTP Error: {e}")
        print(f"[EMAIL ERROR] Status Code: {e.response.status_code}")
        print(f"[EMAIL ERROR] Response: {e.response.text}")
        return False
    except Exception as e:
        print(f"[EMAIL ERROR] Send email failed: {e}")
        import traceback
        traceback.print_exc()
        return False

# Temporarily store verification codes (fallback if Redis unavailable)
email_code_cache = {}

@app.route('/send_code', methods=['POST'])
def send_code():
    data = request.get_json()
    email = data.get("email")
    if not email:
        return jsonify({"status": "error", "msg": "Missing email"}), 400

    # Generate a 6-digit verification code
    code = ''.join(random.choices(string.digits, k=6))
    
    # Save to Redis (with 5 minutes expiration) or memory as fallback
    if redis_client:
        try:
            # Store code and expiry time in Redis
            redis_key = f"email_code:{email}"
            redis_client.setex(redis_key, 300, code)  # 300 seconds = 5 minutes
            print(f"[Redis] Verification code stored for {email} in Redis")
        except Exception as e:
            print(f"[Redis] Error storing code: {e}, falling back to memory")
            email_code_cache[email] = {
                "code": code,
                "expires": datetime.utcnow() + timedelta(minutes=5)
            }
    else:
        # Fallback to memory storage
        email_code_cache[email] = {
            "code": code,
            "expires": datetime.utcnow() + timedelta(minutes=5)
        }

    if send_verification(email, code):
        return jsonify({"status": "success", "msg": "Verification code sent."}), 200
    else:
        return jsonify({"status": "error", "msg": "Failed to send verification email."}), 500
    
    
@app.route('/users/reset-password', methods=['POST'])
def reset_password_with_code():
    data = request.get_json()
    email = data.get("email")
    code = data.get("code")
    new_password = data.get("newPassword")

    if not email or not code or not new_password:
        return jsonify({"status": "error", "msg": "Missing fields"}), 400

    # Try to get code from Redis first, then fallback to memory
    stored_code = None
    if redis_client:
        try:
            redis_key = f"email_code:{email}"
            stored_code = redis_client.get(redis_key)
            print(f"[Redis] Retrieved code for {email}: {stored_code}")
        except Exception as e:
            print(f"[Redis] Error retrieving code: {e}, falling back to memory")
            cache = email_code_cache.get(email)
            if cache:
                stored_code = cache["code"]
                # Check expiry for memory cache
                if cache.get("expires") and cache["expires"] < datetime.utcnow():
                    return jsonify({"status": "error", "msg": "Verification code expired"}), 400
    else:
        # Fallback to memory storage
        cache = email_code_cache.get(email)
        if cache:
            stored_code = cache["code"]
            # Check expiry for memory cache
            if cache.get("expires") and cache["expires"] < datetime.utcnow():
                return jsonify({"status": "error", "msg": "Verification code expired"}), 400
    
    # Validate the code
    if not stored_code or stored_code != code:
        return jsonify({"status": "error", "msg": "Invalid or expired verification code"}), 400

    # Update password
    hashed_password = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt())
    result = user_collection.update_one({"email": email}, {"$set": {"password": hashed_password}})
    if result.matched_count == 0:
        return jsonify({"status": "error", "msg": "User not found"}), 404
    
    # Delete the code after successful reset
    if redis_client:
        try:
            redis_key = f"email_code:{email}"
            redis_client.delete(redis_key)
            print(f"[Redis] Deleted code for {email}")
        except Exception as e:
            print(f"[Redis] Error deleting code: {e}")
    if email in email_code_cache:
        del email_code_cache[email]
    
    return jsonify({"status": "success", "msg": "Password reset successful"}), 200


@app.route("/chat_stream", methods=["POST"])
def chat_ai_stream():
    """AI chat streaming interface - Note: Current Agent doesn't support streaming, will use blocking mode"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith("Bearer "):
        response = {
            "status": "error", 
            "msg": "Missing or invalid token"
        }
        return jsonify(response), 401

    token = auth_header.split(" ")[1]
    user_id = verify_token(token)
    if not user_id:
        response = {
            "status": "error", 
            "msg": "Invalid or expired token"
        }
        return jsonify(response), 401

    user_input = request.json.get("message")
    if not user_input:
        response = {
            "status": "error", 
            "msg": "Missing 'message' in request body"
        }
        return jsonify(response), 400

    # Check if Agent is available
    if not AGENT_AVAILABLE:
        return jsonify({
            "status": "error", 
            "msg": "AI Agent module is not available"
        }), 503

    # Handle empty conversation_id string
    conversation_id = request.json.get("conversation_id") or user_id
    user_info = user_collection.find_one({"user_id": user_id})
    if not user_info:
        return jsonify({"status": "error", "msg": "User not found"}), 404

    # Only send user info on first query of the session (not in query anymore)
    # The agent will use UserInfoTool to retrieve user information when needed

    print(f"Calling Agent (streaming) - User: {user_id}, Query: {user_input[:50]}...")

    def generate():
        """Generator function - simulate streaming output"""
        buffer = ""
        conv_id = conversation_id

        try:
            # Send conversation_id first
            yield json.dumps({"conversation_id": conv_id}) + "\n"

            # Call Agent (currently blocking mode) with user_id and user_info
            result = run_agent(query=user_input, session_id=conv_id, user_id=user_id)
            model_answer = result.get("output", "Sorry, I cannot answer this question right now.")
            buffer = model_answer
            
            # Simulate streaming output: send character by character
            # Can send by character or word, here we use 10-character chunks
            chunk_size = 10
            for i in range(0, len(model_answer), chunk_size):
                chunk = model_answer[i:i+chunk_size]
                yield chunk
                
            print(f"Streaming Agent response completed (length: {len(buffer)})")
            
        except Exception as e:
            import traceback
            error_detail = traceback.format_exc()
            error_msg = f"\n[ERROR: {str(e)}]\n"
            print(f"Streaming Agent error: {e}")
            print(f"Full traceback:\n{error_detail}")
            yield error_msg
            buffer = error_msg
            
        # Save history after streaming completes
        print(f"[DEBUG] Preparing to save history, buffer length: {len(buffer)}")
        if buffer and not buffer.startswith("[ERROR"):
            try:
                print(f"[DEBUG] Attempting to append to existing conversation: {conv_id}")
                add_history = user_collection.update_one(
                    {
                        "user_id": user_id,
                        "history.conversation_id": conv_id
                    },
                    {
                        "$push": {
                            "history.$.details": {
                                "user": user_input,
                                "model": buffer
                            }
                        }
                    }
                )
                
                print(f"[DEBUG] Update result - matched: {add_history.matched_count}, modified: {add_history.modified_count}")
                
                if add_history.modified_count == 0:
                    print(f"[DEBUG] No existing conversation found, creating new one")
                    result = user_collection.update_one(
                        {"user_id": user_id},
                        {
                            "$push": {
                                "history": {
                                    "conversation_id": conv_id,
                                    "start time": datetime.now(pytz.timezone("Australia/Sydney")).isoformat(),
                                    "details": [
                                        {
                                            "user": user_input,
                                            "model": buffer
                                        }
                                    ]
                                }
                            }
                        }
                    )
                    print(f"[DEBUG] New conversation created - matched: {result.matched_count}, modified: {result.modified_count}")
                else:
                    print(f"[DEBUG] Successfully appended to existing conversation")
                    
                print(f"[DEBUG] Chat history saved successfully!")
            except Exception as save_error:
                print(f"[ERROR] Failed to save chat history: {save_error}")
                import traceback
                traceback.print_exc()

    try:
        return Response(stream_with_context(generate()), content_type="text/plain")
    except Exception as e:
        print(f"Streaming interface error: {e}")
        return jsonify({"error": str(e)}), 500


# ==================== Auto Initialize Database ====================
def auto_initialize_database():
    """
    Automatically initialize database with admin accounts on first run
    This ensures new deployments work out of the box
    """
    print("\n" + "=" * 60)
    print("Checking database initialization status...")
    print("=" * 60)
    
    # Check if super admin exists
    existing_admin = user_collection.find_one({"userType": "sadmin"})
    
    if not existing_admin:
        print("\n⚠️  No admin account found - Running first-time initialization...")
        try:
            # Import and run initialization
            from init_db import init_admin_user, init_college_admins, init_sample_student
            
            print("\n1. Creating super admin account...")
            init_admin_user()
            
            print("\n2. Creating college admin accounts...")
            init_college_admins()
            
            print("\n3. Creating sample student account...")
            init_sample_student()
            
            print("\n" + "=" * 60)
            print("✅ Database initialization completed!")
            print("=" * 60)
            print("\n📋 Default Login Credentials:")
            print("=" * 60)
            print("🔐 Super Admin:")
            print("   Username: admin")
            print("   Password: admin123")
            print("   User ID:  99000000")
            print("\n🎓 Sample Student:")
            print("   Username: test_student")
            print("   Password: student123")
            print("   User ID:  99000001")
            print("\n🏛️  College Admins:")
            print("   COMP Admin - Password: comp123 (User ID: 99000002)")
            print("   ECON Admin - Password: econ123 (User ID: 99000003)")
            print("   ARTS Admin - Password: arts123 (User ID: 99000004)")
            print("   MATH Admin - Password: math123 (User ID: 99000005)")
            print("=" * 60)
            print("\n⚠️  SECURITY WARNING: Please change all default passwords after first login!")
            print("=" * 60 + "\n")
            
        except Exception as e:
            print(f"\n❌ Error during initialization: {e}")
            import traceback
            traceback.print_exc()
            print("\nYou can manually run initialization with:")
            print("   python backend/app/init_db.py")
    else:
        print("✅ Admin account exists - Database already initialized")
        print("=" * 60 + "\n")


# Run auto-initialization before starting the server
auto_initialize_database()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=3900, debug=True)
