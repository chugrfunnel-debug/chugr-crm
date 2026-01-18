import { google } from 'googleapis';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Sheet names (tabs)
export const SHEETS = {
  PROFILES: 'Profiles',
  REACHOUTS: 'Reachouts',
  SALES: 'Sales',
  COLLEGES: 'Colleges'
};

// Column headers for each sheet
export const HEADERS = {
  PROFILES: [
    'id', 'storeName', 'storeType', 'poc', 'phone', 'email',
    'address', 'city', 'state', 'lat', 'lng', 'status',
    'totalUnitsSold', 'lastContactDate', 'createdAt', 'googlePlaceId', 'notes', 'contractUrl'
  ],
  REACHOUTS: [
    'id', 'profileId', 'date', 'method', 'poc', 'phone', 'email',
    'notes', 'followUpDate', 'followUpContext', 'status', 'createdAt'
  ],
  SALES: [
    'id', 'profileId', 'units', 'pricePerUnit', 'totalAmount',
    'dealType', 'saleDate', 'deliveryDate', 'deliveryMethod',
    'deliveryStatus', 'notes', 'createdAt'
  ],
  COLLEGES: [
    'id', 'name', 'city', 'state', 'lat', 'lng', 'studentCount', 'type'
  ]
};

class GoogleSheetsService {
  constructor() {
    this.sheets = null;
    this.spreadsheetId = process.env.GOOGLE_SHEETS_ID;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) return;

    try {
      let credentials;

      // Check for JSON credentials in environment variable first (for production)
      if (process.env.GOOGLE_CREDENTIALS_JSON) {
        credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
      } else {
        // Fall back to file-based credentials (for local development)
        const credentialsPath = process.env.GOOGLE_CREDENTIALS_PATH || './google-credentials.json';
        const fullPath = path.resolve(__dirname, '..', credentialsPath);
        
        if (!fs.existsSync(fullPath)) {
          throw new Error(`Credentials file not found at ${fullPath}. Please follow the setup guide in README.md`);
        }
        
        credentials = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      }

      const auth = new google.auth.GoogleAuth({
        credentials,
        scopes: [
          'https://www.googleapis.com/auth/spreadsheets',
          'https://www.googleapis.com/auth/drive.file'
        ]
      });

      const authClient = await auth.getClient();
      this.sheets = google.sheets({ version: 'v4', auth: authClient });
      this.initialized = true;
      
      console.log('✅ Google Sheets API connected successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Google Sheets:', error.message);
      throw error;
    }
  }

  // Get all rows from a sheet
  async getAll(sheetName) {
    await this.initialize();
    
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`
      });

      const rows = response.data.values || [];
      if (rows.length === 0) return [];

      const headers = rows[0];
      return rows.slice(1).map(row => {
        const obj = {};
        headers.forEach((header, index) => {
          obj[header] = row[index] || '';
        });
        return obj;
      });
    } catch (error) {
      console.error(`Error fetching from ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Get a single row by ID
  async getById(sheetName, id) {
    const all = await this.getAll(sheetName);
    return all.find(row => row.id === id) || null;
  }

  // Append a new row to a sheet
  async append(sheetName, data) {
    await this.initialize();
    
    const headers = HEADERS[sheetName.toUpperCase()];
    if (!headers) throw new Error(`Unknown sheet: ${sheetName}`);

    // Create row array in correct column order
    const row = headers.map(header => data[header] || '');

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        resource: {
          values: [row]
        }
      });

      return data;
    } catch (error) {
      console.error(`Error appending to ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Update a row by ID
  async update(sheetName, id, data) {
    await this.initialize();
    
    try {
      // First, find the row number
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:A`
      });

      const ids = response.data.values || [];
      const rowIndex = ids.findIndex(row => row[0] === id);
      
      if (rowIndex === -1) {
        throw new Error(`ID ${id} not found in ${sheetName}`);
      }

      // Get headers
      const headers = HEADERS[sheetName.toUpperCase()];
      const row = headers.map(header => data[header] !== undefined ? data[header] : '');

      // Update the row (rowIndex + 1 because sheets are 1-indexed)
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A${rowIndex + 1}:${String.fromCharCode(65 + headers.length - 1)}${rowIndex + 1}`,
        valueInputOption: 'USER_ENTERED',
        resource: {
          values: [row]
        }
      });

      return data;
    } catch (error) {
      console.error(`Error updating ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Delete a row by ID
  async delete(sheetName, id) {
    await this.initialize();
    
    try {
      // Get sheet ID for the specific tab
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId
      });

      const sheet = spreadsheet.data.sheets.find(s => s.properties.title === sheetName);
      if (!sheet) throw new Error(`Sheet ${sheetName} not found`);

      const sheetId = sheet.properties.sheetId;

      // Find the row index
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:A`
      });

      const ids = response.data.values || [];
      const rowIndex = ids.findIndex(row => row[0] === id);
      
      if (rowIndex === -1) {
        throw new Error(`ID ${id} not found in ${sheetName}`);
      }

      // Delete the row
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        resource: {
          requests: [{
            deleteDimension: {
              range: {
                sheetId: sheetId,
                dimension: 'ROWS',
                startIndex: rowIndex,
                endIndex: rowIndex + 1
              }
            }
          }]
        }
      });

      return { deleted: true, id };
    } catch (error) {
      console.error(`Error deleting from ${sheetName}:`, error.message);
      throw error;
    }
  }

  // Query with filters
  async query(sheetName, filters = {}) {
    const all = await this.getAll(sheetName);
    
    return all.filter(row => {
      return Object.entries(filters).every(([key, value]) => {
        if (value === undefined || value === '') return true;
        return row[key] === value;
      });
    });
  }

  // Get dashboard statistics
  async getDashboardStats() {
    const [profiles, sales, reachouts] = await Promise.all([
      this.getAll(SHEETS.PROFILES),
      this.getAll(SHEETS.SALES),
      this.getAll(SHEETS.REACHOUTS)
    ]);

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Calculate stats
    const totalProfiles = profiles.length;
    const activeCustomers = profiles.filter(p => p.status === 'active' || p.status === 'reorder').length;
    const warmLeads = profiles.filter(p => p.status === 'pitched' || p.status === 'trial').length;

    // Cold leads: new leads OR leads that haven't been contacted in 30+ days (excluding lost/active customers)
    const coldLeads = profiles.filter(p => {
      // Exclude active customers and lost leads
      if (p.status === 'active' || p.status === 'reorder' || p.status === 'lost') return false;

      // Include if status is "new"
      if (p.status === 'new') return true;

      // Include if no contact date
      if (!p.lastContactDate) return true;

      // Include if last contact was 30+ days ago
      return new Date(p.lastContactDate) < thirtyDaysAgo;
    }).length;

    const totalUnits = sales.reduce((sum, s) => sum + (parseInt(s.units) || 0), 0);
    const totalRevenue = sales.reduce((sum, s) => sum + (parseFloat(s.totalAmount) || 0), 0);

    const winRate = totalProfiles > 0 
      ? Math.round((activeCustomers / totalProfiles) * 100) 
      : 0;

    // Sales by deal type
    const salesByDealType = sales.reduce((acc, s) => {
      const type = s.dealType || 'unknown';
      acc[type] = (acc[type] || 0) + (parseInt(s.units) || 0);
      return acc;
    }, {});

    // Sales by state
    const salesByState = {};
    for (const sale of sales) {
      const profile = profiles.find(p => p.id === sale.profileId);
      if (profile && profile.state) {
        salesByState[profile.state] = (salesByState[profile.state] || 0) + (parseInt(sale.units) || 0);
      }
    }

    // Reachouts by method
    const reachoutsByMethod = reachouts.reduce((acc, r) => {
      const method = r.method || 'unknown';
      acc[method] = (acc[method] || 0) + 1;
      return acc;
    }, {});

    // Pending follow-ups
    const today = new Date().toISOString().split('T')[0];
    const pendingFollowUps = reachouts.filter(r => {
      return r.followUpDate && r.followUpDate <= today;
    }).map(r => {
      const profile = profiles.find(p => p.id === r.profileId);
      return {
        ...r,
        storeName: profile?.storeName || 'Unknown'
      };
    });

    // Active/pending deliveries
    const pendingDeliveries = sales.filter(s => 
      s.deliveryStatus === 'pending' || s.deliveryStatus === 'shipped'
    ).map(s => {
      const profile = profiles.find(p => p.id === s.profileId);
      return {
        ...s,
        storeName: profile?.storeName || 'Unknown'
      };
    });

    return {
      totalProfiles,
      activeCustomers,
      warmLeads,
      coldLeads,
      totalUnits,
      totalRevenue,
      winRate,
      salesByDealType,
      salesByState,
      reachoutsByMethod,
      pendingFollowUps,
      pendingDeliveries
    };
  }

  // Bulk append multiple rows
  async bulkAppend(sheetName, dataArray) {
    await this.initialize();
    
    const headers = HEADERS[sheetName.toUpperCase()];
    if (!headers) throw new Error(`Unknown sheet: ${sheetName}`);

    const rows = dataArray.map(data => 
      headers.map(header => data[header] || '')
    );

    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        resource: {
          values: rows
        }
      });

      return dataArray;
    } catch (error) {
      console.error(`Error bulk appending to ${sheetName}:`, error.message);
      throw error;
    }
  }
}

// Export singleton instance
export const sheetsService = new GoogleSheetsService();
export default sheetsService;
