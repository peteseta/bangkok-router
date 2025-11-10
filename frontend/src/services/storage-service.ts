import {
  SavedRoute,
  ComputedRoute,
  UserPreferences,
  CachedData,
} from "@/types";

// Keys for local storage
const STORAGE_KEYS = {
  SAVED_ROUTES: "bangkok_saved_routes",
  USER_PREFERENCES: "bangkok_user_preferences",
  ROUTE_HISTORY: "bangkok_route_history",
  CACHED_STATIONS: "bangkok_cached_stations",
  APP_VERSION: "bangkok_app_version",
} as const;

// Default cache expiration times (in milliseconds)
const CACHE_EXPIRATION = {
  STATIONS: 24 * 60 * 60 * 1000, // 24 hours
  ROUTES: 7 * 24 * 60 * 60 * 1000, // 7 days
  PREFERENCES: 30 * 24 * 60 * 60 * 1000, // 30 days
} as const;

class StorageService {
  // Check if localStorage is available
  private isLocalStorageAvailable(): boolean {
    try {
      const test = "__localStorage_test__";
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      console.warn("localStorage is not available:", e);
      return false;
    }
  }

  // Generic methods for cached data
  private setCachedData<T>(key: string, data: T, expirationMs: number): void {
    if (!this.isLocalStorageAvailable()) return;

    const cachedData: CachedData<T> = {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + expirationMs,
    };

    try {
      localStorage.setItem(key, JSON.stringify(cachedData));
    } catch (e) {
      console.error("Failed to save to localStorage:", e);
      // If quota exceeded, try to clear old data
      this.clearExpiredData();
    }
  }

  private getCachedData<T>(key: string): T | null {
    if (!this.isLocalStorageAvailable()) return null;

    try {
      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const cachedData: CachedData<T> = JSON.parse(stored);

      // Check if data has expired
      if (Date.now() > cachedData.expiresAt) {
        localStorage.removeItem(key);
        return null;
      }

      return cachedData.data;
    } catch (e) {
      console.error("Failed to parse cached data:", e);
      localStorage.removeItem(key);
      return null;
    }
  }

  // Saved Routes Management
  getSavedRoutes(): SavedRoute[] {
    const routes = this.getCachedData<SavedRoute[]>(STORAGE_KEYS.SAVED_ROUTES);
    return routes || [];
  }

  saveRoute(
    route: ComputedRoute,
    name: string,
    tags: string[] = [],
  ): SavedRoute {
    const savedRoutes = this.getSavedRoutes();
    const routeId = `route_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const savedRoute: SavedRoute = {
      id: routeId,
      name,
      fromAddress: `${route.segments[0]?.fromCoordinates.lat.toFixed(4)}, ${route.segments[0]?.fromCoordinates.lng.toFixed(4)}`,
      toAddress: `${route.segments[route.segments.length - 1]?.toCoordinates.lat.toFixed(4)}, ${route.segments[route.segments.length - 1]?.toCoordinates.lng.toFixed(4)}`,
      fromCoordinates: route.segments[0]?.fromCoordinates || { lat: 0, lng: 0 },
      toCoordinates: route.segments[route.segments.length - 1]
        ?.toCoordinates || { lat: 0, lng: 0 },
      routeData: route,
      totalCost: route.totalCost,
      totalDuration: route.totalDurationMinutes,
      isFavorite: false,
      tags,
      usageCount: 0,
      createdAt: new Date(),
      lastUsed: new Date(),
    };

    const updatedRoutes = [savedRoute, ...savedRoutes];
    this.setCachedData(
      STORAGE_KEYS.SAVED_ROUTES,
      updatedRoutes,
      CACHE_EXPIRATION.ROUTES,
    );

    return savedRoute;
  }

  updateSavedRoute(
    routeId: string,
    updates: Partial<SavedRoute>,
  ): SavedRoute | null {
    const savedRoutes = this.getSavedRoutes();
    const routeIndex = savedRoutes.findIndex((route) => route.id === routeId);

    if (routeIndex === -1) return null;

    const updatedRoute = {
      ...savedRoutes[routeIndex],
      ...updates,
      lastUsed: new Date(),
    };

    savedRoutes[routeIndex] = updatedRoute;
    this.setCachedData(
      STORAGE_KEYS.SAVED_ROUTES,
      savedRoutes,
      CACHE_EXPIRATION.ROUTES,
    );

    return updatedRoute;
  }

  deleteSavedRoute(routeId: string): boolean {
    const savedRoutes = this.getSavedRoutes();
    const filteredRoutes = savedRoutes.filter((route) => route.id !== routeId);

    if (filteredRoutes.length === savedRoutes.length) return false;

    this.setCachedData(
      STORAGE_KEYS.SAVED_ROUTES,
      filteredRoutes,
      CACHE_EXPIRATION.ROUTES,
    );
    return true;
  }

  toggleRouteFavorite(routeId: string): SavedRoute | null {
    const savedRoutes = this.getSavedRoutes();
    const route = savedRoutes.find((r) => r.id === routeId);

    if (!route) return null;

    return this.updateSavedRoute(routeId, { isFavorite: !route.isFavorite });
  }

  incrementRouteUsage(routeId: string): SavedRoute | null {
    const savedRoutes = this.getSavedRoutes();
    const route = savedRoutes.find((r) => r.id === routeId);

    if (!route) return null;

    return this.updateSavedRoute(routeId, {
      usageCount: route.usageCount + 1,
      lastUsed: new Date(),
    });
  }

  // Get routes sorted by different criteria
  getFavoriteRoutes(): SavedRoute[] {
    return this.getSavedRoutes().filter((route) => route.isFavorite);
  }

  getRecentRoutes(limit: number = 5): SavedRoute[] {
    return this.getSavedRoutes()
      .sort(
        (a, b) =>
          new Date(b.lastUsed).getTime() - new Date(a.lastUsed).getTime(),
      )
      .slice(0, limit);
  }

  getFrequentRoutes(limit: number = 5): SavedRoute[] {
    return this.getSavedRoutes()
      .filter((route) => route.usageCount > 0)
      .sort((a, b) => b.usageCount - a.usageCount)
      .slice(0, limit);
  }

  // User Preferences Management
  getUserPreferences(): UserPreferences | null {
    return this.getCachedData<UserPreferences>(STORAGE_KEYS.USER_PREFERENCES);
  }

  saveUserPreferences(preferences: UserPreferences): void {
    this.setCachedData(
      STORAGE_KEYS.USER_PREFERENCES,
      preferences,
      CACHE_EXPIRATION.PREFERENCES,
    );
  }

  updateUserPreferences(
    updates: Partial<UserPreferences>,
  ): UserPreferences | null {
    const currentPreferences = this.getUserPreferences();
    if (!currentPreferences) return null;

    const updatedPreferences = {
      ...currentPreferences,
      ...updates,
      updatedAt: new Date(),
    };

    this.saveUserPreferences(updatedPreferences);
    return updatedPreferences;
  }

  // Route History Management
  addToRouteHistory(searchData: {
    from: string;
    to: string;
    optimization: string;
    timestamp: Date;
  }): void {
    const history = this.getRouteHistory();
    const newEntry = {
      id: `history_${Date.now()}`,
      ...searchData,
    };

    // Keep only last 50 entries
    const updatedHistory = [newEntry, ...history.slice(0, 49)];
    this.setCachedData(
      STORAGE_KEYS.ROUTE_HISTORY,
      updatedHistory,
      CACHE_EXPIRATION.ROUTES,
    );
  }

  getRouteHistory(): Array<{
    id: string;
    from: string;
    to: string;
    optimization: string;
    timestamp: Date;
  }> {
    const history = this.getCachedData<any[]>(STORAGE_KEYS.ROUTE_HISTORY);
    return history || [];
  }

  clearRouteHistory(): void {
    if (!this.isLocalStorageAvailable()) return;
    localStorage.removeItem(STORAGE_KEYS.ROUTE_HISTORY);
  }

  // Cache Management
  clearExpiredData(): void {
    if (!this.isLocalStorageAvailable()) return;

    Object.values(STORAGE_KEYS).forEach((key) => {
      try {
        const stored = localStorage.getItem(key);
        if (!stored) return;

        const cachedData: CachedData<any> = JSON.parse(stored);
        if (Date.now() > cachedData.expiresAt) {
          localStorage.removeItem(key);
        }
      } catch (e) {
        // Remove corrupted data
        localStorage.removeItem(key);
      }
    });
  }

  clearAllData(): void {
    if (!this.isLocalStorageAvailable()) return;

    Object.values(STORAGE_KEYS).forEach((key) => {
      localStorage.removeItem(key);
    });
  }

  // Export/Import functionality
  exportData(): string {
    const data = {
      savedRoutes: this.getSavedRoutes(),
      userPreferences: this.getUserPreferences(),
      routeHistory: this.getRouteHistory(),
      exportDate: new Date().toISOString(),
      version: "1.0.0",
    };

    return JSON.stringify(data, null, 2);
  }

  importData(jsonData: string): { success: boolean; message: string } {
    try {
      const data = JSON.parse(jsonData);

      // Validate data structure
      if (!data.version || !data.exportDate) {
        return { success: false, message: "Invalid data format" };
      }

      // Import saved routes
      if (data.savedRoutes && Array.isArray(data.savedRoutes)) {
        this.setCachedData(
          STORAGE_KEYS.SAVED_ROUTES,
          data.savedRoutes,
          CACHE_EXPIRATION.ROUTES,
        );
      }

      // Import user preferences
      if (data.userPreferences) {
        this.saveUserPreferences(data.userPreferences);
      }

      // Import route history
      if (data.routeHistory && Array.isArray(data.routeHistory)) {
        this.setCachedData(
          STORAGE_KEYS.ROUTE_HISTORY,
          data.routeHistory,
          CACHE_EXPIRATION.ROUTES,
        );
      }

      return { success: true, message: "Data imported successfully" };
    } catch (e) {
      return { success: false, message: "Failed to parse import data" };
    }
  }

  // Storage usage information
  getStorageInfo(): {
    used: number;
    available: number;
    percentage: number;
    items: Array<{ key: string; size: number }>;
  } {
    if (!this.isLocalStorageAvailable()) {
      return { used: 0, available: 0, percentage: 0, items: [] };
    }

    let totalSize = 0;
    const items: Array<{ key: string; size: number }> = [];

    Object.values(STORAGE_KEYS).forEach((key) => {
      const value = localStorage.getItem(key);
      if (value) {
        const size = new Blob([value]).size;
        totalSize += size;
        items.push({ key, size });
      }
    });

    // Estimate available storage (5MB is typical localStorage limit)
    const estimatedLimit = 5 * 1024 * 1024; // 5MB in bytes
    const percentage = (totalSize / estimatedLimit) * 100;

    return {
      used: totalSize,
      available: estimatedLimit - totalSize,
      percentage: Math.min(percentage, 100),
      items: items.sort((a, b) => b.size - a.size),
    };
  }
}

// Create singleton instance
export const storageService = new StorageService();

// Export individual functions for convenience
export const {
  getSavedRoutes,
  saveRoute,
  updateSavedRoute,
  deleteSavedRoute,
  toggleRouteFavorite,
  incrementRouteUsage,
  getFavoriteRoutes,
  getRecentRoutes,
  getFrequentRoutes,
  getUserPreferences,
  saveUserPreferences,
  updateUserPreferences,
  addToRouteHistory,
  getRouteHistory,
  clearRouteHistory,
  clearExpiredData,
  clearAllData,
  exportData,
  importData,
  getStorageInfo,
} = storageService;

export default storageService;
