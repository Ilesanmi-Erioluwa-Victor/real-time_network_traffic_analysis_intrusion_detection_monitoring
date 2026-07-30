import { useState } from 'react';

const NAV_ITEMS = [
  { path: '', label: 'Dashboard', icon: '◉' },
  { path: 'alerts', label: 'Alerts', icon: '⚡' },
  { path: 'flows', label: 'Flow Explorer', icon: '⇄' },
  { path: 'blacklist', label: 'Blacklist', icon: '⊘' },
  { path: 'whitelist', label: 'Whitelist', icon: '✓' },
  { path: 'audit', label: 'Audit Log', icon: '📋' },
];

export default function Layout({ children, connected, user, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const currentPath = (window.location.hash.slice(1) || '').replace(/^\//, '') || '';

  return (
    <div className="flex h-screen bg-slate-900">
      <aside className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-slate-800 border-r border-slate-700 transition-all duration-200 flex flex-col`}>
        <div className="p-4 border-b border-slate-700">
          <h1 className={`font-bold text-cyan-400 ${!sidebarOpen && 'hidden'}`}>NetSentry</h1>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-400 hover:text-white mt-1 text-lg">☰</button>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {NAV_ITEMS.map(item => (
            <a
              key={item.path}
              href={`#/${item.path}`}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                currentPath === item.path ? 'bg-cyan-900/50 text-cyan-300' : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </a>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
            {sidebarOpen && <span className="text-xs text-slate-400">{connected ? 'Connected' : 'Disconnected'}</span>}
          </div>
          {sidebarOpen && user && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">{user.name || user.email}</span>
              <button onClick={onLogout} className="text-xs text-red-400 hover:text-red-300">Logout</button>
            </div>
          )}
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-6">{children}</main>
    </div>
  );
}
