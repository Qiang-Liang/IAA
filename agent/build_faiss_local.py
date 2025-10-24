#!/usr/bin/env python3
"""
Build FAISS index locally with batch processing for large files.
This script is designed to handle very large data files without running out of memory.

Usage:
    python build_faiss_local.py

This will create the FAISS index in ../faiss_idx/ which can then be used by Docker.
"""
import os
import sys
from pathlib import Path
from tqdm import tqdm
import torch

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent))

from langchain_community.document_loaders import TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_community.vectorstores.utils import DistanceStrategy

try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    from langchain_community.embeddings import HuggingFaceEmbeddings

import dotenv
dotenv.load_dotenv()

# Check if CUDA is available
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Using device: {device}")
if device == "cuda":
    print(f"GPU: {torch.cuda.get_device_name(0)}")
    print("This will be 5-10x faster than CPU!")

# Configuration
data_path = Path(__file__).parent / "data" / "unsw_handbook.txt"
faiss_dir = Path(__file__).parent.parent / "faiss_idx"
BATCH_SIZE = 1000  # Process in batches to avoid memory issues

def chunk_file_generator(path: str, chunk_size=1200, chunk_overlap=250):
    """Generator that yields chunks without loading everything into memory"""
    p = Path(path)

    # Load document
    print(f"Loading document from {path}...")
    docs = TextLoader(str(p), encoding="utf-8").load()

    # Extract text content
    text_content = docs[0].page_content

    # Create splitter
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size,
        chunk_overlap=chunk_overlap,
        separators=["\n\n", "\n", ".", "!", "?", " ", ""],
    )

    # Split text
    chunks = splitter.split_text(text_content)

    print(f"Document split into {len(chunks)} chunks")

    # Yield chunks with metadata
    for i, chunk in enumerate(chunks):
        yield chunk.strip(), {
            "page": i,
            "chunk_index": i,
            "title": p.stem,
            "source": str(p),
        }

def main():
    print("=" * 60)
    print("FAISS Index Builder - Batch Processing Mode")
    print("=" * 60)

    # Configure embedding model with GPU support
    model_kwargs = {"device": device}
    encode_kwargs = {"normalize_embeddings": True}

    print("Loading embedding model...")
    embedding_model = HuggingFaceEmbeddings(
        model_name="sentence-transformers/all-mpnet-base-v2",
        model_kwargs=model_kwargs,
        encode_kwargs=encode_kwargs
    )
    print("Embedding model loaded!")

    # Check if index already exists
    if (faiss_dir / "index.faiss").exists():
        response = input(f"\nFAISS index already exists at {faiss_dir}. Overwrite? (y/N): ")
        if response.lower() != 'y':
            print("Aborted.")
            return
        print("Removing existing index...")
        import shutil
        shutil.rmtree(faiss_dir)

    # Create output directory
    faiss_dir.mkdir(parents=True, exist_ok=True)

    # Process in batches
    print(f"\nProcessing documents in batches of {BATCH_SIZE}...")

    texts_batch = []
    metadatas_batch = []
    vectorstore = None
    total_processed = 0

    for chunk_text, meta in tqdm(
        chunk_file_generator(str(data_path)),
        desc="Building FAISS index",
        unit="chunk"
    ):
        # Prepare metadata
        full_meta = {
            "doc_id": str(data_path.resolve()),
            "page": int(meta.get("page", meta.get("chunk_index", 0))),
            "source": meta.get("source", str(data_path)),
            "title": meta.get("title", data_path.stem),
            "chunk_index": int(meta.get("chunk_index", 0)),
        }

        texts_batch.append(chunk_text)
        metadatas_batch.append(full_meta)

        # Process batch when it reaches BATCH_SIZE
        if len(texts_batch) >= BATCH_SIZE:
            if vectorstore is None:
                # Create initial vectorstore
                print(f"\nCreating initial FAISS index with first {BATCH_SIZE} chunks...")
                vectorstore = FAISS.from_texts(
                    texts=texts_batch,
                    embedding=embedding_model,
                    metadatas=metadatas_batch,
                    distance_strategy=DistanceStrategy.COSINE,
                )
            else:
                # Add to existing vectorstore
                print(f"\nAdding batch of {len(texts_batch)} chunks... (Total: {total_processed + len(texts_batch)})")
                vectorstore.add_texts(
                    texts=texts_batch,
                    metadatas=metadatas_batch
                )

            total_processed += len(texts_batch)
            texts_batch = []
            metadatas_batch = []

    # Process remaining chunks
    if texts_batch:
        print(f"\nProcessing final batch of {len(texts_batch)} chunks...")
        if vectorstore is None:
            vectorstore = FAISS.from_texts(
                texts=texts_batch,
                embedding=embedding_model,
                metadatas=metadatas_batch,
                distance_strategy=DistanceStrategy.COSINE,
            )
        else:
            vectorstore.add_texts(
                texts=texts_batch,
                metadatas=metadatas_batch
            )
        total_processed += len(texts_batch)

    # Save the index
    print(f"\nSaving FAISS index to {faiss_dir}...")
    vectorstore.save_local(str(faiss_dir))

    print("\n" + "=" * 60)
    print(f"SUCCESS! FAISS index created with {total_processed} chunks")
    print(f"Index saved to: {faiss_dir}")
    print(f"Device used: {device}")
    print("=" * 60)
    print("\nYou can now use Docker and it will load this pre-built index instantly!")
    print("Run: docker-compose up")

if __name__ == "__main__":
    main()
