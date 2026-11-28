import { useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { listQenes } from '../lib/api.js';
import QeneCard from './QeneCard.jsx';

export default function Profile({ onOpen }) {
  const { user, setAuthOpen, signOut, updateName } = useAuth();
  const [mine, setMine] = useState([]);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => { if (user) listQenes().then((l) => setMine(l.filter((q) => q.author_id === user.id))); }, [user?.id]);
  useEffect(() => { if (user) setName(user.name); }, [user?.name]);

  if (!user) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4">ቅኔ ለመጠየቅ፣ ፍቺ ለመስጠት እና ድምፅ ለመስጠት ይግቡ።</p>
        <button className="btn" onClick={() => setAuthOpen(true)}>ግባ</button>
      </div>
    );
  }

  const save = async (e) => {
    e.preventDefault(); setMsg(''); setErr('');
    try { await updateName(name); setMsg('ስምዎ ተቀምጧል።'); } catch (x) { setErr(x.message); }
  };

  return (
    <section>
      <div className="mb-5 rounded-xl border border-ink/10 bg-branna/60 p-4">
        <p className="font-serif text-xl font-bold">{user.name}</p>
        <p className="text-sm text-ink/70">{user.email}</p>
        <form onSubmit={save} className="mt-4 space-y-2">
          <label className="block text-sm">ስም / የተጠቃሚ ስም</label>
          <input className="field" required minLength={2} maxLength={30} value={name} onChange={(e) => setName(e.target.value)} />
          {msg && <p className="text-sm text-gold">{msg}</p>}
          {err && <p className="text-sm text-umber">{err}</p>}
          <div className="flex gap-2">
            <button className="btn">አስቀምጥ</button>
            <button type="button" className="btn-ghost" onClick={signOut}>ውጣ</button>
          </div>
        </form>
      </div>
      <h3 className="mb-2 font-serif text-xl font-bold">የእኔ ቅኔዎች</h3>
      {!mine.length && <p className="text-ink/60">ገና ቅኔ አልጠየቁም።</p>}
      <div className="space-y-3">{mine.map((q) => <QeneCard key={q.id} q={q} onOpen={onOpen} />)}</div>
    </section>
  );
}
