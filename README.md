# AI Law Chatbot ⚖️

## Overview

AI Law Chatbot is an intelligent legal assistant designed to provide users with quick, accurate, and easy-to-understand legal information through a conversational interface. The system uses Artificial Intelligence (AI), Natural Language Processing (NLP), Retrieval-Augmented Generation (RAG), and Large Language Models (LLMs) to answer legal queries based on Indian legal documents.

The chatbot helps users understand legal concepts, rights, and procedures without manually searching through lengthy legal texts.

---

## Features

* Legal Question Answering
* Retrieval-Augmented Generation (RAG)
* Citation-Based Responses
* Semantic Search using FAISS
* User-Friendly Chat Interface
* Fast and Accurate Information Retrieval
* Support for Multiple Legal Domains
* Real-Time Query Processing

---

## Technology Stack

### Frontend

* React.js
* Vite
* HTML
* CSS
* JavaScript

### Backend

* FastAPI
* Python

### AI & NLP

* TinyLlama
* Sentence Transformers
* all-MiniLM-L6-v2 Embedding Model

### Database & Retrieval

* FAISS Vector Database

### Document Processing

* PyMuPDF
* LangChain

---

## Project Architecture

User Query
↓
React Frontend
↓
FastAPI Backend
↓
Embedding Generation
↓
FAISS Similarity Search
↓
Relevant Legal Chunks Retrieved
↓
TinyLlama Response Generation
↓
Answer with Legal References

---

## How It Works

1. Legal documents are uploaded and processed.
2. Documents are divided into smaller text chunks.
3. Embeddings are generated using Sentence Transformers.
4. Embeddings are stored in the FAISS vector database.
5. User submits a legal query through the chat interface.
6. The system retrieves the most relevant legal sections.
7. TinyLlama generates a response using the retrieved context.
8. The chatbot returns the answer along with legal references.

---

## Installation

### Clone Repository

```bash
git clone <repository-url>
cd AI_law_Consultant_important
```

### Create Virtual Environment

```bash
python -m venv venv
```

### Activate Environment

Windows:

```bash
venv\Scripts\activate
```

Linux/Mac:

```bash
source venv/bin/activate
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

### Run Backend

```bash
uvicorn main:app --reload
```

### Run Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Project Structure

```text
AI_Law_Chatbot/
│
├── backend/
│   ├── main.py
│   ├── rag.py
│   ├── embeddings.py
│   ├── vectorstore/
│   └── data/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
├── legal_documents/
├── requirements.txt
├── README.md
└── .gitignore
```

---

## Applications

* Legal Education
* Legal Research Assistance
* Citizen Legal Awareness
* Academic Learning
* Preliminary Legal Guidance

---

## Limitations

* Does not replace professional legal advice.
* Response quality depends on available legal documents.
* May not cover newly enacted laws unless updated.

---

## Future Enhancements

* Multilingual Support
* Voice-Based Interaction
* Expanded Legal Knowledge Base
* Integration with Additional Legal Sources
* Mobile Application Support

---

## Disclaimer

This project is developed for educational and research purposes only. The chatbot provides informational assistance and should not be considered a substitute for professional legal consultation.

---

## Authors

Developed as a Final Year Engineering Project.

AI Law Chatbot – Intelligent Legal Assistance using RAG, FAISS, NLP, and Large Language Models.
