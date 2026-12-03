import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { listQenes } from '../lib/api.js';
import QeneCard from './QeneCard.jsx';

const TABS = [['all', 'ሁሉም'], ['unsolved', 'ያልተፈቱ'], ['solved', 'የተፈቱ']];

export default function Feed({ onOpen }) {
  const { user } = useAuth();
  const [qenes, setQenes] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [term, setTerm] = useState('');

  useEffect(() => { listQenes(user).then(setQenes).catch((e) => setError(e.message)); }, [user?.id]);

  const shown = useMemo(() => {
    const t = term.trim().toLowerCase();
    return (qenes || []).filter((q) =>
      (tab === 'all' || (tab === 'solved') === q.is_solved) &&
      (!t || [q.verse, q.mezmur_title, q.artist].some((f) => f?.toLowerCase().includes(t))));
  }, [qenes, tab, term]);

  return (
    <section>
      <h2 className="mb-3 font-serif text-2xl font-bold">ቅኔዎች</h2>
      <input className="field" type="search" placeholder="ቅኔ፣ የመዝሙር ርዕስ ወይም ዘማሪ ፈልግ…" value={term} onChange={(e) => setTerm(e.target.value)} />
      <div className="my-3 flex gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)}
            className={`rounded-full px-4 py-1.5 text-sm ${tab === id ? 'bg-umber text-parchment' : 'border border-ink/20'}`}>{label}</button>
        ))}
      </div>
      {error && <p className="rounded bg-umber/10 p-3 text-umber">ቅኔዎችን መጫን አልተቻለም፦ {error}</p>}
      {!qenes && !error && <p className="py-10 text-center text-ink/60">በመጫን ላይ…</p>}
      {qenes && !shown.length && <p className="py-10 text-center text-ink/60">ምንም ቅኔ አልተገኘም። ፍለጋዎን ይቀይሩ ወይም አዲስ ቅኔ ይጠይቁ።</p>}
      <div className="space-y-3">{shown.map((q) => <QeneCard key={q.id} q={q} onOpen={onOpen} />)}</div>
    </section>
  );
}
