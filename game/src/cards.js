// The card pool. A card is a spirit (stays on the table, strikes each
// turn, melts as it strikes) or a spell (fires once). Costs feed the
// shared candle flame, so even a cheap card is a decision.
export const CARD_POOL = [
  // Ember — raw fire
  { id: 'cinder-imp',   name: 'Cinder Imp',   suit: 'ember', kind: 'spirit', cost: 1, power: 2, text: 'Strikes for 2, then melts.' },
  { id: 'flare-hound',  name: 'Flare Hound',  suit: 'ember', kind: 'spirit', cost: 2, power: 3, text: 'Strikes for 3, then melts.' },
  { id: 'magma-knight', name: 'Magma Knight', suit: 'ember', kind: 'spirit', cost: 4, power: 6, text: 'A wall of living lava.' },
  { id: 'spark-bolt',   name: 'Spark Bolt',   suit: 'ember', kind: 'spell',  cost: 2, power: 3, text: 'Burn the foe for 3 now.' },
  { id: 'wildfire',     name: 'Wildfire',     suit: 'ember', kind: 'spell',  cost: 4, power: 5, text: 'Burn the foe for 5 now.' },
  // Tide — flow and mending
  { id: 'mist-sprite',  name: 'Mist Sprite',  suit: 'tide', kind: 'spirit', cost: 1, power: 2, text: 'Small, quick, everywhere.' },
  { id: 'wave-rider',   name: 'Wave Rider',   suit: 'tide', kind: 'spirit', cost: 3, power: 4, text: 'Rides in. Strikes. Melts.' },
  { id: 'deep-leviathan', name: 'Deep Leviathan', suit: 'tide', kind: 'spirit', cost: 5, power: 7, text: 'The tide, given teeth.' },
  { id: 'rain-mend',    name: 'Rain Mend',    suit: 'tide', kind: 'spell',  cost: 2, power: 4, text: 'Heal your heart for 4.' },
  { id: 'second-wind',  name: 'Second Wind',  suit: 'tide', kind: 'spell',  cost: 1, power: 2, text: 'Draw 2 cards.' },
  // Thorn — ward and patience
  { id: 'briar-cub',    name: 'Briar Cub',    suit: 'thorn', kind: 'spirit', cost: 1, power: 2, text: 'Cute. Mostly thorns.' },
  { id: 'thorn-golem',  name: 'Thorn Golem',  suit: 'thorn', kind: 'spirit', cost: 3, power: 5, text: 'Slow wax, sharp edges.' },
  { id: 'elder-treant', name: 'Elder Treant', suit: 'thorn', kind: 'spirit', cost: 5, power: 8, text: 'It remembers every fire.' },
  { id: 'bark-ward',    name: 'Bark Ward',    suit: 'thorn', kind: 'spell',  cost: 2, power: 5, text: 'Gain 5 ward (blocks strikes).' },
  { id: 'sap-surge',    name: 'Sap Surge',    suit: 'thorn', kind: 'spell',  cost: 3, power: 3, text: 'Your spirits gain +3 power.' },
  // Star — light tricks
  { id: 'lantern-moth', name: 'Lantern Moth', suit: 'star', kind: 'spirit', cost: 2, power: 3, text: 'Drawn to your flame.' },
  { id: 'comet-fox',    name: 'Comet Fox',    suit: 'star', kind: 'spirit', cost: 3, power: 5, text: 'Fast as a falling star.' },
  { id: 'dawn-phoenix', name: 'Dawn Phoenix', suit: 'star', kind: 'spirit', cost: 6, power: 9, text: 'Burns brightest, last.' },
  { id: 'starfall',     name: 'Starfall',     suit: 'star', kind: 'spell',  cost: 3, power: 4, text: 'Burn the foe for 4 now.' },
  { id: 'wish',         name: 'Small Wish',   suit: 'star', kind: 'spell',  cost: 2, power: 3, text: 'Heal 3 and draw 1.' },
];

const byId = new Map(CARD_POOL.map((c) => [c.id, c]));
export function cardDef(id) { return byId.get(id); }

// Two copies of a 12-card core plus one of the rest: a 26-card deck
// where cheap spirits are common and the giants are a real draw.
const CORE = ['cinder-imp', 'mist-sprite', 'briar-cub', 'lantern-moth',
  'flare-hound', 'wave-rider', 'thorn-golem', 'comet-fox',
  'spark-bolt', 'rain-mend', 'bark-ward', 'second-wind'];

export function buildDeck(rng) {
  const ids = [...CORE, ...CORE,
    'magma-knight', 'deep-leviathan', 'elder-treant', 'dawn-phoenix',
    'wildfire', 'starfall', 'sap-surge', 'wish', 'spark-bolt', 'rain-mend'];
  const deck = ids.map((id, i) => ({ uid: `${id}#${i}`, def: byId.get(id) }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
