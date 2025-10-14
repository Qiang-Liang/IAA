#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Test Redis connection for the chat system
"""

import os
import sys
import redis
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def test_redis_connection():
    """Test Redis connection with different configurations"""

    print("=" * 50)
    print("Redis Connection Test")
    print("=" * 50)

    # Test 1: Direct localhost connection
    print("\n1. Testing direct localhost connection...")
    try:
        r = redis.Redis(host='localhost', port=6379, db=0, decode_responses=True)
        if r.ping():
            print("   [SUCCESS] Connected to localhost:6379")
            r.set('test_key', 'Hello from test script!')
            value = r.get('test_key')
            print(f"   Test value: {value}")
            r.delete('test_key')
        else:
            print("   [FAILED] Cannot ping Redis on localhost:6379")
    except Exception as e:
        print(f"   [ERROR] {e}")

    # Test 2: Using environment variables
    print("\n2. Testing with environment variables...")
    redis_host = os.getenv("REDIS_HOST", "localhost")
    redis_port = int(os.getenv("REDIS_PORT", 6379))
    redis_db = int(os.getenv("REDIS_DB", 0))

    print(f"   REDIS_HOST: {redis_host}")
    print(f"   REDIS_PORT: {redis_port}")
    print(f"   REDIS_DB: {redis_db}")

    try:
        r = redis.Redis(host=redis_host, port=redis_port, db=redis_db, decode_responses=True)
        if r.ping():
            print(f"   [SUCCESS] Connected to {redis_host}:{redis_port}")
        else:
            print(f"   [FAILED] Cannot ping Redis on {redis_host}:{redis_port}")
    except Exception as e:
        print(f"   [ERROR] {e}")

    # Test 3: Test from agent module
    print("\n3. Testing agent module's RedisMemory...")
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'agent'))

    try:
        from memory.RedisMemory import redis_client, ShortMemory

        # Test direct client
        if redis_client.ping():
            print("   [SUCCESS] Agent's redis_client is connected")
        else:
            print("   [FAILED] Agent's redis_client cannot ping")

        # Test ShortMemory
        memory = ShortMemory(session_id="test_session")
        memory.add_Hmessage("Test human message")
        memory.add_Amessage("Test AI response")
        history = memory.get_history()
        print(f"   Short memory test: {len(history)} messages stored")
        memory.clear_history()
        print("   Short memory cleared")

    except Exception as e:
        print(f"   [ERROR] {e}")

    print("\n" + "=" * 50)
    print("Recommendations:")
    print("=" * 50)

    print("""
1. For LOCAL development:
   - Ensure Redis is running: redis-server (or use Docker)
   - Use localhost as REDIS_HOST

2. For DOCKER deployment:
   - Use docker-compose up --build
   - Redis service will be automatically started
   - Container uses 'redis' as hostname internally

3. To start Redis locally:
   - Windows: Use WSL or Docker Desktop
   - Command: docker run -d -p 6379:6379 redis:7

4. To check Redis status:
   - redis-cli ping (should return PONG)
   - Or use this script
""")

if __name__ == "__main__":
    test_redis_connection()