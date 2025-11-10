import { Router, Request, Response } from 'express';
import { asyncHandler, createSuccessResponse } from '../utils/error-handler';
import { Station, TransitDisruption } from '../types';

const router = Router();

// GET /api/transit/stations - Get all transit stations
router.get('/stations', asyncHandler(async (req: Request, res: Response) => {
  const { type } = req.query;

  // TODO: Implement get stations from database
  const mockStations: Station[] = [];

  res.json(createSuccessResponse(mockStations, 'Stations retrieved'));
}));

// GET /api/transit/disruptions - Get current disruptions
router.get('/disruptions', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement get current disruptions
  const mockDisruptions: TransitDisruption[] = [];

  res.json(createSuccessResponse(mockDisruptions, 'Disruptions retrieved'));
}));

// GET /api/transit/realtime - Get real-time transit data
router.get('/realtime', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement real-time transit data
  const realtimeData = {
    bts: null,
    mrt: null,
    arl: null,
    lastUpdated: new Date(),
  };

  res.json(createSuccessResponse(realtimeData, 'Real-time data retrieved'));
}));

// GET /api/transit/lines - Get transit line information
router.get('/lines', asyncHandler(async (req: Request, res: Response) => {
  // TODO: Implement get transit lines
  const lines = [
    { id: 'bts-sukhumvit', name: 'BTS Sukhumvit Line', type: 'BTS', color: '#00A651' },
    { id: 'bts-silom', name: 'BTS Silom Line', type: 'BTS', color: '#004B8D' },
    { id: 'mrt-blue', name: 'MRT Blue Line', type: 'MRT', color: '#0066A4' },
    { id: 'mrt-purple', name: 'MRT Purple Line', type: 'MRT', color: '#7B3F98' },
    { id: 'arl', name: 'Airport Rail Link', type: 'ARL', color: '#E31E24' },
  ];

  res.json(createSuccessResponse(lines, 'Transit lines retrieved'));
}));

export default router;