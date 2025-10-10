import os
import dotenv
#from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_openai import ChatOpenAI
from tools.tool_box import TOOL_LIST
from langchain_core.messages import AIMessage, HumanMessage
from State import GraphState

dotenv.load_dotenv()

# load llm to decide whether to call tool
llm = ChatOpenAI(
    model="openai/gpt-4o-mini",
    temperature=0,
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY")
).bind_tools(TOOL_LIST)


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


    # Check if last message is already an AI message (no tool calls pending)
    if messages and isinstance(messages[-1], AIMessage):
        # If it has no tool calls, we should generate the final response
        if not getattr(messages[-1], 'tool_calls', None):
            print("No tool calls in last AI message, should go to generate")
            return state

    try:
        # Invoke the LLM
        ai_ms = llm.invoke(messages)
        print(f"AI response has tool calls: {bool(getattr(ai_ms, 'tool_calls', None))}")
        # Add the AI response to messages
        new_messages = messages + [ai_ms]

        return {**state, "message": new_messages}
    except Exception as e:
        # If error, return without tool calls
        error_msg = AIMessage(content=f"I encountered an issue processing the request. Let me try to help you directly with your question: {state.get('query', '')}")
        new_messages = messages + [error_msg]
        return {**state, "message": new_messages}
    
    
