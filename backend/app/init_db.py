#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
SQLite Database Initialization Script
Create initial admin account and sample data
"""

from db_manager import db
import bcrypt
from datetime import datetime
import pytz
import json

def init_admin_user():
    """Create default admin account"""
    
    # Check if admin already exists
    existing_admin = db.find_user({"userType": "sadmin"})
    if existing_admin:
        print("Admin account already exists, skipping creation")
        return
    
    # Create admin
    admin_password = "admin123"  # Default password
    hashed_password = bcrypt.hashpw(admin_password.encode(), bcrypt.gensalt())
    
    admin_data = {
        "user_id": "99000000",
        "accountName": "admin",
        "email": "admin@unsw.edu.au",
        "password": hashed_password,
        "userType": "sadmin",
        "degree": "",
        "program": "",
        "enroll_year": "",
        "specialization": "",
        "courses": "[]",
        "academic_background": "",
        "interest": "",
        "career_aspirations": "",
        "favorite_program": "[]",
        "history": "[]",
        "created_at": datetime.now(pytz.timezone("Australia/Sydney")).isoformat()
    }
    
    db.create_user(admin_data)
    print("Admin account created successfully!")
    print(f"   User ID: {admin_data['user_id']}")
    print(f"   Password: {admin_password}")


def init_sample_student():
    """Create sample student account"""
    
    # Check if already exists
    existing = db.find_user({"user_id": "99000001"})
    if existing:
        print("Sample student account already exists, skipping creation")
        return
    
    # Create Enrolled student
    student_password = "student123"
    hashed_password = bcrypt.hashpw(student_password.encode(), bcrypt.gensalt())
    
    student_data = {
        "user_id": "99000001",
        "accountName": "test_student",
        "email": "student@unsw.edu.au",
        "password": hashed_password,
        "userType": "Enrolled",
        "degree": "Master",
        "program": "8543",
        "enroll_year": "2023",
        "specialization": "COMPA1",
        "courses": json.dumps([
            {"code": "COMP9900", "status": "Taken", "grade": "Pass"},
            {"code": "COMP9321", "status": "Taken", "grade": "Pass"},
            {"code": "COMP9444", "status": "Enrolled", "grade": None}
        ]),
        "academic_background": "",
        "interest": "",
        "career_aspirations": "",
        "favorite_program": "[]",
        "history": "[]",
        "created_at": datetime.now(pytz.timezone("Australia/Sydney")).isoformat()
    }
    
    db.create_user(student_data)
    print("Sample student account created successfully!")
    print(f"   User ID: {student_data['user_id']}")
    print(f"   Password: {student_password}")


def init_sample_programs():
    """Initialize sample program data"""
    
    sample_programs = [
        {
            "Program Code": "8543",
            "Program Name": "Master of Information Technology",
            "Faculty": "Engineering",
            "Study Level": "Postgraduate",
            "Duration": "2 years"
        },
        {
            "Program Code": "3778",
            "Program Name": "Bachelor of Computer Science",
            "Faculty": "Engineering",
            "Study Level": "Undergraduate",
            "Duration": "3 years"
        }
    ]
    
    for program in sample_programs:
        try:
            db.insert_program(program)
            print(f"Program added: {program['Program Code']} - {program['Program Name']}")
        except:
            print(f"Program already exists: {program['Program Code']}")


def main():
    """Main initialization function"""
    print("=" * 60)
    print("Initializing SQLite Database")
    print("=" * 60)
    
    # Initialize table structure (already done automatically in db_manager)
    print("\n1. Creating database table structure...")
    db.init_database()
    
    # Create admin account
    print("\n2. Creating admin account...")
    init_admin_user()
    
    # Create sample student
    print("\n3. Creating sample student account...")
    import json  # Need to import json
    init_sample_student()
    
    # Initialize sample programs
    print("\n4. Initializing sample programs...")
    init_sample_programs()
    
    print("\n" + "=" * 60)
    print("Database initialization completed!")
    print("=" * 60)
    print("\nDefault account information:")
    print("   Admin  - user_id: 99000000, password: admin123")
    print("   Student - user_id: 99000001, password: student123")
    print("\nYou can now start the backend:")
    print("   cd backend")
    print("   python app/backend_system.py")
    print("=" * 60)


if __name__ == '__main__':
    main()

