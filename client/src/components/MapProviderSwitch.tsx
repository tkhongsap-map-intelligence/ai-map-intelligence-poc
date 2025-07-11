import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Map, Globe, Navigation } from "lucide-react";

export type MapProvider = "openstreetmap" | "longdo";

interface MapProviderSwitchProps {
  currentProvider: MapProvider;
  onProviderChange: (provider: MapProvider) => void;
  className?: string;
}

export default function MapProviderSwitch({ 
  currentProvider, 
  onProviderChange, 
  className = "" 
}: MapProviderSwitchProps) {
  const [isOpen, setIsOpen] = useState(false);

  const providers = [
    {
      id: "openstreetmap" as MapProvider,
      name: "OpenStreetMap",
      description: "Free world map",
      icon: <Globe className="h-4 w-4" />,
      color: "bg-green-500",
      badge: "Free"
    },
    {
      id: "longdo" as MapProvider,
      name: "Longdo Map",
      description: "Thailand focused map",
      icon: <Navigation className="h-4 w-4" />,
      color: "bg-blue-500",
      badge: "Local"
    }
  ];

  const currentProviderData = providers.find(p => p.id === currentProvider);

  return (
    <div className={`relative ${className}`}>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-white/90 backdrop-blur-sm hover:bg-white/95"
      >
        {currentProviderData?.icon}
        <span className="hidden sm:inline">{currentProviderData?.name}</span>
        <Badge variant="secondary" className="text-xs">
          {currentProviderData?.badge}
        </Badge>
      </Button>

      {isOpen && (
        <Card className="absolute top-full left-0 mt-2 w-64 z-50 shadow-lg">
          <CardContent className="p-3">
            <div className="text-sm font-medium mb-2">เลือกผู้ให้บริการแผนที่</div>
            <div className="space-y-2">
              {providers.map((provider) => (
                <div
                  key={provider.id}
                  className={`p-2 rounded-lg border cursor-pointer transition-all ${
                    currentProvider === provider.id
                      ? "border-primary bg-primary/10"
                      : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                  }`}
                  onClick={() => {
                    onProviderChange(provider.id);
                    setIsOpen(false);
                  }}
                >
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${provider.color}`} />
                    <div className="flex-1">
                      <div className="font-medium text-sm">{provider.name}</div>
                      <div className="text-xs text-gray-600">{provider.description}</div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {provider.badge}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}