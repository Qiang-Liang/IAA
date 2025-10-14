# Docker, Authentication, and Redis Fixes

## Issues Fixed

### 1. Docker Container Logging
**Problem:** When running `docker-compose up --build`, logs were not visible in the console.

**Solution:** Updated `docker-compose.yml` to include:
- Added `tty: true` for terminal allocation
- Added `stdin_open: true` for interactive mode
- Added `FLASK_DEBUG=1` environment variable
- Modified Dockerfile startup script to use `exec` for proper signal handling
- Added more debugging output in the startup script

### 2. Page Navigation Issue
**Problem:** The login and register pages couldn't navigate to each other properly.

**Solution:** Fixed navigation in both pages:
- Replaced `<a href="/register">` with React Router's `navigate()` function in LoginPage.jsx
- Replaced `<a href="/login">` with React Router's `navigate()` function in RegisterPage.jsx
- This ensures proper SPA (Single Page Application) navigation

### 3. Database Authentication
**Problem:** Users couldn't log in even with correct credentials from the database.

**Solution:**
- Database table is correctly named `users` (not `user`)
- The MockCollection correctly maps to the users table
- Created `reset_admin_password.py` script for password management

### 4. Redis Connection for Chat Feature
**Problem:** Chat feature showing "ERROR: Error 111 connecting to localhost:6379. Connection refused."

**Solution:**
- Updated `docker-compose.yml` to include Redis service
- Configured proper networking between containers
- Added health checks for Redis service
- Created environment variable configuration for Redis host (localhost for local, 'redis' for Docker)
- Added `.env` file for local Redis configuration

## How to Use

### Running with Docker

1. Build and run the containers (includes Redis):
```bash
docker-compose up --build
```

2. The application will be available at:
- Frontend: http://localhost:3901
- Backend API: http://localhost:3901/api
- Redis: localhost:6379 (for external connections)

3. You should now see logs in the console showing:
- Redis service starting and health checks
- Container startup
- Frontend files check
- Database check
- Flask app startup

### Testing Login

1. Default admin credentials (after running reset script):
   - User ID: 99000000
   - Password: admin123

2. To reset admin password:
```bash
python reset_admin_password.py
```

3. Other test users in the database:
   - User ID: 99000001 (Enrolled student)
   - User ID: 99000002 (Prospective student)

   Note: You may need to reset their passwords using the reset script or register new users.

### Troubleshooting

1. **If logs still don't appear:**
   - Use `docker-compose logs -f academic-advisor` to follow logs
   - Check if container is running: `docker ps`
   - Check container logs directly: `docker logs <container_id>`

2. **If login fails:**
   - Ensure the database file exists: `backend/app/unsw_academic.db`
   - Reset the password using the provided script
   - Check the backend logs for any error messages

3. **If navigation doesn't work:**
   - Clear browser cache
   - Ensure the frontend is built properly: Check for `frontend/dist` directory
   - Check browser console for any JavaScript errors

4. **If Redis connection fails:**
   - For local development: Ensure Redis is running (`redis-cli ping`)
   - Test connection: `python test_redis_connection.py`
   - Check Redis logs: `docker-compose logs redis`
   - Verify port 6379 is not blocked by firewall
   - For Windows: Use WSL or Docker Desktop to run Redis

## Database Structure

The application uses SQLite with the following main tables:
- `users`: User accounts and profiles
- `program_list`: Academic programs
- `courses_2023_2025`: Course information
- Program structure tables (e.g., `program_8338_2023_2025_structure`)

## Development Notes

- The backend uses Flask with SQLite database
- Frontend uses React with React Router for navigation
- Docker mounts the database file as a volume for data persistence
- Authentication uses JWT tokens with bcrypt for password hashing
- Redis is used for chat history and session management
- Docker Compose orchestrates multiple services (web app + Redis)

## Testing Redis Connection

Run the provided test script to verify Redis connectivity:
```bash
python test_redis_connection.py
```

This script will:
1. Test direct localhost connection
2. Test with environment variables
3. Test the agent module's RedisMemory
4. Provide troubleshooting recommendations