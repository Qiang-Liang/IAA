import os
import dotenv
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from State import GraphState

dotenv.load_dotenv()


# ############# LLM generate node #############
# initial llm - Using Claude Sonnet 3.5 via OpenRouter
llm = ChatOpenAI(
    model="anthropic/claude-3.5-sonnet",
    temperature=0.5,
    api_key=os.environ.get("OPENROUTER_API_KEY"),
    base_url="https://openrouter.ai/api/v1"
)


# criterion the prompt send to LLM
prompt = ChatPromptTemplate.from_template("""
You are a helpful assistant for UNSW academic information. Answer the user's question using the chat history and retrieved facts.

Chat History:
{chat_history}

User Question:
{query}

Retrieved Facts (with source URLs):
{facts}

Instructions:
1. Answer the question comprehensively using the retrieved facts
2. **ALWAYS cite your sources by including the URL** in your answer like this:
   - For course information: "According to [course name](URL)..."
   - Or: "Based on the handbook (URL), ..."
   - Format: Use markdown links or explicitly show the URL
3. List the top 1 most relative facts with their URL if available
4. Suggest 2-3 intelligent follow-up questions that the user might ask next

Remember: Always show where the information comes from by displaying the source URL!
""")
# send prompt to LLM
chain = prompt | llm

# generate node
def generate_response(state: GraphState) -> GraphState:
    chat_txt = "\n".join(getattr(m, "content", str(m)) for m in state.get("chat_history", []))
    facts = "\n".join(state.get("facts", []))
    response = chain.invoke({"chat_history": chat_txt, "query": state["query"], "facts": facts})
    
    full_text = response.content
    
    main = full_text
    
    return {
        **state,
        "output" : main,    
    }
    
