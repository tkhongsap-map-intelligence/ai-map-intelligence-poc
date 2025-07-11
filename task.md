# Task: Enhanced Location Intelligence with Weather & Air Quality

## Requirements
ให้ทุกครั้งที่ถามเกี่ยวกับสถานที่ให้บอกพิกัดและวิธีการเดินทาง โดยจะเอาพิกัด lat lon จากในdatabase ไปเพื่อไปค้นใน mapที่เราใช้อยู่ ซึ่งผมแนบไฟล์ .csv มาให้คุณนำไปทำdatabase อีกทั้งยังเอาพิกัด lat lon นั้นไปเสริจapiที่ผมเตรียมไว้ใน https://replit.com/t/dsteam/repls/Ai-map-intelligent#backend/weather_api.py เพื่อเอาค่าฝุ่นและสภาพอาหารของพิกัดนั้นมาโชว์ให้userดูด้วย

## Task List

### 1. Database Schema & Data Import
- [ ] Create new POI (Points of Interest) table in database schema
- [ ] Import CSV data into POI table
- [ ] Validate data integrity and coordinates
- [ ] Add proper indexes for location-based queries

### 2. Backend API Development
- [ ] Create POI management endpoints
- [ ] Integrate with existing weather API backend
- [ ] Add location-based search capabilities
- [ ] Implement air quality and weather data fetching

### 3. AI Enhancement
- [ ] Update AI prompt to include location intelligence
- [ ] Add POI data to AI responses
- [ ] Include coordinates and directions in AI answers
- [ ] Integrate weather and air quality data in responses

### 4. Frontend Integration
- [ ] Update map to show POI markers
- [ ] Add weather/air quality display components
- [ ] Enhance location insights with POI data
- [ ] Add routing and navigation features

### 5. Testing & Validation
- [ ] Test location queries with real POI data
- [ ] Verify weather API integration
- [ ] Test coordinate accuracy on map
- [ ] Validate air quality data display

## CSV Data Analysis
- **Total Records**: 64 rows
- **Data Types**: POI, Wikipedia articles
- **Coordinates**: lat/lon available for POI entries
- **Categories**: restaurants, coffee_shops, bus_stops, 7-11, etc.
- **Thai Language**: Full Thai descriptions and addresses

## Technical Implementation Plan
1. **Database**: Add POI table with spatial indexing
2. **API**: Create location search and weather integration endpoints
3. **AI**: Enhanced prompts with location intelligence
4. **Frontend**: Interactive POI markers and weather display
5. **Integration**: Connect all components for seamless user experience

## Success Criteria
- [ ] Users can ask about locations and get coordinates
- [ ] Weather and air quality data displayed for queried locations
- [ ] POI markers visible on map
- [ ] AI responses include location details and navigation
- [ ] All 64 POI entries properly integrated and searchable