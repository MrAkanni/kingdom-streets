// Kingdom Streets — GPS route along the road grid (every row and column is a road)
import { CENTERS } from './config.js';
const N = CENTERS.length, lo = CENTERS[0], hi = CENTERS[N - 1];
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const nearestC = v => CENTERS.reduce((b, c) => Math.abs(c - v) < Math.abs(b - v) ? c : b, CENTERS[0]);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function snap(p) {
  const h = { x: cl(p.x, lo, hi), z: nearestC(p.z) }, v = { x: nearestC(p.x), z: cl(p.z, lo, hi) };
  if (d2(p, h) <= d2(p, v)) { const i = Math.max(0, CENTERS.findIndex(c => c >= h.x) - 1); return { ...h, ends: [{ x: CENTERS[i], z: h.z }, { x: CENTERS[Math.min(N - 1, i + 1)], z: h.z }] }; }
  const j = Math.max(0, CENTERS.findIndex(c => c >= v.z) - 1); return { ...v, ends: [{ x: v.x, z: CENTERS[j] }, { x: v.x, z: CENTERS[Math.min(N - 1, j + 1)] }] };
}
/** Returns an array of {x,z} points from `from` to `to` following roads. */
export function route(from, to) {
  if (from.z > hi + 8 && to.z > hi + 8) return [from, to];
  const a = snap(from), b = snap(to);
  const sameEdge = a.ends.every((e, k) => e.x === b.ends[k].x && e.z === b.ends[k].z);
  if (sameEdge) return [from, a, b, to];
  let best = null, bc = 1e9;
  for (const ea of a.ends) for (const eb of b.ends) {
    const c = d2(a, ea) + Math.abs(ea.x - eb.x) + Math.abs(ea.z - eb.z) + d2(eb, b);
    if (c < bc) { bc = c; best = [ea, eb]; }
  }
  const [ea, eb] = best, pts = [from, a, ea];
  if (ea.x !== eb.x && ea.z !== eb.z) pts.push({ x: eb.x, z: ea.z });
  pts.push(eb, b, to);
  return pts;
}
