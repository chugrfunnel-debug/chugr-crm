import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

function ProfileDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({});
  const { error: showError, success } = useToast();

  useEffect(() => {
    loadProfile();
  }, [id]);

  async function loadProfile() {
    setIsLoading(true);
    try {
      const data = await api.getProfile(id);
      setProfile(data);
      setEditData(data);
    } catch (err) {
      showError('Failed to load profile');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSave() {
    try {
      await api.updateProfile(id, editData);
      setProfile(editData);
      setIsEditing(false);
      success('Profile updated');
    } catch (err) {
      showError('Failed to update profile');
    }
  }

  async function handleDelete() {
    if (!confirm('Are you sure you want to delete this profile?')) return;
    
    try {
      await api.deleteProfile(id);
      success('Profile deleted');
      navigate('/profiles');
    } catch (err) {
      showError('Failed to delete profile');
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8"></div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Profile not found</p>
        <Link to="/profiles" className="text-cyan-600 hover:text-cyan-700">
          ← Back to profiles
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <Link to="/profiles" className="text-sm text-gray-500 hover:text-gray-700 mb-1 inline-block">
            ← Back to profiles
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{profile.storeName}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className={`px-2 py-1 rounded text-xs font-medium capitalize status-${profile.status}`}>
              {profile.status || 'new'}
            </span>
            <span className="text-gray-500 capitalize">
              {profile.storeType?.replace('_', ' ')}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to={`/log-reachout/${id}`} className="btn-primary">
            Log Reachout
          </Link>
          <Link to={`/log-sale/${id}`} className="btn-success">
            Log Sale
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Profile Details Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Profile Details</h2>
              {isEditing ? (
                <div className="flex gap-2">
                  <button onClick={handleSave} className="btn-primary text-sm">Save</button>
                  <button onClick={() => setIsEditing(false)} className="btn-secondary text-sm">Cancel</button>
                </div>
              ) : (
                <button onClick={() => setIsEditing(true)} className="text-cyan-600 hover:text-cyan-700 text-sm">
                  Edit
                </button>
              )}
            </div>
            <div className="p-6">
              {isEditing ? (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Store Name</label>
                    <input
                      type="text"
                      value={editData.storeName || ''}
                      onChange={(e) => setEditData({ ...editData, storeName: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Store Type</label>
                    <select
                      value={editData.storeType || ''}
                      onChange={(e) => setEditData({ ...editData, storeType: e.target.value })}
                      className="form-select"
                    >
                      <option value="liquor_store">Liquor Store</option>
                      <option value="smoke_shop">Smoke Shop</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="form-label">Point of Contact</label>
                    <input
                      type="text"
                      value={editData.poc || ''}
                      onChange={(e) => setEditData({ ...editData, poc: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Phone</label>
                    <input
                      type="tel"
                      value={editData.phone || ''}
                      onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Email</label>
                    <input
                      type="email"
                      value={editData.email || ''}
                      onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">Status</label>
                    <select
                      value={editData.status || ''}
                      onChange={(e) => setEditData({ ...editData, status: e.target.value })}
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
                  <div className="sm:col-span-2">
                    <label className="form-label">Contract URL (optional)</label>
                    <input
                      type="url"
                      value={editData.contractUrl || ''}
                      onChange={(e) => setEditData({ ...editData, contractUrl: e.target.value })}
                      className="form-input"
                      placeholder="https://drive.google.com/..."
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Link to signed contract (Google Drive, Dropbox, etc.)
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="form-label">Address</label>
                    <input
                      type="text"
                      value={editData.address || ''}
                      onChange={(e) => setEditData({ ...editData, address: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">City</label>
                    <input
                      type="text"
                      value={editData.city || ''}
                      onChange={(e) => setEditData({ ...editData, city: e.target.value })}
                      className="form-input"
                    />
                  </div>
                  <div>
                    <label className="form-label">State</label>
                    <input
                      type="text"
                      value={editData.state || ''}
                      onChange={(e) => setEditData({ ...editData, state: e.target.value })}
                      className="form-input"
                      maxLength={2}
                    />
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  <InfoRow label="Point of Contact" value={profile.poc} />
                  <InfoRow label="Phone" value={profile.phone} />
                  <InfoRow label="Email" value={profile.email} />
                  <InfoRow label="Address" value={profile.address} />
                  <InfoRow label="City" value={profile.city} />
                  <InfoRow label="State" value={profile.state} />
                  <InfoRow label="Last Contact" value={profile.lastContactDate ? new Date(profile.lastContactDate).toLocaleDateString() : null} />
                  <InfoRow label="Created" value={profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : null} />
                </div>
              )}
            </div>
          </div>

          {/* Reachouts Timeline */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Reachout History</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {(!profile.reachouts || profile.reachouts.length === 0) ? (
                <div className="px-6 py-8 text-center text-gray-500">
                  <p>No reachouts yet</p>
                  <Link to={`/log-reachout/${id}`} className="text-cyan-600 hover:text-cyan-700 text-sm">
                    Log first reachout →
                  </Link>
                </div>
              ) : (
                profile.reachouts.map(reachout => (
                  <div key={reachout.id} className="px-6 py-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="capitalize font-medium text-gray-900">{reachout.method}</span>
                          <span className={`px-2 py-0.5 rounded text-xs capitalize status-${reachout.status}`}>
                            {reachout.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{reachout.notes || 'No notes'}</p>
                        {reachout.followUpDate && (
                          <p className="text-xs text-yellow-600 mt-1">
                            Follow up: {new Date(reachout.followUpDate).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(reachout.date).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Sales History */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Sales History</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {(!profile.sales || profile.sales.length === 0) ? (
                <div className="px-6 py-8 text-center text-gray-500">
                  <p>No sales yet</p>
                  <Link to={`/log-sale/${id}`} className="text-green-600 hover:text-green-700 text-sm">
                    Log first sale →
                  </Link>
                </div>
              ) : (
                profile.sales.map(sale => (
                  <div key={sale.id} className="px-6 py-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {sale.units} units @ ${sale.pricePerUnit}/unit
                        </p>
                        <p className="text-sm text-gray-600">
                          Total: ${sale.totalAmount} • {sale.dealType}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            sale.deliveryStatus === 'delivered' 
                              ? 'bg-green-100 text-green-700'
                              : sale.deliveryStatus === 'shipped'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {sale.deliveryStatus}
                          </span>
                          <span className="text-xs text-gray-500">{sale.deliveryMethod}</span>
                        </div>
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(sale.saleDate).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Quick Stats */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Quick Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-500">Total Units Sold</span>
                <span className="font-bold text-gray-900">{profile.totalUnitsSold || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Reachouts</span>
                <span className="font-bold text-gray-900">{profile.reachouts?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Sales</span>
                <span className="font-bold text-gray-900">{profile.sales?.length || 0}</span>
              </div>
            </div>
          </div>

          {/* Contract Link */}
          {profile.contractUrl && (
            <a
              href={profile.contractUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white rounded-xl shadow-sm border border-green-200 p-4 hover:bg-green-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900">View Contract</p>
                  <p className="text-sm text-gray-500">Open signed agreement</p>
                </div>
              </div>
            </a>
          )}

          {/* Google Maps Link */}
          {profile.googlePlaceId && (
            <a
              href={`https://www.google.com/maps/place/?q=place_id:${profile.googlePlaceId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900">View on Google Maps</p>
                  <p className="text-sm text-gray-500">Open business profile</p>
                </div>
              </div>
            </a>
          )}

          {/* Danger Zone */}
          <div className="bg-white rounded-xl shadow-sm border border-red-200 p-4">
            <h3 className="font-semibold text-red-600 mb-2">Danger Zone</h3>
            <p className="text-sm text-gray-500 mb-3">
              Permanently delete this profile and all associated data.
            </p>
            <button
              onClick={handleDelete}
              className="btn-danger w-full"
            >
              Delete Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="font-medium text-gray-900">{value || '-'}</p>
    </div>
  );
}

export default ProfileDetail;
