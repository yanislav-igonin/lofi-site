// Simplified model of how votes teach the app: every part and every pair of parts has a weight.
export const PARTS = 4, KINDS = 3;
const clamp = (v) => Math.min(6, Math.max(0.12, v));

export const newTaste = () => ({
  made: 0,
  part: Array.from({ length: PARTS }, () => Array(KINDS).fill(1)),
  pair: {},
});

const pairs = (t) => t.flatMap((a, i) => t.slice(i + 1).map((b, j) => `${i}${a}-${i + 1 + j}${b}`));

export function nextTrack(taste, random = Math.random) {
  const parts = [], experiment = ++taste.made % 6 === 0;
  for (let i = 0; i < PARTS; i++) {
    const w = taste.part[i].map((v, kind) => parts.reduce((s, k, j) => s * (taste.pair[`${j}${k}-${i}${kind}`] ?? 1), v));
    if (experiment) { parts.push(w.indexOf(Math.min(...w))); continue; } // on purpose: what comes up least
    let r = random() * w.reduce((a, b) => a + b), kind = 0;
    while (kind < KINDS - 1 && (r -= w[kind]) >= 0) kind++;
    parts.push(kind);
  }
  return { parts, experiment, number: taste.made };
}

export function vote(taste, track, like) {
  track.parts.forEach((kind, i) => { taste.part[i][kind] = clamp(taste.part[i][kind] * (like ? 1.7 : 0.5)); });
  for (const p of pairs(track.parts)) taste.pair[p] = clamp((taste.pair[p] ?? 1) * (like ? 1.25 : 0.75));
}

export const share = (taste, part) => {
  const sum = taste.part[part].reduce((a, b) => a + b);
  return taste.part[part].map((v) => v / sum);
};
