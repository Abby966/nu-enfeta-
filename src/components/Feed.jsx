
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../lib/auth.jsx';
import { listQenes } from '../lib/api.js';
import QeneCard from './QeneCard.jsx';
import QeneDetail from './QeneDetail.jsx';

const TABS = [
  ['all', 'ሁሉም'],
  ['unsolved', 'ያልተፈቱ'],
  ['solved', 'የተፈቱ']
];

export default function Feed({ onOpen }) {
  const { user } = useAuth();

  const [qenes, setQenes] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [term, setTerm] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    let active = true;

    listQenes(user)
      .then((data) => {
        if (active) setQenes(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const shown = useMemo(() => {
    const t = term.trim().toLowerCase();

    return (qenes || []).filter((q) =>
      (tab === 'all' ||
        (tab === 'solved') === q.is_solved) &&
      (!t ||
        [q.verse, q.mezmur_title, q.artist]
          .some((field) => field?.toLowerCase().includes(t)))
    );
  }, [qenes, tab, term]);

  const toggleExpanded = (id) => {
    setExpandedId((current) => current === id ? null : id);
  };

  return (
    <section>
      <h2 className="mb-3 font-serif text-2xl font-bold">
        ቅኔዎች
      </h2>

      <input
        className="field"
        type="search"
        placeholder="ቅኔ፣ የመዝሙር ርዕስ ወይም ዘማሪ ፈልግ…"
        value={term}
        onChange={(e) => {
          setTerm(e.target.value);
          setExpandedId(null);
        }}
      />

      <div className="my-3 flex gap-2">
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setExpandedId(null);
            }}
            className={`rounded-full px-4 py-1.5 text-sm ${
              tab === id
                ? 'bg-umber text-parchment'
                : 'border border-ink/20'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p className="rounded bg-umber/10 p-3 text-umber">
          ቅኔዎችን መጫን አልተቻለም፦ {error}
        </p>
      )}

      {!qenes && !error && (
        <p className="py-10 text-center text-ink/60">
          በመጫን ላይ…
        </p>
      )}

      {qenes && !shown.length && (
        <p className="py-10 text-center text-ink/60">
          ምንም ቅኔ አልተገኘም። ፍለጋዎን ይቀይሩ ወይም አዲስ ቅኔ ይጠይቁ።
        </p>
      )}

      <div className="space-y-3">
        {shown.map((q) => (
          <div key={q.id} className="space-y-2">
            <QeneCard
              q={q}
              expanded={expandedId === q.id}
              onToggle={toggleExpanded}
              onOpen={onOpen}
            />

            {expandedId === q.id && (
              <div className="rounded-xl border border-ink/10 bg-white/60 p-3">
                <QeneDetail
                  id={q.id}
                  inline
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
