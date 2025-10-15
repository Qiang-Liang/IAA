import os
import dotenv
from langchain_core.messages import HumanMessage, AIMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.prompts import ChatPromptTemplate
from State import GraphState

dotenv.load_dotenv()


# ############# LLM generate node #############
# initial llm
llm = ChatGoogleGenerativeAI(
    model="gemini-2.0-flash-exp",
    temperature=0,
    google_api_key=os.environ.get("GEMINI_API_KEY")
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
    #if "\n\n" in full_text:
        
        # the structure of LLM reply is like
    """
        <main answer>
        1. suggest question
        2. suggest question
        """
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
<<<<<<< HEAD
        main = full_text
        suggestions = []
    
    return {
        **state,
        "output" : main,
        "suggest_question":suggestions
=======
    """
    main = full_text
    
    return {
        **state,
        "output" : main,    
>>>>>>> 2a82b8ab (add entire memory)
    }
    
