import { join } from "path";
import { readFile } from "fs/promises";

interface WeatherData {
  temperature: number;
  humidity: number;
  pm25: number;
  airQuality: string;
  weather: string;
  location: string;
  timestamp: string;
}

interface WeatherAPIResponse {
  status: string;
  data: WeatherData;
}

class WeatherService {
  private pythonBackendUrl: string;

  constructor() {
    // Use Python backend for weather API
    this.pythonBackendUrl = process.env.WEATHER_API_URL || "https://replit.com/t/dsteam/repls/Ai-map-intelligent#backend/weather_api.py";
  }

  async getWeatherData(lat: number, lng: number): Promise<WeatherData | null> {
    try {
      // For now, return mock data structure since we need to integrate with Python backend
      // This should be replaced with actual API call to the Python backend
      const mockData: WeatherData = {
        temperature: 32 + Math.random() * 5, // 32-37°C
        humidity: 65 + Math.random() * 20, // 65-85%
        pm25: 45 + Math.random() * 30, // 45-75 μg/m³
        airQuality: this.getAirQualityLevel(45 + Math.random() * 30),
        weather: "Partly Cloudy",
        location: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        timestamp: new Date().toISOString()
      };

      return mockData;
    } catch (error) {
      console.error("Weather API error:", error);
      return null;
    }
  }

  private getAirQualityLevel(pm25: number): string {
    if (pm25 <= 25) return "ดี";
    if (pm25 <= 37) return "ปานกลาง";
    if (pm25 <= 50) return "เริ่มมีผลกระทบต่อสุขภาพ";
    if (pm25 <= 75) return "มีผลกระทบต่อสุขภาพ";
    return "มีผลกระทบต่อสุขภาพอย่างมาก";
  }

  async getMultipleLocationWeather(coordinates: Array<{lat: number, lng: number}>): Promise<WeatherData[]> {
    const weatherData: WeatherData[] = [];
    
    for (const coord of coordinates) {
      const data = await this.getWeatherData(coord.lat, coord.lng);
      if (data) {
        weatherData.push(data);
      }
    }
    
    return weatherData;
  }
}

export const weatherService = new WeatherService();