import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { AISearchRequest } from "@shared/schema";
import { getApiUrl, API_ENDPOINTS } from "@/config/api";

interface AISearchResponse {
  response: string;
  relevantPropertyIds: number[];
  summary?: {
    count: number;
    averagePrice: number;
    priceRange: { min: number; max: number };
  };
}

export function useAISearch() {
  return useMutation<AISearchResponse, Error, AISearchRequest>({
    mutationFn: async (data: AISearchRequest) => {
      const response = await apiRequest("POST", getApiUrl(API_ENDPOINTS.SEARCH), data);
      return await response.json();
    },
  });
}
