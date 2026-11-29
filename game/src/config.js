// Duel Arena — shared tuning: arena size, round rules, moves and fighters.
// One clear job: every number the rest of the game balances against lives here.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 592,
  leftBound: 70,
  rightBound: 1210,
};

export const ROUND_TIME = 60; // seconds on the round clock
export const ROUNDS_TO_WIN = 2; // first to two rounds takes the match
export const MAX_METER = 100;

// A move: damage, reach in pixels, frame timings at 60fps, freeze on hit,
// knockback in pixels per frame, meter gained on landing it.
export const MOVES = {
  punch: { damage: 6, range: 82, startup: 5, active: 4, recovery: 10, hitstop: 70, knockback: 5, meter: 9, sound: 'punch' },
  kick: { damage: 11, range: 112, startup: 9, active: 5, recovery: 17, hitstop: 120, knockback: 11, meter: 13, sound: 'kick' },
  bolt: { damage: 9, range: 999, startup: 14, active: 2, recovery: 24, hitstop: 90, knockback: 7, meterCost: 30, speed: 10, sound: 'bolt' },
};

export const BLOCK_CHIP = 2; // damage a blocked hit still deals
export const GRAVITY = 0.85;
export const WALK_PUSH = 2.2; // how far a walking fighter shoves the other

// The two fighters: same skeleton, different bodies, speeds and colours.
// Ember is a broad forge brawler; Tide is a tall, quick current-fighter.
export const FIGHTERS = {
  ember: {
    key: 'ember',
    name: 'EMBER',
    title: 'the Forge Brawler',
    color: '#ff7a1a',
    dark: '#a82a00',
    light: '#ffd23f',
    accent: '#ff4d00',
    boltColor: '#ffb347',
    boltName: 'Emberbolt',
    walkSpeed: 3.4,
    jumpPower: 13.5,
    width: 78,
    height: 152,
    crouchHeight: 104,
    build: 'broad', // wide shoulders, flame crest
  },
  tide: {
    key: 'tide',
    name: 'TIDE',
    title: 'the Deep Current',
    color: '#19b8d8',
    dark: '#075e8c',
    light: '#8ff0ff',
    accent: '#00e5ff',
    boltColor: '#4de3ff',
    boltName: 'Tide surge',
    walkSpeed: 3.9,
    jumpPower: 14.5,
    width: 62,
    height: 172,
    crouchHeight: 112,
    build: 'slim', // tall and lean, wave crest
  },
};

export const CONTROLS = {
  p1: [
    ['A / D', 'Move'],
    ['W', 'Jump'],
    ['S', 'Block'],
    ['F', 'Punch'],
    ['G', 'Kick'],
    ['H', 'Emberbolt'],
  ],
  p2: [
    ['← / →', 'Move'],
    ['↑', 'Jump'],
    ['↓', 'Block'],
    ['K', 'Punch'],
    ['L', 'Kick'],
    ['O', 'Tide surge'],
  ],
};
