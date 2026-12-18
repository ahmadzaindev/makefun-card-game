// EMBERFALL — tuning and the four suits. Every suit is told apart by
// colour AND shape, never by text alone: flame, droplet, thorn, star.
export const W = 1280;
export const H = 720;

export const SUITS = {
  ember: { name: 'Ember', shape: 'flame', color: '#ff7a2f', deep: '#8a2c07', glow: '#ffb347' },
  tide:  { name: 'Tide',  shape: 'drop',  color: '#2fb7ff', deep: '#0a4a72', glow: '#8fe3ff' },
  thorn: { name: 'Thorn', shape: 'thorn', color: '#53d769', deep: '#14532d', glow: '#a7f3b8' },
  star:  { name: 'Star',  shape: 'star',  color: '#ffd23f', deep: '#7a5200', glow: '#ffe89a' },
};
export const SUIT_KEYS = Object.keys(SUITS);

export const TUNING = {
  startHeart: 24,
  handSize: 5,
  boardMax: 4,
  energyStart: 3,
  energyMax: 7,
  flameMax: 12,      // shared candle: every card played feeds it
  flameReset: 4,     // after a FLARE the candle settles here
  flareMelt: 2,      // a FLARE melts every spirit on both boards
  meltPerStrike: 1,  // spirits are wax: striking melts them by 1
  resonance: 2,      // same suit as your previous card this turn: +2
  fatigueStart: 1,   // empty deck: drawing hurts, and grows
};

export const DIFFICULTIES = {
  spark:   { label: 'SPARK',   keeperHeart: 20, keeperEnergyBonus: 0, keeperDraws: 1, blurb: 'A gentle Keeper. Learn the melt.' },
  flame:   { label: 'FLAME',   keeperHeart: 24, keeperEnergyBonus: 0, keeperDraws: 1, blurb: 'The true duel. Even wax, even odds.' },
  inferno: { label: 'INFERNO', keeperHeart: 28, keeperEnergyBonus: 1, keeperDraws: 2, blurb: 'The Keeper burns hotter. Good luck.' },
};
