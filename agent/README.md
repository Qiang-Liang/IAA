# Agentic RAG System with LangGraph

An intelligent Retrieval-Augmented Generation (RAG) system built with LangGraph, Gemini 2.0 Flash, and Redis memory.

## Features

- **Agentic RAG**: Agent decides when to use retrieval tools
- **Vector Search**: FAISS-based similarity search
- **Persistent Memory**: Redis-backed conversation history
- **LLM**: Google Gemini 2.0 Flash
- **State Management**: LangGraph with checkpoints

## Architecture

```
┌─────────────┐
│    User     │
└──────┬──────┘
       │ query
       ▼
┌─────────────────────────────────────┐
│       LangGraph Runner              │
│  ┌───────────────────────────────┐  │
│  │  Plan (Gemini + Tools)        │  │
│  └───────────┬───────────────────┘  │
│              │                       │
│         Need Tool?                   │
│        ┌─────┴─────┐                │
│        │           │                │
│      Yes          No                │
│        │           │                │
│  ┌─────▼─────┐  ┌──▼───────────┐   │
│  │   Tools   │  │   Generate   │   │
│  │  (FAISS)  │  │   Response   │   │
│  └─────┬─────┘  └──────────────┘   │
│        │                             │
│        └──────► Plan (loop)          │
└─────────────────────────────────────┘
       │
       ▼
   Redis Memory
```

## Setup

### 1. Install Dependencies

```bash
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env` and add your API keys:

```bash
GOOGLE_API_KEY=your_google_api_key_here
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=0
REDIS_PASSWORD=
```

### 3. Run the System

**Option A: Without Redis (In-Memory Mode - Recommended for Testing)**

```bash
python main_no_redis.py
```

**Option B: With Redis (Full Persistence)**

First, start Redis:

```bash
# On Windows
redis-server

# On Linux/Mac
redis-server

# Or with Docker
docker run -d -p 6379:6379 redis:latest
```

Then run:

```bash
python main.py
```

## Project Structure

```
langGraph/
├── main.py              # Entry point
├── langgraph_runner.py  # LangGraph orchestration
├── planning.py          # Agent planning & tool selection
├── generate.py          # Response generation
├── memory.py            # Redis memory management
├── vec_extact.py        # Vector store initialization
├── data/
│   └── test.txt         # Sample knowledge base
├── faiss_idx/           # FAISS index (auto-generated)
├── .env                 # Environment variables
├── requirements.txt     # Python dependencies
└── README.md            # This file
```

## Usage

### Basic Usage

```python
from langgraph_runner import run_agent

result = run_agent(
    query="What is LangGraph?",
    session_id="user_123"
)

print(result['output'])  # The answer
print(result['suggest_question'])  # Follow-up questions
```

### Memory Management

```python
from memory import MemoryManager

manager = MemoryManager()

# List all sessions
sessions = manager.list_sessions()

# Get session memory
memory = manager.get_session("user_123")
messages = memory.get_messages()

# Clear old sessions
deleted = manager.cleanup_old_sessions(days_old=30)
```

## Components

### 1. Planning Node (`planning.py`)
- Agent with tool binding
- Decides whether to search FAISS or generate directly
- Uses Gemini 2.0 Flash

### 2. Tools Node
- FAISS similarity search
- Retrieves top-k relevant documents

### 3. Generate Node (`generate.py`)
- Generates final response
- Creates suggested follow-up questions
- Updates chat history

### 4. Memory (`memory.py`)
- Redis-based persistent storage
- Session management
- Metadata tracking

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `GOOGLE_API_KEY` | Google Gemini API key | Required |
| `REDIS_HOST` | Redis server host | localhost |
| `REDIS_PORT` | Redis server port | 6379 |
| `REDIS_DB` | Redis database number | 0 |
| `REDIS_PASSWORD` | Redis password | None |

## Troubleshooting

### Import Errors
Make sure all dependencies are installed:
```bash
pip install -r requirements.txt
```

### Redis Connection Error
Ensure Redis is running:
```bash
redis-cli ping
# Should return: PONG
```

### Gemini API Error
- Verify your API key is correct
- Check you have sufficient quota
- Get API key from: https://makersuite.google.com/app/apikey

### FAISS Index Error
Delete the FAISS index to rebuild:
```bash
rm -rf faiss_idx/
```

## License

MIT