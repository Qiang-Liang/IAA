import dotenv
import hashlib
import numpy as np
import re
from typing import Optional, Type, Any, List
from langchain.tools import BaseTool
from pydantic import BaseModel, Field, PrivateAttr
from langchain_community.vectorstores import FAISS
from sentence_transformers import CrossEncoder
import json
from collections import defaultdict

dotenv.load_dotenv()

def _h(s):
    return hashlib.sha1(s.strip().lower().encode("utf-8")).hexdigest()

def _norm(v):
    v = np.array(v, dtype=np.float32)
    return v / (np.linalg.norm(v) + 1e-9)

def extract_course_codes(query: str):
    pattern = r'(?<![a-zA-Z])([A-Za-z]{4}\d{4})(?![a-zA-Z0-9])'
    codes = re.findall(pattern, query)
    return list(set(code.upper() for code in codes))

def advanced_recall(query, store, k=10, fetch_k=100, diversity_threshold=0.92):
    """
    Hybrid recall strategy - exact matching + vector retrieval
    
    Args:
        query: Query text
        store: FAISS vectorstore
        k: Final number of documents to return
        fetch_k: Initial recall count
        diversity_threshold: Diversity threshold (cosine similarity)
    
    Returns:
        List of documents
    """
    course_codes = extract_course_codes(query)
    exact_matches = []
    
    if course_codes:
        print(f"[Recall] Detected course codes: {course_codes}")
        print(f"[Recall] Searching docstore for exact matches...")
        
        docstore = store.docstore
        for doc_id, doc in docstore._dict.items():
            url = doc.metadata.get("url", "")
            doc_id_val = doc.metadata.get("doc_id", "")
            
            if any(code in url for code in course_codes):
                exact_matches.append(doc)
                if len(exact_matches) <= 3:
                    print(f"  ✓ Found: {url}")
        
        print(f"[Recall] Found {len(exact_matches)} exact matches in docstore")
    
    try:
        vector_docs = store.max_marginal_relevance_search(
            query, 
            k=fetch_k,
            fetch_k=fetch_k * 2,
            lambda_mult=0.5
        )
    except Exception as e:
        print(f"[WARN] MMR failed, fallback to similarity search: {e}")
        vector_docs = [d for d, _ in store.similarity_search_with_score(query, k=fetch_k)]
    
    if exact_matches:
        exact_urls = {doc.metadata.get("url", "") for doc in exact_matches}
        vector_docs_filtered = [d for d in vector_docs if d.metadata.get("url", "") not in exact_urls]
        
        docs = exact_matches + vector_docs_filtered
        print(f"[Recall] Combined: {len(exact_matches)} exact + {len(vector_docs_filtered)} vector matches")
    else:
        docs = vector_docs
    
    unique_docs = []
    seen_hashes = set()
    seen_doc_ids = set()
    kept_embeddings = []
    
    for doc in docs:
        doc_id = doc.metadata.get("doc_id")
        if doc_id and doc_id in seen_doc_ids:
            continue
        
        content_hash = _h(doc.page_content)
        if content_hash in seen_hashes:
            continue
        
        if kept_embeddings:
            embedding = _norm(store.embedding_function.embed_query(doc.page_content))
            max_similarity = max(embedding @ kept_emb for kept_emb in kept_embeddings)
            
            if max_similarity >= diversity_threshold:
                continue
            
            kept_embeddings.append(embedding)
        else:
            embedding = _norm(store.embedding_function.embed_query(doc.page_content))
            kept_embeddings.append(embedding)
        
        seen_hashes.add(content_hash)
        if doc_id:
            seen_doc_ids.add(doc_id)
        unique_docs.append(doc)
        
        if len(unique_docs) >= fetch_k:
            break
    
    return unique_docs

def advanced_rerank(query: str, recalled_docs: List, top_k: int = 5):
    """
    Advanced reranking using CrossEncoder
    
    Uses ms-marco-MiniLM model trained specifically for retrieval tasks.
    Falls back to vector similarity if CrossEncoder fails.
    
    Args:
        query: Query text
        recalled_docs: List of recalled documents
        top_k: Number of top documents to return
    
    Returns:
        Reranked documents
    """
    if not recalled_docs:
        return []
    
    print(f"[Rerank] Reranking {len(recalled_docs)} documents to top {top_k}...")
    
    try:
        import os
        os.environ.setdefault('PYTORCH_ENABLE_MPS_FALLBACK', '1')
        os.environ.setdefault('TRANSFORMERS_OFFLINE', '0')
        
        rerank_model = CrossEncoder(
            "cross-encoder/ms-marco-MiniLM-L-6-v2",
            device='cpu',
            default_activation_function=None
        )
        
        pairs = [(query, doc.page_content) for doc in recalled_docs]
        
        scores = rerank_model.predict(pairs)
        
        doc_scores = list(zip(recalled_docs, scores))
        reranked = sorted(doc_scores, key=lambda x: x[1], reverse=True)
        
        print(f"[Rerank] Top 3 scores: {[f'{s:.4f}' for _, s in reranked[:3]]}")
        
        final_docs = [doc for doc, score in reranked[:top_k]]
        
        print(f"[Rerank] Returned {len(final_docs)} documents")
        return final_docs
        
    except Exception as e:
        print(f"[Rerank] CrossEncoder failed ({str(e)[:50]}...), using original order")
        return recalled_docs[:top_k]

class SearchArgs(BaseModel):
    q: str = Field(
        ...,
        description="Natural-language query to retrieve facts for.",
    )
    k: int = Field(
        5,
        ge=1,
        le=20,
        description="Top-k documents to retrieve",
    )

class SearchTool(BaseTool):
    name: str = "search_facts"
    args_schema: Type[BaseModel] = SearchArgs
    description: str = """Search the UNSW handbook database for information about courses, programs, degrees, and academic policies.
    Use this tool to retrieve accurate facts about:
    - Course details (prerequisites, descriptions, etc.)
    - Program structures and requirements
    - Degree regulations
    Always use this tool when answering questions about UNSW academic information."""
    
    _vstore: Any = PrivateAttr()
    
    def __init__(self, vstore, **kwargs):
        super().__init__(**kwargs)
        self._vstore = vstore
    
    def _run(self, q: str, k: Optional[int] = None) -> str:
        """
        Optimized retrieval pipeline:
        1. Advanced recall (diversity-aware)
        2. Advanced rerank (semantic reranking)
        """
        final_k = k if k is not None else 5
        fetch_k = min(final_k * 20, 100)
        
        print(f"[Recall] Fetching up to {fetch_k} candidates...")
        recalled_docs = advanced_recall(
            q, 
            self._vstore, 
            k=fetch_k,
            fetch_k=fetch_k,
            diversity_threshold=0.92
        )
        print(f"[Recall] Got {len(recalled_docs)} unique documents")
        
        reranked_docs = advanced_rerank(q, recalled_docs, top_k=final_k)
        
        results = []
        for doc in reranked_docs:
            results.append({
                "page_content": doc.page_content,
                "doc_id": doc.metadata.get("doc_id", ""),
                "url": doc.metadata.get("url", ""),
                "source": doc.metadata.get("source", ""),
            })
        
        return json.dumps({"results": results}, ensure_ascii=False)
    
    async def _arun(self, q: str, k: Optional[int] = None) -> str:
        return self._run(q, k)

