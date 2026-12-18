import { useInfiniteQuery } from '@tanstack/react-query';

import { listEvents } from '@/api/events.api';
import { useAuth } from '@/auth/AuthContext';

export function useEvents() {
  const { user } = useAuth();

  return useInfiniteQuery({
    queryKey: ['events', user?.id],
    queryFn: ({ pageParam }) => listEvents(pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.limit < lastPage.total
        ? lastPage.page + 1
        : undefined,
    enabled: user !== null,
  });
}
