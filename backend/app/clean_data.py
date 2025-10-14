#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Clean courses and program structure data from database"""

import sqlite3

db_path = "unsw_academic.db"

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

print("="*60)
print("Database Cleanup")
print("="*60)

# 1. Clean courses table
print("\n[1/3] Cleaning courses table...")
cursor.execute("DELETE FROM courses")
deleted_courses = cursor.rowcount
print(f"   Deleted {deleted_courses} course records")

# 2. Find and delete all program_*_structure tables
print("\n[2/3] Finding and deleting all program structure tables...")
cursor.execute("""
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name LIKE 'program_%_structure'
""")
tables = cursor.fetchall()

if tables:
    for (table_name,) in tables:
        cursor.execute(f"DROP TABLE {table_name}")
        print(f"   Dropped table: {table_name}")
else:
    print("   No program structure tables found")

# 3. Clear upload logs for cadmin users
print("\n[3/3] Clearing upload logs for cadmin users...")
cursor.execute("""
    UPDATE users 
    SET course_log = '[]', program_log = '[]'
    WHERE userType = 'cadmin'
""")
updated_users = cursor.rowcount
print(f"   Cleared upload logs for {updated_users} cadmin user(s)")

conn.commit()
conn.close()

print("\n" + "="*60)
print("Cleanup completed!")
print("="*60)
print("\nPreserved data:")
print("  ✓ User accounts (sadmin, cadmin, enrolled, prospective)")
print("  ✓ Program list data")
print("\nDeleted data:")
print("  ✗ All courses in courses table")
print("  ✗ All program structure tables")
print("  ✗ Upload logs for cadmin users")
print("\nYou can now re-upload courses and programs!")
print("="*60)

