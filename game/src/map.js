// map.js — the flooded bell-tower: 14 climbable rows plus the Ninth Bell at row 15.
import { makeRng } from './random.js';

export const ROWS = 14;
export const BOSS_ROW = 15;

export function actName(row) {
  if (row <= 5) return 'Act I — The Drowned Nave';
  if (row <= 10) return 'Act II — The Choir Stairs';
  if (row <= 14) return 'Act III — The Bell Loft';
  return 'The Ninth Bell';
}

function nodeType(row, rng, isFirstRow) {
  if (isFirstRow) return 'battle';
  const r = rng();
  if (row >= 4 && r < 0.12) return 'elite';
  if (r < 0.52) return 'battle';
  if (r < 0.62) return 'event';
  if (r < 0.72) return 'shop';
  if (r < 0.84) return 'rest';
  if (r < 0.90) return 'treasure';
  return 'battle';
}

export function generateMap(seed) {
  const rng = makeRng((seed ^ 0x9e3779b9) >>> 0);
  const rows = [];
  let uid = 0;
  for (let row = 1; row <= ROWS; row++) {
    const count = rng.int(3, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({ id: 'n' + (uid++), row, col: i, type: nodeType(row, rng, row === 1), next: [], visited: false });
    }
    rows.push(nodes);
  }
  // Guarantee a rest before the boss and at least one shop mid-tower.
  const row14 = rows[13];
  row14[rng.int(0, row14.length - 1)].type = 'rest';
  const midRow = rows[6];
  if (!rows.flat().some((n) => n.type === 'shop')) midRow[0].type = 'shop';
  // Elites: ensure at least two exist from row 4 on.
  const elites = rows.flat().filter((n) => n.type === 'elite');
  if (elites.length < 2) { rows[7][0].type = 'elite'; rows[10][1 % rows[10].length].type = 'elite'; }
  // Edges: each node links to 1-2 nodes in the next row; ensure every next node is reachable.
  for (let r = 0; r < ROWS - 1; r++) {
    const cur = rows[r]; const nxt = rows[r + 1];
    for (const node of cur) {
      const targets = new Set();
      const base = Math.round((node.col / Math.max(1, cur.length - 1)) * (nxt.length - 1));
      targets.add(base);
      if (rng.chance(0.55)) targets.add(Math.min(nxt.length - 1, Math.max(0, base + (rng.chance(0.5) ? 1 : -1))));
      node.next = [...targets].map((i) => nxt[i].id);
    }
    for (const n of nxt) {
      if (!cur.some((c) => c.next.includes(n.id))) {
        const nearest = cur[Math.min(cur.length - 1, Math.round((n.col / Math.max(1, nxt.length - 1)) * (cur.length - 1)))];
        if (!nearest.next.includes(n.id)) nearest.next.push(n.id);
      }
    }
  }
  const boss = { id: 'boss', row: BOSS_ROW, col: 0, type: 'boss', next: [], visited: false };
  for (const node of rows[ROWS - 1]) node.next = ['boss'];
  const byId = {};
  for (const n of rows.flat()) byId[n.id] = n;
  byId.boss = boss;
  return { rows, boss, byId, seed };
}

export function reachableFrom(map, currentId) {
  if (!currentId) return map.rows[0].map((n) => n.id);
  const cur = map.byId[currentId];
  return cur ? cur.next.slice() : [];
}

export function allReachableToBoss(map) {
  // Reverse BFS from boss: every node must have a path to the boss.
  const prev = {};
  for (const n of Object.values(map.byId)) for (const nx of n.next) (prev[nx] = prev[nx] || []).push(n.id);
  const seen = new Set(['boss']);
  const queue = ['boss'];
  while (queue.length) {
    const id = queue.shift();
    for (const p of prev[id] || []) if (!seen.has(p)) { seen.add(p); queue.push(p); }
  }
  return Object.keys(map.byId).every((id) => seen.has(id));
}
