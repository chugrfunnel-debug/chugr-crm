import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

function ProfilesPage() {
  const [profiles, setProfiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { error: showError } = useToast();

  useEffect(() => {
    loadProfiles();
    // Apply URL filters on mount
    const statusParam = searchParams.get('status');
    const filterParam = searchParams.get('filter');

    if (filterParam === 'cold') {
      setStatusFilter('cold');
    } else if (statusParam) {
      setStatusFilter(statusParam);
    }
  }, []);

  async function loadProfiles() {
    setIsLoading(true);
    try {
      const data = await api.getProfiles();
      setProfiles(data);
    } catch (err) {
      showError('Failed to load profiles');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  const filteredProfiles = profiles.filter(profile => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        profile.storeName?.toLowerCase().includes(query) ||
        profile.poc?.toLowerCase().includes(query) ||
        profile.city?.toLowerCase().includes(query);
      if (!matchesSearch) return false;
    }

    // Status filter - handle comma-separated values and special "cold" filter
    if (statusFilter !== 'all') {
      // Special "cold leads" filter
      if (statusFilter === 'cold') {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Exclude active customers and lost leads
        if (profile.status === 'active' || profile.status === 'reorder' || profile.status === 'lost') {
          return false;
        }

        // Include if status is "new"
        if (profile.status === 'new') return true;

        // Include if no contact date
        if (!profile.lastContactDate) return true;

        // Include if last contact was 30+ days ago
        const lastContact = new Date(profile.lastContactDate);
        return lastContact < thirtyDaysAgo;
      }

      // Regular status filter - handle comma-separated values
      const statuses = statusFilter.split(',').map(s => s.trim());
      if (!statuses.includes(profile.status)) {
        return false;
      }
    }

    // Type filter
    if (typeFilter !== 'all' && profile.storeType !== typeFilter) {
      return false;
    }

    return true;
  });

  const statusOptions = [
    { value: 'all', label: 'All Statuses' },
    { value: 'new', label: 'New Lead' },
    { value: 'pitched', label: 'Pitched' },
    { value: 'trial', label: 'Trial Placed' },
    { value: 'active', label: 'Active Customer' },
    { value: 'reorder', label: 'Reorder' },
    { value: 'lost', label: 'Lost' }
  ];

  const typeOptions = [
    { value: 'all', label: 'All Types' },
    { value: 'liquor_store', label: 'Liquor Store' },
    { value: 'smoke_shop', label: 'Smoke Shop' },
    { value: 'other', label: 'Other' }
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8"></div>
      </div>
    );
  }

  const getFilterLabel = (status) => {
    if (status === 'active,reorder') return 'Active Customers';
    if (status === 'pitched,trial') return 'Warm Leads';
    if (status === 'cold') return 'Cold Leads (New + 30+ days no contact)';
    const option = statusOptions.find(opt => opt.value === status);
    return option ? option.label : status;
  };

  const clearFilters = () => {
    setStatusFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
    navigate('/profiles');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profiles</h1>
          <p className="text-gray-500">
            {filteredProfiles.length === profiles.length
              ? `${profiles.length} total profiles`
              : `Showing ${filteredProfiles.length} of ${profiles.length} profiles`
            }
          </p>
        </div>
        <Link to="/log-reachout" className="btn-primary">
          + Add New Profile
        </Link>
      </div>

      {/* Active Filter Chips */}
      {statusFilter !== 'all' && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-600">Filtered by:</span>
          <div className="flex items-center gap-2 bg-cyan-50 border border-cyan-200 rounded-lg px-3 py-1.5">
            <span className="text-sm font-medium text-cyan-900">
              {getFilterLabel(statusFilter)}
            </span>
            <button
              onClick={clearFilters}
              className="text-cyan-600 hover:text-cyan-800 ml-1"
              aria-label="Clear filter"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <button
            onClick={clearFilters}
            className="text-sm text-gray-600 hover:text-gray-900 underline"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search by name, contact, or city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-input"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="form-select w-full sm:w-40"
          >
            {statusOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="form-select w-full sm:w-40"
          >
            {typeOptions.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Profiles List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {filteredProfiles.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-500">
            <p className="mb-2">No profiles found</p>
            <p className="text-sm">Try adjusting your filters or add a new profile.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="table-header px-4 py-3">Store</th>
                  <th className="table-header px-4 py-3 hidden sm:table-cell">Type</th>
                  <th className="table-header px-4 py-3 hidden md:table-cell">Contact</th>
                  <th className="table-header px-4 py-3 hidden lg:table-cell">Location</th>
                  <th className="table-header px-4 py-3">Status</th>
                  <th className="table-header px-4 py-3 hidden sm:table-cell">Units</th>
                  <th className="table-header px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredProfiles.map(profile => (
                  <tr key={profile.id} className="table-row">
                    <td className="table-cell">
                      <Link 
                        to={`/profiles/${profile.id}`}
                        className="font-medium text-gray-900 hover:text-cyan-600"
                      >
                        {profile.storeName}
                      </Link>
                      <p className="text-xs text-gray-500 sm:hidden capitalize">
                        {profile.storeType?.replace('_', ' ')}
                      </p>
                    </td>
                    <td className="table-cell hidden sm:table-cell capitalize">
                      {profile.storeType?.replace('_', ' ') || '-'}
                    </td>
                    <td className="table-cell hidden md:table-cell">
                      {profile.poc ? (
                        <div>
                          <p className="text-gray-900">{profile.poc}</p>
                          <p className="text-xs text-gray-500">{profile.phone || profile.email}</p>
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="table-cell hidden lg:table-cell">
                      {profile.city ? `${profile.city}, ${profile.state}` : '-'}
                    </td>
                    <td className="table-cell">
                      <span className={`inline-block px-2 py-1 rounded text-xs font-medium capitalize status-${profile.status}`}>
                        {profile.status || 'new'}
                      </span>
                    </td>
                    <td className="table-cell hidden sm:table-cell text-center">
                      {profile.totalUnitsSold || 0}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-2">
                        <Link
                          to={`/log-reachout/${profile.id}`}
                          className="text-cyan-600 hover:text-cyan-700 text-sm"
                        >
                          Log
                        </Link>
                        <Link
                          to={`/log-sale/${profile.id}`}
                          className="text-green-600 hover:text-green-700 text-sm"
                        >
                          Sale
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {statusOptions.slice(1).map(status => {
          const count = profiles.filter(p => p.status === status.value).length;
          return (
            <button
              key={status.value}
              onClick={() => setStatusFilter(status.value)}
              className={`p-3 rounded-lg text-center transition-colors ${
                statusFilter === status.value
                  ? 'bg-cyan-50 border-2 border-cyan-500'
                  : 'bg-white border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <p className="text-2xl font-bold text-gray-900">{count}</p>
              <p className="text-xs text-gray-500">{status.label}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ProfilesPage;
