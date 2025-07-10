import { useState } from "react";
import LeafletMap from "@/components/map/LeafletMap";
import SearchBar from "@/components/SearchBar";
import SimpleSidebar from "@/components/SimpleSidebar";
import PropertyModal from "@/components/PropertyModal";
import LocationInsights from "@/components/LocationInsights";
import AIReportCard from "@/components/AIReportCard";
import ChatBot from "@/components/ChatBot";
import { Button } from "@/components/ui/button";
import { BarChart3, Menu, X } from "lucide-react";
import { useProperties } from "@/hooks/useProperties";
import type { Property } from "@shared/schema";

export default function MapPage() {
  const { data: properties, isLoading } = useProperties();
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [showInsights, setShowInsights] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [aiResponse, setAIResponse] = useState<{
    query: string;
    response: string;
    relevantPropertyIds: number[];
    coordinates?: { lat: number; lng: number };
  } | null>(null);
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([]);
  const [mapNavigate, setMapNavigate] = useState<((coords: { lat: number; lng: number }, zoom?: number) => void) | null>(null);

  const handlePropertySelect = (property: Property) => {
    console.log('Property selected:', property.name, property.id);
    setSelectedProperty(property);
  };

  const handleAIResponse = (response: {
    query: string;
    response: string;
    relevantPropertyIds: number[];
    coordinates?: { lat: number; lng: number };
  }) => {
    setAIResponse(response);
    
    // Highlight relevant properties on map
    if (properties && response.relevantPropertyIds.length > 0) {
      const relevant = properties.filter(p => 
        response.relevantPropertyIds.includes(p.id)
      );
      setFilteredProperties(relevant);
    }
    
    // Auto-show insights when there's a meaningful AI response
    if (response.relevantPropertyIds.length > 0) {
      setShowInsights(true);
    }
  };



  const displayProperties = filteredProperties.length > 0 ? filteredProperties : properties || [];

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
        <div className="loading-pulse text-center">
          <BarChart3 className="h-12 w-12 mx-auto mb-4 text-primary" />
          <p className="text-gray-600">Loading Sathorn properties...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-gray-50">
      {/* Top Header Bar */}
      <div className="absolute top-0 left-0 right-0 z-[1001]">
        <div className="bg-white/30 backdrop-blur-sm border-b border-white/20 px-6 py-3">
          <div className="flex items-center justify-between w-full">
            {/* Left Side - Logo and Title */}
            <div className="flex items-center space-x-4 flex-1 max-w-[60%]">
              {/* Large Map Pin Logo SVG */}
              <div className="w-12 h-12 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-10 h-10">
                  <defs>
                    <linearGradient id="newMapGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00f5ff" />
                      <stop offset="50%" stopColor="#00d4ff" />
                      <stop offset="100%" stopColor="#0099ff" />
                    </linearGradient>
                  </defs>
                  {/* Outer circle */}
                  <circle cx="12" cy="10" r="8" fill="none" stroke="url(#newMapGradient)" strokeWidth="2" />
                  {/* Inner circle */}
                  <circle cx="12" cy="10" r="3" fill="none" stroke="url(#newMapGradient)" strokeWidth="2" />
                  {/* Pin point */}
                  <path
                    d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                    fill="none"
                    stroke="url(#newMapGradient)"
                    strokeWidth="2"
                  />
                  {/* Center dot */}
                  <circle cx="12" cy="9" r="1.5" fill="url(#newMapGradient)" />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-gray-800">AI Map Intelligent</h1>
            </div>

            {/* Right Side - Navigation Menu */}
            <div className="flex items-center space-x-6">
              {/* Navigation Links */}
              <nav className="hidden md:flex items-center space-x-6">
                <a href="#" className="text-gray-700 hover:text-gray-900 font-medium transition-colors">
                  Home
                </a>
                <a href="#" className="text-gray-700 hover:text-gray-900 font-medium transition-colors">
                  About
                </a>
                <a href="#" className="text-gray-700 hover:text-gray-900 font-medium transition-colors">
                  Contact
                </a>
              </nav>

              {/* Hamburger Menu Icon */}
              <button className="w-8 h-8 flex items-center justify-center md:hidden">
                <svg viewBox="0 0 24 24" className="w-6 h-6">
                  <path
                    d="M3 6h18M3 12h18M3 18h18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-gray-700"
                  />
                </svg>
              </button>

              {/* Desktop Menu Icon */}
              <div className="hidden md:flex w-8 h-8 items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-6 h-6">
                  <defs>
                    <linearGradient id="menuGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#374151" />
                      <stop offset="100%" stopColor="#6b7280" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M3 6h18M3 12h18M3 18h18"
                    stroke="url(#menuGradient)"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-[1000] w-full max-w-2xl px-4">
        <SearchBar 
          onAIResponse={handleAIResponse}
          onMapNavigation={mapNavigate ? mapNavigate : undefined}
          properties={properties || []}
        />
        
        {/* Demo Quick Queries */}
        <div className="mt-3 flex flex-wrap gap-2 justify-center">
          {[
            "ฉันต้องการไปศูนย์ประชุมแห่งชาติสิริกิต",
            "แนะนำร้านอาหารย่านสีลม",
            "13.7272, 100.5473", 
            "เปรียบเทียบอาคารสำนักงานใกล้BTSศาลาแดง"
          ].map((query, index) => (
            <button
              key={index}
              onClick={() => {
                const searchEvent = new CustomEvent('demoQuery', { detail: query });
                document.dispatchEvent(searchEvent);
              }}
              className="px-3 py-1.5 bg-white/90 hover:bg-white text-xs text-gray-600 hover:text-primary rounded-full shadow-sm border border-gray-200 hover:border-primary transition-all duration-200"
            >
              {query}
            </button>
          ))}
        </div>
      </div>





      {/* Map */}
      <div className="w-full h-full">
        <LeafletMap
          properties={displayProperties}
          onPropertySelect={handlePropertySelect}
          highlightedProperties={aiResponse?.relevantPropertyIds || []}
          centerCoords={aiResponse?.coordinates}
          zoomToFit={aiResponse?.relevantPropertyIds && aiResponse.relevantPropertyIds.length > 0}
          onMapReady={setMapNavigate}
        />
      </div>



      {/* AI Report Card - Draggable */}
      {aiResponse && (
        <AIReportCard
          query={aiResponse.query}
          response={aiResponse.response}
          relevantPropertyIds={aiResponse.relevantPropertyIds}
          onClose={() => setAIResponse(null)}
        />
      )}

      {/* Property Modal */}
      {selectedProperty && (
        <PropertyModal
          property={selectedProperty}
          onClose={() => setSelectedProperty(null)}
        />
      )}

      {/* Chat Bot */}
      <ChatBot />

      {/* Location Insights */}
      {showInsights && (
        <LocationInsights 
          onClose={() => setShowInsights(false)} 
          selectedLocation={aiResponse ? {
            lat: aiResponse.coordinates?.lat || 0,
            lng: aiResponse.coordinates?.lng || 0,
            query: aiResponse.query,
            response: aiResponse.response,
            relevantPropertyIds: aiResponse.relevantPropertyIds
          } : undefined}
        />
      )}
    </div>
  );
}
