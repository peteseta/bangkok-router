import { Router, Request, Response } from 'express';
import { asyncHandler, createSuccessResponse, AppError } from '../utils/error-handler';
import { UserPreferences } from '../types';

const router = Router();

// GET /api/preferences - Get user preferences
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement get preferences from database
  const defaultPreferences: UserPreferences = {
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

  res.json(createSuccessResponse(defaultPreferences, 'Preferences retrieved'));
}));

// PUT /api/preferences - Update user preferences
router.put('/', asyncHandler(async (req: Request, res: Response) => {
  const updates = req.body;

  // Validate preference updates
  if (updates.maxWalkingDistance && (updates.maxWalkingDistance < 100 || updates.maxWalkingDistance > 5000)) {
    throw new AppError('Max walking distance must be between 100m and 5000m', 400);
  }

  if (updates.maxGrabBikeDistance && (updates.maxGrabBikeDistance < 1 || updates.maxGrabBikeDistance > 50)) {
    throw new AppError('Max GrabBike distance must be between 1km and 50km', 400);
  }

  if (updates.defaultOptimization && !['time', 'cost', 'balanced'].includes(updates.defaultOptimization)) {
    throw new AppError('Default optimization must be one of: time, cost, balanced', 400);
  }

  if (updates.language && !['en', 'th'].includes(updates.language)) {
    throw new AppError('Language must be either "en" or "th"', 400);
  }

  // TODO: Implement update preferences in database
  const updatedPreferences: UserPreferences = {
    id: 1,
    language: updates.language || 'en',
    defaultOptimization: updates.defaultOptimization || 'balanced',
    useFlatFare: updates.useFlatFare !== undefined ? updates.useFlatFare : false,
    maxWalkingDistance: updates.maxWalkingDistance || 800,
    maxGrabBikeDistance: updates.maxGrabBikeDistance || 10,
    preferredLines: updates.preferredLines || [],
    avoidedStations: updates.avoidedStations || [],
    updatedAt: new Date(),
  };

  res.json(createSuccessResponse(updatedPreferences, 'Preferences updated successfully'));
}));

// POST /api/preferences/reset - Reset to default preferences
router.post('/reset', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement reset preferences in database
  const defaultPreferences: UserPreferences = {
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

  res.json(createSuccessResponse(defaultPreferences, 'Preferences reset to defaults'));
}));

export default router;