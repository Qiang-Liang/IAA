#!/usr/bin/env python3

import os
import sys
import re
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from langchain_community.vectorstores import FAISS
from langchain_community.vectorstores.utils import DistanceStrategy

try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings

import dotenv
dotenv.load_dotenv()

# Check device
try:
    import torch
    device = "cuda" if torch.cuda.is_available() else "cpu"
except ImportError:
    device = "cpu"
print(f"Using device: {device}")

# Configuration
data_path = Path(__file__).parent / "data" / "unsw_handbook.txt"
faiss_dir = Path(__file__).parent.parent / "faiss_idx"
BATCH_SIZE = 500

def parse_entries_by_url(file_path: str):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    pattern = r'条目 #\d+'
    parts = re.split(pattern, content)
    
    chunks = []
    entry_count = 0
    
    for part in parts:
        part = part.strip()
        if not part or len(part) < 100:
            continue
            
        url_match = re.search(r'URL:\s*(https?://[^\s]+)', part)
        
        if url_match:
            url = url_match.group(1)
            entry_count += 1
            
            code_match = re.search(r'/(COMP|MATH|GSOE|courses|programs|specialisations)/\d+/([A-Z0-9]+)', url)
            doc_id = code_match.group(2) if code_match else f"doc_{entry_count}"
            
            metadata = {
                "doc_id": doc_id,
                "url": url,
                "source": str(file_path),
                "chunk_index": entry_count,
                "entry_type": code_match.group(1) if code_match else "unknown"
            }
            
            chunks.append((part, metadata))
    
    return chunks

def main():
    print("=" * 60)
    print("FAISS Index Builder - Optimized by URL")
    print("=" * 60)
    
    # Load embedding model
    model_kwargs = {"device": device}
    encode_kwargs = {"normalize_embeddings": True}
    
    print("\nLoading embedding model...")
    embedding_model = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-mpnet-base-v2",
        model_kwargs=model_kwargs,
        encode_kwargs=encode_kwargs
    )
    print("Embedding model loaded!")
    
    # Check if index exists
    if (faiss_dir / "index.faiss").exists():
        response = input(f"\nFAISS index already exists. Overwrite? (y/N): ")
        if response.lower() != 'y':
            print("Aborted.")
            return
        import shutil
        shutil.rmtree(faiss_dir)
    
    faiss_dir.mkdir(parents=True, exist_ok=True)
    
    # Parse entries by URL
    print(f"\nParsing document by URL: {data_path}")
    chunks = parse_entries_by_url(str(data_path))
    print(f"Found {len(chunks)} entries (one per URL)")
    
    # Show sample
    if chunks:
        sample_text, sample_meta = chunks[0]
        print(f"\nSample chunk:")
        print(f"  Doc ID: {sample_meta['doc_id']}")
        print(f"  URL: {sample_meta['url']}")
        print(f"  Length: {len(sample_text)} chars")
        print(f"  Preview: {sample_text[:200]}...")
    
    # Build FAISS index in batches
    print(f"\nBuilding FAISS index in batches of {BATCH_SIZE}...")
    
    vectorstore = None
    total_processed = 0
    total_batches = (len(chunks) + BATCH_SIZE - 1) // BATCH_SIZE
    
    for batch_idx, i in enumerate(range(0, len(chunks), BATCH_SIZE), 1):
        batch = chunks[i:i+BATCH_SIZE]
        texts_batch = [text for text, _ in batch]
        metadatas_batch = [meta for _, meta in batch]
        
        if vectorstore is None:
            # Create initial vectorstore
            print(f"\n[Batch {batch_idx}/{total_batches}] Creating initial FAISS index with first {len(texts_batch)} chunks...")
            vectorstore = FAISS.from_texts(
                texts=texts_batch,
                embedding=embedding_model,
                metadatas=metadatas_batch,
                distance_strategy=DistanceStrategy.COSINE,
            )
        else:
            # Add to existing vectorstore
            print(f"[Batch {batch_idx}/{total_batches}] Adding {len(texts_batch)} chunks... (Total: {total_processed + len(texts_batch)})")
            vectorstore.add_texts(
                texts=texts_batch,
                metadatas=metadatas_batch
            )
        
        total_processed += len(texts_batch)
    
    # Save the index
    print(f"\nSaving FAISS index to {faiss_dir}...")
    vectorstore.save_local(str(faiss_dir))
    
    print("\n" + "=" * 60)
    print(f"SUCCESS! FAISS index created")
    print(f"  Total entries: {total_processed}")
    print(f"  Average chunk size: {sum(len(t) for t, _ in chunks) // len(chunks)} chars")
    print(f"  Index saved to: {faiss_dir}")
    print(f"  Distance metric: COSINE")
    print("=" * 60)

if __name__ == "__main__":
    main()

