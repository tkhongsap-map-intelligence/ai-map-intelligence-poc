interface LongdoMapConfig {
  apiKey: string;
  isConfigured: boolean;
}

class LongdoService {
  private config: LongdoMapConfig;

  constructor() {
    this.config = {
      apiKey: process.env.LONGDO_API_KEY || '',
      isConfigured: !!process.env.LONGDO_API_KEY
    };
  }

  isConfigured(): boolean {
    return this.config.isConfigured;
  }

  getMapUrl(lat: number, lng: number, zoom: number = 12): string {
    if (!this.config.isConfigured) {
      // Fallback to basic Longdo Map URL without API key
      return `https://map.longdo.com/?lat=${lat}&lon=${lng}&zoom=${zoom}`;
    }

    const params = new URLSearchParams({
      lat: lat.toString(),
      lon: lng.toString(),
      zoom: zoom.toString(),
      layer: 'T',
      key: this.config.apiKey
    });

    return `https://map.longdo.com/?${params.toString()}`;
  }

  getEmbedUrl(lat: number, lng: number, zoom: number = 12, locations: Array<{lat: string, lng: string, name: string}> = []): string {
    if (!this.config.isConfigured) {
      // Fallback to basic embed URL
      return `https://map.longdo.com/?lat=${lat}&lon=${lng}&zoom=${zoom}`;
    }

    const params = new URLSearchParams({
      lat: lat.toString(),
      lon: lng.toString(),
      zoom: zoom.toString(),
      layer: 'T',
      key: this.config.apiKey
    });

    // Add markers for locations
    locations.slice(0, 8).forEach((location, index) => {
      const locLat = parseFloat(location.lat);
      const locLng = parseFloat(location.lng);
      
      if (!isNaN(locLat) && !isNaN(locLng)) {
        const markerName = encodeURIComponent(location.name.substring(0, 25));
        params.append(`pin${index + 1}`, `${locLat},${locLng},${markerName}`);
      }
    });

    return `https://map.longdo.com/?${params.toString()}`;
  }

  async getApiInfo(): Promise<{configured: boolean, message: string}> {
    if (!this.config.isConfigured) {
      return {
        configured: false,
        message: "Longdo Map API key not configured. Using basic map functionality."
      };
    }

    return {
      configured: true,
      message: "Longdo Map API configured successfully."
    };
  }
}

export const longdoService = new LongdoService();