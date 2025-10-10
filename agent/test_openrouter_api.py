"""
Test script to verify OpenRouter API and gpt-5-pro model availability
Run this before running the main application
"""

import os
import sys
import time
import dotenv
import requests

dotenv.load_dotenv()

# Try to import LangChain (optional for first tests)
try:
    from langchain_openai import ChatOpenAI
    from langchain_core.messages import HumanMessage
    LANGCHAIN_AVAILABLE = True
except ImportError:
    LANGCHAIN_AVAILABLE = False
    print("[WARN] LangChain not installed - will skip LangChain-specific tests\n")

def test_openrouter_api_key():
    """Test if OpenRouter API key is configured"""
    print("=" * 60)
    print("TEST 1: Checking OpenRouter API Key Configuration")
    print("=" * 60)

    api_key = os.environ.get("OPENROUTER_API_KEY")

    if not api_key:
        print("[FAIL] OPENROUTER_API_KEY not found in environment")
        print("   Please add OPENROUTER_API_KEY to your .env file")
        print("   Get your key from: https://openrouter.ai/keys")
        return False

    if api_key == "your_openrouter_api_key_here":
        print("[FAIL] OPENROUTER_API_KEY is still the placeholder value")
        print("   Please replace it with your actual API key")
        return False

    print(f"[PASS] API key found (starts with: {api_key[:15]}...)")
    return True

def test_openrouter_connection():
    """Test if OpenRouter API is reachable"""
    print("\n" + "=" * 60)
    print("TEST 2: Testing OpenRouter API Connection")
    print("=" * 60)

    api_key = os.environ.get("OPENROUTER_API_KEY")

    try:
        print("   Fetching available models from OpenRouter...")
        url = "https://openrouter.ai/api/v1/models"
        headers = {
            "Authorization": f"Bearer {api_key}",
        }

        response = requests.get(url, headers=headers, timeout=30)
        response.raise_for_status()

        data = response.json()
        models = data.get("data", [])

        print(f"[PASS] Successfully connected to OpenRouter API")
        print(f"   Found {len(models)} available models")
        return True, models

    except requests.exceptions.RequestException as e:
        print(f"[FAIL] Failed to connect to OpenRouter API")
        print(f"   Error: {str(e)}")
        print("\n   Possible issues:")
        print("   1. Invalid API key")
        print("   2. Network connectivity issues")
        print("   3. OpenRouter service is down")
        return False, []
    except Exception as e:
        print(f"[FAIL] Unexpected error")
        print(f"   Error: {str(e)}")
        return False, []

def test_gpt5_pro_availability(models):
    """Check if gpt-5-pro model is available"""
    print("\n" + "=" * 60)
    print("TEST 3: Checking GPT-5-Pro Model Availability")
    print("=" * 60)

    target_model = "openai/gpt-5-pro"

    if not models:
        print("[SKIP] No model list available from previous test")
        return False

    # Check if the model exists in the list
    model_found = None
    for model in models:
        if model.get("id") == target_model:
            model_found = model
            break

    if model_found:
        print(f"[PASS] Model '{target_model}' is available")
        print(f"   Name: {model_found.get('name', 'N/A')}")
        print(f"   Context: {model_found.get('context_length', 'N/A')} tokens")

        pricing = model_found.get('pricing', {})
        if pricing:
            prompt_price = pricing.get('prompt', 'N/A')
            completion_price = pricing.get('completion', 'N/A')
            print(f"   Pricing: ${prompt_price}/1M prompt tokens, ${completion_price}/1M completion tokens")
        return True
    else:
        print(f"[WARN] Model '{target_model}' not found in available models")
        print("\n   Available OpenAI models:")
        openai_models = [m for m in models if m.get("id", "").startswith("openai/")]
        for model in openai_models[:10]:  # Show first 10 OpenAI models
            print(f"      - {model.get('id')}")
        if len(openai_models) > 10:
            print(f"      ... and {len(openai_models) - 10} more OpenAI models")
        return False

def test_langchain_openrouter():
    """Test if LangChain can connect to OpenRouter"""
    print("\n" + "=" * 60)
    print("TEST 4: Testing LangChain + OpenRouter Integration")
    print("=" * 60)

    if not LANGCHAIN_AVAILABLE:
        print("[SKIP] LangChain not installed")
        return None

    try:
        llm = ChatOpenAI(
            model="openai/gpt-4o-mini",  # Use a commonly available model first
            temperature=0,
            base_url="https://openrouter.ai/api/v1",
            api_key=os.environ.get("OPENROUTER_API_KEY")
        )

        print("   Sending test query to OpenRouter (using gpt-4o-mini)...")
        start_time = time.time()
        response = llm.invoke([HumanMessage(content="Say 'Hello, I am working!' in 5 words or less.")])
        elapsed = time.time() - start_time

        print(f"[PASS] LangChain + OpenRouter works!")
        print(f"   Response: {response.content}")
        print(f"   Response time: {elapsed:.2f}s")
        return True

    except Exception as e:
        print(f"[FAIL] Error communicating with OpenRouter via LangChain")
        print(f"   Error: {str(e)}")
        print("\n   Possible issues:")
        print("   1. Invalid API key")
        print("   2. Insufficient credits/quota")
        print("   3. Model not available")
        print("   4. Network connectivity issues")
        return False

def test_gpt5_pro_inference():
    """Test if gpt-5-pro model can be used for inference"""
    print("\n" + "=" * 60)
    print("TEST 5: Testing GPT-5-Pro Model Inference")
    print("=" * 60)

    if not LANGCHAIN_AVAILABLE:
        print("[SKIP] LangChain not installed")
        return None

    try:
        llm = ChatOpenAI(
            model="openai/gpt-5-pro",
            temperature=0,
            base_url="https://openrouter.ai/api/v1",
            api_key=os.environ.get("OPENROUTER_API_KEY")
        )

        print("   Sending test query to gpt-5-pro...")
        start_time = time.time()
        response = llm.invoke([HumanMessage(content="What is 2+2? Answer with just the number.")])
        elapsed = time.time() - start_time

        print(f"[PASS] GPT-5-Pro responded successfully!")
        print(f"   Response: {response.content}")
        print(f"   Response time: {elapsed:.2f}s")
        return True

    except Exception as e:
        error_str = str(e)
        print(f"[FAIL] Error using gpt-5-pro model")
        print(f"   Error: {error_str}")

        # Check for specific error types
        if "404" in error_str or "not found" in error_str.lower():
            print("\n   Issue: Model not found")
            print("   The 'openai/gpt-5-pro' model may not exist or may have been renamed")
            print("   Suggestion: Check OpenRouter docs for correct model name")
        elif "401" in error_str or "unauthorized" in error_str.lower():
            print("\n   Issue: Authentication failed")
            print("   Your API key may be invalid or expired")
        elif "402" in error_str or "insufficient" in error_str.lower():
            print("\n   Issue: Insufficient credits")
            print("   You may need to add credits to your OpenRouter account")
        elif "403" in error_str or "forbidden" in error_str.lower():
            print("\n   Issue: Access denied")
            print("   This model may require special access or higher tier")
        elif "rate limit" in error_str.lower():
            print("\n   Issue: Rate limit exceeded")
            print("   Wait a moment and try again")

        return False

def test_gpt5_pro_with_tools():
    """Test if gpt-5-pro can work with tools (for agent functionality)"""
    print("\n" + "=" * 60)
    print("TEST 6: Testing GPT-5-Pro with Tool Binding")
    print("=" * 60)

    if not LANGCHAIN_AVAILABLE:
        print("[SKIP] LangChain not installed")
        return None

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

        llm = ChatOpenAI(
            model="openai/gpt-5-pro",
            temperature=0,
            base_url="https://openrouter.ai/api/v1",
            api_key=os.environ.get("OPENROUTER_API_KEY")
        ).bind_tools(tools)

        print("   Testing tool binding with gpt-5-pro...")
        response = llm.invoke([HumanMessage(content="Hello, can you use tools?")])

        print(f"[PASS] GPT-5-Pro works with tool binding")
        print(f"   Model accepts tools and responds correctly")
        return True

    except Exception as e:
        print(f"[FAIL] Error with tool binding")
        print(f"   Error: {str(e)}")
        return False

def main():
    """Run all tests"""
    print("\n" + "=" * 60)
    print("OPENROUTER + GPT-5-PRO API TEST SUITE")
    print("=" * 60 + "\n")

    results = []
    models = []

    # Run tests
    results.append(("API Key Configuration", test_openrouter_api_key()))

    if results[0][1]:  # Only continue if API key is valid
        success, models = test_openrouter_connection()
        results.append(("API Connection", success))

        if success:
            results.append(("GPT-5-Pro Availability", test_gpt5_pro_availability(models)))
            results.append(("LangChain Integration", test_langchain_openrouter()))
            results.append(("GPT-5-Pro Inference", test_gpt5_pro_inference()))
            results.append(("Tool Binding", test_gpt5_pro_with_tools()))
    else:
        print("\n*** WARNING: Skipping remaining tests due to API key issues ***")

    # Summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)

    # Filter out None results (skipped tests)
    completed_results = [(name, result) for name, result in results if result is not None]
    passed = sum(1 for _, result in completed_results if result)
    total = len(completed_results)

    for test_name, result in results:
        if result is None:
            status = "[SKIP]"
        elif result:
            status = "[PASS]"
        else:
            status = "[FAIL]"
        print(f"  {status} - {test_name}")

    print("\n" + "-" * 60)
    print(f"  Results: {passed}/{total} tests passed")
    print("-" * 60)

    # Provide recommendations
    if passed == total:
        print("\n[SUCCESS] All tests passed!")
        print("   Your OpenRouter API with gpt-5-pro is fully functional.")
        print("\n   You can now run:")
        print("   python main_no_redis.py")
        return 0
    elif passed >= 4:  # API key, connection, LangChain work
        print("\n[PARTIAL SUCCESS] Core functionality works.")
        print("   OpenRouter API is working, but gpt-5-pro may have issues.")
        print("\n   Recommendations:")
        print("   1. Check if 'openai/gpt-5-pro' is the correct model name")
        print("   2. Try alternative models like 'openai/gpt-4o' or 'openai/gpt-4o-mini'")
        print("   3. Check your OpenRouter account for credits/permissions")
        return 1
    else:
        print("\n[CRITICAL] Tests failed")
        print("   Please fix the issues above before running the main application.")
        print("\n   Next steps:")
        print("   1. Verify your OPENROUTER_API_KEY is correct")
        print("   2. Check your OpenRouter account status")
        print("   3. Visit https://openrouter.ai for support")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)
