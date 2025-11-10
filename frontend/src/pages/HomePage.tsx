import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocationInput } from '@/components/LocationInput';
import { RouteOptions } from '@/components/RouteOptions';
import { Location, RoutingOptions } from '@/types';
import { usePreferences } from '@/context/PreferencesContext';
import { Clock, MapPin, Navigation, Settings } from 'lucide-react';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { preferences } = usePreferences();
  const [fromLocation, setFromLocation] = useState<Location | null>(null);
  const [toLocation, setToLocation] = useState<Location | null>(null);
  const [routingOptions, setRoutingOptions] = useState<RoutingOptions>({
    optimization: preferences.defaultOptimization,
    useFlatFare: preferences.useFlatFare,
    maxWalkingDistance: preferences.maxWalkingDistance,
    maxGrabBikeDistance: preferences.maxGrabBikeDistance,
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = async () => {
    if (!fromLocation || !toLocation) return;

    setIsLoading(true);
    
    // Navigate to results page with route data
    navigate('/routes', {
      state: {
        fromLocation,
        toLocation,
        routingOptions
      }
    });
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFromLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: 'Current Location'
          });
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Navigation className="h-8 w-8 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900">Bangkok Routes</h1>
          </div>
          <button
            onClick={() => navigate('/settings')}
            className="p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100"
          >
            <Settings className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {/* Route Search Form */}
        <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Plan Your Journey</h2>
          
          {/* Location Inputs */}
          <div className="space-y-4 mb-6">
            <LocationInput
              placeholder="From where?"
              value={fromLocation?.address || ''}
              onLocationSelect={setFromLocation}
              icon={<MapPin className="h-5 w-5 text-green-500" />}
              showCurrentLocation
              onCurrentLocation={getCurrentLocation}
            />
            
            <LocationInput
              placeholder="Where to?"
              value={toLocation?.address || ''}
              onLocationSelect={setToLocation}
              icon={<MapPin className="h-5 w-5 text-red-500" />}
            />
          </div>

          {/* Route Options */}
          <RouteOptions
            options={routingOptions}
            onOptionsChange={setRoutingOptions}
          />

          {/* Search Button */}
          <button
            onClick={handleSearch}
            disabled={!fromLocation || !toLocation || isLoading}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Searching...' : 'Find Routes'}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={() => navigate('/saved')}
            className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Saved Routes</h3>
                <p className="text-sm text-gray-500">Your favorite journeys</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => navigate('/navigate')}
            className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <Navigation className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Live Navigation</h3>
                <p className="text-sm text-gray-500">Turn-by-turn guidance</p>
              </div>
            </div>
          </button>

          <button
            onClick={() => navigate('/settings')}
            className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow text-left"
          >
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Settings className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Preferences</h3>
                <p className="text-sm text-gray-500">Customize your routes</p>
              </div>
            </div>
          </button>
        </div>
      </main>
    </div>
  );
};

export default HomePage;