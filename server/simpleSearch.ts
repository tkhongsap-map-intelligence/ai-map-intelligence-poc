// Simple search endpoint that doesn't require AI
import type { Express } from "express";
import { storage } from "./storage";

export function registerSimpleSearch(app: Express) {
  app.post("/api/simple-search", async (req, res) => {
    try {
      const { query } = req.body;
      
      if (!query || typeof query !== 'string') {
        return res.status(400).json({ error: "Query is required" });
      }
      
      const lowerQuery = query.toLowerCase();
      
      // Get all data
      const [properties, pois] = await Promise.all([
        storage.getAllProperties(),
        storage.getAllPOIs()
      ]);
      
      // Search POIs
      const matchingPOIs = pois.filter(poi => 
        poi.name.toLowerCase().includes(lowerQuery) || 
        (poi.description && poi.description.toLowerCase().includes(lowerQuery)) ||
        (poi.address && poi.address.toLowerCase().includes(lowerQuery)) ||
        (poi.tags && poi.tags.toLowerCase().includes(lowerQuery))
      );
      
      // Search properties
      const matchingProperties = properties.filter(p => 
        p.name.toLowerCase().includes(lowerQuery) || 
        p.address.toLowerCase().includes(lowerQuery) ||
        p.type.toLowerCase().includes(lowerQuery) ||
        (p.description && p.description.toLowerCase().includes(lowerQuery))
      );
      
      let response = "";
      let coordinates = null;
      let relevantPropertyIds: number[] = [];
      
      // Priority: POIs first, then properties
      if (matchingPOIs.length > 0) {
        const poi = matchingPOIs[0];
        response = `พบข้อมูล "${poi.name}"`;
        
        if (poi.address) {
          response += ` ที่ ${poi.address}`;
        }
        
        if (poi.lat && poi.lng) {
          coordinates = { lat: parseFloat(poi.lat), lng: parseFloat(poi.lng) };
          response += ` พิกัด: ${poi.lat}, ${poi.lng}`;
        }
        
        if (poi.description) {
          response += ` - ${poi.description}`;
        }
        
        if (matchingPOIs.length > 1) {
          response += ` (พบข้อมูลเพิ่มเติมอีก ${matchingPOIs.length - 1} รายการ)`;
        }
        
      } else if (matchingProperties.length > 0) {
        const property = matchingProperties[0];
        response = `พบอสังหาริมทรัพย์ "${property.name}" ประเภท ${property.type}`;
        
        if (property.address) {
          response += ` ที่ ${property.address}`;
        }
        
        if (property.pricePerSqm) {
          response += ` ราคา ฿${property.pricePerSqm.toLocaleString()}/ตร.ม.`;
        }
        
        if (property.nearestBts) {
          response += ` ใกล้ BTS ${property.nearestBts}`;
          if (property.btsDistance) {
            response += ` (${property.btsDistance} ม.)`;
          }
        }
        
        relevantPropertyIds = [property.id];
        coordinates = { lat: parseFloat(property.lat), lng: parseFloat(property.lng) };
        
        if (matchingProperties.length > 1) {
          response += ` (พบข้อมูลเพิ่มเติมอีก ${matchingProperties.length - 1} รายการ)`;
        }
        
      } else {
        response = `ไม่พบข้อมูลที่ตรงกับคำค้นหา "${query}" กรุณาลองค้นหาด้วยคำสำคัญอื่น`;
      }
      
      const result = {
        response,
        relevantPropertyIds,
        coordinates,
        matchingPOIs: matchingPOIs.length,
        matchingProperties: matchingProperties.length,
        summary: matchingProperties.length > 0 ? {
          count: matchingProperties.length,
          averagePrice: matchingProperties.reduce((sum, p) => sum + p.pricePerSqm, 0) / matchingProperties.length,
          priceRange: {
            min: Math.min(...matchingProperties.map(p => p.pricePerSqm)),
            max: Math.max(...matchingProperties.map(p => p.pricePerSqm))
          }
        } : null
      };
      
      // Store the query and response
      await storage.createAIQuery({
        query,
        response: result.response,
        propertyIds: JSON.stringify(result.relevantPropertyIds)
      });
      
      res.json(result);
      
    } catch (error) {
      console.error("Simple search error:", error);
      res.status(500).json({ error: "Search failed" });
    }
  });
}