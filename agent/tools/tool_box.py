from tools.RAGtool import SearchTool
<<<<<<< HEAD
=======
from tools.UserInfoTool import UserInfoTool
>>>>>>> 2a82b8ab (add entire memory)
from vec_extact import vectorstore

# Note: UserInfoTool will be created with user_id in langgraph_runner
def get_tool_list(user_id=None):
    """Get list of tools, optionally with user_id for UserInfoTool"""
    tools = [SearchTool(vectorstore)]
    if user_id:
        tools.append(UserInfoTool(user_id=user_id))
    return tools

# Default tool list without user context (for initialization)
TOOL_LIST = [SearchTool(vectorstore)]