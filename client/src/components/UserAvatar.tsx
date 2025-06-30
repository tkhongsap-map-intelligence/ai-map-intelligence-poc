import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, Settings, LogOut, MapPin, BarChart3 } from "lucide-react";

interface UserAvatarProps {
  onShowAnalytics?: () => void;
  className?: string;
}

export default function UserAvatar({ onShowAnalytics, className = "" }: UserAvatarProps) {
  const [user] = useState({
    name: "ผู้ใช้งาน",
    email: "user@example.com",
    avatar: undefined // Can be set to an image URL
  });

  return (
    <div className={`fixed bottom-6 right-6 z-[1000] ${className}`}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="relative h-12 w-12 rounded-full bg-white shadow-lg border-2 border-primary/20 hover:border-primary/40 transition-all duration-200"
          >
            <Avatar className="h-10 w-10">
              <AvatarImage src={user.avatar} alt={user.name} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {user.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent 
          className="w-56 bg-white/95 backdrop-blur-sm border shadow-xl" 
          align="end" 
          forceMount
        >
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{user.name}</p>
              <p className="text-xs leading-none text-muted-foreground">
                {user.email}
              </p>
            </div>
          </DropdownMenuLabel>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem className="cursor-pointer">
            <User className="mr-2 h-4 w-4" />
            <span>โปรไฟล์</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem className="cursor-pointer">
            <Settings className="mr-2 h-4 w-4" />
            <span>การตั้งค่า</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem 
            className="cursor-pointer"
            onClick={onShowAnalytics}
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            <span>รายงานข้อมูล</span>
          </DropdownMenuItem>
          
          <DropdownMenuItem className="cursor-pointer">
            <MapPin className="mr-2 h-4 w-4" />
            <span>ตำแหน่งที่บันทึกไว้</span>
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem className="cursor-pointer text-red-600 focus:text-red-600">
            <LogOut className="mr-2 h-4 w-4" />
            <span>ออกจากระบบ</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}