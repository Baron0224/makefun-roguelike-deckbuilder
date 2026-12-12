// main.js — boot, app state, and the glue between input, logic, and rendering.
import { createRun, startNode, finishCombat, takeRewardCard, restHeal, restUpgrade, reachableNodes, shopBuyCard, shopBuyRelic, shopHeal, shopRemove, leaveShop, takeTreasure, chooseEvent, leaveEvent } from './run.js';
import { playCard, endTurn, cardOf } from './combat.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get('seed') || '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 900000) + 1000;
const shot = params.get('shot');

const app = {
  run: null,
  ui: { seed, muted: false, selectedCard: null, floaters: [], flash: new Set(), overlay: null, log: '', shake: false, restMode: null, shopMode: null, frozen: false },
  floaterTimer: null,

  refresh() {
    if (this.run) this.run.reachableIds = reachableNodes(this.run).map((n) => n.id);
    render(root, this.run, this.ui);
  },

  startRun(newSeed) {
    const s = newSeed ? Math.floor(Math.random() * 900000) + 1000 : seed;
    this.ui.seed = s;
    this.run = createRun(s);
    this.ui.selectedCard = null; this.ui.floaters = []; this.ui.log = ''; this.ui.restMode = null; this.ui.shopMode = null;
    this.refresh();
  },

  enterNode(id) {
    const result = startNode(this.run, id);
    this.ui.log = '';
    if (result && result.screen === 'combat') {
      const names = this.run.combat.enemies.map((e) => e.name).join(' and ');
      this.ui.log = `${names} ${this.run.combat.enemies.length > 1 ? 'rise' : 'rises'} from the floodwater. Read the intent, then play your cards.`;
      if (this.run.combat.kind === 'boss') sfx.bell();
    }
    this.refresh();
  },

  applyEvents(events, logText) {
    const floaters = [];
    const flash = new Set();
    let shake = false;
    for (const e of events) {
      if (e.t === 'damage') { floaters.push({ target: e.target, text: '-' + e.hpLoss, kind: e.scorch ? 'scorch' : 'damage' }); if (typeof e.target === 'number') flash.add(e.target); if (e.target === 'player' && e.hpLoss >= 8) shake = true; }
      else if (e.t === 'ward' && e.v > 0) floaters.push({ target: e.target, text: '+' + e.v + ' Ward', kind: 'ward' });
      else if (e.t === 'scorch') floaters.push({ target: e.target, text: 'Scorch ' + e.v, kind: 'scorch' });
      else if (e.t === 'heal') floaters.push({ target: e.target, text: '+' + e.v + ' HP', kind: 'heal' });
      else if (e.t === 'enemyDown') floaters.push({ target: e.target, text: 'Silenced', kind: 'damage' });
    }
    this.ui.floaters = floaters;
    this.ui.flash = flash;
    this.ui.shake = shake;
    if (logText) this.ui.log = logText;
    this.refresh();
    if (this.floaterTimer) clearTimeout(this.floaterTimer);
    this.floaterTimer = setTimeout(() => { this.ui.floaters = []; this.ui.flash = new Set(); this.ui.shake = false; this.refresh(); }, 1100);
  },

  playCard(index, target) {
    const c = this.run.combat;
    const inst = c.hand[index];
    if (!inst) return;
    const card = cardOf(inst);
    const res = playCard(c, index, target === null ? 0 : target);
    if (!res.ok) return;
    this.ui.selectedCard = null;
    if (card.type === 'attack') sfx.hit(); else if (card.type === 'power') sfx.bell(); else sfx.play();
    if (res.events.some((e) => e.t === 'scorch')) sfx.scorch();
    if (res.events.some((e) => e.t === 'ward')) sfx.ward();
    const targetName = target !== null && c.enemies[target] ? c.enemies[target].name : '';
    this.applyEvents(res.events, `${card.name}${targetName ? ' hits ' + targetName : ''}. ${c.over ? '' : 'Energy ' + c.player.energy + ' left.'}`);
    this.afterCombatMaybe();
  },

  endTurn() {
    const c = this.run.combat;
    if (!c || c.over) return;
    this.ui.selectedCard = null;
    const events = endTurn(c);
    if (events.some((e) => e.t === 'enemyAttack')) sfx.hit();
    this.applyEvents(events, c.over ? '' : `Turn ${c.turn}. The enemies show their next move above their heads.`);
    this.afterCombatMaybe();
  },

  afterCombatMaybe() {
    const c = this.run.combat;
    if (!c || !c.over) return;
    if (c.won) sfx.victory(); else sfx.defeat();
    setTimeout(() => {
      finishCombat(this.run);
      this.ui.floaters = []; this.ui.flash = new Set(); this.ui.shake = false;
      this.refresh();
    }, 900);
  },

  openPile(pile) {
    const c = this.run.combat;
    const piles = { draw: ['Draw Pile', c.drawPile], discard: ['Discard Pile', c.discard], exhaust: ['Exhaust Pile', c.exhaustPile] };
    const entry = piles[pile];
    if (entry) { this.ui.overlay = { title: entry[0], cards: entry[1].slice() }; sfx.click(); this.refresh(); }
  },
  openDeck() {
    this.ui.overlay = { title: 'Your Deck', cards: this.run.deck.slice() };
    sfx.click(); this.refresh();
  },

  takeReward(index) {
    const cards = this.run.pending.cards;
    takeRewardCard(this.run, index >= 0 ? cards[index] : null);
    this.refresh();
  },
  restHeal() { const amount = restHeal(this.run); this.ui.log = ''; sfx.ward(); this.refresh(); return amount; },
  restUpgrade(uid) { restUpgrade(this.run, uid); this.ui.restMode = null; sfx.bell(); this.refresh(); },
  shopCard(i) { if (shopBuyCard(this.run, i)) sfx.coin(); this.refresh(); },
  shopRelic() { if (shopBuyRelic(this.run)) sfx.coin(); this.refresh(); },
  shopHeal() { if (shopBuyHealOk(this.run)) sfx.ward(); this.refresh(); },
  shopRemove(uid) { if (shopRemove(this.run, uid)) { sfx.coin(); this.ui.shopMode = null; } this.refresh(); },
  shopLeave() { leaveShop(this.run); this.ui.shopMode = null; this.refresh(); },
  eventChoice(i) { chooseEvent(this.run, i); sfx.click(); this.refresh(); },
  eventLeave() { leaveEvent(this.run); this.refresh(); },
  treasureTake() { takeTreasure(this.run); this.refresh(); },
};

function shopBuyHealOk(run) { return shopHeal(run); }

if (shot) {
  const staged = stageShot(shot, seed);
  app.run = staged.run;
  Object.assign(app.ui, staged.ui);
  app.refresh();
} else {
  app.refresh();
}
bindInput(root, app);
