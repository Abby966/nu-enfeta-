import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isDemo } from './supabase';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const toUser = (u) => u && { id: u.id, email: u.email, name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'ተጠቃሚ' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    if (isDemo) return;
    supabase.auth.getSession().then(({ data }) => setUser(toUser(data.session?.user)));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setUser(toUser(s?.user)); if (s) setAuthOpen(false); });
    return () => data.subscription.unsubscribe();
  }, []);

  // Wrap an action so signed-out users get the sign-in modal instead.
  const requireAuth = useCallback((fn) => (...a) => (user ? fn(...a) : setAuthOpen(true)), [user]);

  const signIn = async (email, password) => {
    if (isDemo) { setUser({ id: 'demo-user', email, name: email.split('@')[0] }); return setAuthOpen(false); }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const signUp = async (email, password) => {
    if (isDemo) return signIn(email, password);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error('ኢሜይልዎን ያረጋግጡ፤ ከዚያ ይግቡ።');
  };
  const google = async () => {
    if (isDemo) return signIn('demo@nuenfta.app');
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (error) throw error;
  };
  const signOut = async () => { if (isDemo) setUser(null); else await supabase.auth.signOut(); };

  return <Ctx.Provider value={{ user, authOpen, setAuthOpen, requireAuth, signIn, signUp, google, signOut }}>{children}</Ctx.Provider>;
}
