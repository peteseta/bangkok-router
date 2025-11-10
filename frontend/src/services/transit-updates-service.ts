import {
  TransitDisruption,
  TransitLine,
  StationStatus,
  AppNotification,
} from "@/types";
import { storageService } from "./storage-service";

// Mock data for development - in production this would come from real APIs
const MOCK_DISRUPTIONS: TransitDisruption[] = [
  {
    id: "disruption_001",
    system: "BTS",
    line: "Sukhumvit",
    affectedStations: ["E13", "E14", "E15"],
    severity: "medium",
    type: "delay",
    description:
      "Signal maintenance causing 5-10 minute delays between Asok and Thong Lo stations",
    estimatedDuration: 60,
    startTime: new Date(Date.now() - 30 * 60 * 1000), // Started 30 minutes ago
    endTime: new Date(Date.now() + 30 * 60 * 1000), // Ends in 30 minutes
    alternativeRoutes: [
      "Use MRT Blue Line to Queen Sirikit National Convention Centre",
    ],
  },
  {
    id: "disruption_002",
    system: "MRT",
    line: "Blue",
    affectedStations: ["BL19"],
    severity: "high",
    type: "service_suspended",
    description: "Sukhumvit station temporarily closed due to technical issues",
    startTime: new Date(Date.now() - 60 * 60 * 1000), // Started 1 hour ago
    alternativeRoutes: [
      "Use BTS Asok station (5-minute walk)",
      "Take bus 38, 40, or 501",
    ],
  },
];

class TransitUpdatesService {
  private disruptions: TransitDisruption[] = [];
  private lastUpdate: Date | null = null;
  private updateInterval: number | null = null;
  private listeners: Array<(disruptions: TransitDisruption[]) => void> = [];
  private notificationListeners: Array<
    (notification: AppNotification) => void
  > = [];

  constructor() {
    this.startAutoUpdate();
  }

  // Start automatic updates every 2 minutes
  startAutoUpdate(): void {
    // Initial fetch
    this.fetchDisruptions();

    // Set up interval for updates
    this.updateInterval = window.setInterval(
      () => {
        this.fetchDisruptions();
      },
      2 * 60 * 1000,
    ); // 2 minutes
  }

  // Stop automatic updates
  stopAutoUpdate(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  // Fetch current disruptions
  async fetchDisruptions(): Promise<TransitDisruption[]> {
    try {
      // In development, use mock data
      // In production, this would fetch from real APIs:
      // - BTS: https://api.bts.co.th/disruptions
      // - MRT: https://api.mrta.co.th/disruptions
      // - ARL: https://api.srtet.co.th/disruptions

      const response = await this.mockApiCall();
      const newDisruptions = response.disruptions;

      // Check for new disruptions to notify about
      this.checkForNewDisruptions(newDisruptions);

      this.disruptions = newDisruptions;
      this.lastUpdate = new Date();

      // Notify listeners
      this.notifyListeners();

      // Cache disruptions
      this.cacheDisruptions(newDisruptions);

      return newDisruptions;
    } catch (error) {
      console.error("Failed to fetch transit disruptions:", error);

      // Fall back to cached data
      const cached = this.getCachedDisruptions();
      if (cached.length > 0) {
        this.disruptions = cached;
        return cached;
      }

      return [];
    }
  }

  // Mock API call (replace with real API in production)
  private async mockApiCall(): Promise<{ disruptions: TransitDisruption[] }> {
    // Simulate API delay
    await new Promise((resolve) =>
      setTimeout(resolve, 500 + Math.random() * 1000),
    );

    // Simulate occasional API failures
    if (Math.random() < 0.1) {
      throw new Error("API temporarily unavailable");
    }

    // Filter out expired disruptions
    const activeDisruptions = MOCK_DISRUPTIONS.filter((disruption) => {
      if (disruption.endTime) {
        return new Date() < disruption.endTime;
      }
      return true; // No end time means ongoing
    });

    return { disruptions: activeDisruptions };
  }

  // Check for new disruptions and create notifications
  private checkForNewDisruptions(newDisruptions: TransitDisruption[]): void {
    const previousDisruptions = this.disruptions;

    newDisruptions.forEach((disruption) => {
      const existingDisruption = previousDisruptions.find(
        (prev) => prev.id === disruption.id,
      );

      if (!existingDisruption) {
        // New disruption - create notification
        this.createDisruptionNotification(disruption);
      } else if (existingDisruption.severity !== disruption.severity) {
        // Severity changed - create update notification
        this.createSeverityUpdateNotification(
          disruption,
          existingDisruption.severity,
        );
      }
    });

    // Check for resolved disruptions
    previousDisruptions.forEach((oldDisruption) => {
      const stillActive = newDisruptions.find(
        (current) => current.id === oldDisruption.id,
      );
      if (!stillActive) {
        this.createResolutionNotification(oldDisruption);
      }
    });
  }

  // Create notification for new disruption
  private createDisruptionNotification(disruption: TransitDisruption): void {
    const severityColors = {
      low: "info" as const,
      medium: "warning" as const,
      high: "error" as const,
    };

    const notification: AppNotification = {
      id: `notification_${disruption.id}`,
      type: severityColors[disruption.severity],
      title: `${disruption.system} ${disruption.line} Disruption`,
      message: disruption.description,
      timestamp: new Date(),
      dismissible: true,
      autoHide: disruption.severity === "low",
      duration: disruption.severity === "low" ? 5000 : undefined,
    };

    this.notifyNotificationListeners(notification);
  }

  // Create notification for severity change
  private createSeverityUpdateNotification(
    disruption: TransitDisruption,
    previousSeverity: string,
  ): void {
    const notification: AppNotification = {
      id: `update_${disruption.id}`,
      type: "info",
      title: `Service Update`,
      message: `${disruption.system} ${disruption.line} disruption severity changed from ${previousSeverity} to ${disruption.severity}`,
      timestamp: new Date(),
      dismissible: true,
      autoHide: true,
      duration: 4000,
    };

    this.notifyNotificationListeners(notification);
  }

  // Create notification for resolved disruption
  private createResolutionNotification(disruption: TransitDisruption): void {
    const notification: AppNotification = {
      id: `resolved_${disruption.id}`,
      type: "success",
      title: "Service Restored",
      message: `${disruption.system} ${disruption.line} service has returned to normal`,
      timestamp: new Date(),
      dismissible: true,
      autoHide: true,
      duration: 3000,
    };

    this.notifyNotificationListeners(notification);
  }

  // Get current disruptions
  getDisruptions(): TransitDisruption[] {
    return this.disruptions;
  }

  // Get disruptions affecting specific route
  getRouteDisruptions(
    stationIds: string[],
    lines: string[],
  ): TransitDisruption[] {
    return this.disruptions.filter((disruption) => {
      // Check if any affected stations are in the route
      const stationMatch = disruption.affectedStations.some((stationId) =>
        stationIds.includes(stationId),
      );

      // Check if the line is used in the route
      const lineMatch = lines.includes(disruption.line || "");

      return stationMatch || lineMatch;
    });
  }

  // Get disruptions by system
  getDisruptionsBySystem(system: "BTS" | "MRT" | "ARL"): TransitDisruption[] {
    return this.disruptions.filter(
      (disruption) => disruption.system === system,
    );
  }

  // Get active high-severity disruptions
  getHighSeverityDisruptions(): TransitDisruption[] {
    return this.disruptions.filter(
      (disruption) => disruption.severity === "high",
    );
  }

  // Check if a specific station is affected
  isStationAffected(stationId: string): boolean {
    return this.disruptions.some((disruption) =>
      disruption.affectedStations.includes(stationId),
    );
  }

  // Check if a specific line has disruptions
  isLineAffected(line: string): boolean {
    return this.disruptions.some((disruption) => disruption.line === line);
  }

  // Get alternative routes for affected stations
  getAlternativeRoutes(stationId: string): string[] {
    const affectingDisruptions = this.disruptions.filter((disruption) =>
      disruption.affectedStations.includes(stationId),
    );

    const alternatives: string[] = [];
    affectingDisruptions.forEach((disruption) => {
      if (disruption.alternativeRoutes) {
        alternatives.push(...disruption.alternativeRoutes);
      }
    });

    return [...new Set(alternatives)]; // Remove duplicates
  }

  // Cache management
  private cacheDisruptions(disruptions: TransitDisruption[]): void {
    try {
      localStorage.setItem(
        "bangkok_transit_disruptions",
        JSON.stringify({
          disruptions,
          timestamp: Date.now(),
          expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
        }),
      );
    } catch (error) {
      console.warn("Failed to cache disruptions:", error);
    }
  }

  private getCachedDisruptions(): TransitDisruption[] {
    try {
      const cached = localStorage.getItem("bangkok_transit_disruptions");
      if (!cached) return [];

      const data = JSON.parse(cached);
      if (Date.now() > data.expiresAt) {
        localStorage.removeItem("bangkok_transit_disruptions");
        return [];
      }

      return data.disruptions || [];
    } catch (error) {
      localStorage.removeItem("bangkok_transit_disruptions");
      return [];
    }
  }

  // Event listeners for real-time updates
  onDisruptionsUpdate(
    callback: (disruptions: TransitDisruption[]) => void,
  ): () => void {
    this.listeners.push(callback);

    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(
        (listener) => listener !== callback,
      );
    };
  }

  onNotification(
    callback: (notification: AppNotification) => void,
  ): () => void {
    this.notificationListeners.push(callback);

    // Return unsubscribe function
    return () => {
      this.notificationListeners = this.notificationListeners.filter(
        (listener) => listener !== callback,
      );
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((callback) => {
      try {
        callback(this.disruptions);
      } catch (error) {
        console.error("Error in disruption listener:", error);
      }
    });
  }

  private notifyNotificationListeners(notification: AppNotification): void {
    this.notificationListeners.forEach((callback) => {
      try {
        callback(notification);
      } catch (error) {
        console.error("Error in notification listener:", error);
      }
    });
  }

  // Get service status summary
  getServiceStatus(): {
    overall: "normal" | "minor_disruptions" | "major_disruptions";
    bySystem: Record<string, "normal" | "disrupted">;
    disruptionCount: number;
    lastUpdate: Date | null;
  } {
    const highSeverityCount = this.getHighSeverityDisruptions().length;
    const totalDisruptions = this.disruptions.length;

    let overall: "normal" | "minor_disruptions" | "major_disruptions" =
      "normal";
    if (highSeverityCount > 0) {
      overall = "major_disruptions";
    } else if (totalDisruptions > 0) {
      overall = "minor_disruptions";
    }

    const bySystem = {
      BTS:
        this.getDisruptionsBySystem("BTS").length > 0 ? "disrupted" : "normal",
      MRT:
        this.getDisruptionsBySystem("MRT").length > 0 ? "disrupted" : "normal",
      ARL:
        this.getDisruptionsBySystem("ARL").length > 0 ? "disrupted" : "normal",
    } as const;

    return {
      overall,
      bySystem,
      disruptionCount: totalDisruptions,
      lastUpdate: this.lastUpdate,
    };
  }

  // Force refresh disruptions
  async refresh(): Promise<TransitDisruption[]> {
    return this.fetchDisruptions();
  }

  // Cleanup
  destroy(): void {
    this.stopAutoUpdate();
    this.listeners = [];
    this.notificationListeners = [];
  }
}

// Create singleton instance
export const transitUpdatesService = new TransitUpdatesService();

// Export individual functions for convenience
export const {
  fetchDisruptions,
  getDisruptions,
  getRouteDisruptions,
  getDisruptionsBySystem,
  getHighSeverityDisruptions,
  isStationAffected,
  isLineAffected,
  getAlternativeRoutes,
  onDisruptionsUpdate,
  onNotification,
  getServiceStatus,
  refresh,
} = transitUpdatesService;

export default transitUpdatesService;
