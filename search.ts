// Two-phase solver: phase 1 to the G1 subgroup (twist/flip/slice = 0), phase 2
// inside G1 with quarter turns of U/D and half turns of R/L/F/B. Searches by node
// count (deterministic), never by wall clock. Finds short totals by enumerating
// phase-1 solutions per depth and keeping the best phase-1 + phase-2 total.
import { applyMoves, clone, isSolved, MOVE_NAMES } from './cube.ts';
import { coordsOf, twistMove, flipMove, sliceMove, cornerMove, edgeMove, slicePermMove, h1, h2, P2 } from './coords.ts';

const OPP = [3, 4, 5, 0, 1, 2]; // opposite face of U R F D L B
// Fixed shuffled move order for phase-1 enumeration: DFS in plain 0..17 order
// samples U-heavy G1 states first; a shuffled order samples more diverse G1
// states, which is where shorter phase-2 totals come from. Deterministic.
const ORDER = [7, 2, 13, 0, 16, 5, 10, 3, 15, 1, 8, 12, 4, 17, 6, 11, 9, 14];
function allowed(m, prevFace) {
  const f = (m / 3) | 0;
  if (f === prevFace) return false;
  if (prevFace >= 0 && OPP[f] === prevFace && f < prevFace) return false;
  return true;
}

// Phase 1 DFS: collect up to perLevel solutions that reach G1 at depth <= maxDepth.
// Returns true when the search should stop (budget spent or enough solutions).
function dfs1(tw, fl, sl, depth, maxDepth, prevFace, path, out, b) {
  if (b.nodes >= b.limit) return true;
  b.nodes++;
  if (tw === 0 && fl === 0 && sl === 0) {
    if (depth > 0) { out.push(path.slice()); return out.length >= b.perLevel; }
    return false; // depth 0: already in G1, nothing to collect here
  }
  if (depth === maxDepth) return false;
  if (h1(tw, fl, sl) > maxDepth - depth) return false;
  for (const m of ORDER) {
    if (!allowed(m, prevFace)) continue;
    path.push(m);
    const stop = dfs1(twistMove[tw * 18 + m], flipMove[fl * 18 + m], sliceMove[sl * 18 + m], depth + 1, maxDepth, (m / 3) | 0, path, out, b);
    path.pop();
    if (stop) return true;
  }
  return false;
}

// Phase 2 DFS (fixed max depth): first solution found, or null. b is the global
// budget, b2 the per-attempt budget: one hard G1 state must not starve the rest.
function dfs2(cp, ep, sp, depth, maxDepth, prevFace, path, b, b2) {
  if (b.nodes >= b.limit || b2.nodes >= b2.limit) return null;
  b.nodes++; b2.nodes++;
  if (cp === 0 && ep === 0 && sp === 0) return path.slice();
  if (depth === maxDepth) return null;
  if (h2(cp, ep, sp) > maxDepth - depth) return null;
  for (let mi = 0; mi < 10; mi++) {
    const m = P2[mi];
    if (!allowed(m, prevFace)) continue;
    path.push(m);
    const r = dfs2(cornerMove[cp * 10 + mi], edgeMove[ep * 10 + mi], slicePermMove[sp * 10 + mi], depth + 1, maxDepth, (m / 3) | 0, path, b, b2);
    path.pop();
    if (r) return r;
    if (b.nodes >= b.limit || b2.nodes >= b2.limit) return null;
  }
  return null;
}

function solveDepth(cube, maxTotal, nodeLimit) {
  const start = coordsOf(cube);
  const b = { nodes: 0, limit: nodeLimit, perLevel: 500 };
  let best = null, bestLen = 99;
  const p1min = h1(start.tw, start.fl, start.sl);
  const seen = new Set();
  for (let d1 = p1min; d1 <= 12; d1++) {
    if (b.nodes >= b.limit) break;
    if (d1 >= bestLen) break;
    if (bestLen <= 18) break; // already excellent; save time for the other cubes
    const sols = [];
    dfs1(start.tw, start.fl, start.sl, 0, d1, -1, [], sols, b);
    for (const s1 of sols) {
      if (b.nodes >= b.limit) break;
      const key = s1.join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      const g1 = clone(cube);
      applyMoves(g1, s1);
      const c2 = coordsOf(g1);
      const p2min = h2(c2.cp, c2.ep, c2.sp);
      if (d1 + p2min >= bestLen) continue;
      const maxD2 = Math.min(maxTotal - d1, bestLen - 1 - d1);
      if (maxD2 < p2min) continue;
      const lastFace = s1.length ? (s1[s1.length - 1] / 3) | 0 : -1;
      let s2 = null;
      const b2 = { nodes: 0, limit: 200000 }; // per phase-1 solution: move on if this G1 state is hard
      for (let d2 = p2min; d2 <= maxD2; d2++) {
        if (b.nodes >= b.limit || b2.nodes >= b2.limit) break;
        s2 = dfs2(c2.cp, c2.ep, c2.sp, 0, d2, lastFace, [], b, b2);
        if (s2) break;
      }
      if (s2) {
        const total = d1 + s2.length;
        if (total < bestLen) { best = s1.concat(s2); bestLen = total; }
      }
    }
  }
  return best;
}

export function solveCube(cube) {
  let best = solveDepth(cube, 22, 5000000);
  if (!best) best = solveDepth(cube, 24, 2000000);
  if (!best) return null;
  const check = clone(cube);
  applyMoves(check, best);
  if (!isSolved(check)) return null; // safety net: never return a wrong sequence
  return best;
}
export function formatSolution(moves) {
  return moves.map((m) => MOVE_NAMES[m]).join(' ');
}
