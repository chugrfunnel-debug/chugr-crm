import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { sheetsService, SHEETS } from '../services/sheets.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Get all reachouts
router.get('/', asyncHandler(async (req, res) => {
  const { profileId, method, status } = req.query;
  
  let reachouts = await sheetsService.getAll(SHEETS.REACHOUTS);
  
  // Apply filters
  if (profileId) {
    reachouts = reachouts.filter(r => r.profileId === profileId);
  }
  if (method) {
    reachouts = reachouts.filter(r => r.method === method);
  }
  if (status) {
    reachouts = reachouts.filter(r => r.status === status);
  }
  
  // Get profile names for display
  const profiles = await sheetsService.getAll(SHEETS.PROFILES);
  const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));
  
  reachouts = reachouts.map(r => ({
    ...r,
    storeName: profileMap[r.profileId]?.storeName || 'Unknown'
  }));
  
  // Sort by date (most recent first)
  reachouts.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  res.json(reachouts);
}));

// Get single reachout
router.get('/:id', asyncHandler(async (req, res) => {
  const reachout = await sheetsService.getById(SHEETS.REACHOUTS, req.params.id);
  
  if (!reachout) {
    return res.status(404).json({ error: 'Reachout not found' });
  }
  
  res.json(reachout);
}));

// Create new reachout
router.post('/', asyncHandler(async (req, res) => {
  const {
    profileId,
    createNewProfile,
    storeName,
    storeType,
    address,
    city,
    state,
    lat,
    lng,
    googlePlaceId,
    date,
    method,
    poc,
    phone,
    email,
    notes,
    followUpDate,
    followUpContext,
    status = 'new'
  } = req.body;

  let actualProfileId = profileId;

  // If creating a new profile
  if (createNewProfile && storeName) {
    const newProfile = {
      id: uuidv4(),
      storeName,
      storeType: storeType || 'other',
      poc: poc || '',
      phone: phone || '',
      email: email || '',
      address: address || '',
      city: city || '',
      state: state || '',
      lat: lat || '',
      lng: lng || '',
      status: status,
      totalUnitsSold: '0',
      lastContactDate: date || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      googlePlaceId: googlePlaceId || '',
      notes: ''
    };

    await sheetsService.append(SHEETS.PROFILES, newProfile);
    actualProfileId = newProfile.id;
  }

  if (!actualProfileId) {
    return res.status(400).json({ error: 'Profile ID is required or create a new profile' });
  }

  const reachout = {
    id: uuidv4(),
    profileId: actualProfileId,
    date: date || new Date().toISOString().split('T')[0],
    method: method || 'walkin',
    poc: poc || '',
    phone: phone || '',
    email: email || '',
    notes: notes || '',
    followUpDate: followUpDate || '',
    followUpContext: followUpContext || '',
    status: status,
    createdAt: new Date().toISOString()
  };

  await sheetsService.append(SHEETS.REACHOUTS, reachout);

  // Update profile's last contact date and status
  const profile = await sheetsService.getById(SHEETS.PROFILES, actualProfileId);
  if (profile) {
    const updates = {
      ...profile,
      lastContactDate: reachout.date,
      status: status,
      // Update contact info if provided
      poc: poc || profile.poc,
      phone: phone || profile.phone,
      email: email || profile.email
    };
    await sheetsService.update(SHEETS.PROFILES, actualProfileId, updates);
  }

  res.status(201).json({
    reachout,
    profileId: actualProfileId,
    newProfileCreated: createNewProfile
  });
}));

// Update reachout
router.put('/:id', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.REACHOUTS, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Reachout not found' });
  }

  const updated = {
    ...existing,
    ...req.body,
    id: req.params.id
  };

  await sheetsService.update(SHEETS.REACHOUTS, req.params.id, updated);

  // If status changed, update profile status too
  if (req.body.status && req.body.status !== existing.status) {
    const profile = await sheetsService.getById(SHEETS.PROFILES, existing.profileId);
    if (profile) {
      await sheetsService.update(SHEETS.PROFILES, existing.profileId, {
        ...profile,
        status: req.body.status
      });
    }
  }

  res.json(updated);
}));

// Delete reachout
router.delete('/:id', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.REACHOUTS, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Reachout not found' });
  }

  await sheetsService.delete(SHEETS.REACHOUTS, req.params.id);
  res.json({ success: true, deleted: req.params.id });
}));

// Get pending follow-ups
router.get('/followups/pending', asyncHandler(async (req, res) => {
  const reachouts = await sheetsService.getAll(SHEETS.REACHOUTS);
  const profiles = await sheetsService.getAll(SHEETS.PROFILES);
  const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));

  const today = new Date().toISOString().split('T')[0];
  
  const pending = reachouts
    .filter(r => r.followUpDate && r.followUpDate <= today)
    .map(r => ({
      ...r,
      storeName: profileMap[r.profileId]?.storeName || 'Unknown',
      profile: profileMap[r.profileId]
    }))
    .sort((a, b) => new Date(a.followUpDate) - new Date(b.followUpDate));

  res.json(pending);
}));

// Mark follow-up as contacted
router.post('/:id/mark-contacted', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.REACHOUTS, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Reachout not found' });
  }

  // Clear the follow-up date
  const updated = {
    ...existing,
    followUpDate: '',
    followUpContext: `[Completed ${new Date().toISOString().split('T')[0]}] ${existing.followUpContext}`
  };

  await sheetsService.update(SHEETS.REACHOUTS, req.params.id, updated);

  // Update profile last contact date
  const profile = await sheetsService.getById(SHEETS.PROFILES, existing.profileId);
  if (profile) {
    await sheetsService.update(SHEETS.PROFILES, existing.profileId, {
      ...profile,
      lastContactDate: new Date().toISOString().split('T')[0]
    });
  }

  res.json(updated);
}));

export default router;
