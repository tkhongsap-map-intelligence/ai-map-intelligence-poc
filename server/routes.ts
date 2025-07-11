import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { propertyFilterSchema, aiSearchSchema, poiSearchSchema } from "@shared/schema";
import { AzureOpenAI } from "openai";
import { chatService } from "./chatService";
import { weatherService } from "./weatherService";
import { longdoService } from "./longdoService";
import { registerSimpleSearch } from "./simpleSearch";

// Fallback response function for when Azure API is unavailable
function createFallbackResponse(query: string, properties: any[], pois: any[]): any {
  const lowerQuery = query.toLowerCase();
  
  // Check if query contains coordinates
  const coordRegex = /(\d+\.?\d*),?\s*(\d+\.?\d*)/;
  const coordMatch = query.match(coordRegex);
  
  if (coordMatch) {
    const queryLat = parseFloat(coordMatch[1]);
    const queryLng = parseFloat(coordMatch[2]);
    
    // Find nearby POIs within 1km
    const nearbyPOIs = pois.filter(poi => {
      const poiLat = parseFloat(poi.lat);
      const poiLng = parseFloat(poi.lng);
      
      // Check for exact coordinate match first (within small tolerance)
      const latDiff = Math.abs(poiLat - queryLat);
      const lngDiff = Math.abs(poiLng - queryLng);
      if (latDiff < 0.00001 && lngDiff < 0.00001) {
        return true; // Exact match
      }
      
      const distance = Math.sqrt(
        Math.pow((poiLat - queryLat) * 111320, 2) + 
        Math.pow((poiLng - queryLng) * 111320 * Math.cos(queryLat * Math.PI / 180), 2)
      );
      return distance <= 1000;
    }).slice(0, 10);
    
    // Find nearby properties within 1km
    const nearbyProperties = properties.filter(p => {
      const distance = Math.sqrt(
        Math.pow((parseFloat(p.lat) - queryLat) * 111320, 2) + 
        Math.pow((parseFloat(p.lng) - queryLng) * 111320 * Math.cos(queryLat * Math.PI / 180), 2)
      );
      return distance <= 1000;
    }).slice(0, 5);
    
    // Check if we have an exact coordinate match for POI
    const exactPOIMatch = nearbyPOIs.find(poi => {
      const poiLat = parseFloat(poi.lat);
      const poiLng = parseFloat(poi.lng);
      const latDiff = Math.abs(poiLat - queryLat);
      const lngDiff = Math.abs(poiLng - queryLng);
      return latDiff < 0.00001 && lngDiff < 0.00001;
    });
    
    if (exactPOIMatch) {
      return {
        response: `พบสถานที่ตรงกับพิกัดที่ระบุ: ${exactPOIMatch.name} (${exactPOIMatch.type}) ที่ ${exactPOIMatch.address}`,
        relevantPropertyIds: [],
        coordinates: { lat: queryLat, lng: queryLng },
        summary: {
          count: 1,
          location: exactPOIMatch.name,
          type: exactPOIMatch.type,
          address: exactPOIMatch.address
        }
      };
    }
    
    // General area response
    const totalNearby = nearbyProperties.length + nearbyPOIs.length;
    let responseText = `พบข้อมูลในพื้นที่ใกล้เคียงพิกัด ${queryLat}, ${queryLng} ในรัศมี 1 กิโลเมตร:`;
    
    if (nearbyPOIs.length > 0) {
      responseText += `\n\nสถานที่สำคัญ (${nearbyPOIs.length} แห่ง):`;
      nearbyPOIs.slice(0, 5).forEach(poi => {
        responseText += `\n- ${poi.name} (${poi.type})`;
      });
    }
    
    if (nearbyProperties.length > 0) {
      responseText += `\n\nอสังหาริมทรัพย์ (${nearbyProperties.length} รายการ)`;
    }
    
    return {
      response: responseText,
      relevantPropertyIds: nearbyProperties.map(p => p.id),
      coordinates: { lat: queryLat, lng: queryLng },
      summary: {
        count: totalNearby,
        pois: nearbyPOIs.length,
        properties: nearbyProperties.length,
        averagePrice: nearbyProperties.length > 0 ? nearbyProperties.reduce((sum, p) => sum + (p.pricePerSqm || 0), 0) / nearbyProperties.length : 0,
        priceRange: nearbyProperties.length > 0 ? {
          min: Math.min(...nearbyProperties.map(p => p.pricePerSqm || 0)),
          max: Math.max(...nearbyProperties.map(p => p.pricePerSqm || 0))
        } : { min: 0, max: 0 }
      }
    };
  }
  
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

      // === RAG Process Implementation ===
      // Step 1: Search and retrieve relevant data from PostgreSQL
      const lowerQuery = query.toLowerCase();
      
      // Filter relevant properties using text search
      const relevantProperties = allProperties.filter(p => 
        p.name.toLowerCase().includes(lowerQuery) ||
        p.address.toLowerCase().includes(lowerQuery) ||
        p.type.toLowerCase().includes(lowerQuery) ||
        (p.description && p.description.toLowerCase().includes(lowerQuery)) ||
        (p.nearestBts && p.nearestBts.toLowerCase().includes(lowerQuery)) ||
        (p.province && p.province.toLowerCase().includes(lowerQuery)) ||
        (p.district && p.district.toLowerCase().includes(lowerQuery)) ||
        (p.subDistrict && p.subDistrict.toLowerCase().includes(lowerQuery))
      );

      // Filter relevant POIs using text search
      const relevantPOIs = allPOIs.filter(poi => 
        poi.name.toLowerCase().includes(lowerQuery) ||
        (poi.address && poi.address.toLowerCase().includes(lowerQuery)) ||
        (poi.description && poi.description.toLowerCase().includes(lowerQuery)) ||
        (poi.tags && poi.tags.toLowerCase().includes(lowerQuery))
      );

      // Step 2: Spatial search for coordinate queries
      let locationBasedProperties = [];
      let locationBasedPOIs = [];
      let queryCoordinates = null;
      
      if (coordMatch) {
        const queryLat = parseFloat(coordMatch[1]);
        const queryLng = parseFloat(coordMatch[2]);
        queryCoordinates = { lat: queryLat, lng: queryLng };
        
        // Find properties within 2km radius
        locationBasedProperties = propertyContext.filter(p => {
          const distance = Math.sqrt(
            Math.pow((p.lat - queryLat) * 111320, 2) + 
            Math.pow((p.lng - queryLng) * 111320 * Math.cos(queryLat * Math.PI / 180), 2)
          );
          return distance <= 2000; // 2km radius
        }).sort((a, b) => {
          const distA = Math.sqrt(Math.pow((a.lat - queryLat) * 111320, 2) + Math.pow((a.lng - queryLng) * 111320, 2));
          const distB = Math.sqrt(Math.pow((b.lat - queryLat) * 111320, 2) + Math.pow((b.lng - queryLng) * 111320, 2));
          return distA - distB;
        });

        // Find POIs within 2km radius using exact coordinate matching first
        locationBasedPOIs = allPOIs.filter(poi => {
          const poiLat = parseFloat(poi.lat);
          const poiLng = parseFloat(poi.lng);
          
          // Check for exact coordinate match first (within small tolerance)
          const latDiff = Math.abs(poiLat - queryLat);
          const lngDiff = Math.abs(poiLng - queryLng);
          if (latDiff < 0.00001 && lngDiff < 0.00001) {
            return true; // Exact match
          }
          
          // Then check within 2km radius
          const distance = Math.sqrt(
            Math.pow((poiLat - queryLat) * 111320, 2) + 
            Math.pow((poiLng - queryLng) * 111320 * Math.cos(queryLat * Math.PI / 180), 2)
          );
          return distance <= 2000;
        }).sort((a, b) => {
          const aLat = parseFloat(a.lat);
          const aLng = parseFloat(a.lng);
          const bLat = parseFloat(b.lat);
          const bLng = parseFloat(b.lng);
          
          const distA = Math.sqrt(Math.pow((aLat - queryLat) * 111320, 2) + Math.pow((aLng - queryLng) * 111320, 2));
          const distB = Math.sqrt(Math.pow((bLat - queryLat) * 111320, 2) + Math.pow((bLng - queryLng) * 111320, 2));
          return distA - distB;
        });
      }

      // Step 3: Combine search results
      const combinedRelevantProperties = coordMatch ? locationBasedProperties : relevantProperties.slice(0, 20);
      const combinedRelevantPOIs = coordMatch ? locationBasedPOIs : relevantPOIs.slice(0, 20);
      const retrievedPropertyIds = combinedRelevantProperties.map(p => p.id);

      // Step 4: Prepare RAG-enhanced prompt with retrieved data
      const ragSystemPrompt = `You are an AI assistant for Bangkok real estate search with RAG (Retrieval-Augmented Generation) capabilities.

=== RETRIEVED DATA FROM POSTGRESQL ===
QUERY: "${query}"
SEARCH RESULTS: ${combinedRelevantProperties.length} relevant properties found

RELEVANT PROPERTIES:
${JSON.stringify(combinedRelevantProperties.slice(0, 10))}

RELEVANT POI LOCATIONS:
${JSON.stringify(combinedRelevantPOIs.slice(0, 10))}

${queryCoordinates ? `COORDINATE ANALYSIS: Query coordinates (${queryCoordinates.lat}, ${queryCoordinates.lng}) - Properties within 2km radius` : ''}

=== RAG INSTRUCTIONS ===
1. Use ONLY the retrieved data above to answer
2. Base your response on the specific properties and POIs found
3. Include exact property IDs from the retrieved data
4. Provide coordinates if location-specific
5. Calculate summary statistics from retrieved properties only

RESPONSE FORMAT (JSON):
{
  "response": "Detailed answer using retrieved data with specific property names and locations",
  "relevantPropertyIds": [array of property IDs from retrieved data],
  "coordinates": {"lat": number, "lng": number} if location-specific,
  "summary": {
    "count": number of retrieved properties,
    "averagePrice": average price from retrieved properties,
    "priceRange": {"min": lowest price, "max": highest price}
  }
}

GUIDELINES:
- Reference specific property names from retrieved data
- Include coordinates for location queries  
- Format prices: ฿350,000 (with commas)
- Respond in Thai for Thai queries
- If no relevant data found, explain what data is available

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
        fallbackResponse = createFallbackResponse(query, combinedRelevantProperties, relevantPOIs);
      } else {
        for (const modelName of modelNames) {
          try {
            completion = await azureClient.chat.completions.create({
              model: modelName,
              messages: [
                {
                  role: "system",
                  content: ragSystemPrompt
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
              fallbackResponse = createFallbackResponse(query, combinedRelevantProperties, combinedRelevantPOIs);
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

  // Longdo Map configuration endpoint
  app.get("/api/longdo/config", async (req, res) => {
    try {
      const config = await longdoService.getApiInfo();
      res.json(config);
    } catch (error) {
      console.error("Longdo config error:", error);
      res.status(500).json({ error: "Failed to get Longdo configuration" });
    }
  });

  // Longdo Map URL endpoint
  app.get("/api/longdo/map-url", async (req, res) => {
    try {
      const { lat, lng, zoom, locations } = req.query;
      
      const latitude = parseFloat(lat as string) || 13.7563;
      const longitude = parseFloat(lng as string) || 100.5018;
      const mapZoom = parseInt(zoom as string) || 12;
      
      let parsedLocations: Array<{lat: string, lng: string, name: string}> = [];
      if (locations && typeof locations === 'string') {
        try {
          parsedLocations = JSON.parse(locations);
        } catch (e) {
          console.warn("Failed to parse locations:", e);
        }
      }
      
      const mapUrl = longdoService.getEmbedUrl(latitude, longitude, mapZoom, parsedLocations);
      res.json({ url: mapUrl });
    } catch (error) {
      console.error("Longdo map URL error:", error);
      res.status(500).json({ error: "Failed to generate map URL" });
    }
  });

  // Longdo Map API key endpoint (for frontend script loading)
  app.get("/api/longdo/api-key", async (req, res) => {
    try {
      const apiKey = process.env.LONGDO_API_KEY || 'demo';
      res.json({ key: apiKey });
    } catch (error) {
      console.error("Longdo API key error:", error);
      res.status(500).json({ error: "Failed to get API key" });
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
