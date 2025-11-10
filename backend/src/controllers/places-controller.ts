import { Router, Request, Response } from 'express';
import { asyncHandler, createSuccessResponse, createErrorResponse, AppError } from '../utils/error-handler';
import { GoogleMapsService } from '../services/google-maps-service';

const router = Router();

// Initialize Google Maps service
const googleMapsService = new GoogleMapsService();

// GET /api/places/search - Search for places using Google Places API
router.get('/search', asyncHandler(async (req: Request, res: Response) => {
  const { q: query, region = 'th' } = req.query;

  if (!query || typeof query !== 'string') {
    throw new AppError('Query parameter is required', 400);
  }

  if (query.length < 2) {
    res.json(createSuccessResponse({ results: [] }, 'Query too short'));
    return;
  }

  try {
    console.log(`🔍 Places search request: "${query}" in region ${region}`);
    
    // Search using Google Places API
    const places = await googleMapsService.searchPlaces(query, region as string);
    
    // Format results for frontend
    const results = places.map(place => ({
      place_id: place.place_id,
      name: place.name,
      formatted_address: place.formatted_address,
      geometry: {
        location: {
          lat: place.geometry?.location?.lat || 0,
          lng: place.geometry?.location?.lng || 0,
        },
      },
      types: place.types || [],
    }));

    console.log(`✅ Found ${results.length} places for "${query}"`);
    res.json(createSuccessResponse({ results }, `Found ${results.length} places`));
  } catch (error) {
    console.error('Places search error:', error);
    // Return empty results instead of error to allow fallback to local data
    res.json(createSuccessResponse({ results: [] }, 'Search completed with fallback'));
  }
}));

// GET /api/places/details/:placeId - Get place details by place ID
router.get('/details/:placeId', asyncHandler(async (req: Request, res: Response) => {
  const { placeId } = req.params;

  if (!placeId) {
    throw new AppError('Place ID is required', 400);
  }

  try {
    console.log(`📍 Place details request: ${placeId}`);
    
    // Get place details using Google Places API
    const placeDetails = await googleMapsService.getPlaceDetails(placeId);
    
    if (!placeDetails) {
      throw new AppError('Place not found', 404);
    }

    // Format result for frontend
    const result = {
      place_id: placeDetails.place_id,
      name: placeDetails.name,
      formatted_address: placeDetails.formatted_address,
      geometry: {
        location: {
          lat: placeDetails.geometry?.location?.lat || 0,
          lng: placeDetails.geometry?.location?.lng || 0,
        },
      },
      types: placeDetails.types || [],
      vicinity: placeDetails.vicinity,
    };

    console.log(`✅ Place details retrieved: ${result.name}`);
    res.json(createSuccessResponse({ result }, 'Place details retrieved'));
  } catch (error) {
    console.error('Place details error:', error);
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Failed to get place details', 500);
  }
}));

export default router;