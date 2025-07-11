// API Configuration
export const API_CONFIG = {
  // Use Python backend on port 5000 (default)
  BASE_URL: import.meta.env.PROD ? '/api' : 'http://localhost:5000/api',
  PYTHON_BASE_URL: import.meta.env.PROD ? '/api' : 'http://localhost:5000/api', // Python backend (same as main)
  TIMEOUT: 30000,
} as const;

// API endpoints
export const API_ENDPOINTS = {
  PROPERTIES: '/properties',
  PROPERTIES_FILTER: '/properties/filter',
  SEARCH: '/search',
  CHAT: '/chat',
  ANALYTICS: '/analytics',
} as const;

// Helper to get full API URL
export const getApiUrl = (endpoint: string, usePythonBackend = false) => {
  // Always use Python backend now
  const baseUrl = API_CONFIG.BASE_URL;
  return `${baseUrl}${endpoint}`;
};