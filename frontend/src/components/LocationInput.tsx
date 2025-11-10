import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Crosshair, X } from 'lucide-react';
import { Location } from '@/types';
import { placesService } from '@/services/places-service';

interface LocationInputProps {
  placeholder: string;
  value: string;
  onLocationSelect: (location: Location) => void;
  icon?: React.ReactNode;
  showCurrentLocation?: boolean;
  onCurrentLocation?: () => void;
  className?: string;
}

export const LocationInput: React.FC<LocationInputProps> = ({
  placeholder,
  value,
  onLocationSelect,
  icon,
  showCurrentLocation = false,
  onCurrentLocation,
  className = '',
}) => {
  const [inputValue, setInputValue] = useState(value);
  const [suggestions, setSuggestions] = useState<Location[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionTimeoutRef = useRef<number>();

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    
    // Clear existing timeout
    if (suggestionTimeoutRef.current) {
      clearTimeout(suggestionTimeoutRef.current);
    }
    
    // Set new timeout for suggestions
    if (newValue.length > 2) {
      suggestionTimeoutRef.current = setTimeout(() => {
        fetchSuggestions(newValue);
      }, 300);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const fetchSuggestions = async (query: string) => {
    setIsLoading(true);
    try {
      // Use real places search service with Bangkok-specific data
      const results = await placesService.searchPlaces(query);
      
      setSuggestions(results);
      setShowSuggestions(results.length > 0);
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
      setSuggestions([]);
      setShowSuggestions(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionSelect = (location: Location) => {
    setInputValue(location.address || '');
    onLocationSelect(location);
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleClear = () => {
    setInputValue('');
    setShowSuggestions(false);
    setSuggestions([]);
  };

  const handleCurrentLocation = () => {
    if (onCurrentLocation) {
      onCurrentLocation();
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        {/* Icon */}
        {icon && (
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
            {icon}
          </div>
        )}
        
        {/* Input */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          className={`w-full px-4 py-3 pr-20 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            icon ? 'pl-10' : ''
          }`}
        />
        
        {/* Clear button */}
        {inputValue && (
          <button
            onClick={handleClear}
            className="absolute right-12 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        
        {/* Current location button */}
        {showCurrentLocation && (
          <button
            onClick={handleCurrentLocation}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 text-blue-500 hover:text-blue-700"
            title="Use current location"
          >
            <Crosshair className="h-5 w-5" />
          </button>
        )}
      </div>
      
      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
        </div>
      )}
      
      {/* Suggestions dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion.placeId || index}
              onClick={() => handleSuggestionSelect(suggestion)}
              className="w-full px-4 py-3 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 flex items-center space-x-3"
            >
              <MapPin className="h-4 w-4 text-gray-400 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium text-gray-900">
                  {suggestion.address}
                </div>
                <div className="text-xs text-gray-500">
                  {suggestion.lat.toFixed(4)}, {suggestion.lng.toFixed(4)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};