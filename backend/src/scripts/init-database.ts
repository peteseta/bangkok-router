import fs from 'fs';
import path from 'path';
import sqlite3 from 'sqlite3';
import { config } from '../config';

const SQL_SCHEMA = `
-- Enable foreign key constraints
PRAGMA foreign_keys = ON;

-- User preferences table (simplified for personal use)
CREATE TABLE IF NOT EXISTS user_preferences (
    id INTEGER PRIMARY KEY,
    language TEXT DEFAULT 'en' CHECK (language IN ('en', 'th')),
    default_optimization TEXT DEFAULT 'balanced' CHECK (default_optimization IN ('time', 'cost', 'balanced')),
    use_flat_fare BOOLEAN DEFAULT FALSE,
    max_walking_distance INTEGER DEFAULT 800,
    max_grabbike_distance INTEGER DEFAULT 10,
    preferred_lines TEXT, -- JSON array of preferred transit lines
    avoided_stations TEXT, -- JSON array of station IDs to avoid
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Saved routes table
CREATE TABLE IF NOT EXISTS saved_routes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    from_address TEXT NOT NULL,
    to_address TEXT NOT NULL,
    from_lat REAL NOT NULL,
    from_lng REAL NOT NULL,
    to_lat REAL NOT NULL,
    to_lng REAL NOT NULL,
    route_data TEXT NOT NULL, -- JSON string of ComputedRoute
    total_cost REAL NOT NULL,
    total_duration INTEGER NOT NULL, -- minutes
    is_favorite BOOLEAN DEFAULT FALSE,
    tags TEXT, -- JSON array of tags
    usage_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_used_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Route cache table for performance
CREATE TABLE IF NOT EXISTS route_cache (
    cache_key TEXT PRIMARY KEY,
    route_data TEXT NOT NULL, -- JSON string of RoutePlanResponse
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL
);

-- Transit stations table
CREATE TABLE IF NOT EXISTS transit_stations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_th TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('BTS', 'MRT', 'ARL')),
    line TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    exits TEXT, -- JSON array of exits
    connections TEXT, -- JSON array of station connections
    accessibility TEXT, -- JSON object with accessibility info
    operating_hours TEXT, -- JSON object with operating hours
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Transit disruptions table
CREATE TABLE IF NOT EXISTS transit_disruptions (
    id TEXT PRIMARY KEY,
    system TEXT NOT NULL CHECK (system IN ('BTS', 'MRT', 'ARL')),
    line TEXT,
    affected_stations TEXT, -- JSON array of station IDs
    severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high')),
    type TEXT NOT NULL CHECK (type IN ('delay', 'service_suspended', 'partial_closure', 'maintenance')),
    description TEXT NOT NULL,
    estimated_duration INTEGER, -- minutes
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    alternative_routes TEXT, -- JSON array of alternative route suggestions
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Fare rules table
CREATE TABLE IF NOT EXISTS fare_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    system TEXT NOT NULL CHECK (system IN ('BTS', 'MRT', 'ARL')),
    from_station_id TEXT NOT NULL,
    to_station_id TEXT NOT NULL,
    regular_fare REAL NOT NULL,
    student_fare REAL,
    senior_fare REAL,
    distance REAL NOT NULL,
    zones INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_station_id) REFERENCES transit_stations(id),
    FOREIGN KEY (to_station_id) REFERENCES transit_stations(id)
);

-- Analytics table for tracking usage patterns
CREATE TABLE IF NOT EXISTS route_analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_lat REAL NOT NULL,
    from_lng REAL NOT NULL,
    to_lat REAL NOT NULL,
    to_lng REAL NOT NULL,
    optimization_type TEXT NOT NULL,
    selected_route_index INTEGER,
    total_routes_returned INTEGER,
    search_time_ms INTEGER,
    used_flat_fare BOOLEAN,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX IF NOT EXISTS idx_saved_routes_usage ON saved_routes(usage_count DESC, last_used_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_routes_favorite ON saved_routes(is_favorite, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_route_cache_expires ON route_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_stations_type_line ON transit_stations(type, line);
CREATE INDEX IF NOT EXISTS idx_stations_coordinates ON transit_stations(lat, lng);
CREATE INDEX IF NOT EXISTS idx_disruptions_active ON transit_disruptions(start_time, end_time);
CREATE INDEX IF NOT EXISTS idx_fare_rules_stations ON fare_rules(system, from_station_id, to_station_id);
CREATE INDEX IF NOT EXISTS idx_analytics_timestamp ON route_analytics(timestamp);

-- Insert default user preferences
INSERT OR IGNORE INTO user_preferences (id) VALUES (1);
`;

async function initializeDatabase(): Promise<void> {
  try {
    console.log('🗄️  Initializing Bangkok Router database...');
    
    // Ensure data directory exists
    const dataDir = path.dirname(config.databasePath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      console.log(`📁 Created data directory: ${dataDir}`);
    }
    
    // Ensure cache directory exists
    if (!fs.existsSync(config.routeCacheDir)) {
      fs.mkdirSync(config.routeCacheDir, { recursive: true });
      console.log(`📁 Created cache directory: ${config.routeCacheDir}`);
    }
    
    // Create database connection
    const db = new sqlite3.Database(config.databasePath);
    
    // Execute schema
    await new Promise<void>((resolve, reject) => {
      db.exec(SQL_SCHEMA, (error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
    
    console.log('✅ Database schema created successfully');
    
    // Verify tables were created
    const tables = await new Promise<any[]>((resolve, reject) => {
      db.all(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
        (error, rows) => {
          if (error) {
            reject(error);
          } else {
            resolve(rows);
          }
        }
      );
    });
    
    console.log('📋 Created tables:');
    tables.forEach(table => {
      console.log(`   - ${table.name}`);
    });
    
    // Close database connection
    await new Promise<void>((resolve, reject) => {
      db.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });
    
    console.log('🎉 Database initialization completed successfully!');
    console.log(`📍 Database location: ${config.databasePath}`);
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Run initialization if script is called directly
if (require.main === module) {
  initializeDatabase().catch(console.error);
}

export { initializeDatabase };