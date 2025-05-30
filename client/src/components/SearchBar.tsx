import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Mic, Loader2 } from "lucide-react";
import { useAISearch } from "@/hooks/useAISearch";
import { useToast } from "@/hooks/use-toast";

interface SearchBarProps {
  onAIResponse: (response: {
    query: string;
    response: string;
    relevantPropertyIds: number[];
    coordinates?: { lat: number; lng: number };
  }) => void;
  onMapNavigation?: (coordinates: { lat: number; lng: number }, zoomLevel?: number) => void;
  properties?: Array<{
    id: number;
    name: string;
    lat: string;
    lng: string;
    address: string;
    type: string;
  }>;
}

export default function SearchBar({ onAIResponse, onMapNavigation, properties }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [isListening, setIsListening] = useState(false);
  const { mutate: searchAI, isPending } = useAISearch();
  const { toast } = useToast();

  // Listen for demo query events
  useEffect(() => {
    const handleDemoQuery = (event: CustomEvent) => {
      setQuery(event.detail);
      // Auto-trigger search after a brief delay for demo effect
      setTimeout(() => {
        searchAI(
          { query: event.detail },
          {
            onSuccess: (data) => {
              onAIResponse({
                query: event.detail,
                response: data.response,
                relevantPropertyIds: data.relevantPropertyIds || []
              });
              toast({
                title: "Search Complete",
                description: `Found ${data.relevantPropertyIds?.length || 0} relevant properties.`
              });
            },
            onError: (error) => {
              console.error("Search error:", error);
              toast({
                title: "Search Failed",
                description: "Unable to process your query. Please try again.",
                variant: "destructive"
              });
            }
          }
        );
      }, 500);
    };

    document.addEventListener('demoQuery', handleDemoQuery as EventListener);
    return () => {
      document.removeEventListener('demoQuery', handleDemoQuery as EventListener);
    };
  }, [searchAI, onAIResponse, toast]);

  // Function to search for location by name in properties
  const findLocationByName = (searchQuery: string) => {
    if (!properties) return null;
    
    const lowerQuery = searchQuery.toLowerCase();
    
    // Try exact name match first
    let match = properties.find(p => 
      p.name.toLowerCase().includes(lowerQuery)
    );
    
    // If no name match, try address match
    if (!match) {
      match = properties.find(p => 
        p.address.toLowerCase().includes(lowerQuery)
      );
    }
    
    // Try partial matches for common location terms
    if (!match) {
      const locationTerms = [
        { terms: ['silom', 'สีลม'], center: { lat: 13.7245, lng: 100.5345 } },
        { terms: ['sathorn', 'สาทร'], center: { lat: 13.7200, lng: 100.5300 } },
        { terms: ['bangkok', 'กรุงเทพ'], center: { lat: 13.7563, lng: 100.5018 } },
        { terms: ['sala daeng', 'ศาลาแดง'], center: { lat: 13.7286, lng: 100.5343 } },
        { terms: ['lumpini', 'ลุมพินี'], center: { lat: 13.7307, lng: 100.5418 } },
        { terms: ['chong nonsi', 'ช่องนนทรี'], center: { lat: 13.7197, lng: 100.5340 } }
      ];
      
      for (const location of locationTerms) {
        if (location.terms.some(term => lowerQuery.includes(term))) {
          return location.center;
        }
      }
    }
    
    if (match) {
      return {
        lat: parseFloat(match.lat),
        lng: parseFloat(match.lng)
      };
    }
    
    return null;
  };

  const handleSearch = () => {
    if (!query.trim()) {
      toast({
        title: "Empty Query",
        description: "Please enter a search query to get started.",
        variant: "destructive"
      });
      return;
    }

    // Check if query contains coordinates (lat, lng format)
    const coordRegex = /(\d+\.?\d*),?\s*(\d+\.?\d*)/;
    const coordMatch = query.trim().match(coordRegex);
    let coordinates: { lat: number; lng: number } | undefined;

    // Handle coordinate search
    if (coordMatch) {
      const lat = parseFloat(coordMatch[1]);
      const lng = parseFloat(coordMatch[2]);
      
      // Validate coordinates are within reasonable bounds for Thailand
      if (lat >= 5 && lat <= 21 && lng >= 97 && lng <= 106) {
        coordinates = { lat, lng };
        
        // Navigate map to coordinates immediately
        if (onMapNavigation) {
          onMapNavigation(coordinates, 15);
          toast({
            title: "Map Navigation",
            description: `Moving to coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          });
        }
      } else {
        toast({
          title: "Invalid Coordinates",
          description: "Please enter valid coordinates for Thailand region.",
          variant: "destructive"
        });
        return;
      }
    } else {
      // Handle location name search
      const foundLocation = findLocationByName(query);
      if (foundLocation) {
        coordinates = foundLocation;
        
        // Navigate map to found location
        if (onMapNavigation) {
          onMapNavigation(coordinates, 14);
          toast({
            title: "Location Found",
            description: `Moving to ${query}`,
          });
        }
      }
    }

    searchAI(
      { query: query.trim() },
      {
        onSuccess: (data) => {
          onAIResponse({
            query: query.trim(),
            response: data.response,
            relevantPropertyIds: data.relevantPropertyIds || [],
            coordinates
          });
          toast({
            title: "Search Complete",
            description: `Found ${data.relevantPropertyIds?.length || 0} relevant properties.`
          });
        },
        onError: (error) => {
          console.error("Search error:", error);
          toast({
            title: "Search Failed",
            description: "Unable to process your query. Please try again.",
            variant: "destructive"
          });
        }
      }
    );
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const toggleVoiceInput = () => {
    try {
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        toast({
          title: "Voice Input Unavailable",
          description: "Speech recognition is not supported in your browser.",
          variant: "destructive"
        });
        return;
      }

      if (isListening) {
        setIsListening(false);
        return;
      }

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        toast({
          title: "Voice Input Error",
          description: "Speech recognition is not available.",
          variant: "destructive"
        });
        return;
      }

      const recognition = new SpeechRecognition();
      
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        if (event.results && event.results[0] && event.results[0][0]) {
          const transcript = event.results[0][0].transcript;
          setQuery(transcript);
        }
        setIsListening(false);
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        console.error("Speech recognition error:", event.error);
        toast({
          title: "Voice Input Error",
          description: "Could not capture voice input. Please try again.",
          variant: "destructive"
        });
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (error) {
      setIsListening(false);
      console.error("Voice input initialization error:", error);
      toast({
        title: "Voice Input Error",
        description: "Unable to initialize voice input.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="bg-white rounded-full shadow-lg border border-gray-200 flex items-center p-2">
      <div className="flex-1 flex items-center">
        <Search className="text-gray-400 ml-4 mr-3 h-5 w-5" />
        <Input
          type="text"
          placeholder="Ask anything with AI..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          className="flex-1 border-none outline-none focus:ring-0 text-sm text-gray-700 bg-transparent shadow-none"
          disabled={isPending}
        />
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleVoiceInput}
          disabled={isPending}
          className={`p-2 text-gray-400 hover:text-primary transition-colors ${
            isListening ? 'text-red-500 animate-pulse' : ''
          }`}
        >
          <Mic className="h-5 w-5" />
        </Button>
      </div>
      <Button
        onClick={handleSearch}
        disabled={isPending || !query.trim()}
        className="bg-primary text-white px-6 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors ml-2"
      >
        {isPending ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Searching...
          </>
        ) : (
          'Search'
        )}
      </Button>
    </div>
  );
}
