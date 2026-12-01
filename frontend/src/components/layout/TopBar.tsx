import React, { useState } from 'react';
import { UserProfile } from '../../hooks/useAuth';

interface TopBarProps {
  user: UserProfile | null;
  onSignOut?: () => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export const TopBar: React.FC<TopBarProps> = ({ user, onSignOut, searchQuery = '', onSearchChange }) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="fixed top-0 left-64 right-0 h-16 bg-surface-glass backdrop-blur-xl z-40 px-8 flex items-center justify-between shadow-[0_1px_8px_rgba(13,30,76,0.04)] border-b border-outline-variant/20">
      {/* Left Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative w-80 md:w-96">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
            search
          </span>
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            className="w-full bg-surface-container-lowest text-on-surface placeholder:text-outline text-body-sm pl-9 pr-4 py-2 rounded-full outline-none focus:ring-2 focus:ring-primary-container transition-all shadow-[0_2px_8px_rgba(13,30,76,0.03)] border border-outline-variant/30"
            placeholder="Search transcripts, notes, tags... (⌘K)"
            type="text"
          />
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <button className="relative w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors">
          <span className="material-symbols-outlined text-[18px]">notifications</span>
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-secondary text-on-secondary rounded-full font-label-sm text-[10px] flex items-center justify-center font-bold">
            3
          </span>
        </button>

        {/* Help */}
        <button className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high transition-colors">
          <span className="material-symbols-outlined text-[18px]">help_outline</span>
        </button>

        {/* Profile Avatar & Menu */}
        <div className="relative">
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shadow-sm overflow-hidden border-2 border-white hover:ring-2 hover:ring-primary-container transition-all"
          >
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
            ) : (
              <span className="material-symbols-outlined text-[20px]">person</span>
            )}
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-surface-card rounded-2xl shadow-xl border border-outline-variant/30 py-2 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="px-4 py-2 border-b border-outline-variant/20">
                <p className="font-label-md text-navy-dark font-bold truncate">{user?.full_name || 'User'}</p>
                <p className="font-body-sm text-outline text-[12px] truncate">{user?.email || 'user@example.com'}</p>
              </div>
              <a
                href="/dashboard/settings"
                className="flex items-center gap-2 px-4 py-2 text-body-sm text-on-surface-variant hover:bg-surface-container-low transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">settings</span>
                Settings
              </a>
              {onSignOut && (
                <button
                  onClick={onSignOut}
                  className="w-full flex items-center gap-2 px-4 py-2 text-body-sm text-error hover:bg-error-container/30 transition-colors text-left"
                >
                  <span className="material-symbols-outlined text-[18px]">logout</span>
                  Sign Out
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
