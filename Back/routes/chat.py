from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import httpx
from typing import List
from config import LM_STUDIO_API_URL, LM_STUDIO_API_KEY, MAX_TOKENS, TEMPERATURE, MODEL_NAME

router = APIRouter()

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]
    model: str = MODEL_NAME
    max_tokens: int = MAX_TOKENS
    temperature: float = TEMPERATURE

class ChatResponse(BaseModel):
    response: str
    model: str

@router.post("/message", response_model=ChatResponse)
async def send_message(request: ChatRequest):
    """
    Envoie un message à LM Studio et récupère une réponse
    """
    try:
        # Préparer le payload pour LM Studio
        messages = [
            {"role": msg.role, "content": msg.content}
            for msg in request.messages
        ]
        
        payload = {
            "model": request.model,
            "messages": messages,
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
            "stream": False
        }
        
        headers = {
            "Authorization": f"Bearer {LM_STUDIO_API_KEY}",
            "Content-Type": "application/json"
        }
        
        # Appel à LM Studio
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{LM_STUDIO_API_URL}/chat/completions",
                json=payload,
                headers=headers
            )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=response.status_code,
                detail=f"Erreur LM Studio: {response.text}"
            )
        
        data = response.json()
        ai_response = data["choices"][0]["message"]["content"]
        
        return ChatResponse(
            response=ai_response,
            model=request.model
        )
        
    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="LM Studio n'est pas accessible. Vérifiez que le serveur est démarré sur http://localhost:1234"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Erreur serveur: {str(e)}"
        )

@router.post("/stream")
async def stream_message(request: ChatRequest):
    """
    Envoie un message à LM Studio avec streaming de la réponse
    """
    try:
        messages = [
            {"role": msg.role, "content": msg.content}
            for msg in request.messages
        ]
        
        payload = {
            "model": request.model,
            "messages": messages,
            "temperature": request.temperature,
            "max_tokens": request.max_tokens,
            "stream": True
        }
        
        headers = {
            "Authorization": f"Bearer {LM_STUDIO_API_KEY}",
            "Content-Type": "application/json"
        }
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                f"{LM_STUDIO_API_URL}/chat/completions",
                json=payload,
                headers=headers
            )
        
        if response.status_code != 200:
            raise HTTPException(
                status_code=response.status_code,
                detail=f"Erreur LM Studio: {response.text}"
            )
        
        return response.json()
        
    except httpx.ConnectError:
        raise HTTPException(
            status_code=503,
            detail="LM Studio n'est pas accessible"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Erreur serveur: {str(e)}"
        )
