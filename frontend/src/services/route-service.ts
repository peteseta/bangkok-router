import axios from 'axios';
import { RoutePlanRequest, RoutePlanResponse, ComputedRoute, APIResponse } from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

class RouteService {
  private apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000, // 30 seconds for route planning
    headers: {
      'Content-Type': 'application/json',
    },
  });

  constructor() {
    // Add request interceptor for logging
    this.apiClient.interceptors.request.use(
      (config) => {
        console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        console.error('API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Add response interceptor for logging and error handling
    this.apiClient.interceptors.response.use(
      (response) => {
        console.log(`✅ API Response: ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('API Response Error:', error);
        
        if (error.response) {
          // Server responded with error status
          const message = error.response.data?.message || error.response.data?.error || 'Server error';
          throw new Error(`${error.response.status}: ${message}`);
        } else if (error.request) {
          // Request was made but no response received
          throw new Error('No response from server. Please check your connection.');
        } else {
          // Something else happened
          throw new Error(error.message || 'An unexpected error occurred');
        }
      }
    );
  }

  /**
   * Plan routes from origin to destination
   */
  async planRoutes(request: RoutePlanRequest): Promise<RoutePlanResponse> {
    try {
      console.log('Planning routes with request:', request);
      
      const response = await this.apiClient.post<APIResponse<RoutePlanResponse>>('/routes/plan', request);
      
      if (!response.data || !response.data.success || !response.data.data || !response.data.data.routes) {
        throw new Error('Invalid response format from server');
      }

      return response.data.data;
    } catch (error) {
      console.error('Route planning failed:', error);
      
      // Return fallback mock data for development
      if ((import.meta as any).env?.DEV) {
        console.log('🔧 Using mock data for development');
        return this.getMockRoutes(request);
      }
      
      throw error;
    }
  }

  /**
   * Get route alternatives with different optimization strategies
   */
  async getRouteAlternatives(
    from: any,
    to: any,
    strategies: ('time' | 'cost' | 'balanced')[] = ['time', 'cost', 'balanced']
  ): Promise<{ [key: string]: ComputedRoute[] }> {
    const results: { [key: string]: ComputedRoute[] } = {};
    
    for (const strategy of strategies) {
      try {
        const response = await this.planRoutes({
          from,
          to,
          optimization: strategy,
        });
        results[strategy] = response.routes;
      } catch (error) {
        console.error(`Failed to get ${strategy} routes:`, error);
        results[strategy] = [];
      }
    }
    
    return results;
  }

  /**
   * Save a route to user's favorites
   */
  async saveRoute(route: ComputedRoute, name: string, tags: string[] = []): Promise<void> {
    try {
      await this.apiClient.post('/routes/save', {
        routeId: route.id,
        name,
        tags,
        routeData: route,
      });
    } catch (error) {
      console.error('Failed to save route:', error);
      throw error;
    }
  }

  /**
   * Get saved routes
   */
  async getSavedRoutes(): Promise<ComputedRoute[]> {
    try {
      const response = await this.apiClient.get<APIResponse<{ routes: ComputedRoute[] }>>('/routes/saved');
      return response.data?.data?.routes || [];
    } catch (error) {
      console.error('Failed to get saved routes:', error);
      return [];
    }
  }

  /**
   * Delete a saved route
   */
  async deleteRoute(routeId: string): Promise<void> {
    try {
      await this.apiClient.delete(`/routes/saved/${routeId}`);
    } catch (error) {
      console.error('Failed to delete route:', error);
      throw error;
    }
  }

  /**
   * Mock routes for development/fallback
   */
  private getMockRoutes(request: RoutePlanRequest): RoutePlanResponse {
    const mockRoutes: ComputedRoute[] = [
      {
        id: 'mock-route-1',
        segments: [
          {
            id: 'walk-1',
            type: 'walking',
            fromCoordinates: { lat: 13.7563, lng: 100.5018 },
            toCoordinates: { lat: 13.7580, lng: 100.5020 },
            estimatedDurationMinutes: 5,
            estimatedCost: 0,
            distanceKm: 0.4,
            instructions: ['Walk to BTS Chit Lom Station'],
          },
          {
            id: 'bts-1',
            type: 'transit',
            fromStation: 'E1',
            toStation: 'E5',
            fromCoordinates: { lat: 13.7580, lng: 100.5020 },
            toCoordinates: { lat: 13.7390, lng: 100.5600 },
            transitLine: 'BTS Sukhumvit',
            estimatedDurationMinutes: 12,
            estimatedCost: 26,
            distanceKm: 4.2,
            instructions: ['Take BTS Sukhumvit Line to Asok'],
            transitDetails: {
              system: 'BTS',
              line: 'Sukhumvit',
              direction: 'Bearing',
              stops: ['Chit Lom', 'Ploenchit', 'Nana', 'Asok'],
              transfers: 0,
            },
          },
          {
            id: 'walk-2',
            type: 'walking',
            fromCoordinates: { lat: 13.7390, lng: 100.5600 },
            toCoordinates: { lat: 13.7307, lng: 100.5418 },
            estimatedDurationMinutes: 8,
            estimatedCost: 0,
            distanceKm: 0.6,
            instructions: ['Walk to destination'],
          },
        ],
        totalCost: 26,
        totalDurationMinutes: 25,
        totalDistanceKm: 5.2,
        walkingDistanceKm: 1.0,
        grabBikeDistanceKm: 0,
        transitDistanceKm: 4.2,
        transferCount: 0,
        carbonFootprint: 84,
        reliabilityScore: 85,
        comfortScore: 90,
      },
      {
        id: 'mock-route-2',
        segments: [
          {
            id: 'grabbike-1',
            type: 'grabBike',
            fromCoordinates: { lat: 13.7563, lng: 100.5018 },
            toCoordinates: { lat: 13.7307, lng: 100.5418 },
            estimatedDurationMinutes: 18,
            estimatedCost: 75,
            distanceKm: 8.5,
            instructions: ['Take GrabBike directly to destination'],
          },
        ],
        totalCost: 75,
        totalDurationMinutes: 18,
        totalDistanceKm: 8.5,
        walkingDistanceKm: 0,
        grabBikeDistanceKm: 8.5,
        transitDistanceKm: 0,
        transferCount: 0,
        carbonFootprint: 680,
        reliabilityScore: 75,
        comfortScore: 95,
      },
      {
        id: 'mock-route-3',
        segments: [
          {
            id: 'grabbike-2',
            type: 'grabBike',
            fromCoordinates: { lat: 13.7563, lng: 100.5018 },
            toCoordinates: { lat: 13.7580, lng: 100.5020 },
            estimatedDurationMinutes: 3,
            estimatedCost: 25,
            distanceKm: 1.5,
            instructions: ['Take GrabBike to BTS Chit Lom'],
          },
          {
            id: 'bts-2',
            type: 'transit',
            fromStation: 'E1',
            toStation: 'E5',
            fromCoordinates: { lat: 13.7580, lng: 100.5020 },
            toCoordinates: { lat: 13.7390, lng: 100.5600 },
            transitLine: 'BTS Sukhumvit',
            estimatedDurationMinutes: 12,
            estimatedCost: 26,
            distanceKm: 4.2,
            instructions: ['Take BTS Sukhumvit Line to Asok'],
            transitDetails: {
              system: 'BTS',
              line: 'Sukhumvit',
              direction: 'Bearing',
              stops: ['Chit Lom', 'Ploenchit', 'Nana', 'Asok'],
              transfers: 0,
            },
          },
          {
            id: 'grabbike-3',
            type: 'grabBike',
            fromCoordinates: { lat: 13.7390, lng: 100.5600 },
            toCoordinates: { lat: 13.7307, lng: 100.5418 },
            estimatedDurationMinutes: 5,
            estimatedCost: 25,
            distanceKm: 2.1,
            instructions: ['Take GrabBike to destination'],
          },
        ],
        totalCost: 76,
        totalDurationMinutes: 20,
        totalDistanceKm: 7.8,
        walkingDistanceKm: 0,
        grabBikeDistanceKm: 3.6,
        transitDistanceKm: 4.2,
        transferCount: 0,
        carbonFootprint: 372,
        reliabilityScore: 80,
        comfortScore: 92,
      },
    ];

    // Sort routes based on optimization preference
    const optimization = request.optimization || 'balanced';
    if (optimization === 'time') {
      mockRoutes.sort((a, b) => a.totalDurationMinutes - b.totalDurationMinutes);
    } else if (optimization === 'cost') {
      mockRoutes.sort((a, b) => a.totalCost - b.totalCost);
    }

    return {
      routes: mockRoutes,
      metadata: {
        searchTime: 1200,
        fallbackUsed: true,
        dataFreshness: new Date(),
      },
    };
  }
}

// Create singleton instance
export const routeService = new RouteService();

export default routeService;