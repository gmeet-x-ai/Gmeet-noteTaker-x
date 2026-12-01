import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getLiveMeetingWsUrl } from '../lib/ws';

export interface TranscriptSegment {
  id?: string;
  speaker: 'you' | 'them';
  text: string;
  start_ts: number;
  end_ts: number;
  is_final?: boolean;
  timestamp?: string;
}

export function useLiveTranscript(meetingId: string | undefined) {
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [activeSpeaker, setActiveSpeaker] = useState<'you' | 'them' | null>(null);
  const [status, setStatus] = useState<'scheduled' | 'recording' | 'processing' | 'complete'>('recording');
  const [isConnected, setIsConnected] = useState(false);
  const [duration, setDuration] = useState(0);
  
  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<any>(null);

  // Timer for meeting duration
  useEffect(() => {
    if (status === 'recording') {
      timerRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [status]);

  useEffect(() => {
    if (!meetingId) return;

    // 1. Fetch existing segments from Supabase
    supabase
      .from('transcript_segments')
      .select('*')
      .eq('meeting_id', meetingId)
      .order('start_ts', { ascending: true })
      .then(({ data }: { data: any }) => {
        if (data && data.length > 0) {
          setSegments(data);
        }
      });

    // 2. Fetch meeting status
    supabase
      .from('meetings')
      .select('status, started_at')
      .eq('id', meetingId)
      .single()
      .then(({ data }: { data: any }) => {
        if (data?.status) {
          setStatus(data.status);
        }
      });

    // 3. Connect to Live WebSocket
    const wsUrl = getLiveMeetingWsUrl(meetingId);
    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        console.log('Connected to live transcript WebSocket');
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'init') {
            if (data.history && data.history.length > 0) {
              setSegments(data.history);
            }
            if (data.status) setStatus(data.status);
          } else if (data.type === 'transcript_segment' || data.type === 'transcript_delta') {
            const newSeg: TranscriptSegment = {
              speaker: data.speaker,
              text: data.text,
              start_ts: data.start_ts,
              end_ts: data.end_ts,
              is_final: data.is_final,
              timestamp: data.timestamp,
            };

            setActiveSpeaker(data.speaker);

            setSegments((prev) => {
              // If last item is non-final from same speaker, update it
              if (prev.length > 0 && !prev[prev.length - 1].is_final && prev[prev.length - 1].speaker === newSeg.speaker) {
                const updated = [...prev];
                updated[updated.length - 1] = newSeg;
                return updated;
              }
              return [...prev, newSeg];
            });

            // Clear active speaker after brief pause
            setTimeout(() => {
              setActiveSpeaker(null);
            }, 2500);
          } else if (data.type === 'session_status') {
            if (data.status) setStatus(data.status);
          }
        } catch (e) {
          console.error('Error parsing WS message:', e);
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
      };

      ws.onerror = (err) => {
        console.warn('WS error, fallback to Supabase Realtime:', err);
      };
    } catch (e) {
      console.warn('Could not initialize WebSocket:', e);
    }

    // 4. Supabase Realtime channel subscription (as fallback & DB sync)
    const channel = supabase
      .channel(`meeting_${meetingId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'transcript_segments', filter: `meeting_id=eq.${meetingId}` },
        (payload) => {
          const newRow = payload.new as TranscriptSegment;
          setSegments((prev) => {
            if (prev.some((s) => s.id === newRow.id || (s.text === newRow.text && s.start_ts === newRow.start_ts))) {
              return prev;
            }
            return [...prev, newRow];
          });
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'meetings', filter: `id=eq.${meetingId}` },
        (payload) => {
          if (payload.new && (payload.new as any).status) {
            setStatus((payload.new as any).status);
          }
        }
      )
      .subscribe();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      supabase.removeChannel(channel);
    };
  }, [meetingId]);

  const endMeeting = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: 'end_meeting' }));
    } else {
      // Direct API call
      supabase
        .from('meetings')
        .update({ status: 'complete', ended_at: new Date().toISOString() })
        .eq('id', meetingId)
        .then(() => setStatus('complete'));
    }
  }, [meetingId]);

  return {
    segments,
    activeSpeaker,
    status,
    isConnected,
    duration,
    endMeeting,
  };
}
