'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { get } from '@/lib/api';

/**
 * Small data-fetching hook for GET endpoints.
 * Returns { data, loading, error, reload, setData }.
 */
export default function useApi(url, params) {
  const paramsKey = useMemo(() => JSON.stringify(params ?? {}), [params]);
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: null });
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!url) {
      setState({ data: null, loading: false, error: null });
      return undefined;
    }
    let active = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const parsedParams = paramsKey === 'null' || paramsKey === 'undefined' ? undefined : JSON.parse(paramsKey);
    get(url, { params: parsedParams })
      .then(({ data }) => {
        if (active) setState({ data: data.data, loading: false, error: null });
      })
      .catch((error) => {
        if (active) setState({ data: null, loading: false, error });
      });
    return () => {
      active = false;
    };
  }, [url, paramsKey, tick]);

  const setData = useCallback((updater) => {
    setState((prev) => ({
      ...prev,
      data: typeof updater === 'function' ? updater(prev.data) : updater,
    }));
  }, []);

  return { ...state, reload, setData };
}
