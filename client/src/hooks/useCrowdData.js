import { useState, useEffect, useCallback } from 'react';
import { subscribeToPath } from '../services/firebase.js';
import { crowdAPI } from '../services/api.js';

/**
 * Hook: subscribe to live crowd zone data.
 * Falls back to REST API if Firebase isn't configured.
 */
export function useCrowdData() {
  const [zones, setZones] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchFromAPI = useCallback(async () => {
    try {
      const data = await crowdAPI.getAll();
      setZones(data.zones);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('[useCrowdData] API fallback failed:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);

    // Try Firebase real-time subscription first
    const unsubscribe = subscribeToPath('venueiq/crowd_zones', (data) => {
      if (data) {
        setZones(data);
        setLastUpdated(new Date());
        setLoading(false);
        setError(null);
      } else {
        // Firebase returned null — use REST API
        fetchFromAPI();
      }
    });

    // Also poll REST API every 15 seconds as backup
    const interval = setInterval(fetchFromAPI, 15000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [fetchFromAPI]);

  return { zones, loading, error, lastUpdated, refetch: fetchFromAPI };
}
