import express from 'express';
import { sheetsService, SHEETS } from '../services/sheets.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

// Get dashboard overview stats
router.get('/stats', asyncHandler(async (req, res) => {
  const stats = await sheetsService.getDashboardStats();
  res.json(stats);
}));

// Get sales report with filters
router.get('/reports/sales', asyncHandler(async (req, res) => {
  const { startDate, endDate, state, dealType, groupBy } = req.query;
  
  const [sales, profiles] = await Promise.all([
    sheetsService.getAll(SHEETS.SALES),
    sheetsService.getAll(SHEETS.PROFILES)
  ]);

  const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));

  // Enrich sales with profile data
  let enrichedSales = sales.map(s => ({
    ...s,
    profile: profileMap[s.profileId],
    storeName: profileMap[s.profileId]?.storeName || 'Unknown',
    state: profileMap[s.profileId]?.state || ''
  }));

  // Apply filters
  if (startDate) {
    enrichedSales = enrichedSales.filter(s => s.saleDate >= startDate);
  }
  if (endDate) {
    enrichedSales = enrichedSales.filter(s => s.saleDate <= endDate);
  }
  if (state) {
    enrichedSales = enrichedSales.filter(s => s.state === state);
  }
  if (dealType) {
    enrichedSales = enrichedSales.filter(s => s.dealType === dealType);
  }

  // Calculate totals
  const totalUnits = enrichedSales.reduce((sum, s) => sum + (parseInt(s.units) || 0), 0);
  const totalRevenue = enrichedSales.reduce((sum, s) => sum + (parseFloat(s.totalAmount) || 0), 0);

  // Group data if requested
  let groupedData = null;
  if (groupBy) {
    groupedData = {};
    
    for (const sale of enrichedSales) {
      let key;
      
      switch (groupBy) {
        case 'state':
          key = sale.state || 'Unknown';
          break;
        case 'dealType':
          key = sale.dealType || 'Unknown';
          break;
        case 'month':
          key = sale.saleDate ? sale.saleDate.substring(0, 7) : 'Unknown';
          break;
        case 'store':
          key = sale.storeName;
          break;
        default:
          key = 'all';
      }

      if (!groupedData[key]) {
        groupedData[key] = { units: 0, revenue: 0, count: 0 };
      }
      
      groupedData[key].units += parseInt(sale.units) || 0;
      groupedData[key].revenue += parseFloat(sale.totalAmount) || 0;
      groupedData[key].count += 1;
    }
  }

  res.json({
    sales: enrichedSales,
    totalUnits,
    totalRevenue,
    count: enrichedSales.length,
    groupedData,
    filters: { startDate, endDate, state, dealType, groupBy }
  });
}));

// Get reachout analytics
router.get('/reports/reachouts', asyncHandler(async (req, res) => {
  const { startDate, endDate, method, status } = req.query;
  
  const [reachouts, profiles] = await Promise.all([
    sheetsService.getAll(SHEETS.REACHOUTS),
    sheetsService.getAll(SHEETS.PROFILES)
  ]);

  const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));

  let enrichedReachouts = reachouts.map(r => ({
    ...r,
    storeName: profileMap[r.profileId]?.storeName || 'Unknown',
    state: profileMap[r.profileId]?.state || ''
  }));

  // Apply filters
  if (startDate) {
    enrichedReachouts = enrichedReachouts.filter(r => r.date >= startDate);
  }
  if (endDate) {
    enrichedReachouts = enrichedReachouts.filter(r => r.date <= endDate);
  }
  if (method) {
    enrichedReachouts = enrichedReachouts.filter(r => r.method === method);
  }
  if (status) {
    enrichedReachouts = enrichedReachouts.filter(r => r.status === status);
  }

  // Calculate conversion rates by method
  const byMethod = enrichedReachouts.reduce((acc, r) => {
    const m = r.method || 'unknown';
    if (!acc[m]) {
      acc[m] = { total: 0, converted: 0 };
    }
    acc[m].total += 1;
    if (['active', 'trial', 'reorder'].includes(r.status)) {
      acc[m].converted += 1;
    }
    return acc;
  }, {});

  // Add conversion rates
  for (const method of Object.keys(byMethod)) {
    byMethod[method].conversionRate = byMethod[method].total > 0
      ? Math.round((byMethod[method].converted / byMethod[method].total) * 100)
      : 0;
  }

  res.json({
    reachouts: enrichedReachouts,
    count: enrichedReachouts.length,
    byMethod,
    filters: { startDate, endDate, method, status }
  });
}));

// Get stale leads (no contact in X days)
router.get('/stale-leads', asyncHandler(async (req, res) => {
  const { days = 30 } = req.query;
  
  const profiles = await sheetsService.getAll(SHEETS.PROFILES);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));
  const cutoffString = cutoffDate.toISOString().split('T')[0];

  const staleLeads = profiles.filter(p => {
    if (p.status === 'lost') return false; // Don't show lost leads
    if (!p.lastContactDate) return true; // Never contacted
    return p.lastContactDate < cutoffString;
  }).sort((a, b) => {
    // Sort by last contact date (oldest first)
    if (!a.lastContactDate) return -1;
    if (!b.lastContactDate) return 1;
    return new Date(a.lastContactDate) - new Date(b.lastContactDate);
  });

  res.json({
    staleLeads,
    count: staleLeads.length,
    daysSinceContact: parseInt(days)
  });
}));

// Export data to CSV format
router.get('/export/:type', asyncHandler(async (req, res) => {
  const { type } = req.params;
  
  let data;
  let headers;

  switch (type) {
    case 'profiles':
      data = await sheetsService.getAll(SHEETS.PROFILES);
      headers = ['Store Name', 'Type', 'POC', 'Phone', 'Email', 'Address', 'City', 'State', 'Status', 'Total Units', 'Last Contact'];
      break;
    case 'sales':
      data = await sheetsService.getAll(SHEETS.SALES);
      const profiles = await sheetsService.getAll(SHEETS.PROFILES);
      const profileMap = Object.fromEntries(profiles.map(p => [p.id, p]));
      data = data.map(s => ({ ...s, storeName: profileMap[s.profileId]?.storeName || 'Unknown' }));
      headers = ['Store Name', 'Units', 'Price/Unit', 'Total', 'Deal Type', 'Sale Date', 'Delivery Date', 'Delivery Method', 'Status'];
      break;
    case 'reachouts':
      data = await sheetsService.getAll(SHEETS.REACHOUTS);
      const profs = await sheetsService.getAll(SHEETS.PROFILES);
      const profMap = Object.fromEntries(profs.map(p => [p.id, p]));
      data = data.map(r => ({ ...r, storeName: profMap[r.profileId]?.storeName || 'Unknown' }));
      headers = ['Store Name', 'Date', 'Method', 'POC', 'Notes', 'Follow Up Date', 'Status'];
      break;
    default:
      return res.status(400).json({ error: 'Invalid export type' });
  }

  res.json({ headers, data, type });
}));

export default router;
