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

# Define GraphState here to avoid circular import
# get vector from faiss
# ################# retrieve similarity document #############
"""
initiaal retriever
def retriever(state: GraphState) -> GraphState:
    # get user input embedding
    result = vectorstors.similarity_search(state["query"])
    # fatch the suit doc
    fact = [doc.page_content for doc in result]
    return {**state, "facts":fact}
"""

# use baseTool to define a custom tool
# identify the tool parameter
# define reduce duplicate funciton
def _h(s):
    return hashlib.sha1(s.strip().lower().encode("utf-8")).hexdigest()
def _norm(v):
    v = np.array(v, dtype=np.float32)
    return v / (np.linalg.norm(v) + 1e-5)

def cleaned_reult(query, store, k = 10, fetch_k = 80, near = 0.95, per_doc = 3):
    # get similarity by useing MMR or SSS the best candidate is MMR
    try:
        docs = store.max_marginal_relevance_search(query, k = k, fetch_k = fetch_k, lambda_mult = 0.4)
    except Exception:
        docs = [d for d, _ in store.similarity_search_with_score(query, k = fetch_k)]
    
    # drop duplicate
    unq, seen_id, seen_hash, kept_vecs = [], set(), set(), []
    for d in docs:
        key = (d.metadata.get("doc_id"), d.metadata.get("page", 0))
        if key in seen_id:
            continue
        h = _h(d.page_content)
        if h in seen_hash:
            continue
        v =_norm(store.embedding_function.embed_query(d.page_content))
        if kept_vecs and max( v @ kv for kv in kept_vecs) >= near:
            continue
        seen_id.add(key)
        seen_hash.add(h)
        unq.append(d)
        kept_vecs.append(v)
    bucket = defaultdict(list)
    for d in unq:
        bucket[d.metadata["doc_id"]].append(d)
    out = []
    for _, arr in bucket.items():
        out.extend(arr[:per_doc])
    return out[:k]
    
def rerank(query: str,recalled_docs: List,top_k: int = 10):
        
    if not recalled_docs:
        return []
    
    print(f" Reranking to top {top_k} documents...")
    
    pairs = [(query, doc.page_content) for doc in recalled_docs]

    # Get or initialize rerank model
    rerank_model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")

    # Get rerank scores
    rerank_scores = rerank_model.predict(pairs)

    # Create list of (doc, score) tuples
    doc_scores = list(zip(recalled_docs, rerank_scores))

    # Sort by score (descending)
    reranked_docs = sorted(doc_scores, key=lambda x: x[1], reverse=True)

    # Take top_k and extract just the documents
    final_docs = [doc for doc, score in reranked_docs[:top_k]]

    print(f"Reranked to top {len(final_docs)} documents")
    return final_docs

class SearchArgs(BaseModel):
    q: str = Field(
        ...,
        description="Natural-language query to retrieve facts for.",
    )
    k: int = Field(
        3,
        ge=1,
        le=50,
        description="Top-k doces to retrievet",
    )

# use BaesTool DIY a  retrieve tool
class SearchTool(BaseTool):
    name: str = "search_facts"
    args_schema: Type[BaseModel] = SearchArgs
    description: str = """Search the UNSW handbook database for information about courses, programs, degrees, and academic policies.
    Use this tool to retrieve accurate facts about:
    - Course details (ACCT1511, COMP9900, etc.)
    - Program structures and requirements
    - Prerequisites and exclusions
    - Academic regulations
    Always use this tool when answering questions about UNSW academic information."""
    
    _vstore: Any = PrivateAttr()
    #_k_default: int = PrivateAttr(default=3)
    
    def __init__(self, vstore, **kwargs):
        # **kwargs will combine the other parameters to a dic and send to BaseTool
        super().__init__(**kwargs)
        # vectore an the top k number
        self._vstore = vstore
        #self._k_default = k_default

    def _run(self, q: str, k: Optional[int] = None) -> str:
        # get vector from faiss
        #kk = k if k is not None else self._k_default
        recall = cleaned_reult(q,self._vstore)
        result = rerank(q, recall, top_k = k if k is not None else 10)
        item = []
        for i in result:
            item.append({
                "page_content": i.page_content,
                "source": i.metadata.get("source"),
                "doc_id": i.metadata.get("doc_id"),
                "page": i.metadata.get("page", 0),
            })

        return json.dumps({"results": item})

    async def _arun(self, q: str, k: Optional[int] = None) -> str:
        return self._run(q,k)
    