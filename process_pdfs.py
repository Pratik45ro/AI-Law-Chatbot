# process_datasets.py — YOUR ORIGINAL
import os
import glob
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from langchain_community.embeddings import HuggingFaceEmbeddings

DATASET_DIR = "datasets"
VECTORSTORE_DIR = "vectorstores"

os.makedirs(VECTORSTORE_DIR, exist_ok=True)

embedding_model = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)

def process_domain(domain_path, domain_name):
    print(f"\nProcessing domain: {domain_name}")
    pdf_files = glob.glob(os.path.join(domain_path, "*.pdf"))
    
    if not pdf_files:
        print(f"  No PDFs in {domain_name}")
        return

    vectorstore = None
    total_chunks = 0

    for i, pdf_file in enumerate(pdf_files, 1):
        filename = os.path.basename(pdf_file)
        print(f"  [{i}/{len(pdf_files)}] Loading: {filename}...", end=" ")

        try:
            loader = PyPDFLoader(pdf_file)
            docs = loader.load()
            chunks = text_splitter.split_documents(docs)
            print(f"{len(docs)} pages → {len(chunks)} chunks")

            if vectorstore is None:
                vectorstore = FAISS.from_documents(chunks, embedding_model)
            else:
                vectorstore.add_documents(chunks)

            total_chunks += len(chunks)

        except Exception as e:
            print(f"Failed: {e}")

    if vectorstore:
        save_path = os.path.join(VECTORSTORE_DIR, f"{domain_name}_faiss")
        vectorstore.save_local(save_path)
        print(f"  Saved {total_chunks} chunks → {save_path}")

def main():
    print("Starting dataset processing...")
    for d in os.listdir(DATASET_DIR):
        domain_path = os.path.join(DATASET_DIR, d)
        if os.path.isdir(domain_path):
            process_domain(domain_path, d)
    print("\nAll domains processed!")

if __name__ == "__main__":
    main()