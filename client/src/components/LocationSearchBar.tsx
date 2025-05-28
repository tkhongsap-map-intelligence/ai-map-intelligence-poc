import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MapPin, Search, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface LocationSearchBarProps {
  onLocationSelect: (location: {
    lat: number;
    lng: number;
    name?: string;
  }) => void;
  disabled?: boolean;
}

export default function LocationSearchBar({ onLocationSelect, disabled }: LocationSearchBarProps) {
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const handleLocationSearch = () => {
    if (!query.trim()) {
      toast({
        title: "กรุณาใส่ข้อมูลค้นหา",
        description: "ใส่พิกัด, ชื่อสถานที่, หรือข้อมูลตำบล/อำเภอ",
        variant: "destructive"
      });
      return;
    }

    setIsSearching(true);

    // Check if query contains coordinates (lat, lng format)
    const coordRegex = /(\d+\.?\d*),?\s*(\d+\.?\d*)/;
    const coordMatch = query.trim().match(coordRegex);

    if (coordMatch) {
      const lat = parseFloat(coordMatch[1]);
      const lng = parseFloat(coordMatch[2]);
      
      // Validate coordinates for Thailand area
      if (lat >= 5.0 && lat <= 21.0 && lng >= 97.0 && lng <= 106.0) {
        onLocationSelect({ lat, lng, name: `พิกัด: ${lat}, ${lng}` });
        toast({
          title: "พบตำแหน่ง",
          description: `เลื่อนแผนที่ไปยังพิกัด ${lat}, ${lng}`
        });
        setIsSearching(false);
        return;
      } else {
        toast({
          title: "พิกัดไม่ถูกต้อง",
          description: "กรุณาใส่พิกัดที่อยู่ในประเทศไทย",
          variant: "destructive"
        });
        setIsSearching(false);
        return;
      }
    }

    // Search by location name or land deed info
    searchLocationByName(query.trim());
  };

  const searchLocationByName = async (searchTerm: string) => {
    try {
      // Check against known locations from our data
      const response = await fetch('/api/properties');
      const properties = await response.json();
      
      // Search in property addresses, districts, or land deed info
      const matchedProperty = properties.find((property: any) => 
        property.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.subDistrict?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.district?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.province?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.landDeedNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.sourceFile?.toLowerCase().includes(searchTerm.toLowerCase())
      );

      if (matchedProperty) {
        const lat = parseFloat(matchedProperty.lat);
        const lng = parseFloat(matchedProperty.lng);
        
        onLocationSelect({ 
          lat, 
          lng, 
          name: matchedProperty.address || matchedProperty.name 
        });
        
        toast({
          title: "พบตำแหน่ง",
          description: `เลื่อนแผนที่ไปยัง ${matchedProperty.address || matchedProperty.name}`
        });
      } else {
        toast({
          title: "ไม่พบตำแหน่ง",
          description: "ไม่พบข้อมูลตำแหน่งที่ค้นหา กรุณาลองคำค้นหาอื่น",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error("Location search error:", error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถค้นหาตำแหน่งได้ กรุณาลองใหม่",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleLocationSearch();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-3">
      <div className="flex items-center gap-2 mb-2">
        <MapPin className="text-blue-600 h-4 w-4" />
        <span className="text-sm font-medium text-gray-700">ค้นหาตำแหน่ง</span>
      </div>
      
      <div className="flex items-center gap-2">
        <Input
          type="text"
          placeholder="พิกัด, ตำบล, อำเภอ, หรือเลขโฉนด..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          className="flex-1 text-sm"
          disabled={disabled || isSearching}
        />
        <Button
          onClick={handleLocationSearch}
          disabled={disabled || isSearching || !query.trim()}
          size="sm"
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          {isSearching ? (
            <>
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              กำลังหา...
            </>
          ) : (
            <>
              <Search className="h-3 w-3 mr-1" />
              ค้นหา
            </>
          )}
        </Button>
      </div>
      
      <div className="mt-2 text-xs text-gray-500">
        ตัวอย่าง: "13.7245, 100.5345" หรือ "สุราษฎร์ธานี" หรือ "กะเปา"
      </div>
    </div>
  );
}