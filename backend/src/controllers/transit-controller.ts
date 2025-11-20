import { Router, Request, Response } from 'express';
import { asyncHandler, createSuccessResponse } from '../utils/error-handler';

const router = Router();

// GET /api/transit/lines - Get transit line information
router.get('/lines', asyncHandler(async (req: Request, res: Response) => {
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