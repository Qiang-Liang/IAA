import os
import dotenv
from langchain_google_genai import ChatGoogleGenerativeAI
from tools.tool_box import get_tool_list
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from State import GraphState

dotenv.load_dotenv()

# System prompt to instruct the LLM when to use tools
SYSTEM_PROMPT = """You are an AI assistant for UNSW academic advising. You have access to tools to help answer questions.

Available tools:
1. search_facts - Search the UNSW handbook for course/program information
2. get_user_info - Get information about the current user (their profile, courses, bookmarks)

When to use tools:
- Use search_facts for UNSW course details, program structures, prerequisites, etc.
- Use get_user_info when the user asks about THEIR own information (e.g., "What courses am I taking?", "What's my major?")
- You can use both tools if needed

Always use tools to retrieve accurate information rather than guessing."""

# Base LLM without tools (will be bound per request)
base_llm = ChatGoogleGenerativeAI(
    model="gemini-2.0-flash-exp",
    temperature=0,
    google_api_key=os.environ.get("GOOGLE_API_KEY")
)


################## planning node ###############
def plan(state: GraphState) -> GraphState:

    messages = state.get("message", [])

    # Ensure we have messages to process
    if not messages:
        q = state.get("query", "")
        if q:
            messages = [HumanMessage(content=q)]
        else:
            # Return a harmless state instead of raising
            return {**state, "output": "Please provide a query.", "message": []}
        # Debug print
    print(f"Planning with {len(messages)} messages: {[type(m).__name__ for m in messages]}")

    # Add system message at the beginning if not present
    if not messages or not isinstance(messages[0], SystemMessage):
        messages = [SystemMessage(content=SYSTEM_PROMPT)] + messages

    # Check if last message is already an AI message (no tool calls pending)
    if len(messages) > 1 and isinstance(messages[-1], AIMessage):
        # If it has no tool calls, we should generate the final response
        if not getattr(messages[-1], 'tool_calls', None):
            print("No tool calls in last AI message, should go to generate")
            return state

    try:
        # Get user_id from state and bind tools dynamically
        user_id = state.get("user_id")
        tool_list = get_tool_list(user_id=user_id, state=state)
        llm = base_llm.bind_tools(tool_list)

        # Invoke the LLM
        ai_ms = llm.invoke(messages)
        print(f"Agent response has tool calls: {bool(getattr(ai_ms, 'tool_calls', None))}")
        if getattr(ai_ms, 'tool_calls', None):
            print(f"Tool calls: {[tc.get('name') for tc in ai_ms.tool_calls]}")
        # Add the AI response to messages
        new_messages = messages + [ai_ms]

        return {**state, "message": new_messages}
    except Exception as e:
        # If error, return without tool calls
        print(f"Planning error: {e}")
        error_msg = AIMessage(content=f"I encountered an issue processing the request. Let me try to help you directly with your question: {state.get('query', '')}")
        new_messages = messages + [error_msg]
        return {**state, "message": new_messages}
    
    
