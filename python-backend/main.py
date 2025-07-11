#!/usr/bin/env python3
"""
FastAPI backend for AI Map Intelligent
Replacement for the Node.js backend with enhanced Azure OpenAI integration
"""

import os
import json
import asyncio
import uuid
from typing import List, Dict, Optional, Any
from datetime import datetime
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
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
            api_version="2024-02-01"
        )
        logger.info("Azure OpenAI client initialized successfully")
    else:
        logger.warning("Azure OpenAI credentials not found. AI features will be limited.")
    
    yield
    
    # Shutdown
    if azure_client:
        await azure_client.close()


# Initialize FastAPI app
app = FastAPI(
    title="AI Map Intelligent Backend",
    description="Python backend for Bangkok real estate exploration with Azure OpenAI",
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

# Serve static files
assets_dir = Path("../attached_assets")
if assets_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")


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


# In-memory storage for demo purposes
class MemoryStorage:
    def __init__(self):
        self.properties: Dict[int, Property] = {}
        self.conversations: Dict[str, Dict] = {}
        self.responses: Dict[str, Any] = {}
        self.current_id = 1
        self.load_demo_data()

    def load_demo_data(self):
        """Load demo property data"""
        demo_properties = [
            {
                "id": 1,
                "name": "Empire Tower",
                "type": "office",
                "lat": "13.7246",
                "lng": "100.5343",
                "address": "195 South Sathorn Road, Silom, Bang Rak, Bangkok 10500",
                "area": 1200.0,
                "price_per_sqm": 85000.0,
                "nearest_bts": "Chong Nonsi",
                "bts_distance": 0.3,
                "description": "Premium office space in the heart of Sathorn business district",
                "amenities": ["Air Conditioning", "Parking", "Security", "Elevator"],
                "images": []
            },
            {
                "id": 2,
                "name": "Sathorn Square",
                "type": "office",
                "lat": "13.7198",
                "lng": "100.5267",
                "address": "98 North Sathorn Road, Silom, Bang Rak, Bangkok 10500",
                "area": 800.0,
                "price_per_sqm": 72000.0,
                "nearest_bts": "Sala Daeng",
                "bts_distance": 0.2,
                "description": "Modern office building with excellent connectivity",
                "amenities": ["Air Conditioning", "Parking", "Security", "Conference Room"],
                "images": []
            },
            {
                "id": 3,
                "name": "Silom Complex",
                "type": "residential",
                "lat": "13.7267",
                "lng": "100.5316",
                "address": "191 Silom Road, Silom, Bang Rak, Bangkok 10500",
                "area": 45.0,
                "price_per_sqm": 120000.0,
                "nearest_bts": "Sala Daeng",
                "bts_distance": 0.1,
                "description": "Luxury condominium in prime location",
                "amenities": ["Pool", "Gym", "Security", "Parking"],
                "images": []
            },
            {
                "id": 4,
                "name": "Sathorn Garden",
                "type": "restaurant",
                "lat": "13.7234",
                "lng": "100.5298",
                "address": "87 South Sathorn Road, Silom, Bang Rak, Bangkok 10500",
                "area": 200.0,
                "price_per_sqm": 95000.0,
                "nearest_bts": "Chong Nonsi",
                "bts_distance": 0.4,
                "description": "Restaurant space with garden view",
                "amenities": ["Kitchen", "Parking", "Outdoor Seating"],
                "images": []
            }
        ]
        
        for prop_data in demo_properties:
            prop = Property(**prop_data)
            self.properties[prop.id] = prop
            
        # Load land deed data if available
        self.load_land_deed_data()
        
        logger.info(f"Loaded {len(self.properties)} demo properties")

    def load_land_deed_data(self):
        """Load land deed data from JSON files"""
        try:
            # Try to load from database/lands.json
            lands_file = Path("../database/lands.json")
            if lands_file.exists():
                with open(lands_file, 'r', encoding='utf-8') as f:
                    lands_data = json.load(f)
                    
                valid_count = 0
                for land in lands_data:
                    try:
                        lat = float(land.get('lat', 0))
                        lng = float(land.get('lng', 0))
                        
                        if lat and lng and lat != 0 and lng != 0:
                            prop = Property(
                                id=self.current_id,
                                name=land.get('name', f"Land Deed {self.current_id}"),
                                type="land",
                                lat=str(lat),
                                lng=str(lng),
                                address=land.get('address', ''),
                                area=float(land.get('area', 100)),
                                price_per_sqm=float(land.get('price_per_sqm', 50000)),
                                nearest_bts=land.get('nearest_bts', 'Unknown'),
                                bts_distance=float(land.get('bts_distance', 1.0)),
                                description=land.get('description', ''),
                                amenities=land.get('amenities', []),
                                images=land.get('images', [])
                            )
                            self.properties[self.current_id] = prop
                            self.current_id += 1
                            valid_count += 1
                            
                    except (ValueError, TypeError) as e:
                        continue
                        
                logger.info(f"Loaded {valid_count} land deed records")
                
        except Exception as e:
            logger.warning(f"Could not load land deed data: {e}")


# Global storage instance
storage = MemoryStorage()


@app.get("/")
async def root():
    return {"message": "AI Map Intelligent Backend", "status": "online", "properties": len(storage.properties)}


@app.get("/api/properties")
async def get_properties():
    """Get all properties"""
    return list(storage.properties.values())


@app.get("/api/property/{property_id}")
async def get_property(property_id: int):
    """Get property by ID"""
    if property_id not in storage.properties:
        raise HTTPException(status_code=404, detail="Property not found")
    return storage.properties[property_id]


@app.post("/api/properties/filter")
async def filter_properties(filter_params: PropertyFilter):
    """Filter properties based on criteria"""
    properties = list(storage.properties.values())
    
    # Apply filters
    if filter_params.types:
        properties = [p for p in properties if p.type in filter_params.types]
    
    if filter_params.price_min is not None:
        properties = [p for p in properties if p.price_per_sqm >= filter_params.price_min]
    
    if filter_params.price_max is not None:
        properties = [p for p in properties if p.price_per_sqm <= filter_params.price_max]
    
    if filter_params.area_min is not None:
        properties = [p for p in properties if p.area >= filter_params.area_min]
        
    if filter_params.area_max is not None:
        properties = [p for p in properties if p.area <= filter_params.area_max]
    
    if filter_params.near_bts:
        properties = [p for p in properties if p.nearest_bts in filter_params.near_bts]
    
    return properties


@app.post("/api/ai/search")
async def ai_search(request: AISearchRequest):
    """AI-powered property search"""
    global azure_client
    
    if not azure_client:
        # Return basic search results without AI
        properties = list(storage.properties.values())
        return {
            "query": request.query,
            "response": "ขออภัยครับ บริการ AI ไม่พร้อมใช้งานในขณะนี้ แต่ท่านสามารถค้นหาอสังหาริมทรัพย์ได้จากแผนที่",
            "relevantPropertyIds": [p.id for p in properties[:5]]
        }
    
    try:
        # Create AI prompt for property search
        properties_data = [
            {
                "id": p.id,
                "name": p.name,
                "type": p.type,
                "lat": p.lat,
                "lng": p.lng,
                "address": p.address,
                "area": p.area,
                "price_per_sqm": p.price_per_sqm,
                "nearest_bts": p.nearest_bts
            }
            for p in list(storage.properties.values())
        ]
        
        prompt = f"""คุณเป็นผู้ช่วย AI สำหรับการค้นหาอสังหาริมทรัพย์ในย่านสาทร กรุงเทพฯ

ข้อมูลอสังหาริมทรัพย์ที่มี: {json.dumps(properties_data, ensure_ascii=False, indent=2)}

คำถาม: {request.query}

กรุณาวิเคราะห์และตอบคำถามโดย:
1. ให้คำตอบที่เป็นประโยชน์และตรงประเด็น
2. แนะนำอสังหาริมทรัพย์ที่เหมาะสม
3. ให้ข้อมูลเกี่ยวกับตำแหน่งและการเดินทาง
4. ตอบเป็นภาษาไทย

ตอบกลับในรูปแบบ JSON:
{{
  "response": "คำตอบที่เป็นประโยชน์",
  "relevantPropertyIds": [รายการ ID ของอสังหาริมทรัพย์ที่เกี่ยวข้อง]
}}"""

        response = await azure_client.chat.completions.create(
            model="gpt-4",
            messages=[
                {"role": "system", "content": "คุณเป็นผู้ช่วย AI สำหรับการค้นหาอสังหาริมทรัพย์ ตอบเป็นภาษาไทยและให้ข้อมูลที่ถูกต้อง"},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=1000
        )
        
        ai_response = response.choices[0].message.content
        
        # Try to parse JSON response
        try:
            result = json.loads(ai_response)
            return {
                "query": request.query,
                "response": result.get("response", ai_response),
                "relevantPropertyIds": result.get("relevantPropertyIds", [])
            }
        except json.JSONDecodeError:
            # If not JSON, return as plain text
            return {
                "query": request.query,
                "response": ai_response,
                "relevantPropertyIds": [p.id for p in list(storage.properties.values())[:3]]
            }
            
    except Exception as e:
        logger.error(f"AI search error: {str(e)}")
        return {
            "query": request.query,
            "response": f"ขออภัยครับ เกิดข้อผิดพลาดในการค้นหา: {str(e)}",
            "relevantPropertyIds": []
        }


@app.post("/api/chat")
async def chat_endpoint(request: ChatMessage):
    """Chat with AI assistant"""
    global azure_client
    
    if not azure_client:
        return {
            "response": "ขออภัยครับ บริการ AI Chat ไม่พร้อมใช้งานในขณะนี้ กรุณาตรวจสอบการตั้งค่า Azure OpenAI API",
            "conversationId": request.conversation_id or f"conv_{int(datetime.now().timestamp())}",
            "timestamp": datetime.now().isoformat()
        }
    
    try:
        # Generate conversation ID if not provided
        conversation_id = request.conversation_id or f"conv_{int(datetime.now().timestamp())}_{uuid.uuid4().hex[:8]}"
        
        # Get or create conversation
        if conversation_id not in storage.conversations:
            storage.conversations[conversation_id] = {
                "id": conversation_id,
                "messages": [],
                "created_at": datetime.now().isoformat()
            }
        
        conversation = storage.conversations[conversation_id]
        
        # Build messages for context
        messages = [
            {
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
            }
        ]
        
        # Add conversation history
        for msg in conversation["messages"]:
            messages.append({
                "role": msg["role"],
                "content": msg["content"]
            })
        
        # Add new user message
        messages.append({
            "role": "user",
            "content": request.message
        })
        
        # Create AI response
        response = await azure_client.chat.completions.create(
            model="gpt-4",
            messages=messages,
            temperature=0.7,
            max_tokens=1000
        )
        
        ai_response = response.choices[0].message.content
        
        # Store conversation
        conversation["messages"].extend([
            {
                "role": "user",
                "content": request.message,
                "timestamp": datetime.now().isoformat()
            },
            {
                "role": "assistant",
                "content": ai_response,
                "timestamp": datetime.now().isoformat()
            }
        ])
        
        conversation["last_updated"] = datetime.now().isoformat()
        
        logger.info(f"💬 Chat response created for conversation: {conversation_id}")
        
        return {
            "response": ai_response,
            "conversationId": conversation_id,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        logger.error(f"Chat error: {str(e)}")
        return {
            "response": f"ขออภัยครับ เกิดข้อผิดพลาดในการสื่อสาร: {str(e)}",
            "conversationId": conversation_id,
            "timestamp": datetime.now().isoformat()
        }


@app.get("/api/analytics")
async def get_analytics():
    """Get analytics data"""
    properties = list(storage.properties.values())
    
    # Calculate analytics
    total_properties = len(properties)
    type_distribution = {}
    price_ranges = {"0-50k": 0, "50k-100k": 0, "100k+": 0}
    
    for prop in properties:
        # Type distribution
        type_distribution[prop.type] = type_distribution.get(prop.type, 0) + 1
        
        # Price distribution
        price = prop.price_per_sqm
        if price < 50000:
            price_ranges["0-50k"] += 1
        elif price < 100000:
            price_ranges["50k-100k"] += 1
        else:
            price_ranges["100k+"] += 1
    
    # Average prices by type
    avg_prices = {}
    for prop_type in type_distribution.keys():
        type_props = [p for p in properties if p.type == prop_type]
        if type_props:
            avg_prices[prop_type] = sum(p.price_per_sqm for p in type_props) / len(type_props)
    
    return {
        "totalProperties": total_properties,
        "typeDistribution": type_distribution,
        "priceDistribution": price_ranges,
        "averagePrices": avg_prices,
        "marketTrends": {
            prop_type: {"growth": 5.2}  # Mock growth data
            for prop_type in type_distribution.keys()
        }
    }


# Serve React app for all non-API routes
@app.get("/{path:path}")
async def serve_react_app(path: str):
    """Serve React app for all routes"""
    if path.startswith("api/"):
        raise HTTPException(status_code=404, detail="API endpoint not found")
    
    # Serve static files
    static_file_path = Path("../dist/public") / path
    if static_file_path.exists() and static_file_path.is_file():
        return FileResponse(static_file_path)
    
    # Serve React app
    index_path = Path("../dist/public/index.html")
    if index_path.exists():
        return FileResponse(index_path)
    
    raise HTTPException(status_code=404, detail="File not found")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=5000)