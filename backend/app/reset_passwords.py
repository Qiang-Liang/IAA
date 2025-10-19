#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Reset all user passwords to working defaults
"""
import sqlite3
import bcrypt
import sys

def reset_all_passwords():
    """Reset all passwords to valid bcrypt hashes"""

    # Connect to the database
    conn = sqlite3.connect('unsw_academic.db')
    cursor = conn.cursor()

    # Define default passwords for different user types
    default_passwords = {
        'sadmin': 'admin123',
        'cadmin': 'cadmin123',
        'Enrolled': 'student123',
        'Prospective': 'student123',
    }

    # Get all users
    cursor.execute('SELECT user_id, accountName, email, userType FROM users')
    users = cursor.fetchall()

    print(f"Found {len(users)} users to update")
    print("-" * 60)

    for user in users:
        user_id, account_name, email, user_type = user

        # Determine password based on user type
        if user_type in default_passwords:
            password = default_passwords[user_type]
        else:
            password = 'default123'

        # Generate proper bcrypt hash
        hashed_password = bcrypt.hashpw(password.encode(), bcrypt.gensalt())

        # Update the password in the database
        cursor.execute(
            'UPDATE users SET password = ? WHERE user_id = ?',
            (hashed_password, user_id)
        )

        print(f"[OK] Updated {account_name} (ID: {user_id}, Type: {user_type})")
        print(f"  Email: {email}")
        print(f"  New password: {password}")
        print("-" * 40)

    # Commit changes
    conn.commit()

    print("\n" + "=" * 60)
    print("PASSWORD RESET COMPLETE!")
    print("=" * 60)
    print("\nYou can now login with these credentials:")
    print("\nAdmin Account:")
    print("  User ID: 99000000")
    print("  Password: admin123")
    print("\nStudent Account:")
    print("  User ID: 99000001")
    print("  Password: student123")
    print("\nCourse Admin Account:")
    print("  User ID: 99000003")
    print("  Password: cadmin123")

    conn.close()

if __name__ == '__main__':
    try:
        reset_all_passwords()
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)