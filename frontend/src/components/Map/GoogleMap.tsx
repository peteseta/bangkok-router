import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { ComputedRoute, Station, Coordinates } from '../../types';

interface GoogleMapProps {
  center?: Coordinates;
  zoom?: number;
  routes?: ComputedRoute[];
  selectedRoute?: ComputedRoute | null;
  stations?: Station[];
  onMapLoad?: (map: google.maps.Map) => void;
  onLocationSelect?: (coordinates: Coordinates, address?: string) => void;
  showUserLocation?: boolean;
  className?: string;
}

export const GoogleMap: React.FC<GoogleMapProps> = ({
  center = { lat: 13.7563, lng: 100.5018 }, // Default to Bangkok center
  zoom = 12,
  routes = [],
  selectedRoute,
  stations = [],
  onMapLoad,
  onLocationSelect,
  showUserLocation = true,
  className = 'w-full h-full',
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const routeRenderersRef = useRef<google.maps.DirectionsRenderer[]>([]);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const routePolylinesRef = useRef<google.maps.Polyline[]>([]);
  const routeMarkersRef = useRef<google.maps.Marker[]>([]);
  const routeInfoWindowsRef = useRef<google.maps.InfoWindow[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);

  // Initialize Google Maps
  useEffect(() => {
    const initMap = async () => {
      try {
        const loader = new Loader({
          apiKey: (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '',
          version: 'weekly',
          libraries: ['places', 'geometry'],
        });

        await loader.load();

        if (!mapRef.current) return;

        const map = new google.maps.Map(mapRef.current, {
          center,
          zoom,
          mapTypeId: google.maps.MapTypeId.ROADMAP,
          mapTypeControl: false,
          fullscreenControl: false,
          streetViewControl: false,
          styles: [
            {
              featureType: 'transit',
              elementType: 'labels.icon',
              stylers: [{ visibility: 'on' }],
            },
            {
              featureType: 'transit.line',
              stylers: [{ visibility: 'on' }],
            },
          ],
          gestureHandling: 'greedy',
        });

        mapInstanceRef.current = map;

        // Add click listener for location selection
        if (onLocationSelect) {
          map.addListener('click', async (event: google.maps.MapMouseEvent) => {
            if (event.latLng) {
              const lat = event.latLng.lat();
              const lng = event.latLng.lng();
              
              try {
                // Reverse geocode to get address
                const geocoder = new google.maps.Geocoder();
                const response = await geocoder.geocode({
                  location: { lat, lng },
                });
                
                const address = response.results[0]?.formatted_address;
                onLocationSelect({ lat, lng }, address);
              } catch (error) {
                console.error('Reverse geocoding failed:', error);
                onLocationSelect({ lat, lng });
              }
            }
          });
        }

        setIsLoaded(true);
        onMapLoad?.(map);

        console.log('📍 Google Maps initialized');
      } catch (error) {
        console.error('Failed to load Google Maps:', error);
      }
    };

    initMap();
  }, [center.lat, center.lng, zoom, onMapLoad, onLocationSelect]);

  // Get user location
  useEffect(() => {
    if (showUserLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(location);
          
          // Add user location marker
          if (mapInstanceRef.current) {
            new google.maps.Marker({
              position: location,
              map: mapInstanceRef.current,
              title: 'Your Location',
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
              },
            });
          }
        },
        (error) => {
          console.warn('Could not get user location:', error);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, [showUserLocation]);

  // Render transit stations
  useEffect(() => {
    if (!mapInstanceRef.current || !isLoaded) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];

    stations.forEach(station => {
      const marker = new google.maps.Marker({
        position: station.coordinates,
        map: mapInstanceRef.current,
        title: `${station.name} (${station.type} ${station.line})`,
        icon: getStationIcon(station.type),
      });

      // Add info window
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div class="p-2">
            <h3 class="font-semibold text-gray-900">${station.nameEn}</h3>
            <p class="text-sm text-gray-600">${station.nameTh}</p>
            <div class="flex items-center gap-2 mt-1">
              <span class="px-2 py-1 text-xs rounded font-medium ${getLineColor(station.type, station.line)}">
                ${station.type} ${station.line}
              </span>
            </div>
          </div>
        `,
      });

      marker.addListener('click', () => {
        infoWindow.open(mapInstanceRef.current, marker);
      });

      markersRef.current.push(marker);
    });
  }, [stations, isLoaded]);

  // Render routes
  useEffect(() => {
    if (!mapInstanceRef.current || !isLoaded) return;

    // Clear ALL existing route elements
    clearRouteElements();

    if (selectedRoute) {
      // Render only selected route with detailed styling
      renderDetailedRoute(selectedRoute, 0);
    } else if (routes.length > 0) {
      // Render all routes with different colors
      routes.forEach((route, index) => {
        renderRoute(route, index);
      });
    }
  }, [routes, selectedRoute, isLoaded]);

  // Helper function to clear all route-related map elements
  const clearRouteElements = useCallback(() => {
    // Clear route renderers
    routeRenderersRef.current.forEach(renderer => renderer.setMap(null));
    routeRenderersRef.current = [];

    // Clear route polylines
    routePolylinesRef.current.forEach(polyline => polyline.setMap(null));
    routePolylinesRef.current = [];

    // Clear route markers (start/end points)
    routeMarkersRef.current.forEach(marker => marker.setMap(null));
    routeMarkersRef.current = [];

    // Clear info windows
    routeInfoWindowsRef.current.forEach(infoWindow => infoWindow.close());
    routeInfoWindowsRef.current = [];
  }, []);

  const renderRoute = useCallback((route: ComputedRoute, index: number) => {
    if (!mapInstanceRef.current) return;

    route.segments.forEach((segment, segmentIndex) => {
      if (segment.type === 'transit' && segment.polyline) {
        const path = google.maps.geometry.encoding.decodePath(segment.polyline);
        
        const polyline = new google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: getRouteColor(index),
          strokeOpacity: 0.8,
          strokeWeight: 4,
          map: mapInstanceRef.current,
        });

        // Track the polyline for cleanup
        routePolylinesRef.current.push(polyline);

        // Add route info window
        const midPoint = path[Math.floor(path.length / 2)];
        const infoWindow = new google.maps.InfoWindow({
          position: midPoint,
          content: `
            <div class="p-2 text-sm">
              <div class="font-medium">${segment.transitDetails?.system} ${segment.transitDetails?.line}</div>
              <div class="text-gray-600">${segment.estimatedDurationMinutes} min • ${segment.estimatedCost}฿</div>
            </div>
          `,
        });

        // Track the info window for cleanup
        routeInfoWindowsRef.current.push(infoWindow);

        polyline.addListener('click', () => {
          infoWindow.open(mapInstanceRef.current);
        });
      } else if ((segment.type === 'grabBike' || segment.type === 'walking') && segment.polyline) {
        const path = google.maps.geometry.encoding.decodePath(segment.polyline);
        
        const polyline = new google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: segment.type === 'grabBike' ? '#FF6B35' : '#34D399',
          strokeOpacity: 0.7,
          strokeWeight: 3,
          ...(segment.type === 'walking' && {
            icons: [{
              icon: { path: 'M 0,-1 0,1', strokeOpacity: 1 },
              offset: '0',
              repeat: '20px'
            }]
          }),
          map: mapInstanceRef.current,
        });

        // Track the polyline for cleanup
        routePolylinesRef.current.push(polyline);
      }
    });
  }, []);

  const renderDetailedRoute = useCallback((route: ComputedRoute, index: number) => {
    if (!mapInstanceRef.current) return;

    const bounds = new google.maps.LatLngBounds();

    route.segments.forEach((segment, segmentIndex) => {
      // Add start/end markers for segments
      if (segmentIndex === 0) {
        const startMarker = new google.maps.Marker({
          position: segment.fromCoordinates,
          map: mapInstanceRef.current,
          title: 'Start',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: '#22C55E',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        });
        routeMarkersRef.current.push(startMarker);
        bounds.extend(segment.fromCoordinates);
      }

      if (segmentIndex === route.segments.length - 1) {
        const endMarker = new google.maps.Marker({
          position: segment.toCoordinates,
          map: mapInstanceRef.current,
          title: 'Destination',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: '#EF4444',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        });
        routeMarkersRef.current.push(endMarker);
        bounds.extend(segment.toCoordinates);
      }

      // Render segment polyline
      if (segment.polyline) {
        const path = google.maps.geometry.encoding.decodePath(segment.polyline);
        path.forEach(point => bounds.extend(point));

        const polyline = new google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: getSegmentColor(segment.type),
          strokeOpacity: 0.9,
          strokeWeight: 6,
          ...(segment.type === 'walking' && {
            icons: [{
              icon: { path: 'M 0,-1 0,1', strokeOpacity: 1 },
              offset: '0',
              repeat: '20px'
            }]
          }),
          map: mapInstanceRef.current,
        });

        // Track the polyline for cleanup
        routePolylinesRef.current.push(polyline);

        // Add segment info
        const midPoint = path[Math.floor(path.length / 2)];
        const infoWindow = new google.maps.InfoWindow({
          position: midPoint,
          content: `
            <div class="p-3">
              <div class="font-medium text-lg mb-2">${getSegmentTitle(segment)}</div>
              <div class="space-y-1 text-sm">
                <div class="flex justify-between">
                  <span>Duration:</span>
                  <span class="font-medium">${segment.estimatedDurationMinutes} min</span>
                </div>
                <div class="flex justify-between">
                  <span>Cost:</span>
                  <span class="font-medium">${segment.estimatedCost}฿</span>
                </div>
                <div class="flex justify-between">
                  <span>Distance:</span>
                  <span class="font-medium">${segment.distanceKm.toFixed(1)} km</span>
                </div>
              </div>
            </div>
          `,
        });

        // Track the info window for cleanup
        routeInfoWindowsRef.current.push(infoWindow);

        polyline.addListener('click', () => {
          infoWindow.open(mapInstanceRef.current);
        });
      }
    });

    // Fit map to route bounds
    mapInstanceRef.current.fitBounds(bounds, 50);
  }, []);

  return (
    <div className={className}>
      <div ref={mapRef} className="w-full h-full rounded-lg" />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Loading map...</p>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper functions
function getStationIcon(type: string): google.maps.Icon {
  const colors = {
    BTS: '#00A651',
    MRT: '#0066A4',
    ARL: '#E31E24',
  };

  return {
    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12">
        <circle cx="6" cy="6" r="5" fill="${colors[type as keyof typeof colors] || '#666666'}" stroke="#ffffff" stroke-width="2"/>
      </svg>
    `),
    scaledSize: new google.maps.Size(12, 12),
    anchor: new google.maps.Point(6, 6),
  };
}

function getLineColor(type: string, line: string): string {
  const colors = {
    'BTS-Sukhumvit': 'bg-green-100 text-green-800',
    'BTS-Silom': 'bg-blue-100 text-blue-800',
    'MRT-Blue': 'bg-blue-100 text-blue-800',
    'MRT-Purple': 'bg-purple-100 text-purple-800',
    'ARL-Airport Rail Link': 'bg-red-100 text-red-800',
  };

  return colors[`${type}-${line}` as keyof typeof colors] || 'bg-gray-100 text-gray-800';
}

function getRouteColor(index: number): string {
  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];
  return colors[index % colors.length];
}

function getSegmentColor(type: string): string {
  switch (type) {
    case 'transit':
      return '#3B82F6';
    case 'grabBike':
      return '#FF6B35';
    case 'walking':
      return '#34D399';
    default:
      return '#6B7280';
  }
}

function getSegmentTitle(segment: any): string {
  switch (segment.type) {
    case 'transit':
      return `${segment.transitDetails?.system} ${segment.transitDetails?.line}`;
    case 'grabBike':
      return 'GrabBike';
    case 'walking':
      return 'Walking';
    default:
      return 'Travel';
  }
}

export default GoogleMap;