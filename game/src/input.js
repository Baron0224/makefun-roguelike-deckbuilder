// input.js — mouse and keyboard. Click a card to select it; targeted cards then
// wait for an enemy click. Keys 1-9 select/play, E or Space ends the turn,
// Esc cancels or closes overlays, M mutes.
import { cardOf, canPlay } from './combat.js';
import { sfx } from './audio.js';

export function bindInput(root, app) {
  root.addEventListener('click', (ev) => {
    sfx.init();
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    handleAction(action, el.dataset, app);
  });
  document.addEventListener('keydown', (ev) => {
    const run = app.run;
    if (ev.key === 'Escape') {
      if (app.ui.overlay) { app.ui.overlay = null; app.refresh(); }
      else if (app.ui.selectedCard !== null) { app.ui.selectedCard = null; app.refresh(); }
      return;
    }
    if (ev.key === 'm' || ev.key === 'M') { app.ui.muted = sfx.toggleMute(); app.refresh(); return; }
    if (!run || run.screen !== 'combat' || run.combat.over) return;
    if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
      ev.preventDefault();
      app.endTurn();
      return;
    }
    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= 9) {
      const idx = n - 1;
      if (idx < run.combat.hand.length) selectOrPlay(idx, app);
    }
  });
}

function selectOrPlay(index, app) {
  const run = app.run;
  const c = run.combat;
  if (!canPlay(c, index)) { sfx.click(); return; }
  const card = cardOf(c.hand[index]);
  if (card.target === 'enemy') {
    app.ui.selectedCard = app.ui.selectedCard === index ? null : index;
    sfx.click();
    app.refresh();
  } else {
    app.playCard(index, null);
  }
}

function handleAction(action, data, app) {
  const run = app.run;
  switch (action) {
    case 'start-run': sfx.bell(); app.startRun(); break;
    case 'new-run': sfx.bell(); app.startRun(true); break;
    case 'mute': app.ui.muted = sfx.toggleMute(); app.refresh(); break;
    case 'map-node': sfx.click(); app.enterNode(data.id); break;
    case 'card': selectOrPlay(parseInt(data.index, 10), app); break;
    case 'enemy': {
      const sel = app.ui.selectedCard;
      if (sel !== null && sel !== undefined) app.playCard(sel, parseInt(data.index, 10));
      break;
    }
    case 'end-turn': app.endTurn(); break;
    case 'pile': app.openPile(data.pile); break;
    case 'view-deck': app.openDeck(); break;
    case 'close-overlay': app.ui.overlay = null; app.refresh(); break;
    case 'overlay-bg': if (data.action === 'overlay-bg') { app.ui.overlay = null; app.refresh(); } break;
    case 'reward-card': sfx.coin(); app.takeReward(parseInt(data.index, 10)); break;
    case 'reward-skip': app.takeReward(-1); break;
    case 'rest-heal': app.restHeal(); break;
    case 'rest-upgrade-open': app.ui.restMode = 'upgrade'; app.refresh(); break;
    case 'rest-back': app.ui.restMode = null; app.refresh(); break;
    case 'rest-card': app.restUpgrade(data.uid); break;
    case 'shop-card': app.shopCard(parseInt(data.index, 10)); break;
    case 'shop-relic': app.shopRelic(); break;
    case 'shop-heal': app.shopHeal(); break;
    case 'shop-remove-open': app.ui.shopMode = 'remove'; app.refresh(); break;
    case 'shop-back': app.ui.shopMode = null; app.refresh(); break;
    case 'shop-remove-card': app.shopRemove(data.uid); break;
    case 'shop-leave': app.shopLeave(); break;
    case 'event-choice': app.eventChoice(parseInt(data.index, 10)); break;
    case 'event-leave': app.eventLeave(); break;
    case 'treasure-take': sfx.coin(); app.treasureTake(); break;
    default: break;
  }
}
