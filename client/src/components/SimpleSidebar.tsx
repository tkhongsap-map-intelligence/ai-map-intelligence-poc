import SearchBar from "@/components/SearchBar";
import AIResponsePanel from "@/components/AIResponsePanel";
import type { Property } from "@shared/schema";
import { MapPin } from "lucide-react";

interface SimpleSidebarProps {
  properties: Property[];
  aiResponse?: {
    query: string;
    response: string;
    relevantPropertyIds: number[];
  } | null;
  onCloseAIResponse?: () => void;
  onAIResponse: (response: {
    query: string;
    response: string;
    relevantPropertyIds: number[];
    coordinates?: { lat: number; lng: number };
  }) => void;
  onMapNavigation?: (coords: { lat: number; lng: number }, zoom?: number) => void;
}

export default function SimpleSidebar({
  properties,
  aiResponse,
  onCloseAIResponse,
  onAIResponse,
  onMapNavigation
}: SimpleSidebarProps) {
  return (
    <div className="w-80 h-full bg-white border-r border-gray-200 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-blue-600" />
          <h3 className="font-semibold text-gray-900">แผนที่อัจฉริยะ</h3>
        </div>
        <p className="text-sm text-gray-500 mt-1">ค้นหาและสำรวจอสังหาริมทรัพย์</p>
      </div>

      {/* Search Bar */}
      <div className="p-4 border-b border-gray-100">
        <SearchBar
          onAIResponse={onAIResponse}
          onMapNavigation={onMapNavigation}
          properties={properties}
        />
      </div>

      {/* AI Response */}
      {aiResponse && (
        <div className="flex-1 overflow-y-auto">
          <AIResponsePanel
            query={aiResponse.query}
            response={aiResponse.response}
            onClose={onCloseAIResponse || (() => {})}
          />
        </div>
      )}

      {/* Empty State */}
      {!aiResponse && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <MapPin className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h4 className="text-gray-500 font-medium mb-2">เริ่มต้นการค้นหา</h4>
            <p className="text-sm text-gray-400 max-w-xs">
              ใช้แถบค้นหาด้านบนเพื่อค้นหาข้อมูลอสังหาริมทรัพย์ด้วย AI
            </p>
          </div>
        </div>
      )}
    </div>
  );
}