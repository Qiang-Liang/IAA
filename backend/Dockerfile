# Stage 1: Build frontend
FROM node:18-alpine AS frontend-build

WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Backend with frontend
FROM python:3.11-slim

# Set working directory to /app (project root)
WORKDIR /app

# Copy requirements from both backend and agent
COPY backend/requirements.txt /app/backend/requirements.txt
COPY agent/requirements.txt /app/agent/requirements.txt

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies (backend includes most agent deps, but install both to be safe)
RUN pip install --no-cache-dir -r /app/backend/requirements.txt && \
    pip install --no-cache-dir -r /app/agent/requirements.txt

# Copy backend code
COPY backend/app/ /app/backend/app/

# Copy agent code (needed by backend)
COPY agent/ /app/agent/

# Copy FAISS index
COPY faiss_idx/ /app/faiss_idx/

# Copy frontend build from stage 1
COPY --from=frontend-build /app/frontend/dist /app/frontend/dist

# Set Python path
ENV PYTHONPATH=/app

CMD ["python", "/app/backend/app/backend_system.py"]