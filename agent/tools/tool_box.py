from tools.RAGtool import SearchTool
from tools.UserInfoTool import UserInfoTool
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from pathlib import Path
import os

# Initialize FAISS vectorstore (load once)
def load_vectorstore():
    """Load FAISS vectorstore from disk"""
    # Path structure: /app/agent/tools/tool_box.py -> /app/faiss_idx
    faiss_dir = Path(__file__).parent.parent.parent / "faiss_idx"
    
    if not faiss_dir.exists():
        raise FileNotFoundError(f"FAISS index not found at {faiss_dir}")
    
    embedding_model = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True}
    )
    
    vectorstore = FAISS.load_local(
        str(faiss_dir),
        embedding_model,
        allow_dangerous_deserialization=True
    )
    print("FAISS index loaded successfully.")
    return vectorstore

# Load vectorstore once at module level
try:
    vectorstore = load_vectorstore()
except Exception as e:
    print(f"Error loading FAISS vectorstore: {e}")
    vectorstore = None

# Note: UserInfoTool will be created with user_id in langgraph_runner
# add whitelist for tools
def get_tool_list(user_id=None, state=None):
    tools = []
    # list tools
    tools_box = {
        "search_facts": SearchTool(vstore=vectorstore) if vectorstore else None,
        "user_info": UserInfoTool(user_id=user_id)

    }

    # Get blacklist from state if provided
    blacklist = state.get("blacklist", []) if state else []

    for tool_name, tool in tools_box.items():
        # Skip None tools
        if tool is None:
            continue
        # check blacklist
        if tool_name in blacklist:
            continue
        tools.append(tool)

    return tools
