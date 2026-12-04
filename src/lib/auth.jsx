import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isDemo } from './supabase';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

// Phone numbers are mapped to a hidden email so Supabase password auth works without an SMS provider.
const PHONE_DOMAIN = 'phone.nuenfta.app';
const PLACEHOLDER = 'ተጠቃሚ';

// Demo Mode only: remember the name used at registration for each phone number.
const DEMO_KEY = 'nu-demo-names';
const demoNames = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || {}; } catch { return {}; } };
const saveDemoName = (phone, name) => { try { localStorage.setItem(DEMO_KEY, JSON.stringify({ ...demoNames(), [phone]: name })); } catch { /* ignore */ } };

export function normalizePhone(raw) {
  let p = String(raw || '').replace(/[\s\-()]/g, '');
  if (p.startsWith('00')) p = '+' + p.slice(2);
  if (p.startsWith('+')) {
    if (/^\+\d{8,15}$/.test(p)) return p;
  } else {
    if (p.startsWith('0')) p = '+251' + p.slice(1);
    else if (p.startsWith('251')) p = '+' + p;
    else if (/^[79]\d{8}$/.test(p)) p = '+251' + p;
    if (/^\+251[79]\d{8}$/.test(p)) return p;
  }
  throw new Error('ትክክለኛ ስልክ ቁጥር ያስገቡ (ለምሳሌ 0912345678)።');
}

const phoneToEmail = (phone) => `${phone.replace('+', '')}@${PHONE_DOMAIN}`;

const baseUser = (u) => {
  if (!u) return null;
  const fromEmail = u.email?.endsWith('@' + PHONE_DOMAIN) ? '+' + u.email.split('@')[0] : null;
  return {
    id: u.id,
    phone: u.user_metadata?.phone_number || fromEmail,
    name: u.user_metadata?.full_name || u.user_metadata?.name || PLACEHOLDER,
  };
};

const friendly = (e) => {
  const m = (e?.message || '').toLowerCase();
  if (m.includes('invalid login')) return new Error('ስልክ ቁጥር ወይም የይለፍ ቃል ትክክል አይደለም።');
  if (m.includes('already registered')) return new Error('ይህ ስልክ ቁጥር ቀድሞ ተመዝግቧል፤ ይግቡ።');
  if (m.includes('database error')) return new Error('መለያ መክፈት አልተሳካም፤ እባክዎ እንደገና ይሞክሩ።');
  return e;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  // Show the metadata name immediately, then use the profile name unless it is the placeholder.
  const apply = async (u) => {
    const base = baseUser(u);
    setUser(base);
    if (!base) return;
    const { data } = await supabase.from('profiles').select('full_name').eq('id', base.id).maybeSingle();
    const n = data?.full_name?.trim();
    if (n && n !== PLACEHOLDER) setUser({ ...base, name: n });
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

  // Sign in with phone + password only.
  const signIn = async (phoneRaw, password) => {
    const phone = normalizePhone(phoneRaw);
    if (isDemo) {
      setUser({ id: 'demo-user', phone, name: demoNames()[phone] || PLACEHOLDER });
      return setAuthOpen(false);
    }
    const { error } = await supabase.auth.signInWithPassword({ email: phoneToEmail(phone), password });
    if (error) throw friendly(error);
  };

  // Sign up with name + phone + password.
  const signUp = async (phoneRaw, password, name) => {
    const phone = normalizePhone(phoneRaw);
    const full_name = name.trim();
    if (isDemo) {
      saveDemoName(phone, full_name);
      setUser({ id: 'demo-user', phone, name: full_name });
      return setAuthOpen(false);
    }
    const { data, error } = await supabase.auth.signUp({
      email: phoneToEmail(phone),
      password,
      options: { data: { full_name, phone_number: phone } },
    });
    if (error) throw friendly(error);
    if (!data.session) throw new Error('መለያው ተከፍቷል፤ እባክዎ አሁን ይግቡ።');
    // Make sure the profile row holds the name the user typed.
    await supabase.from('profiles').update({ full_name }).eq('id', data.user.id);
  };

  const signOut = async () => { if (isDemo) setUser(null); else await supabase.auth.signOut(); };

  const updateName = async (name) => {
    const n = name.trim();
    if (n.length < 2 || n.length > 30) throw new Error('ስም ከ2 እስከ 30 ፊደል ይሁን።');
    if (isDemo) {
      if (user?.phone) saveDemoName(user.phone, n);
    } else {
      const { error } = await supabase.from('profiles').update({ full_name: n }).eq('id', user.id);
      if (error) throw error;
    }
    setUser((u) => ({ ...u, name: n }));
  };

  return <Ctx.Provider value={{ user, authOpen, setAuthOpen, requireAuth, signIn, signUp, signOut, updateName }}>{children}</Ctx.Provider>;
}