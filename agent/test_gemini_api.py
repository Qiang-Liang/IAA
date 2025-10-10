"""
Test script to verify Gemini API is working correctly
Run this before running the main application
"""

import os
import sys
import dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings

dotenv.load_dotenv()

def test_gemini_api_key():
    """Test if Gemini API key is configured"""
    print("=" * 60)
    print("TEST 1: Checking Gemini API Key Configuration")
    print("=" * 60)

    api_key = os.environ.get("GEMINI_API_KEY")

    if not api_key:
        print("[FAIL] GEMINI_API_KEY not found in environment")
        print("   Please add GEMINI_API_KEY to your .env file")
        print("   Get your key from: https://aistudio.google.com/app/apikey")
        return False

    if api_key == "your_gemini_api_key_here":
        print("[FAIL] GEMINI_API_KEY is still the placeholder value")
        print("   Please replace it with your actual API key")
        return False

    print(f"[PASS] API key found (starts with: {api_key[:10]}...)")
    return True

def test_gemini_chat_model():
    """Test if Gemini Chat model is working"""
    print("\n" + "=" * 60)
    print("TEST 2: Testing Gemini Chat Model")
    print("=" * 60)

    try:
        llm = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash-exp",
            temperature=0,
            google_api_key=os.environ.get("GEMINI_API_KEY")
        )

        print("   Sending test query to Gemini...")
        response = llm.invoke("Say 'Hello, I am working!' in 5 words or less.")

        print(f"[PASS] Gemini responded successfully")
        print(f"   Response: {response.content}")
        return True

    except Exception as e:
        print(f"[FAIL] Error communicating with Gemini API")
        print(f"   Error: {str(e)}")
        print("\n   Possible issues:")
        print("   1. Invalid API key")
        print("   2. API key doesn't have access to Gemini 2.0 Flash")
        print("   3. Network connectivity issues")
        print("   4. Quota exceeded")
        return False

def test_huggingface_embeddings():
    """Test if HuggingFace Embeddings model is working"""
    print("\n" + "=" * 60)
    print("TEST 3: Testing HuggingFace Embeddings Model")
    print("=" * 60)

    try:
        embeddings = HuggingFaceEmbeddings(
            model_name="sentence-transformers/all-MiniLM-L6-v2"
        )

        print("   Generating embeddings for test text...")
        test_text = "This is a test sentence for embedding generation."
        result = embeddings.embed_query(test_text)

        print(f"[PASS] Embeddings generated successfully")
        print(f"   Embedding dimension: {len(result)}")
        return True

    except Exception as e:
        print(f"[FAIL] Error generating embeddings")
        print(f"   Error: {str(e)}")
        print("\n   Possible issues:")
        print("   1. Model download failed")
        print("   2. Insufficient memory")
        print("   3. Network connectivity issues")
        return False

def test_gemini_with_tools():
    """Test if Gemini can work with tools (for agent functionality)"""
    print("\n" + "=" * 60)
    print("TEST 4: Testing Gemini with Tool Binding")
    print("=" * 60)

    try:
        from langchain.tools import Tool

        # Create a simple test tool
        def dummy_tool(query: str) -> str:
            return f"Dummy result for: {query}"

        tools = [
            Tool(
                name="test_tool",
                description="A test tool for verification",
                func=dummy_tool
            )
        ]

        llm = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash-exp",
            temperature=0,
            google_api_key=os.environ.get("GEMINI_API_KEY")
        ).bind_tools(tools)

        print("   Testing tool binding...")
        response = llm.invoke("Hello")

        print(f"[PASS] Gemini works with tool binding")
        print(f"   Model accepts tools and responds correctly")
        return True

    except Exception as e:
        print(f"[FAIL] Error with tool binding")
        print(f"   Error: {str(e)}")
        return False

def main():
    """Run all tests"""
    print("\n" + "=" * 60)
    print("GEMINI API TEST SUITE")
    print("=" * 60 + "\n")

    results = []

    # Run tests
    results.append(("API Key Configuration", test_gemini_api_key()))

    if results[0][1]:  # Only continue if API key is valid
        results.append(("Chat Model", test_gemini_chat_model()))
        results.append(("Embeddings Model", test_huggingface_embeddings()))
        results.append(("Tool Binding", test_gemini_with_tools()))
    else:
        print("\n*** WARNING: Skipping remaining tests due to API key issues ***")

    # Summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)

    passed = sum(1 for _, result in results if result)
    total = len(results)

    for test_name, result in results:
        status = "[PASS]" if result else "[FAIL]"
        print(f"  {status} - {test_name}")

    print("\n" + "-" * 60)
    print(f"  Results: {passed}/{total} tests passed")
    print("-" * 60)

    # Check critical tests (API Key, Chat Model, Tool Binding)
    critical_tests = [("API Key Configuration", results[0][1])]
    if len(results) > 1:
        critical_tests.append(("Chat Model", results[1][1]))
    if len(results) > 3:
        critical_tests.append(("Tool Binding", results[3][1]))

    critical_passed = all(result for _, result in critical_tests)

    if passed == total:
        print("\n*** SUCCESS! All tests passed! ***")
        print("   Your Gemini API is fully functional and ready to use.")
        print("\n   You can now run:")
        print("   python main_no_redis.py")
        return 0
    elif critical_passed:
        print("\n*** PARTIAL SUCCESS! Critical tests passed! ***")
        print("   Your Gemini API is working for chat and tool use.")
        print("   Note: Embeddings use HuggingFace (local, no API needed)")
        print("\n   You can still run:")
        print("   python main_no_redis.py")
        print("\n   (The app will use cached FAISS embeddings)")
        return 0
    else:
        print("\n*** WARNING: CRITICAL TESTS FAILED ***")
        print("   Please fix the issues above before running the main application.")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)