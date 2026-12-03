import { useEffect, useState } from 'react';
import { listLeaderboard } from '../lib/api.js';
import Stars from './Stars.jsx';

export default function Leaderboard() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { listLeaderboard().then(setRows).catch((e) => setError(e.message)); }, []);

  return (
    <section>
      <h2 className="mb-1 font-serif text-2xl font-bold">ደረጃ ሰንጠረዥ</h2>
      <p className="mb-4 text-sm text-ink/60">ብዙ ቅኔ በትክክል የፈቱ ሰዎች (ትክክለኛ ፍቺ ተብሎ የተመረጠ)።</p>
      {error && <p className="text-umber">{error}</p>}
      {!rows && !error && <p className="py-10 text-center text-ink/60">በመጫን ላይ…</p>}
      {rows && !rows.length && <p className="py-10 text-center text-ink/60">ገና ማንም ፍቺ አልሰጠም።</p>}
      <ol className="space-y-2">
        {(rows || []).map((r, i) => (
          <li key={r.id} className={`flex items-center gap-3 rounded-xl border p-3 ${i === 0 ? 'border-gold bg-gold/10' : 'border-ink/10 bg-branna/60'}`}>
            <span className={`w-8 text-center font-serif text-xl font-bold ${i < 3 ? 'text-umber' : 'text-ink/50'}`}>{i + 1}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold">{r.display_name}</p>
              <p className="text-sm text-ink/60">{r.solutions_count} ፍቺዎች · ▲ {r.upvotes}</p>
              <div className="flex items-center gap-1 text-sm text-ink/60">
                <Stars value={r.rating_avg} size="text-sm" />
                <span>{r.rating_count ? `${Number(r.rating_avg).toFixed(1)} (${r.rating_count})` : 'ደረጃ የለም'}</span>
              </div>
            </div>
            <div className="text-center">
              <p className="font-serif text-2xl font-bold text-gold">{r.solved_count}</p>
              <p className="text-xs text-ink/60">የፈታው</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
