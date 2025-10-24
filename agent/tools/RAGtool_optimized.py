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
    """生成文本hash用于去重"""
    return hashlib.sha1(s.strip().lower().encode("utf-8")).hexdigest()

def _norm(v):
    """向量归一化"""
    v = np.array(v, dtype=np.float32)
    return v / (np.linalg.norm(v) + 1e-9)

def advanced_recall(query, store, k=10, fetch_k=100, diversity_threshold=0.92):
    """
    优化的召回策略
    
    Args:
        query: 查询文本
        store: FAISS vectorstore
        k: 最终返回数量
        fetch_k: 初始召回数量
        diversity_threshold: 多样性阈值（余弦相似度）
    
    Returns:
        List of documents
    """
    try:
        # 使用MMR进行多样性召回
        docs = store.max_marginal_relevance_search(
            query, 
            k=fetch_k,
            fetch_k=fetch_k * 2,  # 先获取更多候选
            lambda_mult=0.5  # 平衡相关性和多样性
        )
    except Exception as e:
        print(f"[WARN] MMR failed, fallback to similarity search: {e}")
        # 回退到普通相似度搜索
        docs = [d for d, _ in store.similarity_search_with_score(query, k=fetch_k)]
    
    # 去重和多样性过滤
    unique_docs = []
    seen_hashes = set()
    seen_doc_ids = set()
    kept_embeddings = []
    
    for doc in docs:
        # 跳过重复的文档ID
        doc_id = doc.metadata.get("doc_id")
        if doc_id and doc_id in seen_doc_ids:
            continue
        
        # 跳过内容完全相同的
        content_hash = _h(doc.page_content)
        if content_hash in seen_hashes:
            continue
        
        # 检查多样性（避免过于相似的文档）
        if kept_embeddings:
            embedding = _norm(store.embedding_function.embed_query(doc.page_content))
            max_similarity = max(embedding @ kept_emb for kept_emb in kept_embeddings)
            
            if max_similarity >= diversity_threshold:
                continue  # 太相似，跳过
            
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
    优化的重排序 - 使用最先进的CrossEncoder
    
    使用ms-marco-MiniLM模型，这是专门为检索任务训练的，
    使用点积相似度（dot product），准确率远超欧拉距离
    
    Args:
        query: 查询文本
        recalled_docs: 召回的文档列表
        top_k: 返回前k个
    
    Returns:
        Reranked documents
    """
    if not recalled_docs:
        return []
    
    print(f"[Rerank] Reranking {len(recalled_docs)} documents to top {top_k}...")
    
    # 使用CrossEncoder模型（基于BERT的语义相似度）
    # 这个模型使用的是语义相似度，不是欧拉距离
    rerank_model = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
    
    # 准备query-document对
    pairs = [(query, doc.page_content) for doc in recalled_docs]
    
    # 获取语义相似度分数（不是距离！）
    # CrossEncoder返回的是相似度分数，分数越高越相关
    scores = rerank_model.predict(pairs)
    
    # 按分数降序排列
    doc_scores = list(zip(recalled_docs, scores))
    reranked = sorted(doc_scores, key=lambda x: x[1], reverse=True)
    
    # 打印前3个的分数用于调试
    print(f"[Rerank] Top 3 scores: {[f'{s:.4f}' for _, s in reranked[:3]]}")
    
    # 返回top_k个文档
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
        优化的检索流程：
        1. Advanced recall (多样性召回)
        2. Advanced rerank (语义重排序)
        """
        # 默认参数
        final_k = k if k is not None else 5
        fetch_k = min(final_k * 20, 100)  # 召回更多候选
        
        # 第一阶段：召回
        print(f"[Recall] Fetching up to {fetch_k} candidates...")
        recalled_docs = advanced_recall(
            q, 
            self._vstore, 
            k=fetch_k,
            fetch_k=fetch_k,
            diversity_threshold=0.92
        )
        print(f"[Recall] Got {len(recalled_docs)} unique documents")
        
        # 第二阶段：重排序
        reranked_docs = advanced_rerank(q, recalled_docs, top_k=final_k)
        
        # 格式化输出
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

