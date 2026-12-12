// relics.js — passive treasures of the tower. Effects are wired in combat.js and run.js.
export const RELICS = {
  'brass-wick': { id: 'brass-wick', name: 'Brass Wick', icon: 'wick', text: 'The first card you play each combat costs 0.' },
  'salt-charm': { id: 'salt-charm', name: 'Salt Charm', icon: 'salt', text: 'Heal 4 HP after each combat.' },
  'heavy-clapper': { id: 'heavy-clapper', name: 'Heavy Clapper', icon: 'clapper', text: 'Your attacks deal 1 more damage.' },
  'wax-heart': { id: 'wax-heart', name: 'Wax Heart', icon: 'heart', text: 'Start each combat with 7 Ward.' },
  'bell-rope': { id: 'bell-rope', name: 'Bell Rope', icon: 'rope', text: 'Draw 1 extra card on the first turn of each combat.' },
  'cinder-pocket': { id: 'cinder-pocket', name: 'Cinder Pocket', icon: 'pocket', text: 'At the start of each combat, apply 3 Scorch to ALL enemies.' },
  'flood-coin': { id: 'flood-coin', name: 'Flood Coin', icon: 'coin', text: 'Gain 25% more gold from battles.' },
  'lantern-oil': { id: 'lantern-oil', name: 'Lantern Oil', icon: 'oil', text: 'At the start of your turn, gain 2 Ward.' },
  'toll-token': { id: 'toll-token', name: 'Toll Token', icon: 'token', text: 'Whenever you play a Power, draw 2 cards.' },
  'ninth-splinter': { id: 'ninth-splinter', name: 'Ninth Splinter', icon: 'splinter', text: 'Heal 8 HP after defeating an Elite. Start boss fights with 10 Ward.' },
  'tide-lens': { id: 'tide-lens', name: 'Tide Lens', icon: 'lens', text: 'Scorch ticks deal 1 extra damage.' },
  'keeper-key': { id: 'keeper-key', name: "Keeper's Key", icon: 'key', text: 'Shop prices are 20% lower.' },
};
export function hasRelic(relics, id) { return relics.includes(id); }
export function rollRelic(rng, owned) {
  const options = Object.keys(RELICS).filter((id) => !owned.includes(id));
  if (!options.length) return null;
  return rng.pick(options);
}
