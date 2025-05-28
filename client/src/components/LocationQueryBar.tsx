import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageCircle, Send, Loader2 } from "lucide-react";
import { useAISearch } from "@/hooks/useAISearch";
import { useToast } from "@/hooks/use-toast";

interface LocationQueryBarProps {
  currentLocation?: {
    lat: number;
    lng: number;
    name?: string;
  } | null;
  onAIResponse: (response: {
    query: string;
    response: string;
    relevantPropertyIds: number[];
  }) => void;
  disabled?: boolean;
}

export default function LocationQueryBar({ 
  currentLocation, 
  onAIResponse, 
  disabled 
}: LocationQueryBarProps) {
  const [query, setQuery] = useState("");
  const { mutate: searchAI, isPending } = useAISearch();
  const { toast } = useToast();

  const handleQuery = () => {
    if (!query.trim()) {
      toast({
        title: "กรุณาใส่คำถาม",
        description: "พิมพ์คำถามที่ต้องการถาม AI",
        variant: "destructive"
      });
      return;
    }

    if (!currentLocation) {
      toast({
        title: "กรุณาเลือกตำแหน่งก่อน",
        description: "ค้นหาและเลือกตำแหน่งก่อนถามคำถาม",
        variant: "destructive"
      });
      return;
    }

    // Create context-aware query with location information
    const contextQuery = `ในบริเวณพิกัด ${currentLocation.lat}, ${currentLocation.lng}${
      currentLocation.name ? ` (${currentLocation.name})` : ''
    }: ${query.trim()}`;

    searchAI(
      { query: contextQuery },
      {
        onSuccess: (data) => {
          onAIResponse({
            query: query.trim(),
            response: data.response,
            relevantPropertyIds: data.relevantPropertyIds || []
          });
          setQuery("");
          toast({
            title: "AI ตอบแล้ว",
            description: `พบข้อมูล ${data.relevantPropertyIds?.length || 0} รายการ`
          });
        },
        onError: (error) => {
          console.error("AI query error:", error);
          toast({
            title: "เกิดข้อผิดพลาด",
            description: "ไม่สามารถประมวลผลคำถามได้ กรุณาลองใหม่",
            variant: "destructive"
          });
        }
      }
    );
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleQuery();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-3">
      <div className="flex items-center gap-2 mb-2">
        <MessageCircle className="text-green-600 h-4 w-4" />
        <span className="text-sm font-medium text-gray-700">
          ถาม AI ในบริเวณนี้
        </span>
        {currentLocation && (
          <span className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
            {currentLocation.name || `${currentLocation.lat}, ${currentLocation.lng}`}
          </span>
        )}
      </div>
      
      <div className="flex items-center gap-2">
        <Input
          type="text"
          placeholder={
            currentLocation 
              ? "ถามคำถามเกี่ยวกับพื้นที่นี้..." 
              : "เลือกตำแหน่งก่อนถามคำถาม"
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          className="flex-1 text-sm"
          disabled={disabled || isPending || !currentLocation}
        />
        <Button
          onClick={handleQuery}
          disabled={disabled || isPending || !query.trim() || !currentLocation}
          size="sm"
          className="bg-green-600 hover:bg-green-700 text-white"
        >
          {isPending ? (
            <>
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              กำลังถาม...
            </>
          ) : (
            <>
              <Send className="h-3 w-3 mr-1" />
              ถาม
            </>
          )}
        </Button>
      </div>
      
      <div className="mt-2 text-xs text-gray-500">
        {currentLocation ? (
          "ตัวอย่าง: มีอสังหาอะไรบ้าง?, ราคาเฉลี่ยเท่าไหร่?, มีร้านอาหารไหม?"
        ) : (
          "กรุณาค้นหาตำแหน่งก่อนเพื่อถามคำถาม"
        )}
      </div>
    </div>
  );
}