import { Property, InsertProperty, AIQuery, InsertAIQuery, POI, InsertPOI } from "@shared/schema";
import { readFile } from "fs/promises";
import { join } from "path";

export interface IStorage {
  // Property methods
  getAllProperties(): Promise<Property[]>;
  getProperty(id: number): Promise<Property | undefined>;
  createProperty(property: InsertProperty): Promise<Property>;
  getPropertiesByFilter(filter: {
    types?: string[];
    priceMin?: number;
    priceMax?: number;
    areaMin?: number;
    areaMax?: number;
    nearBts?: string[];
    provinces?: string[];
    areas?: string[];
    subDistricts?: string[];
  }): Promise<Property[]>;
  
  // AI Query methods
  createAIQuery(query: InsertAIQuery): Promise<AIQuery>;
  getRecentAIQueries(limit: number): Promise<AIQuery[]>;
  
  // POI methods
  getAllPOIs(): Promise<POI[]>;
  getPOI(id: number): Promise<POI | undefined>;
  searchPOIs(query: string): Promise<POI[]>;
  getPOIsByCategory(category: string): Promise<POI[]>;
  getNearbyPOIs(lat: number, lng: number, radiusKm: number): Promise<POI[]>;
}

export class MemStorage implements IStorage {
  private properties: Map<number, Property>;
  private aiQueries: Map<number, AIQuery>;
  private currentPropertyId: number;
  private currentQueryId: number;

  constructor() {
    this.properties = new Map();
    this.aiQueries = new Map();
    this.currentPropertyId = 1;
    this.currentQueryId = 1;
    
    // Initialize with real land deed data
    this.initializeProperties();
  }

  private async initializeProperties() {
    // Load original demo properties first
    await this.loadDemoProperties();
    
    // Then add land deed data
    await this.loadLandDeedData();
  }

  private async loadDemoProperties() {
    const demoProperties: InsertProperty[] = [
      // Premium Offices
      {
        name: "Empire Tower",
        type: "office",
        lat: "13.7240",
        lng: "100.5347",
        area: 5000,
        pricePerSqm: 350000,
        description: "Premium Grade A office tower in the heart of Sathorn business district. Features modern amenities, excellent connectivity to BTS system, and panoramic city views.",
        address: "1 Empire Tower, South Sathorn Road, Sathorn, Bangkok",
        nearestBts: "Chong Nonsi",
        btsDistance: 200,
        yearBuilt: 2014,
        floors: 47
      },
      {
        name: "Sathorn Square",
        type: "office",
        lat: "13.7219",
        lng: "100.5339",
        area: 3200,
        pricePerSqm: 320000,
        description: "Modern business complex with state-of-the-art facilities and excellent transport links.",
        address: "98 Sathorn Square, North Sathorn Road, Sathorn, Bangkok",
        nearestBts: "Sala Daeng",
        btsDistance: 300,
        yearBuilt: 2016,
        floors: 35
      },
      {
        name: "The River Condo",
        type: "residential",
        lat: "13.7308",
        lng: "100.5138",
        area: 120,
        pricePerSqm: 180000,
        description: "Luxury riverside condominium with stunning Chao Phraya River views.",
        address: "The River, 340 Charoen Nakhon Road, Khlong San, Bangkok",
        nearestBts: "Saphan Taksin",
        btsDistance: 800,
        yearBuilt: 2020,
        floors: 70
      },
      {
        name: "Blue Elephant Restaurant",
        type: "restaurant",
        lat: "13.7189",
        lng: "100.5361",
        area: 280,
        pricePerSqm: 395000,
        description: "Royal Thai cuisine in an elegant colonial mansion setting.",
        address: "233 Blue Elephant, South Sathorn Road, Sathorn, Bangkok",
        nearestBts: "Surasak",
        btsDistance: 200,
        yearBuilt: 1990,
        floors: 3
      }
    ];

    demoProperties.forEach((insertProperty) => {
      const id = this.currentPropertyId++;
      const property: Property = { 
        ...insertProperty, 
        id,
        nearestBts: insertProperty.nearestBts || null,
        btsDistance: insertProperty.btsDistance || null,
        yearBuilt: insertProperty.yearBuilt || null,
        floors: insertProperty.floors || null,
        landDeedNumber: null,
        surveyPage: null,
        landNumber: null,
        district: null,
        subDistrict: null,
        province: null,
        landArea: null,
        assessedPrice: null,
        coordinates: null,
        sourceFile: null
      };
      this.properties.set(id, property);
    });

    console.log(`Loaded ${demoProperties.length} demo properties`);
  }

  private async loadLandDeedData() {
    try {
      // Load land deed data from JSON file
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const jsonPath = path.join(process.cwd(), 'database', 'merged_land_deeds.json');
      const jsonData = await fs.readFile(jsonPath, 'utf-8');
      const landData = JSON.parse(jsonData);

      // โหลดเฉพาะข้อมูลที่ดินที่มีพิกัดถูกต้อง และจำกัดจำนวนเพื่อปรับปรุงประสิทธิภาพ
      const validLandData = landData.data.filter((land: any) => {
        return land["ค่าพิกัดแปลง"] && land["ค่าพิกัดแปลง"] !== "None";
      }).slice(0, 500); // จำกัดที่ 500 รายการสำหรับการโหลดเริ่มต้น
      
      console.log(`Processing ${validLandData.length} land records with valid coordinates...`);
      
      validLandData.forEach((land: any) => {
        // Parse coordinates - handle different formats
        const coordsText = land["ค่าพิกัดแปลง"].trim();
        const coords = coordsText.split(/[,\s]+/).filter(Boolean);
        
        if (coords.length < 2) {
          return;
        }

        const lat = parseFloat(coords[0]);
        const lng = parseFloat(coords[1]);

        // Validate coordinates are in Thailand's general area
        if (isNaN(lat) || isNaN(lng) || lat < 5.0 || lat > 21.0 || lng < 97.0 || lng > 106.0) {
          return;
        }

        // Extract area from land area text (rough estimation for now)
        const landAreaText = land["เนื้อที่"];
        let estimatedArea = 400; // Default area in square meters
        
        // Try to extract area from text (simple parsing)
        const areaMatch = landAreaText.match(/(\d+(\.\d+)?)\s*ตารางวา/);
        if (areaMatch) {
          estimatedArea = Math.round(parseFloat(areaMatch[1]) * 4); // Convert to square meters (rough)
        }

        // Extract price estimation
        const priceText = land["ราคาประเมินที่ดิน"];
        let estimatedPricePerSqm = 50000; // Default price per sqm
        
        const priceMatch = priceText.match(/(\d{1,3}(,\d{3})*)\s*บาทต่อตารางวา/);
        if (priceMatch) {
          const pricePerTarangwa = parseInt(priceMatch[1].replace(/,/g, ''));
          estimatedPricePerSqm = Math.round(pricePerTarangwa / 4); // Convert to per square meter
        }

        const id = this.currentPropertyId++;
        const property: Property = {
          id,
          name: `ที่ดิน ${land["เลขโฉนดที่ดิน"]} - ${land["ตำบล"]}, ${land["อำเภอ"]}`,
          type: "land_deed",
          lat: lat.toString(),
          lng: lng.toString(),
          area: estimatedArea,
          pricePerSqm: estimatedPricePerSqm,
          description: `ที่ดินเลขโฉนด ${land["เลขโฉนดที่ดิน"]} ตั้งอยู่ที่ตำบล${land["ตำบล"]} อำเภอ${land["อำเภอ"]} จังหวัด${land["จังหวัด"]} เนื้อที่ ${land["เนื้อที่"]} ราคาประเมิน ${land["ราคาประเมินที่ดิน"]}`,
          address: `${land["ตำบล"]}, ${land["อำเภอ"]}, ${land["จังหวัด"]}`,
          nearestBts: null,
          btsDistance: null,
          yearBuilt: null,
          floors: null,
          // Land deed specific fields
          landDeedNumber: land["เลขโฉนดที่ดิน"] || null,
          surveyPage: land["หน้าสำรวจ"] || null,
          landNumber: land["เลขที่ดิน"] || null,
          district: land["ระวาง"] || null,
          subDistrict: land["ตำบล"] || null,
          province: land["จังหวัด"] || null,
          landArea: land["เนื้อที่"] || null,
          assessedPrice: land["ราคาประเมินที่ดิน"] || null,
          coordinates: land["ค่าพิกัดแปลง"] || null,
          sourceFile: land["source_file"] || null
        };

        this.properties.set(id, property);
      });

      console.log(`Loaded ${landData.data.length} land deed records`);
    } catch (error) {
      console.error('Error loading land deed data:', error);
    }
  }

  async getAllProperties(): Promise<Property[]> {
    return Array.from(this.properties.values());
  }

  async getProperty(id: number): Promise<Property | undefined> {
    return this.properties.get(id);
  }

  async createProperty(insertProperty: InsertProperty): Promise<Property> {
    const id = this.currentPropertyId++;
    const property: Property = { 
      ...insertProperty, 
      id,
      nearestBts: insertProperty.nearestBts || null,
      btsDistance: insertProperty.btsDistance || null,
      province: insertProperty.province || null,
      subDistrict: insertProperty.subDistrict || null,
      district: insertProperty.district || null,
      sourceFile: insertProperty.sourceFile || null,
      landDeedNumber: insertProperty.landDeedNumber || null,
      surveyPage: insertProperty.surveyPage || null,
      landNumber: insertProperty.landNumber || null,
      landArea: insertProperty.landArea || null,
      assessedPrice: insertProperty.assessedPrice || null,
      coordinates: insertProperty.coordinates || null,
      yearBuilt: insertProperty.yearBuilt || null,
      floors: insertProperty.floors || null
    };
    this.properties.set(id, property);
    return property;
  }

  async getPropertiesByFilter(filter: {
    types?: string[];
    priceMin?: number;
    priceMax?: number;
    areaMin?: number;
    areaMax?: number;
    nearBts?: string[];
    provinces?: string[];
    areas?: string[];
    subDistricts?: string[];
  }): Promise<Property[]> {
    let filteredProperties = Array.from(this.properties.values());

    if (filter.types && filter.types.length > 0) {
      filteredProperties = filteredProperties.filter(p => filter.types!.includes(p.type));
    }

    if (filter.priceMin !== undefined) {
      filteredProperties = filteredProperties.filter(p => p.pricePerSqm >= filter.priceMin!);
    }

    if (filter.priceMax !== undefined) {
      filteredProperties = filteredProperties.filter(p => p.pricePerSqm <= filter.priceMax!);
    }

    if (filter.areaMin !== undefined) {
      filteredProperties = filteredProperties.filter(p => p.area >= filter.areaMin!);
    }

    if (filter.areaMax !== undefined) {
      filteredProperties = filteredProperties.filter(p => p.area <= filter.areaMax!);
    }

    if (filter.nearBts && filter.nearBts.length > 0) {
      filteredProperties = filteredProperties.filter(p => 
        p.nearestBts && filter.nearBts!.includes(p.nearestBts)
      );
    }

    // Land deed specific filters
    if (filter.provinces && filter.provinces.length > 0) {
      filteredProperties = filteredProperties.filter(p => 
        p.province && filter.provinces!.includes(p.province)
      );
    }

    if (filter.areas && filter.areas.length > 0) {
      filteredProperties = filteredProperties.filter(p => 
        p.type === "land_deed" && p.subDistrict && filter.areas!.some(area => 
          p.address.includes(area)
        )
      );
    }

    if (filter.subDistricts && filter.subDistricts.length > 0) {
      filteredProperties = filteredProperties.filter(p => 
        p.subDistrict && filter.subDistricts!.includes(p.subDistrict)
      );
    }

    return filteredProperties;
  }

  async createAIQuery(insertQuery: InsertAIQuery): Promise<AIQuery> {
    const id = this.currentQueryId++;
    const query: AIQuery = { 
      ...insertQuery, 
      id,
      propertyIds: insertQuery.propertyIds || null
    };
    this.aiQueries.set(id, query);
    return query;
  }

  async getRecentAIQueries(limit: number): Promise<AIQuery[]> {
    const queries = Array.from(this.aiQueries.values());
    return queries.slice(-limit).reverse();
  }

  // POI methods - stubbed for MemStorage
  async getAllPOIs(): Promise<POI[]> {
    return [];
  }

  async getPOI(id: number): Promise<POI | undefined> {
    return undefined;
  }

  async searchPOIs(query: string): Promise<POI[]> {
    return [];
  }

  async getPOIsByCategory(category: string): Promise<POI[]> {
    return [];
  }

  async getNearbyPOIs(lat: number, lng: number, radiusKm: number): Promise<POI[]> {
    return [];
  }
}

// Database-based storage with POI support
import { db } from './db';
import { eq, sql, like, or } from 'drizzle-orm';
import { pointsOfInterest } from '@shared/schema';

export class DatabaseStorage implements IStorage {
  // Property methods - delegated to MemStorage for now
  private memStorage = new MemStorage();

  async getAllProperties(): Promise<Property[]> {
    return this.memStorage.getAllProperties();
  }

  async getProperty(id: number): Promise<Property | undefined> {
    return this.memStorage.getProperty(id);
  }

  async createProperty(property: InsertProperty): Promise<Property> {
    return this.memStorage.createProperty(property);
  }

  async getPropertiesByFilter(filter: any): Promise<Property[]> {
    return this.memStorage.getPropertiesByFilter(filter);
  }

  async createAIQuery(query: InsertAIQuery): Promise<AIQuery> {
    return this.memStorage.createAIQuery(query);
  }

  async getRecentAIQueries(limit: number): Promise<AIQuery[]> {
    return this.memStorage.getRecentAIQueries(limit);
  }

  // POI methods - using PostgreSQL database
  async getAllPOIs(): Promise<POI[]> {
    try {
      const pois = await db.select().from(pointsOfInterest);
      return pois;
    } catch (error) {
      console.error('Error fetching POIs from database:', error);
      return [];
    }
  }

  async getPOI(id: number): Promise<POI | undefined> {
    try {
      const [poi] = await db.select().from(pointsOfInterest).where(eq(pointsOfInterest.id, id));
      return poi || undefined;
    } catch (error) {
      console.error('Error fetching POI from database:', error);
      return undefined;
    }
  }

  async searchPOIs(query: string): Promise<POI[]> {
    try {
      const lowerQuery = query.toLowerCase();
      const pois = await db.select().from(pointsOfInterest);
      
      return pois.filter(poi => 
        poi.name.toLowerCase().includes(lowerQuery) ||
        (poi.address && poi.address.toLowerCase().includes(lowerQuery)) ||
        (poi.description && poi.description.toLowerCase().includes(lowerQuery)) ||
        (poi.category && poi.category.toLowerCase().includes(lowerQuery)) ||
        (poi.type && poi.type.toLowerCase().includes(lowerQuery))
      );
    } catch (error) {
      console.error('Error searching POIs from database:', error);
      return [];
    }
  }

  async getPOIsByCategory(category: string): Promise<POI[]> {
    try {
      const pois = await db.select().from(pointsOfInterest);
      return pois.filter(poi => poi.category === category || poi.type === category);
    } catch (error) {
      console.error('Error fetching POIs by category from database:', error);
      return [];
    }
  }

  async getNearbyPOIs(lat: number, lng: number, radiusKm: number): Promise<POI[]> {
    try {
      const pois = await db.select().from(pointsOfInterest);
      
      return pois.filter(poi => {
        const distance = this.calculateDistance(lat, lng, parseFloat(poi.lat), parseFloat(poi.lng));
        return distance <= radiusKm;
      }).sort((a, b) => {
        const distA = this.calculateDistance(lat, lng, parseFloat(a.lat), parseFloat(a.lng));
        const distB = this.calculateDistance(lat, lng, parseFloat(b.lat), parseFloat(b.lng));
        return distA - distB;
      });
    } catch (error) {
      console.error('Error fetching nearby POIs from database:', error);
      return [];
    }
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }
}

export const storage = new DatabaseStorage();