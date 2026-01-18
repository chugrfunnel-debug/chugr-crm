import express from 'express';
import { sheetsService, SHEETS } from '../services/sheets.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Get all colleges
router.get('/', asyncHandler(async (req, res) => {
  const { state, minStudents } = req.query;
  
  let colleges = await sheetsService.getAll(SHEETS.COLLEGES);
  
  // Apply filters
  if (state) {
    colleges = colleges.filter(c => c.state === state.toUpperCase());
  }
  if (minStudents) {
    const min = parseInt(minStudents);
    colleges = colleges.filter(c => (parseInt(c.studentCount) || 0) >= min);
  }
  
  // Sort by student count (largest first)
  colleges.sort((a, b) => {
    const countA = parseInt(a.studentCount) || 0;
    const countB = parseInt(b.studentCount) || 0;
    return countB - countA;
  });
  
  res.json(colleges);
}));

// Get colleges by state
router.get('/state/:state', asyncHandler(async (req, res) => {
  const state = req.params.state.toUpperCase();
  const colleges = await sheetsService.getAll(SHEETS.COLLEGES);
  
  const filtered = colleges
    .filter(c => c.state === state)
    .sort((a, b) => (parseInt(b.studentCount) || 0) - (parseInt(a.studentCount) || 0));
  
  res.json(filtered);
}));

// Get single college
router.get('/:id', asyncHandler(async (req, res) => {
  const college = await sheetsService.getById(SHEETS.COLLEGES, req.params.id);
  
  if (!college) {
    return res.status(404).json({ error: 'College not found' });
  }
  
  res.json(college);
}));

// Get colleges within radius of a point
router.get('/nearby/:lat/:lng/:radiusMiles', asyncHandler(async (req, res) => {
  const { lat, lng, radiusMiles } = req.params;
  const centerLat = parseFloat(lat);
  const centerLng = parseFloat(lng);
  const radius = parseFloat(radiusMiles);

  const colleges = await sheetsService.getAll(SHEETS.COLLEGES);
  
  // Filter by distance using Haversine formula
  const nearby = colleges.filter(college => {
    const collegeLat = parseFloat(college.lat);
    const collegeLng = parseFloat(college.lng);
    
    if (isNaN(collegeLat) || isNaN(collegeLng)) return false;
    
    const distance = haversineDistance(centerLat, centerLng, collegeLat, collegeLng);
    return distance <= radius;
  }).map(college => ({
    ...college,
    distance: haversineDistance(centerLat, centerLng, parseFloat(college.lat), parseFloat(college.lng))
  })).sort((a, b) => a.distance - b.distance);

  res.json(nearby);
}));

// Get list of states with colleges
router.get('/meta/states', asyncHandler(async (req, res) => {
  const colleges = await sheetsService.getAll(SHEETS.COLLEGES);
  
  const stateCounts = colleges.reduce((acc, c) => {
    if (c.state) {
      acc[c.state] = (acc[c.state] || 0) + 1;
    }
    return acc;
  }, {});

  const states = Object.entries(stateCounts)
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => a.state.localeCompare(b.state));

  res.json(states);
}));

// Haversine formula to calculate distance between two points
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 3959; // Earth's radius in miles
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

export default router;
