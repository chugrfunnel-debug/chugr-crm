const API_URL = import.meta.env.VITE_API_URL || '';

// Get auth token from localStorage
function getToken() {
  return localStorage.getItem('chugr_token');
}

// Make authenticated API request
async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}/api${endpoint}`, {
    ...options,
    headers,
  });

  // Handle unauthorized
  if (response.status === 401) {
    localStorage.removeItem('chugr_token');
    window.location.href = '/login';
    throw new Error('Session expired. Please log in again.');
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Request failed');
  }

  return data;
}

// API methods
export const api = {
  // Auth
  login: (password) => 
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  
  verifySession: () => 
    apiRequest('/auth/verify'),
  
  logout: () =>
    apiRequest('/auth/logout', { method: 'POST' }),

  // Profiles
  getProfiles: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/profiles${params ? `?${params}` : ''}`);
  },
  
  getProfile: (id) => 
    apiRequest(`/profiles/${id}`),
  
  createProfile: (data) =>
    apiRequest('/profiles', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateProfile: (id, data) =>
    apiRequest(`/profiles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  deleteProfile: (id) =>
    apiRequest(`/profiles/${id}`, { method: 'DELETE' }),
  
  bulkCreateProfiles: (profiles) =>
    apiRequest('/profiles/bulk', {
      method: 'POST',
      body: JSON.stringify({ profiles }),
    }),
  
  searchProfiles: (query) =>
    apiRequest(`/profiles/search/${encodeURIComponent(query)}`),

  // Reachouts
  getReachouts: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/reachouts${params ? `?${params}` : ''}`);
  },
  
  getReachout: (id) =>
    apiRequest(`/reachouts/${id}`),
  
  createReachout: (data) =>
    apiRequest('/reachouts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateReachout: (id, data) =>
    apiRequest(`/reachouts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  deleteReachout: (id) =>
    apiRequest(`/reachouts/${id}`, { method: 'DELETE' }),
  
  getPendingFollowUps: () =>
    apiRequest('/reachouts/followups/pending'),
  
  markAsContacted: (id) =>
    apiRequest(`/reachouts/${id}/mark-contacted`, { method: 'POST' }),

  // Sales
  getSales: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/sales${params ? `?${params}` : ''}`);
  },
  
  getSale: (id) =>
    apiRequest(`/sales/${id}`),
  
  createSale: (data) =>
    apiRequest('/sales', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  
  updateSale: (id, data) =>
    apiRequest(`/sales/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  
  deleteSale: (id) =>
    apiRequest(`/sales/${id}`, { method: 'DELETE' }),
  
  getPendingDeliveries: () =>
    apiRequest('/sales/deliveries/pending'),
  
  updateDeliveryStatus: (id, status) =>
    apiRequest(`/sales/${id}/update-delivery`, {
      method: 'POST',
      body: JSON.stringify({ deliveryStatus: status }),
    }),

  // Colleges
  getColleges: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/colleges${params ? `?${params}` : ''}`);
  },
  
  getCollegesByState: (state) =>
    apiRequest(`/colleges/state/${state}`),
  
  getCollegesNearby: (lat, lng, radiusMiles) =>
    apiRequest(`/colleges/nearby/${lat}/${lng}/${radiusMiles}`),
  
  getCollegeStates: () =>
    apiRequest('/colleges/meta/states'),

  // Places (Google Places API)
  searchStores: (lat, lng, radius, type = null) => {
    const params = new URLSearchParams({ lat, lng, radius });
    if (type) params.append('type', type);
    return apiRequest(`/places/search?${params}`);
  },
  
  getPlaceDetails: (placeId) =>
    apiRequest(`/places/details/${placeId}`),
  
  geocodeAddress: (address) =>
    apiRequest(`/places/geocode?address=${encodeURIComponent(address)}`),
  
  radiusSearch: (data) =>
    apiRequest('/places/radius-search', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Dashboard
  getDashboardStats: () =>
    apiRequest('/dashboard/stats'),
  
  getSalesReport: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/dashboard/reports/sales${params ? `?${params}` : ''}`);
  },
  
  getReachoutsReport: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/dashboard/reports/reachouts${params ? `?${params}` : ''}`);
  },
  
  getStaleLeads: (days = 30) =>
    apiRequest(`/dashboard/stale-leads?days=${days}`),
  
  exportData: (type) =>
    apiRequest(`/dashboard/export/${type}`),
};

export default api;
