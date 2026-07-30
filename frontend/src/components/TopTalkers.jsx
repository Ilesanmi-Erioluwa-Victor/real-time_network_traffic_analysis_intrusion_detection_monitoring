import { useState, useEffect } from 'react';
import { getTopTalkers } from '../services/api';

export default function TopTalkers() {
  const [talkers, setTalkers] = useState([]);
  const [range, setRange] = useState(60);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getTopTalkers(range).then(data => {
      setTalkers(data.topTalkers || []);
    }).finally(() => setLoading(false));
  }, [range]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-slate-400">Top Talkers</h3>
        <select value={range} onChange={e => setRange(Number(e.target.value))} className="px-2 py-1 bg-slate-800 border border-slate-600 rounded text-xs text-slate-200">
          <option value={15}>15 min</option>
          <option value={60}>1 hour</option>
          <option value={360}>6 hours</option>
          <option value={1440}>24 hours</option>
        </select>
      </div>
      {loading ? (
        <p className="text-slate-500 text-xs">Loading...</p>
      ) : talkers.length === 0 ? (
        <p className="text-slate-600 text-xs">No data for this period</p>
      ) : (
        <div className="space-y-2">
          {talkers.map((t, i) => (
            <div key={t._id} className="flex items-center gap-3">
              <span className="text-xs text-slate-500 w-5">{i + 1}.</span>
              <span className="font-mono text-xs text-cyan-300 flex-1">{t._id}</span>
              <div className="flex gap-3 text-xs text-slate-400">
                <span>{t.flowCount} flows</span>
                <span>{(t.totalBytes / 1024).toFixed(1)} KB</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
