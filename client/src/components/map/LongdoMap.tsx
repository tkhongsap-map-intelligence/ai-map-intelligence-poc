import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, ExternalLink, Loader2 } from "lucide-react";
import type { Property } from "@shared/schema";

interface LongdoMapProps {
  properties: Property[];
  selectedProperty?: Property | null;
  onPropertySelect?: (property: Property) => void;
  center?: { lat: number; lng: number };
  zoom?: number;
  onNavigate?: (navigate: (coords: { lat: number; lng: number }, zoom?: number) => void) => void;
  className?: string;
}

export default function LongdoMap({
  properties = [],
  selectedProperty,
  onPropertySelect,
  center = { lat: 13.7563, lng: 100.5018 },
  zoom = 13,
  onNavigate,
  className = ""
}: LongdoMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [currentCenter, setCurrentCenter] = useState(center);
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Function to navigate to specific coordinates
  const navigateToCoords = (coords: { lat: number; lng: number }, newZoom?: number) => {
    if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
      console.warn('Invalid coordinates provided to navigateToCoords:', coords);
      return;
    }
    
    setCurrentCenter(coords);
    if (newZoom) {
      setCurrentZoom(newZoom);
    }
    
    // Update the iframe src to navigate
    const iframe = mapRef.current?.querySelector('iframe') as HTMLIFrameElement;
    if (iframe) {
      const newSrc = generateLongdoMapUrl(coords, newZoom || currentZoom);
      iframe.src = newSrc;
    }
  };

  // Expose navigate function to parent
  useEffect(() => {
    if (onNavigate) {
      onNavigate(navigateToCoords);
    }
  }, [onNavigate]);

  const generateLongdoMapUrl = (coords: { lat: number; lng: number }, zoomLevel: number) => {
    const baseUrl = "https://map.longdo.com/";
    const params = new URLSearchParams({
      lat: coords?.lat?.toString() || "13.7563",
      lon: coords?.lng?.toString() || "100.5018",
      zoom: zoomLevel.toString(),
      layer: "T"
    });

    // Add markers for properties (limited to prevent URL length issues)
    if (properties.length > 0) {
      properties.slice(0, 8).forEach((property, index) => {
        const markerName = encodeURIComponent(property.name.substring(0, 20));
        params.append(`pin${index + 1}`, `${property.lat},${property.lng},${markerName}`);
      });
    }

    return `${baseUrl}?${params.toString()}`;
  };

  const handlePropertyClick = (property: Property) => {
    if (onPropertySelect) {
      onPropertySelect(property);
    }
    
    const lat = parseFloat(property.lat);
    const lng = parseFloat(property.lng);
    
    if (!isNaN(lat) && !isNaN(lng)) {
      navigateToCoords({ lat, lng }, 16);
    }
  };

  const handleOpenInLongdo = () => {
    const url = generateLongdoMapUrl(currentCenter || { lat: 13.7563, lng: 100.5018 }, currentZoom);
    window.open(url, '_blank');
  };

  const mapUrl = generateLongdoMapUrl(currentCenter || { lat: 13.7563, lng: 100.5018 }, currentZoom);

  return (
    <div className={`relative w-full h-full ${className}`}>
      {/* Map Container */}
      <div ref={mapRef} className="w-full h-full relative">
        {isLoading && (
          <div className="absolute inset-0 bg-gray-100 flex items-center justify-center z-10">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-500" />
              <p className="text-sm text-gray-600">Loading Longdo Map...</p>
            </div>
          </div>
        )}
        
        {error && (
          <div className="absolute inset-0 bg-red-50 flex items-center justify-center z-10">
            <div className="text-center">
              <p className="text-red-600 mb-2">{error}</p>
              <Button variant="outline" onClick={() => setError(null)}>
                Retry
              </Button>
            </div>
          </div>
        )}

        <iframe
          src={mapUrl}
          className="w-full h-full border-0"
          title="Longdo Map"
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setError("Failed to load Longdo Map");
            setIsLoading(false);
          }}
          allow="geolocation"
        />
      </div>

      {/* Map Controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-20">
        <Button
          size="sm"
          onClick={handleOpenInLongdo}
          className="bg-blue-500 hover:bg-blue-600 text-white shadow-lg"
        >
          <ExternalLink className="h-4 w-4 mr-1" />
          Open in Longdo
        </Button>

        <Card className="bg-white/90 backdrop-blur-sm">
          <CardContent className="p-2">
            <div className="flex items-center gap-2 text-sm">
              <Navigation className="h-4 w-4 text-blue-500" />
              <span className="font-medium">Longdo Map</span>
              <Badge variant="secondary" className="text-xs">
                Thailand
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Property List Overlay */}
      {properties.length > 0 && (
        <div className="absolute bottom-4 left-4 max-w-sm z-20">
          <Card className="bg-white/90 backdrop-blur-sm">
            <CardContent className="p-3">
              <div className="text-sm font-medium mb-2">
                Properties ({properties.length})
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {properties.slice(0, 10).map((property) => (
                  <div
                    key={property.id}
                    className={`p-2 rounded cursor-pointer transition-colors ${
                      selectedProperty?.id === property.id
                        ? "bg-blue-100 border border-blue-300"
                        : "bg-white/80 hover:bg-white/90 border border-gray-200"
                    }`}
                    onClick={() => handlePropertyClick(property)}
                  >
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 text-blue-500 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">
                          {property.name}
                        </div>
                        <div className="text-xs text-gray-600 truncate">
                          {property.address}
                        </div>
                        <div className="text-xs text-gray-500">
                          {property.type} • ฿{property.pricePerSqm.toLocaleString()}/m²
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                {properties.length > 10 && (
                  <div className="text-xs text-gray-500 text-center p-2">
                    ... and {properties.length - 10} more properties
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}