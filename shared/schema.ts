import { pgTable, text, serial, integer, decimal, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const properties = pgTable("properties", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'office', 'residential', 'restaurant', 'land_deed'
  lat: decimal("lat", { precision: 10, scale: 8 }).notNull(),
  lng: decimal("lng", { precision: 11, scale: 8 }).notNull(),
  area: integer("area").notNull(), // in square meters
  pricePerSqm: integer("price_per_sqm").notNull(), // in THB
  description: text("description").notNull(),
  address: text("address").notNull(),
  nearestBts: text("nearest_bts"),
  btsDistance: integer("bts_distance"), // in meters
  yearBuilt: integer("year_built"),
  floors: integer("floors"),
  // Land deed specific fields
  landDeedNumber: text("land_deed_number"), // เลขโฉนดที่ดิน
  surveyPage: text("survey_page"), // หน้าสำรวจ
  landNumber: text("land_number"), // เลขที่ดิน
  district: text("district"), // ระวาง
  subDistrict: text("sub_district"), // ตำบล
  province: text("province"), // จังหวัด
  landArea: text("land_area"), // เนื้อที่
  assessedPrice: text("assessed_price"), // ราคาประเมินที่ดิน
  coordinates: text("coordinates"), // ค่าพิกัดแปลง
  sourceFile: text("source_file"), // source_file
});

export const aiQueries = pgTable("ai_queries", {
  id: serial("id").primaryKey(),
  query: text("query").notNull(),
  response: text("response").notNull(),
  propertyIds: text("property_ids"), // JSON array of property IDs
});

export const pointsOfInterest = pgTable("points_of_interest", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(), // 'poi', 'wikipedia'
  lat: decimal("lat", { precision: 10, scale: 8 }),
  lng: decimal("lng", { precision: 11, scale: 8 }),
  address: text("address"),
  tel: text("tel"),
  category: text("category"),
  link: text("link"),
  tags: text("tags"),
  description: text("description"),
  summary: text("summary"),
  sourceFile: text("source_file"),
  sourceType: text("source_type"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertPropertySchema = createInsertSchema(properties).omit({
  id: true,
});

export const insertAIQuerySchema = createInsertSchema(aiQueries).omit({
  id: true,
});

export const insertPOISchema = createInsertSchema(pointsOfInterest).omit({
  id: true,
  createdAt: true,
});

export type InsertProperty = z.infer<typeof insertPropertySchema>;
export type Property = typeof properties.$inferSelect;
export type InsertAIQuery = z.infer<typeof insertAIQuerySchema>;
export type AIQuery = typeof aiQueries.$inferSelect;
export type InsertPOI = z.infer<typeof insertPOISchema>;
export type POI = typeof pointsOfInterest.$inferSelect;

// Filter schemas
export const propertyFilterSchema = z.object({
  types: z.array(z.enum(["office", "residential", "restaurant", "land_deed"])).optional(),
  priceMin: z.number().optional(),
  priceMax: z.number().optional(),
  areaMin: z.number().optional(),
  areaMax: z.number().optional(),
  nearBts: z.array(z.string()).optional(),
  // Land deed specific filters
  provinces: z.array(z.string()).optional(),
  areas: z.array(z.string()).optional(), // อำเภอ
  subDistricts: z.array(z.string()).optional(), // ตำบล
});

export type PropertyFilter = z.infer<typeof propertyFilterSchema>;

// AI search schema
export const aiSearchSchema = z.object({
  query: z.string().min(1),
});

export type AISearchRequest = z.infer<typeof aiSearchSchema>;

// POI search schema
export const poiSearchSchema = z.object({
  query: z.string().min(1),
  category: z.string().optional(),
  type: z.string().optional(),
});

export type POISearchRequest = z.infer<typeof poiSearchSchema>;
