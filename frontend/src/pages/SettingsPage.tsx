import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, RotateCcw, Download, Upload } from 'lucide-react';
import { usePreferences } from '@/context/PreferencesContext';
import { UserPreferences } from '@/types';

const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { preferences, updatePreferences } = usePreferences();
  const [localPreferences, setLocalPreferences] = useState<UserPreferences>(preferences);
  const [hasChanges, setHasChanges] = useState(false);

  const handlePreferenceChange = (key: keyof UserPreferences, value: any) => {
    setLocalPreferences(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    try {
      await updatePreferences(localPreferences);
      setHasChanges(false);
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }
  };

  const handleReset = () => {
    setLocalPreferences(preferences);
    setHasChanges(false);
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(preferences, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bangkok-routes-preferences.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedPrefs = JSON.parse(e.target?.result as string);
          setLocalPreferences({ ...importedPrefs, updatedAt: new Date() });
          setHasChanges(true);
        } catch (error) {
          console.error('Failed to import preferences:', error);
          alert('Invalid preferences file');
        }
      };
      reader.readAsText(file);
    }
  };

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
          
          <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
          
          <div className="flex items-center space-x-2">
            {hasChanges && (
              <>
                <button
                  onClick={handleReset}
                  className="flex items-center space-x-1 px-3 py-2 text-gray-600 hover:text-gray-800"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
                <button
                  onClick={handleSave}
                  className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Save className="h-4 w-4" />
                  <span>Save</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        <div className="space-y-6">
          {/* Language Settings */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Language</h2>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="language"
                  value="en"
                  checked={localPreferences.language === 'en'}
                  onChange={(e) => handlePreferenceChange('language', e.target.value)}
                  className="mr-3"
                />
                <span>English</span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="language"
                  value="th"
                  checked={localPreferences.language === 'th'}
                  onChange={(e) => handlePreferenceChange('language', e.target.value)}
                  className="mr-3"
                />
                <span>ไทย (Thai)</span>
              </label>
            </div>
          </div>

          {/* Route Optimization */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Default Route Optimization</h2>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="optimization"
                  value="time"
                  checked={localPreferences.defaultOptimization === 'time'}
                  onChange={(e) => handlePreferenceChange('defaultOptimization', e.target.value)}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium">Fastest Route</div>
                  <div className="text-sm text-gray-500">Minimize travel time</div>
                </div>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="optimization"
                  value="cost"
                  checked={localPreferences.defaultOptimization === 'cost'}
                  onChange={(e) => handlePreferenceChange('defaultOptimization', e.target.value)}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium">Cheapest Route</div>
                  <div className="text-sm text-gray-500">Minimize travel cost</div>
                </div>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="optimization"
                  value="balanced"
                  checked={localPreferences.defaultOptimization === 'balanced'}
                  onChange={(e) => handlePreferenceChange('defaultOptimization', e.target.value)}
                  className="mr-3"
                />
                <div>
                  <div className="font-medium">Balanced Route</div>
                  <div className="text-sm text-gray-500">Balance time, cost, and comfort</div>
                </div>
              </label>
            </div>
          </div>

          {/* Fare Settings */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Fare Preferences</h2>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">20฿ Flat Fare Policy</div>
                <div className="text-sm text-gray-500">
                  Use flat fare for all transit systems instead of distance-based pricing
                </div>
              </div>
              <button
                onClick={() => handlePreferenceChange('useFlatFare', !localPreferences.useFlatFare)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  localPreferences.useFlatFare ? 'bg-blue-600' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    localPreferences.useFlatFare ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Distance Settings */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Distance Preferences</h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum Walking Distance: {localPreferences.maxWalkingDistance}m
                </label>
                <input
                  type="range"
                  min="100"
                  max="2000"
                  step="100"
                  value={localPreferences.maxWalkingDistance}
                  onChange={(e) => handlePreferenceChange('maxWalkingDistance', Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>100m</span>
                  <span>2km</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Maximum GrabBike Distance: {localPreferences.maxGrabBikeDistance}km
                </label>
                <input
                  type="range"
                  min="1"
                  max="25"
                  step="1"
                  value={localPreferences.maxGrabBikeDistance}
                  onChange={(e) => handlePreferenceChange('maxGrabBikeDistance', Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>1km</span>
                  <span>25km</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transit Line Preferences */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Transit Line Preferences</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Preferred Lines</h3>
                <div className="grid grid-cols-2 gap-2">
                  {['bts-sukhumvit', 'bts-silom', 'mrt-blue', 'mrt-purple', 'arl'].map((line) => (
                    <label key={line} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={localPreferences.preferredLines.includes(line)}
                        onChange={(e) => {
                          const updated = e.target.checked
                            ? [...localPreferences.preferredLines, line]
                            : localPreferences.preferredLines.filter(l => l !== line);
                          handlePreferenceChange('preferredLines', updated);
                        }}
                        className="mr-2"
                      />
                      <span className="text-sm">
                        {line.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Data Management */}
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Data Management</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Export Preferences</div>
                  <div className="text-sm text-gray-500">Download your settings as a backup</div>
                </div>
                <button
                  onClick={handleExport}
                  className="flex items-center space-x-2 px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  <Download className="h-4 w-4" />
                  <span>Export</span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Import Preferences</div>
                  <div className="text-sm text-gray-500">Restore settings from a backup file</div>
                </div>
                <label className="flex items-center space-x-2 px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span>Import</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SettingsPage;