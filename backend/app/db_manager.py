#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
SQLite Database Manager Module
Replaces MongoDB, provides fully localized data storage
"""

import sqlite3
import json
from datetime import datetime
from contextlib import contextmanager
import os
import sys

# Import Redis memory for cache invalidation
try:
    # Add agent module path to import RedisMemory
    project_root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    agent_path = os.path.join(project_root, 'agent')
    if agent_path not in sys.path:
        sys.path.insert(0, agent_path)

    from memory.RedisMemory import UserProfileMemory
    REDIS_AVAILABLE = True
except ImportError:
    REDIS_AVAILABLE = False
    print("[DatabaseManager] Warning: Redis memory not available for cache invalidation")
    
# Mock UpdateResult to mimic MongoDB's return object
class UpdateResult:
    def __init__(self, matched_count, modified_count):
        self.matched_count = matched_count
        self.modified_count = modified_count

class DatabaseManager:
    """SQLite Database Manager"""

    def __init__(self, db_path='unsw_academic.db'):
        """Initialize database connection"""
        # Ensure we use the correct absolute path
        if not os.path.isabs(db_path):
            # Get the directory where this module is located
            module_dir = os.path.dirname(os.path.abspath(__file__))
            db_path = os.path.join(module_dir, db_path)
        self.db_path = db_path
        self.init_database()
    
    @contextmanager
    def get_connection(self):
        """Get database connection (context manager)"""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row  # Support dictionary-style access
        try:
            yield conn
            conn.commit()
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
    
    def init_database(self):
        """Initialize database table structure"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Users table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS users (
                    user_id TEXT PRIMARY KEY,
                    accountName TEXT UNIQUE NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password BLOB NOT NULL,
                    userType TEXT NOT NULL,
                    
                    -- Admin role fields
                    admin_role TEXT,  -- 'super_admin' or 'college_admin'
                    college TEXT,  -- College/Department code (e.g., 'COMP', 'MATH', 'ECON')
                    
                    -- Enrolled/Prospective student fields
                    degree TEXT,
                    program TEXT,
                    enroll_year TEXT,
                    specialization TEXT,
                    courses TEXT,  -- JSON format course list
                    
                    academic_background TEXT,
                    interest TEXT,
                    career_aspirations TEXT,
                    favorite_program TEXT,  -- JSON format bookmarked programs
                    
                    -- Admin fields
                    course_log TEXT,  -- JSON format
                    program_log TEXT,  -- JSON format
                    pdf_upload_log TEXT,  -- JSON format for PDF uploads
                    
                    -- Chat history
                    history TEXT,  -- JSON format chat history
                    
                    -- Timestamps
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    update_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # Program list table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS program_list (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    program_code TEXT UNIQUE NOT NULL,
                    program_name TEXT,
                    data TEXT  -- JSON format complete program data
                )
            ''')
            
            # Courses table
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS courses (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    implementation_year TEXT,
                    course_code TEXT NOT NULL,
                    course_name TEXT,
                    data TEXT,  -- JSON format complete course data
                    UNIQUE(implementation_year, course_code)
                )
            ''')
            
            # Program structure tables (dynamic, created based on program_code)
            # These will be created at runtime
            
            # Migration: Add previous education fields if they don't exist
            try:
                cursor.execute("ALTER TABLE users ADD COLUMN previous_degree TEXT")
                print("Added column: previous_degree")
            except Exception as e:
                if "duplicate column name" not in str(e).lower():
                    print(f"Note: previous_degree column might already exist: {e}")
            
            try:
                cursor.execute("ALTER TABLE users ADD COLUMN previous_program TEXT")
                print("Added column: previous_program")
            except Exception as e:
                if "duplicate column name" not in str(e).lower():
                    print(f"Note: previous_program column might already exist: {e}")
            
            try:
                cursor.execute("ALTER TABLE users ADD COLUMN previous_year TEXT")
                print("Added column: previous_year")
            except Exception as e:
                if "duplicate column name" not in str(e).lower():
                    print(f"Note: previous_year column might already exist: {e}")
            
            print("SQLite database initialized successfully")
    
    def dict_from_row(self, row):
        """Convert sqlite3.Row to dictionary"""
        if row is None:
            return None
        return dict(row)
    
    # ==================== User Related Operations ====================
    
    def create_user(self, user_data):
        """Create new user"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Handle JSON fields
            user_data_copy = user_data.copy()
            if 'courses' in user_data_copy and isinstance(user_data_copy['courses'], list):
                user_data_copy['courses'] = json.dumps(user_data_copy['courses'])
            if 'favorite_program' in user_data_copy and isinstance(user_data_copy['favorite_program'], list):
                user_data_copy['favorite_program'] = json.dumps(user_data_copy['favorite_program'])
            if 'history' in user_data_copy and isinstance(user_data_copy['history'], list):
                user_data_copy['history'] = json.dumps(user_data_copy['history'])
            if 'course_log' in user_data_copy and isinstance(user_data_copy['course_log'], list):
                user_data_copy['course_log'] = json.dumps(user_data_copy['course_log'])
            if 'program_log' in user_data_copy and isinstance(user_data_copy['program_log'], list):
                user_data_copy['program_log'] = json.dumps(user_data_copy['program_log'])
            if 'pdf_upload_log' in user_data_copy and isinstance(user_data_copy['pdf_upload_log'], list):
                user_data_copy['pdf_upload_log'] = json.dumps(user_data_copy['pdf_upload_log'])
            
            # Build SQL
            columns = ', '.join(user_data_copy.keys())
            placeholders = ', '.join(['?' for _ in user_data_copy])
            sql = f'INSERT INTO users ({columns}) VALUES ({placeholders})'
            
            cursor.execute(sql, list(user_data_copy.values()))
            return user_data_copy.get('user_id')
    
    def find_user(self, query, projection=None):
        """Find single user"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Handle $or query specially
            if '$or' in query:
                or_conditions = query['$or']
                or_parts = []
                values = []
                for condition in or_conditions:
                    for key, value in condition.items():
                        or_parts.append(f"{key} = ?")
                        values.append(value)
                where_clause = ' OR '.join(or_parts)
            else:
                # Build WHERE clause
                where_parts = []
                values = []
                for key, value in query.items():
                    if isinstance(value, dict) and '$regex' in value:
                        # Fuzzy query
                        where_parts.append(f"{key} LIKE ?")
                        values.append(f"%{value['$regex']}%")
                    else:
                        where_parts.append(f"{key} = ?")
                        values.append(value)
                
                where_clause = ' AND '.join(where_parts) if where_parts else '1=1'
            
            # Execute query
            cursor.execute(f'SELECT * FROM users WHERE {where_clause}', values)
            row = cursor.fetchone()
            
            if row:
                result = self.dict_from_row(row)
                # Parse JSON fields
                for field in ['courses', 'favorite_program', 'history', 'course_log', 'program_log', 'pdf_upload_log']:
                    if field in result and result[field]:
                        try:
                            result[field] = json.loads(result[field])
                        except:
                            result[field] = []
                
                # Handle projection
                if projection:
                    if projection.get('_id') == 0:
                        pass  # SQLite doesn't have _id
                    # Other projection logic
                    
                return result
            return None
    
    def find_users(self, query={}, projection=None, skip=0, limit=20):
        """Find multiple users (pagination)"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Simplified query (all or by condition)
            if not query:
                cursor.execute(f'SELECT * FROM users LIMIT ? OFFSET ?', (limit, skip))
            else:
                # TODO: Implement complex queries
                cursor.execute(f'SELECT * FROM users LIMIT ? OFFSET ?', (limit, skip))
            
            rows = cursor.fetchall()
            results = []
            for row in rows:
                result = self.dict_from_row(row)
                # Parse JSON fields
                for field in ['courses', 'favorite_program', 'history']:
                    if field in result and result[field]:
                        try:
                            result[field] = json.loads(result[field])
                        except:
                            result[field] = []
                results.append(result)
            return results
    
    def update_user(self, query, update):
        """Update user information"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Handle nested queries like "history.conversation_id"
            user_id = query.get('user_id')
            nested_field_query = None
            nested_field_value = None
            
            # Check for nested field queries
            for key, value in query.items():
                if '.' in key:
                    nested_field_query = key
                    nested_field_value = value
                    break
            
            # Handle update operations
            set_parts = []
            values = []
            
            if '$set' in update:
                for key, value in update['$set'].items():
                    if isinstance(value, (list, dict)):
                        value = json.dumps(value, ensure_ascii=False)
                    set_parts.append(f"{key} = ?")
                    values.append(value)
            
            if '$push' in update:
                # MongoDB's $push operation: add to array
                for key, value in update['$push'].items():
                    # Handle nested field push like "history.$.details"
                    if '.$.' in key:
                        # Example: "history.$.details" means push to details array in matching history item
                        base_field = key.split('.')[0]  # "history"
                        nested_field = key.split('.')[-1]  # "details"
                        
                        # Get current history array
                        cursor.execute(f'SELECT {base_field} FROM users WHERE user_id = ?', (user_id,))
                        row = cursor.fetchone()
                        
                        history_array = []
                        if row and row[base_field]:
                            try:
                                history_array = json.loads(row[base_field])
                            except:
                                history_array = []
                        
                        # Find matching conversation and append to its details
                        found = False
                        for item in history_array:
                            if item.get('conversation_id') == nested_field_value:
                                if nested_field not in item:
                                    item[nested_field] = []
                                item[nested_field].append(value)
                                found = True
                                break
                        
                        if found:
                            set_parts.append(f"{base_field} = ?")
                            values.append(json.dumps(history_array, ensure_ascii=False))
                            print(f"[DEBUG] Nested push successful, updated history array")
                        else:
                            print(f"[DEBUG] No matching conversation found in history array")
                            # Important: If no matching conversation found, return 0 to trigger fallback
                            return UpdateResult(matched_count=0, modified_count=0)
                            
                    else:
                        # Regular push operation
                        cursor.execute(f'SELECT {key} FROM users WHERE user_id = ?', (user_id,))
                        row = cursor.fetchone()
                        if row and row[key]:
                            try:
                                current = json.loads(row[key])
                            except:
                                current = []
                        else:
                            current = []
                        
                        # Add new value
                        if isinstance(value, dict):
                            current.append(value)
                        else:
                            current.append(value)
                        
                        set_parts.append(f"{key} = ?")
                        values.append(json.dumps(current, ensure_ascii=False))
                        print(f"[DEBUG] Regular push to {key}, new array length: {len(current)}")
            
            if '$pull' in update:
                # MongoDB's $pull operation: remove from array
                for key, value in update['$pull'].items():
                    cursor.execute(f'SELECT {key} FROM users WHERE user_id = ?', (user_id,))
                    row = cursor.fetchone()
                    if row and row[key]:
                        try:
                            current = json.loads(row[key])
                            # Remove matching items
                            current = [item for item in current if item != value]
                            set_parts.append(f"{key} = ?")
                            values.append(json.dumps(current, ensure_ascii=False))
                        except:
                            pass
            
            if '$currentDate' in update:
                for key in update['$currentDate'].keys():
                    set_parts.append(f"{key} = CURRENT_TIMESTAMP")
            
            if not set_parts:
                print(f"[DEBUG] No fields to update")
                return UpdateResult(matched_count=0, modified_count=0)
            
            # Build WHERE clause - support multiple query fields
            where_parts = []
            where_values = []
            
            for key, value in query.items():
                if '.' not in key:  # Skip nested field queries for now
                    where_parts.append(f"{key} = ?")
                    where_values.append(value)
            
            if not where_parts:
                print(f"[DEBUG] No valid WHERE conditions")
                return UpdateResult(matched_count=0, modified_count=0)
            
            where_clause = ' AND '.join(where_parts)
            set_clause = ', '.join(set_parts)
            
            # Execute update
            sql = f'UPDATE users SET {set_clause} WHERE {where_clause}'
            print(f"[DEBUG] Executing SQL: {sql[:100]}...")
            cursor.execute(sql, values + where_values)

            rowcount = cursor.rowcount
            print(f"[DEBUG] SQL executed, rows affected: {rowcount}")

            # Get user_id for Redis cache invalidation if not in original query
            if rowcount > 0 and REDIS_AVAILABLE:
                if not user_id:
                    # Try to get user_id from the query result
                    for key, value in query.items():
                        if key == 'email':
                            cursor.execute('SELECT user_id FROM users WHERE email = ?', (value,))
                            row = cursor.fetchone()
                            if row:
                                user_id = row['user_id']
                            break
                
                if user_id:
                    try:
                        user_profile_mem = UserProfileMemory(user_id=user_id)
                        user_profile_mem.mark_updated()
                        print(f"[DEBUG] Marked profile as stale for user {user_id}")
                    except Exception as e:
                        print(f"[DEBUG] Failed to invalidate Redis cache: {e}")

            return UpdateResult(matched_count=rowcount, modified_count=rowcount)
    
    def delete_user(self, query):
        """Delete user"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            user_id = query.get('user_id')
            cursor.execute('DELETE FROM users WHERE user_id = ?', (user_id,))
            rowcount = cursor.rowcount

            # Invalidate Redis cache for this user if deletion was successful
            if rowcount > 0 and user_id and REDIS_AVAILABLE:
                try:
                    user_profile_mem = UserProfileMemory(user_id=user_id)
                    user_profile_mem.clear_user_info()
                    print(f"[DEBUG] Invalidated Redis cache for deleted user {user_id}")
                except Exception as e:
                    print(f"[DEBUG] Failed to invalidate Redis cache: {e}")

            return rowcount
    
    def count_users(self, query):
        """Count users"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            where_parts = []
            values = []
            for key, value in query.items():
                where_parts.append(f"{key} = ?")
                values.append(value)
            
            where_clause = ' AND '.join(where_parts) if where_parts else '1=1'
            cursor.execute(f'SELECT COUNT(*) FROM users WHERE {where_clause}', values)
            return cursor.fetchone()[0]
    
    def find_last_user_by_pattern(self, pattern):
        """Find last user matching pattern (for generating new user_id)"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            # Assume pattern is "^99", find all users starting with 99
            cursor.execute(
                'SELECT * FROM users WHERE user_id LIKE ? ORDER BY user_id DESC LIMIT 1',
                (pattern.replace('^', '') + '%',)
            )
            row = cursor.fetchone()
            return self.dict_from_row(row) if row else None
    
    # ==================== Course and Program Related Operations ====================
    
    def find_programs(self, query={}, projection=None):
        """Find programs"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            if not query or not query.get('$or'):
                cursor.execute('SELECT data FROM program_list')
            else:
                # Handle $or query
                or_conditions = query.get('$or', [])
                programs = []
                cursor.execute('SELECT data FROM program_list')
                rows = cursor.fetchall()
                
                for row in rows:
                    try:
                        program_data = json.loads(row['data'])
                        # Check if matches any condition
                        for condition in or_conditions:
                            for key, value in condition.items():
                                if '$regex' in value:
                                    pattern = value['$regex']
                                    if pattern.lower() in str(program_data.get(key, '')).lower():
                                        programs.append(program_data)
                                        break
                                elif program_data.get(key) == value:
                                    programs.append(program_data)
                                    break
                    except:
                        continue
                
                return programs
            
            rows = cursor.fetchall()
            return [json.loads(row['data']) for row in rows if row['data']]
    
    def insert_program(self, program_data):
        """Insert program data"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            program_code = program_data.get('Program Code')
            
            cursor.execute('''
                INSERT OR REPLACE INTO program_list (program_code, program_name, data)
                VALUES (?, ?, ?)
            ''', (
                program_code,
                program_data.get('Program Name', ''),
                json.dumps(program_data, ensure_ascii=False)
            ))
    
    def find_courses(self, query={}, table_name='courses'):
        """Find courses from specified table"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Check if table exists, if not create it
            cursor.execute('''
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name=?
            ''', (table_name,))
            
            if not cursor.fetchone():
                print(f"[find_courses] Table {table_name} does not exist, creating it...")
                # Create the table with same structure as courses table
                cursor.execute(f'''
                    CREATE TABLE IF NOT EXISTS {table_name} (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        implementation_year TEXT,
                        course_code TEXT NOT NULL,
                        course_name TEXT,
                        course_uoc TEXT,
                        data TEXT,
                        UNIQUE(implementation_year, course_code)
                    )
                ''')
                conn.commit()
                print(f"[find_courses] Table {table_name} created successfully!")
                # Return empty list since the table was just created
                return []
            
            where_parts = []
            values = []
            
            for key, value in query.items():
                # Use column names directly for faster queries
                if key in ['implementation_year', 'course_code', 'course_uoc']:
                    if isinstance(value, dict) and '$regex' in value:
                        pattern = value['$regex'].replace('^', '').replace('$', '')
                        where_parts.append(f"{key} LIKE ?")
                        values.append(f"%{pattern}%")
                    else:
                        where_parts.append(f"{key} = ?")
                        values.append(value)
                else:
                    # For other fields, use json_extract
                    if isinstance(value, dict) and '$regex' in value:
                        where_parts.append(f"json_extract(data, '$.{key}') LIKE ?")
                        values.append(f"%{value['$regex']}%")
                    else:
                        where_parts.append(f"json_extract(data, '$.{key}') = ?")
                        values.append(value)
            
            where_clause = ' AND '.join(where_parts) if where_parts else '1=1'
            sql = f'SELECT data FROM {table_name} WHERE {where_clause}'
            
            cursor.execute(sql, values)
            rows = cursor.fetchall()
            return [json.loads(row['data']) for row in rows if row['data']]
    
    def insert_or_update_course(self, course_data, table_name='courses'):
        """Insert or update course"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Ensure table exists
            cursor.execute('''
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name=?
            ''', (table_name,))
            
            if not cursor.fetchone():
                print(f"[insert_or_update_course] Table {table_name} does not exist, creating it...")
                cursor.execute(f'''
                    CREATE TABLE IF NOT EXISTS {table_name} (
                        id INTEGER PRIMARY KEY AUTOINCREMENT,
                        implementation_year TEXT,
                        course_code TEXT NOT NULL,
                        course_name TEXT,
                        course_uoc TEXT,
                        data TEXT,
                        UNIQUE(implementation_year, course_code)
                    )
                ''')
                conn.commit()
            
            cursor.execute(f'''
                INSERT OR REPLACE INTO {table_name} (implementation_year, course_code, course_name, course_uoc, data)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                course_data.get('implementation_year'),
                course_data.get('course_code'),
                course_data.get('course_name'),
                course_data.get('course_uoc'),
                json.dumps(course_data, ensure_ascii=False)
            ))
    
    # ==================== Program Structure Related (Dynamic Tables) ====================
    
    def create_program_structure_table(self, program_code):
        """Create structure table for specific program"""
        table_name = f"program_{program_code}_2023_2025_structure"
        
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(f'''
                CREATE TABLE IF NOT EXISTS {table_name} (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    data TEXT  -- JSON format stores complete structure data
                )
            ''')
    
    def find_program_structure(self, program_code, query={}):
        """Find program structure"""
        table_name = f"program_{program_code}_2023_2025_structure"
        
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Check if table exists
            cursor.execute('''
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name=?
            ''', (table_name,))
            
            if not cursor.fetchone():
                return []
            
            # Query data
            cursor.execute(f'SELECT data FROM {table_name}')
            rows = cursor.fetchall()
            
            results = []
            for row in rows:
                try:
                    data = json.loads(row['data'])
                    # Filter logic with $regex support
                    match = True
                    for key, value in query.items():
                        if isinstance(value, dict) and '$regex' in value:
                            # Handle regex query
                            import re
                            pattern = value['$regex'].replace('^', '').replace('$', '')
                            options = value.get('$options', '')
                            flags = re.IGNORECASE if 'i' in options else 0
                            if not re.match(pattern, str(data.get(key, '')), flags):
                                match = False
                                break
                        else:
                            # Simple equality
                            if data.get(key) != value:
                                match = False
                                break
                    if match:
                        results.append(data)
                except Exception as e:
                    print(f"[find_program_structure] Error parsing row: {e}")
                    continue
            
            return results
    
    def insert_program_structure(self, program_code, structure_data):
        """Insert program structure data"""
        table_name = f"program_{program_code}_2023_2025_structure"
        self.create_program_structure_table(program_code)
        
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(f'''
                INSERT INTO {table_name} (data)
                VALUES (?)
            ''', (json.dumps(structure_data, ensure_ascii=False),))
    
    def aggregate_program_structure(self, program_code, pipeline):
        """Aggregate query (simplified version, simulates MongoDB aggregate)"""
        table_name = f"program_{program_code}_2023_2025_structure"
        
        print(f"[Aggregate] Table: {table_name}")
        
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # Check if table exists
            cursor.execute('''
                SELECT name FROM sqlite_master 
                WHERE type='table' AND name=?
            ''', (table_name,))
            
            if not cursor.fetchone():
                print(f"[Aggregate] Table {table_name} does not exist!")
                return []
            
            # Get all data
            cursor.execute(f'SELECT data FROM {table_name}')
            rows = cursor.fetchall()
            
            print(f"[Aggregate] Total rows in table: {len(rows)}")
            
            all_data = []
            for row in rows:
                try:
                    data_obj = json.loads(row['data'])
                    all_data.append(data_obj)
                except Exception as e:
                    print(f"[Aggregate] Failed to parse row: {e}")
                    continue
            
            print(f"[Aggregate] Parsed {len(all_data)} records")
            if all_data:
                sample = all_data[0]
                print(f"[Aggregate] Sample data keys: {list(sample.keys())}")
                print(f"[Aggregate] Sample: program={sample.get('program_code')}, spec={sample.get('specialization_code')}, year={sample.get('implementation_year')} or {sample.get('year')}")
            
            # Process pipeline (simplified version)
            for stage in pipeline:
                if '$match' in stage:
                    # Filter
                    match_query = stage['$match']
                    print(f"[Aggregate] $match query: {match_query}")
                    before_count = len(all_data)
                    all_data = [d for d in all_data 
                               if all(d.get(k) == v for k, v in match_query.items())]
                    print(f"[Aggregate] After $match: {before_count} -> {len(all_data)} records")
                
                elif '$group' in stage:
                    # Group (simplified: return unique combinations only)
                    group_spec = stage['$group']
                    seen = set()
                    grouped = []
                    
                    for data in all_data:
                        key_values = []
                        for k in group_spec['_id'].values():
                            field_name = k.replace('$', '')
                            key_values.append(data.get(field_name, ''))
                        
                        key = tuple(key_values)
                        if key not in seen:
                            seen.add(key)
                            grouped.append(data)
                    
                    all_data = grouped
                
                elif '$project' in stage:
                    # Projection (select fields)
                    project_spec = stage['$project']
                    projected = []
                    
                    for data in all_data:
                        new_doc = {}
                        for new_key, field_spec in project_spec.items():
                            if new_key == '_id' and field_spec == 0:
                                continue
                            elif isinstance(field_spec, str) and field_spec.startswith('$_id.'):
                                # Extract field from _id
                                field_name = field_spec.replace('$_id.', '')
                                new_doc[new_key] = data.get(field_name)
                            else:
                                new_doc[new_key] = data.get(new_key)
                        projected.append(new_doc)
                    
                    all_data = projected
            
            return all_data
    
    # ==================== Helper Methods ====================
    
    def count_documents(self, collection, query):
        """Count documents (compatible with MongoDB interface)"""
        if collection == 'users' or collection == 'user':
            return self.count_users(query)
        # Other collections can be extended
        return 0


# Global database instance
db = DatabaseManager()


# ==================== MongoDB Compatible Interface ====================
# Provides MongoDB-like interface for easy migration

class MockCollection:
    """Simulates MongoDB Collection interface"""
    
    def __init__(self, collection_name, db_manager):
        self.name = collection_name
        self.db = db_manager
    
    def find_one(self, query, projection=None):
        """Find single document"""
        if self.name == 'user' or self.name == 'users':
            return self.db.find_user(query, projection)
        elif self.name.startswith('courses'):
            # For courses, return first match - pass table name
            results = self.db.find_courses(query, table_name=self.name)
            return results[0] if results else None
        elif self.name == 'program_list':
            results = self.db.find_programs(query, projection)
            return results[0] if results else None
        return None
    
    def find(self, query={}, projection=None):
        """Find multiple documents"""
        if self.name == 'user' or self.name == 'users':
            return self.db.find_users(query, projection, skip=0, limit=1000)
        elif self.name == 'program_list':
            return self.db.find_programs(query, projection)
        elif self.name.startswith('courses'):
            # Pass table name to find_courses
            return self.db.find_courses(query, table_name=self.name)
        elif self.name.startswith('program_') and '_structure' in self.name:
            # For program structure tables
            program_code = self.name.replace('program_', '').replace('_2023_2025_structure', '')
            return self.db.find_program_structure(program_code, query)
        return []
    
    def insert_one(self, document):
        """Insert single document"""
        if self.name == 'user' or self.name == 'users':
            return self.db.create_user(document)
        elif self.name == 'program_list':
            return self.db.insert_program(document)
        elif self.name.startswith('courses'):
            # Pass table name for dynamic course tables
            return self.db.insert_or_update_course(document, table_name=self.name)
        elif self.name.startswith('program_') and '_structure' in self.name:
            # For program structure tables
            program_code = self.name.replace('program_', '').replace('_2023_2025_structure', '')
            return self.db.insert_program_structure(program_code, document)
        return None
    
    def update_one(self, query, update):
        """Update single document"""
        if self.name == 'user' or self.name == 'users':
            return self.db.update_user(query, update)
        return UpdateResult(matched_count=0, modified_count=0)
    
    def delete_one(self, query):
        """Delete single document"""
        if self.name == 'user' or self.name == 'users':
            return self.db.delete_user(query)
        return 0
    
    def count_documents(self, query):
        """Count documents"""
        return self.db.count_documents(self.name, query)
    
    def replace_one(self, query, replacement):
        """Replace single document"""
        if self.name == 'user' or self.name == 'users':
            # For user collection, use update with $set
            return self.db.update_user(query, {'$set': replacement})
        elif self.name.startswith('courses'):
            # For courses, use insert_or_update
            self.db.insert_or_update_course(replacement)
            return UpdateResult(matched_count=1, modified_count=1)
        elif self.name.startswith('program_') and '_structure' in self.name:
            # For program structure tables
            program_code = self.name.replace('program_', '').replace('_2023_2025_structure', '')
            # In SQLite mode, we need to delete and reinsert
            # This is a simplified implementation
            self.db.insert_program_structure(program_code, replacement)
            return UpdateResult(matched_count=1, modified_count=1)
        return UpdateResult(matched_count=0, modified_count=0)
    
    def skip(self, n):
        """Skip n records (method chaining)"""
        self._skip = n
        return self
    
    def limit(self, n):
        """Limit to n records (method chaining)"""
        self._limit = n
        return self
    
    def __iter__(self):
        """Support iteration"""
        results = self.find({})
        return iter(results)
    
    def aggregate(self, pipeline):
        """Aggregate query"""
        # Assume program structure query
        if 'program_' in self.name and '_structure' in self.name:
            program_code = self.name.replace('program_', '').replace('_2023_2025_structure', '')
            return self.db.aggregate_program_structure(program_code, pipeline)
        return []


def get_mock_mongodb():
    """Get simulated MongoDB interface"""
    return {
        'user_collection': MockCollection('user', db),
        'program_list_collection': MockCollection('program_list', db),
        'courses_collection': MockCollection('courses_2023_2025', db),
        'academic_db': db  # For dynamically creating collections
    }

