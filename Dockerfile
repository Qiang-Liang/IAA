# Stage 1: Build frontend
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend

# Copy package files and install dependencies
COPY frontend/package*.json ./
RUN npm ci

# Copy frontend source and build
COPY frontend/ ./
RUN npm run build && ls -la /app/frontend/dist || echo "Build failed or dist not created"

# Stage 2: Python backend with frontend
FROM python:3.11-slim

# Set working directory
WORKDIR /app

# Install system dependencies needed for scientific packages
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip and install wheel for better package handling
RUN pip install --upgrade pip setuptools wheel

# Copy Python dependency files
COPY requirements.txt .

# Install core dependencies first
RUN pip install --no-cache-dir \
    Flask \
    flask-cors \
    requests \
    PyJWT \
    bcrypt \
    pdfplumber \
    pytz \
    python-dotenv \
    redis

# Install LangChain dependencies (these can be heavy)
RUN pip install --no-cache-dir \
    langchain \
    langchain-community \
    langchain-core \
    faiss-cpu \
    langgraph

# Try to install AI/ML dependencies, but allow failure for now
RUN pip install --no-cache-dir \
    langchain-google-genai \
    langchain-openai \
    || echo "Some AI packages failed to install, continuing..."

# Install sentence-transformers separately as it's optional
RUN pip install --no-cache-dir sentence-transformers langchain-huggingface \
    || echo "Sentence transformers not installed - AI features will be limited"


# Copy the backend code
COPY backend/ ./backend/
COPY agent/ ./agent/

# Copy frontend build artifacts from the build stage
# Adjust the path based on where your frontend build outputs (usually dist or build)
COPY --from=frontend-build /app/frontend/dist ./frontend/dist

# Debug: Check what was copied
RUN ls -la /app/frontend/ || echo "No frontend folder"

# Expose port for backend
EXPOSE 3900

# Set environment variables
ENV FLASK_APP=backend.app.backend_system
ENV FLASK_ENV=production
ENV PYTHONPATH=/app

# Create a startup script to debug
RUN echo '#!/bin/bash\n\
echo "=== Container Starting ==="\n\
echo "Checking frontend files..."\n\
ls -la /app/frontend/ || echo "No frontend directory"\n\
ls -la /app/frontend/dist/ || echo "No dist directory"\n\
echo "Checking database..."\n\
ls -la /app/backend/app/*.db 2>/dev/null || echo "No database files found"\n\
echo "Python path: $PYTHONPATH"\n\
echo "Flask app: $FLASK_APP"\n\
echo "Starting Flask app on port 3900..."\n\
cd /app\n\
exec python -m flask run --host=0.0.0.0 --port=3900\n\
' > /app/start.sh && chmod +x /app/start.sh

# Start the application
CMD ["/app/start.sh"]