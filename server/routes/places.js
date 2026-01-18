import express from 'express';
import { placesService } from '../services/places.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Search for stores near a location
router.get('/search', asyncHandler(async (req, res) => {
  const { lat, lng, radius, type } = req.query;

  if (!lat || !lng) {
    return res.status(400).json({ error: 'Latitude and longitude are required' });
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);
  const radiusMiles = parseFloat(radius) || 10; // Default 10 miles

  let results;

  switch (type) {
    case 'liquor':
      results = await placesService.searchLiquorStores(latitude, longitude, radiusMiles);
      break;
    case 'smoke':
      results = await placesService.searchSmokeShops(latitude, longitude, radiusMiles);
      break;
    default:
      // Search for both types
      results = await placesService.searchAllStores(latitude, longitude, radiusMiles);
  }

  res.json({
    results,
    count: results.length,
    center: { lat: latitude, lng: longitude },
    radiusMiles
  });
}));

// Get details for a specific place
router.get('/details/:placeId', asyncHandler(async (req, res) => {
  const { placeId } = req.params;

  if (!placeId) {
    return res.status(400).json({ error: 'Place ID is required' });
  }

  const details = await placesService.getPlaceDetails(placeId);
  res.json(details);
}));

// Geocode an address
router.get('/geocode', asyncHandler(async (req, res) => {
  const { address } = req.query;

  if (!address) {
    return res.status(400).json({ error: 'Address is required' });
  }

  const result = await placesService.geocodeAddress(address);

  if (!result) {
    return res.status(404).json({ error: 'Address not found' });
  }

  res.json(result);
}));

// Search stores within radius of a college
// This is the KEY feature for the radius search
router.post('/radius-search', asyncHandler(async (req, res) => {
  const { collegeLat, collegeLng, collegeName, radiusMiles = 10 } = req.body;

  if (!collegeLat || !collegeLng) {
    return res.status(400).json({ error: 'College coordinates are required' });
  }

  const latitude = parseFloat(collegeLat);
  const longitude = parseFloat(collegeLng);
  const radius = parseFloat(radiusMiles);

  // Search for both liquor stores and smoke shops
  const stores = await placesService.searchAllStores(latitude, longitude, radius);

  // Add distance from college to each result
  const storesWithDistance = stores.map(store => ({
    ...store,
    distanceFromCollege: haversineDistance(latitude, longitude, store.lat, store.lng)
  })).sort((a, b) => a.distanceFromCollege - b.distanceFromCollege);

  res.json({
    college: {
      name: collegeName,
      lat: latitude,
      lng: longitude
    },
    radiusMiles: radius,
    stores: storesWithDistance,
    count: storesWithDistance.length,
    liquorStoreCount: storesWithDistance.filter(s => s.storeType === 'liquor_store').length,
    smokeShopCount: storesWithDistance.filter(s => s.storeType === 'smoke_shop').length
  });
}));

// Haversine formula
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10; // Round to 1 decimal
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

export default router;
