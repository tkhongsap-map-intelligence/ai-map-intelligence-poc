import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { propertyFilterSchema, aiSearchSchema, poiSearchSchema } from "@shared/schema";
import { AzureOpenAI } from "openai";
import { chatService } from "./chatService";
import { weatherService } from "./weatherService";
import { registerSimpleSearch } from "./simpleSearch";

// Fallback response function for when Azure API is unavailable
function createFallbackResponse(query: string, properties: any[], pois: any[]): any {
  const lowerQuery = query.toLowerCase();
  
  // Search for POIs first
  const matchingPOIs = pois.filter(poi => 
    poi.name.toLowerCase().includes(lowerQuery) || 
    (poi.description && poi.description.toLowerCase().includes(lowerQuery)) ||
    (poi.address && poi.address.toLowerCase().includes(lowerQuery))
  );
  
  // Search for properties
  const matchingProperties = properties.filter(p => 
    p.name.toLowerCase().includes(lowerQuery) || 
    p.address.toLowerCase().includes(lowerQuery) ||
    p.type.toLowerCase().includes(lowerQuery)
  );
  
  let response = "";
  let coordinates = null;
  let relevantPropertyIds: number[] = [];
  
  if (matchingPOIs.length > 0) {
    const poi = matchingPOIs[0];
    response = `พบข้อมูล "${poi.name}" ที่ตำแหน่ง ${poi.address || 'ไม่ระบุที่อยู่'} `;
    if (poi.lat && poi.lng) {
      coordinates = { lat: parseFloat(poi.lat), lng: parseFloat(poi.lng) };
      response += `พิกัด: ${poi.lat}, ${poi.lng}`;
    }
    if (poi.description) {
      response += ` - ${poi.description}`;
    }
  } else if (matchingProperties.length > 0) {
    const property = matchingProperties[0];
    response = `พบอสังหาริมทรัพย์ "${property.name}" ประเภท ${property.type} ที่ ${property.address}`;
    if (property.pricePerSqm) {
      response += ` ราคา ฿${property.pricePerSqm.toLocaleString()}/ตร.ม.`;
    }
    relevantPropertyIds = [property.id];
    coordinates = { lat: parseFloat(property.lat), lng: parseFloat(property.lng) };
  } else {
    response = "ไม่พบข้อมูลที่ตรงกับคำค้นหา กรุณาลองค้นหาด้วยคำสำคัญอื่น";
  }
  
  return {
    response,
    relevantPropertyIds,
    coordinates,
    summary: matchingProperties.length > 0 ? {
      count: matchingProperties.length,
      averagePrice: matchingProperties.reduce((sum, p) => sum + p.pricePerSqm, 0) / matchingProperties.length,
      priceRange: {
        min: Math.min(...matchingProperties.map(p => p.pricePerSqm)),
        max: Math.max(...matchingProperties.map(p => p.pricePerSqm))
      }
    } : null
  };
}



export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get all properties
  app.get("/api/properties", async (req, res) => {
    try {
      const properties = await storage.getAllProperties();
      res.json(properties);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch properties" });
    }
  });

  // Get property by ID
  app.get("/api/properties/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const property = await storage.getProperty(id);
      
      if (!property) {
        return res.status(404).json({ message: "Property not found" });
      }
      
      res.json(property);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch property" });
    }
  });

  // Filter properties
  app.post("/api/properties/filter", async (req, res) => {
    try {
      const filter = propertyFilterSchema.parse(req.body);
      const properties = await storage.getPropertiesByFilter(filter);
      res.json(properties);
    } catch (error) {
      res.status(400).json({ message: "Invalid filter parameters" });
    }
  });

  // AI-powered search
  app.post("/api/search", async (req, res) => {
    try {
      const { query } = aiSearchSchema.parse(req.body);
      
      // Get all properties and POIs for context
      const allProperties = await storage.getAllProperties();
      const allPOIs = await storage.getAllPOIs();
      
      // Create context for AI with geographical data
      const propertyContext = allProperties.map(p => ({
        id: p.id,
        name: p.name,
        type: p.type,
        lat: parseFloat(p.lat),
        lng: parseFloat(p.lng),
        area: p.area,
        pricePerSqm: p.pricePerSqm,
        nearestBts: p.nearestBts,
        btsDistance: p.btsDistance,
        address: p.address
      }));

      // Check if query contains coordinates
      const coordRegex = /(\d+\.?\d*),?\s*(\d+\.?\d*)/;
      const coordMatch = query.match(coordRegex);
      let locationContext = "";
      
      if (coordMatch) {
        const queryLat = parseFloat(coordMatch[1]);
        const queryLng = parseFloat(coordMatch[2]);
        
        // Calculate distances to properties for location analysis
        const nearbyProperties = propertyContext.map(p => {
          const distance = Math.sqrt(
            Math.pow((p.lat - queryLat) * 111320, 2) + 
            Math.pow((p.lng - queryLng) * 111320 * Math.cos(queryLat * Math.PI / 180), 2)
          );
          return { ...p, distance };
        }).filter(p => p.distance <= 1000).sort((a, b) => a.distance - b.distance);

        locationContext = `
COORDINATE ANALYSIS REQUEST for ${queryLat}, ${queryLng}:
- This location is in Bangkok's Sathorn district
- Nearby properties within 1km: ${JSON.stringify(nearbyProperties.slice(0, 5))}
- Provide location description, area characteristics, and nearby amenities
        `;
      }

      // Initialize Azure OpenAI client with preview API version
      const azureClient = new AzureOpenAI({
        apiKey: process.env.AZURE_OPENAI_API_KEY,
        endpoint: process.env.AZURE_OPENAI_ENDPOINT,
        apiVersion: "2024-02-01", // Use stable API version for chat completions
      });

      // Prepare comprehensive input for Responses API
      const systemPrompt = `You are an intelligent map AI assistant that provides precise, factual information about Bangkok's real estate properties. Your role is to act as a knowledgeable database interface that helps users understand locations, properties, and spatial relationships.

ฐานข้อมูลอสังหาริมทรัพย์ที่มีอยู่:
${JSON.stringify(propertyContext)}

ฐานข้อมูลสถานที่สำคัญ (POI):
${JSON.stringify(allPOIs)}
${locationContext}

หลักการตอบคำถาม:
1. ตอบตรงประเด็น เน้นข้อมูลที่ตรงกับคำถาม
2. ให้ข้อมูลจากฐานข้อมูลที่มีอยู่เท่านั้น
3. ระบุพิกัดและระยะทางเมื่อเกี่ยวข้อง
4. เน้นการวิเคราะห์ตำแหน่งและความสัมพันธ์เชิงพื้นที่
5. ให้ข้อมูลที่เป็นประโยชน์ต่อการตัดสินใจ

การจัดการคำถามเฉพาะ:
- พิกัดที่ให้มา: วิเคราะห์ตำแหน่งและหาอสังหาริมทรัพย์ใกล้เคียง
- คำถามเกี่ยวกับสถานที่: ระบุตำแหน่งและอสังหาริมทรัพย์ในบริเวณ
- การเปรียบเทียบ: แสดงข้อมูลแบบเปรียบเทียบจากฐานข้อมูล
- การค้นหาแบบเงื่อนไข: ค้นหาตามเกณฑ์ที่กำหนด

หลักเกณฑ์การตีความ:
- "ใกล้" = รัศมี 500 เมตร
- "แพง" = เกิน ₿400,000/ตร.ม.
- "ถูก" = ต่ำกว่า ₿350,000/ตร.ม.
- "ใหญ่" = เกิน 300 ตร.ม. (ที่อยู่อาศัย), 4,000 ตร.ม. (สำนักงาน)
- ความสำคัญของการเข้าถึง BTS

รูปแบบการตอบ JSON:
{
  "response": "คำตอบที่ตรงประเด็นและมีข้อมูลที่เป็นประโยชน์ พร้อมพิกัดถ้าเป็นคำถามเกี่ยวกับสถานที่",
  "relevantPropertyIds": [รายการ ID อสังหาริมทรัพย์ที่เกี่ยวข้อง],
  "coordinates": {"lat": พิกัดละติจูด, "lng": พิกัดลองจิจูด}, // หากเป็นคำถามเกี่ยวกับสถานที่
  "summary": {
    "count": จำนวน,
    "averagePrice": ราคาเฉลี่ย,
    "priceRange": {"min": ราคาต่ำสุด, "max": ราคาสูงสุด}
  }
}

รูปแบบการแสดงผล:
- ราคา: ₿350,000 (มีคอมม่า)
- พื้นที่: 1,200 ตร.ม.
- ระยะทาง: 150 ม. หรือ 1.2 กม.
- ตอบเป็นภาษาไทยหากคำถามเป็นภาษาไทย

USER QUERY: ${query}`;

      // Using chat completions API - try different deployment names with retry logic
      const modelNames = ["gpt-4o", "gpt-4o-mini", "gpt-4", "gpt-35-turbo", "gpt-3.5-turbo"];
      let completion = null;
      let lastError = null;

      // First try with a simple property-based response if Azure API is unavailable
      let fallbackResponse = null;
      
      // Check if we should use fallback immediately (for testing or when API is consistently failing)
      const shouldUseFallback = process.env.USE_FALLBACK_SEARCH === 'true' || false;
      
      if (shouldUseFallback) {
        console.log("Using fallback search directly...");
        fallbackResponse = createFallbackResponse(query, allProperties, allPOIs);
      } else {
        for (const modelName of modelNames) {
          try {
            completion = await azureClient.chat.completions.create({
              model: modelName,
              messages: [
                {
                  role: "system",
                  content: systemPrompt
                },
                {
                  role: "user",
                  content: query
                }
              ],
              temperature: 0.7,
              max_tokens: 1000,
              response_format: { type: "json_object" }
            });
            console.log(`AI Search: Successfully connected with model: ${modelName}`);
            break;
          } catch (error: any) {
            lastError = error;
            console.log(`AI Search: Failed to connect with model: ${modelName}`);
            
            // If rate limit error, create a fallback response
            if (error.status === 429) {
              console.log("Rate limit detected, creating fallback response...");
              fallbackResponse = createFallbackResponse(query, allProperties, allPOIs);
              break;
            }
          }
        }
      }

      if (!completion && !fallbackResponse) {
        throw lastError || new Error("All model attempts failed");
      }

      // Parse response as JSON
      let aiResponse;
      
      if (fallbackResponse) {
        aiResponse = fallbackResponse;
      } else {
        try {
          aiResponse = JSON.parse(completion.choices[0].message.content || "{}");
        } catch (error) {
          // If JSON parsing fails, create a structured response
          aiResponse = {
            response: completion.choices[0].message.content || "ไม่สามารถประมวลผลคำถามได้",
            relevantPropertyIds: [],
            coordinates: null,
            summary: null
          };
        }
      }
      
      // Store the query and response
      await storage.createAIQuery({
        query,
        response: aiResponse.response,
        propertyIds: JSON.stringify(aiResponse.relevantPropertyIds || [])
      });

      res.json(aiResponse);
    } catch (error) {
      console.error("AI search error:", error);
      res.status(500).json({ 
        message: "Failed to process search query",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get analytics data
  app.get("/api/analytics", async (req, res) => {
    try {
      const properties = await storage.getAllProperties();
      
      // Calculate analytics
      const typeStats = properties.reduce((acc, p) => {
        acc[p.type] = (acc[p.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const priceRanges = {
        "200-300K": 0,
        "300-400K": 0,
        "400-500K": 0,
        "500K+": 0
      };

      properties.forEach(p => {
        const price = p.pricePerSqm;
        if (price < 300000) priceRanges["200-300K"]++;
        else if (price < 400000) priceRanges["300-400K"]++;
        else if (price < 500000) priceRanges["400-500K"]++;
        else priceRanges["500K+"]++;
      });

      const officeProperties = properties.filter(p => p.type === "office");
      const residentialProperties = properties.filter(p => p.type === "residential");
      const restaurantProperties = properties.filter(p => p.type === "restaurant");

      const avgPrices = {
        office: officeProperties.length > 0 
          ? Math.round(officeProperties.reduce((sum, p) => sum + p.pricePerSqm, 0) / officeProperties.length)
          : 0,
        residential: residentialProperties.length > 0
          ? Math.round(residentialProperties.reduce((sum, p) => sum + p.pricePerSqm, 0) / residentialProperties.length)
          : 0,
        restaurant: restaurantProperties.length > 0
          ? Math.round(restaurantProperties.reduce((sum, p) => sum + p.pricePerSqm, 0) / restaurantProperties.length)
          : 0
      };

      res.json({
        totalProperties: properties.length,
        typeDistribution: typeStats,
        priceDistribution: priceRanges,
        averagePrices: avgPrices,
        marketTrends: {
          office: { growth: 5.2 },
          residential: { growth: 3.8 },
          restaurant: { growth: 12.1 }
        }
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  // Chat API endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, conversationId } = req.body;
      
      if (!message || typeof message !== 'string') {
        return res.status(400).json({ message: "Message is required" });
      }

      const result = await chatService.createChatResponse(message, conversationId);
      
      res.json({
        response: result.response,
        conversationId: result.conversationId,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error("Chat API error:", error);
      res.status(500).json({ 
        message: "Failed to process chat message",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get chat conversation history
  app.get("/api/chat/history/:conversationId", async (req, res) => {
    try {
      const { conversationId } = req.params;
      const history = chatService.getConversationHistory(conversationId);
      
      if (!history) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      res.json(history);
    } catch (error) {
      console.error("Chat history error:", error);
      res.status(500).json({ message: "Failed to fetch conversation history" });
    }
  });

  // Delete chat conversation
  app.delete("/api/chat/:conversationId", async (req, res) => {
    try {
      const { conversationId } = req.params;
      const deleted = chatService.deleteConversation(conversationId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      
      res.json({ message: "Conversation deleted successfully" });
    } catch (error) {
      console.error("Chat deletion error:", error);
      res.status(500).json({ message: "Failed to delete conversation" });
    }
  });

  // POI API endpoints
  app.get("/api/pois", async (req, res) => {
    try {
      const pois = await storage.getAllPOIs();
      res.json(pois);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch POIs" });
    }
  });

  app.get("/api/pois/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const poi = await storage.getPOI(id);
      
      if (!poi) {
        return res.status(404).json({ message: "POI not found" });
      }
      
      res.json(poi);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch POI" });
    }
  });

  app.post("/api/pois/search", async (req, res) => {
    try {
      const { query, category, type } = poiSearchSchema.parse(req.body);
      
      let pois = await storage.searchPOIs(query);
      
      if (category) {
        pois = pois.filter(poi => poi.category === category || (poi.tags && poi.tags.includes(category)));
      }
      
      if (type) {
        pois = pois.filter(poi => poi.type === type);
      }
      
      res.json(pois);
    } catch (error) {
      res.status(500).json({ message: "Failed to search POIs" });
    }
  });

  app.get("/api/pois/nearby/:lat/:lng", async (req, res) => {
    try {
      const lat = parseFloat(req.params.lat);
      const lng = parseFloat(req.params.lng);
      const radius = parseFloat(req.query.radius as string) || 2; // Default 2km radius
      
      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ message: "Invalid coordinates" });
      }
      
      const pois = await storage.getNearbyPOIs(lat, lng, radius);
      res.json(pois);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch nearby POIs" });
    }
  });

  app.get("/api/pois/category/:category", async (req, res) => {
    try {
      const category = req.params.category;
      const pois = await storage.getPOIsByCategory(category);
      res.json(pois);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch POIs by category" });
    }
  });

  // Weather API endpoints
  app.get("/api/weather/:lat/:lng", async (req, res) => {
    try {
      const lat = parseFloat(req.params.lat);
      const lng = parseFloat(req.params.lng);
      
      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ message: "Invalid coordinates" });
      }
      
      const weatherData = await weatherService.getWeatherData(lat, lng);
      
      if (!weatherData) {
        return res.status(404).json({ message: "Weather data not available" });
      }
      
      res.json(weatherData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch weather data" });
    }
  });

  app.post("/api/weather/multiple", async (req, res) => {
    try {
      const { coordinates } = req.body;
      
      if (!Array.isArray(coordinates)) {
        return res.status(400).json({ message: "Invalid coordinates format" });
      }
      
      const weatherData = await weatherService.getMultipleLocationWeather(coordinates);
      res.json(weatherData);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch weather data" });
    }
  });

  // Register simple search endpoint
  registerSimpleSearch(app);

  const httpServer = createServer(app);
  return httpServer;
}
