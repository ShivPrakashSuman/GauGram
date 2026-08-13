import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { Product } from '@/types';

export function useProducts(query: string = '') {
  const { data, error, isLoading, mutate } = useSWR<Product[]>(
    `/api/products${query ? `?${query}` : ''}`,
    fetcher
  );

  return {
    products: data,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useProduct(id: string | null) {
  const { data, error, isLoading, mutate } = useSWR<Product>(
    id ? `/api/products/${id}` : null,
    fetcher
  );

  return {
    product: data,
    isLoading,
    isError: error,
    mutate,
  };
}
