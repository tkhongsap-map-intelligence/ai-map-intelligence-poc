import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { X, MapPin, Search, MessageSquare } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import ChatBot from "@/components/ChatBot";

interface Location {
  id: number;
  name: string;
  lat: string;
  lng: string;
  description?: string;
  type: string;
  address: string;
}

interface SimpleSidebarProps {
  properties: Location[];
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
  const [activeTab, setActiveTab] = useState<'search' | 'chat'>('search');

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="h-5 w-5 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-900">AI Map Intelligent</h1>
        </div>
        
        {/* Tab Navigation */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('search')}
            className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'search'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Search className="h-4 w-4 mx-auto mb-1" />
            Search
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex-1 py-2 px-3 text-sm font-medium rounded-md transition-colors ${
              activeTab === 'chat'
                ? 'bg-white text-blue-600 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MessageSquare className="h-4 w-4 mx-auto mb-1" />
            Chat
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'search' && (
          <div className="p-4 h-full">
            <SearchBar
              onAIResponse={onAIResponse}
              onMapNavigation={onMapNavigation}
              properties={properties}
            />
            
            {/* AI Response */}
            {aiResponse && (
              <div className="mt-4">
                <Card className="border-blue-200 bg-blue-50">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold text-blue-900">AI Response</h3>
                      {onCloseAIResponse && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={onCloseAIResponse}
                          className="h-6 w-6 p-0 text-blue-600"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    <p className="text-sm text-blue-800 mb-2">
                      <strong>Query:</strong> {aiResponse.query}
                    </p>
                    <p className="text-sm text-blue-700 leading-relaxed">
                      {aiResponse.response}
                    </p>
                    {aiResponse.relevantPropertyIds.length > 0 && (
                      <div className="mt-2">
                        <Badge variant="secondary" className="text-xs">
                          {aiResponse.relevantPropertyIds.length} relevant locations found
                        </Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="h-full">
            <ChatBot className="h-full" />
          </div>
        )}
      </div>
    </div>
  );
}