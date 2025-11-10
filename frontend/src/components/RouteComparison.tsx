import React, { useState } from 'react';
import { Clock, DollarSign, Zap, Shield, Leaf, ArrowRight, Train, Car, Footprints } from 'lucide-react';
import { ComputedRoute } from '@/types';

interface RouteComparisonProps {
  routes: ComputedRoute[];
  onRouteSelect: (route: ComputedRoute) => void;
}

type ComparisonMetric = 'time' | 'cost' | 'comfort' | 'reliability' | 'carbon' | 'overview';

export const RouteComparison: React.FC<RouteComparisonProps> = ({
  routes,
  onRouteSelect,
}) => {
  const [selectedMetric, setSelectedMetric] = useState<ComparisonMetric>('overview');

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
        return null;
    }
  };

  const getMetricIcon = (metric: ComparisonMetric) => {
    switch (metric) {
      case 'time':
        return <Clock className="h-4 w-4" />;
      case 'cost':
        return <DollarSign className="h-4 w-4" />;
      case 'comfort':
        return <Zap className="h-4 w-4" />;
      case 'reliability':
        return <Shield className="h-4 w-4" />;
      case 'carbon':
        return <Leaf className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getBestRouteForMetric = (metric: ComparisonMetric): number => {
    switch (metric) {
      case 'time':
        return routes.reduce((bestIdx, route, idx) => 
          route.totalDurationMinutes < routes[bestIdx].totalDurationMinutes ? idx : bestIdx, 0
        );
      case 'cost':
        return routes.reduce((bestIdx, route, idx) => 
          route.totalCost < routes[bestIdx].totalCost ? idx : bestIdx, 0
        );
      case 'comfort':
        return routes.reduce((bestIdx, route, idx) => 
          route.comfortScore > routes[bestIdx].comfortScore ? idx : bestIdx, 0
        );
      case 'reliability':
        return routes.reduce((bestIdx, route, idx) => 
          route.reliabilityScore > routes[bestIdx].reliabilityScore ? idx : bestIdx, 0
        );
      case 'carbon':
        return routes.reduce((bestIdx, route, idx) => 
          route.carbonFootprint < routes[bestIdx].carbonFootprint ? idx : bestIdx, 0
        );
      default:
        return 0;
    }
  };

  const getRouteScore = (route: ComputedRoute, metric: ComparisonMetric): number => {
    const maxTime = Math.max(...routes.map(r => r.totalDurationMinutes));
    const maxCost = Math.max(...routes.map(r => r.totalCost));
    const maxCarbon = Math.max(...routes.map(r => r.carbonFootprint));
    
    switch (metric) {
      case 'time':
        return ((maxTime - route.totalDurationMinutes) / maxTime) * 100;
      case 'cost':
        return ((maxCost - route.totalCost) / maxCost) * 100;
      case 'comfort':
        return route.comfortScore;
      case 'reliability':
        return route.reliabilityScore;
      case 'carbon':
        return ((maxCarbon - route.carbonFootprint) / maxCarbon) * 100;
      default:
        return 0;
    }
  };

  const renderOverviewComparison = () => (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-6">
        {routes.map((route, index) => (
          <div key={route.id} className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="text-center mb-3">
              <h3 className="font-semibold text-gray-900">Route {index + 1}</h3>
              <div className="flex items-center justify-center space-x-1 mt-1">
                {route.segments.map((segment, segIdx) => (
                  <React.Fragment key={segment.id}>
                    {getSegmentIcon(segment.type)}
                    {segIdx < route.segments.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-gray-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium">{formatDuration(route.totalDurationMinutes)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Cost:</span>
                <span className="font-medium">{formatCost(route.totalCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Transfers:</span>
                <span className="font-medium">{route.transferCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Walking:</span>
                <span className="font-medium">{route.walkingDistanceKm.toFixed(1)}km</span>
              </div>
            </div>
            
            <button
              onClick={() => onRouteSelect(route)}
              className="w-full mt-3 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              Select Route
            </button>
          </div>
        ))}
      </div>

      {/* Detailed Comparison Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Detailed Comparison</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Metric</th>
                {routes.map((_, index) => (
                  <th key={index} className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                    Route {index + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Duration</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    <span className={getBestRouteForMetric('time') === index ? 'font-bold text-green-600' : ''}>
                      {formatDuration(route.totalDurationMinutes)}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Cost</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    <span className={getBestRouteForMetric('cost') === index ? 'font-bold text-green-600' : ''}>
                      {formatCost(route.totalCost)}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Comfort Score</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    <span className={getBestRouteForMetric('comfort') === index ? 'font-bold text-green-600' : ''}>
                      {route.comfortScore}/100
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Reliability</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    <span className={getBestRouteForMetric('reliability') === index ? 'font-bold text-green-600' : ''}>
                      {route.reliabilityScore}/100
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Carbon Footprint</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    <span className={getBestRouteForMetric('carbon') === index ? 'font-bold text-green-600' : ''}>
                      {Math.round(route.carbonFootprint)}g CO₂
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Transfers</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    {route.transferCount}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm font-medium text-gray-900">Total Distance</td>
                {routes.map((route, index) => (
                  <td key={index} className="px-4 py-3 text-sm text-center">
                    {route.totalDistanceKm.toFixed(1)}km
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderMetricComparison = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          Comparison by {selectedMetric.charAt(0).toUpperCase() + selectedMetric.slice(1)}
        </h3>
        <p className="text-gray-600">
          Routes are scored from 0-100, with higher scores being better
        </p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {routes.map((route, index) => {
          const score = getRouteScore(route, selectedMetric);
          const isBest = getBestRouteForMetric(selectedMetric) === index;
          
          return (
            <div key={route.id} className={`bg-white rounded-lg p-4 border-2 ${
              isBest ? 'border-green-500 bg-green-50' : 'border-gray-200'
            }`}>
              <div className="text-center mb-4">
                <h4 className="font-semibold text-gray-900">Route {index + 1}</h4>
                {isBest && (
                  <span className="inline-block px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full mt-1">
                    Best Choice
                  </span>
                )}
              </div>

              {/* Score Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>Score</span>
                  <span className="font-medium">{Math.round(score)}/100</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${isBest ? 'bg-green-500' : 'bg-blue-500'}`}
                    style={{ width: `${score}%` }}
                  ></div>
                </div>
              </div>

              {/* Metric Value */}
              <div className="text-center text-lg font-bold mb-3">
                {selectedMetric === 'time' && formatDuration(route.totalDurationMinutes)}
                {selectedMetric === 'cost' && formatCost(route.totalCost)}
                {selectedMetric === 'comfort' && `${route.comfortScore}/100`}
                {selectedMetric === 'reliability' && `${route.reliabilityScore}/100`}
                {selectedMetric === 'carbon' && `${Math.round(route.carbonFootprint)}g CO₂`}
              </div>

              {/* Route Segments */}
              <div className="flex items-center justify-center space-x-1 mb-4">
                {route.segments.map((segment, segIdx) => (
                  <React.Fragment key={segment.id}>
                    {getSegmentIcon(segment.type)}
                    {segIdx < route.segments.length - 1 && (
                      <ArrowRight className="h-3 w-3 text-gray-400" />
                    )}
                  </React.Fragment>
                ))}
              </div>

              <button
                onClick={() => onRouteSelect(route)}
                className={`w-full px-3 py-2 rounded-lg text-sm font-medium ${
                  isBest 
                    ? 'bg-green-600 text-white hover:bg-green-700' 
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                Select Route
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Metric Selector */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Compare Routes By</h2>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'time', label: 'Time' },
            { key: 'cost', label: 'Cost' },
            { key: 'comfort', label: 'Comfort' },
            { key: 'reliability', label: 'Reliability' },
            { key: 'carbon', label: 'Eco-Friendly' },
          ].map((metric) => (
            <button
              key={metric.key}
              onClick={() => setSelectedMetric(metric.key as ComparisonMetric)}
              className={`flex items-center justify-center space-x-2 p-3 rounded-lg border-2 transition-colors ${
                selectedMetric === metric.key
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              {getMetricIcon(metric.key as ComparisonMetric)}
              <span className="text-sm font-medium">{metric.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Comparison Content */}
      {selectedMetric === 'overview' ? renderOverviewComparison() : renderMetricComparison()}
    </div>
  );
};