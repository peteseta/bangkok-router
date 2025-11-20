import { GoogleMapsService } from './google-maps-service';
import { DatabaseService } from './database-service';
import {
  RoutePlanRequest,
  RoutePlanResponse,
  ComputedRoute,
  RouteSegment,
  Coordinates,
  Station,
  RoutingOptions,
  RouteCandidate
} from '../types';
import { config, grabBikeConfig, transitFareConfig } from '../config';

// Constants for calculations
const METERS_TO_KM = 1000;
const SECONDS_TO_MINUTES = 60;
const GRABBIKE_SPEED_MULTIPLIER = 0.8; // GrabBike is ~20% faster than car traffic
const TRANSIT_MINUTES_PER_KM = 3; // Average transit speed estimate
const TRANSIT_MIN_DURATION_MINUTES = 5;
const MAX_TIME_FOR_NORMALIZATION = 120; // 2 hours in minutes
const MAX_COST_FOR_NORMALIZATION = 200; // 200 THB
const SCORE_MAX = 100;
const EARTH_RADIUS_METERS = 6371e3; // Earth's radius for Haversine formula
const DEGREES_TO_RADIANS = Math.PI / 180;
const POLYLINE_CURVATURE_FACTOR = 0.001;
const STOPS_PER_KM_ESTIMATE = 1;

export class RouteOptimizationService {
  constructor(
    private googleMapsService: GoogleMapsService,
    private databaseService: DatabaseService
  ) {}

  async planRoutes(request: RoutePlanRequest): Promise<RoutePlanResponse> {
    const startTime = Date.now();
    
    try {
      console.log(`🚀 Planning routes from ${JSON.stringify(request.from)} to ${JSON.stringify(request.to)}`);
      
      // 1. Normalize and validate request
      const normalizedRequest = await this.normalizeRequest(request);
      
      // 2. Find nearby transit stations
      const nearbyStations = await this.findNearbyStations(
        normalizedRequest.fromCoordinates,
        normalizedRequest.toCoordinates,
        normalizedRequest.maxWalkingDistance
      );
      
      // 4. Generate route candidates
      const candidates = await this.generateRouteCandidates(
        normalizedRequest,
        nearbyStations
      );
      
      // 5. Calculate detailed routes with timing and pricing
      const detailedRoutes = await this.calculateDetailedRoutes(candidates);
      
      // 6. Score and rank routes based on optimization preference
      const rankedRoutes = this.scoreAndRankRoutes(
        detailedRoutes,
        normalizedRequest.optimization
      );
      
      // 7. Prepare response
      const response: RoutePlanResponse = {
        routes: rankedRoutes.slice(0, 5), // Return top 5 routes
        metadata: {
          searchTime: Date.now() - startTime,
          fallbackUsed: false,
          dataFreshness: new Date(),
        },
      };
      
      // 8. Log analytics
      await this.logAnalytics(normalizedRequest, response);
      
      console.log(`✅ Found ${response.routes.length} routes in ${response.metadata.searchTime}ms`);
      return response;
      
    } catch (error) {
      console.error('Route optimization error:', error);
      
      // Fallback to simple direct route
      return await this.generateFallbackRoute(request, startTime);
    }
  }

  private async normalizeRequest(request: RoutePlanRequest): Promise<{
    fromCoordinates: Coordinates;
    toCoordinates: Coordinates;
    optimization: 'time' | 'cost' | 'balanced';
    useFlatFare: boolean;
    maxWalkingDistance: number;
    maxGrabBikeDistance: number;
    departureTime: Date;
  }> {
    // Convert addresses to coordinates if needed
    let fromCoordinates: Coordinates;
    let toCoordinates: Coordinates;
    
    if (typeof request.from === 'string') {
      fromCoordinates = (await this.googleMapsService.geocode(request.from)).coordinates;
    } else if ('lat' in request.from && 'lng' in request.from) {
      // Handle Location objects from frontend
      fromCoordinates = { lat: request.from.lat, lng: request.from.lng };
    } else {
      // Handle plain Coordinates
      fromCoordinates = request.from as Coordinates;
    }
    
    if (typeof request.to === 'string') {
      toCoordinates = (await this.googleMapsService.geocode(request.to)).coordinates;
    } else if ('lat' in request.to && 'lng' in request.to) {
      // Handle Location objects from frontend
      toCoordinates = { lat: request.to.lat, lng: request.to.lng };
    } else {
      // Handle plain Coordinates
      toCoordinates = request.to as Coordinates;
    }
    
    console.log(`📍 Normalized coordinates: from (${fromCoordinates.lat}, ${fromCoordinates.lng}) to (${toCoordinates.lat}, ${toCoordinates.lng})`);
    
    return {
      fromCoordinates,
      toCoordinates,
      optimization: request.optimization || 'balanced',
      useFlatFare: request.useFlatFare || false,
      maxWalkingDistance: request.maxWalkingDistance || config.defaultMaxWalkingDistance,
      maxGrabBikeDistance: request.maxGrabBikeDistance || config.defaultMaxGrabBikeDistance,
      departureTime: request.departureTime || new Date(),
    };
  }

  private async findNearbyStations(
    from: Coordinates,
    to: Coordinates,
    maxWalkingDistance: number
  ): Promise<{ fromStations: Station[]; toStations: Station[] }> {
    // Get all stations from database
    const allStations = await this.databaseService.getTransitStations();
    
    // Use GrabBike distance for first/last mile (10km max)
    const maxGrabBikeDistance = 10000; // 10km in meters
    
    const fromStations: Station[] = [];
    const toStations: Station[] = [];
    
    for (const stationData of allStations) {
      const station: Station = {
        id: stationData.id as string,
        name: stationData.name as string,
        nameEn: stationData.name_en as string,
        nameTh: stationData.name_th as string,
        type: stationData.type as 'BTS' | 'MRT' | 'ARL',
        line: stationData.line as string,
        coordinates: { lat: stationData.lat as number, lng: stationData.lng as number },
        exits: JSON.parse(stationData.exits as string || '[]'),
        connections: JSON.parse(stationData.connections as string || '[]'),
        accessibility: JSON.parse(stationData.accessibility as string || '{}'),
        operatingHours: JSON.parse(stationData.operating_hours as string || '{}'),
        createdAt: new Date(stationData.created_at as string),
        updatedAt: new Date(stationData.updated_at as string),
      };
      
      // Check distance from origin - consider both walking and GrabBike distance
      const fromDistance = this.calculateDistance(from, station.coordinates);
      if (fromDistance <= maxGrabBikeDistance) {
        fromStations.push(station);
      }
      
      // Check distance from destination - consider both walking and GrabBike distance
      const toDistance = this.calculateDistance(to, station.coordinates);
      if (toDistance <= maxGrabBikeDistance) {
        toStations.push(station);
      }
    }
    
    // Sort by distance
    fromStations.sort((a, b) => 
      this.calculateDistance(from, a.coordinates) - this.calculateDistance(from, b.coordinates)
    );
    
    toStations.sort((a, b) => 
      this.calculateDistance(to, a.coordinates) - this.calculateDistance(to, b.coordinates)
    );
    
    console.log(`🚇 Found ${fromStations.length} nearby origin stations (within ${maxGrabBikeDistance/1000}km), ${toStations.length} nearby destination stations (within ${maxGrabBikeDistance/1000}km)`);
    
    return { fromStations, toStations };
  }

  private async generateRouteCandidates(
    request: ReturnType<typeof this.normalizeRequest> extends Promise<infer T> ? T : never,
    nearbyStations: { fromStations: Station[]; toStations: Station[] }
  ): Promise<RouteCandidate[]> {
    const candidates: RouteCandidate[] = [];
    const directDistance = this.calculateDistance(request.fromCoordinates, request.toCoordinates);
    
    // Strategy 1: Direct GrabBike (for short distances or as fallback)
    if (directDistance <= request.maxGrabBikeDistance * METERS_TO_KM) {
      const directCandidate = await this.generateDirectGrabBikeCandidate(
        request.fromCoordinates,
        request.toCoordinates
      );
      if (directCandidate) candidates.push(directCandidate);
    }
    
    // Strategy 2: Transit-only routes (if both stations are within walking distance)
    for (const fromStation of nearbyStations.fromStations.slice(0, 3)) { // Limit to top 3
      for (const toStation of nearbyStations.toStations.slice(0, 3)) {
        const transitCandidate = await this.generateTransitOnlyCandidate(
          request.fromCoordinates,
          request.toCoordinates,
          fromStation,
          toStation
        );
        if (transitCandidate) candidates.push(transitCandidate);
      }
    }
    
    // Strategy 3: Multimodal routes (GrabBike + Transit + GrabBike/Walking)
    for (const fromStation of nearbyStations.fromStations.slice(0, 5)) {
      for (const toStation of nearbyStations.toStations.slice(0, 5)) {
        const multimodalCandidate = await this.generateMultimodalCandidate(
          request.fromCoordinates,
          request.toCoordinates,
          fromStation,
          toStation,
          request.maxWalkingDistance
        );
        if (multimodalCandidate) candidates.push(multimodalCandidate);
      }
    }
    
    console.log(`📊 Generated ${candidates.length} route candidates`);
    return candidates.filter(c => c.isValid);
  }

  private async generateDirectGrabBikeCandidate(
    from: Coordinates,
    to: Coordinates
  ): Promise<RouteCandidate | null> {
    try {
      const directions = await this.googleMapsService.getDirections({
        origin: from,
        destination: to,
        mode: 'driving', // Use driving as proxy for motorcycle
      });
      
      const route = directions.routes?.[0];
      if (!route) return null;
      
      const routeInfo = this.googleMapsService.extractRouteInfo(route);
      
      return {
        segments: [{
          id: `grabbike-direct-${Date.now()}`,
          type: 'grabBike',
          fromCoordinates: from,
          toCoordinates: to,
          estimatedDurationMinutes: Math.ceil(routeInfo.duration * GRABBIKE_SPEED_MULTIPLIER / SECONDS_TO_MINUTES),
          estimatedCost: this.calculateGrabBikeFare(routeInfo.distance / METERS_TO_KM),
          distanceKm: routeInfo.distance / METERS_TO_KM,
          instructions: ['Take GrabBike directly to destination'],
          polyline: routeInfo.polyline,
          description: await this.createGrabBikeDescription(from, to),
        }],
        totalDistance: routeInfo.distance / METERS_TO_KM,
        estimatedDuration: Math.ceil(routeInfo.duration * GRABBIKE_SPEED_MULTIPLIER / SECONDS_TO_MINUTES),
        transferCount: 0,
        complexity: 1,
        isValid: true,
      };
    } catch (error) {
      console.error('Failed to generate direct GrabBike candidate:', error);
      return null;
    }
  }

  private async generateTransitOnlyCandidate(
    from: Coordinates,
    to: Coordinates,
    fromStation: Station,
    toStation: Station
  ): Promise<RouteCandidate | null> {
    try {
      // Walking to first station
      const walkToStation = await this.googleMapsService.getDirections({
        origin: from,
        destination: fromStation.coordinates,
        mode: 'walking',
      });
      
      if (!walkToStation.routes?.length) return null;
      
      // Transit between stations
      const transitRoute = await this.findTransitPath(fromStation, toStation);
      if (!transitRoute) return null;
      
      // Walking from last station
      const walkFromStation = await this.googleMapsService.getDirections({
        origin: toStation.coordinates,
        destination: to,
        mode: 'walking',
      });
      
      if (!walkFromStation.routes?.length) return null;
      
      const walkToRoute = walkToStation.routes?.[0];
      const walkFromRoute = walkFromStation.routes?.[0];
      
      if (!walkToRoute || !walkFromRoute) return null;
      
      const walkToInfo = this.googleMapsService.extractRouteInfo(walkToRoute);
      const walkFromInfo = this.googleMapsService.extractRouteInfo(walkFromRoute);
      
      const segments: RouteSegment[] = [
        {
          id: `walk-to-${fromStation.id}`,
          type: 'walking',
          fromCoordinates: from,
          toCoordinates: fromStation.coordinates,
          estimatedDurationMinutes: Math.ceil(walkToInfo.duration / SECONDS_TO_MINUTES),
          estimatedCost: 0,
          distanceKm: walkToInfo.distance / METERS_TO_KM,
          instructions: walkToInfo.steps.map(step => step.instruction),
          polyline: walkToInfo.polyline,
        },
        transitRoute,
        {
          id: `walk-from-${toStation.id}`,
          type: 'walking',
          fromCoordinates: toStation.coordinates,
          toCoordinates: to,
          estimatedDurationMinutes: Math.ceil(walkFromInfo.duration / SECONDS_TO_MINUTES),
          estimatedCost: 0,
          distanceKm: walkFromInfo.distance / METERS_TO_KM,
          instructions: walkFromInfo.steps.map(step => step.instruction),
          polyline: walkFromInfo.polyline,
        },
      ];
      
      return {
        segments,
        totalDistance: segments.reduce((sum, seg) => sum + seg.distanceKm, 0),
        estimatedDuration: segments.reduce((sum, seg) => sum + seg.estimatedDurationMinutes, 0),
        transferCount: this.countTransfers(transitRoute),
        complexity: 2 + this.countTransfers(transitRoute),
        isValid: true,
      };
    } catch (error) {
      console.error('Failed to generate transit-only candidate:', error);
      return null;
    }
  }

  private async generateMultimodalCandidate(
    from: Coordinates,
    to: Coordinates,
    fromStation: Station,
    toStation: Station,
    maxWalkingDistance: number
  ): Promise<RouteCandidate | null> {
    try {
      const transitRoute = await this.findTransitPath(fromStation, toStation);
      if (!transitRoute) return null;
      
      const segments: RouteSegment[] = [];
      
      // First mile: GrabBike or Walking to station
      const firstMileDistance = this.calculateDistance(from, fromStation.coordinates);
      if (firstMileDistance <= maxWalkingDistance) {
        // Walking option
        const walkDirections = await this.googleMapsService.getDirections({
          origin: from,
          destination: fromStation.coordinates,
          mode: 'walking',
        });
        
        const walkRoute = walkDirections.routes?.[0];
        if (walkRoute) {
          const walkInfo = this.googleMapsService.extractRouteInfo(walkRoute);
          segments.push({
            id: `walk-to-${fromStation.id}`,
            type: 'walking',
            fromCoordinates: from,
            toCoordinates: fromStation.coordinates,
            estimatedDurationMinutes: Math.ceil(walkInfo.duration / SECONDS_TO_MINUTES),
            estimatedCost: 0,
            distanceKm: walkInfo.distance / METERS_TO_KM,
            instructions: walkInfo.steps.map(step => step.instruction),
            polyline: walkInfo.polyline,
          });
        }
      } else {
        // GrabBike option
        const grabBikeDirections = await this.googleMapsService.getDirections({
          origin: from,
          destination: fromStation.coordinates,
          mode: 'driving',
        });
        
        const grabBikeRoute = grabBikeDirections.routes?.[0];
        if (grabBikeRoute) {
          const grabBikeInfo = this.googleMapsService.extractRouteInfo(grabBikeRoute);
          const startStreet = await this.extractStreetName(from);
          segments.push({
            id: `grabbike-to-${fromStation.id}`,
            type: 'grabBike',
            fromCoordinates: from,
            toCoordinates: fromStation.coordinates,
            estimatedDurationMinutes: Math.ceil(grabBikeInfo.duration * GRABBIKE_SPEED_MULTIPLIER / SECONDS_TO_MINUTES),
            estimatedCost: this.calculateGrabBikeFare(grabBikeInfo.distance / METERS_TO_KM),
            distanceKm: grabBikeInfo.distance / METERS_TO_KM,
            instructions: [`Take GrabBike to ${fromStation.nameEn}`],
            polyline: grabBikeInfo.polyline,
            description: `${startStreet} → ${fromStation.nameEn}`,
          });
        }
      }
      
      // Transit segment
      segments.push(transitRoute);
      
      // Last mile: Walking or GrabBike from station
      const lastMileDistance = this.calculateDistance(toStation.coordinates, to);
      if (lastMileDistance <= maxWalkingDistance) {
        // Walking option
        const walkDirections = await this.googleMapsService.getDirections({
          origin: toStation.coordinates,
          destination: to,
          mode: 'walking',
        });
        
        const walkRoute = walkDirections.routes?.[0];
        if (walkRoute) {
          const walkInfo = this.googleMapsService.extractRouteInfo(walkRoute);
          segments.push({
            id: `walk-from-${toStation.id}`,
            type: 'walking',
            fromCoordinates: toStation.coordinates,
            toCoordinates: to,
            estimatedDurationMinutes: Math.ceil(walkInfo.duration / SECONDS_TO_MINUTES),
            estimatedCost: 0,
            distanceKm: walkInfo.distance / METERS_TO_KM,
            instructions: walkInfo.steps.map(step => step.instruction),
            polyline: walkInfo.polyline,
          });
        }
      } else {
        // GrabBike option
        const grabBikeDirections = await this.googleMapsService.getDirections({
          origin: toStation.coordinates,
          destination: to,
          mode: 'driving',
        });
        
        const grabBikeRoute = grabBikeDirections.routes?.[0];
        if (grabBikeRoute) {
          const grabBikeInfo = this.googleMapsService.extractRouteInfo(grabBikeRoute);
          const endStreet = await this.extractStreetName(to);
          segments.push({
            id: `grabbike-from-${toStation.id}`,
            type: 'grabBike',
            fromCoordinates: toStation.coordinates,
            toCoordinates: to,
            estimatedDurationMinutes: Math.ceil(grabBikeInfo.duration * GRABBIKE_SPEED_MULTIPLIER / SECONDS_TO_MINUTES),
            estimatedCost: this.calculateGrabBikeFare(grabBikeInfo.distance / METERS_TO_KM),
            distanceKm: grabBikeInfo.distance / METERS_TO_KM,
            instructions: [`Take GrabBike from ${toStation.nameEn} to destination`],
            polyline: grabBikeInfo.polyline,
            description: `${toStation.nameEn} → ${endStreet}`,
          });
        }
      }
      
      if (segments.length !== 3) return null; // Must have all three segments
      
      return {
        segments,
        totalDistance: segments.reduce((sum, seg) => sum + seg.distanceKm, 0),
        estimatedDuration: segments.reduce((sum, seg) => sum + seg.estimatedDurationMinutes, 0),
        transferCount: this.countTransfers(transitRoute),
        complexity: 3 + this.countTransfers(transitRoute),
        isValid: true,
      };
    } catch (error) {
      console.error('Failed to generate multimodal candidate:', error);
      return null;
    }
  }

  private async findTransitPath(fromStation: Station, toStation: Station): Promise<RouteSegment | null> {
    // For now, implement a simple direct connection
    // In a full implementation, this would use A* pathfinding on the transit network
    
    if (fromStation.line === toStation.line && fromStation.type === toStation.type) {
      // Same line, direct route
      const stationDistance = this.calculateDistance(fromStation.coordinates, toStation.coordinates);
      const estimatedDuration = Math.max(TRANSIT_MIN_DURATION_MINUTES, Math.ceil(stationDistance / METERS_TO_KM * TRANSIT_MINUTES_PER_KM));
      const fare = this.calculateTransitFare(fromStation.type, stationDistance / METERS_TO_KM);
      const stopsInBetween = await this.calculateStopsInBetween(fromStation, toStation);
      
      // Try to get transit directions from Google Maps for better polyline
      let polyline: string | undefined;
      try {
        const transitDirections = await this.googleMapsService.getDirections({
          origin: fromStation.coordinates,
          destination: toStation.coordinates,
          mode: 'transit',
        });
        
        const route = transitDirections.routes?.[0];
        if (route) {
          const routeInfo = this.googleMapsService.extractRouteInfo(route);
          polyline = routeInfo.polyline;
        }
      } catch (error) {
        console.warn('Failed to get transit directions, using simple polyline:', error);
      }
      
      // Fallback: create a simple polyline between stations if Google Transit API fails
      if (!polyline) {
        polyline = this.createSimplePolyline(fromStation.coordinates, toStation.coordinates);
      }
      
      return {
        id: `transit-${fromStation.id}-${toStation.id}`,
        type: 'transit',
        fromStation: fromStation.id,
        toStation: toStation.id,
        fromCoordinates: fromStation.coordinates,
        toCoordinates: toStation.coordinates,
        transitLine: fromStation.line,
        estimatedDurationMinutes: estimatedDuration,
        estimatedCost: fare,
        distanceKm: stationDistance / METERS_TO_KM,
        instructions: [`Take ${fromStation.type} ${fromStation.line} from ${fromStation.nameEn} to ${toStation.nameEn}`],
        description: `${fromStation.nameEn} → ${toStation.nameEn} (${stopsInBetween} stops)`,
        polyline: polyline,
        transitDetails: {
          system: fromStation.type,
          line: fromStation.line,
          direction: toStation.nameEn,
          stops: [fromStation.nameEn, toStation.nameEn],
          transfers: 0,
          stopsInBetween: stopsInBetween,
        },
      };
    }
    
    // Different lines would require transfer logic (simplified for now)
    return null;
  }

  private async calculateDetailedRoutes(candidates: RouteCandidate[]): Promise<ComputedRoute[]> {
    return candidates.map((candidate, index) => ({
      id: `route-${Date.now()}-${index}`,
      segments: candidate.segments,
      totalCost: candidate.segments.reduce((sum, seg) => sum + seg.estimatedCost, 0),
      totalDurationMinutes: candidate.estimatedDuration,
      totalDistanceKm: candidate.totalDistance,
      walkingDistanceKm: candidate.segments
        .filter(seg => seg.type === 'walking')
        .reduce((sum, seg) => sum + seg.distanceKm, 0),
      grabBikeDistanceKm: candidate.segments
        .filter(seg => seg.type === 'grabBike')
        .reduce((sum, seg) => sum + seg.distanceKm, 0),
      transitDistanceKm: candidate.segments
        .filter(seg => seg.type === 'transit')
        .reduce((sum, seg) => sum + seg.distanceKm, 0),
      transferCount: this.countTotalTransfers(candidate.segments), // Use improved transfer counting
      carbonFootprint: this.calculateCarbonFootprint(candidate.segments),
      reliabilityScore: this.calculateReliabilityScore(candidate.segments),
      comfortScore: this.calculateComfortScore(candidate.segments),
    }));
  }

  private scoreAndRankRoutes(
    routes: ComputedRoute[],
    optimization: 'time' | 'cost' | 'balanced'
  ): ComputedRoute[] {
    const weights = this.getOptimizationWeights(optimization);
    
    return routes
      .map(route => ({
        ...route,
        score: this.calculateRouteScore(route, weights),
      }))
      .sort((a, b) => (b as any).score - (a as any).score)
      .map(({ score, ...route }) => route);
  }

  private getOptimizationWeights(optimization: string) {
    switch (optimization) {
      case 'time':
        return { time: 0.7, cost: 0.1, comfort: 0.1, reliability: 0.1 };
      case 'cost':
        return { time: 0.1, cost: 0.7, comfort: 0.1, reliability: 0.1 };
      case 'balanced':
      default:
        return { time: 0.3, cost: 0.3, comfort: 0.2, reliability: 0.2 };
    }
  }

  private calculateRouteScore(route: ComputedRoute, weights: any): number {
    // Normalize values (lower is better for time and cost, higher is better for comfort and reliability)
    const normalizedTime = Math.max(0, 1 - route.totalDurationMinutes / MAX_TIME_FOR_NORMALIZATION);
    const normalizedCost = Math.max(0, 1 - route.totalCost / MAX_COST_FOR_NORMALIZATION);
    const normalizedComfort = route.comfortScore / SCORE_MAX;
    const normalizedReliability = route.reliabilityScore / SCORE_MAX;
    
    return (
      weights.time * normalizedTime +
      weights.cost * normalizedCost +
      weights.comfort * normalizedComfort +
      weights.reliability * normalizedReliability
    );
  }

  // Helper methods
  private calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
    const φ1 = coord1.lat * DEGREES_TO_RADIANS;
    const φ2 = coord2.lat * DEGREES_TO_RADIANS;
    const Δφ = (coord2.lat - coord1.lat) * DEGREES_TO_RADIANS;
    const Δλ = (coord2.lng - coord1.lng) * DEGREES_TO_RADIANS;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return EARTH_RADIUS_METERS * c;
  }

  private calculateGrabBikeFare(distanceKm: number): number {
    if (distanceKm <= 2) {
      return grabBikeConfig.baseRate2km;
    } else if (distanceKm <= 5) {
      return grabBikeConfig.baseRate2km + (distanceKm - 2) * grabBikeConfig.perKmRate2to5;
    } else {
      return grabBikeConfig.baseRateOver5km + (distanceKm - 5) * grabBikeConfig.perKmRateOver5;
    }
  }

  private calculateTransitFare(system: 'BTS' | 'MRT' | 'ARL', distanceKm: number): number {
    // Simplified fare calculation
    switch (system) {
      case 'BTS':
        return Math.min(59, Math.max(16, 16 + Math.floor(distanceKm) * 3));
      case 'MRT':
        return Math.min(42, Math.max(17, 17 + Math.floor(distanceKm) * 2));
      case 'ARL':
        return Math.min(45, Math.max(15, 15 + Math.floor(distanceKm) * 3));
    }
  }

  private countTransfers(transitSegment: RouteSegment): number {
    return transitSegment.transitDetails?.transfers || 0;
  }

  // Count total transfers in a complete route
  private countTotalTransfers(segments: RouteSegment[]): number {
    let transfers = 0;
    let lastTransitSegment: RouteSegment | null = null;
    
    for (const segment of segments) {
      if (segment.type === 'transit') {
        if (lastTransitSegment && lastTransitSegment.transitDetails && segment.transitDetails) {
          // Check if this is a different line/system - that's a transfer
          if (lastTransitSegment.transitDetails.system !== segment.transitDetails.system ||
              lastTransitSegment.transitDetails.line !== segment.transitDetails.line) {
            transfers++;
          }
        }
        lastTransitSegment = segment;
      }
    }
    
    return transfers;
  }

  private calculateCarbonFootprint(segments: RouteSegment[]): number {
    // Simplified carbon calculation (g CO2)
    return segments.reduce((total, segment) => {
      switch (segment.type) {
        case 'walking':
          return total + 0; // Zero emissions
        case 'grabBike':
          return total + segment.distanceKm * 80; // 80g CO2/km for motorcycle
        case 'transit':
          return total + segment.distanceKm * 20; // 20g CO2/km for rail transit
        default:
          return total;
      }
    }, 0);
  }

  private calculateReliabilityScore(segments: RouteSegment[]): number {
    // Simplified reliability scoring (0-100)
    let score = 90; // Base score
    
    segments.forEach(segment => {
      switch (segment.type) {
        case 'walking':
          score += 5; // Walking is very reliable
          break;
        case 'grabBike':
          score -= 10; // GrabBike can have delays
          break;
        case 'transit':
          score -= 5; // Transit can have delays
          break;
      }
    });
    
    return Math.max(0, Math.min(100, score));
  }

  private calculateComfortScore(segments: RouteSegment[]): number {
    // Simplified comfort scoring (0-100)
    let score = 70; // Base score
    
    segments.forEach(segment => {
      switch (segment.type) {
        case 'walking':
          score -= Math.min(20, segment.distanceKm * 10); // Penalty for long walks
          break;
        case 'grabBike':
          score += 10; // GrabBike is comfortable
          break;
        case 'transit':
          score += 15; // Transit is very comfortable
          break;
      }
    });
    
    return Math.max(0, Math.min(100, score));
  }

  private async generateFallbackRoute(
    request: RoutePlanRequest,
    startTime: number
  ): Promise<RoutePlanResponse> {
    // Simple fallback: direct GrabBike route
    const mockRoute: ComputedRoute = {
      id: 'fallback-direct',
      segments: [{
        id: 'fallback-grabbike',
        type: 'grabBike',
        fromCoordinates: typeof request.from === 'string' 
          ? { lat: 13.7563, lng: 100.5018 } // Default Bangkok coordinates
          : request.from,
        toCoordinates: typeof request.to === 'string'
          ? { lat: 13.7307, lng: 100.5418 }
          : request.to,
        estimatedDurationMinutes: 30,
        estimatedCost: 100,
        distanceKm: 10,
        instructions: ['Take GrabBike directly to destination'],
      }],
      totalCost: 100,
      totalDurationMinutes: 30,
      totalDistanceKm: 10,
      walkingDistanceKm: 0,
      grabBikeDistanceKm: 10,
      transitDistanceKm: 0,
      transferCount: 0,
      carbonFootprint: 800,
      reliabilityScore: 80,
      comfortScore: 85,
    };

    return {
      routes: [mockRoute],
      metadata: {
        searchTime: Date.now() - startTime,
        fallbackUsed: true,
        dataFreshness: new Date(),
      },
    };
  }

  // Helper method to extract street name from coordinates using Google reverse geocoding
  private async extractStreetName(coordinates: Coordinates): Promise<string> {
    try {
      // Use Google Maps reverse geocoding for accurate street names
      const fullAddress = await this.googleMapsService.reverseGeocode(coordinates);
      
      // Parse the address to extract the most relevant street/area name
      const addressParts = fullAddress.split(',').map(part => part.trim());
      
      // Look for specific patterns in Thai addresses
      for (const part of addressParts) {
        // Check for Soi (alley) - most specific
        if (part.toLowerCase().includes('soi') || part.toLowerCase().includes('ซอย')) {
          return part;
        }
        // Check for road names
        if (part.toLowerCase().includes('road') || part.toLowerCase().includes('rd') ||
            part.toLowerCase().includes('street') || part.toLowerCase().includes('st') ||
            part.toLowerCase().includes('ถนน')) {
          return part;
        }
        // Check for Sukhumvit specific references
        if (part.toLowerCase().includes('sukhumvit')) {
          return part;
        }
      }
      
      // Fallback to first meaningful part (usually the most specific)
      const firstPart = addressParts[0];
      if (firstPart && firstPart.length > 5 && !firstPart.match(/^\d+$/)) {
        return firstPart;
      }
      
      // Last resort fallback
      return addressParts[0] || 'Location';
    } catch (error) {
      console.error('Failed to extract street name via reverse geocoding:', error);
      // Fallback to basic location description
      const lat = coordinates.lat.toFixed(4);
      const lng = coordinates.lng.toFixed(4);
      return `Location (${lat}, ${lng})`;
    }
  }

  // Create descriptive text for GrabBike segments
  private async createGrabBikeDescription(from: Coordinates, to: Coordinates): Promise<string> {
    try {
      const [fromStreet, toStreet] = await Promise.all([
        this.extractStreetName(from),
        this.extractStreetName(to)
      ]);
      return `${fromStreet} → ${toStreet}`;
    } catch (error) {
      console.error('Failed to create GrabBike description:', error);
      return 'Direct route';
    }
  }

  // Calculate number of stops between two stations on the same line
  private async calculateStopsInBetween(fromStation: Station, toStation: Station): Promise<number> {
    try {
      // For now, return estimated stops based on distance (simplified)
      // This would be replaced with proper line data lookup
      const distance = this.calculateDistance(fromStation.coordinates, toStation.coordinates);
      return Math.max(0, Math.floor(distance / METERS_TO_KM * STOPS_PER_KM_ESTIMATE) - 1);
    } catch (error) {
      console.error('Failed to calculate stops in between:', error);
      return 0;
    }
  }

  // Create a simple polyline between two coordinates
  private createSimplePolyline(from: Coordinates, to: Coordinates): string {
    // This creates a very simple encoded polyline for a straight line
    // In a real app, you'd want actual transit line data with intermediate points
    try {
      // For a simple straight line between two points, we can create a basic polyline
      // This is a fallback when Google Transit API doesn't provide polyline data
      const deltaLat = to.lat - from.lat;
      const deltaLng = to.lng - from.lng;
      
      // Create intermediate points for a slightly curved path (more realistic than straight line)
      const steps = 5;
      let encodedPath = '';
      
      for (let i = 0; i <= steps; i++) {
        const progress = i / steps;
        const lat = from.lat + deltaLat * progress;
        const lng = from.lng + deltaLng * progress;
        
        // Add slight curve for more realistic transit path
        const curvature = Math.sin(progress * Math.PI) * POLYLINE_CURVATURE_FACTOR;
        const adjustedLat = lat + curvature;
        
        if (i === 0) {
          encodedPath += this.encodeCoordinate(adjustedLat, from.lat);
          encodedPath += this.encodeCoordinate(lng, from.lng);
        } else {
          const prevLat = from.lat + deltaLat * ((i - 1) / steps) + Math.sin(((i - 1) / steps) * Math.PI) * POLYLINE_CURVATURE_FACTOR;
          const prevLng = from.lng + deltaLng * ((i - 1) / steps);
          
          encodedPath += this.encodeCoordinate(adjustedLat, prevLat);
          encodedPath += this.encodeCoordinate(lng, prevLng);
        }
      }
      
      return encodedPath || this.createBasicPolyline(from, to);
    } catch (error) {
      console.error('Failed to create simple polyline:', error);
      return this.createBasicPolyline(from, to);
    }
  }

  // Fallback basic polyline (straight line)
  private createBasicPolyline(from: Coordinates, to: Coordinates): string {
    // Very basic polyline encoding for a straight line
    const lat1 = Math.round(from.lat * 1e5);
    const lng1 = Math.round(from.lng * 1e5);
    const lat2 = Math.round(to.lat * 1e5);
    const lng2 = Math.round(to.lng * 1e5);
    
    // Simple encoding: just the start and end points
    return `_p~iF~ps|U_${Math.abs(lat2 - lat1).toString(32)}_${Math.abs(lng2 - lng1).toString(32)}`;
  }

  // Helper for coordinate encoding
  private encodeCoordinate(current: number, previous: number): string {
    const delta = Math.round((current - previous) * 1e5);
    let encoded = '';
    
    let value = delta < 0 ? ~(delta << 1) : (delta << 1);
    while (value >= 0x20) {
      encoded += String.fromCharCode((0x20 | (value & 0x1f)) + 63);
      value >>= 5;
    }
    encoded += String.fromCharCode(value + 63);
    
    return encoded;
  }

  private async logAnalytics(request: any, response: RoutePlanResponse): Promise<void> {
    try {
      // Simplified analytics logging - would be enhanced with proper database method
      console.log('Route analytics:', {
        fromLat: request.fromCoordinates.lat,
        fromLng: request.fromCoordinates.lng,
        toLat: request.toCoordinates.lat,
        toLng: request.toCoordinates.lng,
        optimizationType: request.optimization,
        totalRoutesReturned: response.routes.length,
        searchTimeMs: response.metadata.searchTime,
        usedFlatFare: request.useFlatFare,
      });
    } catch (error) {
      console.error('Failed to log analytics:', error);
    }
  }
}