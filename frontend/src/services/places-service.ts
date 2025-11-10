import { Location } from '../types';

interface PlaceSearchResult {
  place_id: string;
  formatted_address: string;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  name: string;
  types: string[];
}

class PlacesService {
  private readonly API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';


  /**
   * Search for places using query string
   */
  async searchPlaces(query: string): Promise<Location[]> {
    try {
      // If no query, return empty results
      if (!query || query.length < 2) {
        return [];
      }

      const normalizedQuery = query.toLowerCase().trim();
      
      // Use Google Places API for all search results
      console.log(`🔍 Searching Google Places API for: "${query}"`);
      const apiResults = await this.searchPlacesAPI(query);
      
      console.log(`✅ Found ${apiResults.length} Google Places results`);
      return apiResults.slice(0, 8);
      
    } catch (error) {
      console.error('Places search failed:', error);
      return [];
    }
  }


  /**
   * Search places using backend API (which can use Google Places)
   */
  private async searchPlacesAPI(query: string): Promise<Location[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/places/search?q=${encodeURIComponent(query)}&region=th`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Places API error: ${response.status}`);
      }

      const data = await response.json();
      console.log('🔍 Frontend received API response:', data);
      
      // Fix response structure - backend returns data.data.results, not data.results
      if (data.success && data.data && data.data.results) {
        const results = await Promise.all(
          data.data.results.map(async (result: PlaceSearchResult) => {
            // Get real coordinates using place details if place_id exists
            if (result.place_id) {
              try {
                const details = await this.getPlaceDetails(result.place_id);
                if (details) {
                  return {
                    lat: details.lat,
                    lng: details.lng,
                    address: result.formatted_address || result.name,
                    placeId: result.place_id,
                  };
                }
              } catch (error) {
                console.warn('Failed to get place details for', result.place_id, error);
              }
            }
            
            // Skip places without valid coordinates
            console.warn('No place_id or coordinates for:', result.name || result.formatted_address);
            return null;
          })
        );
        
        const validResults = results.filter(r => r !== null) as Location[];
        console.log(`✅ Frontend processed ${validResults.length} API results with real coordinates`);
        return validResults;
      }
      
      console.warn('⚠️ Unexpected API response structure:', data);
      return [];
    } catch (error) {
      console.error('API places search error:', error);
      return [];
    }
  }


  /**
   * Get place details by place ID
   */
  async getPlaceDetails(placeId: string): Promise<Location | null> {
    try {
      // Get place details from Google Places API
      const response = await fetch(`${this.API_BASE_URL}/places/details/${placeId}`);
      
      if (!response.ok) {
        throw new Error(`Place details API error: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success && data.data && data.data.result) {
        const result = data.data.result;
        return {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
          address: result.formatted_address,
          placeId: result.place_id,
        };
      }
      
      return null;
    } catch (error) {
      console.error('Get place details error:', error);
      return null;
    }
  }
}

// Create singleton instance
export const placesService = new PlacesService();

export default placesService;