# Stage 1: Build frontend
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend

# Copy package files and install dependencies
COPY frontend/package*.json ./
RUN npm ci

# Copy frontend source and build
COPY frontend/ /app/frontend/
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

# Upgrade pip to a stable version and install wheel for better package handling
RUN pip install --upgrade pip==24.3.1 setuptools wheel

# Copy Python dependency files
COPY requirements.txt ./

# Install core dependencies first
RUN pip install --no-cache-dir -r /app/requirements.txt

# Copy the backend code
COPY backend/app/ /app/backend/app/
COPY agent/ /app/agent/

# Copy FAISS index directory if it exists
# Note: Don't copy Windows-built index as it may cause segfaults on Linux
# Let the container build it on first run
RUN mkdir -p /app/faiss_idx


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


CMD ["python", "/app/backend/app/backend_system.py"]