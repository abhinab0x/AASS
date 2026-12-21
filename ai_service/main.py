from fastapi import FastAPI
from schemas import ChatRequest, ChatResponse


app = FastAPI(
    title="AgroSense AI Service",
    version="0.1.0"
)


@app.get("/health")
def health_check():

    return {
        "status": "ok",
        "service": "AgroSense AI",
        "models_loaded": False
    }


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    answer = (
        "नमस्ते! म एग्रोसेन्स कृषि सहायक हुँ। "
        f"तपाईंको प्रश्न प्राप्त भयो: {request.question}"
    )

    return ChatResponse(
        answer=answer,
        mode="mock"
    )