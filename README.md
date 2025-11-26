# 🎓 IAA - Intelligent Academic Advisor

[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-2e0aaae1b6195c2367325f4f02e2d04e9abb55f0b24a779b69b11b9e10269abc.svg)](https://classroom.github.com/online_ide?assignment_repo_id=20592112&assignment_repo_type=AssignmentRepo)

An intelligent academic advisory system based on RAG (Retrieval-Augmented Generation) technology, providing personalized course recommendations, study planning, and academic consulting services for students.

---

## ✨ Core Features

### 🤖 Intelligent AI Assistant
- **RAG-Enhanced Conversations**: Combines FAISS vector retrieval with LLM generation for accurate academic advice
- **Dual Index System**: Base knowledge index + user-uploaded documents for hybrid retrieval
- **Personalized Responses**: Customized advice based on students' academic background, interests, and career goals
- **Follow-up Questions**: Smart recommendation of related follow-up questions to guide in-depth discussion

### 👥 Multi-Role System
- **Super Admin**: Global system management, user permission control
- **College Admin**: Upload and manage course materials and PDF documents for their college
- **Enrolled Student**: View study progress, plan courses, consult AI
- **Prospective Student**: Browse program list, bookmark programs of interest

### 📚 Course & Progress Management
- **Course Structure Visualization**: Automatically displays program requirements, core courses, electives
- **Progress Tracking**: Real-time display of completed credits, remaining credits, course status
- **Academic Info Editing**: Students can independently set enrollment year, major, electives, etc.
- **Undergraduate Background Recording**: Graduate students can record undergraduate education details

### 📁 File Upload & Management
- **Course JSON Upload**: Batch import course information
- **PDF Document Upload**: Upload course syllabi, handbooks, and other academic materials
- **Auto Indexing**: Uploaded PDFs are automatically parsed and added to FAISS vector database
- **Upload Log Tracking**: Records uploader, timestamp, file renaming, and other detailed information

### 🔒 Security & Authentication
- **JWT Token Authentication**: Secure user session management
- **Redis Caching**: Verification codes, user profile caching for improved performance
- **Password Reset**: Email verification code-based password reset
- **SQLite Local Storage**: Fully localized, no external database services needed

---

## 🚀 Quick Start

### 📋 Prerequisites

- **Docker** and **Docker Compose** (recommended)
- Or: **Python 3.11+** + **Node.js 20+** (for local development)
- **OpenRouter API Key** (for AI conversations)

### 🎯 One-Click Deployment (Recommended)

1. **Clone Repository**

```bash
git clone <your-repo-url>
cd new_rag_logic
```

2. **Configure Environment Variables**

```bash
cp .env.example .env
```

Edit `.env` file and fill in your credentials:

```env
# Required: OpenRouter API Key for AI conversations
OPENROUTER_API_KEY=your_api_key_here

# Optional: Email SMTP settings (for password reset verification codes)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_gmail_app_password
```

> 💡 **Get OpenRouter API Key**: Visit [https://openrouter.ai/keys](https://openrouter.ai/keys)
> 
> 📧 **Gmail App Password** (for email verification):
> 1. Enable 2FA on your Google Account
> 2. Generate app password at [https://myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
> 3. Use the 16-character password in `.env`

3. **Start Services**

```bash
docker-compose up -d --build
```

Wait about 1-2 minutes (first build takes longer due to downloading dependencies and models).

4. **Access System**

Open your browser and visit: **http://localhost:3900**

---

## 🔐 Default Login Accounts

The system **automatically creates** the following accounts on first startup:

### Super Admin
- **Username**: `admin`
- **Password**: `admin123`
- **User ID**: `99000000`
- **Permissions**: Global management, user management

### College Admins
| College | User ID | Password | Permissions |
|---------|---------|----------|-------------|
| **COMP** (Engineering) | `99000002` | `comp123` | Upload COMP course materials |
| **ECON** (Business) | `99000003` | `econ123` | Upload ECON course materials |
| **ARTS** (Arts) | `99000004` | `arts123` | Upload ARTS course materials |
| **MATH** (Science) | `99000005` | `math123` | Upload MATH course materials |

### Sample Student
- **Username**: `test_student`
- **Password**: `student123`
- **User ID**: `99000001`
- **Role**: Enrolled student

> ⚠️ **Security Warning**: Please change all default passwords after first login!

---

## 🛠️ Technical Architecture

### Backend Stack
- **Flask**: Web framework
- **SQLite**: Localized database
- **Redis**: Caching and session management
- **LangChain**: LLM application framework
- **LangGraph**: Agent workflow orchestration
- **FAISS**: Vector storage and similarity retrieval
- **HuggingFace Transformers**: Embedding model (all-MiniLM-L6-v2)
- **OpenRouter**: LLM API integration
- **PDFPlumber**: PDF document parsing

### Frontend Stack
- **React 18**: UI framework
- **React Router**: Route management
- **Tailwind CSS**: Styling framework
- **Material-UI Icons**: Icon library
- **react-markdown**: Markdown rendering

### AI Toolchain
- **SearchTool**: Hybrid retrieval (base index + user index)
- **UserInfoTool**: User profile retrieval
- **Planning Agent**: Task planning and tool invocation
- **Generator Agent**: Natural language generation

---

## 📂 Project Structure

```
new_rag_logic/
├── agent/                        # AI Agent core module
│   ├── tools/                    # Agent tools
│   │   ├── RAGtool.py           # Hybrid retrieval tool
│   │   ├── UserInfoTool.py      # User info tool
│   │   └── tool_box.py          # Toolbox
│   ├── planner/                 # Task planning module
│   │   └── planning.py
│   ├── generator/               # Response generation module
│   │   └── generate.py
│   ├── memory/                  # Memory and caching
│   │   ├── RedisMemory.py       # Redis cache management
│   │   └── FallbackMemory.py    # Memory fallback
│   ├── user_uploads_index.py    # User upload index management
│   ├── build_faiss_optimized.py # FAISS index build script
│   ├── langgraph_runner.py      # LangGraph runner
│   └── data/                    # Base data (Handbook, course info)
├── backend/                     # Flask backend
│   └── app/
│       ├── backend_system.py    # Main application entry ⭐
│       ├── db_manager.py        # SQLite database management
│       ├── init_db.py           # Database initialization script
│       └── unsw_academic.db     # SQLite database file (auto-generated)
├── frontend/                    # React frontend
│   ├── src/
│   │   ├── pages/               # Page components
│   │   ├── components/          # Reusable components
│   │   └── api.js               # API interface wrapper
│   └── dist/                    # Build artifacts (used in Docker)
├── faiss_idx/                   # Base FAISS index
│   ├── index.faiss              # Vector index
│   └── index.pkl                # Document storage
├── faiss_idx_users/             # User upload FAISS index (dynamically generated)
├── docker-compose.yml           # Docker Compose configuration
├── Dockerfile                   # Docker image definition
├── requirements.txt             # Python dependencies
├── .env                         # Environment variables (manually created)
├── .env.example                 # Environment variable template
└── README.md                    # This file
```

---

## 📖 Usage Guide

### 1️⃣ Student Users

#### Set Academic Information
1. After login, go to **Program List** page
2. Click **"Edit Academic Info"** button
3. Fill in the following information:
   - **Enroll Year**: Enrollment year (e.g., 2023)
   - **Degree**: Degree type (e.g., Master, Bachelor)
   - **Program Code**: Program code (e.g., 8543)
   - **Specialization**: Specialization code (e.g., COMPA1)
   - *(For graduate students)* Fill in undergraduate background info
4. Click **"Save"**

#### View Study Progress
1. Go to **Progress Check** page
2. View:
   - Total credits / Completed credits
   - Course requirements by category (Core Courses, Electives, etc.)
   - Enrolled course list and status

#### Chat with AI Assistant
1. Go to **Chat** page
2. Ask questions, such as:
   - "I want to learn machine learning, which courses should I take?"
   - "What are the prerequisites for COMP9444?"
   - "I've completed COMP9321, what should I take next semester?"
3. AI will provide personalized advice based on your academic background and uploaded materials
4. Click recommended **Follow-up questions** to continue in-depth discussion

### 2️⃣ College Admins

#### Upload Course PDFs
1. After login, go to **Upload Center** → **Course PDFs**
2. Select **Subject Code** (e.g., COMP, ECON)
3. Upload PDF files (course syllabi, handbooks, etc.)
4. System will automatically:
   - Parse PDF content
   - Generate vector embeddings
   - Add to user upload index
   - Record upload log (uploader, timestamp, renaming)

#### View Upload History
- View all upload records in **Upload Center** page
- Delete files no longer needed (will also be removed from index)

### 3️⃣ Super Admin

#### User Management
1. Go to **Manage Users** page
2. View all user list
3. Edit user information or permissions
4. Create new admin accounts

---

## 🔧 Advanced Configuration

### Rebuild FAISS Index

If you need to rebuild the base FAISS index (e.g., after adding new Handbook data):

```bash
# Enter container
docker exec -it new_rag_logic-academic-advisor-1 bash

# Run index build script
cd /app/agent
python build_faiss_optimized.py
```

### Local Development Mode

If you want to run locally (without Docker):

1. **Install Python Dependencies**

```bash
pip install -r requirements.txt
```

2. **Install Frontend Dependencies**

```bash
cd frontend
npm install
```

3. **Start Redis** (optional, will automatically use in-memory cache if not available)

```bash
# macOS
brew install redis
brew services start redis

# Ubuntu
sudo apt install redis-server
sudo systemctl start redis
```

4. **Start Backend**

```bash
cd backend/app
python backend_system.py
```

5. **Start Frontend (Development Mode)**

```bash
cd frontend
npm run dev
```

6. **Build Frontend (Production Mode)**

```bash
cd frontend
npm run build
# Build artifacts will be in dist/ directory, backend will serve automatically
```

---

## 🐛 Troubleshooting

### Issue 1: Docker Build Failed

**Error**: `ERROR: failed to solve: process "/bin/sh -c npm ci" did not complete successfully`

**Solution**:
```bash
# Clear Docker cache
docker system prune -a
docker-compose build --no-cache
```

### Issue 2: FAISS Index Load Failed

**Error**: `AssertionError` or dimension mismatch

**Solution**:
```bash
# Rebuild FAISS index
docker exec -it new_rag_logic-academic-advisor-1 bash
cd /app/agent
python build_faiss_optimized.py
exit
docker-compose restart academic-advisor
```

### Issue 3: Cannot Access Website

**Error**: `ERR_CONNECTION_RESET` or `ERR_CONNECTION_REFUSED`

**Solution**:
1. Confirm containers are running: `docker ps`
2. Confirm port mapping: Check if other services are using port 3900
3. Use `http://` instead of `https://`
4. Clear browser cache (Ctrl+Shift+R or Cmd+Shift+R)

### Issue 4: AI Response Slow

**Possible Causes**: First model load, network latency, RAG retrieval time

**Optimization Suggestions**:
- Ensure stable network connection
- Wait for model to fully load (check Docker logs)
- Verify OpenRouter API Key is valid
- RAG retrieval is already optimized (fetch_k reduced to 12)

### Issue 5: Redis Connection Failed

**Error**: `[Redis] Could not connect to Redis`

**Impact**: System will automatically use in-memory cache, functionality unaffected

**Solution** (if Redis needed):
```bash
# Check Redis container status
docker ps | grep redis

# Restart Redis
docker-compose restart redis
```

---

## 🔄 Auto-Initialization Feature

### 🎯 Out-of-the-Box Design

This system uses an **intelligent auto-initialization** mechanism to ensure anyone cloning the repository can use it directly:

1. **On First Startup**:
   - System automatically detects if admin accounts exist in database
   - If not, automatically creates all default accounts (see "Default Login Accounts" above)
   - Clearly displays all login credentials and security warnings in terminal

2. **On Subsequent Startups**:
   - Detects existing admin accounts, skips initialization
   - Starts services directly

3. **Technical Implementation**:
   - `auto_initialize_database()` function in `backend/app/backend_system.py`
   - Calls initialization functions in `backend/app/init_db.py`
   - Executes automatically before Flask app starts

### 📝 Initialization Flow

```
Start Flask Application
       ↓
Check if super admin exists in database
       ↓
  ┌─────┴─────┐
  ↓           ↓
Exists    Not Exists
  ↓           ↓
Skip Init   Run Init
  ↓           ├─ Create super admin
Start App    ├─ Create 4 college admins
            ├─ Create sample student
            ├─ Display all login credentials
            └─ Show security warning
                ↓
            Continue startup
```

---

## 📊 Performance Optimization Record

### RAG Retrieval Optimization
- **Embedding Model**: Switched from `all-mpnet-base-v2` (768-dim) to `all-MiniLM-L6-v2` (384-dim)
- **Retrieval Parameters**: `fetch_k` reduced from 20 to 12, `final_k` from 5 to 4
- **Dual Index Weighting**: Base index 70% + User upload index 30%
- **Performance Improvement**: RAG retrieval speed improved ~40%, total response time improved ~15%

For detailed optimization explanation: See [`OPTIMIZATION_SUMMARY.md`](./OPTIMIZATION_SUMMARY.md)

---

## 🤝 Contributing

Issues and Pull Requests are welcome!

1. Fork this repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is open-sourced under the MIT License. See [LICENSE](./LICENSE) file for details.

---

## 👥 Authors & Acknowledgments

**Development Team**:
- Backend Development: Backend Team
- Frontend Development: Frontend Team
- AI Engineering: AI Team

**Special Thanks**:
- OpenRouter for providing LLM API services
- LangChain & LangGraph for Agent framework
- HuggingFace for open-source embedding models
- UNSW for academic data support

---

## 📞 Contact

For questions or suggestions, please contact us through:

- **GitHub Issues**: [Submit Issue](https://github.com/your-repo/issues)
- **Email**: your-email@example.com

---

<div align="center">

**⭐ If this project helps you, please give us a Star! ⭐**

Made with ❤️ by IAA Team

</div>
