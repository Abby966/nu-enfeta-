import { useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { createQene } from '../lib/api.js';

export default function PostQene({ onDone }) {
  const { user, setAuthOpen } = useAuth();
  const [f, setF] = useState({ title: '', artist: '', verse: '', context: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (!user) {
    return (
      <div className="py-12 text-center">
        <p className="mb-4">ቅኔ ለመጠየቅ መጀመሪያ ይግቡ።</p>
        <button className="btn" onClick={() => setAuthOpen(true)}>ግባ</button>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { onDone((await createQene(user, f)).id); } catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h2 className="font-serif text-2xl font-bold">ቅኔ ጠይቅ</h2>
      <label className="block"><span className="mb-1 block text-sm">የመዝሙሩ ርዕስ</span>
        <input required className="field" value={f.title} onChange={set('title')} /></label>
      <label className="block"><span className="mb-1 block text-sm">ዘማሪ/ት (አማራጭ)</span>
        <input className="field" value={f.artist} onChange={set('artist')} /></label>
      <label className="block"><span className="mb-1 block text-sm">ቅኔው / ግጥሙ</span>
        <textarea required rows={5} className="field verse text-lg" value={f.verse} onChange={set('verse')} /></label>
      <label className="block"><span className="mb-1 block text-sm">ተጨማሪ ማብራሪያ / ጥያቄ (አማራጭ)</span>
        <textarea rows={3} className="field" value={f.context} onChange={set('context')} /></label>
      {error && <p className="text-umber">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? 'በመላክ ላይ…' : 'ቅኔ ጠይቅ'}</button>
    </form>
  );
}
