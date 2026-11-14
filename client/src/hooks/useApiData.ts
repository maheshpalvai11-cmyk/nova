import { useEffect, useState } from 'react';
import { api, ApiError } from '../services/api';

export function useApiData<T>(path: string, refresh = 0) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void api<T>(path).then((value) => {
      if (active) setData(value);
    }).catch((caught: unknown) => {
      if (active) setError(caught instanceof ApiError ? caught.message : 'Unable to load this information.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [path, refresh]);

  return { data, loading, error };
}
