from typing import TypedDict, List, Annotated
from langchain_core.messages import BaseMessage
from operator import add

# query is the user input
# facts is the page content of the retrieved document
# output is the final answer of agent
# chat_history is the chat history include human and AI
# message is the message include tool, AI, human which is message in all graph
# suggest_question is the question suggested by agent
# citiations is the citation of the retrieved document
class GraphState(TypedDict):
    query: str
    facts: List[str]
    output: str
    chat_history: List[BaseMessage]
    message: List[BaseMessage]
    suggest_question: List[str]
    citations: List[dict]
    LongMemory_store: List[dict]
    
    