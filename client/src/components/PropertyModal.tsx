import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MapPin, Building2, Home, Utensils, Calendar, Layers, Navigation, FileText, MapPinned, Hash, X } from "lucide-react";
import type { Property } from "@shared/schema";

interface PropertyModalProps {
  property: Property;
  onClose: () => void;
}

export default function PropertyModal({ property, onClose }: PropertyModalProps) {
  const [showFullDetails, setShowFullDetails] = useState(false);

  const getPropertyIcon = (type: string) => {
    switch (type) {
      case "office":
        return <Building2 className="h-5 w-5" />;
      case "residential":
        return <Home className="h-5 w-5" />;
      case "restaurant":
        return <Utensils className="h-5 w-5" />;
      case "land_deed":
        return <FileText className="h-5 w-5" />;
      default:
        return <Building2 className="h-5 w-5" />;
    }
  };

  const getPropertyTypeColor = (type: string) => {
    switch (type) {
      case "office":
        return "bg-office text-white";
      case "residential":
        return "bg-residential text-white";
      case "restaurant":
        return "bg-restaurant text-white";
      case "land_deed":
        return "bg-amber-500 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const totalValue = property.area * property.pricePerSqm;

  const getPropertyImage = (type: string) => {
    switch (type) {
      case "office":
        return "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400";
      case "residential":
        return "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400";
      case "restaurant":
        return "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400";
      default:
        return "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=400";
    }
  };

  return (
    <>
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
          <DialogHeader className="pb-4">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold text-gray-800 flex items-center space-x-3">
                {getPropertyIcon(property.type)}
                <span>{property.name}</span>
              </DialogTitle>
              <Badge className={`${getPropertyTypeColor(property.type)} capitalize`}>
                {property.type}
              </Badge>
            </div>
            <DialogDescription className="sr-only">
              Property details for {property.name}
            </DialogDescription>
          </DialogHeader>
        
          <div className="overflow-y-auto max-h-[70vh] space-y-6">
            {/* Property Image */}
            <img 
              src={getPropertyImage(property.type)}
              alt={`${property.name} - ${property.type}`}
              className="w-full h-48 object-cover rounded-lg"
            />
            
            {/* Property Info Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-medium text-gray-800 mb-3 flex items-center space-x-2">
                  {property.type === 'land_deed' ? <FileText className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                  <span>{property.type === 'land_deed' ? 'รายละเอียดที่ดิน' : 'Property Details'}</span>
                </h3>
                <div className="space-y-3 text-sm">
                  {property.type === 'land_deed' ? (
                    <>
                      {property.landDeedNumber && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 flex items-center space-x-1">
                            <Hash className="h-3 w-3" />
                            <span>เลขโฉนดที่ดิน:</span>
                          </span>
                          <span className="font-medium">{property.landDeedNumber}</span>
                        </div>
                      )}
                      {property.landArea && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">เนื้อที่:</span>
                          <span className="font-medium">{property.landArea}</span>
                        </div>
                      )}
                      {property.coordinates && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 flex items-center space-x-1">
                            <MapPinned className="h-3 w-3" />
                            <span>พิกัด:</span>
                          </span>
                          <span className="font-medium font-mono text-xs">{property.coordinates}</span>
                        </div>
                      )}
                      {property.assessedPrice && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">ราคาประเมิน:</span>
                          <span className="font-medium text-primary">{property.assessedPrice}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Area:</span>
                        <span className="font-medium">{property.area.toLocaleString()} sqm</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Price/SQM:</span>
                        <span className="font-medium text-secondary">
                          ₿{property.pricePerSqm.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Value:</span>
                        <span className="font-medium text-primary">
                          ₿{totalValue.toLocaleString()}
                        </span>
                      </div>
                      {property.floors && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 flex items-center space-x-1">
                            <Layers className="h-3 w-3" />
                            <span>Floors:</span>
                          </span>
                          <span className="font-medium">{property.floors}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
              
              <div>
                <h3 className="font-medium text-gray-800 mb-3 flex items-center space-x-2">
                  <MapPin className="h-4 w-4" />
                  <span>{property.type === 'land_deed' ? 'ข้อมูลที่ตั้ง' : 'Location Info'}</span>
                </h3>
                <div className="space-y-3 text-sm">
                  {property.type === 'land_deed' ? (
                    <>
                      {property.province && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">จังหวัด:</span>
                          <span className="font-medium">{property.province}</span>
                        </div>
                      )}
                      {property.subDistrict && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">ตำบล:</span>
                          <span className="font-medium">{property.subDistrict}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-600">พิกัด (Lat, Lng):</span>
                        <span className="font-medium font-mono text-xs">{property.lat}, {property.lng}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-600">District:</span>
                        <span className="font-medium">Sathorn</span>
                      </div>
                      {property.nearestBts && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 flex items-center space-x-1">
                            <Navigation className="h-3 w-3" />
                            <span>Nearest BTS:</span>
                          </span>
                          <span className="font-medium">
                            {property.nearestBts}
                            {property.btsDistance && ` (${property.btsDistance}m)`}
                          </span>
                        </div>
                      )}
                      {property.yearBuilt && (
                        <div className="flex justify-between">
                          <span className="text-gray-600 flex items-center space-x-1">
                            <Calendar className="h-3 w-3" />
                            <span>Year Built:</span>
                          </span>
                          <span className="font-medium">{property.yearBuilt}</span>
                        </div>
                      )}
                    </>
                  )}
                  <div className="text-xs text-gray-500 pt-1">
                    {property.address}
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Property Description */}
            <div>
              <h3 className="font-medium text-gray-800 mb-3">
                {property.type === 'land_deed' ? 'รายละเอียดเพิ่มเติม' : 'Description'}
              </h3>
              {property.type === 'land_deed' ? (
                <div className="space-y-2 text-sm text-gray-600">
                  <ul className="list-disc list-inside space-y-1">
                    {property.landDeedNumber && (
                      <li><strong>เลขโฉนดที่ดิน:</strong> {property.landDeedNumber}</li>
                    )}
                    {property.coordinates && (
                      <li><strong>พิกัดแปลง:</strong> {property.coordinates}</li>
                    )}
                    {property.landArea && (
                      <li><strong>เนื้อที่:</strong> {property.landArea}</li>
                    )}
                    {property.assessedPrice && (
                      <li><strong>ราคาประเมิน:</strong> {property.assessedPrice}</li>
                    )}
                    {property.district && (
                      <li><strong>ระวาง:</strong> {property.district}</li>
                    )}
                    {property.surveyPage && (
                      <li><strong>หน้าสำรวจ:</strong> {property.surveyPage}</li>
                    )}
                    {property.landNumber && (
                      <li><strong>เลขที่ดิน:</strong> {property.landNumber}</li>
                    )}
                    {property.sourceFile && (
                      <li><strong>แหล่งข้อมูล:</strong> {property.sourceFile}</li>
                    )}
                  </ul>
                </div>
              ) : (
                <p className="text-sm text-gray-600 leading-relaxed">
                  {property.description}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <Button 
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('View Details button clicked - setting showFullDetails to true');
                  setShowFullDetails(true);
                }}
                className="flex-1 bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                type="button"
                style={{ pointerEvents: 'auto' }}
              >
                View Full Details
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
                onClick={() => {
                  alert('ฟีเจอร์เปรียบเทียบจะพัฒนาในขั้นตอนถัดไป');
                }}
              >
                Add to Compare
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Full Details Dialog */}
      {showFullDetails && (
        <Dialog open={showFullDetails} onOpenChange={setShowFullDetails}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
            <DialogHeader className="pb-4">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-xl font-semibold text-gray-800">
                  รายละเอียดเต็มรูปแบบ - {property.name}
                </DialogTitle>
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setShowFullDetails(false)}
                  className="h-6 w-6"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <DialogDescription className="sr-only">
                Full property details for {property.name}
              </DialogDescription>
            </DialogHeader>
            
            <div className="overflow-y-auto max-h-[70vh] space-y-6">
              {property.type === 'land_deed' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* รายละเอียดที่ดิน */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-lg text-gray-800 border-b pb-2">รายละเอียดที่ดิน</h3>
                    <div className="space-y-3">
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">เลขโฉนดที่ดิน:</span>
                          <span className="font-mono text-sm bg-white px-2 py-1 rounded">
                            {property.landDeedNumber || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">หน้าสำรวจ:</span>
                          <span className="font-mono text-sm bg-white px-2 py-1 rounded">
                            {property.surveyPage || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">เลขที่ดิน:</span>
                          <span className="font-mono text-sm bg-white px-2 py-1 rounded">
                            {property.landNumber || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">ระวาง:</span>
                          <span className="font-medium bg-white px-2 py-1 rounded">
                            {property.district || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">เนื้อที่:</span>
                          <span className="font-medium text-green-600 bg-white px-2 py-1 rounded">
                            {property.landArea || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">ราคาประเมินที่ดิน:</span>
                          <span className="font-medium text-blue-600 bg-white px-2 py-1 rounded">
                            {property.assessedPrice || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-green-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">ค่าพิกัดแปลง:</span>
                          <span className="font-mono text-sm bg-white px-2 py-1 rounded">
                            {property.coordinates || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ข้อมูลที่ตั้ง */}
                  <div className="space-y-4">
                    <h3 className="font-bold text-lg text-gray-800 border-b pb-2">ข้อมูลที่ตั้ง</h3>
                    <div className="space-y-3">
                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">ตำบล:</span>
                          <span className="font-medium text-blue-700 bg-white px-2 py-1 rounded">
                            {property.subDistrict || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">อำเภอ:</span>
                          <span className="font-medium text-blue-700 bg-white px-2 py-1 rounded">
                            {property.area || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-blue-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">จังหวัด:</span>
                          <span className="font-medium text-blue-700 bg-white px-2 py-1 rounded">
                            {property.province || 'ไม่ระบุ'}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-gray-50 rounded-lg">
                        <div className="flex justify-between items-center">
                          <span className="font-medium text-gray-700">ที่อยู่:</span>
                          <span className="text-sm text-right bg-white px-2 py-1 rounded">
                            {property.address}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-green-50 rounded-lg">
                        <div className="space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-700">ละติจูด:</span>
                            <span className="font-mono text-sm text-green-700 bg-white px-2 py-1 rounded">
                              {property.lat}
                            </span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-700">ลองติจูด:</span>
                            <span className="font-mono text-sm text-green-700 bg-white px-2 py-1 rounded">
                              {property.lng}
                            </span>
                          </div>
                        </div>
                      </div>

                      {property.sourceFile && (
                        <div className="p-3 bg-yellow-50 rounded-lg">
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-700">แหล่งข้อมูล:</span>
                            <span className="text-sm font-mono text-yellow-700 bg-white px-2 py-1 rounded">
                              {property.sourceFile}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="font-bold text-lg text-gray-800">รายละเอียดอสังหาริมทรัพย์</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-medium mb-2">ข้อมูลพื้นฐาน</h4>
                      <ul className="space-y-2 text-sm">
                        <li>• พื้นที่: {property.area.toLocaleString()} ตร.ม.</li>
                        <li>• ราคาต่อตร.ม.: ฿{property.pricePerSqm.toLocaleString()}</li>
                        <li>• มูลค่ารวม: ฿{(property.area * property.pricePerSqm).toLocaleString()}</li>
                        {property.floors && <li>• จำนวนชั้น: {property.floors}</li>}
                        {property.yearBuilt && <li>• ปีที่สร้าง: {property.yearBuilt}</li>}
                      </ul>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-medium mb-2">ข้อมูลที่ตั้ง</h4>
                      <ul className="space-y-2 text-sm">
                        <li>• ที่อยู่: {property.address}</li>
                        {property.nearestBts && <li>• BTS ใกล้เคียง: {property.nearestBts}</li>}
                        {property.btsDistance && <li>• ระยะทางถึง BTS: {property.btsDistance} ม.</li>}
                      </ul>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">รายละเอียด</h4>
                    <p className="text-sm text-gray-600">{property.description}</p>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}