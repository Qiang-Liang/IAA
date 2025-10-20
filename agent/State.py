from typing import TypedDict, List, Annotated, Optional
from langchain_core.messages import BaseMessage
from operator import add

# query is the user input
# facts is the page content of the retrieved document
# output is the final answer of agent
# chat_history is the chat history include human and AI
# message is the message include tool, AI, human which is message in all graph
# suggest_question is the question suggested by agent
# citations is the citation of the retrieved document
# user_id is the user identifier for retrieving user information
class GraphState(TypedDict):
    query: str
    facts: List[str]
    output: str
    chat_history: List[BaseMessage]
    message: List[BaseMessage]
    #suggest_question: List[str]
    citations: List[dict]
    LongMemory_store: List[dict]
    user_id: Optional[str]  # User ID for retrieving user information
    blacklist: Optional[List[str]]  # cant be used tool list
    RAG_cache: Optional[List[str]]  # RAG use cache
    