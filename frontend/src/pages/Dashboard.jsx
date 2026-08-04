import { useState, useEffect } from 'react';
import { getAlertSummary } from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { useAlerts } from '../hooks/useAlerts';
import AlertFeed from '../components/AlertFeed';
import TopTalkers from '../components/TopTalkers';
import IngestionHealth from '../components/IngestionHealth';
import { TypeBadge } from '../components/AlertBadge';
import SeedButton from '../components/SeedButton';

export default function Dashboard() {
  const { alerts: liveAlerts, connected } = useSocket();
  const [summary, setSummary] = useState(null);
  const { alerts: fetchedAlerts, loading, loadMore, hasMore, total, acknowledge, resolve, markFP } = useAlerts();

  useEffect(() => {
    getAlertSummary().then(setSummary).catch(() => {});
  }, []);

  const displayAlerts = liveAlerts.length > 0
    ? [...liveAlerts.slice(0, 5), ...fetchedAlerts.filter(a => !liveAlerts.some(l => l._id === a._id))].slice(0, 50)
    : fetchedAlerts;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Dashboard</h2>
        <span className={`flex items-center gap-1.5 text-xs ${connected ? 'text-green-400' : 'text-red-400'}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
          {connected ? 'Live' : 'Connecting...'}
        </span>
      </div>

      <SeedButton />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 rounded-lg border border-slate-700 p-4">
          <h3 className="text-xs text-slate-500 uppercase tracking-wide">Ingestion Health</h3>
          <div className="mt-2"><IngestionHealth /></div>
        </div>
        <div className="bg-slate-800 rounded-lg border border-slate-700 p-4">
          <h3 className="text-xs text-slate-500 uppercase tracking-wide">Alert Summary</h3>
          <div className="mt-2 space-y-1">
            {summary ? summary.byType.map(t => (
              <div key={t._id} className="flex justify-between text-xs">
                <TypeBadge type={t._id} />
                <span className="text-slate-300">{t.count}</span>
              </div>
            )) : <p className="text-xs text-slate-600">Loading...</p>}
          </div>
        </div>
        <div className="bg-slate-800 rounded-lg border border-slate-700 p-4 md:col-span-2">
          <TopTalkers />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium text-slate-400">Recent Alerts</h3>
          {total > 0 && <span className="text-xs text-slate-500">{displayAlerts.length} of {total}</span>}
        </div>
        <AlertFeed alerts={displayAlerts} onAcknowledge={acknowledge} onResolve={resolve} onFalsePositive={markFP} />
        {hasMore && (
          <div className="text-center mt-4">
            <button onClick={loadMore} disabled={loading} className="px-6 py-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 rounded text-sm text-slate-300 transition-colors">
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
