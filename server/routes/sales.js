import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { sheetsService, SHEETS } from '../services/sheets.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Get all sales
router.get('/', asyncHandler(async (req, res) => {
  const { profileId, dealType, deliveryStatus } = req.query;
  
  let sales = await sheetsService.getAll(SHEETS.SALES);
  
  // Apply filters
  if (profileId) {
    sales = sales.filter(s => s.profileId === profileId);
  }
  if (dealType) {
    sales = sales.filter(s => s.dealType === dealType);
  }
  if (deliveryStatus) {
    sales = sales.filter(s => s.deliveryStatus === deliveryStatus);
  }
  
  // Get profile names for display
  const profiles = await sheetsService.getAll(SHEETS.PROFILES);
  const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));
  
  sales = sales.map(s => ({
    ...s,
    storeName: profileMap[s.profileId]?.storeName || 'Unknown'
  }));
  
  // Sort by sale date (most recent first)
  sales.sort((a, b) => new Date(b.saleDate) - new Date(a.saleDate));
  
  res.json(sales);
}));

// Get single sale
router.get('/:id', asyncHandler(async (req, res) => {
  const sale = await sheetsService.getById(SHEETS.SALES, req.params.id);
  
  if (!sale) {
    return res.status(404).json({ error: 'Sale not found' });
  }
  
  res.json(sale);
}));

// Create new sale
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
    poc,
    phone,
    email,
    units,
    pricePerUnit = 15,
    dealType = 'consignment',
    saleDate,
    deliveryDate,
    deliveryMethod = 'local',
    deliveryStatus = 'pending',
    notes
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
      status: 'active',
      totalUnitsSold: String(units || 0),
      lastContactDate: saleDate || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      googlePlaceId: '',
      notes: ''
    };

    await sheetsService.append(SHEETS.PROFILES, newProfile);
    actualProfileId = newProfile.id;
  }

  if (!actualProfileId) {
    return res.status(400).json({ error: 'Profile ID is required or create a new profile' });
  }

  if (!units || units <= 0) {
    return res.status(400).json({ error: 'Units sold must be greater than 0' });
  }

  const totalAmount = parseFloat(units) * parseFloat(pricePerUnit);

  const sale = {
    id: uuidv4(),
    profileId: actualProfileId,
    units: String(units),
    pricePerUnit: String(pricePerUnit),
    totalAmount: String(totalAmount.toFixed(2)),
    dealType,
    saleDate: saleDate || new Date().toISOString().split('T')[0],
    deliveryDate: deliveryDate || '',
    deliveryMethod,
    deliveryStatus,
    notes: notes || '',
    createdAt: new Date().toISOString()
  };

  await sheetsService.append(SHEETS.SALES, sale);

  // Update profile status and total units
  const profile = await sheetsService.getById(SHEETS.PROFILES, actualProfileId);
  if (profile) {
    const currentUnits = parseInt(profile.totalUnitsSold) || 0;
    const updates = {
      ...profile,
      status: 'active',
      totalUnitsSold: String(currentUnits + parseInt(units)),
      lastContactDate: sale.saleDate
    };
    await sheetsService.update(SHEETS.PROFILES, actualProfileId, updates);
  }

  res.status(201).json({
    sale,
    profileId: actualProfileId,
    newProfileCreated: createNewProfile
  });
}));

// Update sale
router.put('/:id', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.SALES, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Sale not found' });
  }

  // Recalculate total if units or price changed
  let totalAmount = existing.totalAmount;
  if (req.body.units || req.body.pricePerUnit) {
    const units = parseFloat(req.body.units || existing.units);
    const price = parseFloat(req.body.pricePerUnit || existing.pricePerUnit);
    totalAmount = String((units * price).toFixed(2));
  }

  const updated = {
    ...existing,
    ...req.body,
    totalAmount,
    id: req.params.id
  };

  await sheetsService.update(SHEETS.SALES, req.params.id, updated);

  // If units changed, update profile total
  if (req.body.units && req.body.units !== existing.units) {
    const profile = await sheetsService.getById(SHEETS.PROFILES, existing.profileId);
    if (profile) {
      const currentTotal = parseInt(profile.totalUnitsSold) || 0;
      const oldUnits = parseInt(existing.units) || 0;
      const newUnits = parseInt(req.body.units) || 0;
      const adjustedTotal = currentTotal - oldUnits + newUnits;
      
      await sheetsService.update(SHEETS.PROFILES, existing.profileId, {
        ...profile,
        totalUnitsSold: String(adjustedTotal)
      });
    }
  }

  res.json(updated);
}));

// Delete sale
router.delete('/:id', asyncHandler(async (req, res) => {
  const existing = await sheetsService.getById(SHEETS.SALES, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Sale not found' });
  }

  // Update profile total units
  const profile = await sheetsService.getById(SHEETS.PROFILES, existing.profileId);
  if (profile) {
    const currentTotal = parseInt(profile.totalUnitsSold) || 0;
    const saleUnits = parseInt(existing.units) || 0;
    
    await sheetsService.update(SHEETS.PROFILES, existing.profileId, {
      ...profile,
      totalUnitsSold: String(Math.max(0, currentTotal - saleUnits))
    });
  }

  await sheetsService.delete(SHEETS.SALES, req.params.id);
  res.json({ success: true, deleted: req.params.id });
}));

// Get pending deliveries
router.get('/deliveries/pending', asyncHandler(async (req, res) => {
  const sales = await sheetsService.getAll(SHEETS.SALES);
  const profiles = await sheetsService.getAll(SHEETS.PROFILES);
  const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));

  const pending = sales
    .filter(s => s.deliveryStatus === 'pending' || s.deliveryStatus === 'shipped')
    .map(s => ({
      ...s,
      storeName: profileMap[s.profileId]?.storeName || 'Unknown',
      profile: profileMap[s.profileId]
    }))
    .sort((a, b) => {
      // Sort by delivery date, pending first
      if (!a.deliveryDate) return 1;
      if (!b.deliveryDate) return -1;
      return new Date(a.deliveryDate) - new Date(b.deliveryDate);
    });

  res.json(pending);
}));

// Update delivery status
router.post('/:id/update-delivery', asyncHandler(async (req, res) => {
  const { deliveryStatus } = req.body;
  
  const existing = await sheetsService.getById(SHEETS.SALES, req.params.id);
  
  if (!existing) {
    return res.status(404).json({ error: 'Sale not found' });
  }

  const updated = {
    ...existing,
    deliveryStatus: deliveryStatus || existing.deliveryStatus
  };

  await sheetsService.update(SHEETS.SALES, req.params.id, updated);
  res.json(updated);
}));

export default router;
