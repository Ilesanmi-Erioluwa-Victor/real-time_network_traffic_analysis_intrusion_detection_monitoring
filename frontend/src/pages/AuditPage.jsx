import { useState, useEffect } from 'react';
import { getAuditLogs } from '../services/api';

export default function AuditPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAuditLogs().then(data => {
      setLogs(data.auditLogs || []);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="text-xl font-bold text-white mb-4">Audit Log</h2>
      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : logs.length === 0 ? (
        <p className="text-slate-600 text-center py-8">No audit log entries yet</p>
      ) : (
        <div className="space-y-2">
          {logs.map(log => (
            <div key={log._id} className="bg-slate-800 rounded border border-slate-700 p-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 font-mono">{log.action}</span>
                <span className="text-slate-500">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
              {log.targetType && (
                <p className="text-xs text-slate-500 mt-1">
                  Target: {log.targetType} / {log.targetId}
                </p>
              )}
              {log.details && Object.keys(log.details).length > 0 && (
                <pre className="text-xs text-slate-600 mt-1 overflow-x-auto">{JSON.stringify(log.details, null, 2)}</pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
