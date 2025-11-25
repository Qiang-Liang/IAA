#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Database Migration Script: Add admin_role and college fields to users table
"""

import sqlite3
import os

def migrate_database():
    """Add admin_role and college columns to existing users table"""
    db_path = os.path.join(os.path.dirname(__file__), 'unsw_academic.db')
    
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        # Check if columns already exist
        cursor.execute("PRAGMA table_info(users)")
        columns = [column[1] for column in cursor.fetchall()]
        
        # Add admin_role column if not exists
        if 'admin_role' not in columns:
            print("Adding admin_role column...")
            cursor.execute('ALTER TABLE users ADD COLUMN admin_role TEXT')
            print("✓ admin_role column added")
        else:
            print("admin_role column already exists")
        
        # Add college column if not exists
        if 'college' not in columns:
            print("Adding college column...")
            cursor.execute('ALTER TABLE users ADD COLUMN college TEXT')
            print("✓ college column added")
        else:
            print("college column already exists")
        
        # Update existing admin users to have super_admin role
        print("\nUpdating existing admin users...")
        cursor.execute('''
            UPDATE users 
            SET admin_role = 'super_admin' 
            WHERE userType = 'cadmin' AND admin_role IS NULL
        ''')
        updated_count = cursor.rowcount
        print(f"✓ Updated {updated_count} existing admin(s) to super_admin role")
        
        conn.commit()
        print("\n✅ Migration completed successfully!")
        
        # Display current admin users
        print("\nCurrent admin users:")
        cursor.execute('''
            SELECT user_id, accountName, email, userType, admin_role, college 
            FROM users 
            WHERE userType = 'cadmin'
        ''')
        admins = cursor.fetchall()
        if admins:
            print("\n{:<12} {:<20} {:<30} {:<10} {:<15} {:<10}".format(
                "UserID", "Account Name", "Email", "UserType", "Admin Role", "College"
            ))
            print("-" * 110)
            for admin in admins:
                college_display = admin[5] if admin[5] else "ALL"
                print("{:<12} {:<20} {:<30} {:<10} {:<15} {:<10}".format(
                    admin[0], admin[1], admin[2], admin[3], 
                    admin[4] or "N/A", college_display
                ))
        else:
            print("No admin users found")
        
    except Exception as e:
        print(f"\n❌ Migration failed: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == '__main__':
    print("="*60)
    print("Database Migration: Admin Roles and College Fields")
    print("="*60)
    migrate_database()


