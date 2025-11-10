import { UserPreferences } from '@/types';
import { storageService } from './storage-service';

// Default preferences
const DEFAULT_PREFERENCES: UserPreferences = {
  id: 1,
  language: 'en',
  defaultOptimization: 'balanced',
  useFlatFare: false,
  maxWalkingDistance: 800,
  maxGrabBikeDistance: 10,
  preferredLines: [],
  avoidedStations: [],
  updatedAt: new Date(),
};

class PreferencesService {
  private currentPreferences: UserPreferences | null = null;

  // Initialize preferences from storage or defaults
  async initialize(): Promise<UserPreferences> {
    let preferences = storageService.getUserPreferences();
    
    if (!preferences) {
      preferences = { ...DEFAULT_PREFERENCES };
      storageService.saveUserPreferences(preferences);
    }
    
    this.currentPreferences = preferences;
    return preferences;
  }

  // Get current preferences
  getPreferences(): UserPreferences {
    if (!this.currentPreferences) {
      this.currentPreferences = storageService.getUserPreferences() || DEFAULT_PREFERENCES;
    }
    return this.currentPreferences;
  }

  // Update preferences
  updatePreferences(updates: Partial<UserPreferences>): UserPreferences {
    const current = this.getPreferences();
    const updated: UserPreferences = {
      ...current,
      ...updates,
      updatedAt: new Date(),
    };

    this.currentPreferences = updated;
    storageService.saveUserPreferences(updated);
    
    return updated;
  }

  // Specific preference setters for common operations
  setLanguage(language: 'en' | 'th'): UserPreferences {
    return this.updatePreferences({ language });
  }

  setOptimization(optimization: 'time' | 'cost' | 'balanced'): UserPreferences {
    return this.updatePreferences({ defaultOptimization: optimization });
  }

  toggleFlatFare(): UserPreferences {
    const current = this.getPreferences();
    return this.updatePreferences({ useFlatFare: !current.useFlatFare });
  }

  setFlatFare(useFlatFare: boolean): UserPreferences {
    return this.updatePreferences({ useFlatFare });
  }

  setMaxWalkingDistance(distance: number): UserPreferences {
    // Validate distance (100m to 5000m)
    const validDistance = Math.max(100, Math.min(5000, distance));
    return this.updatePreferences({ maxWalkingDistance: validDistance });
  }

  setMaxGrabBikeDistance(distance: number): UserPreferences {
    // Validate distance (1km to 50km)
    const validDistance = Math.max(1, Math.min(50, distance));
    return this.updatePreferences({ maxGrabBikeDistance: validDistance });
  }

  // Transit line preferences
  addPreferredLine(lineId: string): UserPreferences {
    const current = this.getPreferences();
    const preferredLines = [...current.preferredLines];
    
    if (!preferredLines.includes(lineId)) {
      preferredLines.push(lineId);
    }
    
    return this.updatePreferences({ preferredLines });
  }

  removePreferredLine(lineId: string): UserPreferences {
    const current = this.getPreferences();
    const preferredLines = current.preferredLines.filter(id => id !== lineId);
    return this.updatePreferences({ preferredLines });
  }

  togglePreferredLine(lineId: string): UserPreferences {
    const current = this.getPreferences();
    const isPreferred = current.preferredLines.includes(lineId);
    
    return isPreferred 
      ? this.removePreferredLine(lineId)
      : this.addPreferredLine(lineId);
  }

  // Station avoidance preferences
  addAvoidedStation(stationId: string): UserPreferences {
    const current = this.getPreferences();
    const avoidedStations = [...current.avoidedStations];
    
    if (!avoidedStations.includes(stationId)) {
      avoidedStations.push(stationId);
    }
    
    return this.updatePreferences({ avoidedStations });
  }

  removeAvoidedStation(stationId: string): UserPreferences {
    const current = this.getPreferences();
    const avoidedStations = current.avoidedStations.filter(id => id !== stationId);
    return this.updatePreferences({ avoidedStations });
  }

  toggleAvoidedStation(stationId: string): UserPreferences {
    const current = this.getPreferences();
    const isAvoided = current.avoidedStations.includes(stationId);
    
    return isAvoided 
      ? this.removeAvoidedStation(stationId)
      : this.addAvoidedStation(stationId);
  }

  // Reset preferences to defaults
  resetToDefaults(): UserPreferences {
    const defaults = { ...DEFAULT_PREFERENCES, updatedAt: new Date() };
    this.currentPreferences = defaults;
    storageService.saveUserPreferences(defaults);
    return defaults;
  }

  // Get preferences for route planning API
  getRoutingOptions(): {
    optimization: 'time' | 'cost' | 'balanced';
    useFlatFare: boolean;
    maxWalkingDistance: number;
    maxGrabBikeDistance: number;
    preferredLines: string[];
    avoidedStations: string[];
  } {
    const prefs = this.getPreferences();
    return {
      optimization: prefs.defaultOptimization,
      useFlatFare: prefs.useFlatFare,
      maxWalkingDistance: prefs.maxWalkingDistance,
      maxGrabBikeDistance: prefs.maxGrabBikeDistance,
      preferredLines: prefs.preferredLines,
      avoidedStations: prefs.avoidedStations,
    };
  }

  // Validation helpers
  validatePreferences(preferences: Partial<UserPreferences>): {
    isValid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (preferences.language && !['en', 'th'].includes(preferences.language)) {
      errors.push('Language must be either "en" or "th"');
    }

    if (preferences.defaultOptimization && 
        !['time', 'cost', 'balanced'].includes(preferences.defaultOptimization)) {
      errors.push('Optimization must be "time", "cost", or "balanced"');
    }

    if (preferences.maxWalkingDistance !== undefined) {
      if (preferences.maxWalkingDistance < 100 || preferences.maxWalkingDistance > 5000) {
        errors.push('Max walking distance must be between 100m and 5000m');
      }
    }

    if (preferences.maxGrabBikeDistance !== undefined) {
      if (preferences.maxGrabBikeDistance < 1 || preferences.maxGrabBikeDistance > 50) {
        errors.push('Max GrabBike distance must be between 1km and 50km');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  // Get user-friendly labels for preferences
  getPreferenceLabels() {
    return {
      language: {
        en: 'English',
        th: 'ไทย (Thai)',
      },
      optimization: {
        time: 'Fastest Route',
        cost: 'Cheapest Route',
        balanced: 'Balanced Route',
      },
      optimizationTh: {
        time: 'เส้นทางเร็วที่สุด',
        cost: 'เส้นทางถูกที่สุด',
        balanced: 'เส้นทางสมดุล',
      },
      transitLines: {
        'bts-sukhumvit': 'BTS Sukhumvit Line',
        'bts-silom': 'BTS Silom Line',
        'mrt-blue': 'MRT Blue Line',
        'mrt-purple': 'MRT Purple Line',
        'arl': 'Airport Rail Link',
      },
      transitLinesTh: {
        'bts-sukhumvit': 'รถไฟฟ้า BTS สายสุขุมวิท',
        'bts-silom': 'รถไฟฟ้า BTS สายสีลม',
        'mrt-blue': 'รถไฟฟ้าใต้ดิน MRT สายสีน้ำเงิน',
        'mrt-purple': 'รถไฟฟ้าใต้ดิน MRT สายสีม่วง',
        'arl': 'รถไฟฟ้าสายสีแดง',
      },
    };
  }

  // Get fare policy information
  getFarePolicyInfo() {
    const prefs = this.getPreferences();
    const isFlat = prefs.useFlatFare;
    
    return {
      isEnabled: isFlat,
      amount: 20, // THB
      description: isFlat 
        ? 'Using 20฿ flat fare for all transit systems'
        : 'Using distance-based fares',
      descriptionTh: isFlat 
        ? 'ใช้ค่าโดยสารเหมาจ่าย 20 บาท สำหรับทุกระบบขนส่ง'
        : 'ใช้ค่าโดยสารตามระยะทาง',
      savings: isFlat 
        ? 'May save money on long-distance trips'
        : 'Pay exact fare based on distance traveled',
      savingsTh: isFlat 
        ? 'อาจประหยัดเงินในการเดินทางระยะไกล'
        : 'จ่ายค่าโดยสารตามระยะทางที่เดินทางจริง',
    };
  }

  // Export preferences for sharing/backup
  exportPreferences(): string {
    const prefs = this.getPreferences();
    const exportData = {
      preferences: prefs,
      exportDate: new Date().toISOString(),
      version: '1.0.0',
    };
    return JSON.stringify(exportData, null, 2);
  }

  // Import preferences from backup
  importPreferences(jsonData: string): { success: boolean; message: string } {
    try {
      const data = JSON.parse(jsonData);
      
      if (!data.preferences || !data.version) {
        return { success: false, message: 'Invalid preferences data format' };
      }

      const validation = this.validatePreferences(data.preferences);
      if (!validation.isValid) {
        return { 
          success: false, 
          message: `Invalid preferences: ${validation.errors.join(', ')}` 
        };
      }

      const importedPrefs: UserPreferences = {
        ...data.preferences,
        updatedAt: new Date(),
      };

      this.currentPreferences = importedPrefs;
      storageService.saveUserPreferences(importedPrefs);

      return { success: true, message: 'Preferences imported successfully' };
    } catch (e) {
      return { success: false, message: 'Failed to parse preferences data' };
    }
  }
}

// Create singleton instance
export const preferencesService = new PreferencesService();

// Export individual functions for convenience
export const {
  initialize,
  getPreferences,
  updatePreferences,
  setLanguage,
  setOptimization,
  toggleFlatFare,
  setFlatFare,
  setMaxWalkingDistance,
  setMaxGrabBikeDistance,
  addPreferredLine,
  removePreferredLine,
  togglePreferredLine,
  addAvoidedStation,
  removeAvoidedStation,
  toggleAvoidedStation,
  resetToDefaults,
  getRoutingOptions,
  validatePreferences,
  getPreferenceLabels,
  getFarePolicyInfo,
  exportPreferences,
  importPreferences,
} = preferencesService;

export default preferencesService;