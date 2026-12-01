import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { getBackendApiUrl } from '../lib/ws';

export interface UserProfile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
}

export function useAuth() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check URL parameters for backend OAuth redirect tokens
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const userId = urlParams.get('user_id');
    const email = urlParams.get('email');

    if (token && userId && email) {
      const profile: UserProfile = {
        id: userId,
        email: email,
        full_name: email.split('@')[0],
      };
      localStorage.setItem('notetaker_auth_token', token);
      localStorage.setItem('notetaker_user', JSON.stringify(profile));
      setUser(profile);
      setLoading(false);
      // Clean query params from URL
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    // 2. Check LocalStorage
    const storedUser = localStorage.getItem('notetaker_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error('Failed to parse stored user:', e);
      }
    }

    // 3. Check Supabase Auth
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const u = session.user;
        const profile: UserProfile = {
          id: u.id,
          email: u.email || '',
          full_name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0],
          avatar_url: u.user_metadata?.avatar_url || u.user_metadata?.picture,
        };
        setUser(profile);
        localStorage.setItem('notetaker_user', JSON.stringify(profile));
      }
      setLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        const u = session.user;
        const profile: UserProfile = {
          id: u.id,
          email: u.email || '',
          full_name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0],
          avatar_url: u.user_metadata?.avatar_url || u.user_metadata?.picture,
        };
        setUser(profile);
        localStorage.setItem('notetaker_user', JSON.stringify(profile));
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        localStorage.removeItem('notetaker_user');
        localStorage.removeItem('notetaker_auth_token');
      }
      setLoading(false);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = async () => {
    // Attempt backend OAuth login first (for full calendar.readonly offline tokens)
    const backendUrl = getBackendApiUrl();
    window.location.href = `${backendUrl}/auth/google/login`;
  };

  const signInWithSupabaseGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'https://www.googleapis.com/auth/calendar.readonly',
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('notetaker_user');
    localStorage.removeItem('notetaker_auth_token');
    setUser(null);
    window.location.href = '/';
  };

  return {
    user,
    loading,
    signInWithGoogle,
    signInWithSupabaseGoogle,
    signOut,
  };
}
