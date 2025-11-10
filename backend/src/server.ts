import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import path from 'path';
import { config, validateConfig } from './config';
import { errorHandler } from './utils/error-handler';
import { DatabaseService } from './services/database-service';
import { CacheService } from './services/cache-service';

// Import route handlers
import routeRoutes from './controllers/route-controller';
import preferencesRoutes from './controllers/preferences-controller';
import transitRoutes from './controllers/transit-controller';
import placesRoutes from './controllers/places-controller';

class Server {
  private app: express.Application;
  private databaseService: DatabaseService;
  private cacheService: CacheService;

  constructor() {
    this.app = express();
    this.databaseService = new DatabaseService();
    this.cacheService = new CacheService();
  }

  async initialize(): Promise<void> {
    try {
      // Validate configuration
      validateConfig();
      console.log('✅ Configuration validated');

      // Initialize services
      await this.databaseService.initialize();
      console.log('✅ Database service initialized');

      this.cacheService.initialize();
      console.log('✅ Cache service initialized');

      // Configure middleware
      this.configureMiddleware();
      console.log('✅ Middleware configured');

      // Configure routes
      this.configureRoutes();
      console.log('✅ Routes configured');

      // Configure error handling
      this.configureErrorHandling();
      console.log('✅ Error handling configured');

      console.log('🚀 Bangkok Router server initialized successfully');
    } catch (error) {
      console.error('❌ Server initialization failed:', error);
      process.exit(1);
    }
  }

  private configureMiddleware(): void {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          scriptSrc: ["'self'", "https://maps.googleapis.com"],
          imgSrc: ["'self'", "data:", "https://maps.googleapis.com", "https://maps.gstatic.com"],
          connectSrc: ["'self'", "https://maps.googleapis.com"],
        },
      },
    }));

    // CORS configuration
    this.app.use(cors({
      origin: config.nodeEnv === 'development'
        ? ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173', 'http://127.0.0.1:5173']
        : false, // Configure for production as needed
      credentials: true,
    }));

    // Compression middleware
    this.app.use(compression());

    // Request logging
    if (config.enableRequestLogging) {
      this.app.use(morgan(config.nodeEnv === 'development' ? 'dev' : 'combined'));
    }

    // Body parsing middleware
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Serve static files (for built frontend)
    if (config.nodeEnv === 'production') {
      this.app.use(express.static(path.join(__dirname, '../public')));
    }

    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: config.nodeEnv,
        uptime: process.uptime(),
      });
    });
  }

  private configureRoutes(): void {
    // API routes
    this.app.use('/api/routes', routeRoutes);
    this.app.use('/api/preferences', preferencesRoutes);
    this.app.use('/api/transit', transitRoutes);
    this.app.use('/api/places', placesRoutes);

    // API documentation endpoint
    this.app.get('/api', (req, res) => {
      res.json({
        name: 'Bangkok Multimodal Route Planner API',
        version: '1.0.0',
        description: 'API for planning multimodal routes in Bangkok using BTS/MRT/ARL and GrabBike',
        endpoints: {
          routes: {
            'POST /api/routes/plan': 'Plan multimodal routes',
            'GET /api/routes/saved': 'Get saved routes',
            'POST /api/routes/save': 'Save a route',
            'DELETE /api/routes/:id': 'Delete a saved route',
          },
          preferences: {
            'GET /api/preferences': 'Get user preferences',
            'PUT /api/preferences': 'Update user preferences',
          },
          transit: {
            'GET /api/transit/stations': 'Get all transit stations',
            'GET /api/transit/disruptions': 'Get current disruptions',
            'GET /api/transit/realtime': 'Get real-time transit data',
          },
          places: {
            'GET /api/places/search': 'Search for places using Google Places API',
            'GET /api/places/details/:placeId': 'Get place details by place ID',
          },
        },
        documentation: 'See README.md for detailed API documentation',
      });
    });

    // Serve frontend in production
    if (config.nodeEnv === 'production') {
      this.app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../public/index.html'));
      });
    }

    // 404 handler for API routes
    this.app.use('/api/*', (req, res) => {
      res.status(404).json({
        success: false,
        error: 'API endpoint not found',
        message: `${req.method} ${req.path} is not a valid API endpoint`,
        timestamp: new Date().toISOString(),
      });
    });
  }

  private configureErrorHandling(): void {
    this.app.use(errorHandler);
  }

  async start(): Promise<void> {
    try {
      await this.initialize();
      
      const server = this.app.listen(config.port, () => {
        console.log(`🌏 Bangkok Router server running on port ${config.port}`);
        console.log(`📍 Environment: ${config.nodeEnv}`);
        console.log(`🔗 Health check: http://localhost:${config.port}/health`);
        console.log(`📚 API docs: http://localhost:${config.port}/api`);
        
        if (config.nodeEnv === 'development') {
          console.log(`🎯 API base: http://localhost:${config.port}/api`);
        }
      });

      // Graceful shutdown
      process.on('SIGTERM', () => {
        console.log('🛑 SIGTERM received, shutting down gracefully');
        server.close(async () => {
          await this.databaseService.close();
          console.log('👋 Server closed');
          process.exit(0);
        });
      });

      process.on('SIGINT', () => {
        console.log('🛑 SIGINT received, shutting down gracefully');
        server.close(async () => {
          await this.databaseService.close();
          console.log('👋 Server closed');
          process.exit(0);
        });
      });

    } catch (error) {
      console.error('❌ Server startup failed:', error);
      process.exit(1);
    }
  }
}

// Start server if this file is run directly
if (require.main === module) {
  const server = new Server();
  server.start().catch(console.error);
}

export default Server;