from tools.RAGtool import SearchTool
from tools.UserInfoTool import UserInfoTool
from vec_extact import vectorstore

# Note: UserInfoTool will be created with user_id in langgraph_runner
# add whitelist for tools
def get_tool_list(user_id=None, state=None):
    tools = []
    # list tools
    tools_box = {
        "search_facts": SearchTool(vstore=vectorstore),
        "user_info": UserInfoTool(user_id=user_id)

    }

    # Get blacklist from state if provided
    blacklist = state.get("blacklist", []) if state else []

    for tool_name, tool in tools_box.items():
        # check blacklist
        if tool_name in blacklist:
            continue
        tools.append(tool)

    return tools
