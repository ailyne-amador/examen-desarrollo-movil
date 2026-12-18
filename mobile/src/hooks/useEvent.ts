import { useQuery } from '@tanstack/react-query';

import { getEvent } from '@/api/events.api';
import { useAuth } from '@/auth/AuthContext';

export function useEvent(eventId: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['event', user?.id, eventId],
    queryFn: () => getEvent(eventId),
    enabled: user !== null && eventId.length > 0,
  });
}
