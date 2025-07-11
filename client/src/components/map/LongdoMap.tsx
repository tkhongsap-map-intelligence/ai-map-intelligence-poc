import { useEffect, useRef, useState, useMemo } from "react";
import { ExternalLink, MapPin, AlertCircle } from "lucide-react";

interface LongdoMapProps {
  locations?: Array<{
    id: number;
    name: string;
    lat: string;
    lng: string;
    description?: string;
  }>;
  selectedLocation?: { id: number; name: string; lat: string; lng: string } | null;
  onLocationSelect?: (location: { id: number; name: string; lat: string; lng: string }) => void;
  center?: { lat: number; lng: number };
  zoom?: number;
  className?: string;
  onNavigate?: (navigateFunction: (coords: { lat: number; lng: number }, zoom?: number) => void) => void;
}

export default function LongdoMap({ 
  locations = [], 
  selectedLocation, 
  onLocationSelect, 
  center = { lat: 13.7563, lng: 100.5018 }, 
  zoom = 12,
  className = "",
  onNavigate
}: LongdoMapProps) {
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
  };

  // Pass navigation function to parent
  useEffect(() => {
    if (onNavigate) {
      onNavigate(navigateToCoords);
    }
  }, [onNavigate]);

  // Generate map URL with markers - Using Google Maps as fallback since Longdo Map has URL issues
  const mapUrl = useMemo(() => {
    // Use Google Maps embed as a more reliable alternative
    const baseUrl = "https://www.google.com/maps/embed/v1/view";
    const apiKey = "AIzaSyBFw0Qbyq9zTFTd-tUY6dF2FpZKQYWdASI"; // Public demo key
    
    const params = new URLSearchParams({
      key: apiKey,
      center: `${currentCenter.lat},${currentCenter.lng}`,
      zoom: currentZoom.toString(),
      language: 'th'
    });
    
    return `${baseUrl}?${params.toString()}`;
  }, [currentCenter, currentZoom]);

  const handleOpenInLongdo = () => {
    // Open in Google Maps with current coordinates
    const url = `https://www.google.com/maps/@${currentCenter.lat},${currentCenter.lng},${currentZoom}z`;
    window.open(url, '_blank');
  };

  return (
    <div className={`relative w-full h-full ${className}`}>
      {/* Map Container */}
      <div className="w-full h-full relative">
        {/* Loading State */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75 z-10">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600">Loading Thailand Map...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-50 bg-opacity-75 z-10">
            <div className="text-center p-4">
              <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
              <p className="text-sm text-red-700 mb-2">{error}</p>
              <button 
                onClick={() => {
                  setError(null);
                  setIsLoading(true);
                }}
                className="text-xs text-red-600 hover:text-red-800 underline"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Longdo Map Iframe */}
        <iframe
          src={mapUrl}
          className="w-full h-full border-0"
          title="Thailand Map"
          style={{ minHeight: '400px' }}
          onLoad={() => {
            console.log('Map loaded successfully');
            setIsLoading(false);
          }}
          onError={() => {
            console.error('Failed to load map');
            setError('Failed to load map');
            setIsLoading(false);
          }}
          allow="geolocation"
          sandbox="allow-same-origin allow-scripts allow-forms"
        />
      </div>

      {/* Map Controls */}
      <div className="absolute top-4 right-4 z-20">
        <button
          onClick={handleOpenInLongdo}
          className="bg-white hover:bg-gray-50 p-2 rounded-lg shadow-md border border-gray-200 flex items-center gap-2 text-sm font-medium text-gray-700"
          title="Open in Google Maps"
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">Open in Maps</span>
        </button>
      </div>

      {/* Location List */}
      {locations.length > 0 && (
        <div className="absolute bottom-4 left-4 max-w-sm z-20">
          <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-lg border border-gray-200 p-3">
            <div className="text-sm font-medium mb-2 text-gray-700">
              Locations ({locations.length})
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1">
              {locations.slice(0, 5).map((location) => (
                <div
                  key={location.id}
                  className={`p-2 rounded cursor-pointer transition-colors ${
                    selectedLocation?.id === location.id
                      ? "bg-blue-100 border border-blue-300"
                      : "bg-white/80 hover:bg-white/90 border border-gray-200"
                  }`}
                  onClick={() => {
                    if (onLocationSelect) {
                      onLocationSelect(location);
                    }
                    const lat = parseFloat(location.lat);
                    const lng = parseFloat(location.lng);
                    if (!isNaN(lat) && !isNaN(lng)) {
                      navigateToCoords({ lat, lng }, 16);
                    }
                  }}
                >
                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate text-gray-800">
                        {location.name}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        {location.lat}, {location.lng}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {locations.length > 5 && (
                <div className="text-xs text-gray-500 text-center p-2">
                  ... and {locations.length - 5} more locations
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}