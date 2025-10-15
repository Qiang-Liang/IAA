import dotenv
from langgraph.graph import StateGraph
from langgraph.prebuilt import ToolNode
from langgraph.checkpoint.memory import MemorySaver
from langchain_core.messages import HumanMessage
from State import GraphState
from generator.generate import generate_response
from memory.RedisMemory import ShortMemory, LongMemory
from planner.planning import plan
from tools.tool_box import get_tool_list, TOOL_LIST
from tools.Tool_result_col import Tool_result_col
dotenv.load_dotenv()

def need_tool(state: GraphState):
    """Check if the agent needs to use a tool"""
    messages = state.get("message", [])
    if not messages:
        return False
    last = messages[-1]
    # Check if the last message has tool_calls
    has_tools = bool(getattr(last, "tool_calls", None))
    return has_tools

# Build LangGraph DAG with dynamic tools
def create_tool_node(user_id=None):
    """Create tool node with user context"""
    tool_list = get_tool_list(user_id)
    return ToolNode(tool_list)

# Create a wrapper to adapt the state for the tool node
def tool_wrapper(state: GraphState):
    """Wrapper to adapt state for tool node"""
    # Tool node expects 'messages' key
    # Create tool node with user context
    user_id = state.get("user_id")
    tool_node = create_tool_node(user_id)

    messages = state.get("message", [])
    result = tool_node.invoke({"messages": messages})
    # The tool node only returns the new tool messages
    # We need to append them to existing messages, not replace
    tool_messages = result["messages"]
    # Keep existing messages and add new tool messages
    updated_messages = messages + tool_messages
    state["message"] = updated_messages
    return state


graph = StateGraph(GraphState)
graph.add_node("plan", plan)
graph.add_node("tools", tool_wrapper)
graph.add_node("collect", Tool_result_col)
graph.add_node("generate", generate_response)
#graph.add_node("clean", clean_state)

graph.set_entry_point("plan")
graph.add_conditional_edges("plan", need_tool, {True: "tools", False: "generate"})
graph.add_edge("tools", "collect")
graph.add_edge("collect", "plan")
#graph.add_edge("generate", "clean")
graph.set_finish_point("generate")

# Compile with in-memory checkpoint
memory = MemorySaver()
agent_chain = graph.compile(checkpointer=memory)

<<<<<<< HEAD
def run_agent(query: str, session_id: str = "default"):
    # Create memory
    short_memory = ShortMemory(session_id=session_id)

=======
def run_agent(query: str, session_id: str = "default", user_id: str = None, user_info: dict = None):
    # Create memory
    short_memory = ShortMemory(session_id=session_id)

    # Initialize user profile memory if user_id and user_info are provided
    if user_id and user_info:
        from memory.RedisMemory import UserProfileMemory
        user_profile_mem = UserProfileMemory(user_id=user_id)

        # Store user info in Redis if not already stored
        if not user_profile_mem.exists():
            print(f"[UserProfileMemory] Storing user profile for {user_id} in Redis")
            # Clean user_info: remove sensitive and non-serializable fields
            clean_user_info = {k: v for k, v in user_info.items()
                             if k not in ['password', '_id'] and not isinstance(v, bytes)}
            user_profile_mem.store_user_info(clean_user_info)
        else:
            print(f"[UserProfileMemory] User profile for {user_id} already in Redis")

>>>>>>> 2a82b8ab (add entire memory)
    short_memory.add_Hmessage(query)
    # Create initial state
    initial_state = {
        "query": query,
        "facts": [],
        "output": "",
        "chat_history": [short_memory.get_history()],
        "message": [HumanMessage(content=query)],
        #"suggest_question": [],
        "citations": [],
        "user_id": user_id  # Pass user_id to state
    }

    # Run the agent
    config = {"configurable": {"thread_id": session_id}}
    result = agent_chain.invoke(initial_state, config=config)
    # Update short memory
    short_memory.add_Amessage(result["output"])
    #print(result["chat_history"])
    return result
