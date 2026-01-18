import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

function ReachoutForm() {
  const { profileId } = useParams();
  const navigate = useNavigate();
  const { error: showError, success } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showProfileSearch, setShowProfileSearch] = useState(!profileId);
  
  const [formData, setFormData] = useState({
    profileId: profileId || '',
    createNewProfile: !profileId,
    storeName: '',
    storeType: 'liquor_store',
    address: '',
    city: '',
    state: 'MA',
    date: new Date().toISOString().split('T')[0],
    method: 'walkin',
    poc: '',
    phone: '',
    email: '',
    notes: '',
    followUpDate: '',
    followUpContext: '',
    status: 'new'
  });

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

    setIsLoading(true);
    try {
      const result = await api.createReachout(formData);
      success('Reachout logged successfully!');
      navigate(`/profiles/${result.profileId}`);
    } catch (err) {
      showError(err.message || 'Failed to log reachout');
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
        <h1 className="text-2xl font-bold text-gray-900">Log Reachout</h1>
        <p className="text-gray-500">Record a sales call, visit, or email</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Profile Selection */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Store Profile</h2>
          
          {showProfileSearch ? (
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Search existing profiles or type new store name..."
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
                      <p className="text-gray-500 text-sm mb-2">No matching profiles</p>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={createNew}
                    className="w-full px-4 py-3 text-left bg-cyan-50 hover:bg-cyan-100 border-t border-gray-200"
                  >
                    <p className="font-medium text-cyan-700">+ Create new profile "{searchQuery}"</p>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium text-gray-900">{formData.storeName}</p>
                <p className="text-sm text-gray-500">
                  {formData.createNewProfile ? 'New profile' : 'Existing profile'}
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
              <div className="sm:col-span-2">
                <label className="form-label">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="form-input"
                />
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

        {/* Contact Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Contact Details</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Date of Contact</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="form-input"
              />
            </div>
            <div>
              <label className="form-label">Method of Contact</label>
              <select
                value={formData.method}
                onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                className="form-select"
              >
                <option value="walkin">Walk-in</option>
                <option value="phone">Phone Call</option>
                <option value="email">Email</option>
                <option value="combo">Combination</option>
              </select>
            </div>
            <div>
              <label className="form-label">Point of Contact</label>
              <input
                type="text"
                value={formData.poc}
                onChange={(e) => setFormData({ ...formData, poc: e.target.value })}
                className="form-input"
                placeholder="e.g., John (Owner)"
              />
            </div>
            <div>
              <label className="form-label">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="form-input"
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="form-label">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="form-input"
                placeholder="store@example.com"
              />
            </div>
          </div>
        </div>

        {/* Notes & Follow-up */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Notes & Follow-up</h2>
          <div className="space-y-4">
            <div>
              <label className="form-label">Notes from Meeting</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="form-textarea"
                rows={4}
                placeholder="What did you discuss? Any key takeaways?"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="form-label">Follow-up Date</label>
                <input
                  type="date"
                  value={formData.followUpDate}
                  onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })}
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">Lead Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="form-select"
                >
                  <option value="new">New Lead</option>
                  <option value="pitched">Pitched</option>
                  <option value="trial">Trial Placed</option>
                  <option value="active">Active Customer</option>
                  <option value="reorder">Reorder</option>
                  <option value="lost">Lost</option>
                </select>
              </div>
            </div>
            <div>
              <label className="form-label">Follow-up Context</label>
              <input
                type="text"
                value={formData.followUpContext}
                onChange={(e) => setFormData({ ...formData, followUpContext: e.target.value })}
                className="form-input"
                placeholder="e.g., Check if they need to reorder"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="btn-primary flex-1 py-3 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="spinner"></div>
                Saving...
              </>
            ) : (
              'Save Reachout'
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

export default ReachoutForm;
