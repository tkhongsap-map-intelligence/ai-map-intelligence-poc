import { AzureOpenAI } from "openai";

interface ConversationHistory {
  id: string;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
  }>;
  createdAt: Date;
  lastUpdated: Date;
  previousResponseId?: string; // For chaining responses together
}

class ChatService {
  private client: AzureOpenAI | null = null;
  private conversations: Map<string, ConversationHistory> = new Map();
  private isConfigured: boolean = false;

  constructor() {
    // Initialize Azure OpenAI client only if credentials are available
    const apiKey = process.env.AZURE_OPENAI_API_KEY;
    const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
    
    if (apiKey && endpoint) {
      this.client = new AzureOpenAI({
        apiKey,
        endpoint,
        apiVersion: "2025-01-01-preview", // Back to stable API version
      });
      this.isConfigured = true;
    } else {
      console.warn('Azure OpenAI credentials not found. Chat functionality will be limited.');
      this.isConfigured = false;
    }
  }

  private generateConversationId(): string {
    return `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getSystemPrompt(): string {
    return `คุณเป็นผู้ช่วย AI สำหรับแผนที่อัจฉริยะที่เน้นข้อมูลอสังหาริมทรัพย์ในย่านสาทร กรุงเทพฯ

ความสามารถหลัก:
1. ค้นหาและแนะนำอสังหาริมทรัพย์ (สำนักงาน, ที่อยู่อาศัย, ร้านอาหาร, ที่ดิน)
2. วิเคราะห์ตำแหน่งและข้อมูลเชิงพื้นที่
3. ให้ข้อมูลการเข้าถึงและการคมนาคม
4. ตอบคำถามเกี่ยวกับพื้นที่และข้อมูลตลาด

หลักการตอบคำถาม:
- ตอบตรงประเด็นและเป็นประโยชน์
- ใช้ข้อมูลจากฐานข้อมูลที่มีอยู่
- เน้นความถูกต้องและความชัดเจน
- ตอบเป็นภาษาไทยหรือภาษาอังกฤษตามภาษาของคำถาม
- เตรียมพร้อมสำหรับการรองรับ RAG ในอนาคต

นี่คือการสนทนาแบบทั่วไป ส่วนการค้นหาข้อมูลเฉพาะจะใช้ฟังก์ชันค้นหาแยกต่างหาก`;
  }

  async createChatResponse(userMessage: string, conversationId?: string): Promise<{
    response: string;
    conversationId: string;
  }> {
    try {
      let conversation: ConversationHistory;
      
      if (conversationId && conversationId.trim() !== "" && this.conversations.has(conversationId)) {
        conversation = this.conversations.get(conversationId)!;
        console.log(`[ChatService] ✅ Using existing conversation: ${conversationId} with ${conversation.messages.length} messages`);
      } else {
        // Create new conversation
        const newConversationId = this.generateConversationId();
        conversation = {
          id: newConversationId,
          messages: [],
          createdAt: new Date(),
          lastUpdated: new Date()
        };
        this.conversations.set(newConversationId, conversation);
        console.log(`[ChatService] 🆕 Created new conversation: ${newConversationId} (requested: ${conversationId})`);
      }

      // Add user message to conversation
      conversation.messages.push({
        role: 'user',
        content: userMessage,
        timestamp: new Date()
      });

      let assistantResponse: string;

      if (!this.isConfigured || !this.client) {
        // Fallback response when API keys are not available
        assistantResponse = "I'm sorry, but the AI chat service is not currently configured. Please contact the administrator to set up the Azure OpenAI API keys. In the meantime, you can still use the property search and filtering features of the application.";
      } else {
        // Prepare messages for Azure OpenAI chat completions with conversation history
        const messages = [
          { role: 'system' as const, content: this.getSystemPrompt() },
          // Include conversation history excluding the current user message (it will be added by the API)
          ...conversation.messages.map(msg => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content
          }))
        ];

        // Create response using chat completions with conversation chaining
        const openaiResponse = await this.client.chat.completions.create({
          model: "gpt-4.1-mini",
          messages: messages,
          temperature: 0.7,
          max_tokens: 1000,
          // Use conversation ID as user identifier for better chaining
          user: conversation.id,
        });

        assistantResponse = openaiResponse.choices[0]?.message?.content || "I'm sorry, I couldn't generate a response.";
        
        // Store response ID for chaining if available
        if (openaiResponse.id) {
          conversation.previousResponseId = openaiResponse.id;
        }
      }

      // Add assistant response to conversation
      conversation.messages.push({
        role: 'assistant',
        content: assistantResponse,
        timestamp: new Date()
      });

      conversation.lastUpdated = new Date();

      // Clean up old conversations (keep only last 100 messages per conversation)
      if (conversation.messages.length > 100) {
        conversation.messages = conversation.messages.slice(-100);
      }

      return {
        response: assistantResponse,
        conversationId: conversation.id
      };
    } catch (error) {
      console.error('Azure OpenAI API error:', error);
      throw new Error('Failed to generate AI response');
    }
  }

  // Clean up old conversations (called periodically)
  cleanupOldConversations() {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    for (const [id, conversation] of this.conversations.entries()) {
      if (conversation.lastUpdated < oneHourAgo) {
        this.conversations.delete(id);
      }
    }
  }

  getConversationHistory(conversationId: string): ConversationHistory | undefined {
    return this.conversations.get(conversationId);
  }

  deleteConversation(conversationId: string): boolean {
    return this.conversations.delete(conversationId);
  }

  getActiveConversationsCount(): number {
    return this.conversations.size;
  }
}

export const chatService = new ChatService();

// Clean up old conversations every hour
setInterval(() => {
  chatService.cleanupOldConversations();
}, 60 * 60 * 1000);