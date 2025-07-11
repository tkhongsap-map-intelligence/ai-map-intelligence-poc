#!/usr/bin/env python3
"""
Azure OpenAI Responses API implementation for proper conversation chaining
"""

import os
import json
import asyncio
from typing import List, Dict, Optional, Any
from datetime import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uvicorn
from openai import AsyncAzureOpenAI
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global client instance
azure_client: Optional[AsyncAzureOpenAI] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifecycle manager"""
    # Startup
    global azure_client
    
    api_key = os.getenv("AZURE_OPENAI_API_KEY")
    endpoint = os.getenv("AZURE_OPENAI_ENDPOINT") 
    
    if api_key and endpoint:
        azure_client = AsyncAzureOpenAI(
            api_key=api_key,
            azure_endpoint=endpoint,
            api_version="preview"  # Use preview API for Responses API
        )
        logger.info("Azure OpenAI client initialized successfully with Responses API")
    else:
        logger.warning("Azure OpenAI credentials not found. AI features will be limited.")
    
    yield
    
    # Shutdown
    if azure_client:
        await azure_client.close()


# Initialize FastAPI app
app = FastAPI(
    title="AI Map Intelligent Chat Backend",
    description="Python backend with Azure OpenAI Responses API for conversation chaining",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Pydantic models
class ChatMessage(BaseModel):
    message: str = Field(..., description="The chat message")
    conversation_id: Optional[str] = None
    previous_response_id: Optional[str] = None


# In-memory storage for responses and conversations
class ResponseStorage:
    def __init__(self):
        self.responses: Dict[str, Any] = {}  # Store Azure OpenAI response objects
        self.conversations: Dict[str, Dict] = {}  # Store conversation history
    
    def store_response(self, response_id: str, response: Any):
        """Store Azure OpenAI response for chaining"""
        self.responses[response_id] = response
    
    def get_response(self, response_id: str) -> Any:
        """Get stored response by ID"""
        return self.responses.get(response_id)
    
    def create_conversation(self, conversation_id: str) -> Dict:
        """Create new conversation"""
        self.conversations[conversation_id] = {
            "id": conversation_id,
            "messages": [],
            "response_ids": [],
            "created_at": datetime.now().isoformat()
        }
        return self.conversations[conversation_id]
    
    def get_conversation(self, conversation_id: str) -> Optional[Dict]:
        """Get conversation by ID"""
        return self.conversations.get(conversation_id)


# Global storage instance
storage = ResponseStorage()


@app.get("/")
async def root():
    return {"message": "AI Map Intelligent Chat Backend with Azure OpenAI Responses API", "status": "online"}


@app.post("/api/chat")
async def chat_endpoint(request: ChatMessage):
    """Chat with AI assistant using Azure OpenAI Responses API with proper chaining"""
    global azure_client
    
    if not azure_client:
        raise HTTPException(
            status_code=503,
            detail="AI service not available. Please configure Azure OpenAI credentials."
        )
    
    try:
        # Generate conversation ID if not provided
        conversation_id = request.conversation_id or f"conv_{int(datetime.now().timestamp())}"
        
        # Prepare input for Responses API
        input_data = []
        
        # Check if we have a previous response to chain from
        if request.previous_response_id and storage.get_response(request.previous_response_id):
            # Use chaining - get the previous response output
            previous_response = storage.get_response(request.previous_response_id)
            input_data = previous_response.output
            logger.info(f"✅ Chaining from previous response: {request.previous_response_id}")
        else:
            # Start new conversation with system message
            input_data = [{
                "type": "message",
                "role": "system", 
                "content": """คุณเป็นผู้ช่วย AI สำหรับแผนที่อัจฉริยะที่เน้นข้อมูลอสังหาริมทรัพย์ในย่านสาทร กรุงเทพฯ

ความสามารถหลัก:
1. ค้นหาและวิเคราะห์อสังหาริมทรัพย์
2. ให้ข้อมูลตำแหน่งและการเดินทาง
3. เปรียบเทียบราคาและคุณสมบัติ
4. แนะนำตามความต้องการ
5. จำบริบทการสนทนาก่อนหน้า

หลักการตอบคำถาม:
- ตอบตรงประเด็นและเป็นประโยชน์
- ใช้ข้อมูลจากฐานข้อมูลที่มีอยู่
- ให้คำแนะนำที่เหมาะสม
- ตอบเป็นภาษาไทยเมื่อถูกถามเป็นภาษาไทย
- จำและอ้างอิงข้อมูลจากการสนทนาก่อนหน้า"""
            }]
            logger.info(f"🆕 Starting new conversation chain: {conversation_id}")
        
        # Add the new user message
        input_data.append({
            "type": "message",
            "role": "user",
            "content": request.message
        })
        
        # Create response using Azure OpenAI Responses API
        response = await azure_client.responses.create(
            model="gpt-4.1-mini",
            input=input_data,
            temperature=0.7,
            max_output_tokens=1000
        )
        
        # Store the response for future chaining
        storage.store_response(response.id, response)
        
        # Get or create conversation for history tracking
        conversation = storage.get_conversation(conversation_id)
        if not conversation:
            conversation = storage.create_conversation(conversation_id)
        
        # Add to conversation history
        conversation["messages"].append({
            "role": "user",
            "content": request.message,
            "timestamp": datetime.now().isoformat()
        })
        
        ai_response = response.output_text or "ขออภัยครับ ไม่สามารถสร้างคำตอบได้ในขณะนี้"
        
        conversation["messages"].append({
            "role": "assistant",
            "content": ai_response,
            "timestamp": datetime.now().isoformat()
        })
        
        conversation["response_ids"].append(response.id)
        conversation["last_updated"] = datetime.now().isoformat()
        
        logger.info(f"💬 Chat response created: {response.id} for conversation: {conversation_id}")
        
        return {
            "response": ai_response,
            "conversationId": conversation_id,
            "responseId": response.id,  # Include for chaining
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat processing failed: {str(e)}")


@app.get("/api/chat/history/{conversation_id}")
async def get_conversation_history(conversation_id: str):
    """Get conversation history"""
    conversation = storage.get_conversation(conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    return conversation


@app.get("/api/chat/responses/{response_id}")
async def get_response_details(response_id: str):
    """Get Azure OpenAI response details"""
    response = storage.get_response(response_id)
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")
    
    return {
        "id": response.id,
        "status": response.status,
        "created_at": response.created_at,
        "output_text": response.output_text,
        "usage": response.usage
    }


@app.delete("/api/chat/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete conversation and related responses"""
    conversation = storage.get_conversation(conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    
    # Delete related responses
    for response_id in conversation.get("response_ids", []):
        if response_id in storage.responses:
            del storage.responses[response_id]
    
    # Delete conversation
    del storage.conversations[conversation_id]
    
    return {"message": "Conversation and related responses deleted successfully"}


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)