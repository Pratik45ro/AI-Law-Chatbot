# main_chatbot.py — USER-FRIENDLY: Tells Section Automatically
import torch
import hashlib
from functools import lru_cache
from transformers import AutoTokenizer, AutoModelForCausalLM, BitsAndBytesConfig

try:
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel
    FASTAPI_AVAILABLE = True
except Exception:
    FASTAPI_AVAILABLE = False
    FastAPI = CORSMiddleware = BaseModel = object

from retrieval_manager import retrieve_context

# --------------------------------------------------------------------------- #
# TinyLlama
# --------------------------------------------------------------------------- #
class TinyLlama:
    _instance = None
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized: return
        self._initialized = True
        model_name = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"

        quantization_config = None
        if torch.cuda.is_available():
            try:
                quantization_config = BitsAndBytesConfig(load_in_8bit=True, llm_int8_threshold=6.0)
            except: pass

        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        if self.tokenizer.pad_token is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

        self.model = AutoModelForCausalLM.from_pretrained(
            model_name,
            quantization_config=quantization_config,
            device_map="auto",
            dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
            trust_remote_code=True,
        )
        self.model.eval()

    def generate(self, prompt: str, max_length: int = 64, temperature: float = 0.1) -> str:
        inputs = self.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=1024)
        inputs = {k: v.to(self.model.device) for k, v in inputs.items()}
        with torch.no_grad():
            output = self.model.generate(
                **inputs,
                max_new_tokens=max_length,
                temperature=temperature,
                do_sample=True,
                top_p=0.9,
                pad_token_id=self.tokenizer.eos_token_id,
            )
        return self.tokenizer.decode(output[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True).strip()

llm = TinyLlama()

# --------------------------------------------------------------------------- #
# Language helpers
# --------------------------------------------------------------------------- #
LANG_CODE_MAP = {
    "en": "en",
    "hi": "hi",
    "mr": "mr",
}

NOT_FOUND_MESSAGES = {
    "en": "I couldn't find relevant information in your legal documents.",
    "hi": "मुझे आपके कानूनी दस्तावेज़ों में प्रासंगिक जानकारी नहीं मिली।",
    "mr": "मला तुमच्या कायदेशीर दस्तऐवजांमध्ये संबंधित माहिती सापडली नाही.",
}

NOT_COVERED_MESSAGES = {
    "en": "I couldn't find a clear answer for this in the available documents.",
    "hi": "उपलब्ध दस्तावेज़ों में इसका स्पष्ट उत्तर नहीं मिला।",
    "mr": "उपलब्ध दस्तऐवजांमध्ये याचे स्पष्ट उत्तर सापडले नाही.",
}

def translate_text(text: str, source_lang: str, target_lang: str) -> str:
    """Translate text between languages using Google Translate via deep-translator."""
    if source_lang == target_lang:
        return text
    try:
        from deep_translator import GoogleTranslator
        translated = GoogleTranslator(source=source_lang, target=target_lang).translate(text)
        return translated if translated else text
    except Exception as e:
        print(f"Translation error: {e}")
        return text

# --------------------------------------------------------------------------- #
# 1. QUERY PREPROCESSING — strip filler phrases for cleaner retrieval
# --------------------------------------------------------------------------- #
# Simple list-based approach — no regex backtracking risk
FILLER_PREFIXES = [
    "what if i ", "what if ", "what happens if i ", "what happens if ",
    "tell me about ", "tell me regarding ", "tell me on ",
    "explain me about ", "explain me ", "explain about ", "explain ",
    "what is the punishment for ", "what is the penalty for ",
    "what is the fine for ", "what is the law for ", "what is the rule for ",
    "what is the punishment ", "what is the penalty ", "what is the fine ",
    "i want to know about ", "i want to know ",
    "can you tell me about ", "can you tell me ",
    "please tell me about ", "please explain about ", "please describe ",
    "how much is the fine for ", "how much is the penalty for ",
    "if i commit ", "if i do ", "if i ",
    "what is ", "what are ",
]

def preprocess_query(query: str) -> str:
    """Strip filler phrases so the retriever gets the core legal topic."""
    lower = query.lower().strip()
    for prefix in FILLER_PREFIXES:
        if lower.startswith(prefix):
            cleaned = query[len(prefix):].strip()
            return cleaned if len(cleaned) > 3 else query
    return query

# --------------------------------------------------------------------------- #
# 2. DOMAIN DETECTION — infer which law applies from source file / context
# --------------------------------------------------------------------------- #
DOMAIN_KEYWORDS = {
    "Traffic Law":        ["traffic", "signal", "vehicle", "driving", "motor", "speed", "helmet",
                           "licence", "license", "road", "mvact", "cmvr", "fine", "challan"],
    "Indian Penal Code":  ["ipc", "penal", "theft", "murder", "assault", "robbery", "fraud",
                           "cheating", "kidnap", "rape", "hurt", "criminal", "offence", "offense"],
    "Constitution":       ["constitution", "fundamental", "article", "rights", "directive",
                           "amendment", "parliament", "judiciary", "preamble"],
    "Contract Act":       ["contract", "agreement", "breach", "consideration", "offer",
                           "acceptance", "void", "voidable", "indemnity"],
    "Citizenship Act":    ["citizen", "citizenship", "naturalisation", "nationality", "passport"],
    "IT Rules":           ["information technology", "it act", "cyber", "digital", "internet",
                           "data", "online", "social media", "intermediary"],
    "Property & Land":    ["land", "property", "acquisition", "rehabilitation", "title",
                           "ownership", "lease", "tenant", "rent", "eviction"],
    "Wealth Tax":         ["wealth", "tax", "asset", "valuation", "net wealth"],
    "Epidemic Act":       ["epidemic", "disease", "quarantine", "infection", "pandemic"],
    "Animal Cruelty":     ["animal", "cruelty", "pet", "livestock", "wildlife"],
    "Bharatiya Nyay":     ["bharatiya", "nyay", "sanhita", "bns"],
}

def detect_domain(context: str, source_file: str, query: str) -> str:
    """Detect the most relevant legal domain from context, source file, and query."""
    combined = f"{context} {source_file} {query}".lower()
    best_domain = None
    best_score = 0
    for domain, keywords in DOMAIN_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw in combined)
        if score > best_score:
            best_score = score
            best_domain = domain
    return best_domain if best_domain and best_score > 0 else "Indian Law"

# --------------------------------------------------------------------------- #
# 3. RESPONSE CACHE — avoid re-running LLM for repeated English queries
# --------------------------------------------------------------------------- #
_response_cache: dict = {}   # { cache_key: (english_answer, domain) }
MAX_CACHE_SIZE = 200

def _cache_key(query: str) -> str:
    return hashlib.md5(query.lower().strip().encode()).hexdigest()

def get_cached(query: str):
    return _response_cache.get(_cache_key(query))

def set_cached(query: str, value: tuple):
    if len(_response_cache) >= MAX_CACHE_SIZE:
        # Evict oldest entry
        oldest = next(iter(_response_cache))
        del _response_cache[oldest]
    _response_cache[_cache_key(query)] = value

# --------------------------------------------------------------------------- #
# 4. CONFIDENCE CHECK — detect malformed / too-short LLM responses
# --------------------------------------------------------------------------- #
def is_confident_answer(answer: str) -> bool:
    """Return False if the answer looks malformed or too short to be useful."""
    if not answer or len(answer.strip()) < 20:
        return False
    # Must contain at least one legal keyword to be considered valid
    legal_signals = ["section", "act", "punish", "fine", "penalty", "imprison",
                     "offence", "offense", "liable", "under", "law"]
    lower = answer.lower()
    if not any(sig in lower for sig in legal_signals):
        return False
    # Reject if it's just repeating the question or is a fragment
    if answer.strip().endswith(("?", ":", "—", "-")):
        return False
    return True

# --------------------------------------------------------------------------- #
# Generate Response
# --------------------------------------------------------------------------- #
def generate_response(user_query: str, language: str = "en"):
    lang = language if language in LANG_CODE_MAP else "en"

    # Step 1: Translate input query to English if needed
    english_query = translate_text(user_query, source_lang=lang, target_lang="en") if lang != "en" else user_query
    print(f"[DEBUG] Original query : {user_query}")
    print(f"[DEBUG] English query  : {english_query}")

    # Step 2: Preprocess — strip filler words for cleaner retrieval
    retrieval_query = preprocess_query(english_query)
    print(f"[DEBUG] Retrieval query: {retrieval_query}")

    # Step 3: Check cache (keyed on cleaned English query)
    cached = get_cached(retrieval_query)
    if cached:
        print(f"[DEBUG] Cache HIT for: {retrieval_query}")
        english_answer, domain = cached
        final_answer = translate_text(english_answer, source_lang="en", target_lang=lang)
        return final_answer, domain

    # Step 4: Retrieve context
    context_data = retrieve_context(retrieval_query)
    if isinstance(context_data, tuple) and len(context_data) >= 2:
        context, source_file = context_data[0], context_data[1]
    else:
        context = context_data
        source_file = ""

    if not context or not context.strip():
        return NOT_FOUND_MESSAGES[lang], None

    # Step 5: Detect domain from context + source
    domain = detect_domain(context, source_file, retrieval_query)
    print(f"[DEBUG] Detected domain: {domain}")

    # Step 6: Generate answer
    prompt = f"""You are an AI Legal Assistant for Indian law.
Extract the offense, punishment, and section number from the context.
Answer in ONE sentence using this format:

If you commit [offense], you will be punished with [punishment] under **Section [X] of [Act]**.

Rules:
- Use only the context.
- If no section found, say: "Not covered in available documents."
- Never ask user for section.

Context:
{context}

Question: {english_query}

Answer (one sentence):"""

    raw_answer = llm.generate(prompt, max_length=96, temperature=0.1)
    print(f"[DEBUG] Raw answer: {raw_answer}")

    # Step 7: Confidence check — catch malformed / too-short answers
    if "not covered" in raw_answer.lower() or not is_confident_answer(raw_answer):
        return NOT_COVERED_MESSAGES[lang], domain

    english_answer = raw_answer.strip()

    # Step 8: Cache the English answer
    set_cached(retrieval_query, (english_answer, domain))

    # Step 9: Translate answer to selected language
    final_answer = translate_text(english_answer, source_lang="en", target_lang=lang)

    return final_answer, domain


# --------------------------------------------------------------------------- #
# FastAPI
# --------------------------------------------------------------------------- #
app = None
if FASTAPI_AVAILABLE:
    app = FastAPI(title="AI Law Assistant")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    class ChatRequest(BaseModel):
        query: str
        language: str = "en"

    @app.get("/")
    def root():
        return {"status": "alive"}

    @app.post("/chat")
    def chat_endpoint(req: ChatRequest):
        query = (req.query or "").strip()
        language = (req.language or "en").strip()
        if not query:
            return {"response": "Please ask a legal question.", "domain": None}
        try:
            answer, domain = generate_response(query, language)
            return {"response": answer, "domain": domain}
        except Exception as e:
            print(f"[ERROR] {e}")
            return {"response": "Error occurred.", "domain": None}

try:
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from pydantic import BaseModel
    FASTAPI_AVAILABLE = True
except Exception:
    FASTAPI_AVAILABLE = False
    FastAPI = CORSMiddleware = BaseModel = object

from retrieval_manager import retrieve_context

# --------------------------------------------------------------------------- #
# TinyLlama
# --------------------------------------------------------------------------- #
class TinyLlama:
    _instance = None
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized: return
        self._initialized = True
        model_name = "TinyLlama/TinyLlama-1.1B-Chat-v1.0"

        quantization_config = None
        if torch.cuda.is_available():
            try:
                quantization_config = BitsAndBytesConfig(load_in_8bit=True, llm_int8_threshold=6.0)
            except: pass

        self.tokenizer = AutoTokenizer.from_pretrained(model_name)
        if self.tokenizer.pad_token is None:
            self.tokenizer.pad_token = self.tokenizer.eos_token

        self.model = AutoModelForCausalLM.from_pretrained(
            model_name,
            quantization_config=quantization_config,
            device_map="auto",
            dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
            trust_remote_code=True,
        )
        self.model.eval()

    def generate(self, prompt: str, max_length: int = 64, temperature: float = 0.1) -> str:
        inputs = self.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=1024)
        inputs = {k: v.to(self.model.device) for k, v in inputs.items()}
        with torch.no_grad():
            output = self.model.generate(
                **inputs,
                max_new_tokens=max_length,
                temperature=temperature,
                do_sample=True,
                top_p=0.9,
                pad_token_id=self.tokenizer.eos_token_id,
            )
        return self.tokenizer.decode(output[0][inputs["input_ids"].shape[1]:], skip_special_tokens=True).strip()

llm = TinyLlama()

# --------------------------------------------------------------------------- #
# Language helpers
# --------------------------------------------------------------------------- #
LANG_CODE_MAP = {
    "en": "en",
    "hi": "hi",
    "mr": "mr",
}

NOT_FOUND_MESSAGES = {
    "en": "I couldn't find relevant information in your legal documents.",
    "hi": "मुझे आपके कानूनी दस्तावेज़ों में प्रासंगिक जानकारी नहीं मिली।",
    "mr": "मला तुमच्या कायदेशीर दस्तऐवजांमध्ये संबंधित माहिती सापडली नाही.",
}

NOT_COVERED_MESSAGES = {
    "en": "Not covered in available documents.",
    "hi": "उपलब्ध दस्तावेज़ों में शामिल नहीं है।",
    "mr": "उपलब्ध दस्तऐवजांमध्ये समाविष्ट नाही.",
}

def translate_text(text: str, source_lang: str, target_lang: str) -> str:
    """Translate text between languages using Google Translate via deep-translator."""
    if source_lang == target_lang:
        return text
    try:
        from deep_translator import GoogleTranslator
        translated = GoogleTranslator(source=source_lang, target=target_lang).translate(text)
        return translated if translated else text
    except Exception as e:
        print(f"Translation error: {e}")
        return text  # fallback to original if translation fails

# --------------------------------------------------------------------------- #
# Generate Response — TELLS SECTION AUTOMATICALLY
# --------------------------------------------------------------------------- #
def generate_response(user_query: str, language: str = "en"):
    lang = language if language in LANG_CODE_MAP else "en"

    # Step 1: Translate input query to English if needed
    english_query = translate_text(user_query, source_lang=lang, target_lang="en") if lang != "en" else user_query
    print(f"[DEBUG] Original query: {user_query}")
    print(f"[DEBUG] English query: {english_query}")

    # Retrieve context + source using the English query
    context_data = retrieve_context(english_query)
    if isinstance(context_data, tuple) and len(context_data) >= 2:
        context, source_file = context_data[0], context_data[1]
    else:
        context = context_data
        source_file = "your legal document"

    if not context or not context.strip():
        return NOT_FOUND_MESSAGES[lang], None

    prompt = f"""You are an AI Legal Assistant for Indian law.
Extract the offense, punishment, and section number from the context.
Answer in ONE sentence using this format:

If you commit [offense], you will be punished with [punishment] under **Section [X] of [Act]**.

Rules:
- Use only the context.
- If no section found, say: "Not covered in available documents."
- Never ask user for section.

Context:
{context}

Question: {english_query}

Answer (one sentence):"""

    raw_answer = llm.generate(prompt, max_length=96, temperature=0.1)

    # Clean up
    if "not covered" in raw_answer.lower():
        return NOT_COVERED_MESSAGES[lang], None

    english_answer = raw_answer.strip()

    # Step 2: Translate English answer to selected language
    final_answer = translate_text(english_answer, source_lang="en", target_lang=lang)

    return final_answer, "IPC"


# --------------------------------------------------------------------------- #
# FastAPI
# --------------------------------------------------------------------------- #
app = None
if FASTAPI_AVAILABLE:
    app = FastAPI(title="AI Law Assistant")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    class ChatRequest(BaseModel):
        query: str
        language: str = "en"

    @app.get("/")
    def root():
        return {"status": "alive"}

    @app.post("/chat")
    def chat_endpoint(req: ChatRequest):
        query = (req.query or "").strip()
        language = (req.language or "en").strip()
        if not query:
            return {"response": "Please ask a legal question.", "domain": None}
        try:
            answer, domain = generate_response(query, language)
            return {"response": answer, "domain": domain}
        except Exception as e:
            return {"response": "Error occurred.", "domain": None}