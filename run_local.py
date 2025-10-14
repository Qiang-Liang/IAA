#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script to run the backend locally with proper environment configuration
"""

import os
import sys
from dotenv import load_dotenv

# Load environment variables from agent/.env
agent_env_path = os.path.join(os.path.dirname(__file__), 'agent', '.env')
if os.path.exists(agent_env_path):
    load_dotenv(agent_env_path)
    print(f"Loaded environment from {agent_env_path}")

# Also load from root .env if exists
root_env_path = os.path.join(os.path.dirname(__file__), '.env')
if os.path.exists(root_env_path):
    load_dotenv(root_env_path, override=False)
    print(f"Loaded environment from {root_env_path}")

# Verify Redis configuration
print(f"REDIS_HOST: {os.getenv('REDIS_HOST', 'localhost')}")
print(f"REDIS_PORT: {os.getenv('REDIS_PORT', '6379')}")

# Set Python path to include the agent module
project_root = os.path.dirname(os.path.abspath(__file__))
agent_path = os.path.join(project_root, 'agent')
if agent_path not in sys.path:
    sys.path.insert(0, agent_path)

# Import and run the Flask app
from backend.app.backend_system import app

if __name__ == '__main__':
    print("\nStarting Flask application...")
    print("Access the app at: http://localhost:3900")
    print("API endpoint: http://localhost:3900/api")
    print("\nPress Ctrl+C to stop the server")

    app.run(port=3900, debug=True, host='0.0.0.0')