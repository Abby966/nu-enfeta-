import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';

export default function AuthModal() {
  const { setAuthOpen, signIn, signUp, google } = useAuth();
  const [mode, setMode] = useState('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(e.message); } setBusy(false); };
  const submit = (e) => {
    e.preventDefault();
    run(() => (mode === 'in' ? signIn(email, password) : signUp(email, password, name)));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50 sm:items-center" onClick={() => setAuthOpen(false)}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="pb-safe w-full max-w-md space-y-3 rounded-t-2xl bg-parchment p-5 sm:rounded-2xl">
        <h2 className="font-serif text-xl font-bold">{mode === 'in' ? 'ግባ' : 'መለያ ክፈት'}</h2>
        <button type="button" className="btn-ghost w-full" disabled={busy} onClick={() => run(google)}>በ Google ቀጥል</button>
        {mode === 'up' && (
          <input required minLength={2} maxLength={30} className="field" placeholder="ስም / የተጠቃሚ ስም" value={name} onChange={(e) => setName(e.target.value)} />
        )}
        <input required type="email" className="field" placeholder="ኢሜይል" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input required type="password" minLength={6} className="field" placeholder="የይለፍ ቃል" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-umber">{error}</p>}
        <button className="btn w-full" disabled={busy}>{mode === 'in' ? 'ግባ' : 'መለያ ክፈት'}</button>
        <button type="button" className="w-full text-sm text-umber" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'መለያ የለዎትም? ይክፈቱ' : 'መለያ አለዎት? ይግቡ'}
        </button>
      </form>
    </div>
  );
}
