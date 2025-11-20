import { Router, Request, Response } from 'express';
import { asyncHandler, createSuccessResponse, AppError } from '../utils/error-handler';
import { RoutePlanRequest, RoutePlanResponse } from '../types';
import { RouteOptimizationService } from '../services/route-optimization-service';
import { GoogleMapsService } from '../services/google-maps-service';
import { DatabaseService } from '../services/database-service';

const router = Router();

// Initialize services
const googleMapsService = new GoogleMapsService();
const databaseService = DatabaseService.getInstance();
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

  // Validate coordinates if provided as objects
  const validateCoordinates = (location: any, fieldName: string) => {
    if (typeof location === 'object' && 'lat' in location && 'lng' in location) {
      if (typeof location.lat !== 'number' || typeof location.lng !== 'number') {
        throw new AppError(`${fieldName} coordinates must be numbers`, 400);
      }
      if (location.lat < -90 || location.lat > 90) {
        throw new AppError(`${fieldName} latitude must be between -90 and 90`, 400);
      }
      if (location.lng < -180 || location.lng > 180) {
        throw new AppError(`${fieldName} longitude must be between -180 and 180`, 400);
      }
    }
  };

  validateCoordinates(request.from, 'From');
  validateCoordinates(request.to, 'To');

  // Validate optimization type
  if (request.optimization && !['time', 'cost', 'balanced'].includes(request.optimization)) {
    throw new AppError('Optimization must be one of: time, cost, balanced', 400);
  }

  // Validate maxWalkingDistance
  if (request.maxWalkingDistance !== undefined) {
    if (typeof request.maxWalkingDistance !== 'number' || request.maxWalkingDistance < 0 || request.maxWalkingDistance > 5000) {
      throw new AppError('maxWalkingDistance must be a number between 0 and 5000', 400);
    }
  }

  console.log('🚀 Route planning request received:', {
    from: request.from,
    to: request.to,
    optimization: request.optimization || 'balanced'
  });

  // Use the route optimization service
  const response = await routeOptimizationService.planRoutes(request);

  console.log(`✅ Route planning completed with ${response.routes.length} routes in ${response.metadata.searchTime}ms`);

  res.json(createSuccessResponse(response, 'Routes planned successfully'));
}));

export default router;