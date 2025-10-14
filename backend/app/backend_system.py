import requests
from flask import Flask, jsonify, request, Response, stream_with_context, send_from_directory
from flask_cors import CORS
from backend.app.db_manager import db, MockCollection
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

# Add agent module path
# Agent location: project_root/agent/ instead of backend/app/agent/
# From backend/app/backend_system.py to ../../agent/
project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
agent_path = os.path.join(project_root, 'agent')
sys.path.insert(0, agent_path)

print(f"Agent Path: {agent_path}")

# Import agent runner
try:
    from langgraph_runner import run_agent  # type: ignore[import]
    AGENT_AVAILABLE = True
    print("AI Agent module loaded successfully")
except ImportError as e:
    AGENT_AVAILABLE = False
    print(f"AI Agent module failed to load: {e}")
    print(f"   Agent path: {agent_path}")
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
# 已移除 Dify API 配置，现在使用本地 AI Agent

SECRET_KEY = '9900_F12A_CAKE'  # set a secret env
EMAIL_API_KEY = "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"  # 替换为你的 Brevo API Key 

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

# Serve static files (React app) - Put it last as a catch-all route
@app.route('/<path:path>')
def serve(path):
    if path != "" and os.path.exists(os.path.join(static_folder, path)):
        return send_from_directory(static_folder, path)
    else:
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

        cache = email_code_cache.get(email)
        if not cache or cache["code"] != email_code:
            return jsonify({"status": "error", "msg": "Invalid or expired verification code"}), 400
        # Check whether the verification code is expired
        if cache.get("expires") and cache["expires"] < datetime.utcnow():
            return jsonify({"status": "error", "msg": "Verification code expired"}), 400

        # After verification, delete the verification code to prevent repeated registration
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
        cache = email_code_cache.get(email)
        if not cache or cache["code"] != email_code:
            return jsonify({"status": "error", "msg": "Invalid or expired verification code"}), 400
        if cache.get("expires") and cache["expires"] < datetime.utcnow():
            return jsonify({"status": "error", "msg": "Verification code expired"}), 400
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
    user_id = str(data.get("user_id"))
    input_password = data.get("password").encode()
    #user_data["password"].encode()
    if not user_id :
        return jsonify({"status": "error", "msg": "User not found"}), 404
    if not input_password:
        return jsonify({"status": "error", "msg": "No password input"}), 404
    

    user_info = user_collection.find_one({"user_id": user_id})

    # Check if user exists first
    if user_info is None:
        return jsonify({"status": "error", "msg": "User not found"}), 404

    saved_password = user_info["password"]
    if bcrypt.checkpw(input_password, saved_password):  # user_info.get("password") == password:
        token = generate_token(user_id)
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
        
    user_type = user_info.get("userType", "")
    # Handle empty conversation_id string
    conversation_id = request.json.get("conversation_id") or user_id

    # Build user context information (add to query)
    context_parts = [user_input]
    
    if user_type == "Enrolled":
        # Enrolled student context
        passed_list = [course["code"] for course in user_info.get("courses", []) 
                       if course.get("status") == "Taken" and course.get("grade") == "Pass"]
        failed_list = [course["code"] for course in user_info.get("courses", []) 
                       if course.get("status") == "Taken" and course.get("grade") == "Failed"]
        enrolled_list = [course["code"] for course in user_info.get("courses", []) 
                       if course.get("status") == "Enrolled"]
        
        context_parts.append(f"\n[User Info: Degree: {user_info.get('degree', 'N/A')}, "
                           f"Program: {user_info.get('program', 'N/A')}, "
                           f"Enroll Year: {user_info.get('enroll_year', 'N/A')}, "
                           f"Major: {user_info.get('specialization', 'N/A')}")
        if passed_list:
            context_parts.append(f"Passed Courses: {', '.join(passed_list)}")
        if failed_list:
            context_parts.append(f"Failed Courses: {', '.join(failed_list)}")
        if enrolled_list:
            context_parts.append(f"Currently Enrolled: {', '.join(enrolled_list)}")
        context_parts.append("]")
        
    elif user_type == "Prospective":
        # Prospective student context
        bookmark_list = [program.get("Program Code", "") for program in user_info.get("favorite_program", []) 
                        if "Program Code" in program]
        
        context_parts.append(f"\n[User Info:")
        if user_info.get("academic_background"):
            context_parts.append(f"Academic Background: {user_info.get('academic_background')}")
        if user_info.get("interest"):
            context_parts.append(f"Interests: {user_info.get('interest')}")
        if user_info.get("career_aspirations"):
            context_parts.append(f"Career Goals: {user_info.get('career_aspirations')}")
        if bookmark_list:
            context_parts.append(f"Bookmarked Programs: {', '.join(bookmark_list)}")
        context_parts.append("]")
    
    # Merge context
    enhanced_query = "\n".join(context_parts)
    
    try:
        # Call LangGraph Agent
        print(f"Calling Agent - User: {user_id}, Query: {user_input[:50]}...")
        result = run_agent(query=enhanced_query, session_id=conversation_id)
        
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
        data = json.load(file)
        print(f"[Course Upload] File: {file.filename}")
        print(f"[Course Upload] Data: {data.get('course_code')} - {data.get('course_name')}")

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

        # Store datetime as ISO string in database
        current_time = datetime.now(pytz.timezone("Australia/Sydney"))
        log = {
            "file_name": file.filename,
            "file type": "json",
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
        data = json.load(file)
        print(f"[Program Upload] File: {file.filename}")
        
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
                            "implementation_year": year,  # ✅ 修改为 implementation_year
                            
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
        # Store datetime as ISO string in database
        current_time = datetime.now(pytz.timezone("Australia/Sydney"))
        log = {
            "file_name": file.filename,
            "file type": "json",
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
    
    courses = user_info.get("courses")
    if not courses:
        response = {
            "status": "error", 
            "msg": "No previous courses information"
        }
        return jsonify(response), 404
        
    program = user_info.get("program")
    if not program:
        response = {
            "status": "error", 
            "msg": "No program information"
        }
        return jsonify(response), 404
        
    enroll_year = user_info.get("enroll_year")
    if not enroll_year:
        response = {
            "status": "error", 
            "msg": "No enroll year information"
        }
        return jsonify(response), 404
    specialization = user_info.get("specialization")
    if not specialization:
        response = {
            "status": "error", 
            "msg": "No specialization information"
        }
        return jsonify(response), 404
    
    print(f"[Progress Check] Program: {program}, Year: {enroll_year}, Spec: {specialization}")
    print(f"[Progress Check] Student Courses: {[c.get('code') for c in courses]}")


    total_uoc = 0

    #courses_collection_name = f"program_{program}_2023_2025_courses"
    structure_collection_name = f"program_{program}_2023_2025_structure"

    user_courses_collection =  courses_collection#academic_db[courses_collection_name]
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
        
        for course in found_courses:
            input_course["course_uoc"]= course.get("course_uoc","")
            input_course["course_name"]= course.get("course_name","")
            enrolled_courses.append(input_course)
            print(f"[Progress Check] Added to enrolled_courses: {input_course_code}")
                
        
    unique_courses = []
    seen = set()
    for enrolled_course in enrolled_courses:
        identifier = tuple(sorted(enrolled_course.items()))  
        if identifier not in seen:
            seen.add(identifier)
            unique_courses.append(enrolled_course)


    enrolled_courses = unique_courses
    print(f"[Progress Check] Unique enrolled courses: {len(enrolled_courses)}")
    
    result = []
    
    for enrolled_course in enrolled_courses:
        enrolled_course_code = enrolled_course.get("code","")
        
        query = {
            "program_code": program,
            "specialization_code": specialization.upper(),
            "course_code": {"$regex": f"^{enrolled_course_code}$", "$options": "i"}, 
            "implementation_year": enroll_year
        }
        
        print(f"[Progress Check] Matching {enrolled_course_code} in structure with query: {query}")
        structure_matches = list(user_program_collection.find(query))
        print(f"[Progress Check] Found {len(structure_matches)} structure match(es) for {enrolled_course_code}")

        for program_result in structure_matches:
            enrolled_course["program_uoc"] = program_result.get("program_uoc","")
            enrolled_course["course_category"] = program_result.get("course_category","")
            enrolled_course["program_name"] = program_result.get("program_name","")
            enrolled_course["specialization_name"] = program_result.get("specialization_name","")

            result.append(enrolled_course.copy())
            print(f"[Progress Check] Added to result: {enrolled_course_code} -> {enrolled_course.get('course_category')}")

    
    passed_courses = []
    seen_codes = set()
    total_uoc = 0
    
    for result_course in result:
        code = result_course.get("code")
        if code not in seen_codes:
            if result_course.get("status") == "Taken" and result_course.get("grade") == "Pass":
                seen_codes.add(code)
                uoc_str = course.get("course_uoc", "")
                match = re.search(r"\d+", uoc_str)
                if match:
                    total_uoc += int(match.group())
                    
            passed_courses.append(result_course)


    print(f"[Progress Check] Querying aggregate with: program={program}, spec={specialization}, year={enroll_year}")
    
    structure = list(user_program_collection.aggregate([
        {"$match": {
            "program_code": program, "specialization_code": specialization, "implementation_year": enroll_year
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

    print(f"[Progress Check] Result count: {len(result)}, Structure count: {len(structure)}")
    print(f"[Progress Check] Total UOC: {total_uoc}")
    
    response = {
        "total_uoc": total_uoc,
        "result": result,  # passed_courses 
        "structure": structure
    }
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

# Temporarily store verification codes
email_code_cache = {}

@app.route('/send_code', methods=['POST'])
def send_code():
    data = request.get_json()
    email = data.get("email")
    if not email:
        return jsonify({"status": "error", "msg": "Missing email"}), 400

    # Generate a 6-digit verification code
    code = ''.join(random.choices(string.digits, k=6))
    
    # Save to memory (redis is recommended for production environments)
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

    cache = email_code_cache.get(email)
    if not cache or cache["code"] != code:
        return jsonify({"status": "error", "msg": "Invalid or expired verification code"}), 400
    if cache.get("expires") and cache["expires"] < datetime.utcnow():
        return jsonify({"status": "error", "msg": "Verification code expired"}), 400

    hashed_password = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt())
    result = user_collection.update_one({"email": email}, {"$set": {"password": hashed_password}})
    if result.matched_count == 0:
        return jsonify({"status": "error", "msg": "User not found"}), 404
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
        
    user_type = user_info.get("userType", "")

    # Build user context information
    context_parts = [user_input]
    
    if user_type == "Enrolled":
        passed_list = [course["code"] for course in user_info.get("courses", []) 
                       if course.get("status") == "Taken" and course.get("grade") == "Pass"]
        failed_list = [course["code"] for course in user_info.get("courses", []) 
                       if course.get("status") == "Taken" and course.get("grade") == "Failed"]
        enrolled_list = [course["code"] for course in user_info.get("courses", []) 
                       if course.get("status") == "Enrolled"]
        
        context_parts.append(f"\n[User Info: Degree: {user_info.get('degree', 'N/A')}, "
                           f"Program: {user_info.get('program', 'N/A')}, "
                           f"Enroll Year: {user_info.get('enroll_year', 'N/A')}, "
                           f"Major: {user_info.get('specialization', 'N/A')}")
        if passed_list:
            context_parts.append(f"Passed Courses: {', '.join(passed_list)}")
        if failed_list:
            context_parts.append(f"Failed Courses: {', '.join(failed_list)}")
        if enrolled_list:
            context_parts.append(f"Currently Enrolled: {', '.join(enrolled_list)}")
        context_parts.append("]")
        
    elif user_type == "Prospective":
        bookmark_list = [program.get("Program Code", "") for program in user_info.get("favorite_program", []) 
                        if "Program Code" in program]
        
        context_parts.append(f"\n[User Info:")
        if user_info.get("academic_background"):
            context_parts.append(f"Academic Background: {user_info.get('academic_background')}")
        if user_info.get("interest"):
            context_parts.append(f"Interests: {user_info.get('interest')}")
        if user_info.get("career_aspirations"):
            context_parts.append(f"Career Goals: {user_info.get('career_aspirations')}")
        if bookmark_list:
            context_parts.append(f"Bookmarked Programs: {', '.join(bookmark_list)}")
        context_parts.append("]")

    enhanced_query = "\n".join(context_parts)
    
    print(f"Calling Agent (streaming) - User: {user_id}, Query: {user_input[:50]}...")

    def generate():
        """Generator function - simulate streaming output"""
        buffer = ""
        conv_id = conversation_id
        
        try:
            # Send conversation_id first
            yield json.dumps({"conversation_id": conv_id}) + "\n"
            
            # Call Agent (currently blocking mode)
            result = run_agent(query=enhanced_query, session_id=conv_id)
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
            error_msg = f"\n[ERROR: {str(e)}]\n"
            print(f"Streaming Agent error: {e}")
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


if __name__ == '__main__':
    app.run(port=3900, debug=True)
