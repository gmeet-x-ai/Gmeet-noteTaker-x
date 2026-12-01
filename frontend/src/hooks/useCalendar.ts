import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getBackendApiUrl } from '../lib/ws';

export interface CalendarEvent {
  id: string;
  user_id: string;
  google_event_id?: string;
  title: string;
  start_time: string;
  end_time: string;
  meet_link?: string;
  attendees: Array<{ email: string; name?: string; response_status?: string }>;
  status?: string;
  created_at?: string;
}

export function useCalendar(userId: string | undefined) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    if (!userId) {
      setEvents([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      // Try backend endpoint first
      const backendUrl = getBackendApiUrl();
      const res = await fetch(`${backendUrl}/api/calendar/events?user_id=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      } else {
        // Fallback to Supabase direct query
        const { data, error: sbError } = await supabase
          .from('calendar_events')
          .select('*')
          .eq('user_id', userId)
          .order('start_time', { ascending: true });

        if (sbError) throw sbError;
        setEvents(data || []);
      }
    } catch (err: any) {
      console.error('Failed to fetch calendar events:', err);
      setError(err.message || 'Failed to fetch events');
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const syncCalendar = async () => {
    if (!userId) return;
    try {
      setIsSyncing(true);
      setError(null);
      const backendUrl = getBackendApiUrl();
      const res = await fetch(`${backendUrl}/api/calendar/sync?user_id=${userId}`, {
        method: 'POST',
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || 'Failed to sync calendar');
      }
      await fetchEvents();
    } catch (err: any) {
      console.error('Calendar sync error:', err);
      setError(err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    fetchEvents();

    // Subscribe to realtime changes in calendar_events
    if (userId) {
      const channel = supabase
        .channel('calendar_changes')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'calendar_events', filter: `user_id=eq.${userId}` },
          () => {
            fetchEvents();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [userId, fetchEvents]);

  return {
    events,
    isLoading,
    isSyncing,
    error,
    syncCalendar,
    refetch: fetchEvents,
  };
}
