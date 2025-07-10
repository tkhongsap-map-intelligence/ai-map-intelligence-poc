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
            <div className="flex items-center space-x-3">
              {/* Map Pin Logo SVG */}
              <div className="w-8 h-8 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-6 h-6">
                  <defs>
                    <linearGradient id="mapGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#dc2626" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"
                    fill="url(#mapGradient)"
                  />
                  <circle cx="12" cy="10" r="3" fill="white" />
                  {/* Map base */}
                  <rect x="2" y="18" width="20" height="3" rx="1" fill="#22c55e" opacity="0.8" />
                  <rect x="4" y="19" width="16" height="1" fill="#fbbf24" opacity="0.8" />
                  <rect x="6" y="20" width="12" height="1" fill="#60a5fa" opacity="0.8" />
                </svg>
              </div>
              <h1 className="text-lg font-semibold text-gray-800">AI Map Intelligent</h1>
            </div>

            {/* Right Side - Additional Logo */}
            <div className="flex items-center space-x-4">
              {/* AI Brain Logo */}
              <div className="w-8 h-8 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-6 h-6">
                  <defs>
                    <linearGradient id="brainGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="50%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#8b5cf6" />
                    </linearGradient>
                  </defs>
                  {/* Brain shape */}
                  <path
                    d="M12 2C8.5 2 6 4.5 6 8c0 1.5.5 2.9 1.3 4C6.5 13 6 14.5 6 16c0 3.5 2.5 6 6 6s6-2.5 6-6c0-1.5-.5-3-1.3-4C17.5 10.9 18 9.5 18 8c0-3.5-2.5-6-6-6z"
                    fill="url(#brainGradient)"
                    opacity="0.8"
                  />
                  {/* Neural connections */}
                  <circle cx="9" cy="8" r="1" fill="white" />
                  <circle cx="15" cy="8" r="1" fill="white" />
                  <circle cx="12" cy="12" r="1" fill="white" />
                  <circle cx="9" cy="16" r="1" fill="white" />
                  <circle cx="15" cy="16" r="1" fill="white" />
                  {/* Connection lines */}
                  <path d="M9 8 L12 12 L15 8 M9 16 L12 12 L15 16" stroke="white" strokeWidth="0.5" fill="none" />
                </svg>
              </div>

              {/* Tech Logo */}
              <div className="w-8 h-8 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-6 h-6">
                  <defs>
                    <linearGradient id="techGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#10b981" />
                      <stop offset="100%" stopColor="#059669" />
                    </linearGradient>
                  </defs>
                  {/* Gear/Tech icon */}
                  <path
                    d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    fill="url(#techGradient)"
                    opacity="0.8"
                  />
                  <circle cx="12" cy="12" r="3" fill="white" />
                  <circle cx="12" cy="12" r="1.5" fill="url(#techGradient)" />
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
