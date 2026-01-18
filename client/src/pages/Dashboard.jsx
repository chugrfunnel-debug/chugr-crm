import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [pendingFollowUps, setPendingFollowUps] = useState([]);
  const [pendingDeliveries, setPendingDeliveries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { error: showError, success } = useToast();

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setIsLoading(true);
    try {
      const [statsData, followUps, deliveries] = await Promise.all([
        api.getDashboardStats(),
        api.getPendingFollowUps(),
        api.getPendingDeliveries()
      ]);
      setStats(statsData);
      setPendingFollowUps(followUps);
      setPendingDeliveries(deliveries);
    } catch (err) {
      showError('Failed to load dashboard data');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleMarkContacted(reachoutId) {
    try {
      await api.markAsContacted(reachoutId);
      setPendingFollowUps(prev => prev.filter(f => f.id !== reachoutId));
      success('Marked as contacted');
    } catch (err) {
      showError('Failed to update');
    }
  }

  async function handleUpdateDelivery(saleId, status) {
    try {
      await api.updateDeliveryStatus(saleId, status);
      if (status === 'delivered') {
        setPendingDeliveries(prev => prev.filter(d => d.id !== saleId));
      } else {
        setPendingDeliveries(prev => 
          prev.map(d => d.id === saleId ? { ...d, deliveryStatus: status } : d)
        );
      }
      success(`Delivery marked as ${status}`);
    } catch (err) {
      showError('Failed to update delivery');
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-500">Welcome back! Here's your sales overview.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/log-reachout" className="btn-primary">+ Log Reachout</Link>
          <Link to="/log-sale" className="btn-success">$ Log Sale</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Profiles" value={stats?.totalProfiles || 0} color="blue" link="/profiles" />
        <StatCard label="Active Customers" value={stats?.activeCustomers || 0} color="green" link="/profiles?status=active,reorder" />
        <StatCard label="Win Rate" value={`${stats?.winRate || 0}%`} color="purple" />
        <StatCard label="Units Sold" value={stats?.totalUnits || 0} color="cyan" />
      </div>

      <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-cyan-100 text-sm">Total Revenue</p>
            <p className="text-3xl font-bold mt-1">
              ${(stats?.totalRevenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <Link to="/profiles?status=pitched,trial" className="text-right hover:bg-cyan-600 rounded-lg p-2 -m-2 transition-colors">
            <p className="text-cyan-100 text-sm">Warm Leads</p>
            <p className="text-2xl font-bold mt-1">{stats?.warmLeads || 0}</p>
          </Link>
          <Link to="/profiles?filter=cold" className="text-right hover:bg-cyan-600 rounded-lg p-2 -m-2 transition-colors">
            <p className="text-cyan-100 text-sm">Cold Leads</p>
            <p className="text-2xl font-bold mt-1">{stats?.coldLeads || 0}</p>
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Pending Follow-ups</h2>
            <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs font-medium">
              {pendingFollowUps.length}
            </span>
          </div>
          <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
            {pendingFollowUps.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-500">
                <p>No pending follow-ups 🎉</p>
              </div>
            ) : (
              pendingFollowUps.slice(0, 5).map(followUp => (
                <div key={followUp.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link to={`/profiles/${followUp.profileId}`} className="font-medium text-gray-900 hover:text-cyan-600">
                        {followUp.storeName}
                      </Link>
                      <p className="text-sm text-gray-500 truncate mt-1">
                        {followUp.followUpContext || 'No context provided'}
                      </p>
                      <p className="text-xs text-red-500 mt-1">
                        Due: {new Date(followUp.followUpDate).toLocaleDateString()}
                      </p>
                    </div>
                    <button onClick={() => handleMarkContacted(followUp.id)} className="btn-secondary text-xs whitespace-nowrap">
                      ✓ Contacted
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Active Deliveries</h2>
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-xs font-medium">
              {pendingDeliveries.length}
            </span>
          </div>
          <div className="divide-y divide-gray-100 max-h-80 overflow-y-auto">
            {pendingDeliveries.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-500">
                <p>No pending deliveries</p>
              </div>
            ) : (
              pendingDeliveries.slice(0, 5).map(delivery => (
                <div key={delivery.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link to={`/profiles/${delivery.profileId}`} className="font-medium text-gray-900 hover:text-cyan-600">
                        {delivery.storeName}
                      </Link>
                      <p className="text-sm text-gray-500 mt-1">
                        {delivery.units} units • {delivery.deliveryMethod}
                      </p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${
                        delivery.deliveryStatus === 'shipped' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {delivery.deliveryStatus}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      {delivery.deliveryStatus === 'pending' && (
                        <button onClick={() => handleUpdateDelivery(delivery.id, 'shipped')} className="text-xs text-blue-600 hover:text-blue-700">
                          Mark Shipped
                        </button>
                      )}
                      <button onClick={() => handleUpdateDelivery(delivery.id, 'delivered')} className="text-xs text-green-600 hover:text-green-700">
                        Mark Delivered
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {stats?.salesByDealType && Object.keys(stats.salesByDealType).length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Units by Deal Type</h2>
          <div className="grid grid-cols-3 gap-4">
            {Object.entries(stats.salesByDealType).map(([type, units]) => (
              <div key={type} className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{units}</p>
                <p className="text-sm text-gray-500 capitalize">{type}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color, link }) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    cyan: 'bg-cyan-50 text-cyan-600'
  };

  const CardContent = () => (
    <>
      <div className={`inline-block p-2 rounded-lg ${colorClasses[color]} mb-2`}>
        <div className="w-5 h-5"></div>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
    </>
  );

  if (link) {
    return (
      <Link to={link} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 block hover:shadow-md hover:border-cyan-300 transition-all">
        <CardContent />
      </Link>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <CardContent />
    </div>
  );
}

export default Dashboard;
