import { useState, useEffect, useCallback, useRef } from 'react';
import { getFlows } from '../services/api';

export function useFlows(initialFilters = {}) {
  const [flows, setFlows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [total, setTotal] = useState(0);
  const skipRef = useRef(0);
  const limit = 20;

  const fetchFlows = useCallback(async (append = false) => {
    setLoading(true);
    setError(null);
    try {
      const skip = append ? skipRef.current : 0;
      const params = { ...filters, limit, skip };
      const data = await getFlows(params);
      setFlows(prev => append ? [...prev, ...(data.flows || [])] : (data.flows || []));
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
    fetchFlows(false);
    const interval = setInterval(() => {
      skipRef.current = 0;
      fetchFlows(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchFlows]);

  const loadMore = useCallback(() => fetchFlows(true), [fetchFlows]);

  const hasMore = flows.length < total;

  return { flows, loading, error, filters, setFilters, refetch: () => { skipRef.current = 0; fetchFlows(false); }, loadMore, hasMore, total };
}
