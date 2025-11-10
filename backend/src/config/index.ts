import dotenv from 'dotenv';
import path from 'path';
import { AppConfig } from '../types';

// Load environment variables from the project root
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config: AppConfig = {
  port: parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  databasePath: process.env.DATABASE_PATH || './data/database.sqlite',
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  cacheTtlSeconds: parseInt(process.env.CACHE_TTL_SECONDS || '300', 10),
  maxCacheSize: parseInt(process.env.MAX_CACHE_SIZE || '1000', 10),
  routeCacheDir: process.env.ROUTE_CACHE_DIR || './data/cache',
  logLevel: process.env.LOG_LEVEL || 'info',
  enableRequestLogging: process.env.ENABLE_REQUEST_LOGGING === 'true',
  defaultMaxWalkingDistance: parseInt(process.env.DEFAULT_MAX_WALKING_DISTANCE || '800', 10),
  defaultMaxGrabBikeDistance: parseInt(process.env.DEFAULT_MAX_GRABBIKE_DISTANCE || '10', 10),
  defaultFlatFareAmount: parseInt(process.env.DEFAULT_FLAT_FARE_AMOUNT || '20', 10),
};

// Validate required configuration
export function validateConfig(): void {
  const requiredFields: (keyof AppConfig)[] = ['googleMapsApiKey'];
  
  for (const field of requiredFields) {
    if (!config[field]) {
      throw new Error(`Missing required configuration: ${field}`);
    }
  }
  
  // Validate numeric fields
  if (config.port < 1000 || config.port > 65535) {
    throw new Error('PORT must be between 1000 and 65535');
  }
  
  if (config.cacheTtlSeconds < 60) {
    throw new Error('CACHE_TTL_SECONDS must be at least 60 seconds');
  }
  
  if (config.defaultMaxWalkingDistance < 100 || config.defaultMaxWalkingDistance > 5000) {
    throw new Error('DEFAULT_MAX_WALKING_DISTANCE must be between 100 and 5000 meters');
  }
  
  if (config.defaultMaxGrabBikeDistance < 1 || config.defaultMaxGrabBikeDistance > 50) {
    throw new Error('DEFAULT_MAX_GRABBIKE_DISTANCE must be between 1 and 50 kilometers');
  }
}

// GrabBike pricing configuration
export const grabBikeConfig = {
  baseRate2km: 25, // THB for first 2km
  perKmRate2to5: 5, // THB per km for 2-5km
  baseRateOver5km: 50, // THB base for trips over 5km
  perKmRateOver5: 5, // THB per km over 5km
};

// Transit fare configurations
export const transitFareConfig = {
  flatFareAmount: config.defaultFlatFareAmount,
  bts: {
    minFare: 16,
    maxFare: 59,
    distanceBrackets: [
      { maxDistance: 2, fare: 16 },
      { maxDistance: 4, fare: 23 },
      { maxDistance: 6, fare: 26 },
      { maxDistance: 8, fare: 30 },
      { maxDistance: 10, fare: 33 },
      { maxDistance: 12, fare: 37 },
      { maxDistance: 14, fare: 40 },
      { maxDistance: 16, fare: 44 },
      { maxDistance: 18, fare: 47 },
      { maxDistance: 20, fare: 51 },
      { maxDistance: 22, fare: 54 },
    ],
  },
  mrt: {
    minFare: 17,
    maxFare: 42,
    stationBrackets: [
      { maxStations: 2, fare: 17 },
      { maxStations: 4, fare: 19 },
      { maxStations: 6, fare: 21 },
      { maxStations: 8, fare: 24 },
      { maxStations: 10, fare: 26 },
      { maxStations: 12, fare: 29 },
      { maxStations: 14, fare: 31 },
      { maxStations: 16, fare: 34 },
      { maxStations: 18, fare: 36 },
      { maxStations: 20, fare: 39 },
    ],
  },
  arl: {
    minFare: 15,
    maxFare: 45,
    distanceBrackets: [
      { maxDistance: 5, fare: 15 },
      { maxDistance: 10, fare: 20 },
      { maxDistance: 15, fare: 25 },
      { maxDistance: 20, fare: 30 },
      { maxDistance: 25, fare: 35 },
      { maxDistance: 30, fare: 40 },
    ],
  },
};

// Rate limiting configuration
export const rateLimitConfig = {
  googleMaps: {
    windowMs: 60 * 1000, // 1 minute
    max: parseInt(process.env.GOOGLE_MAPS_RATE_LIMIT_PER_MINUTE || '50', 10),
  },
  routePlanning: {
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 route requests per minute
  },
  general: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // 1000 requests per 15 minutes
  },
};

// Cache configuration
export const cacheConfig = {
  routes: {
    ttl: config.cacheTtlSeconds,
    maxSize: config.maxCacheSize,
  },
  stations: {
    ttl: 24 * 60 * 60, // 24 hours
    maxSize: 1000,
  },
  googleMaps: {
    ttl: 30 * 60, // 30 minutes
    maxSize: 500,
  },
  transitData: {
    ttl: 5 * 60, // 5 minutes for real-time data
    maxSize: 100,
  },
};

export default config;
