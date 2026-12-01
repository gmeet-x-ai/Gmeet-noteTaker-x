import React from 'react';

export const WorkspacePage: React.FC = () => {
  return (
    <div className="flex flex-col w-full min-w-0 pb-16 space-y-6">
      <div>
        <h1 className="font-headline-xl text-headline-xl text-navy-dark tracking-tight">Team Workspace</h1>
        <p className="font-body-md text-on-surface-variant text-[14px]">
          Shared notes, team members, and centralized meeting spaces
        </p>
      </div>

      <div className="p-8 rounded-2xl bg-surface-card border border-outline-variant/30 shadow-sm text-center space-y-4 max-w-lg mx-auto mt-8">
        <div className="w-16 h-16 rounded-2xl bg-secondary-fixed/50 flex items-center justify-center text-secondary mx-auto">
          <span className="material-symbols-outlined text-[32px]">group_add</span>
        </div>
        <h3 className="font-headline-lg text-navy-dark">Invite your team to Notetaker</h3>
        <p className="font-body-md text-on-surface-variant text-[14px]">
          Collaborate on shared action items, view team meeting history, and auto-dispatch notes across your organization.
        </p>
        <button className="px-6 py-2.5 rounded-full bg-primary-container text-on-primary font-bold shadow-md hover:brightness-105 transition-all">
          Invite Team Members
        </button>
      </div>
    </div>
  );
};
