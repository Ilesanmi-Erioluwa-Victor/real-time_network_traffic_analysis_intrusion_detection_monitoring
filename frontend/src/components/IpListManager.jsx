import { useState, useEffect } from 'react';

export default function IpListManager({ title, fetchItems, addItem, removeItem, emptyMessage }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ip, setIp] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const data = await fetchItems();
      const key = title.toLowerCase().includes('black') ? 'blacklistedIps' : 'whitelistedIps';
      setItems(data[key] || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await addItem(ip, reason);
      setIp('');
      setReason('');
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  };

  const handleRemove = async (id) => {
    try {
      await removeItem(id);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    }
  };

  return (
    <div>
      <h3 className="text-lg font-medium text-slate-200 mb-4">{title}</h3>

      <form onSubmit={handleAdd} className="flex flex-wrap gap-2 mb-4">
        <input placeholder="IP Address" value={ip} onChange={e => setIp(e.target.value)} required className="flex-1 min-w-[140px] px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200 placeholder-slate-500" />
        <input placeholder="Reason" value={reason} onChange={e => setReason(e.target.value)} className="flex-1 min-w-[140px] px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200 placeholder-slate-500" />
        <button type="submit" className="px-4 py-2 bg-cyan-700 hover:bg-cyan-600 rounded text-sm text-white">Add</button>
      </form>

      {error && <p className="text-red-400 text-xs mb-2">{error}</p>}

      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : items.length === 0 ? (
        <p className="text-slate-600 text-center py-8">{emptyMessage}</p>
      ) : (
        <div className="space-y-2">
          {items.map(item => (
            <div key={item._id} className="flex items-center justify-between bg-slate-800 rounded-lg border border-slate-700 p-3">
              <div>
                <span className="font-mono text-sm text-cyan-300">{item.ipAddress}</span>
                <p className="text-xs text-slate-500 mt-0.5">{item.reason}</p>
                <p className="text-xs text-slate-600">Added: {new Date(item.addedAt).toLocaleString()}</p>
              </div>
              <button onClick={() => handleRemove(item._id)} className="px-2 py-1 text-xs bg-red-800 hover:bg-red-700 rounded text-white">Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
