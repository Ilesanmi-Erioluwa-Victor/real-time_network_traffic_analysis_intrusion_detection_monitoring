import { useState, useEffect } from 'react';
import { useSocket } from './hooks/useSocket';
import Layout from './components/Layout';
import LoginForm from './components/LoginForm';
import Dashboard from './pages/Dashboard';
import AlertsPage from './pages/AlertsPage';
import FlowsPage from './pages/FlowsPage';
import BlacklistPage from './pages/BlacklistPage';
import WhitelistPage from './pages/WhitelistPage';
import AuditPage from './pages/AuditPage';

function getCurrentRoute() {
  return (window.location.hash.slice(1) || '').replace(/^\//, '') || '';
}

export default function App() {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [route, setRoute] = useState(getCurrentRoute);
  const { connected } = useSocket();

  useEffect(() => {
    const handleHashChange = () => setRoute(getCurrentRoute());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  if (!user) {
    return <LoginForm onLogin={setUser} />;
  }

  return (
    <Layout connected={connected} user={user} onLogout={() => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }}>
      {route === 'alerts' && <AlertsPage />}
      {route === 'flows' && <FlowsPage />}
      {route === 'blacklist' && <BlacklistPage />}
      {route === 'whitelist' && <WhitelistPage />}
      {route === 'audit' && <AuditPage />}
      {!route && <Dashboard />}
    </Layout>
  );
}
