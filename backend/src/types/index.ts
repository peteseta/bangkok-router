// Core coordinate and location types
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Location extends Coordinates {
  address?: string;
  placeId?: string;
}

// Route planning types
export interface RoutePlanRequest {
  from: Coordinates | string;
  to: Coordinates | string;
  optimization?: 'time' | 'cost' | 'balanced';
  departureTime?: Date;
  useFlatFare?: boolean;
  maxWalkingDistance?: number;
  maxGrabBikeDistance?: number;
}

export interface RouteSegment {
  id: string;
  type: 'transit' | 'grabBike' | 'walking';
  fromStation?: string;
  toStation?: string;
  fromCoordinates: Coordinates;
  toCoordinates: Coordinates;
  transitLine?: string;
  estimatedDurationMinutes: number;
  estimatedCost: number;
  distanceKm: number;
  instructions: string[];
  polyline?: string;
  transitDetails?: TransitDetails;
  description?: string;
}

export interface TransitDetails {
  system: 'BTS' | 'MRT' | 'ARL';
  line: string;
  direction: string;
  departureTime?: Date;
  arrivalTime?: Date;
  stops: string[];
  transfers?: number;
  stopsInBetween?: number;
}

export interface ComputedRoute {
  id: string;
  segments: RouteSegment[];
  totalCost: number;
  totalDurationMinutes: number;
  totalDistanceKm: number;
  walkingDistanceKm: number;
  grabBikeDistanceKm: number;
  transitDistanceKm: number;
  transferCount: number;
  carbonFootprint: number;
  reliabilityScore: number;
  comfortScore: number;
}

export interface RoutePlanResponse {
  routes: ComputedRoute[];
  metadata: {
    searchTime: number;
    fallbackUsed: boolean;
    dataFreshness: Date;
  };
}

// Transit network types
export interface Station {
  id: string;
  name: string;
  nameEn: string;
  nameTh: string;
  type: 'BTS' | 'MRT' | 'ARL';
  line: string;
  coordinates: Coordinates;
  exits: Exit[];
  connections: StationConnection[];
  accessibility: AccessibilityInfo;
  operatingHours: OperatingHours;
  createdAt: Date;
  updatedAt: Date;
}

export interface Exit {
  id: string;
  number: string;
  coordinates: Coordinates;
  landmarks: string[];
}

export interface StationConnection {
  connectedStationId: string;
  walkingTimeMinutes: number;
  walkingDistanceMeters: number;
  connectionType: 'same_platform' | 'transfer_hall' | 'street_level';
}

export interface AccessibilityInfo {
  wheelchairAccessible: boolean;
  elevatorAvailable: boolean;
  tactilePaving: boolean;
  audioAnnouncements: boolean;
}

export interface OperatingHours {
  weekday: { open: string; close: string };
  weekend: { open: string; close: string };
  holiday: { open: string; close: string };
}

// User preferences and saved routes
export interface UserPreferences {
  id: number;
  language: 'en' | 'th';
  defaultOptimization: 'time' | 'cost' | 'balanced';
  useFlatFare: boolean;
  maxWalkingDistance: number;
  maxGrabBikeDistance: number;
  preferredLines: string[];
  avoidedStations: string[];
  updatedAt: Date;
}

export interface SavedRoute {
  id: string;
  name: string;
  fromAddress: string;
  toAddress: string;
  fromCoordinates: Coordinates;
  toCoordinates: Coordinates;
  routeData: ComputedRoute;
  totalCost: number;
  totalDuration: number;
  isFavorite: boolean;
  tags: string[];
  usageCount: number;
  createdAt: Date;
  lastUsed: Date;
}

// Pricing types
export interface GrabBikePricing {
  baseRate2km: number;
  perKmRate2to5: number;
  baseRateOver5km: number;
  perKmRateOver5: number;
  surgePricing?: SurgePricing;
}

export interface SurgePricing {
  isActive: boolean;
  multiplier: number;
  reason: string;
  validUntil: Date;
}

export interface FareStructure {
  system: 'BTS' | 'MRT' | 'ARL';
  fares: FareRule[];
  flatFareEnabled: boolean;
  flatFareAmount: number;
  lastUpdated: Date;
}

export interface FareRule {
  fromStationId: string;
  toStationId: string;
  regularFare: number;
  studentFare?: number;
  seniorFare?: number;
  distance: number;
  zones: number;
}

// Real-time data types
export interface TransitDisruption {
  id: string;
  system: 'BTS' | 'MRT' | 'ARL';
  line?: string;
  affectedStations: string[];
  severity: 'low' | 'medium' | 'high';
  type: 'delay' | 'service_suspended' | 'partial_closure' | 'maintenance';
  description: string;
  estimatedDuration?: number;
  startTime: Date;
  endTime?: Date;
  alternativeRoutes?: string[];
}

export interface RealtimeTransitData {
  bts: BTSRealtimeData | null;
  mrt: MRTRealtimeData | null;
  arl: ARLRealtimeData | null;
  lastUpdated: Date;
}

export interface BTSRealtimeData {
  lines: TransitLine[];
  systemStatus: 'normal' | 'delayed' | 'disrupted';
  lastUpdated: Date;
}

export interface MRTRealtimeData {
  lines: TransitLine[];
  systemStatus: 'normal' | 'delayed' | 'disrupted';
  lastUpdated: Date;
}

export interface ARLRealtimeData {
  lines: TransitLine[];
  systemStatus: 'normal' | 'delayed' | 'disrupted';
  lastUpdated: Date;
}

export interface TransitLine {
  lineId: string;
  name: string;
  status: 'normal' | 'delayed' | 'disrupted';
  stations: StationStatus[];
  disruptions: TransitDisruption[];
}

export interface StationStatus {
  stationId: string;
  name: string;
  status: 'normal' | 'delayed' | 'closed';
  nextTrainMinutes?: number;
  crowdLevel: 'low' | 'medium' | 'high';
  accessibility: boolean;
}

// Google Maps API types
export interface GoogleMapsDirectionsResponse {
  routes: GoogleRoute[];
  status: string;
  error_message?: string;
}

export interface GoogleRoute {
  legs: GoogleLeg[];
  overview_polyline: {
    points: string;
  };
  summary: string;
  warnings: string[];
  waypoint_order: number[];
}

export interface GoogleLeg {
  distance: {
    text: string;
    value: number;
  };
  duration: {
    text: string;
    value: number;
  };
  end_address: string;
  end_location: Coordinates;
  start_address: string;
  start_location: Coordinates;
  steps: GoogleStep[];
  traffic_speed_entry: any[];
  via_waypoint: any[];
}

export interface GoogleStep {
  distance: {
    text: string;
    value: number;
  };
  duration: {
    text: string;
    value: number;
  };
  end_location: Coordinates;
  html_instructions: string;
  polyline: {
    points: string;
  };
  start_location: Coordinates;
  travel_mode: string;
  maneuver?: string;
}

// Cache types
export interface CachedRoute {
  key: string;
  data: RoutePlanResponse;
  createdAt: Date;
  expiresAt: Date;
}

// API response types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

export interface ErrorResponse {
  success: false;
  error: string;
  message: string;
  timestamp: Date;
  requestId?: string;
}

// Database types
export interface DatabaseRow {
  [key: string]: any;
}

export interface DatabaseConnection {
  query: (sql: string, params?: any[]) => Promise<DatabaseRow[]>;
  run: (sql: string, params?: any[]) => Promise<{ lastID?: number; changes: number }>;
  close: () => Promise<void>;
}

// Route optimization types
export interface RouteCandidate {
  segments: RouteSegment[];
  totalDistance: number;
  estimatedDuration: number;
  transferCount: number;
  complexity: number;
  isValid: boolean;
}

export interface NearbyStationsResult {
  fromStations: Station[];
  toStations: Station[];
}

export interface RoutingOptions {
  optimization: 'time' | 'cost' | 'balanced';
  maxWalkingDistance: number;
  maxGrabBikeDistance: number;
  useFlatFare: boolean;
  avoidStations?: string[];
  preferredLines?: string[];
  departureTime?: Date;
}

// Configuration types
export interface AppConfig {
  port: number;
  nodeEnv: string;
  databasePath: string;
  googleMapsApiKey: string;
  cacheTtlSeconds: number;
  maxCacheSize: number;
  routeCacheDir: string;
  logLevel: string;
  enableRequestLogging: boolean;
  defaultMaxWalkingDistance: number;
  defaultMaxGrabBikeDistance: number;
  defaultFlatFareAmount: number;
}