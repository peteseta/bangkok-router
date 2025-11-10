import { ComputedRoute, SavedRoute, CachedData } from '@/types';
import { storageService } from './storage-service';

interface OfflineRouteData {
  route: ComputedRoute;
  mapTiles?: string[];
  transitData?: any;
  cachedAt: Date;
  expiresAt: Date;
}

class OfflineService {
  private readonly CACHE_PREFIX = 'bangkok-routes-offline';
  private readonly CACHE_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days
  private readonly MAX_CACHED_ROUTES = 50;

  /**
   * Cache a route for offline use
   */
  async cacheRouteForOffline(
    routeId: string, 
    route: ComputedRoute,
    options?: { 
      includeMapTiles?: boolean;
      includeTransitData?: boolean;
    }
  ): Promise<void> {
    try {
      const offlineData: OfflineRouteData = {
        route,
        cachedAt: new Date(),
        expiresAt: new Date(Date.now() + this.CACHE_DURATION),
      };

      // Optionally cache map tiles for offline viewing
      if (options?.includeMapTiles) {
        offlineData.mapTiles = await this.cacheMapTiles(route);
      }

      // Cache transit data
      if (options?.includeTransitData) {
        offlineData.transitData = await this.cacheTransitData(route);
      }

      // Store in localStorage with size management
      await this.storeOfflineRoute(routeId, offlineData);
      
      console.log(`📱 Route ${routeId} cached for offline use`);
    } catch (error) {
      console.error('Failed to cache route for offline:', error);
    }
  }

  /**
   * Get cached route for offline use
   */
  async getOfflineRoute(routeId: string): Promise<ComputedRoute | null> {
    try {
      const cacheKey = `${this.CACHE_PREFIX}-route-${routeId}`;
      const cachedData = localStorage.getItem(cacheKey);
      
      if (!cachedData) return null;

      const offlineData: OfflineRouteData = JSON.parse(cachedData);
      
      // Check if expired
      if (new Date() > new Date(offlineData.expiresAt)) {
        localStorage.removeItem(cacheKey);
        return null;
      }

      return offlineData.route;
    } catch (error) {
      console.error('Failed to get offline route:', error);
      return null;
    }
  }

  /**
   * Cache all saved routes for offline use
   */
  async cacheAllSavedRoutes(): Promise<void> {
    try {
      const savedRoutes = storageService.getSavedRoutes();
      console.log(`📱 Caching ${savedRoutes.length} saved routes for offline use`);

      for (const savedRoute of savedRoutes) {
        await this.cacheRouteForOffline(
          savedRoute.id, 
          savedRoute.routeData,
          { includeTransitData: true }
        );
      }
    } catch (error) {
      console.error('Failed to cache all saved routes:', error);
    }
  }

  /**
   * Get all offline routes
   */
  getOfflineRoutes(): SavedRoute[] {
    try {
      const offlineRoutes: SavedRoute[] = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith(`${this.CACHE_PREFIX}-route-`)) {
          const data = localStorage.getItem(key);
          if (data) {
            try {
              const offlineData: OfflineRouteData = JSON.parse(data);
              
              // Check if expired
              if (new Date() <= new Date(offlineData.expiresAt)) {
                // Convert to SavedRoute format
                const routeId = key.replace(`${this.CACHE_PREFIX}-route-`, '');
                const savedRoutes = storageService.getSavedRoutes();
                const savedRoute = savedRoutes.find(route => route.id === routeId);
                
                if (savedRoute) {
                  offlineRoutes.push(savedRoute);
                }
              } else {
                // Remove expired cache
                localStorage.removeItem(key);
              }
            } catch (e) {
              // Remove corrupted cache
              localStorage.removeItem(key);
            }
          }
        }
      }
      
      return offlineRoutes;
    } catch (error) {
      console.error('Failed to get offline routes:', error);
      return [];
    }
  }

  /**
   * Check if route is available offline
   */
  isRouteAvailableOffline(routeId: string): boolean {
    const cacheKey = `${this.CACHE_PREFIX}-route-${routeId}`;
    const cachedData = localStorage.getItem(cacheKey);
    
    if (!cachedData) return false;

    try {
      const offlineData: OfflineRouteData = JSON.parse(cachedData);
      return new Date() <= new Date(offlineData.expiresAt);
    } catch {
      return false;
    }
  }

  /**
   * Remove route from offline cache
   */
  removeOfflineRoute(routeId: string): void {
    const cacheKey = `${this.CACHE_PREFIX}-route-${routeId}`;
    localStorage.removeItem(cacheKey);
    console.log(`📱 Route ${routeId} removed from offline cache`);
  }

  /**
   * Clear all offline cache
   */
  clearOfflineCache(): void {
    const keysToRemove: string[] = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(this.CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    
    keysToRemove.forEach(key => localStorage.removeItem(key));
    console.log(`📱 Cleared ${keysToRemove.length} offline cache entries`);
  }

  /**
   * Get offline cache info
   */
  getOfflineCacheInfo(): {
    totalRoutes: number;
    totalSize: number;
    lastUpdated: Date | null;
  } {
    let totalRoutes = 0;
    let totalSize = 0;
    let lastUpdated: Date | null = null;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(`${this.CACHE_PREFIX}-route-`)) {
        const data = localStorage.getItem(key);
        if (data) {
          try {
            const offlineData: OfflineRouteData = JSON.parse(data);
            
            // Check if not expired
            if (new Date() <= new Date(offlineData.expiresAt)) {
              totalRoutes++;
              totalSize += data.length;
              
              const cachedAt = new Date(offlineData.cachedAt);
              if (!lastUpdated || cachedAt > lastUpdated) {
                lastUpdated = cachedAt;
              }
            }
          } catch {
            // Ignore corrupted entries
          }
        }
      }
    }

    return { totalRoutes, totalSize, lastUpdated };
  }

  /**
   * Check if device is online
   */
  isOnline(): boolean {
    return navigator.onLine;
  }

  /**
   * Setup offline event listeners
   */
  setupOfflineListeners(callbacks: {
    onOnline?: () => void;
    onOffline?: () => void;
  }): void {
    window.addEventListener('online', () => {
      console.log('📱 Device is online');
      callbacks.onOnline?.();
    });

    window.addEventListener('offline', () => {
      console.log('📱 Device is offline');
      callbacks.onOffline?.();
    });
  }

  /**
   * Private helper methods
   */
  private async storeOfflineRoute(routeId: string, data: OfflineRouteData): Promise<void> {
    const cacheKey = `${this.CACHE_PREFIX}-route-${routeId}`;
    
    try {
      // Check storage quota and clean up if needed
      await this.manageStorageQuota();
      
      localStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        // Clean up old cache and try again
        await this.cleanupOldCache();
        localStorage.setItem(cacheKey, JSON.stringify(data));
      } else {
        throw error;
      }
    }
  }

  private async cacheMapTiles(route: ComputedRoute): Promise<string[]> {
    // In a real implementation, this would pre-cache map tiles
    // For now, return empty array as this requires complex tile management
    console.log('📱 Map tile caching not implemented yet');
    return [];
  }

  private async cacheTransitData(route: ComputedRoute): Promise<any> {
    // Cache relevant transit data for the route
    const transitData = {
      stations: route.segments
        .filter(segment => segment.type === 'transit')
        .map(segment => ({
          fromStation: segment.fromStation,
          toStation: segment.toStation,
          transitLine: segment.transitLine,
          transitDetails: segment.transitDetails,
        })),
      cachedAt: new Date(),
    };

    return transitData;
  }

  private async manageStorageQuota(): Promise<void> {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        const usedPercentage = (estimate.usage || 0) / (estimate.quota || 1);
        
        // If using more than 80% of quota, clean up
        if (usedPercentage > 0.8) {
          await this.cleanupOldCache();
        }
      }
    } catch (error) {
      console.warn('Could not estimate storage usage:', error);
    }
  }

  private async cleanupOldCache(): Promise<void> {
    const cacheEntries: Array<{ key: string; cachedAt: Date }> = [];
    
    // Collect all cache entries with timestamps
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(`${this.CACHE_PREFIX}-route-`)) {
        const data = localStorage.getItem(key);
        if (data) {
          try {
            const offlineData: OfflineRouteData = JSON.parse(data);
            cacheEntries.push({
              key,
              cachedAt: new Date(offlineData.cachedAt),
            });
          } catch {
            // Remove corrupted entries
            localStorage.removeItem(key);
          }
        }
      }
    }
    
    // Sort by cached date (oldest first) and remove excess
    cacheEntries.sort((a, b) => a.cachedAt.getTime() - b.cachedAt.getTime());
    
    // Keep only the most recent MAX_CACHED_ROUTES
    const toRemove = cacheEntries.slice(0, -this.MAX_CACHED_ROUTES);
    toRemove.forEach(entry => localStorage.removeItem(entry.key));
    
    console.log(`📱 Cleaned up ${toRemove.length} old cache entries`);
  }
}

// Create singleton instance
export const offlineService = new OfflineService();

export default offlineService;