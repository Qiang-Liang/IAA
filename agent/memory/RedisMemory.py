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
# the data structure in long memory is hash th value is json
# the vector will store this memory embedding per memory
# the metadata store as hash key is the user id with memory id, value is dict
class LongMemory:
    def __init__(self,vector_id, user_id):
        self.redis_client = Redis(
            host=redis_host,
            port=redis_port,
            db=redis_db
        )
        self.vector_id = vector_id
        self.user_id = user_id
        self.idset_key = f"mem:{user_id}:idset"

    # add extracted message include updata the vector and metadata
    # metadata include
    def add_message(self, fields, embedding : List[float]):
        memory_keys = uuid.uuid4().hex
        meta_key = f"mem:{self.user_id}:{memory_keys}:metadata"

        # update vector the vector store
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

        self.redis_client.hset(meta_key, mapping = payload)
        self.redis_client.sadd(self.user_id, memory_keys)

        return memory_keys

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
                "source": json.loads(meta.get("source", "{}")),
                "score": sim,
                "ts": int(meta.get("ts", "0"))
            })
        out.sort(key=lambda x: x["score"], reverse=True)
        return out[:k]


# User Profile Memory - stores user information in Redis
class UserProfileMemory:
    def __init__(self, user_id: str):
        self.user_id = user_id
        self.redis_client =Redis(
            host=redis_host,
            port=redis_port,
            db=redis_db
        )
 
        self.key = f"user_profile:{user_id}"
    
    # store user info
    def store_user_info(self, user_info: dict):
        # Store as JSON string
        info = {
            k: json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else str(v)
            for k, v in user_info.items()
        }
        
        self.redis_client.hset(self.key, mapping=info)
        # Set expiration to 7 days
        self.redis_client.expire(self.key, 604800)

    # get user info
    def get_user_info(self) -> Optional[dict]:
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
    
    # update user info
    def update_user_info(self, updates: dict):
        user_info = self.get_user_info()
        if user_info:
            # use uodates method to update existing fields
            user_info.update(updates)
            self.store_user_info(user_info)
            return True
        return False
            
    # clear user info
    def clear_user_info(self):
        self.redis_client.delete(self.key)

    # check if user info exists
    def exists(self) -> bool:
        return self.redis_client.exists(self.key) > 0
    
    # track if redis need update
    def mark_updated(self):
        self.redis_client.hset(self.key, "STALE", "true")
    
    # check if redis need update
    def is_stale(self) -> bool:
        if not self.exists():
            return True
        data = self.redis_client.hget(self.key, "STALE")
        return data == b"true" if isinstance(data, bytes) else data == "true"
    
    def clear_stale(self):
        if self.exists():
            self.redis_client.hdel(self.key, "STALE")
    
        
    
    
    
