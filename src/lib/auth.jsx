import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isDemo } from './supabase';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const baseUser = (u) => u && {
  id: u.id,
  email: u.email,
  name: u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'ተጠቃሚ',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  // Show the metadata name immediately, then use the name saved in the profiles table.
  const apply = async (u) => {
    const base = baseUser(u);
    setUser(base);
    if (!base) return;
    const { data } = await supabase.from('profiles').select('display_name').eq('id', base.id).maybeSingle();
    if (data?.display_name) setUser({ ...base, name: data.display_name });
  };

  useEffect(() => {
    if (isDemo) return;
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => apply(s?.user), 0);
      if (s) setAuthOpen(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Wrap an action so signed-out users get the sign-in modal instead.
  const requireAuth = useCallback((fn) => (...a) => (user ? fn(...a) : setAuthOpen(true)), [user]);

  const signIn = async (email, password, name) => {
    if (isDemo) { setUser({ id: 'demo-user', email, name: name?.trim() || email.split('@')[0] }); return setAuthOpen(false); }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const signUp = async (email, password, name) => {
    if (isDemo) return signIn(email, password, name);
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() } } });
    if (error) throw error;
    if (!data.session) throw new Error('ኢሜይልዎን ያረጋግጡ፤ ከዚያ ይግቡ።');
  };
  const google = async () => {
    if (isDemo) return signIn('demo@nuenfta.app');
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (error) throw error;
  };
  const signOut = async () => { if (isDemo) setUser(null); else await supabase.auth.signOut(); };

  const updateName = async (name) => {
    const n = name.trim();
    if (n.length < 2 || n.length > 30) throw new Error('ስም ከ2 እስከ 30 ፊደል ይሁን።');
    if (!isDemo) {
      const { error } = await supabase.from('profiles').update({ display_name: n }).eq('id', user.id);
      if (error) throw error;
    }
    setUser((u) => ({ ...u, name: n }));
  };

  return <Ctx.Provider value={{ user, authOpen, setAuthOpen, requireAuth, signIn, signUp, google, signOut, updateName }}>{children}</Ctx.Provider>;
}
