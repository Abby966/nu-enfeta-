import StatusBadge from './StatusBadge.jsx';
import { timeAgo } from '../lib/utils.js';

export default function QeneCard({ q, onOpen }) {
  return (
    <button onClick={() => onOpen(q.id)} className="block w-full rounded-xl border border-ink/10 bg-branna/60 p-4 text-left active:bg-branna">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-umber">{q.mezmur_title}</h3>
          {q.artist && <p className="text-sm text-ink/70">{q.artist}</p>}
        </div>
        <StatusBadge solved={q.is_solved} />
      </div>
      <p className="verse mt-3 text-xl">{q.verse}</p>
      <div className="mt-3 flex items-center justify-between text-sm text-ink/60">
        <span>{q.solutionCount} ፍቺዎች · ♥ {q.likes_count || 0}</span>
        <span>{q.author || 'ስም የለሽ'} · {timeAgo(q.created_at)}</span>
      </div>
    </button>
  );
}
