import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCalendar } from '../../hooks/useCalendar';
import { UserProfile } from '../../hooks/useAuth';

interface CalendarPageProps {
  user: UserProfile | null;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({ user }) => {
  const navigate = useNavigate();
  const { events, isLoading, isSyncing, syncCalendar } = useCalendar(user?.id);

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Calendar Schedule</h1>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            Upcoming Google Meet sessions with instant botless recording triggers
          </p>
        </div>

        <button
          onClick={syncCalendar}
          disabled={isSyncing}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary-container text-on-primary font-label-md text-[13px] font-bold shadow-md hover:brightness-105 active:scale-95 transition-all disabled:opacity-75"
        >
          <span className={`material-symbols-outlined text-[18px] ${isSyncing ? 'animate-spin' : ''}`}>
            {isSyncing ? 'sync' : 'sync'}
          </span>
          <span>{isSyncing ? 'Syncing...' : 'Sync Google Calendar'}</span>
        </button>
      </div>

      {/* Events List */}
      <div className="space-y-4">
        {events.length === 0 ? (
          <div className="rounded-2xl bg-surface-card p-12 text-center border border-outline-variant/30 space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary-fixed/40 flex items-center justify-center text-primary mx-auto">
              <span className="material-symbols-outlined text-[32px]">calendar_today</span>
            </div>
            <h3 className="font-headline-lg text-[20px] text-navy-dark">No upcoming events found</h3>
            <p className="font-body-md text-on-surface-variant max-w-md mx-auto">
              Connect your Google Calendar or sync now to pull upcoming Google Meet calls automatically.
            </p>
            <button
              onClick={syncCalendar}
              className="px-6 py-2.5 rounded-full bg-primary text-white font-headline-md text-body-md shadow-sm hover:brightness-105 transition-all"
            >
              Sync Calendar Now
            </button>
          </div>
        ) : (
          events.map((ev) => (
            <div
              key={ev.id}
              className="rounded-2xl bg-surface-card p-6 shadow-[0_4px_16px_rgba(13,30,76,0.04)] border border-outline-variant/30 flex flex-wrap items-center justify-between gap-4 hover:border-primary-container transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary-fixed/40 flex flex-col items-center justify-center text-primary font-bold shrink-0">
                  <span className="text-[11px] uppercase tracking-wider">{formatDate(ev.start_time).split(',')[0]}</span>
                  <span className="text-[18px] leading-tight">{formatDate(ev.start_time).split(' ')[2]}</span>
                </div>
                <div>
                  <h3 className="font-headline-md text-[17px] text-navy-dark font-bold">{ev.title}</h3>
                  <div className="flex items-center gap-4 text-body-sm text-outline mt-1">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">schedule</span>
                      {formatTime(ev.start_time)} – {formatTime(ev.end_time)}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px]">group</span>
                      {ev.attendees?.length || 0} attendees
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {ev.meet_link && (
                  <a
                    href={ev.meet_link}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-full bg-surface-container-low text-navy-dark font-label-md text-[13px] font-semibold hover:bg-surface-container transition-colors flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px] text-emerald-600">videocam</span>
                    <span>Open Meet</span>
                  </a>
                )}
                <button
                  onClick={() => navigate('/dashboard/live')}
                  className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary font-label-md text-[13px] font-bold shadow-sm hover:brightness-105 transition-all flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[18px]">mic</span>
                  <span>Record Botless</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
