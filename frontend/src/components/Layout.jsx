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
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const currentPath = (window.location.hash.slice(1) || '').replace(/^\//, '') || '';

  return (
    <div className="flex h-screen bg-slate-900">
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-10 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}
      <aside className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:static z-20 w-64 bg-slate-800 border-r border-slate-700 transition-transform duration-200 flex flex-col h-full`}>
        <div className="p-4 border-b border-slate-700 flex items-center justify-between">
          <h1 className="font-bold text-cyan-400">NetSentry</h1>
          <button onClick={() => setSidebarOpen(false)} className="text-slate-400 hover:text-white text-lg md:hidden">✕</button>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {NAV_ITEMS.map(item => (
            <a
              key={item.path}
              href={`#/${item.path}`}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                currentPath === item.path ? 'bg-cyan-900/50 text-cyan-300' : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className="text-xs text-slate-400">{connected ? 'Connected' : 'Disconnected'}</span>
          </div>
          {user && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 truncate">{user.name || user.email}</span>
              <button onClick={onLogout} className="text-xs text-red-400 hover:text-red-300 shrink-0 ml-2">Logout</button>
            </div>
          )}
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-4 md:p-6 pt-16 md:pt-6">
        <button onClick={() => setSidebarOpen(true)} className="fixed top-3 left-3 z-30 md:hidden text-slate-400 hover:text-white text-xl bg-slate-800/90 rounded p-1.5">☰</button>
        {children}
      </main>
    </div>
  );
}
