import os
import dotenv
from langchain_core.messages import HumanMessage, AIMessage
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from State import GraphState

dotenv.load_dotenv()


# ############# LLM generate node #############
# initial llm
llm = ChatOpenAI(
    model="openai/gpt-4o-mini",
    temperature=0,
    base_url="https://openrouter.ai/api/v1",
    api_key=os.environ.get("OPENROUTER_API_KEY")
)


# criterion the prompt send to LLM
prompt = ChatPromptTemplate.from_template("""
You are a helpful assistant. Answer the user's question using the chat history and retrieved facts.

Chat History:
{chat_history}

User Question:
{query}

retrieved facts:
{facts}

Answer clearly first, then suggest 2-3 intelligent follow-up questions that the user might ask next.
""")
# send prompt to LLM
chain = prompt | llm

# generate node
def generate_response(state: GraphState) -> GraphState:
    # send chat history, facts, citations to LLM
    chat_txt = "\n".join(getattr(m, "content", str(m)) for m in state.get("chat_history", []))
    facts = "\n".join(state.get("facts", []))
    #citations = "\n".join(getattr(m, "source", str(m)) for m in state.get("citations", []))
    response = chain.invoke({"chat_history": chat_txt, "query": state["query"], "facts": facts})
    
    full_text = response.content
    
    # extract the follow-up and main answer
    if "\n\n" in full_text:
        # the structure of LLM reply is like
        """
        <main answer>
        1. suggest question
        2. suggest question
        """
        main, last_block = full_text.strip().rsplit("\n\n", 1)
        lines = last_block.strip().split("\n")
        suggestions = [
            line.lstrip("1234567890.:-• ").strip()
            for line in lines if len(line.split()) > 2
        ][:3]
        if not suggestions:
            main = full_text
    else:
        main = full_text
        suggestions = []
    
    # the chat history 
    update_history = state.get("chat_history", []) + [
        HumanMessage(content=state["query"]),
        AIMessage(content=main)
    ]
    
    return {
        **state,
        "output" : main,
        "chat_history": update_history,
        "suggest_question":suggestions
    }
    
