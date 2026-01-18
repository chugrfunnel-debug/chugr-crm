import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { sheetsService, SHEETS } from '../services/sheets.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Get all profiles
router.get('/', asyncHandler(async (req, res) => {
  const { status, state, storeType } = req.query;
  
  let profiles = await sheetsService.getAll(SHEETS.PROFILES);
  
  // Apply filters
  if (status) {
    profiles = profiles.filter(p => p.status === status);
  }
  if (state) {
    profiles = profiles.filter(p => p.state === state);
  }
  if (storeType) {
    profiles = profiles.filter(p => p.storeType === storeType);
  }
  
  // Sort by last contact date (most recent first)
  profiles.sort((a, b) => {
    const dateA = a.lastContactDate ? new Date(a.lastContactDate) : new Date(0);
    const dateB = b.lastContactDate ? new Date(b.lastContactDate) : new Date(0);
    return dateB - dateA;
  });
  
  res.json(profiles);
}));

// Get single profile by ID
router.get('/:id', asyncHandler(async (req, res) => {
  const profile = await sheetsService.getById(SHEETS.PROFILES, req.params.id);
  
  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }
  
  // Also fetch related reachouts and sales
  const [reachouts, sales] = await Promise.all([
    sheetsService.query(SHEETS.REACHOUTS, { profileId: req.params.id }),
    sheetsService.query(SHEETS.SALES, { profileId: req.params.id })
  ]);
  
  res.json({
    ...profile,
    reachouts: reachouts.sort((a, b) => new Date(b.date) - new Date(a.date)),
    sales: sales.sort((a, b) => new Date(b.saleDate) - new Date(a.saleDate))
  });
}));

// Create new profile
router.post('/', asyncHandler(async (req, res) => {
  const {
    storeName,
    storeType = 'other',
    poc,
    phone,
    email,
    address,
    city,
    state,
    lat,
    lng,
    googlePlaceId,
    notes
  } = req.body;

  if (!storeName) {
    return res.status(400).json({ error: 'Store name is required' });
  }

  const profile = {
    id: uuidv4(),
    storeName,
    storeType,
    poc: poc || '',
    phone: phone || '',
    email: email || '',
    address: address || '',
    city: city || '',
    state: state || '',
    lat: lat || '',
    lng: lng || '',
    status: 'new',
    totalUnitsSold: '0',
    lastContactDate: '',
    createdAt: new Date().toISOString(),
    googlePlaceId: googlePlaceId || '',
    notes: notes || ''
  };

  await sheetsService.append(SHEETS.PROFILES, profile);
  res.status(201).json(profile);
}));

// Update profile
router.put('/:id', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.PROFILES, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  const updated = {
    ...existing,
    ...req.body,
    id: req.params.id // Ensure ID doesn't change
  };

  await sheetsService.update(SHEETS.PROFILES, req.params.id, updated);
  res.json(updated);
}));

// Delete profile
router.delete('/:id', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.PROFILES, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  await sheetsService.delete(SHEETS.PROFILES, req.params.id);
  res.json({ success: true, deleted: req.params.id });
}));

// Bulk create profiles (for importing from Google Places)
router.post('/bulk', asyncHandler(async (req, res) => {
  const { profiles } = req.body;

  if (!Array.isArray(profiles) || profiles.length === 0) {
    return res.status(400).json({ error: 'Profiles array is required' });
  }

  const now = new Date().toISOString();
  const newProfiles = profiles.map(p => ({
    id: uuidv4(),
    storeName: p.storeName || p.name,
    storeType: p.storeType || 'other',
    poc: p.poc || '',
    phone: p.phone || '',
    email: p.email || '',
    address: p.address || '',
    city: p.city || '',
    state: p.state || '',
    lat: p.lat || '',
    lng: p.lng || '',
    status: 'new',
    totalUnitsSold: '0',
    lastContactDate: '',
    createdAt: now,
    googlePlaceId: p.googlePlaceId || p.placeId || '',
    notes: p.notes || ''
  }));

  await sheetsService.bulkAppend(SHEETS.PROFILES, newProfiles);
  res.status(201).json({ 
    success: true, 
    count: newProfiles.length,
    profiles: newProfiles 
  });
}));

// Search profiles by name
router.get('/search/:query', asyncHandler(async (req, res) => {
  const query = req.params.query.toLowerCase();
  const profiles = await sheetsService.getAll(SHEETS.PROFILES);
  
  const matches = profiles.filter(p => 
    p.storeName?.toLowerCase().includes(query) ||
    p.poc?.toLowerCase().includes(query) ||
    p.city?.toLowerCase().includes(query)
  );
  
  res.json(matches);
}));

export default router;
