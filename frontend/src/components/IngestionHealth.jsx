import { useState, useEffect } from 'react';
import { getIngestionHealth } from '../services/api';

export default function IngestionHealth() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchHealth = () => {
    getIngestionHealth().then(data => {
      setHealth(data);
    }).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <p className="text-slate-500 text-xs">Loading...</p>;
  if (!health || health.status === 'no_data') return <p className="text-slate-600 text-xs">No ingestion data yet</p>;

  const lagColor = health.ingestionLagSeconds > 60 ? 'text-red-400' : health.ingestionLagSeconds > 30 ? 'text-yellow-400' : 'text-green-400';

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${health.status === 'healthy' ? 'bg-green-400' : 'bg-yellow-400'}`} />
        <span className="text-xs text-slate-400 capitalize">{health.status}</span>
      </div>
      <div>
        <span className="text-xs text-slate-500">Lag: </span>
        <span className={`text-xs font-mono ${lagColor}`}>{health.ingestionLagSeconds}s</span>
      </div>
      {health.lastFileName && (
        <div className="text-xs text-slate-600">Last: {health.lastFileName}</div>
      )}
    </div>
  );
}
