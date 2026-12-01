import React, { useRef, useEffect } from 'react';
import { TranscriptSegment } from '../../hooks/useLiveTranscript';
import { SpeakerChip } from './SpeakerChip';

interface DualPaneTranscriptProps {
  segments: TranscriptSegment[];
  activeSpeaker?: 'you' | 'them' | null;
  searchQuery?: string;
  isRecording?: boolean;
}

export const DualPaneTranscript: React.FC<DualPaneTranscriptProps> = ({
  segments,
  activeSpeaker,
  searchQuery = '',
  isRecording = true,
}) => {
  const leftScrollRef = useRef<HTMLDivElement>(null);
  const rightScrollRef = useRef<HTMLDivElement>(null);

  const formatTimestamp = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Filter segments
  const youSegments = segments.filter((s) => s.speaker === 'you');
  const themSegments = segments.filter((s) => s.speaker === 'them');

  // Auto-scroll to bottom on new items
  useEffect(() => {
    if (leftScrollRef.current) {
      leftScrollRef.current.scrollTop = leftScrollRef.current.scrollHeight;
    }
    if (rightScrollRef.current) {
      rightScrollRef.current.scrollTop = rightScrollRef.current.scrollHeight;
    }
  }, [segments]);

  const highlightMatch = (text: string) => {
    if (!searchQuery.trim()) return text;
    const parts = text.split(new RegExp(`(${searchQuery})`, 'gi'));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === searchQuery.toLowerCase() ? (
            <span key={i} className="bg-secondary-fixed text-on-secondary-fixed font-bold px-1 rounded">
              {part}
            </span>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div className="w-full h-full flex flex-col bg-surface-card rounded-2xl shadow-[0_8px_24px_-4px_rgba(13,30,76,0.05)] border border-outline-variant/30 overflow-hidden">
      {/* Dual Pane Header */}
      <div className="grid grid-cols-2 bg-surface-container-low border-b border-outline-variant/30 px-6 py-3.5">
        {/* Left Column Header (You) */}
        <div className="flex items-center justify-between pr-4 border-r border-outline-variant/20">
          <div className="flex items-center gap-3">
            <SpeakerChip speaker="you" isActive={activeSpeaker === 'you'} />
            <span className="font-body-sm text-outline text-[12px]">Direct Microphone</span>
          </div>
          {activeSpeaker === 'you' && (
            <div className="flex items-center gap-1">
              <span className="w-1 h-3 bg-speaker-you rounded-full animate-bounce"></span>
              <span className="w-1 h-5 bg-speaker-you rounded-full animate-bounce delay-75"></span>
              <span className="w-1 h-2 bg-speaker-you rounded-full animate-bounce delay-150"></span>
            </div>
          )}
        </div>

        {/* Right Column Header (Them) */}
        <div className="flex items-center justify-between pl-4">
          <div className="flex items-center gap-3">
            <SpeakerChip speaker="them" isActive={activeSpeaker === 'them'} />
            <span className="font-body-sm text-outline text-[12px]">System Audio Loopback</span>
          </div>
          {activeSpeaker === 'them' && (
            <div className="flex items-center gap-1">
              <span className="w-1 h-3 bg-speaker-them rounded-full animate-bounce"></span>
              <span className="w-1 h-5 bg-speaker-them rounded-full animate-bounce delay-75"></span>
              <span className="w-1 h-2 bg-speaker-them rounded-full animate-bounce delay-150"></span>
            </div>
          )}
        </div>
      </div>

      {/* Dual Transcript Content Grid */}
      <div className="grid grid-cols-2 flex-1 min-h-[480px] max-h-[620px] overflow-hidden divide-x divide-outline-variant/20">
        {/* Left Pane: You */}
        <div ref={leftScrollRef} className="p-6 overflow-y-auto space-y-4 bg-surface-bright/50">
          {youSegments.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-outline">
              <div className="w-12 h-12 rounded-full bg-primary-fixed/40 flex items-center justify-center text-primary mb-3">
                <span className="material-symbols-outlined text-[24px]">mic</span>
              </div>
              <p className="font-headline-md text-[15px] text-navy-slate font-semibold">Your speech will appear here</p>
              <p className="font-body-sm text-[13px] text-outline mt-1 max-w-xs">
                Speak through your microphone to capture your first-person stream.
              </p>
            </div>
          ) : (
            youSegments.map((seg, idx) => (
              <div
                key={idx}
                className="relative pl-4 border-l-2 border-speaker-you bg-surface-container-low/70 rounded-r-2xl p-4 shadow-sm transition-all hover:bg-surface-container-low"
              >
                <div className="flex items-center justify-between text-outline font-body-sm text-[11px] mb-1.5">
                  <span className="font-bold text-navy-slate">You</span>
                  <span>{formatTimestamp(seg.start_ts)}</span>
                </div>
                <p className="font-body-md text-navy-dark leading-relaxed">{highlightMatch(seg.text)}</p>
              </div>
            ))
          )}
        </div>

        {/* Right Pane: Them */}
        <div ref={rightScrollRef} className="p-6 overflow-y-auto space-y-4 bg-surface-bright/50">
          {themSegments.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-outline">
              <div className="w-12 h-12 rounded-full bg-secondary-fixed/40 flex items-center justify-center text-secondary mb-3">
                <span className="material-symbols-outlined text-[24px]">volume_up</span>
              </div>
              <p className="font-headline-md text-[15px] text-navy-slate font-semibold">Meeting audio will appear here</p>
              <p className="font-body-sm text-[13px] text-outline mt-1 max-w-xs">
                Other participants on Google Meet will be captured via loopback.
              </p>
            </div>
          ) : (
            themSegments.map((seg, idx) => (
              <div
                key={idx}
                className="relative pl-4 border-l-2 border-speaker-them bg-tertiary-fixed/30 rounded-r-2xl p-4 shadow-sm transition-all hover:bg-tertiary-fixed/40"
              >
                <div className="flex items-center justify-between text-outline font-body-sm text-[11px] mb-1.5">
                  <span className="font-bold text-[#7c4c6f]">Them</span>
                  <span>{formatTimestamp(seg.start_ts)}</span>
                </div>
                <p className="font-body-md text-navy-dark leading-relaxed">{highlightMatch(seg.text)}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="px-6 py-3 bg-surface-container-lowest border-t border-outline-variant/30 flex items-center justify-between text-body-sm text-outline">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-on-surface-variant text-[12px] font-medium">
            Sarvam AI Live STT Stream active ({segments.length} segments captured)
          </span>
        </div>
        <div className="flex items-center gap-4 text-[12px]">
          <span>Mic: 16kHz PCM</span>
          <span>•</span>
          <span>WASAPI Loopback: 16kHz PCM</span>
        </div>
      </div>
    </div>
  );
};
