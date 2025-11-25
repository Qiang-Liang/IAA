"""
User Uploads FAISS Index Manager
Manages a separate FAISS index for user-uploaded documents with add/delete capabilities.
"""

import os
import pickle
import hashlib
from typing import List, Dict, Optional
try:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
except ImportError:
    from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_community.vectorstores import FAISS
try:
    from langchain_core.documents import Document
except ImportError:
    from langchain.schema import Document
import threading

class UserUploadsIndexManager:
    """
    Manages a separate FAISS index for user-uploaded files.
    Supports adding individual documents and deleting by document ID.
    """
    
    def __init__(self, index_path: str = "/app/agent/faiss_idx_users", 
                 model_name: str = "sentence-transformers/all-MiniLM-L6-v2"):
        self.index_path = index_path
        self.index_file = os.path.join(index_path, "index.faiss")
        self.pkl_file = os.path.join(index_path, "index.pkl")
        self.metadata_file = os.path.join(index_path, "metadata.pkl")
        self.model_name = model_name
        
        # Thread lock for concurrent access
        self.lock = threading.Lock()
        
        # Initialize embeddings
        print(f"[UserIndex] Initializing embeddings with model: {model_name}")
        self.embeddings = HuggingFaceEmbeddings(
            model_name=model_name,
            model_kwargs={'device': 'cpu'},
            encode_kwargs={'normalize_embeddings': True}
        )
        
        # Load or create index
        self._load_or_create_index()
        
    def _load_or_create_index(self):
        """Load existing index or create new one"""
        with self.lock:
            os.makedirs(self.index_path, exist_ok=True)
            
            if os.path.exists(self.index_file) and os.path.exists(self.pkl_file):
                print(f"[UserIndex] Loading existing index from {self.index_path}")
                try:
                    self.vectorstore = FAISS.load_local(
                        self.index_path, 
                        self.embeddings,
                        allow_dangerous_deserialization=True
                    )
                    
                    # Load metadata mapping (doc_id -> indices)
                    if os.path.exists(self.metadata_file):
                        with open(self.metadata_file, 'rb') as f:
                            self.doc_id_mapping = pickle.load(f)
                    else:
                        self.doc_id_mapping = {}
                        
                    print(f"[UserIndex] Index loaded successfully with {len(self.doc_id_mapping)} documents")
                except Exception as e:
                    print(f"[UserIndex] Failed to load index: {e}, creating new one")
                    self._create_empty_index()
            else:
                print(f"[UserIndex] No existing index found, creating new one")
                self._create_empty_index()
    
    def _create_empty_index(self):
        """Create an empty FAISS index"""
        # Create a dummy document to initialize the index
        dummy_doc = Document(
            page_content="Initialization document",
            metadata={"doc_id": "_init_", "source": "_init_"}
        )
        self.vectorstore = FAISS.from_documents([dummy_doc], self.embeddings)
        self.doc_id_mapping = {}
        self._save_index()
        print("[UserIndex] Empty index created")
    
    def _save_index(self):
        """Save index and metadata to disk"""
        self.vectorstore.save_local(self.index_path)
        with open(self.metadata_file, 'wb') as f:
            pickle.dump(self.doc_id_mapping, f)
        print(f"[UserIndex] Index saved with {len(self.doc_id_mapping)} documents")
    
    def _generate_doc_id(self, file_path: str, user_id: str) -> str:
        """Generate unique document ID"""
        content = f"{user_id}_{file_path}_{os.path.getmtime(file_path) if os.path.exists(file_path) else ''}"
        return hashlib.md5(content.encode()).hexdigest()
    
    def add_document(self, file_path: str, user_id: str, subject_code: str = "", 
                     course_code: str = "", metadata: Optional[Dict] = None) -> str:
        """
        Add a single document to the user uploads index.
        
        Args:
            file_path: Path to the text file (should be .txt)
            user_id: User ID who uploaded the file
            subject_code: Subject code (e.g., COMP)
            course_code: Course code (e.g., COMP9444)
            metadata: Additional metadata
        
        Returns:
            doc_id: Unique document ID for this upload
        """
        print(f"[UserIndex] Adding document: {file_path}")
        
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        # Read file content
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()
        
        if not content.strip():
            print(f"[UserIndex] Warning: Empty file {file_path}")
            return None
        
        # Generate unique doc_id
        doc_id = self._generate_doc_id(file_path, user_id)
        
        # Check if already exists
        if doc_id in self.doc_id_mapping:
            print(f"[UserIndex] Document {doc_id} already exists, skipping")
            return doc_id
        
        # Split text into chunks
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
        )
        chunks = text_splitter.split_text(content)
        print(f"[UserIndex] Split into {len(chunks)} chunks")
        
        # Create documents with metadata
        base_metadata = {
            "doc_id": doc_id,
            "user_id": user_id,
            "source": file_path,
            "subject_code": subject_code,
            "course_code": course_code,
            "filename": os.path.basename(file_path)
        }
        
        if metadata:
            base_metadata.update(metadata)
        
        documents = [
            Document(page_content=chunk, metadata={**base_metadata, "chunk_id": i})
            for i, chunk in enumerate(chunks)
        ]
        
        # Add to vectorstore
        with self.lock:
            # Get current index size before adding
            start_idx = self.vectorstore.index.ntotal
            
            # Add documents
            self.vectorstore.add_documents(documents)
            
            # Record the indices for this doc_id
            end_idx = self.vectorstore.index.ntotal
            self.doc_id_mapping[doc_id] = {
                "indices": list(range(start_idx, end_idx)),
                "num_chunks": len(chunks),
                "user_id": user_id,
                "file_path": file_path,
                "subject_code": subject_code,
                "course_code": course_code
            }
            
            # Save index
            self._save_index()
        
        print(f"[UserIndex] Document {doc_id} added successfully with {len(chunks)} chunks")
        return doc_id
    
    def delete_document(self, doc_id: str) -> bool:
        """
        Delete a document from the index by doc_id.
        
        Args:
            doc_id: Unique document ID
        
        Returns:
            bool: True if deleted successfully
        """
        print(f"[UserIndex] Deleting document: {doc_id}")
        
        with self.lock:
            if doc_id not in self.doc_id_mapping:
                print(f"[UserIndex] Document {doc_id} not found in index")
                return False
            
            # Note: FAISS doesn't support direct deletion by indices
            # We need to rebuild the index without the deleted documents
            doc_info = self.doc_id_mapping[doc_id]
            indices_to_remove = set(doc_info["indices"])
            
            print(f"[UserIndex] Removing {len(indices_to_remove)} chunks")
            
            # Get all documents except the ones to delete
            # This is done by filtering the docstore
            docstore = self.vectorstore.docstore
            index_to_id = self.vectorstore.index_to_docstore_id
            
            remaining_docs = []
            for idx, doc_id_key in index_to_id.items():
                if idx not in indices_to_remove:
                    doc = docstore.search(doc_id_key)
                    if doc:
                        remaining_docs.append(doc)
            
            print(f"[UserIndex] Rebuilding index with {len(remaining_docs)} remaining chunks")
            
            # Rebuild the index
            if len(remaining_docs) > 0:
                self.vectorstore = FAISS.from_documents(remaining_docs, self.embeddings)
            else:
                # If no documents left, create empty index
                self._create_empty_index()
                self._save_index()
                return True
            
            # Rebuild doc_id_mapping with new indices
            new_mapping = {}
            current_idx = 0
            
            for doc in remaining_docs:
                doc_id_in_doc = doc.metadata.get("doc_id")
                if doc_id_in_doc and doc_id_in_doc != doc_id:
                    if doc_id_in_doc not in new_mapping:
                        new_mapping[doc_id_in_doc] = {
                            "indices": [],
                            "num_chunks": self.doc_id_mapping.get(doc_id_in_doc, {}).get("num_chunks", 0),
                            "user_id": doc.metadata.get("user_id", ""),
                            "file_path": self.doc_id_mapping.get(doc_id_in_doc, {}).get("file_path", ""),
                            "subject_code": doc.metadata.get("subject_code", ""),
                            "course_code": doc.metadata.get("course_code", "")
                        }
                    new_mapping[doc_id_in_doc]["indices"].append(current_idx)
                    current_idx += 1
            
            self.doc_id_mapping = new_mapping
            
            # Save updated index
            self._save_index()
            
        print(f"[UserIndex] Document {doc_id} deleted successfully")
        return True
    
    def search(self, query: str, k: int = 5, filter_dict: Optional[Dict] = None) -> List[Document]:
        """
        Search the user uploads index.
        
        Args:
            query: Search query
            k: Number of results to return
            filter_dict: Optional filter (e.g., {"user_id": "123"})
        
        Returns:
            List of Documents
        """
        with self.lock:
            if filter_dict:
                # FAISS doesn't support metadata filtering directly
                # We need to search and then filter results
                results = self.vectorstore.similarity_search(query, k=k*2)
                filtered_results = []
                for doc in results:
                    match = all(doc.metadata.get(key) == value for key, value in filter_dict.items())
                    if match:
                        filtered_results.append(doc)
                    if len(filtered_results) >= k:
                        break
                return filtered_results
            else:
                return self.vectorstore.similarity_search(query, k=k)
    
    def get_vectorstore(self):
        """Get the FAISS vectorstore for direct access"""
        return self.vectorstore
    
    def get_stats(self) -> Dict:
        """Get index statistics"""
        with self.lock:
            return {
                "total_documents": len(self.doc_id_mapping),
                "total_chunks": self.vectorstore.index.ntotal,
                "index_path": self.index_path,
                "model_name": self.model_name
            }


# Global instance
_user_index_manager = None

def get_user_index_manager() -> UserUploadsIndexManager:
    """Get or create global UserUploadsIndexManager instance"""
    global _user_index_manager
    if _user_index_manager is None:
        _user_index_manager = UserUploadsIndexManager()
    return _user_index_manager

