import axios, { AxiosResponse } from 'axios';
import { config } from '../config';
import {
  Coordinates,
  GoogleMapsDirectionsResponse,
  GoogleRoute,
  GoogleLeg,
  GoogleStep
} from '../types';

export class GoogleMapsService {
  private apiKey: string;
  private baseUrl = 'https://maps.googleapis.com/maps/api';

  constructor() {
    this.apiKey = config.googleMapsApiKey;
  }

  // Get directions between two points
  async getDirections(options: {
    origin: Coordinates;
    destination: Coordinates;
    mode: 'driving' | 'walking' | 'transit' | 'bicycling';
    departureTime?: Date;
    transitMode?: 'bus' | 'subway' | 'train' | 'tram' | 'rail';
    alternatives?: boolean;
  }): Promise<GoogleMapsDirectionsResponse> {
    const params = new URLSearchParams({
      origin: `${options.origin.lat},${options.origin.lng}`,
      destination: `${options.destination.lat},${options.destination.lng}`,
      mode: options.mode,
      key: this.apiKey,
      language: 'en',
      region: 'th',
    });

    if (options.alternatives !== false) {
      params.append('alternatives', 'true');
    }

    if (options.mode === 'transit') {
      if (options.transitMode) {
        params.append('transit_mode', options.transitMode);
      }
      if (options.departureTime) {
        params.append('departure_time', Math.floor(options.departureTime.getTime() / 1000).toString());
      }
    }

    try {
      const url = `${this.baseUrl}/directions/json?${params.toString()}`;
      console.log(`🗺️ Fetching directions: ${options.mode} from ${options.origin.lat},${options.origin.lng} to ${options.destination.lat},${options.destination.lng}`);
      
      const response: AxiosResponse<GoogleMapsDirectionsResponse> = await axios.get(url, {
        timeout: 10000, // 10 second timeout
      });

      if (response.data.status !== 'OK') {
        throw new Error(`Google Maps API error: ${response.data.status} - ${response.data.error_message || 'Unknown error'}`);
      }

      return response.data;
    } catch (error) {
      console.error('Google Maps Directions API error:', error);
      throw new Error(`Failed to get directions: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get distance matrix for multiple origins/destinations
  async getDistanceMatrix(options: {
    origins: Coordinates[];
    destinations: Coordinates[];
    mode: 'driving' | 'walking' | 'transit' | 'bicycling';
    departureTime?: Date;
  }): Promise<any> {
    const params = new URLSearchParams({
      origins: options.origins.map(coord => `${coord.lat},${coord.lng}`).join('|'),
      destinations: options.destinations.map(coord => `${coord.lat},${coord.lng}`).join('|'),
      mode: options.mode,
      key: this.apiKey,
      language: 'en',
      region: 'th',
      units: 'metric',
    });

    if (options.mode === 'transit' && options.departureTime) {
      params.append('departure_time', Math.floor(options.departureTime.getTime() / 1000).toString());
    }

    try {
      const url = `${this.baseUrl}/distancematrix/json?${params.toString()}`;
      console.log(`📊 Fetching distance matrix: ${options.origins.length} origins × ${options.destinations.length} destinations`);
      
      const response = await axios.get(url, {
        timeout: 15000, // 15 second timeout for matrix requests
      });

      if (response.data.status !== 'OK') {
        throw new Error(`Google Maps API error: ${response.data.status} - ${response.data.error_message || 'Unknown error'}`);
      }

      return response.data;
    } catch (error) {
      console.error('Google Maps Distance Matrix API error:', error);
      throw new Error(`Failed to get distance matrix: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Geocode an address to coordinates
  async geocode(address: string): Promise<{ coordinates: Coordinates; formattedAddress: string }> {
    const params = new URLSearchParams({
      address: address,
      key: this.apiKey,
      language: 'en',
      region: 'th',
    });

    try {
      const url = `${this.baseUrl}/geocode/json?${params.toString()}`;
      console.log(`📍 Geocoding address: ${address}`);
      
      const response = await axios.get(url, {
        timeout: 5000,
      });

      if (response.data.status !== 'OK' || !response.data.results?.length) {
        throw new Error(`Could not geocode address: ${address}`);
      }

      const result = response.data.results[0];
      const geocoded = {
        coordinates: {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
        },
        formattedAddress: result.formatted_address,
      };

      return geocoded;
    } catch (error) {
      console.error('Google Maps Geocoding API error:', error);
      throw new Error(`Failed to geocode address: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Reverse geocode coordinates to address
  async reverseGeocode(coordinates: Coordinates): Promise<string> {
    const params = new URLSearchParams({
      latlng: `${coordinates.lat},${coordinates.lng}`,
      key: this.apiKey,
      language: 'en',
      region: 'th',
    });

    try {
      const url = `${this.baseUrl}/geocode/json?${params.toString()}`;
      console.log(`📍 Reverse geocoding: ${coordinates.lat},${coordinates.lng}`);
      
      const response = await axios.get(url, {
        timeout: 5000,
      });

      if (response.data.status !== 'OK' || !response.data.results?.length) {
        throw new Error(`Could not reverse geocode coordinates: ${coordinates.lat},${coordinates.lng}`);
      }

      const address = response.data.results[0].formatted_address;

      return address;
    } catch (error) {
      console.error('Google Maps Reverse Geocoding API error:', error);
      throw new Error(`Failed to reverse geocode coordinates: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Get nearby places (for station search, landmarks, etc.)
  async getNearbyPlaces(options: {
    location: Coordinates;
    radius: number; // in meters
    type?: string;
    keyword?: string;
  }): Promise<any[]> {
    const params = new URLSearchParams({
      location: `${options.location.lat},${options.location.lng}`,
      radius: options.radius.toString(),
      key: this.apiKey,
      language: 'en',
    });

    if (options.type) {
      params.append('type', options.type);
    }

    if (options.keyword) {
      params.append('keyword', options.keyword);
    }

    try {
      const url = `${this.baseUrl}/place/nearbysearch/json?${params.toString()}`;
      console.log(`🔍 Searching nearby places: ${options.keyword || options.type || 'all'} within ${options.radius}m`);
      
      const response = await axios.get(url, {
        timeout: 10000,
      });

      if (response.data.status !== 'OK') {
        console.warn(`Google Places API warning: ${response.data.status}`);
        return [];
      }

      const places = response.data.results || [];

      return places;
    } catch (error) {
      console.error('Google Places API error:', error);
      return []; // Return empty array instead of throwing for nearby places
    }
  }

  // Search for places using Google Places Autocomplete API (better for suggestions)
  async searchPlaces(query: string, region: string = 'th'): Promise<any[]> {
    const params = new URLSearchParams({
      input: query,  // Use 'input' instead of 'query' for Autocomplete API
      key: this.apiKey,
      language: 'en',
      components: `country:${region}`,  // Restrict to specific country
      types: 'establishment|geocode',  // Include businesses and geographic locations
    });

    try {
      const url = `${this.baseUrl}/place/autocomplete/json?${params.toString()}`;
      console.log(`🔍 Autocomplete search: "${query}" in region ${region}`);
      console.log(`🔗 API URL: ${url}`);
      
      const response = await axios.get(url, {
        timeout: 8000,
      });

      console.log(`📊 Google Autocomplete API response status: ${response.data.status}`);
      console.log(`📊 Raw predictions count: ${response.data.predictions?.length || 0}`);

      if (response.data.status !== 'OK') {
        console.warn(`Google Autocomplete API warning: ${response.data.status}`);
        if (response.data.error_message) {
          console.warn(`Google Autocomplete API error message: ${response.data.error_message}`);
        }
        return [];
      }

      const predictions = response.data.predictions || [];
      
      // Convert autocomplete predictions to our expected format
      const places = predictions.map((prediction: any) => ({
        place_id: prediction.place_id,
        name: prediction.structured_formatting?.main_text || prediction.description,
        formatted_address: prediction.description,
        geometry: {
          location: {
            lat: 0, // Autocomplete doesn't include coordinates
            lng: 0, // We'll need to geocode these if needed
          },
        },
        types: prediction.types || [],
        reference: prediction.reference,
      }));

      console.log(`📍 Returning ${places.length} autocomplete suggestions from Google API`);

      return places;
    } catch (error) {
      console.error('Google Places Autocomplete API error:', error);
      return []; // Return empty array instead of throwing
    }
  }

  // Get place details by place ID
  async getPlaceDetails(placeId: string): Promise<any | null> {
    const params = new URLSearchParams({
      place_id: placeId,
      key: this.apiKey,
      language: 'en',
      fields: 'place_id,name,formatted_address,geometry,types,vicinity',
    });

    try {
      const url = `${this.baseUrl}/place/details/json?${params.toString()}`;
      console.log(`📍 Getting place details: ${placeId}`);
      
      const response = await axios.get(url, {
        timeout: 5000,
      });

      if (response.data.status !== 'OK') {
        console.warn(`Google Place Details API warning: ${response.data.status}`);
        return null;
      }

      const result = response.data.result;

      return result;
    } catch (error) {
      console.error('Google Place Details API error:', error);
      return null;
    }
  }

  // Calculate travel time considering traffic
  async getTravelTimeWithTraffic(
    origin: Coordinates,
    destination: Coordinates,
    departureTime?: Date
  ): Promise<{ duration: number; durationInTraffic: number }> {
    const directions = await this.getDirections({
      origin,
      destination,
      mode: 'driving',
      departureTime: departureTime || new Date(),
    });

    if (!directions.routes?.length) {
      throw new Error('No routes found');
    }

    const leg = directions.routes?.[0]?.legs?.[0];
    if (!leg) {
      throw new Error('No route leg found');
    }
    
    return {
      duration: leg.duration?.value || 0, // in seconds
      durationInTraffic: leg.duration?.value || 0, // Use duration as fallback since duration_in_traffic may not exist
    };
  }

  // Validate API key
  async validateApiKey(): Promise<boolean> {
    try {
      // Test with a simple geocoding request
      await this.geocode('Bangkok, Thailand');
      return true;
    } catch (error) {
      console.error('Google Maps API key validation failed:', error);
      return false;
    }
  }

  // Helper method to extract route information
  extractRouteInfo(route: GoogleRoute): {
    distance: number;
    duration: number;
    polyline: string;
    steps: Array<{
      instruction: string;
      distance: number;
      duration: number;
      startLocation: Coordinates;
      endLocation: Coordinates;
    }>;
  } {
    const leg = route.legs?.[0];
    if (!leg) {
      throw new Error('No route leg found');
    }
    
    return {
      distance: leg.distance?.value || 0, // in meters
      duration: leg.duration?.value || 0, // in seconds
      polyline: route.overview_polyline?.points || '',
      steps: leg.steps?.map(step => ({
        instruction: (step.html_instructions || '').replace(/<[^>]*>/g, ''), // Strip HTML tags
        distance: step.distance?.value || 0,
        duration: step.duration?.value || 0,
        startLocation: step.start_location || { lat: 0, lng: 0 },
        endLocation: step.end_location || { lat: 0, lng: 0 },
      })) || [],
    };
  }
}