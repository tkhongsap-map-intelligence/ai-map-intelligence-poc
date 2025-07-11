import { useEffect, useRef, useState } from "react";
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
  const mapRef = useRef<HTMLDivElement>(null);
  const longdoMapRef = useRef<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Function to navigate to specific coordinates
  const navigateToCoords = (coords: { lat: number; lng: number }, newZoom?: number) => {
    if (!coords || typeof coords.lat !== 'number' || typeof coords.lng !== 'number') {
      console.warn('Invalid coordinates provided to navigateToCoords:', coords);
      return;
    }
    
    // Update iframe URL for navigation
    const iframe = mapRef.current?.querySelector('iframe') as HTMLIFrameElement;
    if (iframe) {
      const params = new URLSearchParams({
        lat: coords.lat.toString(),
        lon: coords.lng.toString(),
        zoom: (newZoom || zoom).toString(),
        layer: 'T'
      });
      iframe.src = `https://map.longdo.com/?${params.toString()}`;
    }
  };

  // Pass navigation function to parent
  useEffect(() => {
    if (onNavigate) {
      onNavigate(navigateToCoords);
    }
  }, [onNavigate]);

  // Initialize Longdo Map using proper API
  useEffect(() => {
    if (!mapRef.current) return;

    // Use iframe approach with proper URL generation
    const generateMapUrl = () => {
      const params = new URLSearchParams({
        lat: center.lat.toString(),
        lon: center.lng.toString(),
        zoom: zoom.toString(),
        layer: 'T'
      });
      
      // Add markers for locations
      locations.slice(0, 10).forEach((location, index) => {
        const lat = parseFloat(location.lat);
        const lng = parseFloat(location.lng);
        
        if (!isNaN(lat) && !isNaN(lng)) {
          const markerName = encodeURIComponent(location.name.substring(0, 30));
          params.append(`pin${index + 1}`, `${lat},${lng},${markerName}`);
        }
      });
      
      return `https://map.longdo.com/?${params.toString()}`;
    };
    
    const iframe = document.createElement('iframe');
    iframe.src = generateMapUrl();
    iframe.className = 'w-full h-full border-0';
    iframe.title = 'Longdo Map';
    iframe.style.minHeight = '400px';
    
    iframe.onload = () => {
      setIsLoading(false);
    };
    
    iframe.onerror = () => {
      setError('Failed to load Longdo Map');
      setIsLoading(false);
    };
    
    if (mapRef.current) {
      mapRef.current.appendChild(iframe);
    }
    
    return () => {
      if (mapRef.current && iframe.parentNode) {
        mapRef.current.removeChild(iframe);
      }
    };
  }, [center, zoom, locations]);

  const handleOpenInLongdo = () => {
    const url = `https://map.longdo.com/?lat=${center.lat}&lon=${center.lng}&zoom=${zoom}`;
    window.open(url, '_blank');
  };

  return (
    <div className={`relative w-full h-full ${className}`}>
      {/* Map Container */}
      <div 
        ref={mapRef}
        className="w-full h-full"
        style={{ minHeight: '400px' }}
      />

      {/* Loading State */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-75">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading Longdo Map...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-50 bg-opacity-75">
          <div className="text-center p-4">
            <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-red-700 mb-2">{error}</p>
            <button 
              onClick={() => window.location.reload()}
              className="text-xs text-red-600 hover:text-red-800 underline"
            >
              Reload Page
            </button>
          </div>
        </div>
      )}

      {/* Open in Longdo Button */}
      <div className="absolute top-4 right-4 z-10">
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