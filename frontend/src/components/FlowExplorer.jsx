import { useState } from 'react';
import { useFlows } from '../hooks/useFlows';

export default function FlowExplorer() {
  const { flows, loading, filters, setFilters, loadMore, hasMore, total } = useFlows();
  const [localFilters, setLocalFilters] = useState({ srcIp: '', dstIp: '', protocol: '' });

  const handleSearch = (e) => {
    e.preventDefault();
    const f = {};
    if (localFilters.srcIp) f.srcIp = localFilters.srcIp.split(':')[0];
    if (localFilters.dstIp) f.dstIp = localFilters.dstIp.split(':')[0];
    if (localFilters.protocol) f.protocol = localFilters.protocol;
    setFilters(f);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        {total > 0 && <span className="text-xs text-slate-500">{flows.length} of {total} flows</span>}
      </div>
      <form onSubmit={handleSearch} className="flex flex-wrap gap-2 mb-4">
        <input placeholder="Source IP (e.g. 192.168.1.10)" value={localFilters.srcIp} onChange={e => setLocalFilters(p => ({ ...p, srcIp: e.target.value }))} className="flex-1 min-w-[160px] px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200 placeholder-slate-500" />
        <input placeholder="Dest IP (e.g. 203.0.113.1)" value={localFilters.dstIp} onChange={e => setLocalFilters(p => ({ ...p, dstIp: e.target.value }))} className="flex-1 min-w-[160px] px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200 placeholder-slate-500" />
        <select value={localFilters.protocol} onChange={e => setLocalFilters(p => ({ ...p, protocol: e.target.value }))} className="px-3 py-2 bg-slate-800 border border-slate-600 rounded text-sm text-slate-200">
          <option value="">All</option>
          <option value="tcp">TCP</option>
          <option value="udp">UDP</option>
          <option value="icmp">ICMP</option>
        </select>
        <button type="submit" className="px-4 py-2 bg-cyan-700 hover:bg-cyan-600 rounded text-sm text-white">Search</button>
      </form>

      {loading && flows.length === 0 ? (
        <p className="text-slate-500">Loading...</p>
      ) : flows.length === 0 ? (
        <p className="text-slate-500 text-center py-8">No flow records found</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 border-b border-slate-700">
                  <th className="text-left p-2">Time</th>
                  <th className="text-left p-2">Proto</th>
                  <th className="text-left p-2">Src IP</th>
                  <th className="text-left p-2 hidden sm:table-cell">Src Port</th>
                  <th className="text-left p-2 hidden sm:table-cell">Dst IP</th>
                  <th className="text-left p-2 hidden md:table-cell">Dst Port</th>
                  <th className="text-right p-2 hidden md:table-cell">Pkts</th>
                  <th className="text-right p-2 hidden md:table-cell">Bytes</th>
                  <th className="text-left p-2 hidden lg:table-cell">Flags</th>
                </tr>
              </thead>
              <tbody>
                {flows.map(f => (
                  <tr key={f._id} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="p-2 text-slate-400 text-xs whitespace-nowrap">{new Date(f.firstSeenAt).toLocaleTimeString()}</td>
                    <td className="p-2"><span className="px-1.5 py-0.5 rounded text-xs bg-slate-700 text-slate-300 uppercase">{f.protocol}</span></td>
                    <td className="p-2 font-mono text-xs">{f.srcIp}</td>
                    <td className="p-2 font-mono text-xs hidden sm:table-cell text-slate-400">{f.srcPort || '-'}</td>
                    <td className="p-2 font-mono text-xs hidden sm:table-cell">{f.dstIp}</td>
                    <td className="p-2 font-mono text-xs hidden md:table-cell text-slate-400">{f.dstPort || '-'}</td>
                    <td className="p-2 text-right hidden md:table-cell">{f.packetCount}</td>
                    <td className="p-2 text-right hidden md:table-cell">{f.byteCount}</td>
                    <td className="p-2 text-xs text-slate-500 hidden lg:table-cell">{(f.tcpFlagsObserved || []).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
