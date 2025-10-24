#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
测试最小数据库和FAISS索引是否正常工作
"""

import sys
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))

from langchain_community.vectorstores import FAISS
try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings

print("=" * 60)
print("Testing Minimal Database Integration")
print("=" * 60)

# Load FAISS index
faiss_dir = Path(__file__).parent.parent / "faiss_idx"
print(f"\n1. Loading FAISS index: {faiss_dir}")

try:
    embedding_model = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-mpnet-base-v2",
        model_kwargs={"device": "cpu"},
        encode_kwargs={"normalize_embeddings": True}
    )
    print("   [OK] Embedding model loaded")
    
    vectorstore = FAISS.load_local(
        str(faiss_dir),
        embedding_model,
        allow_dangerous_deserialization=True
    )
    print("   [OK] FAISS index loaded")
    
except Exception as e:
    print(f"   [FAIL] Loading failed: {e}")
    sys.exit(1)

# Test queries
print("\n2. Testing query functionality")
test_queries = [
    "What is the Master of Information Technology program 8543?",
    "COMP9900",
    "MATH courses",
    "GSOE courses"
]

for query in test_queries:
    print(f"\nQuery: {query}")
    try:
        results = vectorstore.similarity_search(query, k=3)
        print(f"   [OK] Found {len(results)} results")
        if results:
            print(f"   Preview: {results[0].page_content[:150]}...")
    except Exception as e:
        print(f"   [FAIL] Query failed: {e}")

# Summary
print("\n" + "=" * 60)
print("Test completed!")
print(f"Index location: {faiss_dir}")
print(f"Data file: {Path(__file__).parent / 'data' / 'unsw_handbook.txt'}")
print("=" * 60)

