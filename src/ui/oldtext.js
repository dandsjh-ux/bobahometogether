// The big titles have an outline behind the letters. Chrome before version 123 paints it over them instead, so an older tablet gets the outline as a ring of shadows.
export function oldText(ua = navigator.userAgent) {
  if (+(/Chrom(?:e|ium)\/(\d+)/.exec(ua)?.[1] ?? 999) >= 123) return;
  const ring = (r) => [r, r * 0.55].flatMap((k) => Array.from({ length: 24 }, (_, i) => `${(Math.cos((i * Math.PI) / 12) * k).toFixed(1)}px ${(Math.sin((i * Math.PI) / 12) * k).toFixed(1)}px 0 var(--cocoa)`)).join(',');
  const s = document.createElement('style'); s.textContent = `html #lobby h1{-webkit-text-stroke:0;text-shadow:${ring(6)}}html #title .logo h1{-webkit-text-stroke:0;text-shadow:${ring(7)}}html .mg-card .ch{-webkit-text-stroke:0;text-shadow:${ring(4.5)},0 9px 0 rgba(90,59,46,.35)}`; document.head.append(s);
}
