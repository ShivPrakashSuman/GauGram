import useSWR from 'swr';
import { fetcher } from '@/lib/fetcher';
import { Order } from '@/types';

export function useOrders(query: string = '') {
  const { data, error, isLoading, mutate } = useSWR<Order[]>(
    `/api/orders${query ? `?${query}` : ''}`,
    fetcher
  );

  return {
    orders: data,
    isLoading,
    isError: error,
    mutate,
  };
}

export function useOrder(id: string | null) {
  const { data, error, isLoading, mutate } = useSWR<Order>(
    id ? `/api/orders/${id}` : null,
    fetcher
  );

  return {
    order: data,
    isLoading,
    isError: error,
    mutate,
  };
}
