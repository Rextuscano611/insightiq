import chromadb
import os
from chromadb.utils import embedding_functions

DOCUMENTS_PATH = os.path.join(os.path.dirname(__file__), "documents")
CHROMA_PATH = os.path.join(os.path.dirname(__file__), "chroma_db")

# Use sentence-transformers for embeddings
embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name="all-MiniLM-L6-v2"
)

# Initialize ChromaDB client
chroma_client = chromadb.PersistentClient(path=CHROMA_PATH)


def get_collection():
    return chroma_client.get_or_create_collection(
        name="policy_documents",
        embedding_function=embedding_fn
    )


def chunk_text(text, chunk_size=300, overlap=50):
    """Split text into overlapping chunks for better retrieval"""
    words = text.split()
    chunks = []
    start = 0
    while start < len(words):
        end = start + chunk_size
        chunk = " ".join(words[start:end])
        chunks.append(chunk)
        start += chunk_size - overlap
    return chunks


def load_documents():
    """Load all policy documents into ChromaDB"""
    collection = get_collection()

    # Check if documents already loaded
    existing = collection.count()
    if existing > 0:
        print(f"ChromaDB already has {existing} chunks loaded")
        return

    print("Loading policy documents into ChromaDB...")

    all_chunks = []
    all_ids = []
    all_metadata = []

    for filename in os.listdir(DOCUMENTS_PATH):
        if filename.endswith(".txt"):
            filepath = os.path.join(DOCUMENTS_PATH, filename)
            with open(filepath, "r", encoding="utf-8") as f:
                text = f.read()

            policy_name = filename.replace(".txt", "").replace("_", " ").title()
            chunks = chunk_text(text)

            for i, chunk in enumerate(chunks):
                chunk_id = f"{filename}_{i}"
                all_chunks.append(chunk)
                all_ids.append(chunk_id)
                all_metadata.append({
                    "source": filename,
                    "policy_name": policy_name,
                    "chunk_index": i
                })

    # Add all chunks to ChromaDB
    collection.add(
        documents=all_chunks,
        ids=all_ids,
        metadatas=all_metadata
    )

    print(f"Loaded {len(all_chunks)} chunks from {len(os.listdir(DOCUMENTS_PATH))} documents")


def search_documents(query, n_results=3):
    """Search ChromaDB for relevant policy document chunks"""
    collection = get_collection()

    results = collection.query(
        query_texts=[query],
        n_results=n_results
    )

    if not results or not results["documents"][0]:
        return ""

    # Combine retrieved chunks into context
    retrieved_chunks = results["documents"][0]
    sources = [m["policy_name"] for m in results["metadatas"][0]]

    context = ""
    for i, (chunk, source) in enumerate(zip(retrieved_chunks, sources)):
        context += f"\n[From {source}]:\n{chunk}\n"

    return context


def is_document_question(question):
    """Detect if question needs document search or just DB lookup"""
    document_keywords = [
        "cover", "coverage", "covered", "covers",
        "exclusion", "exclude", "not covered",
        "claim process", "how to claim", "claim procedure",
        "terms", "conditions", "terms and conditions",
        "waiting period", "grace period", "free look",
        "rider", "benefit", "benefits",
        "what is", "explain", "how does",
        "charges", "fees", "fund",
        "surrender", "lapse", "revival",
        "tax", "section 80", "deduction",
        "annuity", "pension", "vesting",
        "withdraw", "withdrawal", "lock in",
        "nominee", "death benefit", "maturity"
    ]

    question_lower = question.lower()
    return any(keyword in question_lower for keyword in document_keywords)