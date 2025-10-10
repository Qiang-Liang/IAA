import dotenv
from langgraph.graph import StateGraph
from langgraph.prebuilt import ToolNode
from langgraph.checkpoint.memory import MemorySaver
from langchain_core.messages import HumanMessage
from State import GraphState
from generator.generate import generate_response
from memory.memory import get_memory
from planner.planning import plan
from tools.tool_box import TOOL_LIST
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

# Build LangGraph DAG
tool_node = ToolNode(TOOL_LIST)

# Create a wrapper to adapt the state for the tool node
def tool_wrapper(state: GraphState):
    """Wrapper to adapt state for tool node"""
    # Tool node expects 'messages' key
    messages = state.get("message", [])
    result = tool_node.invoke({"messages": messages})
    # The tool node only returns the new tool messages
    # We need to append them to existing messages, not replace
    tool_messages = result["messages"]
    # Keep existing messages and add new tool messages
    updated_messages = messages + tool_messages
    state["message"] = updated_messages
    return state

# beacuse the facts and citations will accumulate in continue conversation so make a clean node to delete them
# deprecated
def clean_state(state: GraphState):
    state["facts"] = []
    state["citations"] = []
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

def run_agent(query: str, session_id: str = "default"):
    """Run the agent with in-memory state (no Redis)"""

    # Create initial state
    initial_state = {
        "query": query,
        "facts": [],
        "output": "",
        "chat_history": [],
        "message": [HumanMessage(content=query)],
        "suggest_question": [],
        "citations": []
    }

    # Run the agent
    config = {"configurable": {"thread_id": session_id}}
    result = agent_chain.invoke(initial_state, config=config)

    return result
