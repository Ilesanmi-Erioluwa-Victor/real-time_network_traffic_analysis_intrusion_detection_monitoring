import { useState, useEffect, useCallback, useRef } from 'react';
import { getAlerts, acknowledgeAlert, resolveAlert, markFalsePositive } from '../services/api';

export function useAlerts(initialFilters = {}) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [total, setTotal] = useState(0);
  const skipRef = useRef(0);
  const limit = 20;

  const fetchAlerts = useCallback(async (append = false) => {
    setLoading(true);
    setError(null);
    try {
      const skip = append ? skipRef.current : 0;
      const params = { ...filters, limit, skip };
      const data = await getAlerts(params);
      setAlerts(prev => append ? [...prev, ...(data.alerts || [])] : (data.alerts || []));
      setTotal(data.total || 0);
      skipRef.current = append ? skip + limit : limit;
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    skipRef.current = 0;
    fetchAlerts(false);
    const interval = setInterval(() => {
      skipRef.current = 0;
      fetchAlerts(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const loadMore = useCallback(() => fetchAlerts(true), [fetchAlerts]);

  const acknowledge = useCallback(async (id) => {
    await acknowledgeAlert(id);
    setAlerts(prev => prev.map(a => a._id === id ? { ...a, status: 'acknowledged' } : a));
  }, []);

  const resolve = useCallback(async (id, note) => {
    await resolveAlert(id, note);
    setAlerts(prev => prev.map(a => a._id === id ? { ...a, status: 'resolved', analystNote: note } : a));
  }, []);

  const markFP = useCallback(async (id, note) => {
    await markFalsePositive(id, note);
    setAlerts(prev => prev.map(a => a._id === id ? { ...a, status: 'false_positive', analystNote: note } : a));
  }, []);

  const hasMore = alerts.length < total;

  return { alerts, loading, error, filters, setFilters, refetch: () => { skipRef.current = 0; fetchAlerts(false); }, acknowledge, resolve, markFP, loadMore, hasMore, total };
}
