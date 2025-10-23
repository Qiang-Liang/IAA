import os
import dotenv
from pathlib import Path

from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_community.vectorstores.utils import DistanceStrategy

try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings

dotenv.load_dotenv()

# ---------- chunkers ----------
def chunk_file(path: str, chunk_size=800, chunk_overlap=150):
    p = Path(path)
    suf = p.suffix.lower()

    if suf == ".pdf":
        docs = PyPDFLoader(str(p)).load()
    else:
        docs = TextLoader(str(p), encoding="utf-8").load()

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", "。", "！", "？", ".", "!", "?", " ", ""],
    )
    chunks = splitter.split_documents(docs)

    results = []
    for i, d in enumerate(chunks):
        meta = d.metadata or {}
        page = int(meta.get("page", i))  # PDF keeps real page; text uses chunk index
        results.append((
            d.page_content.strip(),
            {
                "page": page,
                "chunk_index": i,
                "title": meta.get("title", p.stem),
                "source": meta.get("source") or str(p),
            }
        ))
    return results

# ---------- paths & embedding ----------
data_path = Path(__file__).parent / "data" / "unsw_handbook.txt"
embedding_model = HuggingFaceEmbeddings(model_name="sentence-transformers/all-mpnet-base-v2")

# ---------- build texts + metadatas ----------
texts, metadatas = [], []
for chunk_text, meta in chunk_file(str(data_path), chunk_size=800, chunk_overlap=150):
    texts.append(chunk_text)
    metadatas.append({
        # stable per-document id: absolute file path
        "doc_id": str(data_path.resolve()),
        "page": int(meta.get("page", meta.get("chunk_index", 0))),
        "source": meta.get("source", str(data_path)),
        "title": meta.get("title", data_path.stem),
        "chunk_index": int(meta.get("chunk_index", 0)),
    })

# ---------- create / load FAISS (MPNet -> COSINE) ----------
# Use absolute path relative to this file, so it works from any working directory
faiss_dir = Path(__file__).parent.parent / "faiss_idx"
vectorstore = None

# Try to load existing index, rebuild if corrupted or incompatible
if (Path(faiss_dir) / "index.faiss").exists():
    try:
        print(f"Loading FAISS index from {faiss_dir}...")
        vectorstore = FAISS.load_local(
            str(faiss_dir),
            embeddings=embedding_model,
            allow_dangerous_deserialization=True,
            distance_strategy=DistanceStrategy.COSINE,
        )
        print(f"FAISS index loaded successfully. Chunks: {vectorstore.index.ntotal}")
    except Exception as e:
        print(f"Warning: Failed to load FAISS index: {e}")
        print("Rebuilding index from scratch...")
        vectorstore = None

# Build new index if loading failed or index doesn't exist
if vectorstore is None:
    print(f"Building new FAISS index from {data_path}...")
    vectorstore = FAISS.from_texts(
        texts=texts,
        embedding=embedding_model,
        metadatas=metadatas,
        distance_strategy=DistanceStrategy.COSINE,
    )
    print(f"Saving FAISS index to {faiss_dir}...")
    vectorstore.save_local(str(faiss_dir))
    print(f"FAISS index saved. Chunks: {len(texts)}")

print(f"FAISS ready. Chunks: {len(texts)}; dir: {faiss_dir}")
