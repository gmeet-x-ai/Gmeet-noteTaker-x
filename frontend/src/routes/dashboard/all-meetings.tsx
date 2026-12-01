import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient';
import { UserProfile } from '../../hooks/useAuth';

interface AllMeetingsProps {
  user: UserProfile | null;
}

export const AllMeetingsPage: React.FC<AllMeetingsProps> = ({ user }) => {
  const navigate = useNavigate();
  const [meetings, setMeetings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'complete' | 'recording'>('all');

  const fetchMeetings = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('meetings')
        .select('*, calendar_events(*), notes(*)')
        .order('created_at', { ascending: false });

      if (user?.id) {
        query = query.eq('user_id', user.id);
      }

      const { data, error } = await query;
      if (!error && data) {
        setMeetings(data);
      }
    } catch (err) {
      console.error('Error fetching meetings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMeetings();
  }, [user]);

  const filtered = meetings.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">All Meetings</h1>
          <p className="font-body-md text-on-surface-variant text-[14px]">
            History of recorded botless meetings and AI transcripts in Supabase
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 bg-surface-card p-1.5 rounded-full border border-outline-variant/30 shadow-sm">
          {(['all', 'recording', 'complete'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-full font-label-sm text-[12px] capitalize transition-all ${
                filter === tab
                  ? 'bg-primary-container text-on-primary font-bold shadow-sm'
                  : 'text-on-surface-variant hover:text-navy-dark'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Meetings List */}
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="w-8 h-8 border-4 border-primary-container border-t-primary rounded-full animate-spin"></div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-surface-card p-12 text-center border border-outline-variant/30 space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary-fixed/40 flex items-center justify-center text-primary mx-auto">
              <span className="material-symbols-outlined text-[32px]">history_edu</span>
            </div>
            <h3 className="font-headline-lg text-[20px] text-navy-dark">No recorded meetings found</h3>
            <p className="font-body-md text-on-surface-variant max-w-md mx-auto">
              Start a live meeting or record a scheduled call to generate your dual-audio Me vs. Them transcripts.
            </p>
            <button
              onClick={() => navigate('/dashboard/live')}
              className="px-6 py-2.5 rounded-full bg-primary text-white font-headline-md text-body-md shadow-sm hover:brightness-105 transition-all"
            >
              Start Live Recording
            </button>
          </div>
        ) : (
          filtered.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-surface-card p-6 shadow-[0_4px_16px_rgba(13,30,76,0.04)] border border-outline-variant/30 flex flex-wrap items-center justify-between gap-4 hover:border-primary-container transition-all"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-fixed/40 flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-[24px]">history_edu</span>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-md text-[17px] text-navy-dark font-bold">{m.title}</h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label-sm text-[10px] font-bold ${
                        m.status === 'recording'
                          ? 'bg-error-container text-on-error-container animate-pulse'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {m.status.toUpperCase()}
                    </span>
                  </div>
                  {m.notes && m.notes[0] && (
                    <p className="font-body-sm text-on-surface-variant text-[13px] line-clamp-1 max-w-xl">
                      {m.notes[0].summary}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-[12px] text-outline pt-1">
                    <span>
                      {m.started_at
                        ? new Date(m.started_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : new Date(m.created_at).toLocaleDateString()}
                    </span>
                    <span>•</span>
                    <span className="text-primary font-medium">Dual Audio (Me vs. Them)</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {m.status === 'recording' ? (
                  <button
                    onClick={() => navigate(`/dashboard/live/${m.id}`)}
                    className="px-5 py-2.5 rounded-full bg-error text-white font-label-md text-[13px] font-bold hover:brightness-110 transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
                    <span>Resume Live Stream</span>
                  </button>
                ) : (
                  <button
                    onClick={() => navigate(`/dashboard/meetings/${m.id}`)}
                    className="px-5 py-2.5 rounded-full bg-primary-container text-on-primary font-label-md text-[13px] font-bold hover:brightness-105 transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-[18px]">article</span>
                    <span>View Transcript (Me vs. Them)</span>
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
