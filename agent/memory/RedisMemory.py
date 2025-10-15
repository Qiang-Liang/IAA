import os
import dotenv
import json
import uuid
from typing import List, Optional
from redis import Redis
from time import time
from langchain_community.chat_message_histories import RedisChatMessageHistory
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage

dotenv.load_dotenv()

# get redis host
redis_host = os.getenv("REDIS_HOST", "localhost")
redis_port = os.getenv("REDIS_PORT", 6379)
redis_db = os.getenv("REDIS_DB", 0)

redis_client = Redis(
<<<<<<< HEAD
    host=redis_host, 
    port=redis_port, 
    db=redis_db)

=======
    host=redis_host,
    port=redis_port,
    db=redis_db)

# Helper function to get redis client
def get_redis_client():
    """Get the Redis client instance"""
    return redis_client

>>>>>>> 2a82b8ab (add entire memory)
# short memory for history (this version use langchain memory)
class ShortMemory:
    def __init__(self, session_id : str = "default"):
        self.memory = RedisChatMessageHistory(
            session_id=session_id,
            url= f"redis://{redis_host}:{redis_port}/{redis_db}"
        )
    
    # add human message
    def add_Hmessage(self, messages : str):
        self.memory.add_user_message(messages)
    
    # add ai message
    def add_Amessage(self, messages : str):
        self.memory.add_ai_message(messages)

    # get history
    def get_history(self) -> List[BaseMessage]:
        return self.memory.messages

    def get_recent(self, k: int = 3):
        return self.memory.messages[-k:]
    
    # clear history
    def clear_history(self):
        self.memory.clear()

# long memory for extract message
<<<<<<< HEAD
# the data structure in long memory is hash th value is json 
=======
# the data structure in long memory is hash th value is json
>>>>>>> 2a82b8ab (add entire memory)
# the vector will store this memory embedding per memory
# the metadata store as hash key is the user id with memory id, value is dict
class LongMemory:
    def __init__(self, redis_client, vector_id, user_id):
        self.redis_client = redis_client
        self.vector_id = vector_id
        self.user_id = user_id
        self.idset_key = f"mem:{user_id}:idset"
<<<<<<< HEAD
        
    # add extracted message include updata the vector and metadata
    # metadata include 
    def add_message(self, fields, embedding : List[float]):
        memory_keys = uuid.uuid4().hex
        meta_key = f"mem:{self.user_id}:{memory_keys}:metadata"
        
        # update vector the vector store 
=======

    # add extracted message include updata the vector and metadata
    # metadata include
    def add_message(self, fields, embedding : List[float]):
        memory_keys = uuid.uuid4().hex
        meta_key = f"mem:{self.user_id}:{memory_keys}:metadata"

        # update vector the vector store
>>>>>>> 2a82b8ab (add entire memory)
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
<<<<<<< HEAD
        
        self.redis_client.hset(meta_key, mapping = payload)
        self.redis_client.sadd(self.user_id, memory_keys)
        
        return memory_keys  
    
=======

        self.redis_client.hset(meta_key, mapping = payload)
        self.redis_client.sadd(self.user_id, memory_keys)

        return memory_keys

>>>>>>> 2a82b8ab (add entire memory)
    # search same memory according to vector
    def search(self, query_embedding : List[float], k: int = 3):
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
                "tags": meta.get("tags", "").split(",") if meta.get("tags") else [],
                "confidence": float(meta.get("confidence", "0.0")),
<<<<<<< HEAD
                "source": json.loads(meta.get("source", "{}")), 
=======
                "source": json.loads(meta.get("source", "{}")),
>>>>>>> 2a82b8ab (add entire memory)
                "score": sim,
                "ts": int(meta.get("ts", "0"))
            })
        out.sort(key=lambda x: x["score"], reverse=True)
        return out[:k]
<<<<<<< HEAD
=======


# User Profile Memory - stores user information in Redis
class UserProfileMemory:
    """Store and retrieve user profile information from Redis"""

    def __init__(self, user_id: str, redis_client):
        self.user_id = user_id
        self.redis_client = redis_client 
        self.key = f"user_profile:{user_id}"

    def store_user_info(self, user_info: dict):
        """Store user profile information in Redis"""
        # Store as JSON string
        self.redis_client.set(self.key, json.dumps(user_info, ensure_ascii=False))
        # Set expiration to 7 days
        self.redis_client.expire(self.key, 604800)

    def get_user_info(self) -> Optional[dict]:
        """Retrieve user profile information from Redis"""
        data = self.redis_client.get(self.key)
        if data:
            return json.loads(data)
        return None

    def update_user_info(self, updates: dict):
        """Update specific fields in user profile"""
        user_info = self.get_user_info()
        if user_info:
            user_info.update(updates)
            self.store_user_info(user_info)
            return True
        return False

    def clear_user_info(self):
        """Clear user profile from Redis"""
        self.redis_client.delete(self.key)

    def exists(self) -> bool:
        """Check if user profile exists in Redis"""
        return self.redis_client.exists(self.key) > 0
>>>>>>> 2a82b8ab (add entire memory)
        
    
    
    
