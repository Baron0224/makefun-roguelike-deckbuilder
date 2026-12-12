// run.js — run-level state: the climb, rewards, shops, rests, events. Pure logic.
import { makeRng } from './random.js';
import { STARTER_DECK, getCard, rollRewardCards } from './cards.js';
import { encounterForFloor } from './enemies.js';
import { generateMap, reachableFrom } from './map.js';
import { createCombat, makeInstance, simulateCombat } from './combat.js';
import { RELICS, rollRelic, hasRelic } from './relics.js';

export function createRun(seed) {
  const rng = makeRng(seed);
  const map = generateMap(seed);
  return {
    seed, rng, map,
    hp: 80, maxHp: 80, gold: 60,
    deck: STARTER_DECK.map((id) => makeInstance(id, false)),
    relics: [], currentNodeId: null, visited: [],
    screen: 'map', combat: null, pending: null,
    stats: { floorsCleared: 0, cardsPlayed: 0, damageDealt: 0, turns: 0, battlesWon: 0 },
    over: false, victory: false, log: [],
  };
}

export function reachableNodes(run) {
  return reachableFrom(run.map, run.currentNodeId).map((id) => run.map.byId[id]);
}

export function startNode(run, nodeId) {
  const node = run.map.byId[nodeId];
  if (!node) return null;
  run.currentNodeId = nodeId;
  run.visited.push(nodeId);
  node.visited = true;
  const floor = node.row;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const kind = node.type;
    const enemyIds = encounterForFloor(floor, run.rng, kind);
    run.combat = createCombat({
      deck: run.deck, enemyIds, floor, rng: run.rng,
      playerHp: run.hp, playerMaxHp: run.maxHp, relics: run.relics, kind,
    });
    run.screen = 'combat';
    return { screen: 'combat', enemyIds };
  }
  if (node.type === 'rest') { run.screen = 'rest'; return { screen: 'rest' }; }
  if (node.type === 'shop') { run.pending = makeShop(run); run.screen = 'shop'; return { screen: 'shop' }; }
  if (node.type === 'treasure') { run.pending = makeTreasure(run); run.screen = 'treasure'; return { screen: 'treasure' }; }
  // event
  run.pending = makeEvent(run);
  run.screen = 'event';
  return { screen: 'event' };
}

export function finishCombat(run) {
  const c = run.combat;
  if (!c || !c.over) return null;
  run.hp = c.player.hp;
  run.stats.cardsPlayed += c.stats.cardsPlayed;
  run.stats.damageDealt += c.stats.damageDealt;
  run.stats.turns += c.turn;
  if (!c.won) {
    run.over = true; run.victory = false; run.screen = 'defeat';
    return { screen: 'defeat' };
  }
  run.stats.battlesWon += 1;
  run.stats.floorsCleared = Math.max(run.stats.floorsCleared, run.map.byId[run.currentNodeId].row);
  if (hasRelic(run.relics, 'salt-charm')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const node = run.map.byId[run.currentNodeId];
  if (node.type === 'boss') {
    run.over = true; run.victory = true; run.screen = 'victory';
    return { screen: 'victory' };
  }
  let gold = node.type === 'elite' ? run.rng.int(30, 45) : run.rng.int(12, 24);
  if (hasRelic(run.relics, 'flood-coin')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  const relicId = node.type === 'elite' ? rollRelic(run.rng, run.relics) : null;
  if (relicId) {
    run.relics.push(relicId);
    if (hasRelic(run.relics, 'ninth-splinter')) run.hp = Math.min(run.maxHp, run.hp + 8);
  }
  const cards = rollRewardCards(run.rng, 3);
  run.pending = { gold, relicId, cards, kind: node.type };
  run.screen = 'reward';
  return { screen: 'reward', gold, relicId, cards };
}

export function takeRewardCard(run, cardId) {
  if (cardId) run.deck.push(makeInstance(cardId, false));
  run.pending = null;
  run.screen = 'map';
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.35);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.screen = 'map';
  return amount;
}

export function restUpgrade(run, uid) {
  const inst = run.deck.find((d) => d.uid === uid);
  if (inst && !inst.upgraded) inst.upgraded = true;
  run.screen = 'map';
}

function price(run, base) {
  return hasRelic(run.relics, 'keeper-key') ? Math.round(base * 0.8) : base;
}

export function makeShop(run) {
  const cards = rollRewardCards(run.rng, 3).map((id) => {
    const card = getCard(id, false);
    const base = card.rarity === 'rare' ? 150 : card.rarity === 'uncommon' ? 90 : 55;
    return { cardId: id, price: price(run, base), sold: false };
  });
  const relicId = rollRelic(run.rng, run.relics);
  return {
    cards,
    relic: relicId ? { relicId, price: price(run, 160), sold: false } : null,
    heal: { amount: 25, price: price(run, 40), sold: false },
    removal: { price: price(run, 75), sold: false },
  };
}

export function shopBuyCard(run, index) {
  const item = run.pending.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.deck.push(makeInstance(item.cardId, false));
  return true;
}
export function shopBuyRelic(run) {
  const item = run.pending.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.relics.push(item.relicId);
  return true;
}
export function shopHeal(run) {
  const item = run.pending.heal;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.hp = Math.min(run.maxHp, run.hp + item.amount);
  return true;
}
export function shopRemove(run, uid) {
  const item = run.pending.removal;
  if (!item || item.sold || run.gold < item.price) return false;
  const idx = run.deck.findIndex((d) => d.uid === uid);
  if (idx < 0) return false;
  run.gold -= item.price; item.sold = true;
  run.deck.splice(idx, 1);
  return true;
}
export function leaveShop(run) { run.pending = null; run.screen = 'map'; }

export function makeTreasure(run) {
  if (run.rng.chance(0.65)) {
    const relicId = rollRelic(run.rng, run.relics);
    if (relicId) return { relicId, gold: 0 };
  }
  return { relicId: null, gold: run.rng.int(40, 70) };
}
export function takeTreasure(run) {
  const t = run.pending;
  if (t.relicId) run.relics.push(t.relicId);
  if (t.gold) run.gold += t.gold;
  run.pending = null; run.screen = 'map';
  return t;
}

const EVENTS = [
  {
    id: 'sunken-shrine', title: 'The Sunken Shrine',
    text: 'A shrine to the Ninth Bell stands half-drowned. Offerings of candle-wax float in the water. Something here still listens.',
    choices: [
      { label: 'Pray at the shrine (heal 12 HP)', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 12); return 'Warmth spreads through your hands. You heal 12 HP.'; } },
      { label: 'Take the offerings (gain 55 gold, lose 6 HP)', apply(run) { run.gold += 55; run.hp = Math.max(1, run.hp - 6); return 'The water turns cold and bites. You gain 55 gold and lose 6 HP.'; } },
      { label: 'Leave quietly', apply() { return 'You climb on. The shrine keeps its secrets.'; } },
    ],
  },
  {
    id: 'bell-foundry', title: 'The Bell Foundry',
    text: 'A drowned foundry. One mould is still warm, shaped like a small bell. The forge could temper a card — or melt something down.',
    choices: [
      { label: 'Temper a card (upgrade a random card)', apply(run) { const opts = run.deck.filter((d) => !d.upgraded); if (opts.length) { const pick = run.rng.pick(opts); pick.upgraded = true; return `The forge sings. ${getCard(pick.cardId, true).name} is tempered.`; } return 'Nothing left to temper.'; } },
      { label: 'Melt wax for coin (gain 40 gold)', apply(run) { run.gold += 40; return 'Wax becomes coin. You gain 40 gold.'; } },
      { label: 'Rest by the forge (heal 8 HP)', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 8); return 'The warmth dries your coat. You heal 8 HP.'; } },
    ],
  },
  {
    id: 'drowned-choir', title: 'The Drowned Choir',
    text: 'Voices rise from the flooded stairs, singing the tolling sequence backwards. Joining in might teach you something. It might also cost you.',
    choices: [
      { label: 'Sing with the choir (gain a random rare card, lose 8 HP)', apply(run) { const rares = ['ninth-toll', 'flood-requiem', 'mothers-echo', 'everburning-wick']; const id = run.rng.pick(rares); run.deck.push(makeInstance(id, false)); run.hp = Math.max(1, run.hp - 8); return `The song lodges in your chest. You gain ${getCard(id, false).name} and lose 8 HP.`; } },
      { label: 'Listen from the stairs (draw strength: heal 6, gain 25 gold)', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 6); run.gold += 25; return 'You hum along, safely distant. Heal 6 HP, gain 25 gold.'; } },
      { label: 'Cover your ears and climb', apply() { return 'The singing fades behind you.'; } },
    ],
  },
  {
    id: 'lantern-keeper', title: 'The Lantern Keeper',
    text: 'An old keeper tends a rack of lanterns, each labelled with a name. "Trade?" she asks. "Yours burns low, bearer."',
    choices: [
      { label: 'Trade a card (remove a random card, gain a relic)', apply(run) { const relicId = rollRelic(run.rng, run.relics); if (!relicId || run.deck.length <= 5) return 'She shakes her head. Not today.'; const idx = run.rng.int(0, run.deck.length - 1); const gone = run.deck.splice(idx, 1)[0]; run.relics.push(relicId); return `She takes ${getCard(gone.cardId, gone.upgraded).name} and gives you ${RELICS[relicId].name}.`; } },
      { label: 'Buy oil (pay 30 gold, heal 15 HP)', apply(run) { if (run.gold < 30) return 'You cannot afford it.'; run.gold -= 30; run.hp = Math.min(run.maxHp, run.hp + 15); return 'Fresh oil. Your lantern steadies. Heal 15 HP.'; } },
      { label: 'Thank her and climb', apply() { return 'She nods and trims a wick.'; } },
    ],
  },
];

export function makeEvent(run) {
  return run.rng.pick(EVENTS);
}
export function chooseEvent(run, index) {
  const ev = run.pending;
  const choice = ev.choices[index];
  const result = choice.apply(run);
  run.pending = { eventResult: result, title: ev.title };
  return result;
}
export function leaveEvent(run) { run.pending = null; run.screen = 'map'; }

// Full-run simulation with the greedy policy (used by tests and shot staging).
export function simulateRun(seed, opts) {
  const options = opts || {};
  const run = createRun(seed);
  let guard = 0;
  while (!run.over && guard++ < 200) {
    if (run.screen === 'map') {
      const options2 = reachableNodes(run);
      if (!options2.length) break;
      // Prefer rest when hurt, avoid elites when hurt, otherwise take the leftmost.
      let pick = options2[0];
      if (run.hp < run.maxHp * 0.45) {
        pick = options2.find((n) => n.type === 'rest') || options2.find((n) => n.type !== 'elite') || pick;
      } else if (run.hp > run.maxHp * 0.82) {
        pick = options2.find((n) => n.type === 'elite') || pick;
      }
      startNode(run, pick.id);
    } else if (run.screen === 'combat') {
      simulateCombat(run.combat, 200);
      finishCombat(run);
    } else if (run.screen === 'reward') {
      const cards = run.pending.cards;
      let best = null; let bestScore = -1;
      for (const id of cards) {
        const c = getCard(id, false);
        let sc = c.rarity === 'rare' ? 30 : c.rarity === 'uncommon' ? 18 : 8;
        for (const e of c.effects) { if (e.k === 'damage') sc += e.v * (e.hits || 1); if (e.k === 'damageAll') sc += e.v * 1.6; if (e.k === 'ward') sc += e.v * 0.7; if (e.k === 'power') sc += 10; if (e.k === 'scorch' || e.k === 'scorchAll') sc += e.v * 1.2; if (e.k === 'draw') sc += e.v * 3; }
        sc -= c.cost * 2;
        if (sc > bestScore) { bestScore = sc; best = id; }
      }
      takeRewardCard(run, best);
    } else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.72) restHeal(run);
      else {
        const opts3 = run.deck.filter((d) => !d.upgraded);
        if (opts3.length) restUpgrade(run, run.rng.pick(opts3).uid); else restHeal(run);
      }
    } else if (run.screen === 'shop') {
      const shop = run.pending;
      shop.cards.forEach((c, i) => { if (run.gold >= c.price + 30) shopBuyCard(run, i); });
      if (shop.relic && run.gold >= shop.relic.price) shopBuyRelic(run);
      if (run.hp < run.maxHp * 0.6) shopHeal(run);
      leaveShop(run);
    } else if (run.screen === 'treasure') {
      takeTreasure(run);
    } else if (run.screen === 'event') {
      if (run.pending.eventResult) leaveEvent(run);
      else {
        // Decent-policy event picks: heal when hurt, avoid paying HP when low.
        let bestIdx = 0; let bestScore = -999;
        run.pending.choices.forEach((ch, i) => {
          let sc = 0;
          const label = ch.label.toLowerCase();
          if (label.includes('heal')) sc += run.hp < run.maxHp * 0.65 ? 12 : 3;
          if (label.includes('lose')) sc -= run.hp < run.maxHp * 0.5 ? 14 : 4;
          if (label.includes('gold')) sc += 4;
          if (label.includes('upgrade') || label.includes('temper')) sc += 6;
          if (label.includes('relic')) sc += 7;
          if (label.includes('rare card')) sc += 8;
          if (sc > bestScore) { bestScore = sc; bestIdx = i; }
        });
        chooseEvent(run, bestIdx);
      }
    } else break;
    if (options.maxSteps && guard > options.maxSteps) break;
  }
  return run;
}
