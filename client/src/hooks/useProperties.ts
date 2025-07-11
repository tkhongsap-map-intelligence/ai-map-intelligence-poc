import { useQuery } from "@tanstack/react-query";
import type { Property } from "@shared/schema";
import { getApiUrl, API_ENDPOINTS } from "@/config/api";

export function useProperties() {
  return useQuery<Property[]>({
    queryKey: [getApiUrl(API_ENDPOINTS.PROPERTIES)],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useProperty(id: number) {
  return useQuery<Property>({
    queryKey: [getApiUrl(API_ENDPOINTS.PROPERTIES), id],
    enabled: !!id,
  });
}
