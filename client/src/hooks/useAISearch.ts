import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { AISearchRequest } from "@shared/schema";

interface AISearchResponse {
  response: string;
  relevantPropertyIds: number[];
  coordinates?: { lat: number; lng: number };
  summary?: {
    count: number;
    averagePrice: number;
    priceRange: { min: number; max: number };
  };
}

export function useAISearch() {
  return useMutation<AISearchResponse, Error, AISearchRequest>({
    mutationFn: async (data: AISearchRequest) => {
      // Try AI search first
      try {
        const response = await apiRequest("POST", "/api/search", data);
        if (response.ok) {
          return await response.json();
        }
        // If AI search fails, fall back to simple search
        throw new Error("AI search failed");
      } catch (error) {
        console.log("AI search failed, trying simple search...");
        // Fallback to simple search
        const fallbackResponse = await apiRequest("POST", "/api/simple-search", data);
        if (fallbackResponse.ok) {
          const result = await fallbackResponse.json();
          return {
            response: result.response,
            relevantPropertyIds: result.relevantPropertyIds || [],
            coordinates: result.coordinates,
            summary: result.summary
          };
        }
        throw error;
      }
    },
  });
}
