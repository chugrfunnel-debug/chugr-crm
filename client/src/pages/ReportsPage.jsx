import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useToast } from '../context/ToastContext';

function ReportsPage() {
  const [salesReport, setSalesReport] = useState(null);
  const [reachoutsReport, setReachoutsReport] = useState(null);
  const [staleLeads, setStaleLeads] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('sales');
  const { error: showError } = useToast();

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [dealTypeFilter, setDealTypeFilter] = useState('');
  const [groupBy, setGroupBy] = useState('month');
  const [staleDays, setStaleDays] = useState(30);

  useEffect(() => {
    loadReports();
  }, []);

  async function loadReports() {
    setIsLoading(true);
    try {
      const [sales, reachouts, stale] = await Promise.all([
        api.getSalesReport({ groupBy: 'month' }),
        api.getReachoutsReport(),
        api.getStaleLeads(30)
      ]);
      setSalesReport(sales);
      setReachoutsReport(reachouts);
      setStaleLeads(stale.staleLeads || []);
    } catch (err) {
      showError('Failed to load reports');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function applyFilters() {
    setIsLoading(true);
    try {
      const filters = {};
      if (startDate) filters.startDate = startDate;
      if (endDate) filters.endDate = endDate;
      if (stateFilter) filters.state = stateFilter;
      if (dealTypeFilter) filters.dealType = dealTypeFilter;
      if (groupBy) filters.groupBy = groupBy;

      const sales = await api.getSalesReport(filters);
      setSalesReport(sales);
    } catch (err) {
      showError('Failed to apply filters');
    } finally {
      setIsLoading(false);
    }
  }

  async function loadStaleLeads() {
    try {
      const result = await api.getStaleLeads(staleDays);
      setStaleLeads(result.staleLeads || []);
    } catch (err) {
      showError('Failed to load stale leads');
    }
  }

  function exportToCSV(data, filename) {
    if (!data || data.length === 0) {
      showError('No data to export');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(h => `"${row[h] || ''}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  if (isLoading && !salesReport) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner w-8 h-8"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-500">Analyze your sales performance and pipeline</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-4">
          {['sales', 'reachouts', 'stale'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === tab
                  ? 'border-cyan-500 text-cyan-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'sales' && 'Sales Report'}
              {tab === 'reachouts' && 'Reachout Analytics'}
              {tab === 'stale' && 'Stale Leads'}
            </button>
          ))}
        </nav>
      </div>

      {/* Sales Report */}
      {activeTab === 'sales' && salesReport && (
        <div className="space-y-6">
          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="flex flex-wrap gap-4 items-end">
              <div>
                <label className="form-label">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="form-input"
                />
              </div>
              <div>
                <label className="form-label">State</label>
                <input
                  type="text"
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="form-input w-20"
                  placeholder="MA"
                  maxLength={2}
                />
              </div>
              <div>
                <label className="form-label">Deal Type</label>
                <select
                  value={dealTypeFilter}
                  onChange={(e) => setDealTypeFilter(e.target.value)}
                  className="form-select"
                >
                  <option value="">All</option>
                  <option value="consignment">Consignment</option>
                  <option value="net30">Net 30</option>
                  <option value="net60">Net 60</option>
                </select>
              </div>
              <div>
                <label className="form-label">Group By</label>
                <select
                  value={groupBy}
                  onChange={(e) => setGroupBy(e.target.value)}
                  className="form-select"
                >
                  <option value="month">Month</option>
                  <option value="state">State</option>
                  <option value="dealType">Deal Type</option>
                  <option value="store">Store</option>
                </select>
              </div>
              <button onClick={applyFilters} className="btn-primary">
                Apply Filters
              </button>
              <button 
                onClick={() => exportToCSV(salesReport.sales, 'sales-report')}
                className="btn-secondary"
              >
                Export CSV
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Total Sales</p>
              <p className="text-2xl font-bold text-gray-900">{salesReport.count}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Total Units</p>
              <p className="text-2xl font-bold text-gray-900">{salesReport.totalUnits}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Total Revenue</p>
              <p className="text-2xl font-bold text-green-600">
                ${salesReport.totalRevenue?.toFixed(2)}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <p className="text-sm text-gray-500">Avg per Sale</p>
              <p className="text-2xl font-bold text-gray-900">
                ${salesReport.count > 0 ? (salesReport.totalRevenue / salesReport.count).toFixed(2) : '0.00'}
              </p>
            </div>
          </div>

          {/* Grouped Data */}
          {salesReport.groupedData && Object.keys(salesReport.groupedData).length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="font-semibold text-gray-900">Breakdown by {groupBy}</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="table-header px-4 py-3 capitalize">{groupBy}</th>
                      <th className="table-header px-4 py-3">Sales</th>
                      <th className="table-header px-4 py-3">Units</th>
                      <th className="table-header px-4 py-3">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {Object.entries(salesReport.groupedData)
                      .sort((a, b) => b[1].revenue - a[1].revenue)
                      .map(([key, data]) => (
                        <tr key={key} className="table-row">
                          <td className="table-cell font-medium">{key}</td>
                          <td className="table-cell">{data.count}</td>
                          <td className="table-cell">{data.units}</td>
                          <td className="table-cell text-green-600">${data.revenue?.toFixed(2)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Recent Sales */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="font-semibold text-gray-900">Recent Sales</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="table-header px-4 py-3">Date</th>
                    <th className="table-header px-4 py-3">Store</th>
                    <th className="table-header px-4 py-3">Units</th>
                    <th className="table-header px-4 py-3">Amount</th>
                    <th className="table-header px-4 py-3">Deal Type</th>
                    <th className="table-header px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {salesReport.sales?.slice(0, 10).map(sale => (
                    <tr key={sale.id} className="table-row">
                      <td className="table-cell">{new Date(sale.saleDate).toLocaleDateString()}</td>
                      <td className="table-cell font-medium">{sale.storeName}</td>
                      <td className="table-cell">{sale.units}</td>
                      <td className="table-cell text-green-600">${sale.totalAmount}</td>
                      <td className="table-cell capitalize">{sale.dealType}</td>
                      <td className="table-cell">
                        <span className={`px-2 py-1 rounded text-xs ${
                          sale.deliveryStatus === 'delivered' 
                            ? 'bg-green-100 text-green-700'
                            : sale.deliveryStatus === 'shipped'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {sale.deliveryStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Reachouts Report */}
      {activeTab === 'reachouts' && reachoutsReport && (
        <div className="space-y-6">
          {/* Method Breakdown */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Conversion by Contact Method</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(reachoutsReport.byMethod || {}).map(([method, data]) => (
                <div key={method} className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-500 capitalize">{method}</p>
                  <p className="text-2xl font-bold text-gray-900">{data.total}</p>
                  <p className="text-sm text-green-600">{data.conversionRate}% converted</p>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Reachouts */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">Recent Reachouts</h2>
              <button 
                onClick={() => exportToCSV(reachoutsReport.reachouts, 'reachouts-report')}
                className="text-cyan-600 hover:text-cyan-700 text-sm"
              >
                Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="table-header px-4 py-3">Date</th>
                    <th className="table-header px-4 py-3">Store</th>
                    <th className="table-header px-4 py-3">Method</th>
                    <th className="table-header px-4 py-3">Status</th>
                    <th className="table-header px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reachoutsReport.reachouts?.slice(0, 10).map(r => (
                    <tr key={r.id} className="table-row">
                      <td className="table-cell">{new Date(r.date).toLocaleDateString()}</td>
                      <td className="table-cell font-medium">{r.storeName}</td>
                      <td className="table-cell capitalize">{r.method}</td>
                      <td className="table-cell">
                        <span className={`px-2 py-1 rounded text-xs capitalize status-${r.status}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="table-cell max-w-xs truncate">{r.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Stale Leads */}
      {activeTab === 'stale' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="flex items-center gap-4">
              <label className="form-label mb-0">Show leads not contacted in</label>
              <select
                value={staleDays}
                onChange={(e) => setStaleDays(parseInt(e.target.value))}
                className="form-select w-32"
              >
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
                <option value={90}>90 days</option>
              </select>
              <button onClick={loadStaleLeads} className="btn-primary">
                Update
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
              <h2 className="font-semibold text-gray-900">
                Stale Leads ({staleLeads.length})
              </h2>
              <button 
                onClick={() => exportToCSV(staleLeads, 'stale-leads')}
                className="text-cyan-600 hover:text-cyan-700 text-sm"
              >
                Export CSV
              </button>
            </div>
            {staleLeads.length === 0 ? (
              <div className="px-6 py-8 text-center text-gray-500">
                <p>No stale leads found! 🎉</p>
                <p className="text-sm mt-1">All your leads have been contacted recently.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="table-header px-4 py-3">Store</th>
                      <th className="table-header px-4 py-3">Location</th>
                      <th className="table-header px-4 py-3">Status</th>
                      <th className="table-header px-4 py-3">Last Contact</th>
                      <th className="table-header px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {staleLeads.map(lead => (
                      <tr key={lead.id} className="table-row">
                        <td className="table-cell font-medium">{lead.storeName}</td>
                        <td className="table-cell">{lead.city}, {lead.state}</td>
                        <td className="table-cell">
                          <span className={`px-2 py-1 rounded text-xs capitalize status-${lead.status}`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="table-cell text-red-500">
                          {lead.lastContactDate 
                            ? new Date(lead.lastContactDate).toLocaleDateString()
                            : 'Never'}
                        </td>
                        <td className="table-cell">
                          <a
                            href={`/log-reachout/${lead.id}`}
                            className="text-cyan-600 hover:text-cyan-700 text-sm"
                          >
                            Log Contact →
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReportsPage;
