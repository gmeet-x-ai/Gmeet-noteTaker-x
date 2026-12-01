import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from './hooks/useAuth';
import { LandingPage } from './routes/landing';
import { LoginModal } from './routes/login-modal';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { OverviewPage } from './routes/dashboard/overview';
import { LiveMeetingPage } from './routes/dashboard/live-meeting';
import { AllMeetingsPage } from './routes/dashboard/all-meetings';
import { MeetingDetailPage } from './routes/dashboard/meeting-detail';
import { ActionItemsPage } from './routes/dashboard/action-items';
import { CalendarPage } from './routes/dashboard/calendar';
import { AnalyticsPage } from './routes/dashboard/analytics';
import { WorkspacePage } from './routes/dashboard/workspace';
import { SettingsPage } from './routes/dashboard/settings';

const queryClient = new QueryClient();

// Dashboard Shell Layout
const DashboardLayout: React.FC = () => {
  const { user, signOut } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div className="min-h-screen bg-background text-on-surface flex">
      {/* Persistent 260px Sidebar */}
      <Sidebar isCapturing={true} />

      {/* Main Content Area */}
      <div className="pl-64 flex-1 flex flex-col min-w-0">
        <TopBar
          user={user}
          onSignOut={signOut}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        <main className="relative pt-24 px-8 pb-12 flex-1 overflow-x-hidden bg-background">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export function App() {
  const { user } = useAuth();

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Landing & Login */}
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/login"
            element={
              <LandingPage />
            }
          />

          {/* Protected / Dashboard Workspace */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<OverviewPage user={user} />} />
            <Route path="overview" element={<OverviewPage user={user} />} />
            <Route path="live" element={<LiveMeetingPage userId={user?.id} />} />
            <Route path="live/:meetingId" element={<LiveMeetingPage userId={user?.id} />} />
            <Route path="meetings" element={<AllMeetingsPage user={user} />} />
            <Route path="meetings/:meetingId" element={<MeetingDetailPage />} />
            <Route path="action-items" element={<ActionItemsPage user={user} />} />
            <Route path="calendar" element={<CalendarPage user={user} />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="workspace" element={<WorkspacePage />} />
            <Route path="settings" element={<SettingsPage user={user} />} />
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
