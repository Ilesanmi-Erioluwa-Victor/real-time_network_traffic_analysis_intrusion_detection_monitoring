import { useState } from 'react';
import { useAlerts } from '../hooks/useAlerts';
import AlertFeed from '../components/AlertFeed';

export default function AlertsPage() {
  const { alerts, loading, filters, setFilters, acknowledge, resolve, markFP, loadMore, hasMore, total } = useAlerts();
  const [localFilters, setLocalFilters] = useState({ type: '', severity: '', status: '' });

  const handleFilter = () => {
    const f = {};
    if (localFilters.type) f.type = localFilters.type;
    if (localFilters.severity) f.severity = localFilters.severity;
    if (localFilters.status) f.status = localFilters.status;
    setFilters(f);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">Alerts</h2>
        {total > 0 && <span className="text-xs text-slate-500">{alerts.length} of {total}</span>}
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <select value={localFilters.type} onChange={e => setLocalFilters(p => ({ ...p, type: e.target.value }))} className="px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200 min-w-0">
          <option value="">All Types</option>
          <option value="port_scan">Port Scan</option>
          <option value="syn_flood">SYN Flood</option>
          <option value="icmp_flood">ICMP Flood</option>
          <option value="blacklisted_ip">Blacklisted IP</option>
          <option value="anomalous_volume">Anomalous Volume</option>
          <option value="suspicious_payload">Suspicious Payload</option>
        </select>
        <select value={localFilters.severity} onChange={e => setLocalFilters(p => ({ ...p, severity: e.target.value }))} className="px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200">
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={localFilters.status} onChange={e => setLocalFilters(p => ({ ...p, status: e.target.value }))} className="px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200">
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
          <option value="false_positive">False Positive</option>
        </select>
        <button onClick={handleFilter} className="px-4 py-2 bg-cyan-700 hover:bg-cyan-600 rounded text-sm text-white">Filter</button>
      </div>

      {loading && alerts.length === 0 ? (
        <p className="text-slate-500">Loading alerts...</p>
      ) : (
        <>
          <AlertFeed alerts={alerts} onAcknowledge={acknowledge} onResolve={resolve} onFalsePositive={markFP} />
          {hasMore && (
            <div className="text-center mt-4">
              <button onClick={loadMore} disabled={loading} className="px-6 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 rounded text-sm text-slate-300 transition-colors">
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
