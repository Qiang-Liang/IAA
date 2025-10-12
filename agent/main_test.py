import os
import dotenv
import sys
from langgraph_runner import run_agent
dotenv.load_dotenv()

def agent(query: str, session_id: str = "default"):
    # Test query

    print(f"\nQuery: {query}")
    print(f"Session ID: {session_id}")

    try:
        # Run the agent (progress tracking is enabled by default)
        result = run_agent(query=query, session_id=session_id)

        # Display results
        print("\n" + "=" * 60)
        print("RESULT")
        print("=" * 60)
        print(f"\nAnswer:\n{result.get('output', 'No output generated')}")
        print("\n" + "=" * 60)
        print(f"\nContext:\n{result.get('facts', 'No facts generated')[:1]}")
        print("\n" + "=" * 60)
        print(f"\citations:\n{result.get('citations', 'No citations generated')[:1]}")

        if result.get('suggest_question'):
            print(f"\n\nSuggested follow-up questions:")
            for i, question in enumerate(result['suggest_question'][1:], 1):
                print(f"  {i}. {question}")


    except Exception as e:
        import traceback
        print("\n" + "=" * 60)
        print("ERROR")
        print("=" * 60)
        print(f"\nAn error occurred: {str(e)}")
        print("\nFull traceback:")
        traceback.print_exc()
        
def main():
    """Test the Agentic RAG system"""

    # Check if OpenRouter API key is set
    if not os.getenv("OPENROUTER_API_KEY"):
        print("Error: OPENROUTER_API_KEY not found in .env file")
        return

    print("=" * 60)
    print("Agentic RAG System (In-Memory Mode - No Redis)")
    print("LangGraph + langchain + geminifree + FAISS")
    print("=" * 60)
    print()
    session_id = "001"
    
    if not sys.stdin.isatty():
        data = sys.stdin.read()
        lines = [line.strip() for line in data.split("\n") if line.strip()]
        if not lines:
            print("No input provided")
            return
        for line in lines:
            agent(line, session_id)
        return
    # interactive mode
    try:
        while True:
            query = input("> ").strip()
            if not query:
                continue
            agent(query, session_id)
    except KeyboardInterrupt:
        print("\nGoodbye!")

if __name__ == "__main__":
    sys.stdin.reconfigure(encoding='utf-8')
    main()