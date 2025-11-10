import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, GitCompare, Save, Navigation, RefreshCw } from 'lucide-react';
import { useRoute } from '../context/RouteContext';
import { usePreferences } from '../context/PreferencesContext';
import { RouteCard } from '../components/RouteCard';
import { RouteComparison } from '../components/RouteComparison';
import { GoogleMap } from '../components/Map/GoogleMap';
import { ComputedRoute, Location, RoutingOptions } from '../types';
import { routeService } from '../services/route-service';

const RouteResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { routes, setRoutes, selectedRoute, setSelectedRoute, setIsLoading, isLoading, error, setError } = useRoute();
  const { preferences } = usePreferences();
  
  const [showComparison, setShowComparison] = useState(false);
  const [comparisonRoutes, setComparisonRoutes] = useState<ComputedRoute[]>([]);
  const [routeRequestData, setRouteRequestData] = useState<{
    fromLocation: Location;
    toLocation: Location;
    routingOptions: RoutingOptions;
  } | null>(null);

  useEffect(() => {
    // Get route data from navigation state
    const state = location.state as {
      fromLocation: Location;
      toLocation: Location;
      routingOptions: RoutingOptions;
    } | null;

    if (state) {
      setRouteRequestData(state);
      searchRoutes(state.fromLocation, state.toLocation, state.routingOptions);
    } else if (routes.length === 0) {
      // If no routes and no state, redirect to home
      navigate('/');
    }
  }, [location.state]);

  const searchRoutes = async (
    fromLocation: Location,
    toLocation: Location,
    routingOptions: RoutingOptions
  ) => {
    setIsLoading(true);
    setError(null);

    try {
      const routeResults = await routeService.planRoutes({
        from: fromLocation,
        to: toLocation,
        ...routingOptions,
      });

      setRoutes(routeResults.routes);
      if (routeResults.routes.length > 0) {
        setSelectedRoute(routeResults.routes[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to find routes');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRouteSelect = (route: ComputedRoute) => {
    setSelectedRoute(route);
  };

  const handleCompareRoutes = () => {
    if (routes.length >= 2) {
      setComparisonRoutes(routes.slice(0, 3)); // Compare top 3 routes
      setShowComparison(true);
    }
  };

  const handleNavigateRoute = () => {
    if (selectedRoute) {
      navigate('/navigate', { state: { route: selectedRoute } });
    }
  };

  const handleSaveRoute = (route: ComputedRoute) => {
    // Implementation would save to local storage via storage service
    console.log('Saving route:', route.id);
  };

  const handleRefreshRoutes = () => {
    if (routeRequestData) {
      searchRoutes(
        routeRequestData.fromLocation,
        routeRequestData.toLocation,
        routeRequestData.routingOptions
      );
    }
  };

  const getOptimizationLabel = (optimization: string) => {
    switch (optimization) {
      case 'time': return 'Fastest Routes';
      case 'cost': return 'Cheapest Routes';
      case 'balanced': return 'Balanced Routes';
      default: return 'Routes';
    }
  };

  if (showComparison) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <button
              onClick={() => setShowComparison(false)}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className="h-5 w-5" />
              <span>Back to Routes</span>
            </button>
            <h1 className="text-xl font-semibold text-gray-900">Route Comparison</h1>
            <div className="w-24"></div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 py-6">
          <RouteComparison routes={comparisonRoutes} onRouteSelect={handleRouteSelect} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>New Search</span>
          </button>
          
          <div className="text-center">
            <h1 className="text-xl font-semibold text-gray-900">
              {routeRequestData ? getOptimizationLabel(routeRequestData.routingOptions.optimization) : 'Routes'}
            </h1>
            {routeRequestData && (
              <p className="text-sm text-gray-500">
                {routeRequestData.fromLocation.address} → {routeRequestData.toLocation.address}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRefreshRoutes}
              disabled={isLoading}
              className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100"
              title="Refresh routes"
            >
              <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            
            {routes.length >= 2 && (
              <button
                onClick={handleCompareRoutes}
                className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <GitCompare className="h-4 w-4" />
                <span>Compare</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Routes List */}
          <div className="space-y-4">
            {isLoading && (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-500">Finding best routes...</p>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <p className="text-red-800">{error}</p>
                <button
                  onClick={handleRefreshRoutes}
                  className="mt-2 text-red-600 hover:text-red-800 font-medium"
                >
                  Try again
                </button>
              </div>
            )}

            {routes.length === 0 && !isLoading && !error && (
              <div className="text-center py-8">
                <p className="text-gray-500">No routes found. Try adjusting your preferences.</p>
              </div>
            )}

            {routes.map((route, index) => (
              <RouteCard
                key={route.id}
                route={route}
                isSelected={selectedRoute?.id === route.id}
                onSelect={() => handleRouteSelect(route)}
                onSave={() => handleSaveRoute(route)}
                rank={index + 1}
              />
            ))}

            {/* Action Buttons */}
            {selectedRoute && (
              <div className="pt-4 space-y-3">
                <button
                  onClick={handleNavigateRoute}
                  className="w-full flex items-center justify-center space-x-2 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700"
                >
                  <Navigation className="h-5 w-5" />
                  <span>Start Navigation</span>
                </button>
                
                <button
                  onClick={() => handleSaveRoute(selectedRoute)}
                  className="w-full flex items-center justify-center space-x-2 bg-gray-600 text-white py-3 rounded-lg hover:bg-gray-700"
                >
                  <Save className="h-5 w-5" />
                  <span>Save Route</span>
                </button>
              </div>
            )}
          </div>

          {/* Map */}
          <div className="lg:sticky lg:top-24 h-96 lg:h-[calc(100vh-8rem)]">
            <GoogleMap
              routes={routes}
              selectedRoute={selectedRoute}
              className="h-full rounded-lg"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default RouteResultsPage;