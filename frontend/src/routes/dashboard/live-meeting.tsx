import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveTranscript } from '../../hooks/useLiveTranscript';
import { useCalendar, CalendarEvent } from '../../hooks/useCalendar';
import { DualPaneTranscript } from '../../components/transcript/DualPaneTranscript';
import { DualWebAudioRecorder } from '../../lib/audioRecorder';
import { supabase } from '../../lib/supabaseClient';

interface LiveMeetingProps {
  userId?: string;
}

export const LiveMeetingPage: React.FC<LiveMeetingProps> = ({ userId }) => {
  const { meetingId: paramId } = useParams<{ meetingId: string }>();
  const navigate = useNavigate();

  const { events: calendarEvents, isLoading: isCalendarLoading, syncCalendar, isSyncing } = useCalendar(userId);

  // States
  const [selectedCalendarEvent, setSelectedCalendarEvent] = useState<CalendarEvent | null>(null);
  const [activeMeetingId, setActiveMeetingId] = useState<string | null>(paramId || null);
  const [meetingTitle, setMeetingTitle] = useState<string>('');
  const [isApproved, setIsApproved] = useState<boolean>(false);
  const [captureTabAudio, setCaptureTabAudio] = useState<boolean>(true);
  const [isStarting, setIsStarting] = useState<boolean>(false);
  const [isEnding, setIsEnding] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  // Volume meters for visual feedback
  const [micVolume, setMicVolume] = useState<number>(0);
  const [tabVolume, setTabVolume] = useState<number>(0);

  const recorderRef = useRef<DualWebAudioRecorder | null>(null);

  // 1. If paramId is passed, load that meeting
  useEffect(() => {
    if (paramId) {
      supabase
        .from('meetings')
        .select('*, calendar_events(*)')
        .eq('id', paramId)
        .single()
        .then(({ data }) => {
          if (data) {
            setActiveMeetingId(data.id);
            setMeetingTitle(data.title);
            if (data.status === 'recording') {
              setIsApproved(true);
            }
          }
        });
    }
  }, [paramId]);

  // 2. Set default calendar meeting if available and none selected
  useEffect(() => {
    if (calendarEvents.length > 0 && !selectedCalendarEvent && !paramId) {
      setSelectedCalendarEvent(calendarEvents[0]);
    }
  }, [calendarEvents, selectedCalendarEvent, paramId]);

  const { segments, activeSpeaker, status, duration, endMeeting, isConnected } = useLiveTranscript(
    isApproved && activeMeetingId ? activeMeetingId : undefined
  );

  // 3. User Approves and Starts Recording
  const handleApproveAndStartRecording = async () => {
    if (!selectedCalendarEvent && !activeMeetingId) {
      alert('Please select a scheduled calendar meeting to record.');
      return;
    }

    setIsStarting(true);
    try {
      let targetMeetingId: string = activeMeetingId || '';
      const title = selectedCalendarEvent ? selectedCalendarEvent.title : meetingTitle || 'Calendar Meeting';

      if (!targetMeetingId) {
        // Create meeting record linked to the calendar event in Supabase
        const { data: newMeeting, error } = await supabase
          .from('meetings')
          .insert({
            user_id: userId || null,
            calendar_event_id: selectedCalendarEvent?.id || null,
            title: title,
            status: 'recording',
            started_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          console.warn('Supabase meeting creation note:', error);
        }

        targetMeetingId = newMeeting?.id || `meeting-${Date.now()}`;
        setActiveMeetingId(targetMeetingId);
        setMeetingTitle(title);
      } else {
        await supabase
          .from('meetings')
          .update({ status: 'recording', started_at: new Date().toISOString() })
          .eq('id', targetMeetingId);
      }

      // Start in-browser audio capture & streaming
      const wsBase = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';
      const recorder = new DualWebAudioRecorder(wsBase, targetMeetingId);
      recorder.onVolumeChange = (speaker, vol) => {
        if (speaker === 'you') setMicVolume(vol);
        else setTabVolume(vol);
      };

      await recorder.start(captureTabAudio);
      recorderRef.current = recorder;

      setIsApproved(true);
    } catch (err: any) {
      console.error('Failed to start recording session:', err);
      alert(`Could not initialize audio capture: ${err.message || err}`);
    } finally {
      setIsStarting(false);
    }
  };

  const handleEndMeeting = async () => {
    setIsEnding(true);
    if (recorderRef.current) {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    endMeeting();

    setTimeout(() => {
      setIsEnding(false);
      if (activeMeetingId) {
        navigate(`/dashboard/meetings/${activeMeetingId}`);
      } else {
        navigate('/dashboard/meetings');
      }
    }, 1200);
  };

  const formatDuration = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  // If NOT yet approved and recording is not active, show the Scheduled Calendar Meeting Selector & Approval Screen
  if (!isApproved) {
    return (
      <div className="flex flex-col w-full min-w-0 pb-16 space-y-6 max-w-4xl mx-auto">
        <div className="text-center space-y-2 pt-4">
          <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center mx-auto shadow-md mb-2">
            <span className="material-symbols-outlined text-[32px]">mic</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">
            Start Botless Call Recording
          </h1>
          <p className="font-body-md text-on-surface-variant max-w-lg mx-auto">
            Select an upcoming scheduled Google Meet call to record and transcribe with Sarvam AI.
          </p>
        </div>

        {/* Meeting Selection Card */}
        <div className="bg-surface-card rounded-3xl p-8 shadow-[0_8px_30px_rgba(13,30,76,0.06)] border border-outline-variant/30 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-headline-md text-navy-dark font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">calendar_today</span>
              <span>1. Select Scheduled Calendar Meeting</span>
            </h3>
            <button
              onClick={syncCalendar}
              disabled={isSyncing}
              className="text-primary font-label-md text-[12px] font-bold hover:underline flex items-center gap-1 disabled:opacity-60"
            >
              <span className={`material-symbols-outlined text-[16px] ${isSyncing ? 'animate-spin' : ''}`}>
                sync
              </span>
              <span>{isSyncing ? 'Syncing...' : 'Sync Calendar'}</span>
            </button>
          </div>

          {isCalendarLoading ? (
            <div className="flex items-center justify-center p-8">
              <div className="w-8 h-8 border-4 border-primary-container border-t-primary rounded-full animate-spin"></div>
            </div>
          ) : calendarEvents.length === 0 ? (
            <div className="p-6 rounded-2xl bg-surface-container-low text-center space-y-3">
              <p className="font-headline-md text-[15px] text-navy-dark font-semibold">
                No scheduled calendar meetings found
              </p>
              <p className="font-body-sm text-outline max-w-sm mx-auto text-[13px]">
                Connect your Google Calendar or sync to display upcoming Google Meet events for recording.
              </p>
              <button
                onClick={syncCalendar}
                className="px-5 py-2 rounded-full bg-primary text-white font-label-md text-[12px] font-bold shadow-sm hover:brightness-105 transition-all"
              >
                Sync Google Calendar
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {calendarEvents.map((ev) => {
                const isSelected = selectedCalendarEvent?.id === ev.id;
                return (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedCalendarEvent(ev)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-primary bg-primary-fixed/20 shadow-sm ring-2 ring-primary-container/40'
                        : 'border-outline-variant/30 bg-surface-card hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected ? 'border-primary bg-primary text-white' : 'border-outline-variant'
                        }`}
                      >
                        {isSelected && <span className="material-symbols-outlined text-[16px]">check</span>}
                      </div>

                      <div>
                        <h4 className="font-headline-md text-[15px] text-navy-dark font-bold">{ev.title}</h4>
                        <div className="flex items-center gap-3 text-[12px] text-outline mt-0.5">
                          <span>
                            {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                          </span>
                          <span>•</span>
                          <span>{ev.attendees?.length || 0} attendees</span>
                        </div>
                      </div>
                    </div>

                    {ev.meet_link && (
                      <a
                        href={ev.meet_link}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="px-3.5 py-1.5 rounded-full bg-surface-container-low text-navy-dark font-label-sm text-[12px] font-semibold hover:bg-surface-container transition-colors flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[16px] text-emerald-600">videocam</span>
                        <span>Open Meet</span>
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Audio Configuration & Permissions Approval */}
          <div className="pt-4 border-t border-outline-variant/20 space-y-4">
            <h3 className="font-headline-md text-navy-dark font-bold flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[22px]">tune</span>
              <span>2. Audio Sources Approval</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Mic Source */}
              <div className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-speaker-you/20 text-navy-dark flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">mic</span>
                  </div>
                  <div>
                    <p className="font-headline-md text-[14px] text-navy-dark font-bold">Your Voice (Me)</p>
                    <p className="font-body-sm text-outline text-[12px]">Default Microphone</p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-label-sm text-[11px] font-bold">
                  Ready
                </span>
              </div>

              {/* Loopback / Screen Audio Source */}
              <div className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-speaker-them/20 text-navy-dark flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">volume_up</span>
                  </div>
                  <div>
                    <p className="font-headline-md text-[14px] text-navy-dark font-bold">Meeting Audio (Them)</p>
                    <p className="font-body-sm text-outline text-[12px]">Google Meet Tab Audio</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={captureTabAudio}
                    onChange={(e) => setCaptureTabAudio(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-outline-variant/50 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:width-5 after:transition-all peer-checked:bg-primary-container"></div>
                </label>
              </div>
            </div>
          </div>

          {/* User Approval Start Button */}
          <div className="pt-2 text-center">
            <button
              onClick={handleApproveAndStartRecording}
              disabled={isStarting || (!selectedCalendarEvent && !activeMeetingId)}
              className="w-full py-4 rounded-full bg-primary-container text-on-primary font-headline-md text-[16px] font-bold shadow-lg shadow-primary-container/30 hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[22px]">play_circle</span>
              <span>
                {isStarting
                  ? 'Connecting Audio & Sarvam AI...'
                  : selectedCalendarEvent
                  ? `Approve & Start Recording "${selectedCalendarEvent.title}"`
                  : 'Select a Calendar Meeting to Record'}
              </span>
            </button>
            <p className="font-body-sm text-outline text-[12px] mt-2">
              Recording will prompt browser microphone and meeting tab audio permissions.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Active Live Recording View (Once Approved)
  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      {/* Top Meeting Header Card */}
      <div className="bg-surface-card rounded-2xl p-6 shadow-[0_8px_24px_-4px_rgba(13,30,76,0.05)] border border-outline-variant/30 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-secondary-fixed/50 flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[28px]">graphic_eq</span>
          </div>

          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-headline-lg text-headline-lg text-navy-dark tracking-tight">
                {meetingTitle || selectedCalendarEvent?.title || 'Live Meeting'}
              </h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-sm text-[12px] font-bold">
                <span className="w-2 h-2 rounded-full bg-error animate-pulse"></span>
                <span>RECORDING ACTIVE</span>
              </span>
            </div>

            <div className="flex items-center gap-4 text-body-sm text-outline mt-1">
              <span className="flex items-center gap-1 font-semibold text-navy-slate">
                <span className="material-symbols-outlined text-[16px]">timer</span>
                {formatDuration(duration)}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-emerald-600 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {isConnected ? 'Sarvam AI STT Streaming' : 'Audio Stream Ingesting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Controls & Volume VU Meters */}
        <div className="flex items-center gap-4">
          {/* Live Audio Activity Bars */}
          <div className="flex items-center gap-3 bg-surface-container-low px-4 py-2 rounded-full border border-outline-variant/20">
            {/* Mic Level */}
            <div className="flex items-center gap-1.5">
              <span className="font-label-sm text-[11px] font-bold text-navy-slate">Mic</span>
              <div className="w-12 h-2 bg-outline-variant/40 rounded-full overflow-hidden">
                <div
                  className="h-full bg-speaker-you transition-all duration-75"
                  style={{ width: `${Math.min(100, micVolume * 2)}%` }}
                ></div>
              </div>
            </div>

            <span className="text-outline text-[12px]">|</span>

            {/* Loopback Level */}
            <div className="flex items-center gap-1.5">
              <span className="font-label-sm text-[11px] font-bold text-[#7c4c6f]">Them</span>
              <div className="w-12 h-2 bg-outline-variant/40 rounded-full overflow-hidden">
                <div
                  className="h-full bg-speaker-them transition-all duration-75"
                  style={{ width: `${Math.min(100, tabVolume * 2)}%` }}
                ></div>
              </div>
            </div>
          </div>

          <button
            onClick={handleEndMeeting}
            disabled={isEnding}
            className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-error text-white font-label-md text-[13px] font-bold shadow-md hover:brightness-110 active:scale-95 transition-all disabled:opacity-75"
          >
            <span className="material-symbols-outlined text-[18px]">call_end</span>
            <span>{isEnding ? 'Finalizing Notes...' : 'End Meeting'}</span>
          </button>
        </div>
      </div>

      {/* Centerpiece Dual Pane Transcript */}
      <div className="w-full">
        <DualPaneTranscript
          segments={segments}
          activeSpeaker={activeSpeaker}
          searchQuery={searchQuery}
          isRecording={status === 'recording'}
        />
      </div>
    </div>
  );
};
