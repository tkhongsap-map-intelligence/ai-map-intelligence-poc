import { useEffect, useRef, useState, useMemo } from "react";
import { MapPin, ExternalLink, AlertCircle } from "lucide-react";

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
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentCenter, setCurrentCenter] = useState(center);
  const [currentZoom, setCurrentZoom] = useState(zoom);
  const [mapUrl, setMapUrl] = useState<string>('');

  // Fetch map URL from backend
  useEffect(() => {
    const fetchMapUrl = async () => {
      try {
        const params = new URLSearchParams({
          lat: currentCenter.lat.toString(),
          lng: currentCenter.lng.toString(),
          zoom: currentZoom.toString()
        });
        
        // Add locations if available
        if (locations.length > 0) {
          const locationsData = locations.slice(0, 8).map(location => ({
            lat: location.lat,
            lng: location.lng,
            name: location.name
          }));
          params.append('locations', JSON.stringify(locationsData));
        }
        
        const response = await fetch(`/api/longdo/map-url?${params.toString()}`);
        if (response.ok) {
          const data = await response.json();
          setMapUrl(data.url);
        } else {
          throw new Error('Failed to fetch map URL');
        }
      } catch (err) {
        console.error('Failed to fetch map URL:', err);
        // Fallback to basic Longdo map
        setMapUrl(`https://map.longdo.com/?lat=${currentCenter.lat}&lon=${currentCenter.lng}&zoom=${currentZoom}`);
      }
    };
    
    fetchMapUrl();
  }, [currentCenter, currentZoom, locations]);

  // Navigation function
  const navigateToCoords = (coords: { lat: number; lng: number }, newZoom?: number) => {
    if (coords && typeof coords.lat === 'number' && typeof coords.lng === 'number' && 
        !isNaN(coords.lat) && !isNaN(coords.lng)) {
      setCurrentCenter(coords);
      if (newZoom && typeof newZoom === 'number' && newZoom > 0) {
        setCurrentZoom(newZoom);
      }
      console.log('Navigated to coordinates:', coords);
    } else {
      console.warn('Invalid coordinates provided to navigateToCoords:', coords);
    }
  };

  // Expose navigation function to parent
  useEffect(() => {
    if (onNavigate) {
      onNavigate(navigateToCoords);
    }
  }, [onNavigate]);

  const handleOpenInLongdo = () => {
    const url = `https://map.longdo.com/?lat=${currentCenter.lat}&lon=${currentCenter.lng}&zoom=${currentZoom}`;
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
              <p className="text-sm text-gray-600">Loading Longdo Map...</p>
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
        {mapUrl && (
          <iframe
            src={mapUrl}
            className="w-full h-full border-0"
            title="Longdo Map"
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
        )}
      </div>

      {/* Map Controls */}
      <div className="absolute top-4 right-4 z-20">
        <button
          onClick={handleOpenInLongdo}
          className="bg-white hover:bg-gray-50 p-2 rounded-lg shadow-md border border-gray-200 flex items-center gap-2 text-sm font-medium text-gray-700"
          title="Open in Longdo Map"
        >
          <ExternalLink className="h-4 w-4" />
          <span className="hidden sm:inline">Open in Longdo</span>
        </button>
      </div>
    </div>
  );
}