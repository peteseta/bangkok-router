import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import HomePage from '@/pages/HomePage';
import RouteResultsPage from '@/pages/RouteResultsPage';
import NavigationPage from '@/pages/NavigationPage';
import SettingsPage from '@/pages/SettingsPage';
import SavedRoutesPage from '@/pages/SavedRoutesPage';
import { AppState, UserPreferences } from '@/types';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { RouteProvider } from '@/context/RouteContext';
import ErrorBoundary from '@/components/ErrorBoundary';
import PWAPrompt from '@/components/PWAPrompt';
import '@/styles/globals.css';

// Initialize default preferences
const defaultPreferences: UserPreferences = {
  id: 1,
  language: 'en',
  defaultOptimization: 'balanced',
  useFlatFare: false,
  maxWalkingDistance: 800,
  maxGrabBikeDistance: 10,
  preferredLines: [],
  avoidedStations: [],
  updatedAt: new Date(),
};

function App() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <ErrorBoundary>
      <PreferencesProvider defaultPreferences={defaultPreferences}>
        <RouteProvider>
          <Router>
            <div className="min-h-screen bg-gray-50">
              {/* Offline indicator */}
              {!isOnline && (
                <div className="bg-yellow-500 text-white px-4 py-2 text-center text-sm">
                  You're offline. Some features may be limited.
                </div>
              )}

              {/* Main app routes */}
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/routes" element={<RouteResultsPage />} />
                <Route path="/navigate" element={<NavigationPage />} />
                <Route path="/saved" element={<SavedRoutesPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>

              {/* PWA install prompt */}
              <PWAPrompt />
              
              {/* Toast notifications */}
              <Toaster
                position="top-center"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: '#363636',
                    color: '#fff',
                  },
                  success: {
                    duration: 3000,
                    iconTheme: {
                      primary: '#22C55E',
                      secondary: '#fff',
                    },
                  },
                  error: {
                    duration: 5000,
                    iconTheme: {
                      primary: '#EF4444',
                      secondary: '#fff',
                    },
                  },
                }}
              />
            </div>
          </Router>
        </RouteProvider>
      </PreferencesProvider>
    </ErrorBoundary>
  );
}

export default App;