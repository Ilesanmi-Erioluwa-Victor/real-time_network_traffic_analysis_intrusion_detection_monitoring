import { useState } from 'react';
import { seedData } from '../services/api';

export default function SeedButton() {
  const [loading, setLoading] = useState(false);

  async function handleSeed() {
    setLoading(true);
    try {
      const data = await seedData();
      alert(`Data seeded: ${data.totalFlows} flows across ${data.sessions.length} sessions`);
      window.location.reload();
    } catch (err) {
      alert('Failed to seed data: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Seed Data</h3>
      </div>
      <p className="text-xs text-slate-400 mb-4 leading-relaxed">
        Generate simulated traffic, port scans, and alerts for demonstration
      </p>
      <div className="flex items-center gap-3">
        <button
          onClick={handleSeed}
          disabled={loading}
          className="px-4 py-2 bg-purple-700 hover:bg-purple-600 disabled:bg-slate-700 rounded text-sm text-white font-medium transition-colors"
        >
          {loading ? 'Seeding...' : 'Generate Data'}
        </button>
        {loading && <span className="text-xs text-slate-500">Inserting sessions & flows...</span>}
      </div>
    </div>
  );
}
