import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';

interface SidebarProps {
  isCapturing?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ isCapturing = true }) => {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard/live', label: 'Live Meeting', icon: 'mic' },
    { path: '/dashboard/overview', label: 'Overview', icon: 'dashboard' },
    { path: '/dashboard/meetings', label: 'All Meetings', icon: 'history_edu' },
    { path: '/dashboard/action-items', label: 'Action Items', icon: 'task_alt' },
    { path: '/dashboard/calendar', label: 'Calendar', icon: 'calendar_today' },
    { path: '/dashboard/analytics', label: 'Analytics', icon: 'query_stats' },
    { path: '/dashboard/workspace', label: 'Workspace', icon: 'group' },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex flex-col shadow-[0_1px_8px_rgba(13,30,76,0.04)] border-r border-outline-variant/30">
      {/* Brand Header */}
      <div className="h-16 px-6 flex items-center gap-3 bg-surface-container-low">
        <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary-container shadow-sm">
          <span className="material-symbols-outlined text-[20px]">auto_awesome</span>
        </div>
        <span className="font-headline-md text-headline-md text-navy-dark font-bold tracking-tight">Notetaker</span>
      </div>

      {/* Botless Capture Status Badge */}
      <div className="px-4 py-2">
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm font-semibold shadow-sm">
          <span className={`w-2 h-2 rounded-full ${isCapturing ? 'bg-error animate-pulse' : 'bg-outline'}`}></span>
          <span>{isCapturing ? 'Botless Capture Active' : 'Capture Idle'}</span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-4 py-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path === '/dashboard/overview' && location.pathname === '/dashboard');
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-full transition-all text-body-md font-medium ${
                isActive
                  ? 'bg-primary-container text-on-primary font-bold shadow-[0_4px_12px_-2px_rgba(131,166,206,0.35)]'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Settings at bottom */}
      <div className="p-4 bg-surface-container-low border-t border-outline-variant/20">
        <NavLink
          to="/dashboard/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-full transition-all text-body-md font-medium ${
              isActive
                ? 'bg-primary-container text-on-primary font-bold shadow-[0_4px_12px_-2px_rgba(131,166,206,0.35)]'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
            }`
          }
        >
          <span className="material-symbols-outlined text-[20px]">settings</span>
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
};
