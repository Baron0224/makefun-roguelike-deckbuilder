// render.js — draws every screen into the DOM from game state. Pure presentation.
import { getCard } from './cards.js';
import { cardOf, cardCost, canPlay, incomingTotal } from './combat.js';
import { RELICS } from './relics.js';
import { actName } from './map.js';
import { ENEMY_ART, INTENT_ICONS, NODE_ICONS, CARD_ICONS, LANTERN_ICON, LANTERN_DIM, BEARER_ART, relicIcon, statusIcon } from './art.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function cardHtml(inst, opts) {
  const o = opts || {};
  const card = typeof inst === 'string' ? getCard(inst, false) : cardOf(inst);
  const cost = o.cost !== undefined ? o.cost : card.cost;
  const playable = o.playable !== false;
  const selected = o.selected ? ' selected' : '';
  const unplayable = playable ? '' : ' unplayable';
  const rarityClass = ' rarity-' + card.rarity;
  const typeLabel = card.type === 'attack' ? 'Attack' : card.type === 'skill' ? 'Skill' : 'Power';
  return `<div class="card${rarityClass}${selected}${unplayable}" ${o.action ? `data-action="${o.action}"` : ''} ${o.index !== undefined ? `data-index="${o.index}"` : ''} ${o.uid ? `data-uid="${o.uid}"` : ''} role="button" tabindex="0">
    <div class="card-top"><span class="card-cost">${cost}</span><span class="card-name">${esc(card.name)}</span><span class="card-icon">${CARD_ICONS[card.type]}</span></div>
    <div class="card-type">${typeLabel} · ${card.rarity}</div>
    <div class="card-text">${esc(card.text)}</div>
    <div class="card-flavor">${esc(card.flavor)}</div>
  </div>`;
}

function hpBar(hp, maxHp, ward) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span class="hptext">${hp} / ${maxHp}${ward ? ` · Ward ${ward}` : ''}</span></div>`;
}

function statusPips(e) {
  let out = '';
  if (e.scorch > 0) out += `<span class="status">${statusIcon('scorch')}${e.scorch}</span>`;
  if (e.dim > 0) out += `<span class="status">${statusIcon('dim')}${e.dim}</span>`;
  if (e.exposed > 0) out += `<span class="status">${statusIcon('exposed')}${e.exposed}</span>`;
  if (e.ward > 0) out += `<span class="status">${statusIcon('ward')}${e.ward}</span>`;
  if (e.strength > 0) out += `<span class="status">${statusIcon('strength')}${e.strength}</span>`;
  return out ? `<div class="status-row">${out}</div>` : '';
}

function intentBadge(enemy) {
  if (!enemy.alive || !enemy.intent) return '';
  const it = enemy.intent;
  const icon = INTENT_ICONS[it.k] || INTENT_ICONS.attack;
  const cls = it.k === 'attack' ? 'intent-attack' : it.k === 'ward' ? 'intent-ward' : it.k === 'buff' ? 'intent-buff' : 'intent-debuff';
  return `<div class="intent ${cls}"><span class="intent-icon">${icon}</span><span class="intent-label">${esc(it.label)}</span></div>`;
}

function relicRow(relics) {
  if (!relics.length) return '<div class="relic-row relic-empty">No relics yet — Elites and treasure hold them.</div>';
  const items = relics.map((id) => {
    const r = RELICS[id];
    return `<div class="relic" title="${esc(r.name)}: ${esc(r.text)}"><span class="relic-icon">${relicIcon(r.icon)}</span><span class="relic-name">${esc(r.name)}</span></div>`;
  }).join('');
  return `<div class="relic-row">${items}</div>`;
}

function headerBar(run, ui) {
  return `<div class="topbar">
    <div class="brand"><span class="brand-lantern">${LANTERN_ICON}</span><span class="brand-name">CINDER SIGIL</span></div>
    <div class="top-stats">
      <span class="stat hp-stat">HP ${run.hp}/${run.maxHp}</span>
      <span class="stat gold-stat">Gold ${run.gold}</span>
      <span class="stat">Deck ${run.deck.length}</span>
      <span class="stat">Seed ${run.seed}</span>
      <button class="btn btn-small" data-action="view-deck">View Deck</button>
      <button class="btn btn-small" data-action="mute">${ui.muted ? 'Sound: Off' : 'Sound: On'}</button>
    </div>
  </div>${relicRow(run.relics)}`;
}

function floatersHtml(ui, targetKey) {
  const list = (ui.floaters || []).filter((f) => String(f.target) === String(targetKey));
  return list.map((f) => `<span class="floater floater-${f.kind}${ui.frozen ? ' frozen' : ''}">${esc(f.text)}</span>`).join('');
}

export function renderTitle(root, ui) {
  root.innerHTML = `<div class="screen title-screen">
    <div class="title-lantern">${LANTERN_ICON}</div>
    <h1 class="title-name">CINDER SIGIL</h1>
    <p class="title-sub">You are the last lantern-bearer. Climb the flooded bell-tower,<br>fight what drowned there, and relight the Ninth Bell.</p>
    <div class="title-how">
      <div class="how-card"><strong>Play cards</strong><span>Energy refills each turn. Cards combine: Scorch burns, Exposed amplifies, Ward protects.</span></div>
      <div class="how-card"><strong>Read intents</strong><span>Every enemy shows its next move. Plan your Ward and your kills around it.</span></div>
      <div class="how-card"><strong>Climb the tower</strong><span>Choose your road: battles, Elites, rests, shops, events. The Mother of Bells waits at the top.</span></div>
    </div>
    <button class="btn btn-big" data-action="start-run">Begin the Climb</button>
    <p class="title-seed">Seed ${ui.seed} · Keys: 1-9 play cards · E end turn · Esc cancel · M mute</p>
  </div>`;
}

function nodePos(map, node) {
  // y: boss at top (row 15), row 1 at bottom.
  const totalRows = 15;
  const y = 3.5 + ((totalRows - node.row) / totalRows) * 93;
  let x;
  if (node.type === 'boss') x = 50;
  else {
    const rowNodes = map.rows[node.row - 1];
    const n = rowNodes.length;
    x = n === 1 ? 50 : 14 + (node.col / (n - 1)) * 72;
  }
  return { x, y };
}

export function renderMap(root, run, ui) {
  const map = run.map;
  const reachable = new Set(run.reachableIds || []);
  const visited = new Set(run.visited);
  let paths = '';
  for (const node of Object.values(map.byId)) {
    const a = nodePos(map, node);
    for (const nextId of node.next) {
      const b = nodePos(map, map.byId[nextId]);
      const lit = visited.has(node.id) && visited.has(nextId);
      const live = (run.currentNodeId === node.id || (!run.currentNodeId && node.row === 1)) || reachable.has(nextId) && (run.currentNodeId === node.id);
      paths += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-path${lit ? ' lit' : ''}${live && reachable.has(nextId) ? ' live' : ''}" />`;
    }
  }
  let nodesHtml = '';
  const all = [...map.rows.flat(), map.boss];
  for (const node of all) {
    const p = nodePos(map, node);
    const isReachable = reachable.has(node.id);
    const isCurrent = run.currentNodeId === node.id;
    const isVisited = visited.has(node.id);
    const label = node.type === 'boss' ? 'The Ninth Bell' : node.type[0].toUpperCase() + node.type.slice(1);
    nodesHtml += `<button class="map-node node-${node.type}${isReachable ? ' reachable' : ''}${isCurrent ? ' current' : ''}${isVisited && !isCurrent ? ' visited' : ''}" style="left:${p.x}%;top:${p.y}%" ${isReachable ? `data-action="map-node" data-id="${node.id}"` : 'disabled'} title="${label} — Floor ${node.row}">
      <span class="node-icon">${NODE_ICONS[node.type]}</span><span class="node-label">${label}</span>
    </button>`;
  }
  const currentRow = run.currentNodeId ? map.byId[run.currentNodeId].row : 0;
  root.innerHTML = `<div class="screen map-screen">
    ${headerBar(run, ui)}
    <div class="map-head"><h2>${esc(actName(Math.min(15, currentRow + 1)))}</h2><p>Floor ${currentRow} of 15 · Choose a glowing room to climb. The Ninth Bell waits at the top.</p></div>
    <div class="map-board">
      <svg class="map-svg" viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>
      ${nodesHtml}
    </div>
    <div class="map-legend"><span>Battle</span><span>Elite = relic</span><span>Rest = heal / upgrade</span><span>Shop</span><span>Event</span><span>Treasure</span></div>
  </div>${overlayHtml(run, ui)}`;
}

export function renderCombat(root, run, ui) {
  const c = run.combat;
  const p = c.player;
  const selected = ui.selectedCard;
  const selectedCard = selected !== null && selected !== undefined ? cardOf(c.hand[selected]) : null;
  const targeting = selectedCard && selectedCard.target === 'enemy';
  const enemiesHtml = c.enemies.map((e, i) => {
    if (!e.alive) return `<div class="enemy enemy-down"><div class="enemy-art">${ENEMY_ART[e.art]}</div><div class="enemy-name">${esc(e.name)}</div><div class="enemy-down-label">Silenced</div></div>`;
    const targetable = targeting ? ' targetable' : '';
    const flash = ui.flash && ui.flash.has(i) ? ' flash' : '';
    return `<div class="enemy${targetable}${flash}" data-action="enemy" data-index="${i}">
      ${intentBadge(e)}
      <div class="enemy-art">${ENEMY_ART[e.art]}${floatersHtml(ui, i)}</div>
      <div class="enemy-name">${esc(e.name)}${e.tier === 'elite' ? ' · ELITE' : e.tier === 'boss' ? ' · BOSS' : ''}</div>
      ${hpBar(e.hp, e.maxHp, e.ward)}
      ${statusPips(e)}
    </div>`;
  }).join('');
  const lanterns = [];
  for (let i = 0; i < Math.max(3, p.energy); i++) {
    lanterns.push(`<span class="energy-lantern${i < p.energy ? ' lit' : ' dim'}">${i < p.energy ? LANTERN_ICON : LANTERN_DIM}</span>`);
  }
  const handHtml = c.hand.map((inst, i) => {
    const cost = cardCost(c, inst);
    const playable = canPlay(c, i);
    const mid = (c.hand.length - 1) / 2;
    const rot = (i - mid) * 4;
    const lift = Math.abs(i - mid) * 4;
    const overlap = c.hand.length <= 5 ? -9 : c.hand.length <= 7 ? -21 : -31;
    return `<div class="hand-slot" style="transform: rotate(${rot}deg) translateY(${lift}px);margin:0 ${overlap}px">${cardHtml(inst, { action: 'card', index: i, cost, playable, selected: selected === i })}</div>`;
  }).join('');
  const incoming = incomingTotal(c);
  const powerGroups = new Map();
  for (const pw of p.powers) powerGroups.set(pw.cardId, (powerGroups.get(pw.cardId) || 0) + pw.v);
  const powersHtml = powerGroups.size ? `<div class="powers">${[...powerGroups.entries()].map(([id, v]) => `<span class="power-chip">${esc(getCard(id, false).name)}${v > 1 ? ' x' + v : ''}</span>`).join('')}</div>` : '';
  const playerStatus = [
    p.dim > 0 ? `<span class="status">${statusIcon('dim')}${p.dim}</span>` : '',
    p.exposed > 0 ? `<span class="status">${statusIcon('exposed')}${p.exposed}</span>` : '',
  ].join('');
  root.innerHTML = `<div class="screen combat-screen${ui.shake ? ' shake' : ''}">
    ${headerBar(run, ui)}
    <div class="combat-head"><span>Floor ${c.floor} · Turn ${c.turn}</span><span class="incoming">Incoming damage: ${incoming}${p.ward ? ` (Ward ${p.ward} absorbs)` : ''}</span><span>${targeting ? 'Choose a target — click an enemy, or Esc to cancel' : 'Click a card to play it'}</span></div>
    <div class="battlefield">
      <div class="player-side">
        <div class="player-art">${BEARER_ART}${floatersHtml(ui, 'player')}</div>
        <div class="player-name">Lantern-Bearer</div>
        ${hpBar(p.hp, p.maxHp, p.ward)}
        ${playerStatus ? `<div class="status-row">${playerStatus}</div>` : ''}
        ${powersHtml}
      </div>
      <div class="enemies">${enemiesHtml}</div>
    </div>
    <div class="combat-bottom">
      <div class="pile" data-action="pile" data-pile="draw"><span class="pile-count">${c.drawPile.length}</span><span class="pile-label">Draw</span></div>
      <div class="energy-box"><div class="energy-lanterns">${lanterns.join('')}</div><div class="energy-text">${p.energy} / ${p.maxEnergy} Energy</div></div>
      <div class="hand">${handHtml || '<div class="hand-empty">No cards in hand</div>'}</div>
      <div class="pile-col">
        <div class="pile" data-action="pile" data-pile="discard"><span class="pile-count">${c.discard.length}</span><span class="pile-label">Discard</span></div>
        <div class="pile pile-small" data-action="pile" data-pile="exhaust"><span class="pile-count">${c.exhaustPile.length}</span><span class="pile-label">Exhaust</span></div>
      </div>
      <button class="btn btn-endturn" data-action="end-turn">End Turn</button>
    </div>
    ${ui.log ? `<div class="combat-log">${esc(ui.log)}</div>` : ''}
  </div>${overlayHtml(run, ui)}`;
}

export function renderReward(root, run, ui) {
  const r = run.pending;
  const cardsHtml = r.cards.map((id, i) => `<div class="reward-slot">${cardHtml(id, { action: 'reward-card', index: i })}</div>`).join('');
  root.innerHTML = `<div class="screen center-screen">
    ${headerBar(run, ui)}
    <h2 class="screen-title">Victory — the room falls quiet</h2>
    <p class="screen-sub">You gain ${r.gold} gold.${r.relicId ? ` Elite relic: <strong>${esc(RELICS[r.relicId].name)}</strong> — ${esc(RELICS[r.relicId].text)}` : ''} Choose a card for your deck, or skip.</p>
    <div class="reward-cards">${cardsHtml}</div>
    <button class="btn" data-action="reward-skip">Skip — take no card</button>
  </div>${overlayHtml(run, ui)}`;
}

export function renderRest(root, run, ui) {
  let body = '';
  if (ui.restMode === 'upgrade') {
    const options = run.deck.filter((d) => !d.upgraded);
    body = `<p class="screen-sub">Choose a card to temper at the lantern. Upgraded cards hit harder and protect more.</p>
      <div class="deck-grid">${options.map((inst) => cardHtml(inst, { action: 'rest-card', uid: inst.uid })).join('') || '<p>Every card is already upgraded.</p>'}</div>
      <button class="btn" data-action="rest-back">Back</button>`;
  } else {
    body = `<p class="screen-sub">A dry landing. Your lantern steadies. Rest, or temper a card?</p>
      <div class="choice-row">
        <button class="btn btn-big" data-action="rest-heal">Rest — heal ${Math.round(run.maxHp * 0.35)} HP</button>
        <button class="btn btn-big" data-action="rest-upgrade-open">Temper — upgrade a card</button>
      </div>`;
  }
  root.innerHTML = `<div class="screen center-screen">${headerBar(run, ui)}<h2 class="screen-title">Rest Landing</h2>${body}</div>${overlayHtml(run, ui)}`;
}

export function renderShop(root, run, ui) {
  const s = run.pending;
  let removeHtml = '';
  if (ui.shopMode === 'remove') {
    removeHtml = `<h3>Choose a card to remove (75 gold)</h3><div class="deck-grid">${run.deck.map((inst) => cardHtml(inst, { action: 'shop-remove-card', uid: inst.uid })).join('')}</div><button class="btn" data-action="shop-back">Back</button>`;
  }
  const cardsHtml = s.cards.map((item, i) => `<div class="shop-slot">${cardHtml(item.cardId, {})}<button class="btn btn-small" data-action="shop-card" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>${item.sold ? 'Sold' : `Buy — ${item.price} gold`}</button></div>`).join('');
  root.innerHTML = `<div class="screen center-screen">
    ${headerBar(run, ui)}
    <h2 class="screen-title">The Keeper's Stall</h2>
    <p class="screen-sub">Gold: ${run.gold}. Thinner decks draw their best cards more often.</p>
    <div class="reward-cards">${cardsHtml}</div>
    <div class="choice-row">
      ${s.relic ? `<button class="btn" data-action="shop-relic" ${s.relic.sold || run.gold < s.relic.price ? 'disabled' : ''}>${s.relic.sold ? 'Relic sold' : `${esc(RELICS[s.relic.relicId].name)} — ${s.relic.price} gold`}</button>` : ''}
      <button class="btn" data-action="shop-heal" ${s.heal.sold || run.gold < s.heal.price ? 'disabled' : ''}>${s.heal.sold ? 'Healed' : `Heal ${s.heal.amount} HP — ${s.heal.price} gold`}</button>
      <button class="btn" data-action="shop-remove-open" ${s.removal.sold || run.gold < s.removal.price ? 'disabled' : ''}>${s.removal.sold ? 'Removal used' : `Remove a card — ${s.removal.price} gold`}</button>
      <button class="btn btn-big" data-action="shop-leave">Leave the stall</button>
    </div>
    ${removeHtml}
  </div>${overlayHtml(run, ui)}`;
}

export function renderEvent(root, run, ui) {
  const ev = run.pending;
  let body = '';
  if (ev.eventResult) {
    body = `<p class="event-result">${esc(ev.eventResult)}</p><button class="btn btn-big" data-action="event-leave">Climb on</button>`;
  } else {
    body = `<p class="screen-sub event-text">${esc(ev.text)}</p><div class="choice-col">${ev.choices.map((ch, i) => `<button class="btn btn-choice" data-action="event-choice" data-index="${i}">${esc(ch.label)}</button>`).join('')}</div>`;
  }
  root.innerHTML = `<div class="screen center-screen">${headerBar(run, ui)}<h2 class="screen-title">${esc(ev.title)}</h2>${body}</div>${overlayHtml(run, ui)}`;
}

export function renderTreasure(root, run, ui) {
  const t = run.pending;
  root.innerHTML = `<div class="screen center-screen">${headerBar(run, ui)}
    <h2 class="screen-title">A Dry Chest</h2>
    <div class="treasure-art">${NODE_ICONS.treasure}</div>
    <p class="screen-sub">${t.relicId ? `Inside: <strong>${esc(RELICS[t.relicId].name)}</strong> — ${esc(RELICS[t.relicId].text)}` : `Inside: ${t.gold} gold, dry as bone.`}</p>
    <button class="btn btn-big" data-action="treasure-take">Take it and climb</button>
  </div>${overlayHtml(run, ui)}`;
}

export function renderEnd(root, run, ui) {
  const win = run.victory;
  const s = run.stats;
  root.innerHTML = `<div class="screen center-screen end-screen">
    <div class="end-bell">${NODE_ICONS.boss}</div>
    <h2 class="screen-title">${win ? 'The Ninth Bell Rings' : 'The Lantern Goes Out'}</h2>
    <p class="screen-sub">${win ? 'You relight the Ninth Bell. Its toll rolls down the flooded tower, and the water begins, at last, to fall.' : 'The flood closes over the stairs. Somewhere below, another bearer picks up a lantern.'}</p>
    <div class="stats-grid">
      <div class="stat-box"><span class="stat-num">${s.floorsCleared}</span><span>Floors cleared</span></div>
      <div class="stat-box"><span class="stat-num">${s.battlesWon}</span><span>Battles won</span></div>
      <div class="stat-box"><span class="stat-num">${s.cardsPlayed}</span><span>Cards played</span></div>
      <div class="stat-box"><span class="stat-num">${s.damageDealt}</span><span>Damage dealt</span></div>
      <div class="stat-box"><span class="stat-num">${s.turns}</span><span>Turns taken</span></div>
      <div class="stat-box"><span class="stat-num">${run.deck.length}</span><span>Final deck</span></div>
    </div>
    <button class="btn btn-big" data-action="new-run">Climb Again</button>
    <button class="btn" data-action="view-deck">View Final Deck</button>
  </div>${overlayHtml(run, ui)}`;
}

function overlayHtml(run, ui) {
  if (!ui.overlay) return '';
  const o = ui.overlay;
  const cards = o.cards.map((inst) => cardHtml(inst, {})).join('');
  return `<div class="overlay" data-action="overlay-bg"><div class="overlay-box">
    <div class="overlay-head"><h3>${esc(o.title)} (${o.cards.length})</h3><button class="btn btn-small" data-action="close-overlay">Close</button></div>
    <div class="deck-grid">${cards || '<p>No cards here.</p>'}</div>
  </div></div>`;
}

export function render(root, run, ui) {
  if (!run) { renderTitle(root, ui); return; }
  if (run.screen === 'map') renderMap(root, run, ui);
  else if (run.screen === 'combat') renderCombat(root, run, ui);
  else if (run.screen === 'reward') renderReward(root, run, ui);
  else if (run.screen === 'rest') renderRest(root, run, ui);
  else if (run.screen === 'shop') renderShop(root, run, ui);
  else if (run.screen === 'event') renderEvent(root, run, ui);
  else if (run.screen === 'treasure') renderTreasure(root, run, ui);
  else if (run.screen === 'victory' || run.screen === 'defeat') renderEnd(root, run, ui);
  else renderMap(root, run, ui);
}
