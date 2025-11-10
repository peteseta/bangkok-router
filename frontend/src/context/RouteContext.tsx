import React, { createContext, useContext, useState, ReactNode } from 'react';
import { ComputedRoute, Location, RoutingOptions } from '@/types';

interface RouteContextType {
  fromLocation: Location | null;
  toLocation: Location | null;
  routes: ComputedRoute[];
  selectedRoute: ComputedRoute | null;
  routingOptions: RoutingOptions;
  isLoading: boolean;
  error: string | null;
  setFromLocation: (location: Location | null) => void;
  setToLocation: (location: Location | null) => void;
  setRoutes: (routes: ComputedRoute[]) => void;
  setSelectedRoute: (route: ComputedRoute | null) => void;
  setRoutingOptions: (options: RoutingOptions) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearRoutes: () => void;
}

const RouteContext = createContext<RouteContextType | undefined>(undefined);

interface RouteProviderProps {
  children: ReactNode;
}

export const RouteProvider: React.FC<RouteProviderProps> = ({ children }) => {
  const [fromLocation, setFromLocation] = useState<Location | null>(null);
  const [toLocation, setToLocation] = useState<Location | null>(null);
  const [routes, setRoutes] = useState<ComputedRoute[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<ComputedRoute | null>(null);
  const [routingOptions, setRoutingOptions] = useState<RoutingOptions>({
    optimization: 'balanced',
    useFlatFare: false,
    maxWalkingDistance: 800,
    maxGrabBikeDistance: 10,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearRoutes = () => {
    setRoutes([]);
    setSelectedRoute(null);
    setError(null);
  };

  return (
    <RouteContext.Provider
      value={{
        fromLocation,
        toLocation,
        routes,
        selectedRoute,
        routingOptions,
        isLoading,
        error,
        setFromLocation,
        setToLocation,
        setRoutes,
        setSelectedRoute,
        setRoutingOptions,
        setIsLoading,
        setError,
        clearRoutes,
      }}
    >
      {children}
    </RouteContext.Provider>
  );
};

export const useRoute = (): RouteContextType => {
  const context = useContext(RouteContext);
  if (!context) {
    throw new Error('useRoute must be used within a RouteProvider');
  }
  return context;
};