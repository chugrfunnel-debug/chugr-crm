import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

function SaleForm() {
  const { profileId } = useParams();
  const navigate = useNavigate();
  const { error: showError, success } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showProfileSearch, setShowProfileSearch] = useState(!profileId);
  
  const [formData, setFormData] = useState({
    profileId: profileId || '',
    createNewProfile: false,
    storeName: '',
    storeType: 'liquor_store',
    address: '',
    city: '',
    state: 'MA',
    poc: '',
    phone: '',
    email: '',
    units: '',
    pricePerUnit: '15',
    dealType: 'consignment',
    saleDate: new Date().toISOString().split('T')[0],
    deliveryDate: '',
    deliveryMethod: 'local',
    deliveryStatus: 'pending',
    notes: ''
  });

  const totalAmount = (parseFloat(formData.units) || 0) * (parseFloat(formData.pricePerUnit) || 0);

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    if (profileId) {
      loadProfileData(profileId);
    }
  }, [profileId]);

  async function loadProfiles() {
    try {
      const data = await api.getProfiles();
      setProfiles(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadProfileData(id) {
    try {
      const profile = await api.getProfile(id);
      setFormData(prev => ({
        ...prev,
        profileId: id,
        createNewProfile: false,
        storeName: profile.storeName,
        poc: profile.poc || '',
        phone: profile.phone || '',
        email: profile.email || ''
      }));
      setShowProfileSearch(false);
    } catch (err) {
      showError('Failed to load profile');
    }
  }

  function selectProfile(profile) {
    setFormData(prev => ({
      ...prev,
      profileId: profile.id,
      createNewProfile: false,
      storeName: profile.storeName,
      poc: profile.poc || '',
      phone: profile.phone || '',
      email: profile.email || ''
    }));
    setShowProfileSearch(false);
    setSearchQuery('');
  }

  function createNew() {
    setFormData(prev => ({
      ...prev,
      profileId: '',
      createNewProfile: true,
      storeName: searchQuery,
      poc: '',
      phone: '',
      email: ''
    }));
    setShowProfileSearch(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    
    if (!formData.createNewProfile && !formData.profileId) {
      showError('Please select a profile or create a new one');
      return;
    }

    if (formData.createNewProfile && !formData.storeName) {
      showError('Store name is required');
      return;
    }

    if (!formData.units || parseFloat(formData.units) <= 0) {
      showError('Please enter a valid number of units');
      return;
    }

    setIsLoading(true);
    try {
      const result = await api.createSale(formData);
      success(`Sale logged! Total: $${totalAmount.toFixed(2)}`);
      navigate(`/profiles/${result.profileId}`);
    } catch (err) {
      showError(err.message || 'Failed to log sale');
    } finally {
      setIsLoading(false);
    }
  }

  const filteredProfiles = profiles.filter(p =>
    p.storeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.poc?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="mb-6">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-700 mb-1 inline-block">
          ← Back to dashboard
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Log Sale</h1>
        <p className="text-gray-500">Record a new sale transaction</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Selection */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Store Profile</h2>
          
          {showProfileSearch ? (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Search existing profiles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-input"
                autoFocus
              />
              
              {searchQuery && (
                <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
                  {filteredProfiles.length > 0 ? (
                    <div className="divide-y divide-gray-100">
                      {filteredProfiles.slice(0, 5).map(profile => (
                        <button
                          key={profile.id}
                          type="button"
                          onClick={() => selectProfile(profile)}
                          className="w-full px-4 py-3 text-left hover:bg-gray-50"
                        >
                          <p className="font-medium text-gray-900">{profile.storeName}</p>
                          <p className="text-sm text-gray-500">{profile.city}, {profile.state}</p>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="px-4 py-3 text-center">
                      <p className="text-gray-500 text-sm">No matching profiles</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={createNew}
                    className="w-full px-4 py-3 text-left bg-green-50 hover:bg-green-100 border-t border-gray-200"
                  >
                    <p className="font-medium text-green-700">+ Create new customer "{searchQuery}"</p>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">{formData.storeName}</p>
                <p className="text-sm text-gray-500">
                  {formData.createNewProfile ? 'New customer' : 'Existing profile'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileSearch(true)}
                className="text-cyan-600 hover:text-cyan-700 text-sm"
              >
                Change
              </button>
            </div>
          )}

          {/* New Profile Fields */}
          {formData.createNewProfile && !showProfileSearch && (
            <div className="mt-4 pt-4 border-t border-gray-200 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Store Name *</label>
                <input
                  type="text"
                  value={formData.storeName}
                  onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                  className="form-input"
                  required
                />
              </div>
              <div>
                <label className="form-label">Store Type</label>
                <select
                  value={formData.storeType}
                  onChange={(e) => setFormData({ ...formData, storeType: e.target.value })}
                  className="form-select"
                >
                  <option value="liquor_store">Liquor Store</option>
                  <option value="smoke_shop">Smoke Shop</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="form-label">City</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">State</label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="form-input"
                  maxLength={2}
                />
              </div>
            </div>
          )}
        </div>

        {/* Sale Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Sale Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Units Sold *</label>
              <input
                type="number"
                value={formData.units}
                onChange={(e) => setFormData({ ...formData, units: e.target.value })}
                className="form-input"
                min="1"
                required
                placeholder="e.g., 10"
              />
            </div>
            <div>
              <label className="form-label">Price per Unit ($)</label>
              <input
                type="number"
                value={formData.pricePerUnit}
                onChange={(e) => setFormData({ ...formData, pricePerUnit: e.target.value })}
                className="form-input"
                min="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="form-label">Deal Type</label>
              <select
                value={formData.dealType}
                onChange={(e) => setFormData({ ...formData, dealType: e.target.value })}
                className="form-select"
              >
                <option value="consignment">Consignment</option>
                <option value="net30">Net 30</option>
                <option value="net60">Net 60</option>
              </select>
            </div>
            <div>
              <label className="form-label">Sale Date</label>
              <input
                type="date"
                value={formData.saleDate}
                onChange={(e) => setFormData({ ...formData, saleDate: e.target.value })}
                className="form-input"
              />
            </div>
          </div>

          {/* Total Preview */}
          <div className="mt-4 p-4 bg-green-50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-green-700 font-medium">Total Sale Amount</span>
              <span className="text-2xl font-bold text-green-700">
                ${totalAmount.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Delivery Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Delivery Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Target Delivery Date</label>
              <input
                type="date"
                value={formData.deliveryDate}
                onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                className="form-input"
              />
            </div>
            <div>
              <label className="form-label">Delivery Method</label>
              <select
                value={formData.deliveryMethod}
                onChange={(e) => setFormData({ ...formData, deliveryMethod: e.target.value })}
                className="form-select"
              >
                <option value="local">Local Drop-off</option>
                <option value="usps">USPS</option>
                <option value="ups">UPS</option>
              </select>
            </div>
            <div>
              <label className="form-label">Delivery Status</label>
              <select
                value={formData.deliveryStatus}
                onChange={(e) => setFormData({ ...formData, deliveryStatus: e.target.value })}
                className="form-select"
              >
                <option value="pending">Pending</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
              </select>
            </div>
            <div>
              <label className="form-label">Notes</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="form-input"
                placeholder="Any special instructions"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={isLoading || !formData.units}
            className="btn-success flex-1 py-3 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="spinner"></div>
                Saving...
              </>
            ) : (
              `Log Sale ($${totalAmount.toFixed(2)})`
            )}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary px-6"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default SaleForm;
