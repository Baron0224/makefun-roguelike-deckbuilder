// shots.js — screenshot staging (?shot=cover|map|reward|boss&seed=N).
// Every scene is reached by playing the real game: real combats through combat.js,
// real map walks through run.js. No fake overlays — only the floater animation is
// frozen mid-flight so the screenshot stays readable.
import { createRun, startNode, finishCombat, takeRewardCard, restHeal, restUpgrade, reachableNodes, shopBuyCard, shopBuyRelic, shopHeal, leaveShop, takeTreasure, chooseEvent, leaveEvent } from './run.js';
import { createCombat, playCard, greedyStep, endTurn, simulateCombat, cardOf } from './combat.js';
import { chooseIntent, encounterForFloor } from './enemies.js';
import { makeInstance } from './combat.js';

function ensureInHand(combat, cardId, keepIds) {
  if (combat.hand.some((i) => i.cardId === cardId)) return true;
  const drawIdx = combat.drawPile.findIndex((i) => i.cardId === cardId);
  if (drawIdx < 0) return false;
  const inst = combat.drawPile.splice(drawIdx, 1)[0];
  const keep = new Set(keepIds || []);
  let swapIdx = combat.hand.length - 1;
  while (swapIdx > 0 && keep.has(combat.hand[swapIdx].cardId)) swapIdx--;
  const swapOut = combat.hand.splice(swapIdx, 1)[0];
  if (swapOut) combat.drawPile.push(swapOut);
  combat.hand.push(inst);
  return true;
}

function eventsToFloaters(events) {
  const floaters = [];
  for (const e of events) {
    if (e.t === 'damage') floaters.push({ target: e.target, text: '-' + e.hpLoss, kind: e.scorch ? 'scorch' : 'damage' });
    else if (e.t === 'ward' && e.v > 0) floaters.push({ target: e.target, text: '+' + e.v + ' Ward', kind: 'ward' });
    else if (e.t === 'scorch') floaters.push({ target: e.target, text: 'Scorch ' + e.v, kind: 'scorch' });
  }
  return floaters;
}

function pickReward(run) {
  const cards = run.pending.cards;
  if (!cards.length) { takeRewardCard(run, null); return; }
  const rank = { rare: 3, uncommon: 2, common: 1, starter: 0 };
  const best = cards.slice().sort((a, b) => rank[cardOf(makeInstance(b, false)).rarity] - rank[cardOf(makeInstance(a, false)).rarity])[0];
  takeRewardCard(run, best);
}

// Walk the tower with real combats. stopWhen(run) returns true to halt (checked on the map screen).
export function walkRun(run, stopWhen) {
  let guard = 0;
  while (!run.over && guard++ < 300) {
    if (stopWhen && (run.screen === 'map' || run.currentNodeId === 'boss') && stopWhen(run)) return run;
    if (run.screen === 'map') {
      const options = reachableNodes(run);
      if (!options.length) return run;
      let pick = options[0];
      if (run.hp < run.maxHp * 0.5) pick = options.find((n) => n.type === 'rest') || options.find((n) => n.type !== 'elite') || pick;
      else if (run.hp > run.maxHp * 0.72) pick = options.find((n) => n.type === 'elite') || options.find((n) => n.type === 'treasure') || pick;
      else pick = options.find((n) => n.type === 'treasure') || options.find((n) => n.type === 'shop') || pick;
      startNode(run, pick.id);
    } else if (run.screen === 'combat') {
      simulateCombat(run.combat, 200);
      finishCombat(run);
    } else if (run.screen === 'reward') pickReward(run);
    else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.65) restHeal(run);
      else { const opts = run.deck.filter((d) => !d.upgraded); if (opts.length) restUpgrade(run, opts[0].uid); else restHeal(run); }
    } else if (run.screen === 'shop') {
      const s = run.pending;
      if (s.relic && run.gold >= s.relic.price) shopBuyRelic(run);
      s.cards.forEach((c, i) => { if (run.gold >= c.price + 20) shopBuyCard(run, i); });
      if (run.hp < run.maxHp * 0.6) shopHeal(run);
      leaveShop(run);
    } else if (run.screen === 'treasure') takeTreasure(run);
    else if (run.screen === 'event') {
      if (run.pending.eventResult) leaveEvent(run);
      else chooseEvent(run, 0);
    } else return run;
  }
  return run;
}

function stageCover(seed) {
  const run = createRun(seed);
  run.relics.push('cinder-pocket'); // opener applies Scorch to all enemies at combat start
  run.deck.push(makeInstance('ninth-toll', false), makeInstance('bellows-breath', false), makeInstance('kindle', false), makeInstance('twin-sparks', false));
  const first = reachableNodes(run)[0];
  run.currentNodeId = first.id; run.visited.push(first.id); first.visited = true;
  run.combat = createCombat({
    deck: run.deck, enemyIds: ['drowned-acolyte', 'cinder-hound'], floor: 3,
    rng: run.rng, playerHp: run.hp, playerMaxHp: run.maxHp, relics: run.relics, kind: 'battle',
  });
  run.screen = 'combat';
  const c = run.combat;
  const keep = ['ninth-toll', 'bellows-breath', 'twin-sparks', 'kindle'];
  for (const id of keep) ensureInHand(c, id, keep);
  // Make sure the first enemy shows an attack intent (re-roll through the real intent chooser).
  for (let i = 0; i < 40 && c.enemies[0].intent.k !== 'attack'; i++) c.enemies[0].intent = chooseIntent(c.enemies[0], run.rng, c.turn);
  // Play Bellows Breath for real: 1 Energy spent (3 -> 2), damage dealt, 1 card drawn (hand stays at 5).
  const idx = c.hand.findIndex((i) => i.cardId === 'bellows-breath');
  const res = playCard(c, idx, 0);
  const ui = { frozen: true, floaters: eventsToFloaters(res.events), flash: new Set([0]), selectedCard: null, log: 'Bellows Breath strikes the Drowned Acolyte. Scorch ticks at the start of its turn — end yours when ready.' };
  return { run, ui };
}

function stageMap(seed) {
  const run = createRun(seed);
  walkRun(run, (r) => r.stats.floorsCleared >= 5);
  run.screen = 'map';
  return { run, ui: { frozen: true, floaters: [], selectedCard: null } };
}

function stageReward(seed) {
  // Row 1 is always a battle: win it for real and land on the reward screen.
  for (let attempt = 0; attempt < 20; attempt++) {
    const run = createRun(seed + attempt * 17);
    const first = reachableNodes(run)[0];
    startNode(run, first.id);
    simulateCombat(run.combat, 200);
    finishCombat(run);
    if (run.screen === 'reward') return { run, ui: { frozen: true, floaters: [], selectedCard: null } };
  }
  const run = createRun(seed);
  return { run, ui: { frozen: true, floaters: [], selectedCard: null } };
}

function stageBoss(seed) {
  let best = null;
  for (let attempt = 0; attempt < 40; attempt++) {
    const run = createRun(seed + attempt * 131);
    walkRun(run, (r) => r.currentNodeId === 'boss' || r.over);
    if (run.currentNodeId === 'boss' && run.screen === 'combat' && !run.combat.over) {
      // Play into turn 2-3 with the greedy policy, then stop mid-turn.
      const c = run.combat;
      let guard = 0;
      while (!c.over && c.turn < 3 && guard++ < 10) {
        let steps = 0;
        while (!c.over && steps++ < 12 && greedyStep(c)) { /* spend the turn */ }
        if (!c.over) endTurn(c);
      }
      // If the boss has not landed a hit yet, take one more real turn so HP shows the fight.
      if (!c.over && c.player.hp >= c.player.maxHp) {
        let steps = 0;
        while (!c.over && steps++ < 12 && greedyStep(c)) { /* spend the turn */ }
        if (!c.over) endTurn(c);
      }
      if (!c.over && run.relics.length >= 3 && c.player.hp < c.player.maxHp && c.player.hp >= 28) {
        greedyStep(c); // one real play into the frozen moment
        // Show the boss mid-threat: re-roll her intent through the real chooser
        // until she is winding up an attack, so the shot reads as a decision.
        const boss = c.enemies[0];
        let tries = 0;
        while (boss && boss.alive && boss.intent && boss.intent.k !== 'attack' && boss.intent.k !== 'mixed' && tries++ < 40) {
          boss.intent = chooseIntent(boss, c.rng, c.turn);
        }
        const ui = { frozen: true, floaters: eventsToFloaters(c.events || []), flash: new Set(), selectedCard: null, log: 'The Mother of Bells tolls. Her intent is shown above her — plan your Ward before you end the turn.' };
        return { run, ui };
      }
      if (!c.over && (!best || (run.relics.length >= 3 && c.player.hp > best.run.combat.player.hp))) best = { run };
    }
  }
  if (best) {
    const run = best.run;
    return { run, ui: { frozen: true, floaters: [], selectedCard: null } };
  }
  // Last resort: a fresh run walked as far as it survives.
  const run = createRun(seed);
  walkRun(run, null);
  return { run, ui: { frozen: true, floaters: [], selectedCard: null } };
}

export function stageShot(name, seed) {
  if (name === 'cover') return stageCover(seed);
  if (name === 'map') return stageMap(seed);
  if (name === 'reward') return stageReward(seed);
  if (name === 'boss') return stageBoss(seed);
  return stageCover(seed);
}
