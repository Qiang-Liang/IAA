# -*- coding: utf-8 -*-
"""
Fallback Memory - Works with or without Redis
"""
import os
import dotenv
import json
from typing import List, Optional
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage

dotenv.load_dotenv()

# Try to import Redis, but don't fail if it's not available
REDIS_AVAILABLE = False
try:
    from redis import Redis
    from langchain_community.chat_message_histories import RedisChatMessageHistory
    
    # Test Redis connection
    redis_host = os.getenv("REDIS_HOST", "localhost")
    redis_port = int(os.getenv("REDIS_PORT", 6379))
    redis_db = int(os.getenv("REDIS_DB", 0))
    
    test_client = Redis(host=redis_host, port=redis_port, db=redis_db, socket_connect_timeout=1)
    test_client.ping()
    REDIS_AVAILABLE = True
    print(f"[Memory] Redis available at {redis_host}:{redis_port}")
except Exception as e:
    print(f"[Memory] Redis not available: {e}")
    print(f"[Memory] Using in-memory storage (conversations won't persist between restarts)")

# In-memory storage when Redis is not available
_MEMORY_STORE = {}

class ShortMemory:
    """Short-term memory for conversation history"""
    
    def __init__(self, session_id: str = "default"):
        self.session_id = session_id
        
        if REDIS_AVAILABLE:
            # Use Redis if available
            self.memory = RedisChatMessageHistory(
                session_id=session_id,
                url=f"redis://{redis_host}:{redis_port}/{redis_db}"
            )
            self.use_redis = True
        else:
            # Use in-memory storage
            if session_id not in _MEMORY_STORE:
                _MEMORY_STORE[session_id] = []
            self.memory = _MEMORY_STORE[session_id]
            self.use_redis = False
    
    def add_Hmessage(self, messages: str):
        """Add human message"""
        if self.use_redis:
            self.memory.add_user_message(messages)
        else:
            self.memory.append(HumanMessage(content=messages))
    
    def add_Amessage(self, messages: str):
        """Add AI message"""
        if self.use_redis:
            self.memory.add_ai_message(messages)
        else:
            self.memory.append(AIMessage(content=messages))
    
    def get_history(self) -> List[BaseMessage]:
        """Get full conversation history"""
        if self.use_redis:
            return self.memory.messages
        else:
            return self.memory
    
    def get_recent(self, k: int = 3):
        """Get recent k messages"""
        if self.use_redis:
            return self.memory.messages[-k:]
        else:
            return self.memory[-k:]
    
    def clear_history(self):
        """Clear conversation history"""
        if self.use_redis:
            self.memory.clear()
        else:
            self.memory.clear()


class LongMemory:
    """Long-term memory - simplified version without Redis"""
    
    def __init__(self, vector_id, user_id):
        self.vector_id = vector_id
        self.user_id = user_id
        self.use_redis = REDIS_AVAILABLE
        
        if REDIS_AVAILABLE:
            self.redis_client = Redis(
                host=redis_host,
                port=redis_port,
                db=redis_db
            )
            self.idset_key = f"mem:{user_id}:idset"
        else:
            # Use in-memory storage
            memory_key = f"long_memory_{user_id}"
            if memory_key not in _MEMORY_STORE:
                _MEMORY_STORE[memory_key] = {}
            self.memory = _MEMORY_STORE[memory_key]
    
    def add_message(self, fields, embedding: List[float]):
        """Add extracted message"""
        if self.use_redis:
            # Original Redis implementation
            import uuid
            from time import time
            memory_keys = uuid.uuid4().hex
            meta_key = f"mem:{self.user_id}:{memory_keys}:metadata"
            
            self.vector_id.add(memory_keys, embedding)
            payload = {
                "mem_id": memory_keys,
                "user_id": self.user_id,
                "content": fields.get("content", ""),
                "tags": fields.get("tags", []),
                "confidence": fields.get("confidence", 0.8),
                "source": json.dumps(fields.get("source", {}), ensure_ascii=False),
                "ts": str(int(time()))
            }
            
            self.redis_client.hset(meta_key, mapping=payload)
            self.redis_client.sadd(self.user_id, memory_keys)
            
            return memory_keys
        else:
            # Simplified in-memory version
            import uuid
            from time import time
            memory_keys = uuid.uuid4().hex
            self.memory[memory_keys] = {
                "mem_id": memory_keys,
                "user_id": self.user_id,
                "content": fields.get("content", ""),
                "embedding": embedding,
                "ts": int(time())
            }
            return memory_keys
    
    def search(self, query_embedding: List[float], k: int = 3):
        """Search similar memories"""
        if self.use_redis:
            # Original Redis implementation
            hits = self.vector_id.search(query_embedding, k)
            out = []
            for mem_id, sim in hits:
                meta_key = f"mem:{self.user_id}:{mem_id}:metadata"
                meta = self.redis_client.hgetall(meta_key)
                if not meta:
                    continue
                out.append({
                    "mem_id": mem_id,
                    "content": meta.get("content", ""),
                    "score": sim,
                    "ts": int(meta.get("ts", "0"))
                })
            return out[:k]
        else:
            # Simplified in-memory search (no actual vector search)
            return []


class UserProfileMemory:
    """User profile memory"""
    
    def __init__(self, user_id: str):
        self.user_id = user_id
        self.use_redis = REDIS_AVAILABLE
        
        if REDIS_AVAILABLE:
            self.redis_client = Redis(
                host=redis_host,
                port=redis_port,
                db=redis_db
            )
            self.key = f"user_profile:{user_id}"
        else:
            # Use in-memory storage
            profile_key = f"profile_{user_id}"
            if profile_key not in _MEMORY_STORE:
                _MEMORY_STORE[profile_key] = {}
            self.profile = _MEMORY_STORE[profile_key]
    
    def store_user_info(self, user_info: dict):
        """Store user info"""
        if self.use_redis:
            info = {
                k: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else str(v)
                for k, v in user_info.items()
            }
            self.redis_client.hset(self.key, mapping=info)
            self.redis_client.expire(self.key, 604800)
        else:
            self.profile.update(user_info)
    
    def get_user_info(self) -> Optional[dict]:
        """Get user info"""
        if self.use_redis:
            data = self.redis_client.hgetall(self.key)
            if not data:
                return None
            user_info = {}
            for k, v in data.items():
                try:
                    if isinstance(k, bytes):
                        k = k.decode('utf-8')
                    if isinstance(v, bytes):
                        v = v.decode('utf-8')
                    user_info[k] = json.loads(v)
                except (ValueError, TypeError, json.JSONDecodeError):
                    user_info[k] = v
            return user_info
        else:
            return self.profile.copy() if self.profile else None
    
    def update_user_info(self, updates: dict):
        """Update user info"""
        if self.use_redis:
            user_info = self.get_user_info()
            if user_info:
                user_info.update(updates)
                self.store_user_info(user_info)
                return True
            return False
        else:
            self.profile.update(updates)
            return True
    
    def clear_user_info(self):
        """Clear user info"""
        if self.use_redis:
            self.redis_client.delete(self.key)
        else:
            self.profile.clear()
    
    def exists(self) -> bool:
        """Check if user info exists"""
        if self.use_redis:
            return self.redis_client.exists(self.key) > 0
        else:
            return len(self.profile) > 0
    
    def mark_updated(self):
        """Mark as needing update"""
        if self.use_redis:
            self.redis_client.hset(self.key, "STALE", "true")
        else:
            self.profile["_STALE"] = True
    
    def is_stale(self) -> bool:
        """Check if needs update"""
        if self.use_redis:
            if not self.exists():
                return True
            data = self.redis_client.hget(self.key, "STALE")
            return data == b"true" if isinstance(data, bytes) else data == "true"
        else:
            return self.profile.get("_STALE", False) if self.profile else True
    
    def clear_stale(self):
        """Clear stale flag"""
        if self.use_redis:
            if self.exists():
                self.redis_client.hdel(self.key, "STALE")
        else:
            if "_STALE" in self.profile:
                del self.profile["_STALE"]


