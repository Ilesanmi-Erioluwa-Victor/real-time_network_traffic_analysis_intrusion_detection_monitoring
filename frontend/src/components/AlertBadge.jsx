const SEVERITY_COLORS = {
  critical: 'bg-red-900/50 text-red-300 border-red-700',
  high: 'bg-orange-900/50 text-orange-300 border-orange-700',
  medium: 'bg-yellow-900/50 text-yellow-300 border-yellow-700',
  low: 'bg-blue-900/50 text-blue-300 border-blue-700'
};

const STATUS_COLORS = {
  open: 'bg-red-900/30 text-red-300',
  acknowledged: 'bg-blue-900/30 text-blue-300',
  resolved: 'bg-green-900/30 text-green-300',
  false_positive: 'bg-slate-900/30 text-slate-400'
};

export function SeverityBadge({ severity }) {
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium border ${SEVERITY_COLORS[severity] || SEVERITY_COLORS.medium}`}>
      {severity}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[status] || STATUS_COLORS.open}`}>
      {status}
    </span>
  );
}

export function TypeBadge({ type }) {
  const colors = {
    port_scan: 'bg-purple-900/40 text-purple-300',
    syn_flood: 'bg-red-900/40 text-red-300',
    icmp_flood: 'bg-orange-900/40 text-orange-300',
    blacklisted_ip: 'bg-rose-900/40 text-rose-300',
    anomalous_volume: 'bg-yellow-900/40 text-yellow-300',
    suspicious_payload: 'bg-pink-900/40 text-pink-300'
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${colors[type] || 'bg-slate-700 text-slate-300'}`}>
      {type.replace(/_/g, ' ')}
    </span>
  );
}
