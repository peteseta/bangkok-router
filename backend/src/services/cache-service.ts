import NodeCache from 'node-cache';
import fs from 'fs';
import path from 'path';
import { config, cacheConfig } from '../config';
import { CachedRoute, RoutePlanResponse } from '../types';

export class CacheService {
  private routeCache: NodeCache;
  private stationCache: NodeCache;
  private googleMapsCache: NodeCache;
  private transitDataCache: NodeCache;

  constructor() {
    this.routeCache = new NodeCache({
      stdTTL: cacheConfig.routes.ttl,
      maxKeys: cacheConfig.routes.maxSize,
      useClones: false,
    });

    this.stationCache = new NodeCache({
      stdTTL: cacheConfig.stations.ttl,
      maxKeys: cacheConfig.stations.maxSize,
      useClones: false,
    });

    this.googleMapsCache = new NodeCache({
      stdTTL: cacheConfig.googleMaps.ttl,
      maxKeys: cacheConfig.googleMaps.maxSize,
      useClones: false,
    });

    this.transitDataCache = new NodeCache({
      stdTTL: cacheConfig.transitData.ttl,
      maxKeys: cacheConfig.transitData.maxSize,
      useClones: false,
    });
  }

  initialize(): void {
    // Ensure cache directory exists
    if (!fs.existsSync(config.routeCacheDir)) {
      fs.mkdirSync(config.routeCacheDir, { recursive: true });
    }

    // Set up cache event listeners
    this.routeCache.on('expired', (key, value) => {
      console.log(`🗑️ Route cache expired: ${key}`);
    });

    this.routeCache.on('set', (key, value) => {
      console.log(`💾 Route cached: ${key}`);
    });

    console.log('✅ Cache service initialized');
  }

  // Route caching methods
  cacheRoute(key: string, data: RoutePlanResponse): void {
    this.routeCache.set(key, data);
    
    // Also save to file for persistence across restarts
    this.saveRouteToFile(key, data);
  }

  getCachedRoute(key: string): RoutePlanResponse | undefined {
    // First try in-memory cache
    let cached = this.routeCache.get<RoutePlanResponse>(key);
    
    // If not found, try loading from file
    if (!cached) {
      cached = this.loadRouteFromFile(key);
      if (cached) {
        // Put back in memory cache
        this.routeCache.set(key, cached);
      }
    }
    
    return cached;
  }

  invalidateRouteCache(pattern?: string): void {
    if (pattern) {
      const keys = this.routeCache.keys().filter(key => key.includes(pattern));
      this.routeCache.del(keys);
      console.log(`🗑️ Invalidated ${keys.length} route cache entries matching: ${pattern}`);
    } else {
      this.routeCache.flushAll();
      console.log('🗑️ All route cache cleared');
    }
  }

  // Google Maps API caching
  cacheGoogleMapsResponse(key: string, data: any): void {
    this.googleMapsCache.set(key, data);
  }

  getCachedGoogleMapsResponse(key: string): any | undefined {
    return this.googleMapsCache.get(key);
  }

  // Station data caching
  cacheStations(key: string, data: any[]): void {
    this.stationCache.set(key, data);
  }

  getCachedStations(key: string): any[] | undefined {
    return this.stationCache.get(key);
  }

  // Transit real-time data caching
  cacheTransitData(key: string, data: any): void {
    this.transitDataCache.set(key, data);
  }

  getCachedTransitData(key: string): any | undefined {
    return this.transitDataCache.get(key);
  }

  // File-based route persistence
  private saveRouteToFile(key: string, data: RoutePlanResponse): void {
    try {
      const filePath = path.join(config.routeCacheDir, `${key}.json`);
      const cacheEntry: CachedRoute = {
        key,
        data,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + cacheConfig.routes.ttl * 1000),
      };
      
      fs.writeFileSync(filePath, JSON.stringify(cacheEntry, null, 2));
    } catch (error) {
      console.error('Failed to save route to file:', error);
    }
  }

  private loadRouteFromFile(key: string): RoutePlanResponse | undefined {
    try {
      const filePath = path.join(config.routeCacheDir, `${key}.json`);
      
      if (!fs.existsSync(filePath)) {
        return undefined;
      }
      
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const cacheEntry: CachedRoute = JSON.parse(fileContent);
      
      // Check if cache entry has expired
      if (new Date() > new Date(cacheEntry.expiresAt)) {
        // Delete expired file
        fs.unlinkSync(filePath);
        return undefined;
      }
      
      return cacheEntry.data;
    } catch (error) {
      console.error('Failed to load route from file:', error);
      return undefined;
    }
  }

  // Cache statistics
  getCacheStats(): {
    routes: { keys: number; hits: number; misses: number };
    stations: { keys: number; hits: number; misses: number };
    googleMaps: { keys: number; hits: number; misses: number };
    transitData: { keys: number; hits: number; misses: number };
  } {
    return {
      routes: {
        keys: this.routeCache.keys().length,
        hits: this.routeCache.getStats().hits,
        misses: this.routeCache.getStats().misses,
      },
      stations: {
        keys: this.stationCache.keys().length,
        hits: this.stationCache.getStats().hits,
        misses: this.stationCache.getStats().misses,
      },
      googleMaps: {
        keys: this.googleMapsCache.keys().length,
        hits: this.googleMapsCache.getStats().hits,
        misses: this.googleMapsCache.getStats().misses,
      },
      transitData: {
        keys: this.transitDataCache.keys().length,
        hits: this.transitDataCache.getStats().hits,
        misses: this.transitDataCache.getStats().misses,
      },
    };
  }

  // Cleanup expired file cache
  cleanupFileCache(): void {
    try {
      const files = fs.readdirSync(config.routeCacheDir);
      let cleanedCount = 0;
      
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(config.routeCacheDir, file);
          try {
            const fileContent = fs.readFileSync(filePath, 'utf8');
            const cacheEntry: CachedRoute = JSON.parse(fileContent);
            
            if (new Date() > new Date(cacheEntry.expiresAt)) {
              fs.unlinkSync(filePath);
              cleanedCount++;
            }
          } catch (error) {
            // Delete corrupted files
            fs.unlinkSync(filePath);
            cleanedCount++;
          }
        }
      }
      
      if (cleanedCount > 0) {
        console.log(`🧹 Cleaned up ${cleanedCount} expired cache files`);
      }
    } catch (error) {
      console.error('Failed to cleanup file cache:', error);
    }
  }

  // Generate cache keys
  generateRouteKey(from: { lat: number; lng: number }, to: { lat: number; lng: number }, options: any): string {
    const normalized = {
      from: {
        lat: Math.round(from.lat * 10000) / 10000, // 4 decimal places
        lng: Math.round(from.lng * 10000) / 10000,
      },
      to: {
        lat: Math.round(to.lat * 10000) / 10000,
        lng: Math.round(to.lng * 10000) / 10000,
      },
      optimization: options.optimization || 'balanced',
      useFlatFare: options.useFlatFare || false,
      maxWalkingDistance: options.maxWalkingDistance || 800,
      maxGrabBikeDistance: options.maxGrabBikeDistance || 10,
    };
    
    const keyString = JSON.stringify(normalized);
    // Create a hash-like key from the normalized parameters
    return Buffer.from(keyString).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 32);
  }

  generateGoogleMapsKey(type: string, params: any): string {
    const keyString = `${type}:${JSON.stringify(params)}`;
    return Buffer.from(keyString).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 32);
  }
}