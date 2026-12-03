import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';

export default function AuthModal() {
  const { setAuthOpen, signIn, signUp } = useAuth();
  const [mode, setMode] = useState('in');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (mode === 'in') await signIn(phone, password);
      else await signUp(phone, password, name);
    } catch (x) { setError(x.message); }
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50 sm:items-center" onClick={() => setAuthOpen(false)}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="pb-safe w-full max-w-md space-y-3 rounded-t-2xl bg-parchment p-5 sm:rounded-2xl">
        <h2 className="font-serif text-xl font-bold">{mode === 'in' ? 'ግባ' : 'መለያ ክፈት'}</h2>
        {mode === 'up' && (
          <input required minLength={2} maxLength={30} className="field" placeholder="ስም / የተጠቃሚ ስም" value={name} onChange={(e) => setName(e.target.value)} />
        )}
        <input required type="tel" inputMode="tel" autoComplete="tel" className="field" placeholder="ስልክ ቁጥር (09…)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input required type="password" minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} className="field" placeholder="የይለፍ ቃል" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-umber">{error}</p>}
        <button className="btn w-full" disabled={busy}>{mode === 'in' ? 'ግባ' : 'መለያ ክፈት'}</button>
        <button type="button" className="w-full text-sm text-umber" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(''); }}>
          {mode === 'in' ? 'መለያ የለዎትም? ይክፈቱ' : 'መለያ አለዎት? ይግቡ'}
        </button>
      </form>
    </div>
  );
}