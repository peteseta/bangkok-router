import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart, Trash2, Search, Filter } from 'lucide-react';
import { SavedRoute } from '@/types';
import { storageService } from '@/services/storage-service';

const SavedRoutesPage: React.FC = () => {
  const navigate = useNavigate();
  const [savedRoutes, setSavedRoutes] = useState<SavedRoute[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSavedRoutes();
  }, []);

  const loadSavedRoutes = () => {
    try {
      const routes = storageService.getSavedRoutes();
      setSavedRoutes(routes);
    } catch (error) {
      console.error('Failed to load saved routes:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRoute = (routeId: string) => {
    try {
      storageService.deleteSavedRoute(routeId);
      setSavedRoutes(prev => prev.filter(route => route.id !== routeId));
    } catch (error) {
      console.error('Failed to delete route:', error);
    }
  };

  const handleUseRoute = (route: SavedRoute) => {
    navigate('/routes', {
      state: {
        fromLocation: { ...route.fromCoordinates, address: route.fromAddress },
        toLocation: { ...route.toCoordinates, address: route.toAddress },
        routingOptions: {
          optimization: 'balanced',
          useFlatFare: false,
          maxWalkingDistance: 800,
          maxGrabBikeDistance: 10,
        }
      }
    });
  };

  const filteredRoutes = savedRoutes.filter(route =>
    route.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    route.fromAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
    route.toAddress.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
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
            <span>Back</span>
          </button>
          
          <h1 className="text-xl font-semibold text-gray-900">Saved Routes</h1>
          <div className="w-16"></div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search saved routes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Routes List */}
        {filteredRoutes.length === 0 ? (
          <div className="text-center py-12">
            <Heart className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {savedRoutes.length === 0 ? 'No saved routes yet' : 'No routes match your search'}
            </h3>
            <p className="text-gray-500 mb-6">
              {savedRoutes.length === 0 
                ? 'Save your favorite routes for quick access later.'
                : 'Try a different search term.'}
            </p>
            {savedRoutes.length === 0 && (
              <button
                onClick={() => navigate('/')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
              >
                Plan Your First Route
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRoutes.map((route) => (
              <div key={route.id} className="bg-white rounded-lg border border-gray-200 p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <h3 className="font-semibold text-gray-900">{route.name}</h3>
                      {route.isFavorite && (
                        <Heart className="h-4 w-4 text-red-500 fill-current" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600">
                      {route.fromAddress} → {route.toAddress}
                    </p>
                  </div>
                  
                  <button
                    onClick={() => handleDeleteRoute(route.id)}
                    className="p-2 text-gray-400 hover:text-red-500 rounded-full hover:bg-gray-100"
                    title="Delete route"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
                  <div>
                    <span className="text-gray-500">Duration:</span>
                    <span className="ml-2 font-medium">{formatDuration(route.totalDuration)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Cost:</span>
                    <span className="ml-2 font-medium">฿{route.totalCost}</span>
                  </div>
                </div>

                {route.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {route.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span>Used {route.usageCount} times</span>
                  <span>Last used: {new Date(route.lastUsed).toLocaleDateString()}</span>
                </div>

                <button
                  onClick={() => handleUseRoute(route)}
                  className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium"
                >
                  Use This Route
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default SavedRoutesPage;