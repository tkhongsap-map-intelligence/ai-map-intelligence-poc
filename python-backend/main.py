#!/usr/bin/env python3
"""
FastAPI backend for AI Map Intelligent
Replacement for the Node.js backend with enhanced Azure OpenAI integration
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
    title="AI Map Intelligent Backend",
    description="Python backend for Bangkok real estate intelligent map",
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
class PropertyFilter(BaseModel):
    types: Optional[List[str]] = None
    price_min: Optional[float] = None
    price_max: Optional[float] = None
    area_min: Optional[float] = None
    area_max: Optional[float] = None
    near_bts: Optional[List[str]] = None
    provinces: Optional[List[str]] = None
    areas: Optional[List[str]] = None
    sub_districts: Optional[List[str]] = None


class AISearchRequest(BaseModel):
    query: str = Field(..., description="The search query")


class ChatMessage(BaseModel):
    message: str = Field(..., description="The chat message")
    conversation_id: Optional[str] = None
    previous_response_id: Optional[str] = None


class Property(BaseModel):
    id: int
    name: str
    type: str
    lat: str
    lng: str
    address: str
    area: float
    price_per_sqm: float
    nearest_bts: str
    bts_distance: float
    description: Optional[str] = None
    amenities: Optional[List[str]] = None
    images: Optional[List[str]] = None


# In-memory storage (replace with database in production)
class MemoryStorage:
    def __init__(self):
        self.properties: List[Property] = []
        self.conversations: Dict[str, Dict] = {}
        self.responses: Dict[str, Any] = {}  # Store Azure OpenAI response objects
        self.ai_queries: List[Dict] = []
        self.load_demo_data()
    
    def load_demo_data(self):
        """Load demo property data"""
        demo_properties = [
            {
                "id": 1,
                "name": "Empire Tower",
                "type": "office",
                "lat": "13.7272",
                "lng": "100.5473",
                "address": "195 South Sathorn Road, Yannawa, Sathorn, Bangkok 10120",
                "area": 4200.0,
                "price_per_sqm": 450000.0,
                "nearest_bts": "Chong Nonsi",
                "bts_distance": 0.3,
                "description": "Premium office building in Sathorn business district",
                "amenities": ["BTS Access", "Parking", "24/7 Security", "Restaurant"],
                "images": []
            },
            {
                "id": 2,
                "name": "Sathorn Gardens",
                "type": "residential",
                "lat": "13.7245",
                "lng": "100.5441",
                "address": "88 North Sathorn Road, Silom, Bang Rak, Bangkok 10500",
                "area": 1850.0,
                "price_per_sqm": 380000.0,
                "nearest_bts": "Sala Daeng",
                "bts_distance": 0.2,
                "description": "Luxury residential complex with garden views",
                "amenities": ["Swimming Pool", "Fitness Center", "Garden", "Concierge"],
                "images": []
            },
            {
                "id": 3,
                "name": "Silom Food Court",
                "type": "restaurant",
                "lat": "13.7241",
                "lng": "100.5336",
                "address": "77 Silom Road, Suriyawong, Bang Rak, Bangkok 10500",
                "area": 850.0,
                "price_per_sqm": 320000.0,
                "nearest_bts": "Sala Daeng",
                "bts_distance": 0.1,
                "description": "Popular food court in the heart of Silom",
                "amenities": ["Food Court", "Air Conditioning", "Parking"],
                "images": []
            },
            {
                "id": 4,
                "name": "Sathorn Square",
                "type": "office",
                "lat": "13.7289",
                "lng": "100.5456",
                "address": "98 North Sathorn Road, Silom, Bang Rak, Bangkok 10500",
                "area": 3200.0,
                "price_per_sqm": 420000.0,
                "nearest_bts": "Chong Nonsi",
                "bts_distance": 0.4,
                "description": "Modern office complex with premium facilities",
                "amenities": ["Conference Rooms", "Parking", "Restaurant", "Pharmacy"],
                "images": []
            }
        ]
        
        self.properties = [Property(**prop) for prop in demo_properties]
        logger.info(f"Loaded {len(self.properties)} demo properties")


# Initialize storage
storage = MemoryStorage()


# API Routes
@app.get("/")
async def root():
    return {"message": "AI Map Intelligent Python Backend", "status": "online"}


@app.get("/api/properties", response_model=List[Property])
async def get_properties():
    """Get all properties"""
    return storage.properties


@app.get("/api/properties/{property_id}", response_model=Property)
async def get_property(property_id: int):
    """Get property by ID"""
    for prop in storage.properties:
        if prop.id == property_id:
            return prop
    raise HTTPException(status_code=404, detail="Property not found")


@app.post("/api/properties/filter", response_model=List[Property])
async def filter_properties(filter_params: PropertyFilter):
    """Filter properties based on criteria"""
    filtered = storage.properties
    
    if filter_params.types:
        filtered = [p for p in filtered if p.type in filter_params.types]
    
    if filter_params.price_min is not None:
        filtered = [p for p in filtered if p.price_per_sqm >= filter_params.price_min]
    
    if filter_params.price_max is not None:
        filtered = [p for p in filtered if p.price_per_sqm <= filter_params.price_max]
    
    if filter_params.area_min is not None:
        filtered = [p for p in filtered if p.area >= filter_params.area_min]
    
    if filter_params.area_max is not None:
        filtered = [p for p in filtered if p.area <= filter_params.area_max]
    
    return filtered


@app.post("/api/search")
async def ai_search(request: AISearchRequest):
    """AI-powered property search"""
    global azure_client
    
    if not azure_client:
        raise HTTPException(
            status_code=503, 
            detail="AI service not available. Please configure Azure OpenAI credentials."
        )
    
    try:
        # Prepare property context
        property_context = [
            {
                "id": p.id,
                "name": p.name,
                "type": p.type,
                "lat": float(p.lat),
                "lng": float(p.lng),
                "area": p.area,
                "price_per_sqm": p.price_per_sqm,
                "nearest_bts": p.nearest_bts,
                "bts_distance": p.bts_distance,
                "address": p.address
            }
            for p in storage.properties
        ]
        
        # System prompt for AI
        system_prompt = f"""You are an intelligent map AI assistant for Bangkok's real estate properties. 
        Provide precise, factual information based on the database.

        Available Properties:
        {json.dumps(property_context, ensure_ascii=False)}

        Guidelines:
        1. Answer directly and provide useful information
        2. Use only data from the available database
        3. Specify coordinates and distances when relevant
        4. Focus on spatial analysis and relationships
        5. Respond in Thai if the query is in Thai

        Response format (JSON):
        {{
            "response": "Direct and helpful answer",
            "relevantPropertyIds": [list of relevant property IDs],
            "summary": {{
                "count": number,
                "averagePrice": average price,
                "priceRange": {{"min": min price, "max": max price}}
            }}
        }}
        """
        
        # Create chat completion
        response = await azure_client.chat.completions.create(
            model="gpt-4.1-mini",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": request.query}
            ],
            response_format={"type": "json_object"},
            temperature=0.7,
            max_tokens=1000
        )
        
        # Parse response
        ai_response = json.loads(response.choices[0].message.content or "{}")
        
        # Store query for analytics
        storage.ai_queries.append({
            "query": request.query,
            "response": ai_response.get("response", ""),
            "timestamp": datetime.now().isoformat(),
            "property_ids": ai_response.get("relevantPropertyIds", [])
        })
        
        return ai_response
        
    except Exception as e:
        logger.error(f"AI search error: {e}")
        raise HTTPException(status_code=500, detail=f"AI search failed: {str(e)}")


@app.post("/api/chat")
async def chat_endpoint(request: ChatMessage):
    """Chat with AI assistant"""
    global azure_client
    
    if not azure_client:
        raise HTTPException(
            status_code=503,
            detail="AI service not available. Please configure Azure OpenAI credentials."
        )
    
    try:
        # Generate conversation ID if not provided
        conversation_id = request.conversation_id or f"conv_{datetime.now().timestamp()}"
        
        # Get or create conversation
        if conversation_id not in storage.conversations:
            storage.conversations[conversation_id] = {
                "id": conversation_id,
                "messages": [],
                "created_at": datetime.now().isoformat()
            }
        
        conversation = storage.conversations[conversation_id]
        
        # Add user message
        conversation["messages"].append({
            "role": "user",
            "content": request.message,
            "timestamp": datetime.now().isoformat()
        })
        
        # System prompt for chat
        system_prompt = """คุณเป็นผู้ช่วย AI สำหรับแผนที่อัจฉริยะที่เน้นข้อมูลอสังหาริมทรัพย์ในย่านสาทร กรุงเทพฯ

        ความสามารถหลัก:
        1. ค้นหาและแนะนำอสังหาริมทรัพย์ (สำนักงาน, ที่อยู่อาศัย, ร้านอาหาร, ที่ดิน)
        2. วิเคราะห์ตำแหน่งและข้อมูลเชิงพื้นที่
        3. ให้ข้อมูลการเข้าถึงและการคมนาคม
        4. ตอบคำถามเกี่ยวกับพื้นที่และข้อมูลตลาด

        หลักการตอบคำถาม:
        - ตอบตรงประเด็นและเป็นประโยชน์
        - ใช้ข้อมูลจากฐานข้อมูลที่มีอยู่
        - เน้นความถูกต้องและความชัดเจน
        - ตอบเป็นภาษาไทยหรือภาษาอังกฤษตามภาษาของคำถาม
        - เตรียมพร้อมสำหรับการรองรับ RAG ในอนาคต

        นี่คือการสนทนาแบบทั่วไป ส่วนการค้นหาข้อมูลเฉพาะจะใช้ฟังก์ชันค้นหาแยกต่างหาก"""
        
        # Prepare messages for API
        messages = [{"role": "system", "content": system_prompt}]
        messages.extend([
            {"role": msg["role"], "content": msg["content"]}
            for msg in conversation["messages"]
        ])
        
        # Create chat completion
        response = await azure_client.chat.completions.create(
            model="gpt-4.1-mini",
            messages=messages,
            temperature=0.7,
            max_tokens=1000
        )
        
        assistant_response = response.choices[0].message.content or "ขออภัยครับ ไม่สามารถสร้างคำตอบได้"
        
        # Add assistant response
        conversation["messages"].append({
            "role": "assistant",
            "content": assistant_response,
            "timestamp": datetime.now().isoformat()
        })
        
        conversation["last_updated"] = datetime.now().isoformat()
        
        return {
            "response": assistant_response,
            "conversation_id": conversation_id,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


@app.get("/api/analytics")
async def get_analytics():
    """Get analytics data"""
    properties = storage.properties
    
    # Calculate type distribution
    type_stats = {}
    for prop in properties:
        type_stats[prop.type] = type_stats.get(prop.type, 0) + 1
    
    # Calculate price ranges
    price_ranges = {"200-300K": 0, "300-400K": 0, "400-500K": 0, "500K+": 0}
    for prop in properties:
        price = prop.price_per_sqm
        if price < 300000:
            price_ranges["200-300K"] += 1
        elif price < 400000:
            price_ranges["300-400K"] += 1
        elif price < 500000:
            price_ranges["400-500K"] += 1
        else:
            price_ranges["500K+"] += 1
    
    # Calculate average prices by type
    type_properties = {
        "office": [p for p in properties if p.type == "office"],
        "residential": [p for p in properties if p.type == "residential"],
        "restaurant": [p for p in properties if p.type == "restaurant"]
    }
    
    avg_prices = {}
    for prop_type, props in type_properties.items():
        if props:
            avg_prices[prop_type] = sum(p.price_per_sqm for p in props) / len(props)
        else:
            avg_prices[prop_type] = 0
    
    return {
        "total_properties": len(properties),
        "type_distribution": type_stats,
        "price_distribution": price_ranges,
        "average_prices": avg_prices,
        "market_trends": {
            "office": {"growth": 5.2},
            "residential": {"growth": 3.8},
            "restaurant": {"growth": 12.1}
        }
    }


if __name__ == "__main__":
    # Run the server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )