export default function StatusBadge({ solved }) {
  return solved
    ? <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-ink">ተፈቷል</span>
    : <span className="rounded-full border border-ink/30 px-2.5 py-0.5 text-xs text-ink/70">ያልተፈታ</span>;
}
