import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { Category } from '@/types';

export function useCategories(query: string = '') {
  const { data, error, isLoading, mutate } = useSWR<Category[]>(
    `/api/categories${query ? `?${query}` : ''}`,
    fetcher
  );

  return {
    categories: data,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useCategory(id: string | null) {
  const { data, error, isLoading, mutate } = useSWR<Category>(
    id ? `/api/categories/${id}` : null,
    fetcher
  );

  return {
    category: data,
    isLoading,
    isError: error,
    mutate,
  };
}
