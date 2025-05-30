import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Property } from "@shared/schema";
import { getPropertyIcon } from "@/lib/mapUtils";

interface LeafletMapProps {
  properties: Property[];
  onPropertySelect: (property: Property) => void;
  highlightedProperties?: number[];
  centerCoords?: { lat: number; lng: number };
  zoomToFit?: boolean;
  onMapReady?: (navigateFunction: (coords: { lat: number; lng: number }, zoom?: number) => void) => void;
}

export default function LeafletMap({ 
  properties, 
  onPropertySelect, 
  highlightedProperties = [],
  centerCoords,
  zoomToFit = false,
  onMapReady
}: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    // Initialize map centered on Sathorn district
    const map = L.map(mapRef.current).setView([13.7210, 100.5340], 15);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const currentMarkers = markersRef.current;

    // Clear existing markers
    currentMarkers.forEach(marker => {
      map.removeLayer(marker);
    });
    currentMarkers.clear();

    // Add new markers
    properties.forEach(property => {
      const lat = parseFloat(property.lat);
      const lng = parseFloat(property.lng);
      
      if (isNaN(lat) || isNaN(lng)) return;

      const isHighlighted = highlightedProperties.includes(property.id);
      const icon = getPropertyIcon(property.type, isHighlighted);
      
      const marker = L.marker([lat, lng], { icon }).addTo(map);

      // Create popup content
      const popupContent = `
        <div class="p-3 min-w-[220px]">
          <h3 class="font-semibold text-gray-800 mb-1 text-sm">${property.name}</h3>
          <p class="text-xs text-gray-600 capitalize mb-2">${property.type} • ${property.area.toLocaleString()} sqm</p>
          <p class="text-sm font-medium text-secondary mb-2">₿${property.pricePerSqm.toLocaleString()}/sqm</p>
          <p class="text-xs text-gray-600 mb-3 line-clamp-2">${property.description}</p>
          <button 
            class="w-full bg-primary text-white px-3 py-1.5 rounded text-xs hover:bg-blue-700 transition-colors font-medium"
            onclick="event.stopPropagation(); window.showDetailedPopup(${property.id}, ${property.lat}, ${property.lng})"
          >
            View Details
          </button>
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 250,
        className: 'custom-popup'
      });

      // Remove the direct click handler that was causing conflict
      // The popup will handle the interaction now

      currentMarkers.set(property.id, marker);
    });

    // Make property selection available globally for popup buttons
    (window as any).selectProperty = (id: number) => {
      const property = properties.find(p => p.id === id);
      if (property) {
        onPropertySelect(property);
      }
    };

    // Function to show detailed land deed popup
    (window as any).showDetailedPopup = (id: number, lat: number, lng: number) => {
      const property = properties.find(p => p.id === id);
      if (!property || property.type !== 'land_deed') return;

      const detailContent = `
        <div style="max-width: 400px; max-height: 500px; overflow-y: auto; padding: 15px; font-family: Arial, sans-serif;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px;">
            <h3 style="margin: 0; color: #1f2937; font-size: 16px; font-weight: bold;">รายละเอียดที่ดิน</h3>
            <button onclick="window.closeDetailPopup()" style="background: #ef4444; color: white; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 14px;">×</button>
          </div>
          
          <div style="display: grid; gap: 12px;">
            <div style="background: #f9fafb; padding: 10px; border-radius: 6px; border-left: 4px solid #3b82f6;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">เลขโฉนดที่ดิน:</span>
                <span style="color: #1f2937; font-family: monospace; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.landDeedNumber || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #f9fafb; padding: 10px; border-radius: 6px; border-left: 4px solid #10b981;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">หน้าสำรวจ:</span>
                <span style="color: #1f2937; font-family: monospace; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.surveyPage || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #f9fafb; padding: 10px; border-radius: 6px; border-left: 4px solid #8b5cf6;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">เลขที่ดิน:</span>
                <span style="color: #1f2937; font-family: monospace; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.landNumber || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #f9fafb; padding: 10px; border-radius: 6px; border-left: 4px solid #f59e0b;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">ระวาง:</span>
                <span style="color: #1f2937; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.district || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #e0f2fe; padding: 10px; border-radius: 6px; border-left: 4px solid #0ea5e9;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">ตำบล:</span>
                <span style="color: #0369a1; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.subDistrict || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #e0f2fe; padding: 10px; border-radius: 6px; border-left: 4px solid #0ea5e9;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">อำเภอ:</span>
                <span style="color: #0369a1; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.area || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #e0f2fe; padding: 10px; border-radius: 6px; border-left: 4px solid #0ea5e9;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">จังหวัด:</span>
                <span style="color: #0369a1; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">${property.province || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #22c55e;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">เนื้อที่:</span>
                <span style="color: #15803d; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${property.landArea || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #eff6ff; padding: 10px; border-radius: 6px; border-left: 4px solid #3b82f6;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">ราคาประเมินที่ดิน:</span>
                <span style="color: #1d4ed8; background: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 600;">${property.assessedPrice || 'ไม่ระบุ'}</span>
              </div>
            </div>
            
            <div style="background: #f0fdf4; padding: 10px; border-radius: 6px; border-left: 4px solid #22c55e;">
              <div style="margin-bottom: 8px;">
                <span style="font-weight: 600; color: #374151;">ค่าพิกัดแปลง:</span>
              </div>
              <div style="background: white; padding: 8px; border-radius: 4px; font-family: monospace; font-size: 11px; color: #15803d; word-break: break-all;">${property.coordinates || 'ไม่ระบุ'}</div>
            </div>
            
            <div style="background: #fef3c7; padding: 10px; border-radius: 6px; border-left: 4px solid #f59e0b; margin-top: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600; color: #374151;">ละติจูด:</span>
                <span style="color: #92400e; font-family: monospace; background: white; padding: 4px 8px; border-radius: 4px; font-size: 11px;">${lat}</span>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
                <span style="font-weight: 600; color: #374151;">ลองติจูด:</span>
                <span style="color: #92400e; font-family: monospace; background: white; padding: 4px 8px; border-radius: 4px; font-size: 11px;">${lng}</span>
              </div>
            </div>
          </div>
        </div>
      `;

      const detailPopup = L.popup({
        maxWidth: 450,
        maxHeight: 550,
        className: 'detailed-land-popup'
      })
      .setLatLng([lat, lng])
      .setContent(detailContent)
      .openOn(mapInstanceRef.current!);
    };

    // Function to close the detailed popup
    (window as any).closeDetailPopup = () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.closePopup();
      }
    };



  }, [properties, onPropertySelect, highlightedProperties]);

  // Pass navigation function to parent when map is ready
  useEffect(() => {
    if (onMapReady && mapInstanceRef.current) {
      const navigateToLocation = (coords: { lat: number; lng: number }, zoom: number = 14) => {
        if (mapInstanceRef.current && coords && coords.lat && coords.lng) {
          mapInstanceRef.current.flyTo([coords.lat, coords.lng], zoom, {
            duration: 1.5,
            easeLinearity: 0.25
          });
        }
      };
      onMapReady(navigateToLocation);
    }
  }, [onMapReady]);

  // Update marker styles when highlighted properties change
  useEffect(() => {
    const currentMarkers = markersRef.current;
    
    properties.forEach(property => {
      const marker = currentMarkers.get(property.id);
      if (marker) {
        const isHighlighted = highlightedProperties.includes(property.id);
        const icon = getPropertyIcon(property.type, isHighlighted);
        marker.setIcon(icon);
      }
    });
  }, [highlightedProperties, properties]);

  // Handle map centering and zooming based on search results
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // If specific coordinates are provided, center on them
    if (centerCoords) {
      map.setView([centerCoords.lat, centerCoords.lng], 16);
      return;
    }

    // If we should zoom to fit highlighted properties
    if (zoomToFit && highlightedProperties.length > 0) {
      const highlightedPropertyList = properties.filter(p => 
        highlightedProperties.includes(p.id)
      );

      if (highlightedPropertyList.length > 0) {
        const bounds = L.latLngBounds(
          highlightedPropertyList.map(p => [parseFloat(p.lat), parseFloat(p.lng)])
        );

        // If only one property, center with appropriate zoom
        if (highlightedPropertyList.length === 1) {
          const property = highlightedPropertyList[0];
          map.setView([parseFloat(property.lat), parseFloat(property.lng)], 17);
        } else {
          // If multiple properties, fit bounds with padding
          map.fitBounds(bounds, { padding: [20, 20] });
        }
      }
    }
  }, [centerCoords, zoomToFit, highlightedProperties, properties]);

  return (
    <div 
      ref={mapRef} 
      className="map-container w-full h-full bg-gray-100"
    />
  );
}
