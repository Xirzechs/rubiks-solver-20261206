// Kociemba coordinates, move tables and pruning tables (built at startup by BFS).
import { BASIC, applyMove, solved } from './cube.ts';

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040, 40320];
export function binom(n, k) { if (k < 0 || k > n) return 0; let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; }
function permRank(p) { let r = 0; for (let i = 0; i < p.length; i++) { let k = 0; for (let j = i + 1; j < p.length; j++) if (p[j] < p[i]) k++; r += k * FACT[p.length - 1 - i]; } return r; }
function permFromRank(rank, n) { const a = []; for (let i = 0; i < n; i++) a.push(i); const p = new Array(n); for (let i = 0; i < n; i++) { const f = FACT[n - 1 - i]; const ix = (rank / f) | 0; rank %= f; p[i] = a.splice(ix, 1)[0]; } return p; }

// --- coordinate extraction from a cubie ---
export function twistOf(c) { let t = 0; for (let i = 0; i < 7; i++) t = t * 3 + c.co[i]; return t; }
export function flipOf(c) { let f = 0; for (let i = 0; i < 11; i++) f = f * 2 + c.eo[i]; return f; }
export function sliceOf(c) { const p = []; for (let e = 8; e < 12; e++) for (let i = 0; i < 12; i++) if (c.ep[i] === e) { p.push(i); break; } p.sort((a, b) => a - b); return binom(11 - p[3], 1) + binom(11 - p[2], 2) + binom(11 - p[1], 3) + binom(11 - p[0], 4); }
export function cornerPermOf(c) { return permRank(c.cp); }
export function edgePermOf(c) { return permRank(c.ep.slice(0, 8)); }
export function slicePermOf(c) { return permRank([c.ep[8] - 8, c.ep[9] - 8, c.ep[10] - 8, c.ep[11] - 8]); }
export function coordsOf(c) { return { tw: twistOf(c), fl: flipOf(c), sl: sliceOf(c), cp: cornerPermOf(c), ep: edgePermOf(c), sp: slicePermOf(c) }; }

// --- representative cubies for each coordinate value ---
function twistRep(t) { const c = solved(); let v = t, s = 0; for (let i = 6; i >= 0; i--) { c.co[i] = v % 3; s += c.co[i]; v = (v / 3) | 0; } c.co[7] = (3 - (s % 3)) % 3; return c; }
function flipRep(f) { const c = solved(); let v = f, s = 0; for (let i = 10; i >= 0; i--) { c.eo[i] = v % 2; s += c.eo[i]; v = (v / 2) | 0; } c.eo[11] = s % 2; return c; }
const SUBSETS = new Array(495);
for (let a = 0; a <= 8; a++) for (let b = a + 1; b <= 9; b++) for (let cc = b + 1; cc <= 10; cc++) for (let d = cc + 1; d <= 11; d++) {
  SUBSETS[binom(11 - d, 1) + binom(11 - cc, 2) + binom(11 - b, 3) + binom(11 - a, 4)] = [a, b, cc, d];
}
function sliceRep(s) { const c = solved(); const pos = SUBSETS[s]; const rest = []; for (let i = 0; i < 12; i++) if (!pos.includes(i)) rest.push(i); for (let i = 0; i < 4; i++) c.ep[pos[i]] = 8 + i; for (let i = 0; i < 8; i++) c.ep[rest[i]] = i; return c; }
function cornerRep(p) { const c = solved(); c.cp = permFromRank(p, 8); return c; }
function edgeRep(p) { const c = solved(); const q = permFromRank(p, 8); for (let i = 0; i < 8; i++) c.ep[i] = q[i]; return c; }
function slicePermRep(p) { const c = solved(); const q = permFromRank(p, 4); for (let i = 0; i < 4; i++) c.ep[8 + i] = q[i] + 8; return c; }

// --- move tables (flat, row-major: [coord * nMoves + move]) ---
export const ALL18 = []; for (let m = 0; m < 18; m++) ALL18.push(m);
export const P2 = [0, 1, 2, 9, 10, 11, 4, 13, 7, 16]; // U D quarter turns + R2 L2 F2 B2
function buildMoveTable(size, moves, rep, read) {
  const T = new Int32Array(size * moves.length);
  for (let v = 0; v < size; v++) {
    const base = rep(v);
    for (let mi = 0; mi < moves.length; mi++) {
      const c = { cp: base.cp.slice(), co: base.co.slice(), ep: base.ep.slice(), eo: base.eo.slice() };
      applyMove(c, moves[mi]);
      T[v * moves.length + mi] = read(c);
    }
  }
  return T;
}
export const twistMove = buildMoveTable(2187, ALL18, twistRep, twistOf);
export const flipMove = buildMoveTable(2048, ALL18, flipRep, flipOf);
export const sliceMove = buildMoveTable(495, ALL18, sliceRep, sliceOf);
export const cornerMove = buildMoveTable(40320, P2, cornerRep, cornerPermOf);
export const edgeMove = buildMoveTable(40320, P2, edgeRep, edgePermOf);
export const slicePermMove = buildMoveTable(24, P2, slicePermRep, slicePermOf);

// --- pruning tables by BFS (Int8Array, -1 = unvisited) ---
function bfs1(size, move, nMoves) {
  const pr = new Int8Array(size).fill(-1); pr[0] = 0;
  const q = new Int32Array(size); let h = 0, t = 0; q[t++] = 0;
  while (h < t) { const cur = q[h++], d = pr[cur]; for (let m = 0; m < nMoves; m++) { const nx = move[cur * nMoves + m]; if (pr[nx] < 0) { pr[nx] = d + 1; q[t++] = nx; } } }
  return pr;
}
function bfs2(sizeA, sizeB, moveA, moveB, nMoves) {
  const N = sizeA * sizeB, pr = new Int8Array(N).fill(-1); pr[0] = 0;
  const q = new Int32Array(N); let h = 0, t = 0; q[t++] = 0;
  while (h < t) {
    const cur = q[h++], d = pr[cur], a = (cur / sizeB) | 0, b = cur % sizeB, ba = a * nMoves, bb = b * nMoves;
    for (let m = 0; m < nMoves; m++) { const nx = moveA[ba + m] * sizeB + moveB[bb + m]; if (pr[nx] < 0) { pr[nx] = d + 1; q[t++] = nx; } }
  }
  return pr;
}
export const twistPrun = bfs1(2187, twistMove, 18);
export const flipPrun = bfs1(2048, flipMove, 18);
export const slicePrun = bfs1(495, sliceMove, 18);
export const sliceTwistPrun = bfs2(495, 2187, sliceMove, twistMove, 18);
export const sliceFlipPrun = bfs2(495, 2048, sliceMove, flipMove, 18);
export const cornerPrun = bfs1(40320, cornerMove, 10);
export const edgePrun = bfs1(40320, edgeMove, 10);
export const slicePermPrun = bfs1(24, slicePermMove, 10);
// Combined phase-2 tables: solving corner/edge perm TOGETHER with slice perm.
// These dominate the single tables and make h2 far stronger (phase 2 is the
// bottleneck: a weak h2 makes IDA* burn the whole node budget on one G1 state).
export const cornerSlicePrun = bfs2(40320, 24, cornerMove, slicePermMove, 10);
export const edgeSlicePrun = bfs2(40320, 24, edgeMove, slicePermMove, 10);

// --- heuristics ---
export function h1(tw, fl, sl) { const a = sliceTwistPrun[sl * 2187 + tw], b = sliceFlipPrun[sl * 2048 + fl]; return a > b ? a : b; }
export function h2(cp, ep, sp) { const a = cornerSlicePrun[cp * 24 + sp], b = edgeSlicePrun[ep * 24 + sp]; return a > b ? a : b; }
