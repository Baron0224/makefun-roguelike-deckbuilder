// combat.js — pure combat logic (no DOM). Returns event lists the renderer animates.
// Turn flow: player turn (play cards) -> End Turn -> Scorch ticks -> enemy intents ->
// statuses tick down -> next player turn (Ward fades, draw 5, energy refills, powers fire).
import { getCard } from './cards.js';
import { chooseIntent, spawnEnemy } from './enemies.js';
import { hasRelic } from './relics.js';

let instanceSeq = 0;
export function makeInstance(cardId, upgraded) {
  return { uid: 'c' + (++instanceSeq), cardId, upgraded: !!upgraded };
}
export function cardOf(inst) { return getCard(inst.cardId, inst.upgraded); }

export function createCombat(opts) {
  const { deck, enemyIds, floor, rng, playerHp, playerMaxHp, relics, kind } = opts;
  const state = {
    rng, floor, kind: kind || 'battle', relics: relics.slice(),
    player: {
      hp: playerHp, maxHp: playerMaxHp, ward: 0, energy: 3, maxEnergy: 3,
      dim: 0, exposed: 0, powers: [], firstCardFree: hasRelic(relics, 'brass-wick'),
    },
    enemies: enemyIds.map((id) => spawnEnemy(id, floor, rng)),
    drawPile: rng.shuffle(deck.slice()),
    hand: [], discard: [], exhaustPile: [],
    turn: 0, over: false, won: false,
    stats: { cardsPlayed: 0, damageDealt: 0, damageTaken: 0 },
    events: [],
  };
  // Relic openers.
  if (hasRelic(relics, 'wax-heart')) state.player.ward += 7;
  if (kind === 'boss' && hasRelic(relics, 'ninth-splinter')) state.player.ward += 10;
  if (hasRelic(relics, 'cinder-pocket')) for (const e of state.enemies) e.scorch += 3;
  startPlayerTurn(state, true);
  return state;
}

function powerStacks(state, id) {
  let total = 0;
  for (const p of state.player.powers) if (p.id === id) total += p.v;
  return total;
}

function drawCards(state, n, events) {
  for (let i = 0; i < n; i++) {
    if (state.hand.length >= 10) { events.push({ t: 'handFull' }); break; }
    if (!state.drawPile.length) {
      if (!state.discard.length) break;
      state.drawPile = state.rng.shuffle(state.discard);
      state.discard = [];
      events.push({ t: 'reshuffle' });
    }
    state.hand.push(state.drawPile.pop());
  }
}

export function startPlayerTurn(state, first) {
  const events = [];
  state.turn += 1;
  const p = state.player;
  p.ward = first ? p.ward : 0; // Ward fades at the start of your turn (opener Ward persists into turn 1)
  if (!first) {
    const aura = powerStacks(state, 'cinderAura');
    if (aura > 0) for (const e of state.enemies) if (e.alive) { e.scorch += aura; events.push({ t: 'scorch', target: state.enemies.indexOf(e), v: aura }); }
    const wardEng = powerStacks(state, 'wardEngine');
    if (wardEng > 0) { p.ward += wardEng; events.push({ t: 'ward', target: 'player', v: wardEng }); }
  }
  if (hasRelic(state.relics, 'lantern-oil') && !first) { p.ward += 2; events.push({ t: 'ward', target: 'player', v: 2 }); }
  p.energy = p.maxEnergy + powerStacks(state, 'energyEngine');
  let draws = 5 + powerStacks(state, 'drawEngine');
  if (first && hasRelic(state.relics, 'bell-rope')) draws += 1;
  drawCards(state, draws, events);
  for (const e of state.enemies) if (e.alive) e.intent = chooseIntent(e, state.rng, state.turn);
  state.events = events;
  return events;
}

function incomingDamage(state, enemy, raw) {
  let dmg = raw;
  if (enemy.dim > 0) dmg = Math.floor(dmg * 0.75);
  return dmg;
}

function dealToEnemy(state, idx, raw, events, isAttack) {
  const e = state.enemies[idx];
  if (!e || !e.alive) return 0;
  let dmg = raw;
  if (isAttack) {
    dmg += powerStacks(state, 'damageUp');
    if (hasRelic(state.relics, 'heavy-clapper')) dmg += 1;
    if (state.player.dim > 0) dmg = Math.floor(dmg * 0.75);
  }
  if (e.exposed > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  let dealt = dmg;
  if (e.ward > 0) { const absorbed = Math.min(e.ward, dmg); e.ward -= absorbed; dealt = dmg - absorbed; }
  e.hp -= dealt;
  state.stats.damageDealt += dealt;
  events.push({ t: 'damage', target: idx, v: dmg, hpLoss: dealt });
  if (e.hp <= 0) { e.hp = 0; e.alive = false; e.intent = null; events.push({ t: 'enemyDown', target: idx }); }
  return dealt;
}

function dealToPlayer(state, raw, events) {
  const p = state.player;
  let dmg = raw;
  if (p.exposed > 0) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (p.ward > 0) { const absorbed = Math.min(p.ward, dmg); p.ward -= absorbed; dealt = dmg - absorbed; events.push({ t: 'wardHit', target: 'player', v: absorbed }); }
  p.hp -= dealt;
  state.stats.damageTaken += dealt;
  events.push({ t: 'damage', target: 'player', v: dmg, hpLoss: dealt });
  if (p.hp <= 0) { p.hp = 0; state.over = true; state.won = false; events.push({ t: 'defeat' }); }
  return dealt;
}

export function cardCost(state, inst) {
  const card = cardOf(inst);
  if (state.player.firstCardFree && state.stats.cardsPlayed === 0) return 0;
  return card.cost;
}

export function canPlay(state, handIndex) {
  if (state.over) return false;
  const inst = state.hand[handIndex];
  if (!inst) return false;
  return cardCost(state, inst) <= state.player.energy;
}

export function playCard(state, handIndex, targetIndex) {
  const events = [];
  const inst = state.hand[handIndex];
  if (!inst || state.over) return { ok: false, events };
  const card = cardOf(inst);
  const cost = cardCost(state, inst);
  if (cost > state.player.energy) return { ok: false, events };
  if (card.target === 'enemy') {
    const t = state.enemies[targetIndex];
    if (!t || !t.alive) return { ok: false, events };
  }
  state.player.energy -= cost;
  state.hand.splice(handIndex, 1);
  state.stats.cardsPlayed += 1;
  events.push({ t: 'play', cardId: card.id, name: card.name, target: card.target === 'enemy' ? targetIndex : null });
  const isAttack = card.type === 'attack';
  for (const e of card.effects) {
    if (e.k === 'damage') {
      const hits = e.hits || 1;
      for (let h = 0; h < hits; h++) dealToEnemy(state, targetIndex, e.v, events, true);
    } else if (e.k === 'damageIfScorched') {
      const t = state.enemies[targetIndex];
      const bonus = t && t.scorch > 0 ? e.bonus : 0;
      dealToEnemy(state, targetIndex, e.v + bonus, events, true);
    } else if (e.k === 'damageAll') {
      state.enemies.forEach((en, i) => { if (en.alive) dealToEnemy(state, i, e.v, events, true); });
    } else if (e.k === 'ward') {
      state.player.ward += e.v; events.push({ t: 'ward', target: 'player', v: e.v });
    } else if (e.k === 'wardPerScorch') {
      const total = state.enemies.reduce((s, en) => s + (en.alive ? en.scorch : 0), 0);
      const gain = total * e.v;
      state.player.ward += gain; events.push({ t: 'ward', target: 'player', v: gain });
    } else if (e.k === 'scorch') {
      const t = state.enemies[targetIndex]; if (t && t.alive) { t.scorch += e.v; events.push({ t: 'scorch', target: targetIndex, v: e.v }); }
    } else if (e.k === 'scorchAll') {
      state.enemies.forEach((en, i) => { if (en.alive) { en.scorch += e.v; events.push({ t: 'scorch', target: i, v: e.v }); } });
    } else if (e.k === 'dim') {
      const t = state.enemies[targetIndex]; if (t && t.alive) { t.dim += e.v; events.push({ t: 'dim', target: targetIndex, v: e.v }); }
    } else if (e.k === 'exposed') {
      const t = state.enemies[targetIndex]; if (t && t.alive) { t.exposed += e.v; events.push({ t: 'exposed', target: targetIndex, v: e.v }); }
    } else if (e.k === 'exposedAll') {
      state.enemies.forEach((en, i) => { if (en.alive) { en.exposed += e.v; events.push({ t: 'exposed', target: i, v: e.v }); } });
    } else if (e.k === 'draw') {
      drawCards(state, e.v, events); events.push({ t: 'draw', v: e.v });
    } else if (e.k === 'energy') {
      state.player.energy += e.v; events.push({ t: 'energy', v: e.v });
    } else if (e.k === 'heal') {
      state.player.hp = Math.min(state.player.maxHp, state.player.hp + e.v); events.push({ t: 'heal', target: 'player', v: e.v });
    } else if (e.k === 'power') {
      state.player.powers.push({ id: e.id, v: e.v, cardId: card.id });
      events.push({ t: 'power', id: e.id, v: e.v });
    }
  }
  if (card.type === 'power' && hasRelic(state.relics, 'toll-token')) drawCards(state, 2, events);
  if (card.type === 'power' || card.exhaust) state.exhaustPile.push(inst);
  else state.discard.push(inst);
  checkWin(state, events);
  state.events = events;
  return { ok: true, events };
}

function checkWin(state, events) {
  if (!state.over && state.enemies.every((e) => !e.alive)) {
    state.over = true; state.won = true;
    events.push({ t: 'victory' });
  }
}

export function endTurn(state) {
  const events = [];
  if (state.over) return events;
  // Discard hand (Retain cards stay).
  const kept = [];
  for (const inst of state.hand) {
    if (cardOf(inst).retain) kept.push(inst);
    else state.discard.push(inst);
  }
  state.hand = kept;
  // Scorch ticks at the start of the enemy turn, then fades by 1.
  state.enemies.forEach((e, i) => {
    if (!e.alive || e.scorch <= 0) return;
    const tick = e.scorch + (hasRelic(state.relics, 'tide-lens') ? 1 : 0);
    e.scorch -= 1;
    events.push({ t: 'scorchTick', target: i, v: tick });
    let dealt = tick;
    if (e.ward > 0) { const absorbed = Math.min(e.ward, tick); e.ward -= absorbed; dealt = tick - absorbed; }
    e.hp -= dealt; state.stats.damageDealt += dealt;
    events.push({ t: 'damage', target: i, v: tick, hpLoss: dealt, scorch: true });
    if (e.hp <= 0) { e.hp = 0; e.alive = false; e.intent = null; events.push({ t: 'enemyDown', target: i }); }
  });
  checkWin(state, events);
  if (state.over) { state.events = events; return events; }
  // Enemy intents execute.
  state.enemies.forEach((e, i) => {
    if (!e.alive || state.over) return;
    const intent = e.intent;
    if (!intent) return;
    e.ward = 0; // enemy Ward fades when it acts
    if (intent.k === 'attack') {
      for (let h = 0; h < intent.hits; h++) dealToPlayer(state, incomingDamage(state, e, intent.v), events);
      events.push({ t: 'enemyAttack', target: i });
    } else if (intent.k === 'ward') {
      e.ward += intent.v; events.push({ t: 'ward', target: i, v: intent.v });
    } else if (intent.k === 'buff') {
      e.strength += intent.v; events.push({ t: 'buff', target: i, v: intent.v });
    } else if (intent.k === 'debuff') {
      if (intent.debuff === 'exposed') state.player.exposed += intent.v; else state.player.dim += intent.v;
      events.push({ t: 'debuffPlayer', kind: intent.debuff, v: intent.v });
    } else if (intent.k === 'mixed') {
      dealToPlayer(state, incomingDamage(state, e, intent.v), events);
      if (!state.over) { state.player.exposed += 1; events.push({ t: 'debuffPlayer', kind: 'exposed', v: 1 }); }
      events.push({ t: 'enemyAttack', target: i });
    }
  });
  // Durations tick down at the end of the round.
  for (const e of state.enemies) { if (e.dim > 0) e.dim -= 1; if (e.exposed > 0) e.exposed -= 1; }
  if (state.player.dim > 0) state.player.dim -= 1;
  if (state.player.exposed > 0) state.player.exposed -= 1;
  if (!state.over) {
    const turnEvents = startPlayerTurn(state, false);
    events.push(...turnEvents);
  }
  state.events = events;
  return events;
}

export function incomingTotal(state) {
  let total = 0;
  for (const e of state.enemies) {
    if (!e.alive || !e.intent) continue;
    if (e.intent.k === 'attack' || e.intent.k === 'mixed') {
      let per = incomingDamage(state, e, e.intent.v);
      if (state.player.exposed > 0) per = Math.floor(per * 1.5);
      total += per * (e.intent.hits || 1);
    }
  }
  return total;
}

// Greedy policy used by tests and shot staging: a decent, honest player.
// Attacks the lowest-HP enemy, Wards when incoming damage beats current Ward,
// applies Scorch early, plays Powers, spends energy sensibly.
export function greedyStep(state) {
  if (state.over) return false;
  const aliveIdx = state.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
  if (!aliveIdx.length) return false;
  const lowest = aliveIdx.slice().sort((a, b) => state.enemies[a].hp - state.enemies[b].hp)[0];
  const incoming = incomingTotal(state);
  let best = -1; let bestScore = -1; let bestTarget = lowest;
  state.hand.forEach((inst, hi) => {
    if (!canPlay(state, hi)) return;
    const card = cardOf(inst);
    let score = 0;
    for (const e of card.effects) {
      if (e.k === 'damage') score += e.v * (e.hits || 1) * 1.0;
      else if (e.k === 'damageIfScorched') score += e.v + (state.enemies[lowest].scorch > 0 ? e.bonus : 0);
      else if (e.k === 'damageAll') score += e.v * aliveIdx.length * 0.95;
      else if (e.k === 'ward') score += incoming > state.player.ward ? e.v * 1.35 : e.v * 0.3;
      else if (e.k === 'wardPerScorch') score += state.enemies.reduce((s, en) => s + en.scorch, 0) * e.v * (incoming > state.player.ward ? 1.1 : 0.4);
      else if (e.k === 'scorch') score += e.v * (state.turn <= 3 ? 1.3 : 0.7);
      else if (e.k === 'scorchAll') score += e.v * aliveIdx.length * 1.1;
      else if (e.k === 'dim') score += 4;
      else if (e.k === 'exposed' || e.k === 'exposedAll') score += 4.5;
      else if (e.k === 'draw') score += e.v * 2.2;
      else if (e.k === 'energy') score += 3;
      else if (e.k === 'power') score += state.turn <= 4 ? 7 : 3.5;
      else if (e.k === 'heal') score += 3;
    }
    if (card.cost === 0) score += 1.5;
    const targetHp = state.enemies[lowest].hp + state.enemies[lowest].ward;
    let attackTotal = 0;
    for (const e of card.effects) { if (e.k === 'damage') attackTotal += e.v * (e.hits || 1); if (e.k === 'damageIfScorched') attackTotal += e.v + (state.enemies[lowest].scorch > 0 ? e.bonus : 0); }
    if (attackTotal >= targetHp && attackTotal > 0) score += 9; // finishing a foe removes its intent
    if (score > bestScore) { bestScore = score; best = hi; bestTarget = lowest; }
  });
  if (best < 0) return false;
  const res = playCard(state, best, bestTarget);
  return res.ok;
}

export function playGreedyTurn(state) {
  let guard = 0;
  while (!state.over && guard++ < 30) {
    if (!greedyStep(state)) break;
  }
  if (!state.over) endTurn(state);
}

export function simulateCombat(state, maxTurns) {
  let guard = 0;
  while (!state.over && guard++ < (maxTurns || 200)) playGreedyTurn(state);
  return { won: state.won, turns: state.turn, hpLeft: state.player.hp, stats: state.stats };
}
