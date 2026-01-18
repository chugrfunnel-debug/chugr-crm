import dotenv from 'dotenv';

dotenv.config();

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const BASE_URL = 'https://maps.googleapis.com/maps/api/place';

// Store types we're interested in
const STORE_TYPES = {
  liquor_store: 'liquor_store',
  smoke_shop: 'store' // Smoke shops aren't a native type, we search by keyword
};

class GooglePlacesService {
  constructor() {
    if (!GOOGLE_PLACES_API_KEY) {
      console.warn('⚠️  Google Places API key not configured. Store search will be disabled.');
    }
  }

  // Search for nearby places of a specific type
  async searchNearby(lat, lng, radiusMeters, type = 'liquor_store', keyword = null) {
    if (!GOOGLE_PLACES_API_KEY) {
      throw new Error('Google Places API key not configured');
    }

    const params = new URLSearchParams({
      location: `${lat},${lng}`,
      radius: radiusMeters.toString(),
      key: GOOGLE_PLACES_API_KEY
    });

    if (type) {
      params.append('type', type);
    }
    if (keyword) {
      params.append('keyword', keyword);
    }

    try {
      const response = await fetch(`${BASE_URL}/nearbysearch/json?${params}`);
      const data = await response.json();

      if (data.status === 'REQUEST_DENIED') {
        throw new Error(`Google Places API error: ${data.error_message}`);
      }

      if (data.status === 'ZERO_RESULTS') {
        return [];
      }

      return this.formatPlaceResults(data.results);
    } catch (error) {
      console.error('Google Places API error:', error);
      throw error;
    }
  }

  // Search for liquor stores within radius
  async searchLiquorStores(lat, lng, radiusMiles) {
    const radiusMeters = Math.round(radiusMiles * 1609.34); // Convert miles to meters
    return this.searchNearby(lat, lng, radiusMeters, 'liquor_store');
  }

  // Search for smoke shops within radius
  async searchSmokeShops(lat, lng, radiusMiles) {
    const radiusMeters = Math.round(radiusMiles * 1609.34);
    // Smoke shops aren't a native Google type, so we search by keyword
    return this.searchNearby(lat, lng, radiusMeters, null, 'smoke shop vape tobacco');
  }

  // Search for both types within radius
  async searchAllStores(lat, lng, radiusMiles) {
    try {
      const [liquorStores, smokeShops] = await Promise.all([
        this.searchLiquorStores(lat, lng, radiusMiles),
        this.searchSmokeShops(lat, lng, radiusMiles)
      ]);

      // Mark store types and deduplicate by place_id
      const liquorWithType = liquorStores.map(s => ({ ...s, storeType: 'liquor_store' }));
      const smokeWithType = smokeShops.map(s => ({ ...s, storeType: 'smoke_shop' }));

      const allStores = [...liquorWithType];
      const seenIds = new Set(liquorStores.map(s => s.placeId));
      
      for (const shop of smokeWithType) {
        if (!seenIds.has(shop.placeId)) {
          allStores.push(shop);
          seenIds.add(shop.placeId);
        }
      }

      return allStores;
    } catch (error) {
      console.error('Error searching stores:', error);
      throw error;
    }
  }

  // Get detailed information about a specific place
  async getPlaceDetails(placeId) {
    if (!GOOGLE_PLACES_API_KEY) {
      throw new Error('Google Places API key not configured');
    }

    const params = new URLSearchParams({
      place_id: placeId,
      fields: 'name,formatted_address,formatted_phone_number,geometry,opening_hours,website,url,types',
      key: GOOGLE_PLACES_API_KEY
    });

    try {
      const response = await fetch(`${BASE_URL}/details/json?${params}`);
      const data = await response.json();

      if (data.status !== 'OK') {
        throw new Error(`Google Places API error: ${data.status}`);
      }

      return this.formatPlaceDetails(data.result);
    } catch (error) {
      console.error('Google Places details error:', error);
      throw error;
    }
  }

  // Geocode an address to lat/lng
  async geocodeAddress(address) {
    if (!GOOGLE_PLACES_API_KEY) {
      throw new Error('Google Places API key not configured');
    }

    const params = new URLSearchParams({
      address: address,
      key: GOOGLE_PLACES_API_KEY
    });

    try {
      const response = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`);
      const data = await response.json();

      if (data.status !== 'OK' || !data.results.length) {
        return null;
      }

      const result = data.results[0];
      return {
        lat: result.geometry.location.lat,
        lng: result.geometry.location.lng,
        formattedAddress: result.formatted_address
      };
    } catch (error) {
      console.error('Geocoding error:', error);
      throw error;
    }
  }

  // Format search results into a consistent structure
  formatPlaceResults(results) {
    return results.map(place => ({
      placeId: place.place_id,
      name: place.name,
      address: place.vicinity || place.formatted_address,
      lat: place.geometry.location.lat,
      lng: place.geometry.location.lng,
      rating: place.rating || null,
      totalRatings: place.user_ratings_total || 0,
      isOpen: place.opening_hours?.open_now ?? null,
      types: place.types || [],
      googleMapsUrl: `https://www.google.com/maps/place/?q=place_id:${place.place_id}`
    }));
  }

  // Format place details into a consistent structure
  formatPlaceDetails(place) {
    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      phone: place.formatted_phone_number || null,
      website: place.website || null,
      googleMapsUrl: place.url,
      lat: place.geometry?.location?.lat,
      lng: place.geometry?.location?.lng,
      openingHours: place.opening_hours?.weekday_text || [],
      types: place.types || []
    };
  }
}

export const placesService = new GooglePlacesService();
export default placesService;
