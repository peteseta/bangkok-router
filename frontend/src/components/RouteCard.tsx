import React from 'react';
import { Clock, DollarSign, MapPin, Train, Car, Footprints, Heart, Star } from 'lucide-react';
import { ComputedRoute } from '../types';

interface RouteCardProps {
  route: ComputedRoute;
  isSelected: boolean;
  onSelect: () => void;
  onSave?: () => void;
  rank?: number;
  className?: string;
}

export const RouteCard: React.FC<RouteCardProps> = ({
  route,
  isSelected,
  onSelect,
  onSave,
  rank,
  className = '',
}) => {
  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatCost = (cost: number): string => {
    return `฿${cost.toFixed(0)}`;
  };

  const getSegmentIcon = (type: string) => {
    switch (type) {
      case 'transit':
        return <Train className="h-4 w-4" />;
      case 'grabBike':
        return <Car className="h-4 w-4" />;
      case 'walking':
        return <Footprints className="h-4 w-4" />;
      default:
        return <MapPin className="h-4 w-4" />;
    }
  };

  const getSegmentColor = (type: string) => {
    switch (type) {
      case 'transit':
        return 'text-blue-600 bg-blue-100';
      case 'grabBike':
        return 'text-green-600 bg-green-100';
      case 'walking':
        return 'text-gray-600 bg-gray-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const getOptimizationBadge = () => {
    if (rank === 1) {
      if (route.totalCost <= 50) return { label: 'Cheapest', color: 'bg-green-100 text-green-800' };
      if (route.totalDurationMinutes <= 30) return { label: 'Fastest', color: 'bg-blue-100 text-blue-800' };
      return { label: 'Best Overall', color: 'bg-purple-100 text-purple-800' };
    }
    return null;
  };

  const badge = getOptimizationBadge();

  return (
    <div
      onClick={onSelect}
      className={`
        bg-white rounded-lg border-2 p-4 cursor-pointer transition-all hover:shadow-md
        ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}
        ${className}
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          {rank && (
            <span className={`
              inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold
              ${rank === 1 ? 'bg-yellow-400 text-yellow-900' : 'bg-gray-200 text-gray-700'}
            `}>
              {rank}
            </span>
          )}
          {badge && (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${badge.color}`}>
              {badge.label}
            </span>
          )}
        </div>
        
        {onSave && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSave();
            }}
            className="p-1 text-gray-400 hover:text-red-500 transition-colors"
            title="Save route"
          >
            <Heart className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Main Info */}
      <div className="grid grid-cols-2 gap-4 mb-3">
        <div className="flex items-center space-x-2">
          <Clock className="h-4 w-4 text-gray-500" />
          <span className="font-semibold text-gray-900">
            {formatDuration(route.totalDurationMinutes)}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          <DollarSign className="h-4 w-4 text-gray-500" />
          <span className="font-semibold text-gray-900">
            {formatCost(route.totalCost)}
          </span>
        </div>
      </div>

      {/* Route Segments */}
      <div className="flex items-center space-x-2 mb-3 overflow-x-auto">
        {route.segments.map((segment, index) => (
          <React.Fragment key={segment.id}>
            <div className={`flex-shrink-0 p-2 rounded-lg ${getSegmentColor(segment.type)}`}>
              {getSegmentIcon(segment.type)}
            </div>
            {index < route.segments.length - 1 && (
              <div className="flex-shrink-0 w-2 h-0.5 bg-gray-300"></div>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Route Details */}
      <div className="space-y-2 text-sm text-gray-600">
        {route.segments.map((segment, index) => (
          <div key={segment.id} className="border-l-2 border-gray-100 pl-3">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center space-x-2">
                <div className={`p-1 rounded ${getSegmentColor(segment.type)}`}>
                  {getSegmentIcon(segment.type)}
                </div>
                <span className="font-medium">
                  {segment.type === 'transit' && segment.transitDetails
                    ? `${segment.transitDetails.system} ${segment.transitDetails.line}`
                    : segment.type === 'grabBike'
                    ? 'GrabBike'
                    : 'Walking'
                  }
                </span>
              </div>
              <div className="text-right">
                <div className="font-medium">{formatDuration(segment.estimatedDurationMinutes)}</div>
                {segment.estimatedCost > 0 && (
                  <div className="text-xs text-green-600 font-medium">{formatCost(segment.estimatedCost)}</div>
                )}
              </div>
            </div>
            
            {/* Enhanced segment description */}
            <div className="text-xs text-gray-500 ml-6">
              {segment.description && (
                <div className="mb-1">{segment.description}</div>
              )}
              
              {/* Transit-specific details */}
              {segment.type === 'transit' && segment.transitDetails && (
                <div className="space-y-1">
                  {segment.transitDetails.stopsInBetween !== undefined && (
                    <div>
                      🚇 {segment.transitDetails.stopsInBetween === 0
                        ? 'Direct connection'
                        : `${segment.transitDetails.stopsInBetween} stop${segment.transitDetails.stopsInBetween === 1 ? '' : 's'} in between`}
                    </div>
                  )}
                  {segment.distanceKm && (
                    <div>📏 {segment.distanceKm.toFixed(1)}km</div>
                  )}
                </div>
              )}
              
              {/* GrabBike/Walking details */}
              {(segment.type === 'grabBike' || segment.type === 'walking') && (
                <div>
                  📏 {segment.distanceKm.toFixed(1)}km
                  {segment.type === 'grabBike' && ' • Motorcycle taxi'}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Additional Metrics */}
      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="grid grid-cols-3 gap-2 text-xs text-gray-500">
          <div className="text-center">
            <div className="font-medium">{route.transferCount}</div>
            <div>Transfers</div>
          </div>
          <div className="text-center">
            <div className="font-medium">{route.comfortScore}</div>
            <div>Comfort</div>
          </div>
          <div className="text-center">
            <div className="font-medium">{Math.round(route.carbonFootprint)}g</div>
            <div>CO₂</div>
          </div>
        </div>
      </div>

      {/* Distance Breakdown */}
      {(route.walkingDistanceKm > 0 || route.grabBikeDistanceKm > 0 || route.transitDistanceKm > 0) && (
        <div className="mt-2 text-xs text-gray-500">
          <div className="flex justify-between">
            <span>Total Distance:</span>
            <span>{route.totalDistanceKm.toFixed(1)}km</span>
          </div>
          {route.walkingDistanceKm > 0 && (
            <div className="flex justify-between">
              <span>Walking:</span>
              <span>{route.walkingDistanceKm.toFixed(1)}km</span>
            </div>
          )}
          {route.grabBikeDistanceKm > 0 && (
            <div className="flex justify-between">
              <span>GrabBike:</span>
              <span>{route.grabBikeDistanceKm.toFixed(1)}km</span>
            </div>
          )}
          {route.transitDistanceKm > 0 && (
            <div className="flex justify-between">
              <span>Transit:</span>
              <span>{route.transitDistanceKm.toFixed(1)}km</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};