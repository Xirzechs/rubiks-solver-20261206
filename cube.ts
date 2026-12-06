// Cube model: cubie representation, Kociemba facelet order (U,R,F,D,L,B).
// Corners URF UFL ULB UBR DFR DLF DBL DRB (0..7); edges UR UF UL UB DR DF DL DB
// FR FL BL BR (0..11). A move is face*3 + power (0 = 90 deg, 1 = 180, 2 = 270).
export const FACES = 'URFDLB';
export const MOVE_NAMES = [];
for (let f = 0; f < 6; f++) for (let p = 0; p < 3; p++) MOVE_NAMES.push(FACES[f] + (p === 0 ? '' : p === 1 ? '2' : "'"));

// Quarter turns as cubie permutations: for each position `to`, which cubie moves
// there, and the orientation added at `to`. (Standard Kociemba tables.)
export const BASIC = [
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
];

const CORNER_FACELET = [[8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11], [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51]];
const EDGE_FACELET = [[5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25], [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14]];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
const CORNER_MAP = new Map(CORNER_COLOR.map((c, i) => [[...c].sort().join(''), i]));
const EDGE_MAP = new Map(EDGE_COLOR.map((c, i) => [[...c].sort().join(''), i]));

export function solved() {
  return { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
}
export function clone(c) {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}
export function fromFacelets(s) {
  const c = solved();
  for (let i = 0; i < 8; i++) {
    const f = CORNER_FACELET[i];
    const cols = [s[f[0]], s[f[1]], s[f[2]]];
    c.cp[i] = CORNER_MAP.get([...cols].sort().join(''));
    c.co[i] = (cols[0] === 'U' || cols[0] === 'D') ? 0 : (cols[1] === 'U' || cols[1] === 'D' ? 1 : 2);
  }
  for (let i = 0; i < 12; i++) {
    const f = EDGE_FACELET[i];
    const cols = [s[f[0]], s[f[1]]];
    c.ep[i] = EDGE_MAP.get([...cols].sort().join(''));
    c.eo[i] = cols[0] === EDGE_COLOR[c.ep[i]][0] ? 0 : 1;
  }
  return c;
}
export function toFacelets(c) {
  const out = new Array(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + c.co[i]) % 3]] = CORNER_COLOR[c.cp[i]][n];
  for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + c.eo[i]) % 2]] = EDGE_COLOR[c.ep[i]][n];
  return out.join('');
}
export function isSolved(c) {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}
function applyBasic(c, b) {
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) { const f = b.cp[i]; cp[i] = c.cp[f]; co[i] = (c.co[f] + b.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { const f = b.ep[i]; ep[i] = c.ep[f]; eo[i] = (c.eo[f] + b.eo[i]) % 2; }
  c.cp = cp; c.co = co; c.ep = ep; c.eo = eo;
}
export function applyMove(c, m) {
  const b = BASIC[(m / 3) | 0];
  for (let k = 0, n = (m % 3) + 1; k < n; k++) applyBasic(c, b);
}
export function applyMoves(c, moves) {
  for (const m of moves) applyMove(c, m);
  return c;
}
