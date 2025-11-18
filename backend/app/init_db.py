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
    """Create default super admin account"""
    
    # Check if admin already exists
    existing_admin = db.find_user({"userType": "sadmin"})
    if existing_admin:
        print("Super admin account already exists, skipping creation")
        return
    
    # Create super admin
    admin_password = "admin123"  # Default password
    hashed_password = bcrypt.hashpw(admin_password.encode(), bcrypt.gensalt())
    
    admin_data = {
        "user_id": "99000000",
        "accountName": "admin",
        "email": "admin@unsw.edu.au",
        "password": hashed_password,
        "userType": "sadmin",
        "admin_role": "super_admin",
        "college": "",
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
    print("Super admin account created successfully!")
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
        "userType": "enrolled",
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


def init_college_admins():
    """Create college administrator accounts"""
    
    college_admins = [
        {
            "user_id": "99000002",
            "accountName": "Engineering Admin",
            "email": "engineering.admin@unsw.edu.au",
            "college": "COMP",
            "password": "comp123"
        },
        {
            "user_id": "99000003",
            "accountName": "Business Admin",
            "email": "business.admin@unsw.edu.au",
            "college": "ECON",
            "password": "econ123"
        },
        {
            "user_id": "99000004",
            "accountName": "Arts Admin",
            "email": "arts.admin@unsw.edu.au",
            "college": "ARTS",
            "password": "arts123"
        },
        {
            "user_id": "99000005",
            "accountName": "Science Admin",
            "email": "science.admin@unsw.edu.au",
            "college": "MATH",
            "password": "math123"
        }
    ]
    
    created_count = 0
    for admin in college_admins:
        # Check if already exists
        existing = db.find_user({"user_id": admin["user_id"]})
        if existing:
            print(f"   {admin['accountName']} already exists, skipping")
            continue
        
        # Create college admin
        password = admin.pop("password")
        hashed_password = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
        
        admin_data = {
            "user_id": admin["user_id"],
            "accountName": admin["accountName"],
            "email": admin["email"],
            "password": hashed_password,
            "userType": "cadmin",
            "admin_role": "college_admin",
            "college": admin["college"],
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
        print(f"   {admin['accountName']} created (college: {admin['college']}, password: {password})")
        created_count += 1
    
    if created_count > 0:
        print(f"   Total {created_count} college admin(s) created")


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
    
    # Create super admin account
    print("\n2. Creating super admin account...")
    init_admin_user()
    
    # Create college admin accounts
    print("\n3. Creating college admin accounts...")
    init_college_admins()
    
    # Create sample student
    print("\n4. Creating sample student account...")
    init_sample_student()
    
    # Initialize sample programs
    print("\n5. Initializing sample programs...")
    init_sample_programs()
    
    print("\n" + "=" * 60)
    print("Database initialization completed!")
    print("=" * 60)
    print("\nDefault account information:")
    print("=" * 60)
    print("Super Admin:")
    print("   user_id: 99000000, password: admin123")
    print("\nCollege Admins:")
    print("   COMP (Engineering): user_id: 99000002, password: comp123")
    print("   ECON (Business):    user_id: 99000003, password: econ123")
    print("   ARTS (Arts):        user_id: 99000004, password: arts123")
    print("   MATH (Science):     user_id: 99000005, password: math123")
    print("\nStudent:")
    print("   user_id: 99000001, password: student123")
    print("=" * 60)
    print("\nYou can now start the backend:")
    print("   cd backend")
    print("   python app/backend_system.py")
    print("=" * 60)


if __name__ == '__main__':
    main()

