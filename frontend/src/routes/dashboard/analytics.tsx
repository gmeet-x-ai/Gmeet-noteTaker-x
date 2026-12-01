import React from 'react';

export const AnalyticsPage: React.FC = () => {
  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div>
        <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Meeting Analytics</h1>
        <p className="font-body-md text-on-surface-variant text-[14px]">
          Speaking ratios, meeting frequency, and transcription insights
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Speaking Ratio Card */}
        <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant/30 shadow-sm space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Talk vs. Listen Ratio (You vs. Them)</h3>
          <div className="w-full h-4 rounded-full bg-speaker-them/30 overflow-hidden flex">
            <div className="h-full bg-speaker-you" style={{ width: '42%' }}></div>
          </div>
          <div className="flex items-center justify-between text-body-sm font-semibold">
            <span className="text-navy-slate">● You: 42%</span>
            <span className="text-[#7c4c6f]">● Them: 58%</span>
          </div>
        </div>

        {/* Meeting Velocity */}
        <div className="p-6 rounded-2xl bg-surface-card border border-outline-variant/30 shadow-sm space-y-4">
          <h3 className="font-headline-md text-navy-dark font-bold">Weekly Meeting Hours</h3>
          <div className="flex items-baseline gap-3">
            <span className="font-display-hero text-[40px] text-navy-dark">12.4 hrs</span>
            <span className="text-primary font-bold text-[13px] bg-primary-fixed/40 px-2.5 py-0.5 rounded-full">
              -15% vs last week
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
