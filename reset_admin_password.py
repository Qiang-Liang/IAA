#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script to reset admin password for testing
"""

import sqlite3
import bcrypt
import os

# Get the database path
db_path = os.path.join('backend', 'app', 'unsw_academic.db')

if not os.path.exists(db_path):
    print(f"Database not found at {db_path}")
    exit(1)

# Connect to database
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# New password for admin
new_password = "admin123"
hashed_password = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt())

# Update admin password
cursor.execute('''
    UPDATE users
    SET password = ?
    WHERE user_id = ?
''', (hashed_password, '99000000'))

conn.commit()

# Verify the update
cursor.execute('SELECT user_id, accountName FROM users WHERE user_id = ?', ('99000000',))
user = cursor.fetchone()

if user:
    print(f"[SUCCESS] Password reset successfully for user: {user[1]} (ID: {user[0]})")
    print(f"  New password: {new_password}")
    print(f"  You can now login with:")
    print(f"    User ID: 99000000")
    print(f"    Password: {new_password}")
else:
    print("[ERROR] Admin user not found")

conn.close()