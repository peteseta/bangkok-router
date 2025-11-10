import { Router, Request, Response } from 'express';
import { asyncHandler, createSuccessResponse, createErrorResponse, AppError } from '../utils/error-handler';
import { RoutePlanRequest, RoutePlanResponse } from '../types';
import { RouteOptimizationService } from '../services/route-optimization-service';
import { GoogleMapsService } from '../services/google-maps-service';
import { DatabaseService } from '../services/database-service';
import { CacheService } from '../services/cache-service';

const router = Router();

// Initialize services
const googleMapsService = new GoogleMapsService();
const databaseService = new DatabaseService();

// Initialize database on first use
let databaseInitialized = false;
const ensureDatabaseInitialized = async () => {
  if (!databaseInitialized) {
    await databaseService.initialize();
    databaseInitialized = true;
  }
};

const routeOptimizationService = new RouteOptimizationService(
  googleMapsService,
  databaseService
);

// POST /api/routes/plan - Plan multimodal routes
router.post('/plan', asyncHandler(async (req: Request, res: Response) => {
  const request: RoutePlanRequest = req.body;

  // Validate request body
  if (!request.from || !request.to) {
    throw new AppError('From and to locations are required', 400);
  }

  console.log('🚀 Route planning request received:', {
    from: request.from,
    to: request.to,
    optimization: request.optimization || 'balanced'
  });

  // Ensure database is initialized
  await ensureDatabaseInitialized();

  // Use the route optimization service
  const response = await routeOptimizationService.planRoutes(request);

  console.log(`✅ Route planning completed with ${response.routes.length} routes in ${response.metadata.searchTime}ms`);
  
  res.json(createSuccessResponse(response, 'Routes planned successfully'));
}));

// GET /api/routes/saved - Get saved routes
router.get('/saved', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement get saved routes
  const savedRoutes: any[] = [];
  res.json(createSuccessResponse(savedRoutes, 'Saved routes retrieved'));
}));

// POST /api/routes/save - Save a route
router.post('/save', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement save route
  const { routeId, name, tags } = req.body;
  
  if (!routeId || !name) {
    throw new AppError('Route ID and name are required', 400);
  }

  res.json(createSuccessResponse({ id: 'saved-route-id' }, 'Route saved successfully'));
}));

// DELETE /api/routes/:id - Delete a saved route
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id) {
    throw new AppError('Route ID is required', 400);
  }

  // TODO: Implement delete route
  res.json(createSuccessResponse(null, 'Route deleted successfully'));
}));

// PUT /api/routes/:id/favorite - Toggle favorite status
router.put('/:id/favorite', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { isFavorite } = req.body;
  
  if (!id) {
    throw new AppError('Route ID is required', 400);
  }

  // TODO: Implement toggle favorite
  res.json(createSuccessResponse({ isFavorite }, 'Favorite status updated'));
}));

// POST /api/routes/:id/use - Track route usage
router.post('/:id/use', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id) {
    throw new AppError('Route ID is required', 400);
  }

  // TODO: Implement usage tracking
  res.json(createSuccessResponse(null, 'Usage tracked'));
}));

export default router;