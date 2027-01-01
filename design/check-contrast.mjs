// Fails if any role token misses WCAG 2.2 AA contrast in either theme. Run: node design/check-contrast.mjs
import { readFileSync } from 'node:fs';
const t = JSON.parse(readFileSync(new URL('tokens.json', import.meta.url)));
const css = readFileSync(new URL('../assets/site.css', import.meta.url), 'utf8');
const hex = ref => t.color[ref.slice(7, -1)].$value;
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
  .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pairs = [['text', 'bg', 4.5], ['muted', 'bg', 4.5], ['danger', 'bg', 4.5], ['on-action', 'action', 4.5], ['action', 'bg', 3], ['border', 'bg', 3]];
let bad = 0, n = 0;
for (const [name, c] of Object.entries(t.color)) if (!css.includes(`--raw-${name}:${c.$value};`)) { bad++; console.log(`MISMATCH ${name} differs between tokens.json and site.css`); }
for (const [name, roles] of Object.entries(t.surface)) for (const theme of ['light', 'dark']) for (const [fg, bg, need] of pairs) {
  const v = r => hex(theme === 'light' ? roles[r].$value : roles[r].$extensions['io.codenook.dark']);
  const r = ratio(v(fg), v(bg)); n++;
  if (r < need) { bad++; console.log(`FAIL ${name} ${theme}: ${fg} on ${bg} is ${r.toFixed(2)}, needs ${need}`); }
}
console.log(bad ? `${bad} problems` : `All ${n} pairs pass`);
process.exit(bad ? 1 : 0);
