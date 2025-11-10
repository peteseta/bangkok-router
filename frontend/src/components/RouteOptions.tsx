import React from 'react';
import { Clock, DollarSign, Scale, Calendar } from 'lucide-react';
import { RoutingOptions } from '@/types';

interface RouteOptionsProps {
  options: RoutingOptions;
  onOptionsChange: (options: RoutingOptions) => void;
}

export const RouteOptions: React.FC<RouteOptionsProps> = ({
  options,
  onOptionsChange,
}) => {
  const handleOptimizationChange = (optimization: 'time' | 'cost' | 'balanced') => {
    onOptionsChange({ ...options, optimization });
  };

  const handleFlatFareToggle = () => {
    onOptionsChange({ ...options, useFlatFare: !options.useFlatFare });
  };

  const handleMaxWalkingDistanceChange = (distance: number) => {
    onOptionsChange({ ...options, maxWalkingDistance: distance });
  };

  const handleMaxGrabBikeDistanceChange = (distance: number) => {
    onOptionsChange({ ...options, maxGrabBikeDistance: distance });
  };

  const handleDepartureTimeChange = (departureTime: Date) => {
    onOptionsChange({ ...options, departureTime });
  };

  return (
    <div className="space-y-6">
      {/* Optimization Strategy */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-3">
          Route Optimization
        </label>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => handleOptimizationChange('time')}
            className={`p-3 rounded-lg border-2 transition-colors ${
              options.optimization === 'time'
                ? 'border-blue-500 bg-blue-50 text-blue-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <Clock className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-medium">Fastest</div>
          </button>
          
          <button
            onClick={() => handleOptimizationChange('cost')}
            className={`p-3 rounded-lg border-2 transition-colors ${
              options.optimization === 'cost'
                ? 'border-green-500 bg-green-50 text-green-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <DollarSign className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-medium">Cheapest</div>
          </button>
          
          <button
            onClick={() => handleOptimizationChange('balanced')}
            className={`p-3 rounded-lg border-2 transition-colors ${
              options.optimization === 'balanced'
                ? 'border-purple-500 bg-purple-50 text-purple-700'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <Scale className="h-5 w-5 mx-auto mb-1" />
            <div className="text-xs font-medium">Balanced</div>
          </button>
        </div>
      </div>

      {/* Flat Fare Toggle */}
      <div className="flex items-center justify-between">
        <div>
          <label className="text-sm font-medium text-gray-700">
            20฿ Flat Fare Policy
          </label>
          <p className="text-xs text-gray-500">
            Use flat fare for all transit systems
          </p>
        </div>
        <button
          onClick={handleFlatFareToggle}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            options.useFlatFare ? 'bg-blue-600' : 'bg-gray-200'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              options.useFlatFare ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {/* Max Walking Distance */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Max Walking Distance: {options.maxWalkingDistance}m
        </label>
        <input
          type="range"
          min="100"
          max="2000"
          step="100"
          value={options.maxWalkingDistance}
          onChange={(e) => handleMaxWalkingDistanceChange(Number(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>100m</span>
          <span>2km</span>
        </div>
      </div>

      {/* Max GrabBike Distance */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Max GrabBike Distance: {options.maxGrabBikeDistance}km
        </label>
        <input
          type="range"
          min="1"
          max="25"
          step="1"
          value={options.maxGrabBikeDistance}
          onChange={(e) => handleMaxGrabBikeDistanceChange(Number(e.target.value))}
          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>1km</span>
          <span>25km</span>
        </div>
      </div>

      {/* Departure Time */}
      {options.departureTime && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Departure Time
          </label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="datetime-local"
              value={options.departureTime.toISOString().slice(0, 16)}
              onChange={(e) => handleDepartureTimeChange(new Date(e.target.value))}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      )}
    </div>
  );
};