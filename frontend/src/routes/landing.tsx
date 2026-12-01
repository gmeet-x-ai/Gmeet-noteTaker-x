import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginModal } from './login-modal';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [showLogin, setShowLogin] = useState(false);
  const [demoActiveSpeaker, setDemoActiveSpeaker] = useState<'you' | 'them'>('you');

  return (
    <div className="bg-background font-body-md text-on-surface antialiased min-h-screen">
      {/* Navigation Header */}
      <header className="fixed top-0 w-full z-50 bg-[#0B1B32]/80 backdrop-blur-xl border-b border-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.15)]">
        <div className="h-20 max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#83A6CE] flex items-center justify-center text-navy-dark shadow-md">
              <span className="material-symbols-outlined text-[22px]">auto_awesome</span>
            </div>
            <span className="font-headline-md text-headline-md text-white font-bold tracking-tight">
              Meeting Notetaker
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            <a className="font-body-md text-body-md text-white/90 hover:text-white transition-colors font-medium" href="#features">
              Features
            </a>
            <a className="font-body-md text-body-md text-white/90 hover:text-white transition-colors font-medium" href="#how-it-works">
              How it works
            </a>
            <a className="font-body-md text-body-md text-white/90 hover:text-white transition-colors font-medium" href="#pricing">
              Pricing
            </a>
            <a className="font-body-md text-body-md text-white/90 hover:text-white transition-colors font-medium" href="#privacy">
              Botless Privacy
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowLogin(true)}
              className="hidden sm:inline-flex font-body-md text-body-md text-white/90 hover:text-white px-3 py-2 transition-colors font-medium"
            >
              Log in
            </button>
            <button
              onClick={() => setShowLogin(true)}
              className="bg-[#83A6CE] text-[#0B1B32] font-bold text-body-md px-5 py-2 rounded-full shadow-md hover:brightness-105 active:scale-95 transition-all"
            >
              Try it free
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full pt-20 bg-background">
        {/* HERO SECTION */}
        <div className="flex flex-col w-full relative overflow-hidden bg-background">
          {/* Atmospheric Background Glow Elements */}
          <div className="pointer-events-none absolute -top-40 -left-40 w-[640px] h-[640px] rounded-full bg-gradient-to-br from-primary-container/25 via-secondary-container/20 to-transparent blur-3xl opacity-70 -z-10"></div>
          <div className="pointer-events-none absolute top-[20%] -right-48 w-[720px] h-[720px] rounded-full bg-gradient-to-bl from-tertiary-fixed/35 via-secondary/15 to-transparent blur-3xl opacity-80 -z-10"></div>
          <div className="pointer-events-none absolute top-[55%] left-1/3 w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-primary-fixed/20 to-secondary-fixed/30 blur-3xl opacity-60 -z-10"></div>

          <section className="relative w-full max-w-7xl mx-auto px-6 lg:px-12 pt-12 pb-16 lg:pt-16 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
              {/* Left Hero Value Proposition */}
              <div className="lg:col-span-5 flex flex-col items-start space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-surface-container-high/60 backdrop-blur-xl border border-outline-variant/30 shadow-sm text-navy-dark">
                  <span className="material-symbols-outlined text-secondary text-[18px]">auto_awesome</span>
                  <span className="font-label-sm text-label-sm uppercase tracking-wider text-navy-dark font-bold">
                    Botless AI Meeting Assistant
                  </span>
                </div>

                <h1 className="font-display-hero text-display-hero-mobile md:text-display-hero text-navy-dark leading-tight tracking-tight">
                  Notes that write{' '}
                  <span className="relative inline-block text-secondary font-black">
                    themselves
                    <svg className="absolute left-0 -bottom-2 w-full h-3 text-secondary/40" fill="none" preserveAspectRatio="none" viewBox="0 0 240 12">
                      <path d="M3 9C60 2 180 2 237 9" stroke="currentColor" strokeLinecap="round" strokeWidth="4"></path>
                    </svg>
                  </span>
                </h1>

                <p className="font-body-lg text-body-lg text-on-surface-variant max-w-lg leading-relaxed">
                  Botless recording that captures dual transcripts (you vs. them), turns them into structured notes, and auto-emails action items.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2 w-full sm:w-auto">
                  <button
                    onClick={() => setShowLogin(true)}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-primary-container text-on-primary font-headline-md text-body-md shadow-lg shadow-primary-container/30 hover:brightness-105 active:scale-95 transition-all"
                  >
                    <span>Try it free</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                  <button
                    onClick={() => navigate('/dashboard')}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-surface-card text-navy-slate font-headline-md text-body-md shadow-sm border border-outline-variant/30 hover:bg-surface-container-low active:scale-95 transition-all"
                  >
                    <span className="material-symbols-outlined text-secondary text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      play_circle
                    </span>
                    <span>Live Dashboard</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-6 pt-2 text-on-surface-variant font-body-sm text-body-sm">
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">check_circle</span>
                    <span>No bot joins call</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[18px]">check_circle</span>
                    <span>Setup in 60 seconds</span>
                  </div>
                </div>
              </div>

              {/* Right Hero Product Mock Window */}
              <div className="lg:col-span-7 relative">
                <div className="w-full bg-surface-card rounded-2xl shadow-2xl border border-outline-variant/40 overflow-hidden transition-all">
                  {/* Window Bar */}
                  <div className="bg-navy-dark px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-[#FF5F56]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#FFBD2E]"></div>
                      <div className="w-3 h-3 rounded-full bg-[#27C93F]"></div>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-navy-slate/60 text-white font-body-sm text-[12px]">
                      <span className="material-symbols-outlined text-[14px]">lock</span>
                      <span className="tracking-wide">app.meetingnotetaker.ai</span>
                    </div>
                    <div className="flex items-center gap-2 text-white/60">
                      <span className="material-symbols-outlined text-[16px]">crop_square</span>
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </div>
                  </div>

                  {/* Dual Pane Mock Inside Window */}
                  <div className="p-6 bg-surface-bright">
                    <div className="flex items-center justify-between pb-4 border-b border-outline-variant/30">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse"></span>
                        <span className="font-label-sm text-label-sm uppercase tracking-wider font-bold text-navy-dark">
                          Live Google Meet • Product Strategy Sync
                        </span>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-primary-fixed/40 text-primary font-label-sm text-[12px] font-bold">
                        14:32 Live
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4">
                      {/* You Box */}
                      <div className="p-4 bg-surface-container-low rounded-2xl border-l-4 border-speaker-you">
                        <div className="flex items-center justify-between text-[12px] text-outline mb-1">
                          <span className="font-bold text-navy-slate">● You (Microphone)</span>
                          <span>14:28</span>
                        </div>
                        <p className="font-body-sm text-navy-dark mt-1">
                          Let's review the onboarding activation funnel metrics from Q3.
                        </p>
                      </div>

                      {/* Them Box */}
                      <div className="p-4 bg-tertiary-fixed/30 rounded-2xl border-l-4 border-speaker-them">
                        <div className="flex items-center justify-between text-[12px] text-outline mb-1">
                          <span className="font-bold text-[#7c4c6f]">● Them (Loopback)</span>
                          <span>14:30</span>
                        </div>
                        <p className="font-body-sm text-navy-dark mt-1">
                          Conversion increased 34% after introducing the dual transcript preview!
                        </p>
                      </div>
                    </div>

                    {/* Auto Generated Action Item Card */}
                    <div className="mt-4 p-3.5 bg-surface-card rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-secondary text-[20px]">task_alt</span>
                        <span className="font-body-sm text-navy-dark font-medium">
                          Auto-Action: Sarah to email updated funnel metrics deck to team
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-[11px] font-bold">
                        Auto-Sent
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3 CORE PILLARS SECTION */}
          <section id="features" className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-16">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="font-label-sm text-label-sm text-secondary uppercase tracking-wider font-bold">
                Engineered for Discretion
              </span>
              <h2 className="font-headline-xl text-headline-xl text-navy-dark mt-2">
                Why knowledge workers switch to Botless
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Feature 1 */}
              <div className="p-8 rounded-3xl bg-surface-card border border-outline-variant/30 shadow-[0_8px_24px_-4px_rgba(13,30,76,0.05)] hover:shadow-xl transition-all">
                <div className="w-14 h-14 rounded-2xl bg-primary-fixed/50 flex items-center justify-center text-primary mb-6">
                  <span className="material-symbols-outlined text-[32px]">visibility_off</span>
                </div>
                <h3 className="font-headline-lg text-headline-lg text-navy-dark mb-2">No Bot Joins Your Call</h3>
                <p className="font-body-md text-on-surface-variant leading-relaxed">
                  Never suffer the awkward "Meeting Notetaker joined the call" popup. Audio is captured straight from your device.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="p-8 rounded-3xl bg-surface-card border border-outline-variant/30 shadow-[0_8px_24px_-4px_rgba(13,30,76,0.05)] hover:shadow-xl transition-all">
                <div className="w-14 h-14 rounded-2xl bg-secondary-fixed/50 flex items-center justify-center text-secondary mb-6">
                  <span className="material-symbols-outlined text-[32px]">splitscreen</span>
                </div>
                <h3 className="font-headline-lg text-headline-lg text-navy-dark mb-2">Dual You vs. Them Audio</h3>
                <p className="font-body-md text-on-surface-variant leading-relaxed">
                  Clear, physical separation between what you speak into your mic and what comes out of your speakers via Sarvam AI.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="p-8 rounded-3xl bg-surface-card border border-outline-variant/30 shadow-[0_8px_24px_-4px_rgba(13,30,76,0.05)] hover:shadow-xl transition-all">
                <div className="w-14 h-14 rounded-2xl bg-tertiary-fixed/50 flex items-center justify-center text-[#6e5864] mb-6">
                  <span className="material-symbols-outlined text-[32px]">mark_email_read</span>
                </div>
                <h3 className="font-headline-lg text-headline-lg text-navy-dark mb-2">Auto Action-Item Delivery</h3>
                <p className="font-body-md text-on-surface-variant leading-relaxed">
                  Instantly formats decisions into structured summaries and delivers them straight to your attendees' inboxes.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Login Modal Overlay */}
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}
    </div>
  );
};
