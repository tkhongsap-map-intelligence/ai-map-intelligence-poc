import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, MapPin, Building, TrendingUp, Navigation, Clock, DollarSign } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Property } from "@shared/schema";

interface LocationInsightsProps {
  onClose: () => void;
  selectedLocation?: {
    lat: number;
    lng: number;
    query: string;
    response: string;
    relevantPropertyIds: number[];
  };
}

interface LocationData {
  nearbyProperties: Property[];
  areaAnalysis: {
    averagePrice: number;
    priceRange: { min: number; max: number };
    totalProperties: number;
    propertyTypes: Record<string, number>;
    transportation: {
      nearestBts: string[];
      averageDistance: number;
    };
  };
  recommendations: {
    bestValue: Property[];
    premium: Property[];
    nearby: Property[];
  };
}

export default function LocationInsights({ onClose, selectedLocation }: LocationInsightsProps) {
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const { data: allProperties } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
  });

  useEffect(() => {
    if (!selectedLocation || !allProperties) return;

    // คำนวณข้อมูลเชิงลึกจากพิกัดที่เลือก
    const analyzeLocation = () => {
      const { lat, lng, relevantPropertyIds } = selectedLocation;
      
      // หา properties ที่เกี่ยวข้อง
      const relevantProperties = allProperties.filter(p => 
        relevantPropertyIds.includes(p.id)
      );

      // คำนวณระยะทางสำหรับ properties ใกล้เคียง
      const nearbyProperties = allProperties.map(p => {
        const distance = Math.sqrt(
          Math.pow((parseFloat(p.lat) - lat) * 111320, 2) + 
          Math.pow((parseFloat(p.lng) - lng) * 111320 * Math.cos(lat * Math.PI / 180), 2)
        );
        return { ...p, distance };
      })
      .filter(p => p.distance <= 2000) // ในรัศมี 2km
      .sort((a, b) => a.distance - b.distance);

      // วิเคราะห์ข้อมูลพื้นที่
      const areaAnalysis = {
        averagePrice: relevantProperties.reduce((sum, p) => sum + p.pricePerSqm, 0) / relevantProperties.length || 0,
        priceRange: {
          min: Math.min(...relevantProperties.map(p => p.pricePerSqm)),
          max: Math.max(...relevantProperties.map(p => p.pricePerSqm))
        },
        totalProperties: relevantProperties.length,
        propertyTypes: relevantProperties.reduce((acc, p) => {
          acc[p.type] = (acc[p.type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        transportation: {
          nearestBts: [...new Set(relevantProperties.map(p => p.nearestBts).filter(Boolean))],
          averageDistance: relevantProperties.reduce((sum, p) => sum + (p.btsDistance || 0), 0) / relevantProperties.length || 0
        }
      };

      // จัดกลุ่มคำแนะนำ
      const recommendations = {
        bestValue: relevantProperties
          .sort((a, b) => (a.pricePerSqm / a.area) - (b.pricePerSqm / b.area))
          .slice(0, 3),
        premium: relevantProperties
          .sort((a, b) => b.pricePerSqm - a.pricePerSqm)
          .slice(0, 3),
        nearby: nearbyProperties.slice(0, 5)
      };

      setLocationData({
        nearbyProperties: nearbyProperties.slice(0, 10),
        areaAnalysis,
        recommendations
      });
      setIsLoading(false);
    };

    analyzeLocation();
  }, [selectedLocation, allProperties]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price);
  };

  const formatDistance = (distance: number) => {
    if (distance < 1000) return `${Math.round(distance)} ม.`;
    return `${(distance / 1000).toFixed(1)} กม.`;
  };

  if (isLoading) {
    return (
      <>
        <div className="fixed inset-0 bg-black/50 z-[1001]" style={{ pointerEvents: 'none' }} />
        <div className="fixed inset-0 flex items-center justify-center z-[1002]" style={{ pointerEvents: 'none' }}>
          <Card className="w-full max-w-4xl max-h-[90vh] m-4" style={{ pointerEvents: 'auto' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                  <p className="text-gray-600">กำลังวิเคราะห์ข้อมูลพื้นที่...</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  if (!locationData || !selectedLocation) {
    return (
      <>
        <div className="fixed inset-0 bg-black/50 z-[1001]" style={{ pointerEvents: 'none' }} />
        <div className="fixed inset-0 flex items-center justify-center z-[1002]" style={{ pointerEvents: 'none' }}>
          <Card className="w-full max-w-4xl max-h-[90vh] m-4" style={{ pointerEvents: 'auto' }}>
            <CardContent className="p-6">
              <div className="flex items-center justify-center h-64">
                <p className="text-gray-600">ไม่พบข้อมูลสำหรับตำแหน่งนี้</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      {/* Backdrop that doesn't block map interactions */}
      <div 
        className="fixed inset-0 bg-black/50 z-[1001]" 
        style={{ pointerEvents: 'none' }}
      />
      {/* Modal content */}
      <div className="fixed inset-0 flex items-center justify-center z-[1002]" style={{ pointerEvents: 'none' }}>
        <Card className="w-full max-w-4xl max-h-[90vh] m-4 flex flex-col" style={{ pointerEvents: 'auto' }}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            ข้อมูลเชิงลึกของพื้นที่
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="flex-1 overflow-y-auto p-6">
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">คำถามที่สอบถาม</h3>
            <p className="text-gray-700 bg-gray-50 p-3 rounded-lg">"{selectedLocation.query}"</p>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">ภาพรวม</TabsTrigger>
              <TabsTrigger value="properties">อสังหาริมทรัพย์</TabsTrigger>
              <TabsTrigger value="transport">การคมนาคม</TabsTrigger>
              <TabsTrigger value="comparison">เปรียบเทียบ</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Building className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium">จำนวนอสังหาริมทรัพย์</span>
                    </div>
                    <p className="text-2xl font-bold">{locationData.areaAnalysis.totalProperties}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="h-4 w-4 text-green-600" />
                      <span className="text-sm font-medium">ราคาเฉลี่ย</span>
                    </div>
                    <p className="text-2xl font-bold">{formatPrice(locationData.areaAnalysis.averagePrice)}/ตร.ม.</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Navigation className="h-4 w-4 text-purple-600" />
                      <span className="text-sm font-medium">ระยะทางเฉลี่ย BTS</span>
                    </div>
                    <p className="text-2xl font-bold">{formatDistance(locationData.areaAnalysis.transportation.averageDistance)}</p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-3">ประเภทอสังหาริมทรัพย์ในพื้นที่</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(locationData.areaAnalysis.propertyTypes).map(([type, count]) => (
                      <Badge key={type} variant="secondary" className="text-sm">
                        {type === 'office' ? 'สำนักงาน' : 
                         type === 'residential' ? 'ที่อยู่อาศัย' : 
                         type === 'restaurant' ? 'ร้านอาหาร' : type}: {count}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="properties" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">คุณค่าดีที่สุด</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {locationData.recommendations.bestValue.map((property) => (
                      <div key={property.id} className="border rounded-lg p-3">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-semibold">{property.name}</h5>
                          <Badge variant="outline" className="text-xs">
                            {property.type === 'office' ? 'สำนักงาน' : 
                             property.type === 'residential' ? 'ที่อยู่อาศัย' : 
                             property.type === 'restaurant' ? 'ร้านอาหาร' : property.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{property.address}</p>
                        <div className="flex justify-between text-sm">
                          <span>{formatPrice(property.pricePerSqm)}/ตร.ม.</span>
                          <span>{property.area} ตร.ม.</span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Premium Properties</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {locationData.recommendations.premium.map((property) => (
                      <div key={property.id} className="border rounded-lg p-3">
                        <div className="flex justify-between items-start mb-2">
                          <h5 className="font-semibold">{property.name}</h5>
                          <Badge variant="outline" className="text-xs">
                            {property.type === 'office' ? 'สำนักงาน' : 
                             property.type === 'residential' ? 'ที่อยู่อาศัย' : 
                             property.type === 'restaurant' ? 'ร้านอาหาร' : property.type}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600 mb-1">{property.address}</p>
                        <div className="flex justify-between text-sm">
                          <span>{formatPrice(property.pricePerSqm)}/ตร.ม.</span>
                          <span>{property.area} ตร.ม.</span>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="transport" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">การเข้าถึงการคมนาคม</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">สถานี BTS ใกล้เคียง</h4>
                      <div className="flex flex-wrap gap-2">
                        {locationData.areaAnalysis.transportation.nearestBts.map((station) => (
                          <Badge key={station} variant="secondary">
                            {station}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2">อสังหาริมทรัพย์ใกล้เคียง</h4>
                      <div className="space-y-2">
                        {locationData.recommendations.nearby.map((property) => (
                          <div key={property.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <div>
                              <span className="font-medium">{property.name}</span>
                              <span className="text-sm text-gray-600 ml-2">
                                ({property.type === 'office' ? 'สำนักงาน' : 
                                  property.type === 'residential' ? 'ที่อยู่อาศัย' : 
                                  property.type === 'restaurant' ? 'ร้านอาหาร' : property.type})
                              </span>
                            </div>
                            <span className="text-sm text-gray-600">
                              {formatDistance(property.distance)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="comparison" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">การเปรียบเทียบราคา</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="text-sm font-medium">ราคาต่ำสุด</span>
                        <p className="text-lg font-bold text-green-600">
                          {formatPrice(locationData.areaAnalysis.priceRange.min)}/ตร.ม.
                        </p>
                      </div>
                      <div>
                        <span className="text-sm font-medium">ราคาสูงสุด</span>
                        <p className="text-lg font-bold text-red-600">
                          {formatPrice(locationData.areaAnalysis.priceRange.max)}/ตร.ม.
                        </p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold mb-3">คำตอบจาก AI</h4>
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {selectedLocation.response}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
        </Card>
      </div>
    </>
  );
}