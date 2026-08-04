import { useState } from 'react';
import { SeverityBadge, StatusBadge, TypeBadge } from './AlertBadge';

export default function AlertFeed({ alerts, onAcknowledge, onResolve, onFalsePositive }) {
  const [note, setNote] = useState({});
  const [expanded, setExpanded] = useState(null);

  const handleAction = (id, action) => {
    const n = note[id] || '';
    action(id, n);
    setNote(prev => ({ ...prev, [id]: '' }));
  };

  return (
    <div className="space-y-2">
      {alerts.length === 0 && (
        <p className="text-slate-500 text-center py-8">No alerts to display</p>
      )}
      {alerts.map(alert => (
        <div key={alert._id} className="bg-slate-800 rounded-lg border border-slate-700 p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <TypeBadge type={alert.type} />
                <SeverityBadge severity={alert.severity} />
                <StatusBadge status={alert.status} />
                <span className="text-xs text-slate-500">
                  {new Date(alert.detectedAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-slate-300 mt-1">{alert.ruleTriggered}</p>
              <div className="flex gap-4 mt-1 text-xs text-slate-500">
                <span>From: {alert.sourceIp}</span>
                <span>To: {alert.targetIp}{alert.targetPort ? `:${alert.targetPort}` : ''}</span>
              </div>
            </div>
          </div>

          {alert.status === 'open' && (onAcknowledge || onResolve || onFalsePositive) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Optional note..."
                value={note[alert._id] || ''}
                onChange={e => setNote(prev => ({ ...prev, [alert._id]: e.target.value }))}
                className="flex-1 min-w-[120px] px-2 py-1 text-xs bg-slate-900 border border-slate-600 rounded text-slate-200 placeholder-slate-500"
              />
              <div className="flex gap-1">
                {onAcknowledge && <button onClick={() => handleAction(alert._id, onAcknowledge)} className="px-2 py-1 text-xs bg-blue-700 hover:bg-blue-600 rounded text-white">Acknowledge</button>}
                {onResolve && <button onClick={() => handleAction(alert._id, onResolve)} className="px-2 py-1 text-xs bg-green-700 hover:bg-green-600 rounded text-white">Resolve</button>}
                {onFalsePositive && <button onClick={() => handleAction(alert._id, onFalsePositive)} className="px-2 py-1 text-xs bg-slate-600 hover:bg-slate-500 rounded text-white">False Positive</button>}
              </div>
            </div>
          )}

          {alert.analystNote && (
            <div className="mt-2 text-xs text-slate-400 bg-slate-900/50 rounded p-2">
              Note: {alert.analystNote}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
