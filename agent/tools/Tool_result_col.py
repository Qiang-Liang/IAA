from langchain_core.messages import AIMessage, ToolMessage
import json
from State import GraphState


def Tool_result_col(state: GraphState) -> GraphState:
    # extract tool result
    message = state.get("message", [])
    ai_idx = None
    for i in range(len(message) - 1, -1, -1):
        m = message[i]
        if isinstance(m, AIMessage) and getattr(m, "tool_calls", None):
            ai_idx = i
            break
    if ai_idx is None:
        return state

    # this the called tool id 
    call_idx = set(getattr(tc, "id", tc.get("id")) for tc in message[ai_idx].tool_calls)

    # collect the tool output
    items = []
    for m in message[ai_idx + 1:]:
        if isinstance(m, AIMessage):
            break
        if isinstance(m, ToolMessage) and m.tool_call_id in call_idx:
            try:
                payload = json.loads(m.content)
                items.extend(payload.get("results", []))
            except Exception:
                items.append({"text": str(m.content), "source": "tool", "score": 0.0})
    
    # this only thge attribute not exist create it not reset it
    state.setdefault("facts",[])
    state.setdefault("citations",[])
    
    #print(items)
    # in the item have page_content, source, doc_id, page 4 attributes
    
    for i in items:
        # Handle different formats of tool results
        if "page_content" in i:
            state["facts"].append(i["page_content"])
        elif "text" in i:
            state["facts"].append(i["text"])
        else:
            state["facts"].append(str(i))

        # Fix: append dict, not extend
        state["citations"].append({
            "source": i.get("source", "tool"),
            "doc_id": i.get("doc_id", ""),
            "page": i.get("page", 0),
        })
    return state

# function for long memory extracted result and change graph state
def Longmemory_extract(tool_name, payload):
    if tool_name =="SearchTool":
        # preprocess the long memory fields 
        return {
            "type": "fact",
            "topic": "UNSW handbook",
            "content": payload["text_content"],
        }
