// cards.js — card pool for Cinder Sigil. Data-driven effects; combat.js interprets them.
// Effect kinds: damage, damageAll, ward, scorch, scorchAll, dim, exposed, exposedAll,
// draw, energy, heal, power, damageIfScorched, wardPerScorch.
// Statuses: Scorch (burns at enemy turn start, then -1), Dim (deals 25% less),
// Exposed (takes 50% more), Ward (absorbs damage).

function fxText(effects) {
  const parts = [];
  for (const e of effects) {
    if (e.k === 'damage') parts.push(`Deal ${e.v}${e.hits && e.hits > 1 ? ` x${e.hits}` : ''} damage.`);
    else if (e.k === 'damageAll') parts.push(`Deal ${e.v} damage to ALL enemies.`);
    else if (e.k === 'damageIfScorched') parts.push(`Deal ${e.v} damage. If the target has Scorch, deal ${e.bonus} more.`);
    else if (e.k === 'ward') parts.push(`Gain ${e.v} Ward.`);
    else if (e.k === 'scorch') parts.push(`Apply ${e.v} Scorch.`);
    else if (e.k === 'scorchAll') parts.push(`Apply ${e.v} Scorch to ALL enemies.`);
    else if (e.k === 'dim') parts.push(`Apply ${e.v} Dim.`);
    else if (e.k === 'exposed') parts.push(`Apply ${e.v} Exposed.`);
    else if (e.k === 'exposedAll') parts.push(`Apply ${e.v} Exposed to ALL enemies.`);
    else if (e.k === 'draw') parts.push(`Draw ${e.v} card${e.v > 1 ? 's' : ''}.`);
    else if (e.k === 'energy') parts.push(`Gain ${e.v} Energy.`);
    else if (e.k === 'heal') parts.push(`Heal ${e.v} HP.`);
    else if (e.k === 'power') parts.push(e.desc);
    else if (e.k === 'wardPerScorch') parts.push(`Gain ${e.v} Ward for each Scorch on ALL enemies.`);
  }
  return parts.join(' ');
}

const RAW = [
  // id, name, cost, type, rarity, target, effects, upgradedEffects, flags, flavor
  ['ember-jab', 'Ember Jab', 1, 'attack', 'starter', 'enemy', [{ k: 'damage', v: 6 }], [{ k: 'damage', v: 9 }], {}, 'A lantern swung low.'],
  ['lantern-ward', 'Lantern Ward', 1, 'skill', 'starter', 'none', [{ k: 'ward', v: 5 }], [{ k: 'ward', v: 8 }], {}, 'Light held between you and the dark.'],
  ['kindle', 'Kindle', 1, 'skill', 'starter', 'enemy', [{ k: 'scorch', v: 3 }], [{ k: 'scorch', v: 5 }], {}, 'It only needs a spark.'],
  ['twin-sparks', 'Twin Sparks', 1, 'attack', 'common', 'enemy', [{ k: 'damage', v: 4, hits: 2 }], [{ k: 'damage', v: 6, hits: 2 }], {}, 'Two small fires, twice as rude.'],
  ['soot-dart', 'Soot Dart', 0, 'attack', 'common', 'enemy', [{ k: 'damage', v: 3 }, { k: 'scorch', v: 2 }], [{ k: 'damage', v: 5 }, { k: 'scorch', v: 3 }], {}, 'Thrown from a cold hearth.'],
  ['bellows-breath', 'Bellows Breath', 1, 'attack', 'common', 'enemy', [{ k: 'damage', v: 4 }, { k: 'draw', v: 1 }], [{ k: 'damage', v: 7 }, { k: 'draw', v: 1 }], {}, 'Breathe in. Burn brighter.'],
  ['ashen-step', 'Ashen Step', 0, 'skill', 'common', 'none', [{ k: 'draw', v: 1 }, { k: 'ward', v: 2 }], [{ k: 'draw', v: 2 }, { k: 'ward', v: 3 }], {}, 'Move where the ash already fell.'],
  ['swift-toll', 'Swift Toll', 0, 'attack', 'common', 'enemy', [{ k: 'damage', v: 4 }], [{ k: 'damage', v: 7 }], {}, 'One quick note.'],
  ['wax-seal', 'Wax Seal', 1, 'skill', 'common', 'none', [{ k: 'ward', v: 7 }], [{ k: 'ward', v: 11 }], { retain: true }, 'Sealed against the flood.'],
  ['stoke', 'Stoke', 0, 'skill', 'common', 'none', [{ k: 'energy', v: 1 }], [{ k: 'energy', v: 2 }], { exhaust: true }, 'Feed the flame, briefly.'],
  ['dimming-veil', 'Dimming Veil', 1, 'skill', 'common', 'enemy', [{ k: 'dim', v: 2 }], [{ k: 'dim', v: 3 }], {}, 'Their light gutters.'],
  ['bell-crack', 'Bell Crack', 1, 'skill', 'common', 'enemy', [{ k: 'exposed', v: 2 }], [{ k: 'exposed', v: 3 }], {}, 'Find the flaw in the bronze.'],
  ['cracked-bell', 'Cracked Bell', 2, 'attack', 'common', 'enemy', [{ k: 'damage', v: 12 }, { k: 'exposed', v: 1 }], [{ k: 'damage', v: 16 }, { k: 'exposed', v: 2 }], {}, 'It rings wrong, and that helps.'],
  ['tolling-strike', 'Tolling Strike', 1, 'attack', 'common', 'enemy', [{ k: 'damageIfScorched', v: 7, bonus: 5 }], [{ k: 'damageIfScorched', v: 10, bonus: 7 }], {}, 'Strike where it already burns.'],
  ['iron-clapper', 'Iron Clapper', 1, 'attack', 'common', 'enemy', [{ k: 'damage', v: 8 }, { k: 'ward', v: 3 }], [{ k: 'damage', v: 11 }, { k: 'ward', v: 5 }], {}, 'Hit hard. Stand firm.'],
  ['heavy-toll', 'Heavy Toll', 2, 'attack', 'common', 'enemy', [{ k: 'damage', v: 16 }], [{ k: 'damage', v: 22 }], {}, 'The tower answers.'],
  ['cinder-flurry', 'Cinder Flurry', 2, 'attack', 'uncommon', 'enemy', [{ k: 'damage', v: 3, hits: 3 }], [{ k: 'damage', v: 5, hits: 3 }], {}, 'A storm of small coals.'],
  ['pyre-lance', 'Pyre Lance', 2, 'attack', 'uncommon', 'enemy', [{ k: 'damage', v: 10 }, { k: 'scorch', v: 4 }], [{ k: 'damage', v: 14 }, { k: 'scorch', v: 6 }], {}, 'A spear made of last winter.'],
  ['floodgate', 'Floodgate', 2, 'skill', 'uncommon', 'none', [{ k: 'ward', v: 12 }, { k: 'draw', v: 1 }], [{ k: 'ward', v: 16 }, { k: 'draw', v: 2 }], {}, 'Hold back the whole river.'],
  ['tide-sigil', 'Tide Sigil', 1, 'skill', 'uncommon', 'none', [{ k: 'ward', v: 6 }, { k: 'scorchAll', v: 1 }], [{ k: 'ward', v: 9 }, { k: 'scorchAll', v: 2 }], {}, 'Water remembers fire.'],
  ['ashen-aegis', 'Ashen Aegis', 1, 'skill', 'uncommon', 'none', [{ k: 'wardPerScorch', v: 2 }], [{ k: 'wardPerScorch', v: 3 }], {}, 'Their burning shields you.'],
  ['scorch-sigil', 'Scorch Sigil', 1, 'power', 'uncommon', 'none', [{ k: 'power', id: 'cinderAura', v: 1, desc: 'At the start of your turn, apply 1 Scorch to ALL enemies.' }], [{ k: 'power', id: 'cinderAura', v: 2, desc: 'At the start of your turn, apply 2 Scorch to ALL enemies.' }], {}, 'A mark that keeps smouldering.'],
  ['ember-shroud', 'Ember Shroud', 1, 'power', 'uncommon', 'none', [{ k: 'power', id: 'wardEngine', v: 3, desc: 'At the start of your turn, gain 3 Ward.' }], [{ k: 'power', id: 'wardEngine', v: 5, desc: 'At the start of your turn, gain 5 Ward.' }], {}, 'Warmth, worn as armour.'],
  ['listeners-ear', "Listener's Ear", 1, 'power', 'uncommon', 'none', [{ k: 'power', id: 'drawEngine', v: 1, desc: 'At the start of your turn, draw 1 extra card.' }], [{ k: 'power', id: 'drawEngine', v: 1, desc: 'At the start of your turn, draw 1 extra card. (Costs 0.)' }], {}, 'Hear the next toll coming.'],
  ['lantern-heart', 'Lantern Heart', 2, 'power', 'uncommon', 'none', [{ k: 'power', id: 'energyEngine', v: 1, desc: 'At the start of your turn, gain 1 Energy.' }], [{ k: 'power', id: 'energyEngine', v: 1, desc: 'At the start of your turn, gain 1 Energy. (Costs 1.)' }], {}, 'It beats. It burns.'],
  ['clapper-rhythm', 'Clapper Rhythm', 1, 'power', 'uncommon', 'none', [{ k: 'power', id: 'damageUp', v: 2, desc: 'Your attacks deal 2 more damage.' }], [{ k: 'power', id: 'damageUp', v: 3, desc: 'Your attacks deal 3 more damage.' }], {}, 'Find the beat. Keep it.'],
  ['ninth-toll', 'Ninth Toll', 3, 'attack', 'rare', 'all', [{ k: 'damageAll', v: 18 }, { k: 'exposedAll', v: 2 }], [{ k: 'damageAll', v: 26 }, { k: 'exposedAll', v: 3 }], {}, 'The bell that ends the flood.'],
  ['mothers-echo', "Mother's Echo", 1, 'skill', 'rare', 'none', [{ k: 'draw', v: 3 }, { k: 'energy', v: 1 }], [{ k: 'draw', v: 3 }, { k: 'energy', v: 2 }], { exhaust: true }, 'Her voice, borrowed.'],
  ['flood-requiem', 'Flood Requiem', 2, 'attack', 'rare', 'all', [{ k: 'damageAll', v: 12 }, { k: 'scorchAll', v: 3 }], [{ k: 'damageAll', v: 16 }, { k: 'scorchAll', v: 5 }], {}, 'A song for drowned bells.'],
  ['everburning-wick', 'Everburning Wick', 2, 'power', 'rare', 'none', [{ k: 'power', id: 'damageUp', v: 2, desc: 'Your attacks deal 2 more damage.' }, { k: 'power', id: 'drawEngine', v: 1, desc: 'Draw 1 extra card each turn.' }], [{ k: 'power', id: 'damageUp', v: 3, desc: 'Your attacks deal 3 more damage.' }, { k: 'power', id: 'drawEngine', v: 1, desc: 'Draw 1 extra card each turn.' }], {}, 'It has never once gone out.'],
];

export const CARDS = {};
for (const [id, name, cost, type, rarity, target, effects, upEffects, flags, flavor] of RAW) {
  let upCost = cost;
  if (id === 'listeners-ear') upCost = 0;
  if (id === 'lantern-heart') upCost = 1;
  CARDS[id] = {
    id, name, cost, type, rarity, target, effects, flavor,
    exhaust: !!flags.exhaust, retain: !!flags.retain,
    text: fxText(effects) + (flags.exhaust ? ' Exhaust.' : '') + (flags.retain ? ' Retain.' : ''),
    upgraded: {
      name: name + '+', cost: upCost, effects: upEffects,
      text: fxText(upEffects) + (flags.exhaust ? ' Exhaust.' : '') + (flags.retain ? ' Retain.' : ''),
    },
  };
}

export function getCard(id, upgraded) {
  const base = CARDS[id];
  if (!base) throw new Error('unknown card ' + id);
  if (!upgraded) return { ...base, upgradedFlag: false };
  return { ...base, name: base.upgraded.name, cost: base.upgraded.cost, effects: base.upgraded.effects, text: base.upgraded.text, upgradedFlag: true };
}

export const STARTER_DECK = [
  'ember-jab', 'ember-jab', 'ember-jab', 'ember-jab', 'ember-jab',
  'lantern-ward', 'lantern-ward', 'lantern-ward', 'lantern-ward',
  'kindle',
];

export function rewardPool() {
  return Object.values(CARDS).filter((c) => c.rarity !== 'starter');
}

export function rollRewardCards(rng, count) {
  const pool = rewardPool();
  const picks = [];
  const used = new Set();
  let guard = 0;
  while (picks.length < count && guard++ < 200) {
    const roll = rng();
    let rarity = 'common';
    if (roll > 0.90) rarity = 'rare';
    else if (roll > 0.55) rarity = 'uncommon';
    const options = pool.filter((c) => c.rarity === rarity && !used.has(c.id));
    if (!options.length) continue;
    const card = rng.pick(options);
    used.add(card.id);
    picks.push(card.id);
  }
  return picks;
}
