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

// UI state types
export interface AppState {
  currentLocation: Coordinates | null;
  fromLocation: Location | null;
  toLocation: Location | null;
  routes: ComputedRoute[];
  selectedRoute: ComputedRoute | null;
  isLoading: boolean;
  error: string | null;
}

export interface RoutingOptions {
  optimization: 'time' | 'cost' | 'balanced';
  useFlatFare: boolean;
  maxWalkingDistance: number;
  maxGrabBikeDistance: number;
  departureTime?: Date;
}

// Form types
export interface RouteSearchForm {
  from: string;
  to: string;
  optimization: 'time' | 'cost' | 'balanced';
  departureTime: string;
  useFlatFare: boolean;
}

export interface SaveRouteForm {
  name: string;
  tags: string[];
  isFavorite: boolean;
}

// Component prop types
export interface RouteCardProps {
  route: ComputedRoute;
  isSelected: boolean;
  onSelect: () => void;
  onSave?: () => void;
  className?: string;
}

export interface SearchInputProps {
  placeholder: string;
  value: string;
  onValueChange: (value: string) => void;
  onLocationSelect?: (location: Location) => void;
  suggestions?: Location[];
  loading?: boolean;
  error?: string;
  className?: string;
}

export interface MapProps {
  center?: Coordinates;
  zoom?: number;
  routes?: ComputedRoute[];
  selectedRoute?: ComputedRoute | null;
  stations?: Station[];
  onLocationSelect?: (coordinates: Coordinates, address?: string) => void;
  showUserLocation?: boolean;
  className?: string;
}

// Storage types for local/offline functionality
export interface CachedData<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

export interface OfflineRoute {
  id: string;
  route: ComputedRoute;
  mapData: string; // Base64 encoded map tiles
  cachedAt: Date;
}

// Analytics types
export interface RouteAnalytics {
  routeId: string;
  searchTime: number;
  selectedIndex: number;
  optimizationType: string;
  fromCoordinates: Coordinates;
  toCoordinates: Coordinates;
  timestamp: Date;
}

// Navigation types
export interface NavigationStep {
  id: string;
  instruction: string;
  distance: number;
  duration: number;
  type: 'walking' | 'transit' | 'grabBike';
  completed: boolean;
}

export interface NavigationState {
  isNavigating: boolean;
  currentStep: number;
  steps: NavigationStep[];
  userLocation: Coordinates | null;
  estimatedTimeRemaining: number;
}

// Notification types
export interface AppNotification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  timestamp: Date;
  dismissible: boolean;
  autoHide?: boolean;
  duration?: number;
}

// Environment variables type
export interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_GOOGLE_MAPS_API_KEY: string;
  readonly VITE_APP_VERSION: string;
}

export interface ImportMeta {
  readonly env: ImportMetaEnv;
}