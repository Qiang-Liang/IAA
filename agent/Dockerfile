# agent Dockerfile
FROM python:3.11-slim
# Set working directory
WORKDIR /app
# Install system dependencies needed for scientific packages
COPY agent/requirements.txt /app/agent/requirements.txt

# Install system dependencies needed for scientific packages
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Upgrade pip and install wheel for better package handling
RUN pip install --no-cache-dir -r /app/agent/requirements.txt

COPY ./agent/ /app/agent/
#CMD [ "python", "agent.py" ]