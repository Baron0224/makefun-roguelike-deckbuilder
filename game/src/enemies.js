// enemies.js — foes of the flooded bell-tower. Intents are chosen at turn start and shown.
// Intent kinds: attack (v damage, hits), ward (gain Ward), buff (gain Strength),
// debuff (apply Dim or Exposed to the player), mixed (attack + debuff).

export const ENEMIES = {
  'drowned-acolyte': { id: 'drowned-acolyte', name: 'Drowned Acolyte', art: 'acolyte', hp: 30, hpPerFloor: 1.1, dmg: 6, dmgPerFloor: 0.25, tier: 'normal',
    moves: [{ k: 'attack', w: 6 }, { k: 'attack2', w: 2 }, { k: 'ward', w: 2 }] },
  'cinder-hound': { id: 'cinder-hound', name: 'Cinder Hound', art: 'hound', hp: 26, hpPerFloor: 0.9, dmg: 5, dmgPerFloor: 0.22, tier: 'normal',
    moves: [{ k: 'attack2', w: 5 }, { k: 'attack', w: 4 }, { k: 'buff', w: 1 }] },
  'bell-wraith': { id: 'bell-wraith', name: 'Bell Wraith', art: 'wraith', hp: 34, hpPerFloor: 1.2, dmg: 7, dmgPerFloor: 0.25, tier: 'normal',
    moves: [{ k: 'attack', w: 5 }, { k: 'debuff', w: 3 }, { k: 'ward', w: 2 }] },
  'choir-shade': { id: 'choir-shade', name: 'Choir Shade', art: 'shade', hp: 30, hpPerFloor: 1.0, dmg: 6, dmgPerFloor: 0.22, tier: 'normal',
    moves: [{ k: 'debuff', w: 4 }, { k: 'attack', w: 4 }, { k: 'buff', w: 2 }] },
  'lantern-thief': { id: 'lantern-thief', name: 'Lantern Thief', art: 'thief', hp: 28, hpPerFloor: 0.9, dmg: 6, dmgPerFloor: 0.22, tier: 'normal',
    moves: [{ k: 'attack', w: 6 }, { k: 'mixed', w: 2 }, { k: 'ward', w: 2 }] },
  'tollkeeper': { id: 'tollkeeper', name: 'Tollkeeper', art: 'tollkeeper', hp: 44, hpPerFloor: 1.4, dmg: 8, dmgPerFloor: 0.28, tier: 'normal',
    moves: [{ k: 'attack', w: 5 }, { k: 'ward', w: 3 }, { k: 'buff', w: 2 }] },
  'flood-knight': { id: 'flood-knight', name: 'Flood Knight', art: 'knight', hp: 52, hpPerFloor: 1.6, dmg: 9, dmgPerFloor: 0.28, tier: 'normal',
    moves: [{ k: 'attack', w: 6 }, { k: 'ward', w: 2 }, { k: 'attack2', w: 2 }] },
  'wax-golem': { id: 'wax-golem', name: 'Wax Golem', art: 'golem', hp: 58, hpPerFloor: 1.8, dmg: 10, dmgPerFloor: 0.3, tier: 'normal',
    moves: [{ k: 'attack', w: 5 }, { k: 'ward', w: 3 }, { k: 'buff', w: 2 }] },
  'rust-captain': { id: 'rust-captain', name: 'Rust Captain', art: 'captain', hp: 50, hpPerFloor: 1.5, dmg: 9, dmgPerFloor: 0.28, tier: 'normal',
    moves: [{ k: 'attack', w: 5 }, { k: 'mixed', w: 3 }, { k: 'buff', w: 2 }] },
  'bell-warden': { id: 'bell-warden', name: 'Bell Warden', art: 'warden', hp: 92, hpPerFloor: 2.0, dmg: 11, dmgPerFloor: 0.32, tier: 'elite',
    moves: [{ k: 'attack', w: 5 }, { k: 'attack2', w: 2 }, { k: 'ward', w: 2 }, { k: 'buff', w: 1 }] },
  'flood-champion': { id: 'flood-champion', name: 'Flood Champion', art: 'champion', hp: 106, hpPerFloor: 2.2, dmg: 12, dmgPerFloor: 0.32, tier: 'elite',
    moves: [{ k: 'attack', w: 5 }, { k: 'mixed', w: 2 }, { k: 'ward', w: 2 }, { k: 'buff', w: 1 }] },
  'mother-of-bells': { id: 'mother-of-bells', name: 'Mother of Bells', art: 'mother', hp: 168, hpPerFloor: 0, dmg: 13, dmgPerFloor: 0, tier: 'boss',
    moves: [{ k: 'attack', w: 4 }, { k: 'attack2', w: 2 }, { k: 'debuff', w: 2 }, { k: 'buff', w: 1 }, { k: 'ward', w: 1 }] },
};

export function spawnEnemy(id, floor, rng) {
  const t = ENEMIES[id];
  if (!t) throw new Error('unknown enemy ' + id);
  const hp = Math.round(t.hp + t.hpPerFloor * Math.max(0, floor - 1) + rng.int(-2, 3));
  return {
    id: t.id, name: t.name, art: t.art, tier: t.tier,
    hp, maxHp: hp, ward: 0, scorch: 0, dim: 0, exposed: 0, strength: 0,
    baseDmg: t.dmg + t.dmgPerFloor * Math.max(0, floor - 1),
    intent: null, alive: true, flash: 0,
  };
}

export function chooseIntent(enemy, rng, turn) {
  const t = ENEMIES[enemy.id];
  let kind = rng.weighted(t.moves.map((m) => ({ v: m.k, w: m.w })));
  // Boss pattern: every 4th turn she tolls hard.
  if (enemy.tier === 'boss' && turn > 0 && turn % 4 === 0) kind = 'attack2';
  const dmg = Math.max(1, Math.round(enemy.baseDmg + enemy.strength));
  if (kind === 'attack') return { k: 'attack', v: dmg, hits: 1, label: `Attack ${dmg}` };
  if (kind === 'attack2') { const per = Math.max(1, Math.round(dmg * 0.65)); return { k: 'attack', v: per, hits: 2, label: `Attack ${per} x2` }; }
  if (kind === 'ward') { const v = Math.round(8 + enemy.baseDmg * 0.5); return { k: 'ward', v, hits: 0, label: `Ward ${v}` }; }
  if (kind === 'buff') return { k: 'buff', v: 2, hits: 0, label: 'Strength +2' };
  if (kind === 'debuff') {
    const which = rng.chance(0.5) ? 'exposed' : 'dim';
    return { k: 'debuff', v: 2, hits: 0, debuff: which, label: which === 'exposed' ? 'Exposed 2' : 'Dim 2' };
  }
  // mixed
  const per = Math.max(1, Math.round(dmg * 0.7));
  return { k: 'mixed', v: per, hits: 1, debuff: 'exposed', label: `Attack ${per} + Exposed` };
}

export function encounterForFloor(floor, rng, kind) {
  if (kind === 'boss') return ['mother-of-bells'];
  if (kind === 'elite') return [rng.pick(['bell-warden', 'flood-champion'])];
  const early = ['drowned-acolyte', 'cinder-hound', 'bell-wraith', 'choir-shade', 'lantern-thief'];
  const mid = ['bell-wraith', 'choir-shade', 'tollkeeper', 'flood-knight', 'lantern-thief', 'cinder-hound'];
  const late = ['tollkeeper', 'flood-knight', 'wax-golem', 'rust-captain', 'bell-wraith', 'choir-shade'];
  const pool = floor <= 4 ? early : floor <= 9 ? mid : late;
  const count = floor <= 2 ? 1 : (rng.chance(floor <= 6 ? 0.38 : 0.5) ? 2 : 1);
  const out = [];
  for (let i = 0; i < count; i++) out.push(rng.pick(pool));
  return out;
}
