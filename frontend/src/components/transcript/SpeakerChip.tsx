import React from 'react';

interface SpeakerChipProps {
  speaker: 'you' | 'them';
  isActive?: boolean;
}

export const SpeakerChip: React.FC<SpeakerChipProps> = ({ speaker, isActive = false }) => {
  if (speaker === 'you') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-[12px] font-bold transition-all ${
          isActive
            ? 'bg-speaker-you text-navy-dark shadow-sm ring-2 ring-speaker-you/40 animate-pulse'
            : 'bg-[#83A6CE]/15 text-navy-slate'
        }`}
      >
        <span className="w-2 h-2 rounded-full bg-speaker-you"></span>
        <span>You</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-[12px] font-bold transition-all ${
        isActive
          ? 'bg-speaker-them text-white shadow-sm ring-2 ring-speaker-them/40 animate-pulse'
          : 'bg-[#C48CB3]/15 text-[#7c4c6f]'
      }`}
    >
      <span className="w-2 h-2 rounded-full bg-speaker-them"></span>
      <span>Them (Counterparty)</span>
    </div>
  );
};
