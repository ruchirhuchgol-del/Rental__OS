'use client';

import { useState, useCallback, useEffect } from 'react';

// ============================================
// TYPES
// ============================================

interface UseApiOptions<T> {
  enabled?: boolean;
  initialData?: T;
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
}

interface ApiState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
}

// ============================================
// FETCH HOOK
// ============================================

export function useFetch<T>(
  url: string | null,
  options: UseApiOptions<T> = {}
) {
  const { enabled = true, initialData, onSuccess, onError } = options;
  
  const [state, setState] = useState<ApiState<T>>({
    data: initialData ?? null,
    isLoading: enabled && !!url,
    error: null,
  });

  const fetchData = useCallback(async () => {
    if (!url) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const res = await fetch(url);
      const data = await res.json();

      if (!data.success) {
        throw new Error(data.error?.message || 'Request failed');
      }

      setState({ data: data.data, isLoading: false, error: null });
      onSuccess?.(data.data);
    } catch (err) {
      const error = err instanceof Error ? err.message : 'An error occurred';
      setState(prev => ({ ...prev, isLoading: false, error }));
      onError?.(error);
    }
  }, [url, onSuccess, onError]);

  useEffect(() => {
    if (enabled && url) {
      fetchData();
    }
  }, [enabled, url, fetchData]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return {
    ...state,
    refetch,
    isFetching: state.isLoading,
  };
}

// ============================================
// MUTATION HOOK
// ============================================

interface UseMutationOptions<T, V> {
  onSuccess?: (data: T, variables: V) => void;
  onError?: (error: string, variables: V) => void;
}

export function useMutation<T, V>(
  mutationFn: (variables: V) => Promise<{ success: boolean; data?: T; error?: { message: string } }>,
  options: UseMutationOptions<T, V> = {}
) {
  const { onSuccess, onError } = options;
  
  const [state, setState] = useState<{
    data: T | null;
    isLoading: boolean;
    error: string | null;
  }>({
    data: null,
    isLoading: false,
    error: null,
  });

  const mutate = useCallback(async (variables: V) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await mutationFn(variables);

      if (!result.success) {
        throw new Error(result.error?.message || 'Mutation failed');
      }

      setState({ data: result.data ?? null, isLoading: false, error: null });
      onSuccess?.(result.data!, variables);
      return { success: true, data: result.data };
    } catch (err) {
      const error = err instanceof Error ? err.message : 'An error occurred';
      setState(prev => ({ ...prev, isLoading: false, error }));
      onError?.(error, variables);
      return { success: false, error };
    }
  }, [mutationFn, onSuccess, onError]);

  const reset = useCallback(() => {
    setState({ data: null, isLoading: false, error: null });
  }, []);

  return {
    ...state,
    mutate,
    reset,
    isPending: state.isLoading,
  };
}

// ============================================
// API HELPERS
// ============================================

export const api = {
  get: async <T>(url: string) => {
    const res = await fetch(url);
    return res.json() as Promise<{ success: boolean; data?: T; error?: { message: string } }>;
  },

  post: async <T>(url: string, body: unknown) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json() as Promise<{ success: boolean; data?: T; error?: { message: string } }>;
  },

  patch: async <T>(url: string, body: unknown) => {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.json() as Promise<{ success: boolean; data?: T; error?: { message: string } }>;
  },

  delete: async <T>(url: string) => {
    const res = await fetch(url, { method: 'DELETE' });
    return res.json() as Promise<{ success: boolean; data?: T; error?: { message: string } }>;
  },
};
