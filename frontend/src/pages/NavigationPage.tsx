import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Navigation, Square, Volume2, VolumeX } from 'lucide-react';
import { ComputedRoute, NavigationState, NavigationStep } from '@/types';

const NavigationPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [route, setRoute] = useState<ComputedRoute | null>(null);
  const [navigationState, setNavigationState] = useState<NavigationState>({
    isNavigating: false,
    currentStep: 0,
    steps: [],
    userLocation: null,
    estimatedTimeRemaining: 0,
  });
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const state = location.state as { route: ComputedRoute } | null;
    if (state?.route) {
      setRoute(state.route);
      initializeNavigation(state.route);
    } else {
      navigate('/');
    }
  }, [location.state, navigate]);

  const initializeNavigation = (route: ComputedRoute) => {
    // Convert route segments to navigation steps
    const steps: NavigationStep[] = [];
    let stepId = 0;

    route.segments.forEach((segment) => {
      segment.instructions.forEach((instruction) => {
        steps.push({
          id: `step-${stepId++}`,
          instruction,
          distance: segment.distanceKm * 1000 / segment.instructions.length, // Rough estimate
          duration: segment.estimatedDurationMinutes / segment.instructions.length,
          type: segment.type,
          completed: false,
        });
      });
    });

    setNavigationState({
      isNavigating: false,
      currentStep: 0,
      steps,
      userLocation: null,
      estimatedTimeRemaining: route.totalDurationMinutes,
    });
  };

  const startNavigation = () => {
    setNavigationState(prev => ({ ...prev, isNavigating: true }));
    
    // Request location permission and start tracking
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setNavigationState(prev => ({
            ...prev,
            userLocation: {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            },
          }));
        },
        (error) => {
          console.error('Location error:', error);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const stopNavigation = () => {
    setNavigationState(prev => ({ ...prev, isNavigating: false }));
  };

  const nextStep = () => {
    setNavigationState(prev => {
      if (prev.currentStep < prev.steps.length - 1) {
        const newSteps = [...prev.steps];
        newSteps[prev.currentStep].completed = true;
        
        return {
          ...prev,
          currentStep: prev.currentStep + 1,
          steps: newSteps,
          estimatedTimeRemaining: Math.max(0, prev.estimatedTimeRemaining - newSteps[prev.currentStep].duration),
        };
      }
      return prev;
    });
  };

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatDistance = (meters: number): string => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)}km`;
    }
    return `${Math.round(meters)}m`;
  };

  const getCurrentStep = () => {
    return navigationState.steps[navigationState.currentStep];
  };

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'walking':
        return '🚶';
      case 'grabBike':
        return '🛵';
      case 'transit':
        return '🚇';
      default:
        return '📍';
    }
  };

  if (!route) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const currentStep = getCurrentStep();

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center space-x-2 text-gray-300 hover:text-white"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Exit Navigation</span>
          </button>
          
          <div className="text-center">
            <h1 className="text-lg font-semibold">Navigation</h1>
            <p className="text-sm text-gray-300">
              {formatDuration(navigationState.estimatedTimeRemaining)} remaining
            </p>
          </div>

          <button
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 text-gray-300 hover:text-white rounded-full hover:bg-gray-700"
          >
            {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {!navigationState.isNavigating ? (
          /* Pre-Navigation View */
          <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="bg-gray-800 rounded-lg p-6 mb-6">
              <h2 className="text-xl font-semibold mb-4">Ready to start navigation?</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-400">{formatDuration(route.totalDurationMinutes)}</div>
                  <div className="text-sm text-gray-400">Total Time</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400">฿{route.totalCost}</div>
                  <div className="text-sm text-gray-400">Total Cost</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-400">{route.totalDistanceKm.toFixed(1)}km</div>
                  <div className="text-sm text-gray-400">Distance</div>
                </div>
              </div>

              <button
                onClick={startNavigation}
                className="w-full bg-blue-600 text-white py-4 rounded-lg hover:bg-blue-700 font-medium text-lg flex items-center justify-center space-x-2"
              >
                <Navigation className="h-6 w-6" />
                <span>Start Navigation</span>
              </button>
            </div>

            {/* Route Preview */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Route Overview</h3>
              <div className="space-y-3">
                {navigationState.steps.map((step, index) => (
                  <div key={step.id} className="flex items-center space-x-3 p-3 bg-gray-700 rounded">
                    <span className="text-2xl">{getStepIcon(step.type)}</span>
                    <div className="flex-1">
                      <div className="font-medium">{step.instruction}</div>
                      <div className="text-sm text-gray-400">
                        {formatDistance(step.distance)} • {formatDuration(step.duration)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active Navigation View */
          <div className="h-full flex flex-col">
            {/* Current Step Display */}
            <div className="bg-gray-800 p-6 text-center">
              <div className="text-6xl mb-4">{getStepIcon(currentStep?.type || 'walking')}</div>
              <div className="text-2xl font-bold mb-2">{currentStep?.instruction}</div>
              <div className="text-lg text-gray-300">
                {formatDistance(currentStep?.distance || 0)} • {formatDuration(currentStep?.duration || 0)}
              </div>
            </div>

            {/* Progress */}
            <div className="bg-gray-700 px-6 py-4">
              <div className="flex justify-between text-sm mb-2">
                <span>Step {navigationState.currentStep + 1} of {navigationState.steps.length}</span>
                <span>{Math.round(((navigationState.currentStep + 1) / navigationState.steps.length) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-600 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ 
                    width: `${((navigationState.currentStep + 1) / navigationState.steps.length) * 100}%` 
                  }}
                ></div>
              </div>
            </div>

            {/* Map Area (Placeholder) */}
            <div className="flex-1 bg-gray-600 flex items-center justify-center">
              <div className="text-center text-gray-400">
                <Navigation className="h-16 w-16 mx-auto mb-4" />
                <p className="text-lg">Map integration would go here</p>
                <p className="text-sm">Google Maps or alternative mapping service</p>
              </div>
            </div>

            {/* Navigation Controls */}
            <div className="bg-gray-800 p-4 flex justify-between">
              <button
                onClick={stopNavigation}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                <Square className="h-4 w-4" />
                <span>Stop</span>
              </button>

              <button
                onClick={nextStep}
                disabled={navigationState.currentStep >= navigationState.steps.length - 1}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next Step
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default NavigationPage;