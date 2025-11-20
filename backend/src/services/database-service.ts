import sqlite3 from 'sqlite3';
import { config } from '../config';
import { DatabaseConnection, DatabaseRow } from '../types';

export class DatabaseService {
  private static instance: DatabaseService | null = null;
  private db: sqlite3.Database | null = null;
  private initialized: boolean = false;

  private constructor() {}

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }
    try {
      this.db = new sqlite3.Database(config.databasePath);
      
      // Enable foreign key constraints
      await this.run('PRAGMA foreign_keys = ON');
      
      // Optimize SQLite performance
      await this.run('PRAGMA journal_mode = WAL');
      await this.run('PRAGMA synchronous = NORMAL');
      await this.run('PRAGMA cache_size = 1000');
      await this.run('PRAGMA temp_store = memory');

      this.initialized = true;
      console.log('✅ Database service initialized');
    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      throw error;
    }
  }

  async query(sql: string, params: any[] = []): Promise<DatabaseRow[]> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.all(sql, params, (error: Error | null, rows: any[]) => {
        if (error) {
          console.error('Database query error:', error);
          reject(error);
        } else {
          resolve(rows || []);
        }
      });
    });
  }

  async run(sql: string, params: any[] = []): Promise<{ lastID?: number; changes: number }> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.run(sql, params, function(error: Error | null) {
        if (error) {
          console.error('Database run error:', error);
          reject(error);
        } else {
          resolve({
            lastID: this.lastID,
            changes: this.changes,
          });
        }
      });
    });
  }

  async get(sql: string, params: any[] = []): Promise<DatabaseRow | undefined> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    return new Promise((resolve, reject) => {
      this.db!.get(sql, params, (error: Error | null, row: any) => {
        if (error) {
          console.error('Database get error:', error);
          reject(error);
        } else {
          resolve(row);
        }
      });
    });
  }

  async transaction<T>(callback: (db: DatabaseConnection) => Promise<T>): Promise<T> {
    if (!this.db) {
      throw new Error('Database not initialized');
    }

    await this.run('BEGIN TRANSACTION');
    
    try {
      const result = await callback(this);
      await this.run('COMMIT');
      return result;
    } catch (error) {
      await this.run('ROLLBACK');
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.db) {
      return new Promise((resolve, reject) => {
        this.db!.close((error: Error | null) => {
          if (error) {
            console.error('Database close error:', error);
            reject(error);
          } else {
            console.log('✅ Database connection closed');
            this.db = null;
            this.initialized = false;
            resolve();
          }
        });
      });
    }
  }

  // Utility methods for common operations
  async insertRoute(route: {
    id: string;
    name: string;
    fromAddress: string;
    toAddress: string;
    fromLat: number;
    fromLng: number;
    toLat: number;
    toLng: number;
    routeData: string;
    totalCost: number;
    totalDuration: number;
    isFavorite?: boolean;
    tags?: string;
  }): Promise<void> {
    const sql = `
      INSERT INTO saved_routes (
        id, name, from_address, to_address, from_lat, from_lng, 
        to_lat, to_lng, route_data, total_cost, total_duration, 
        is_favorite, tags, usage_count, created_at, last_used_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `;
    
    await this.run(sql, [
      route.id,
      route.name,
      route.fromAddress,
      route.toAddress,
      route.fromLat,
      route.fromLng,
      route.toLat,
      route.toLng,
      route.routeData,
      route.totalCost,
      route.totalDuration,
      route.isFavorite || false,
      route.tags || null,
    ]);
  }

  async updateRouteUsage(routeId: string): Promise<void> {
    const sql = `
      UPDATE saved_routes 
      SET usage_count = usage_count + 1, last_used_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `;
    await this.run(sql, [routeId]);
  }

  async getUserPreferences(): Promise<DatabaseRow | undefined> {
    return this.get('SELECT * FROM user_preferences WHERE id = 1');
  }

  async updateUserPreferences(preferences: {
    language?: string;
    defaultOptimization?: string;
    useFlatFare?: boolean;
    maxWalkingDistance?: number;
    maxGrabBikeDistance?: number;
    preferredLines?: string;
    avoidedStations?: string;
  }): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    if (preferences.language !== undefined) {
      fields.push('language = ?');
      values.push(preferences.language);
    }
    if (preferences.defaultOptimization !== undefined) {
      fields.push('default_optimization = ?');
      values.push(preferences.defaultOptimization);
    }
    if (preferences.useFlatFare !== undefined) {
      fields.push('use_flat_fare = ?');
      values.push(preferences.useFlatFare);
    }
    if (preferences.maxWalkingDistance !== undefined) {
      fields.push('max_walking_distance = ?');
      values.push(preferences.maxWalkingDistance);
    }
    if (preferences.maxGrabBikeDistance !== undefined) {
      fields.push('max_grabbike_distance = ?');
      values.push(preferences.maxGrabBikeDistance);
    }
    if (preferences.preferredLines !== undefined) {
      fields.push('preferred_lines = ?');
      values.push(preferences.preferredLines);
    }
    if (preferences.avoidedStations !== undefined) {
      fields.push('avoided_stations = ?');
      values.push(preferences.avoidedStations);
    }

    if (fields.length > 0) {
      fields.push('updated_at = CURRENT_TIMESTAMP');
      const sql = `UPDATE user_preferences SET ${fields.join(', ')} WHERE id = 1`;
      await this.run(sql, values);
    }
  }

  async cleanupExpiredCache(): Promise<void> {
    const sql = 'DELETE FROM route_cache WHERE expires_at < CURRENT_TIMESTAMP';
    const result = await this.run(sql);
    if (result.changes > 0) {
      console.log(`🧹 Cleaned up ${result.changes} expired cache entries`);
    }
  }

  async getTransitStations(type?: string): Promise<DatabaseRow[]> {
    if (type) {
      return this.query('SELECT * FROM transit_stations WHERE type = ? ORDER BY line, name', [type]);
    }
    return this.query('SELECT * FROM transit_stations ORDER BY type, line, name');
  }

  async insertAnalytics(data: {
    fromLat: number;
    fromLng: number;
    toLat: number;
    toLng: number;
    optimizationType: string;
    selectedRouteIndex?: number;
    totalRoutesReturned: number;
    searchTimeMs: number;
    usedFlatFare: boolean;
  }): Promise<void> {
    const sql = `
      INSERT INTO route_analytics (
        from_lat, from_lng, to_lat, to_lng, optimization_type,
        selected_route_index, total_routes_returned, search_time_ms, 
        used_flat_fare, timestamp
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `;
    
    await this.run(sql, [
      data.fromLat,
      data.fromLng,
      data.toLat,
      data.toLng,
      data.optimizationType,
      data.selectedRouteIndex || null,
      data.totalRoutesReturned,
      data.searchTimeMs,
      data.usedFlatFare,
    ]);
  }
}