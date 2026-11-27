const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const items = [
  { id: 'feed', label: 'መነሻ', sub: 'Feed', d: 'M3 11l9-8 9 8M5 10v10h14V10' },
  { id: 'post', label: 'ቅኔ ጠይቅ', sub: 'Post', d: 'M12 5v14M5 12h14' },
  { id: 'profile', label: 'መገለጫ', sub: 'Profile', d: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' },
];

export default function BottomNav({ active, onChange }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-parchment">
      <div className="mx-auto flex max-w-2xl">
        {items.map((i) => (
          <button key={i.id} onClick={() => onChange(i.id)} aria-label={i.sub}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${active === i.id ? 'text-umber font-bold' : 'text-ink/60'}`}>
            <Icon d={i.d} />
            {i.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
