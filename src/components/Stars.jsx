export default function Stars({ value = 0, onRate, size = 'text-lg' }) {
  return (
    <span className={`inline-flex ${size}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" disabled={!onRate} onClick={() => onRate?.(n)} aria-label={`${n} ኮከብ`}
          className={`${n <= Math.round(value) ? 'text-gold' : 'text-ink/25'} ${onRate ? 'active:scale-125' : 'cursor-default'}`}>★</button>
      ))}
    </span>
  );
}
