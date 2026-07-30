import { useState, useEffect, useCallback } from 'react';
import { getAlerts, acknowledgeAlert, resolveAlert, markFalsePositive } from '../services/api';

export function useAlerts(initialFilters = {}) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAlerts(filters);
      setAlerts(data.alerts || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 10000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const acknowledge = useCallback(async (id) => {
    await acknowledgeAlert(id);
    await fetchAlerts();
  }, [fetchAlerts]);

  const resolve = useCallback(async (id, note) => {
    await resolveAlert(id, note);
    await fetchAlerts();
  }, [fetchAlerts]);

  const markFP = useCallback(async (id, note) => {
    await markFalsePositive(id, note);
    await fetchAlerts();
  }, [fetchAlerts]);

  return { alerts, loading, error, filters, setFilters, refetch: fetchAlerts, acknowledge, resolve, markFP };
}
