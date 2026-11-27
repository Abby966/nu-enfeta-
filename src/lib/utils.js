export function timeAgo(iso) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'አሁን';
  const m = Math.floor(s / 60);
  if (m < 60) return `ከ${m} ደቂቃ በፊት`;
  const h = Math.floor(m / 60);
  if (h < 24) return `ከ${h} ሰዓት በፊት`;
  const d = Math.floor(h / 24);
  if (d < 30) return `ከ${d} ቀን በፊት`;
  return new Date(iso).toLocaleDateString('am-ET');
}
