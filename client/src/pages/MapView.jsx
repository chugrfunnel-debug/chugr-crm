import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom marker icons
const createIcon = (color) => new L.DivIcon({
  className: 'custom-div-icon',
  html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const collegeIcon = createIcon('#8B5CF6'); // Purple
const liquorIcon = createIcon('#06B6D4');  // Cyan
const smokeIcon = createIcon('#F97316');   // Orange
const profileIcon = createIcon('#10B981'); // Green

// Map center component
function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || map.getZoom());
    }
  }, [center, zoom, map]);
  return null;
}

function MapView() {
  const [colleges, setColleges] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [radiusMiles, setRadiusMiles] = useState(10);
  const [isSearching, setIsSearching] = useState(false);
  const [showColleges, setShowColleges] = useState(true);
  const [showProfiles, setShowProfiles] = useState(true);
  const [showSearchResults, setShowSearchResults] = useState(true);
  const [selectedStores, setSelectedStores] = useState([]);
  const [mapCenter, setMapCenter] = useState([39.8283, -98.5795]); // Center of USA
  const { error: showError, success, info } = useToast();

  useEffect(() => {
    loadInitialData();
  }, []);

  async function loadInitialData() {
    try {
      const [collegeData, profileData] = await Promise.all([
        api.getColleges({}), // Load all colleges
        api.getProfiles()
      ]);
      setColleges(collegeData);
      setProfiles(profileData.filter(p => p.lat && p.lng));
    } catch (err) {
      showError('Failed to load map data');
      console.error(err);
    }
  }

  async function handleCollegeClick(college) {
    setSelectedCollege(college);
    setMapCenter([parseFloat(college.lat), parseFloat(college.lng)]);
  }

  async function searchStoresNearCollege() {
    if (!selectedCollege) {
      showError('Please select a college first');
      return;
    }

    setIsSearching(true);
    setSearchResults([]);

    try {
      const result = await api.radiusSearch({
        collegeLat: selectedCollege.lat,
        collegeLng: selectedCollege.lng,
        collegeName: selectedCollege.name,
        radiusMiles
      });

      setSearchResults(result.stores);
      info(`Found ${result.stores.length} stores within ${radiusMiles} miles`);
    } catch (err) {
      showError('Failed to search stores. Make sure Google Places API is configured.');
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  }

  function toggleStoreSelection(store) {
    setSelectedStores(prev => {
      const exists = prev.find(s => s.placeId === store.placeId);
      if (exists) {
        return prev.filter(s => s.placeId !== store.placeId);
      }
      return [...prev, store];
    });
  }

  function selectAllStores() {
    setSelectedStores([...searchResults]);
  }

  function clearSelection() {
    setSelectedStores([]);
  }

  async function createLeadsFromSelected() {
    if (selectedStores.length === 0) {
      showError('Please select at least one store');
      return;
    }

    try {
      const profiles = selectedStores.map(store => ({
        storeName: store.name,
        storeType: store.storeType,
        address: store.address,
        lat: store.lat,
        lng: store.lng,
        googlePlaceId: store.placeId
      }));

      const result = await api.bulkCreateProfiles(profiles);
      success(`Created ${result.count} new leads!`);
      
      // Clear selection and refresh profiles
      setSelectedStores([]);
      const profileData = await api.getProfiles();
      setProfiles(profileData.filter(p => p.lat && p.lng));
    } catch (err) {
      showError('Failed to create leads');
      console.error(err);
    }
  }

  const radiusOptions = [5, 10, 15, 20, 25];

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Map View</h1>
          <p className="text-gray-500">212 colleges nationwide with 5,000+ students living on campus</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showColleges}
              onChange={(e) => setShowColleges(e.target.checked)}
              className="rounded"
            />
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-purple-500"></span>
              Colleges ({colleges.length})
            </span>
          </label>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showProfiles}
              onChange={(e) => setShowProfiles(e.target.checked)}
              className="rounded"
            />
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 rounded-full bg-green-500"></span>
              Your Leads ({profiles.length})
            </span>
          </label>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Map */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="h-[500px]">
            <MapContainer
              center={mapCenter}
              zoom={4}
              className="h-full w-full"
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapController center={mapCenter} zoom={selectedCollege ? 12 : null} />

              {/* College markers */}
              {showColleges && colleges.map(college => (
                <Marker
                  key={college.id}
                  position={[parseFloat(college.lat), parseFloat(college.lng)]}
                  icon={collegeIcon}
                  eventHandlers={{
                    click: () => handleCollegeClick(college)
                  }}
                >
                  <Popup>
                    <div className="text-sm">
                      <p className="font-bold">{college.name}</p>
                      <p className="text-gray-600">{college.city}, {college.state}</p>
                      <p className="text-gray-600">{parseInt(college.studentCount).toLocaleString()} students</p>
                      <button
                        onClick={() => handleCollegeClick(college)}
                        className="mt-2 text-cyan-600 hover:text-cyan-700 text-xs"
                      >
                        Search stores nearby →
                      </button>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Profile markers */}
              {showProfiles && profiles.map(profile => (
                <Marker
                  key={profile.id}
                  position={[parseFloat(profile.lat), parseFloat(profile.lng)]}
                  icon={profileIcon}
                >
                  <Popup>
                    <div className="text-sm">
                      <p className="font-bold">{profile.storeName}</p>
                      <p className="text-gray-600 capitalize">{profile.storeType?.replace('_', ' ')}</p>
                      <p className={`text-xs capitalize status-${profile.status} inline-block px-2 py-0.5 rounded mt-1`}>
                        {profile.status}
                      </p>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Search result markers */}
              {showSearchResults && searchResults.map(store => (
                <Marker
                  key={store.placeId}
                  position={[store.lat, store.lng]}
                  icon={store.storeType === 'liquor_store' ? liquorIcon : smokeIcon}
                >
                  <Popup>
                    <div className="text-sm">
                      <p className="font-bold">{store.name}</p>
                      <p className="text-gray-600">{store.address}</p>
                      <p className="text-gray-500 text-xs">{store.distanceFromCollege} mi away</p>
                      <a
                        href={store.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-600 hover:text-cyan-700 text-xs block mt-1"
                      >
                        View on Google Maps →
                      </a>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Radius circle */}
              {selectedCollege && (
                <Circle
                  center={[parseFloat(selectedCollege.lat), parseFloat(selectedCollege.lng)]}
                  radius={radiusMiles * 1609.34}
                  pathOptions={{
                    color: '#06B6D4',
                    fillColor: '#06B6D4',
                    fillOpacity: 0.1
                  }}
                />
              )}
            </MapContainer>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Search Panel */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Find Stores Near College</h3>
            
            {selectedCollege ? (
              <div className="space-y-3">
                <div className="p-3 bg-purple-50 rounded-lg">
                  <p className="font-medium text-purple-900">{selectedCollege.name}</p>
                  <p className="text-sm text-purple-700">
                    {parseInt(selectedCollege.studentCount).toLocaleString()} students
                  </p>
                </div>

                <div>
                  <label className="form-label">Search Radius</label>
                  <div className="flex gap-2">
                    {radiusOptions.map(r => (
                      <button
                        key={r}
                        onClick={() => setRadiusMiles(r)}
                        className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                          radiusMiles === r
                            ? 'bg-cyan-500 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {r}mi
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={searchStoresNearCollege}
                  disabled={isSearching}
                  className="w-full btn-primary flex items-center justify-center gap-2"
                >
                  {isSearching ? (
                    <>
                      <div className="spinner"></div>
                      Searching...
                    </>
                  ) : (
                    'Search Stores'
                  )}
                </button>
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                Click on a college marker on the map to select it, then search for nearby stores.
              </p>
            )}
          </div>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Found Stores ({searchResults.length})</h3>
                <div className="flex gap-2">
                  <button onClick={selectAllStores} className="text-xs text-cyan-600 hover:text-cyan-700">
                    Select All
                  </button>
                  <button onClick={clearSelection} className="text-xs text-gray-500 hover:text-gray-700">
                    Clear
                  </button>
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-gray-100">
                {searchResults.map(store => {
                  const isSelected = selectedStores.some(s => s.placeId === store.placeId);
                  const isExisting = profiles.some(p => p.googlePlaceId === store.placeId);
                  
                  return (
                    <div
                      key={store.placeId}
                      onClick={() => !isExisting && toggleStoreSelection(store)}
                      className={`px-4 py-3 cursor-pointer transition-colors ${
                        isExisting 
                          ? 'bg-gray-50 opacity-50 cursor-not-allowed'
                          : isSelected 
                            ? 'bg-cyan-50' 
                            : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          disabled={isExisting}
                          className="mt-1 rounded"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${
                              store.storeType === 'liquor_store' ? 'bg-cyan-500' : 'bg-orange-500'
                            }`}></span>
                            <p className="font-medium text-gray-900 truncate">{store.name}</p>
                          </div>
                          <p className="text-xs text-gray-500 truncate">{store.address}</p>
                          <p className="text-xs text-gray-400">{store.distanceFromCollege} miles</p>
                          {isExisting && (
                            <span className="text-xs text-green-600">Already a lead</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedStores.length > 0 && (
                <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                  <button
                    onClick={createLeadsFromSelected}
                    className="w-full btn-success"
                  >
                    Create {selectedStores.length} Lead{selectedStores.length > 1 ? 's' : ''}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Legend */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-2 text-sm">Legend</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-purple-500"></span>
                <span>College</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-green-500"></span>
                <span>Your Lead</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-cyan-500"></span>
                <span>Liquor Store</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-orange-500"></span>
                <span>Smoke Shop</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default MapView;
