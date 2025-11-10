import dotenv
import hashlib
import numpy as np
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

def advanced_recall(query, store, k=10, fetch_k=100, diversity_threshold=0.92):
    try:
        docs = store.max_marginal_relevance_search(
            query, 
            k=fetch_k,
            fetch_k=fetch_k * 2,
            lambda_mult=0.5
        )
    except Exception as e:
        print(f"[WARN] MMR failed, fallback to similarity search: {e}")
        docs = [d for d, _ in store.similarity_search_with_score(query, k=fetch_k)]
    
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
    if not recalled_docs:
        return []
    
    print(f"[Rerank] Reranking {len(recalled_docs)} documents to top {top_k}...")
    
    rerank_model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
    
    pairs = [(query, doc.page_content) for doc in recalled_docs]
    
    scores = rerank_model.predict(pairs)
    
    doc_scores = list(zip(recalled_docs, scores))
    reranked = sorted(doc_scores, key=lambda x: x[1], reverse=True)
    
    print(f"[Rerank] Top 3 scores: {[f'{s:.4f}' for _, s in reranked[:3]]}")
    
    final_docs = [doc for doc, score in reranked[:top_k]]
    
    print(f"[Rerank] Returned {len(final_docs)} documents")
    return final_docs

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

