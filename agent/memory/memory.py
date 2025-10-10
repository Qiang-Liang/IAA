import os
import json
import dotenv
from typing import List, Optional
from langchain_core.messages import BaseMessage, message_to_dict, messages_from_dict
from redis import Redis
from datetime import datetime

dotenv.load_dotenv()

# Redis configuration
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_DB = int(os.getenv("REDIS_DB", 0))
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", None)

class RedisMemoryStore:
    # use redis to store chat history and metadata
    def __init__(self, session_id: str):
        # Initialize Redis
        self.session_id = session_id
        self.redis_client = Redis(
            host=REDIS_HOST,
            port=REDIS_PORT,
            db=REDIS_DB,
            password=REDIS_PASSWORD,
            decode_responses=True
        )
        self.messages_key = f"chat:session:{session_id}:messages"
        self.metadata_key = f"chat:session:{session_id}:metadata"

    def add_message(self, message: BaseMessage) -> None:
        """
        Add a message to the chat history

        Args:
            message: The message to add (HumanMessage or AIMessage)
        """
        # first
        # Convert message to dict
        msg_dict = message_to_dict(message)
        msg_json = json.dumps(msg_dict)

        # Add to Redis list
        self.redis_client.rpush(self.messages_key, msg_json)

        # Update metadata
        self._update_metadata()

    def add_messages(self, messages: List[BaseMessage]) -> None:
        """
        Add multiple messages to the chat history

        Args:
            messages: List of messages to add
        """
        for message in messages:
            self.add_message(message)

    def get_messages(self, limit: Optional[int] = None) -> List[BaseMessage]:
        """
        Retrieve messages from chat history

        Args:
            limit: Maximum number of recent messages to retrieve (None for all)

        Returns:
            List of messages in chronological order
        """
        if limit:
            # Get last N messages
            msg_strings = self.redis_client.lrange(self.messages_key, -limit, -1)
        else:
            # Get all messages
            msg_strings = self.redis_client.lrange(self.messages_key, 0, -1)

        # Convert back to message objects
        msg_dicts = [json.loads(msg_str) for msg_str in msg_strings]
        messages = messages_from_dict(msg_dicts)

        return messages

    def get_recent_context(self, num_exchanges: int = 5) -> List[BaseMessage]:
        """
        Get recent conversation context (pairs of human-AI exchanges)

        Args:
            num_exchanges: Number of recent exchanges to retrieve

        Returns:
            List of recent messages
        """
        # Each exchange is 2 messages (human + AI)
        limit = num_exchanges * 2
        return self.get_messages(limit=limit)

    def clear(self) -> None:
        """Clear all messages and metadata for this session"""
        self.redis_client.delete(self.messages_key)
        self.redis_client.delete(self.metadata_key)

    def get_message_count(self) -> int:
        """Get total number of messages in the session"""
        return self.redis_client.llen(self.messages_key)

    def session_exists(self) -> bool:
        """Check if the session has any stored messages"""
        return self.redis_client.exists(self.messages_key) > 0

    def _update_metadata(self) -> None:
        """Update session metadata (last updated time, message count)"""
        metadata = {
            "last_updated": datetime.now().isoformat(),
            "message_count": self.get_message_count()
        }
        self.redis_client.hset(self.metadata_key, mapping=metadata)

    def get_metadata(self) -> dict:
        """Get session metadata"""
        metadata = self.redis_client.hgetall(self.metadata_key)
        return metadata if metadata else {}


class MemoryManager:
    """
    Manager for handling multiple memory sessions
    """

    def __init__(self):
        self.redis_client = Redis(
            host=REDIS_HOST,
            port=REDIS_PORT,
            db=REDIS_DB,
            password=REDIS_PASSWORD,
            decode_responses=True
        )

    def get_session(self, session_id: str) -> RedisMemoryStore:
        """Get or create a memory store for a session"""
        return RedisMemoryStore(session_id)

    def list_sessions(self) -> List[str]:
        """List all active session IDs"""
        pattern = "chat:session:*:messages"
        keys = self.redis_client.keys(pattern)
        # Extract session IDs from keys
        sessions = [key.split(":")[2] for key in keys]
        return sessions

    def delete_session(self, session_id: str) -> None:
        """Delete a session and all its data"""
        memory = RedisMemoryStore(session_id)
        memory.clear()

    def cleanup_old_sessions(self, days_old: int = 30) -> int:
        """
        Cleanup sessions older than specified days

        Args:
            days_old: Number of days to keep sessions

        Returns:
            Number of sessions deleted
        """
        deleted_count = 0
        sessions = self.list_sessions()

        for session_id in sessions:
            memory = RedisMemoryStore(session_id)
            metadata = memory.get_metadata()

            if metadata and "last_updated" in metadata:
                last_updated = datetime.fromisoformat(metadata["last_updated"])
                days_since_update = (datetime.now() - last_updated).days

                if days_since_update > days_old:
                    memory.clear()
                    deleted_count += 1

        return deleted_count


# Convenience function for backward compatibility
def get_memory(session_id: str) -> RedisMemoryStore:
    """
    Get or create a memory store for a session

    Args:
        session_id: Unique identifier for the conversation session

    Returns:
        RedisMemoryStore instance for the session
    """
    return RedisMemoryStore(session_id)