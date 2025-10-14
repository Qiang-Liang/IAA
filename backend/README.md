# Backend - Intelligent Academic Advisor

This directory contains the Flask-based backend server for the Intelligent Academic Advisor system.

---

## Overview

The backend provides RESTful APIs for user management, academic data handling, course/program uploads, progress tracking, and AI-powered chat functionality. It uses SQLite for data persistence and integrates with a LangGraph-based AI agent for intelligent academic advising.

---

## Architecture

### Technology Stack

- **Framework**: Flask 2.x
- **Database**: SQLite 3
- **Authentication**: JWT (JSON Web Tokens)
- **Password Security**: bcrypt
- **AI Integration**: LangGraph + Gemini API
- **CORS**: flask-cors

### Database Design

The backend uses SQLite with the following main tables:

- `users` - User accounts and profiles
- `courses` - Course information catalog
- `program_list` - Academic program metadata
- `program_{code}_2023_2025_structure` - Dynamic tables for program structures

---

## Directory Structure

```
backend/
├── app/
│   ├── backend_system.py      # Main Flask application
│   ├── db_manager.py          # Database abstraction layer
│   ├── init_db.py             # Database initialization script
│   ├── clean_data.py          # Data cleanup utility
│   ├── check_db_status.py     # Database status checker
│   ├── check_history.py       # Chat history checker
│   ├── unsw_academic.db       # SQLite database file
│   └── faiss_idx/             # FAISS vector index for AI
├── tests/
│   └── test_backend.py        # Unit tests
└── backend_tests.md           # Testing documentation
```

---

## File Descriptions

### Core Application Files

**backend_system.py**

The main Flask application containing all API endpoints:

- User authentication and management
- Course and program upload handling
- Academic progress checking
- AI chat interface (streaming and non-streaming)
- Program list and bookmarking
- Email verification

Key features:
- JWT-based authentication
- SQLite database integration
- AI Agent integration with fallback mode
- File upload processing (JSON, PDF)
- Real-time chat streaming

**db_manager.py**

Database abstraction layer that simulates MongoDB interface over SQLite:

- `DatabaseManager` class for SQLite operations
- `MockCollection` class for MongoDB-compatible API
- Support for complex queries (regex, aggregation)
- Transaction management
- JSON field handling

**init_db.py**

Database initialization script:

- Creates database schema
- Initializes default admin account (99000000/admin123)
- Creates sample student account (99000001/student123)
- Sets up initial program data

**clean_data.py**

Utility script for database cleanup:

- Removes all course records
- Drops program structure tables
- Clears upload logs for course administrators
- Preserves user accounts

---

## API Endpoints

### Authentication

```
POST   /users/login              # User login
POST   /users                    # User registration
POST   /email/send-code          # Send verification code
POST   /users/reset-password     # Reset password with code
```

### User Management

```
GET    /users                    # Get user list (paginated)
GET    /users/me                 # Get current user info
PUT    /users/me                 # Update current user
PUT    /users/{id}               # Update user by admin
DELETE /users/{id}               # Delete user
PATCH  /users/{id}/reset-password  # Reset user password
```

### Course & Program Upload

```
POST   /course_info_upload       # Upload course JSON
GET    /course_info_upload       # Get course upload history
POST   /program_info_upload      # Upload program JSON
GET    /program_info_upload      # Get program upload history
POST   /course_profile_upload    # Upload student transcript PDF
```

### Academic Progress

```
GET    /program_check            # Get student progress data
GET    /program_list             # Get available programs
POST   /users/me/bookmark        # Bookmark a program
```

### AI Chat

```
POST   /chat                     # AI chat (blocking mode)
POST   /chat_stream              # AI chat (streaming mode)
GET    /chat_recall              # Recall chat history
```

---

## Database Schema

### Users Table

```sql
CREATE TABLE users (
    user_id TEXT PRIMARY KEY,
    accountName TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password BLOB NOT NULL,
    userType TEXT NOT NULL,
    degree TEXT,
    program TEXT,
    enroll_year TEXT,
    specialization TEXT,
    courses TEXT,              -- JSON array
    academic_background TEXT,
    interest TEXT,
    career_aspirations TEXT,
    favorite_program TEXT,     -- JSON array
    history TEXT,              -- JSON array
    course_log TEXT,           -- JSON array (cadmin only)
    program_log TEXT,          -- JSON array (cadmin only)
    created_at TEXT,
    update_at TEXT
)
```

### Courses Table

```sql
CREATE TABLE courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    implementation_year TEXT,
    course_code TEXT NOT NULL,
    course_name TEXT,
    data TEXT,                 -- JSON format
    UNIQUE(implementation_year, course_code)
)
```

### Program List Table

```sql
CREATE TABLE program_list (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    program_code TEXT UNIQUE,
    program_name TEXT,
    data TEXT                  -- JSON format
)
```

### Program Structure Tables (Dynamic)

```sql
CREATE TABLE program_{code}_2023_2025_structure (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    data TEXT                  -- JSON format
)
```

---

## User Roles

### System Administrator (sadmin)

- Manage user accounts
- Create/edit/delete users
- Reset passwords
- View all user data

### Course Administrator (cadmin)

- Upload course information (JSON)
- Upload program structures (JSON)
- View upload history
- Manage academic catalog

### Enrolled Student (enrolled)

- Chat with AI advisor
- View program list
- Check academic progress
- Track completed/enrolled courses

### Prospective Student (prospective)

- Chat with AI advisor
- Browse program catalog
- Bookmark favorite programs
- Explore course offerings

---

## Setup and Installation

### Prerequisites

- Python 3.9 or higher
- pip (Python package manager)

### Installation Steps

1. Navigate to the backend app directory:
   ```bash
   cd backend/app
   ```

2. Install dependencies:
   ```bash
   pip install -r ../../requirements.txt
   ```

3. Initialize the database:
   ```bash
   python init_db.py
   ```

4. (Optional) Configure AI Agent:
   Create `agent/.env` file with your Gemini API key:
   ```
   GEMINI_API_KEY=your_api_key_here
   ```

---

## Running the Server

### Development Mode

```bash
cd backend/app
python backend_system.py
```

The server will start on `http://localhost:3900`

### Production Mode

For production deployment, use a WSGI server:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:3900 backend_system:app
```

---

## Database Management

### Initialize Database

Creates tables and default accounts:

```bash
python init_db.py
```

Default accounts created:
- Admin: 99000000 / admin123
- Student: 99000001 / student123

### Clean Database

Remove courses and program structures while preserving users:

```bash
python clean_data.py
```

### Check Database Status

View database contents and statistics:

```bash
python check_db_status.py
```

### Check Chat History

View user conversation history:

```bash
python check_history.py
```

---

## API Usage Examples

### User Login

```bash
curl -X POST http://localhost:3900/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "99000001",
    "password": "student123"
  }'
```

Response:
```json
{
  "status": "Success",
  "user_id": "99000001",
  "token": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

### Get Current User Info

```bash
curl -X GET http://localhost:3900/users/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Upload Course

```bash
curl -X POST http://localhost:3900/course_info_upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@course_data.json"
```

### Upload Program

```bash
curl -X POST http://localhost:3900/program_info_upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@program_data.json"
```

### Check Academic Progress

```bash
curl -X GET http://localhost:3900/program_check \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Data Formats

### Course JSON Format

```json
{
  "implementation_year": "2025",
  "course_code": "COMP9900",
  "course_name": "Information Technology Project",
  "course_uoc": "6 UOC",
  "course_link": "https://...",
  "offering_terms": "Term 1, Term 2, Term 3",
  "campus": "Sydney",
  "undergraduate_course": "No",
  "postgraduate_course": "Yes",
  "course_description": "...",
  "prerequisites": "...",
  "exclusion_courses": "",
  "course_outline_url": "https://...",
  "source_programs": "8543"
}
```

### Program JSON Format

```json
{
  "area": "Computer Science",
  "study_level": "Postgraduate",
  "program_code": "8543",
  "program_name": "Master of Information Technology",
  "program_uoc": "96",
  "program_link": "https://...",
  "program_faculty": "Faculty of Engineering",
  "year": "2025",
  "specializations": [
    {
      "specialization_code": "COMPCS",
      "specialization_name": "Computer Science (8543)",
      "specialization_uoc": "96",
      "specialization_link": "https://...",
      "structures": [
        {
          "course_category": "Core Courses",
          "credit_requirement": "24",
          "sub_option": [
            {
              "sub_category": "",
              "sub_credit_requirement": "",
              "courses": ["COMP9900", "COMP9321", "COMP9444"]
            }
          ]
        }
      ]
    }
  ]
}
```

---

## Testing

### Run All Tests

```bash
cd backend
pytest tests/test_backend.py -v
```

### Run Specific Test

```bash
pytest tests/test_backend.py::test_login_success -v
```

### Coverage Report

```bash
pytest tests/test_backend.py --cov=app --cov-report=html
```

See `backend_tests.md` for detailed testing documentation.

---

## Configuration

### Environment Variables

- `FLASK_APP` - Flask application module (default: app.backend_system)
- `FLASK_ENV` - Environment mode (development/production)
- `SECRET_KEY` - JWT secret key (configured in code)

### Database Configuration

Database location: `backend/app/unsw_academic.db`

To change database location, modify `db_path` in `db_manager.py`.

### AI Agent Configuration

AI Agent configuration is located in `agent/.env`:

```
GEMINI_API_KEY=your_gemini_api_key
```

If the agent module is unavailable, the system runs in fallback mode.

---

## Migration from MongoDB to SQLite

This backend was migrated from MongoDB to SQLite for local deployment. Key changes:

### Database Layer

- Replaced PyMongo with direct SQLite3 operations
- Implemented `MockCollection` class to simulate MongoDB interface
- Added support for MongoDB-style queries (regex, aggregation)

### Data Storage

- Users: Migrated to SQLite users table
- Courses: Migrated to SQLite courses table
- Programs: JSON storage in program_list table
- Structures: Dynamic tables per program

### Query Compatibility

The `MockCollection` class provides MongoDB-compatible methods:
- `find()` - Query multiple documents
- `find_one()` - Query single document
- `insert_one()` - Insert document
- `update_one()` - Update document
- `delete_one()` - Delete document
- `aggregate()` - Aggregation pipeline (simplified)

---

## Troubleshooting

### Database Locked Error

If you encounter "database is locked" errors:

1. Stop all backend processes
2. Close any database browser connections
3. Restart the backend server

### Port Already in Use

If port 3900 is occupied:

```bash
# Windows
netstat -ano | findstr :3900
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3900 | xargs kill -9
```

### Authentication Issues

If token authentication fails:

- Check if token has expired (2-hour lifetime)
- Verify Authorization header format: `Bearer <token>`
- Re-login to obtain a new token

### Upload Failures

If course/program uploads fail:

- Verify JSON format matches the schema
- Check all required fields are present
- Empty strings are allowed for optional fields
- Ensure user has cadmin role

---

## Performance Considerations

### Database Optimization

- Indexes on user_id, course_code, implementation_year
- JSON storage for flexible schema
- Connection pooling via context managers

### Query Efficiency

- Direct column queries for indexed fields
- JSON extraction for complex fields
- Pagination support for large result sets

### Caching

- Email verification codes cached in memory
- Token validation uses JWT expiry
- No Redis dependency for simplicity

---

## Security Features

### Password Security

- bcrypt hashing with automatic salt generation
- Passwords never stored in plain text
- Minimum password strength enforced

### Token Management

- 2-hour token expiration
- Secure token generation with HS256
- Token verification on protected routes

### Input Validation

- Required field validation
- Email format verification
- SQL injection prevention via parameterized queries
- File type validation for uploads

---

## API Response Formats

### Success Response

```json
{
  "status": "Success",
  "data": { ... }
}
```

### Error Response

```json
{
  "status": "error",
  "msg": "Error description"
}
```

### Paginated Response

```json
{
  "page": 1,
  "size": 20,
  "user": [ ... ]
}
```

---

## Development Guidelines

### Adding New Endpoints

1. Define route with appropriate HTTP method
2. Add authentication if needed
3. Validate input parameters
4. Implement business logic
5. Return consistent response format
6. Add error handling
7. Write unit tests

### Database Operations

Use the `db_manager.DatabaseManager` singleton:

```python
from db_manager import db

# Find user
user = db.find_user({"user_id": "99000001"})

# Update user
db.update_user(
    {"user_id": "99000001"},
    {"$set": {"degree": "Master"}}
)
```

### Error Handling

Always return appropriate HTTP status codes:

- 200 - Success
- 201 - Created
- 400 - Bad Request
- 401 - Unauthorized
- 403 - Forbidden
- 404 - Not Found
- 500 - Internal Server Error

---

## Debugging

### Enable Debug Logging

The backend runs in debug mode by default in development:

```python
app.run(port=3900, debug=True)
```

### Log Output

Debug logs are printed to console with prefixes:
- `[Course Upload]` - Course upload operations
- `[Program Upload]` - Program upload operations
- `[Progress Check]` - Progress checking queries
- `[Aggregate]` - Database aggregation queries
- `[DEBUG]` - General debugging information

### Common Issues

**No courses displayed in Progress Check:**
- Ensure courses are uploaded for the correct year
- Verify program structure exists in database
- Check specialization code matches (case-sensitive)

**Upload fails with missing fields:**
- All required fields must be present in JSON
- Empty strings ("") are allowed
- Check field names match exactly

**Aggregate query returns empty:**
- Verify table name: `program_{code}_2023_2025_structure`
- Check implementation_year matches enrollment year
- Ensure specialization_code is uppercase in query

---

## Maintenance

### Database Backup

```bash
# Backup database
cp unsw_academic.db unsw_academic.db.backup

# Restore from backup
cp unsw_academic.db.backup unsw_academic.db
```

### Reset to Clean State

```bash
# Stop backend server
# Run cleanup
python clean_data.py

# Re-upload data or reinitialize
python init_db.py
```

### Update Dependencies

```bash
pip install -r ../../requirements.txt --upgrade
```

---

## Integration with Frontend

The backend serves the React frontend from `backend/frontend/dist/`:

- Root route `/` serves `index.html`
- Static files served via Flask's `send_from_directory`
- API routes prefixed with `/api`, `/users`, `/course_info_upload`, etc.
- CORS enabled for development mode

---

## Integration with AI Agent

The backend integrates with a LangGraph-based AI agent located in `../../agent/`:

### Agent Features

- Vector search using FAISS
- Tool-based information retrieval
- Conversational memory
- Context-aware responses

### Fallback Mode

If the agent module is unavailable, the backend continues to run with:
- All user management features
- Course/program uploads
- Progress checking
- Limited chat functionality

---

## Contributing

When modifying the backend:

1. Follow existing code style and patterns
2. Add appropriate error handling
3. Update this README if adding new features
4. Write tests for new functionality
5. Test with both SQLite and ensure MongoDB compatibility layer works
6. Validate JSON responses match frontend expectations

---

## License

This backend is part of the Intelligent Academic Advisor project developed for UNSW COMP9900 Capstone Project.

---

## Contact

For backend-related issues or questions, please refer to the project documentation or contact the backend development team.

---

Last Updated: October 2025

----------------------------------
FOR TEST:                        |
---SYSTEM ADMINS---              |
ACCOUNT:99000000                 |
PASSWORD:admin123                |
                                 |
---ENROLLED STUDENT---           |
ACCOUNT:99000001                 |
PASSWORD:student123              |
                                 |
---PROSPECTIVE STUDENT---        |
ACCOUNT:99000002                 |
PASSWORD:Cnm12345#               |
                                 |
---COURSE ADMIN---               |
ACCOUNT:99000003                 |
PASSWORD:default123              |
----------------------------------