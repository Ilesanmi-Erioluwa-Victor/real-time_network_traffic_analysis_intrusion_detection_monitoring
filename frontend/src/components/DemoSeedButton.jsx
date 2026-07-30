import { useState } from 'react';
import { seedDemoData } from '../services/api';

export default function DemoSeedButton({ onComplete }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSeed = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await seedDemoData();
      setResult(data);
      if (onComplete) onComplete(data);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 p-4 col-span-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-medium text-slate-300">Demo Data</h3>
          <p className="text-xs text-slate-500 mt-0.5">Generate simulated traffic, port scans, and alerts for demonstration</p>
        </div>
        <button
          onClick={handleSeed}
          disabled={loading}
          className="px-4 py-2 bg-purple-700 hover:bg-purple-600 disabled:bg-slate-700 rounded text-sm text-white font-medium transition-colors"
        >
          {loading ? 'Generating...' : 'Generate Demo Data'}
        </button>
      </div>

      {loading && (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <span className="w-3 h-3 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          Seeding database...
        </div>
      )}

      {result && (
        <div className="mt-3 bg-green-900/30 border border-green-700 rounded p-3">
          <p className="text-xs text-green-300 font-medium">✅ Demo data injected!</p>
          <p className="text-xs text-green-400/80 mt-1">{result.totalFlows} flows across {result.sessions?.length || 0} sessions</p>
          <p className="text-xs text-slate-500 mt-1">Refresh the page to see flows, top talkers, and alerts.</p>
        </div>
      )}

      {error && (
        <div className="mt-3 bg-red-900/30 border border-red-700 rounded p-3">
          <p className="text-xs text-red-300">❌ {error}</p>
        </div>
      )}
    </div>
  );
}
