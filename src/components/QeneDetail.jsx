import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { getQene, listSolutions, createSolution, toggleVote, acceptSolution, deleteQene, toggleLike, rateUser } from '../lib/api.js';
import StatusBadge from './StatusBadge.jsx';
import Stars from './Stars.jsx';
import Heart from './Heart.jsx';
import { timeAgo } from '../lib/utils.js';

export default function QeneDetail({ id, onBack }) {
  const { user, requireAuth } = useAuth();
  const [q, setQ] = useState(null);
  const [sols, setSols] = useState([]);
  const [form, setForm] = useState({ sem: '', werq: '', context: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try { const [qq, ss] = await Promise.all([getQene(id, user), listSolutions(id, user)]); setQ(qq); setSols(ss); }
    catch (e) { setError(e.message); }
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  const act = (fn) => requireAuth(async (...a) => { try { await fn(...a); await load(); } catch (e) { setError(e.message); } });
  const vote = act((s) => toggleVote(user, s));
  const accept = act((s) => acceptSolution(id, s.id));
  const like = act(() => toggleLike(user, q));
  const rate = act((authorId, n) => rateUser(user, authorId, n));
  const submit = act(async () => {
    setBusy(true);
    try { await createSolution(user, id, form); setForm({ sem: '', werq: '', context: '' }); } finally { setBusy(false); }
  });

  const remove = async () => {
    if (!window.confirm('ይህ ቅኔ እና ሁሉም ፍቺዎቹ ይሰረዛሉ። እርግጠኛ ነዎት?')) return;
    try { await deleteQene(id); onBack(); } catch (e) { setError(e.message); }
  };

  if (!q) return <p className="py-10 text-center text-ink/60">{error || 'በመጫን ላይ…'}</p>;
  const isOwner = user?.id === q.author_id;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <article>
      <button onClick={onBack} className="mb-3 text-sm text-umber">← ወደ ቅኔዎች</button>
      <div className="rounded-xl border border-ink/10 bg-branna/60 p-4">
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="text-lg font-bold text-umber">{q.mezmur_title}</h2>{q.artist && <p className="text-sm text-ink/70">{q.artist}</p>}</div>
          <StatusBadge solved={q.is_solved} />
        </div>
        <p className="verse mt-4 text-2xl">{q.verse}</p>
        {q.context && <p className="mt-3 border-t border-ink/10 pt-3 text-ink/80">{q.context}</p>}
        <p className="mt-3 text-sm text-ink/60">{q.author || 'ስም የለሽ'} · {timeAgo(q.created_at)}</p>
        <div className="mt-3 flex items-center gap-4">
          <button onClick={() => like()} aria-pressed={q.liked} aria-label="ወድጄዋለሁ"
            className={`flex items-center gap-1.5 text-sm ${q.liked ? 'text-umber' : 'text-ink/50'}`}>
            <Heart filled={q.liked} className="h-6 w-6" />{q.likes_count}
          </button>
          {isOwner && <button onClick={remove} className="text-sm font-medium text-umber underline">ቅኔውን ሰርዝ</button>}
        </div>
      </div>

      <h3 className="mb-2 mt-6 font-serif text-xl font-bold">ፍቺዎች ({sols.length})</h3>
      {error && <p className="mb-2 text-umber">{error}</p>}
      {!sols.length && <p className="text-ink/60">ገና ፍቺ አልተሰጠም። የመጀመሪያውን ፍቺ ይስጡ።</p>}
      <div className="space-y-3">
        {sols.map((s) => (
          <div key={s.id} className={`rounded-xl p-4 ${s.is_accepted ? 'border-2 border-gold bg-gold/10' : 'border border-ink/10 bg-white/50'}`}>
            {s.is_accepted && <p className="mb-2 text-sm font-bold text-umber">ትክክለኛ ፍቺ</p>}
            <p className="text-sm font-bold text-ink/70">ሰም</p>
            <p className="mb-3 leading-relaxed">{s.sem}</p>
            <p className="text-sm font-bold text-gold">ወርቅ</p>
            <p className="mb-3 leading-relaxed">{s.werq}</p>
            {s.context && <p className="mb-3 text-sm text-ink/70">ማብራሪያ፦ {s.context}</p>}

            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-ink/10 pt-3 text-sm">
              <span className="font-medium">{s.author || 'ስም የለሽ'}</span>
              <span className="flex items-center gap-1 text-ink/60">
                <Stars value={s.author_rating.avg} size="text-sm" />
                {s.author_rating.count ? `${s.author_rating.avg.toFixed(1)} (${s.author_rating.count})` : 'ደረጃ የለም'}
              </span>
              {user?.id !== s.author_id && (
                <span className="flex items-center gap-1 text-ink/60">
                  ደረጃ ስጥ፦ <Stars value={s.my_rating} onRate={(n) => rate(s.author_id, n)} />
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-ink/60">{timeAgo(s.created_at)}</span>
              <div className="flex gap-2">
                {isOwner && !s.is_accepted && <button className="btn-ghost !py-1.5 text-sm" onClick={() => accept(s)}>ትክክለኛ ፍቺ አድርግ</button>}
                <button onClick={() => vote(s)} aria-pressed={s.voted}
                  className={`rounded-lg border px-3 py-1.5 ${s.voted ? 'border-umber bg-umber text-parchment' : 'border-umber text-umber'}`}>
                  ጠቃሚ ፍቺ ▲ {s.upvotes_count}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-6 space-y-3 rounded-xl border border-umber/30 p-4">
        <h3 className="font-serif text-xl font-bold">ፍቺ ስጥ</h3>
        <label className="block"><span className="mb-1 block text-sm">ሰም (ቀጥተኛ ትርጉም)</span>
          <textarea required rows={3} className="field" value={form.sem} onChange={set('sem')} /></label>
        <label className="block"><span className="mb-1 block text-sm font-bold text-gold">ወርቅ (ሚስጥራዊ / መንፈሳዊ ትርጉም)</span>
          <textarea required rows={3} className="field" value={form.werq} onChange={set('werq')} /></label>
        <label className="block"><span className="mb-1 block text-sm">ማብራሪያ (መጽሐፍ ቅዱሳዊ / ታሪካዊ፤ አማራጭ)</span>
          <textarea rows={2} className="field" value={form.context} onChange={set('context')} /></label>
        <button className="btn w-full" disabled={busy}>{user ? (busy ? 'በመላክ ላይ…' : 'ፍቺ ስጥ') : 'ግባና ፍቺ ስጥ'}</button>
      </form>
    </article>
  );
}
