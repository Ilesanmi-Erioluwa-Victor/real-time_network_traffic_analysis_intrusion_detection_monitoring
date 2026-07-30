import { useState, useEffect, useCallback } from 'react';
import { getFlows } from '../services/api';

export function useFlows(initialFilters = {}) {
  const [flows, setFlows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);

  const fetchFlows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getFlows(filters);
      setFlows(data.flows || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchFlows();
    const interval = setInterval(fetchFlows, 10000);
    return () => clearInterval(interval);
  }, [fetchFlows]);

  return { flows, loading, error, filters, setFilters, refetch: fetchFlows };
}
