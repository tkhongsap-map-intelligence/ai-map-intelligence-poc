import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Minimize2, Send, MessageCircle, Bot, Expand, X, Briefcase, Zap, Star } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface ChatBotProps {
  className?: string;
}

export default function ChatBot({ className = "" }: ChatBotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "สวัสดีครับ! ผมเป็นผู้ช่วย AI สำหรับแผนที่อัจฉริยะ มีอะไรให้ช่วยไหมครับ?",
      isUser: false,
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('th-TH', { 
      hour: '2-digit', 
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: inputMessage,
      isUser: true,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await apiRequest(
        "POST",
        "/api/chat",
        {
          message: inputMessage,
          conversationId: conversationId
        }
      );

      if (response.ok) {
        const data = await response.json();
        
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: data.response,
          isUser: false,
          timestamp: new Date()
        };

        setMessages(prev => [...prev, assistantMessage]);
        
        // Store conversation ID for context
        if (data.conversationId) {
          setConversationId(data.conversationId);
        }
      } else {
        throw new Error("Failed to get response from AI");
      }
    } catch (error) {
      console.error("Chat error:", error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className={`fixed bottom-20 right-6 z-[1000] ${className}`}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="mb-4"
          >
            <Card className="w-96 h-[500px] bg-white shadow-2xl border-0 rounded-xl overflow-hidden flex flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-lg font-semibold">AI Property Analysis</CardTitle>
                    <p className="text-sm text-blue-100">Bangkok Real Estate Intelligence</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleChat}
                    className="h-8 w-8 text-white hover:bg-white/20"
                  >
                    <Expand className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleChat}
                    className="h-8 w-8 text-white hover:bg-white/20"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              
              <CardContent className="p-0 flex flex-col h-[432px]">
                {/* Status Bar */}
                <div className="px-4 py-2 bg-gray-50 border-b flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="text-xs text-gray-600">0 Properties</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Zap className="h-3 w-3 text-blue-500" />
                      <span className="text-xs text-blue-600">AI Powered</span>
                    </div>
                  </div>
                </div>

                <ScrollArea className="flex-1 px-4 py-4" ref={scrollAreaRef}>
                  <div className="space-y-4">
                    {messages.map((message, index) => (
                      <div key={message.id} className="space-y-2">
                        {message.isUser ? (
                          <div className="flex justify-end">
                            <div className="max-w-[80%] bg-blue-500 text-white p-3 rounded-2xl rounded-br-md">
                              <div className="flex items-start space-x-2">
                                <div className="flex-1">
                                  <div className="text-xs text-blue-100 mb-1 flex items-center">
                                    <span className="font-medium">YOUR QUERY</span>
                                  </div>
                                  <p className="text-sm leading-relaxed">"{message.text}"</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex justify-start">
                            <div className="max-w-[85%] bg-gray-100 text-gray-800 p-4 rounded-2xl rounded-bl-md">
                              <div className="flex items-start space-x-2">
                                <Bot className="h-4 w-4 text-gray-600 mt-1 flex-shrink-0" />
                                <div className="flex-1">
                                  <div className="text-xs text-gray-500 mb-2 flex items-center">
                                    <span className="font-medium">AI ANALYSIS</span>
                                  </div>
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.text}</p>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {!message.isUser && index === messages.length - 1 && (
                          <div className="flex justify-start">
                            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 max-w-[85%]">
                              <div className="flex items-center space-x-2">
                                <div className="flex space-x-1">
                                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                  <Star className="h-4 w-4 text-yellow-500 fill-current" />
                                </div>
                                <span className="text-xs text-blue-600 font-medium">ครอบคลุม</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                    
                    {isLoading && (
                      <div className="flex justify-start">
                        <div className="bg-gray-100 p-4 rounded-2xl rounded-bl-md max-w-[85%]">
                          <div className="flex items-start space-x-2">
                            <Bot className="h-4 w-4 text-gray-600 mt-1" />
                            <div className="flex-1">
                              <div className="text-xs text-gray-500 mb-2">AI ANALYSIS</div>
                              <div className="flex space-x-1">
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
                
                <div className="px-4 py-4 border-t bg-white mt-auto">
                  <div className="flex space-x-2">
                    <Input
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="ถามเกี่ยวกับอสังหาริมทรัพย์..."
                      className="flex-1 text-sm border-gray-300 focus:border-blue-500 focus:ring-blue-500 rounded-xl"
                      disabled={isLoading}
                    />
                    <Button
                      onClick={sendMessage}
                      disabled={isLoading || !inputMessage.trim()}
                      size="icon"
                      className="bg-blue-500 hover:bg-blue-600 rounded-xl"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Chat Toggle Button */}
      <Button
        onClick={toggleChat}
        className="h-16 w-16 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 shadow-lg hover:shadow-xl border-0 hover:from-blue-600 hover:to-blue-700 transition-all duration-200 transform hover:scale-105"
        variant="default"
      >
        <div className="relative">
          <MessageCircle className="h-7 w-7 text-white" />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
        </div>
      </Button>
    </div>
  );
}