// Card pool, rival definitions, and the seeded shuffle for Verdant Crown.
//
// Every card is one of five suits (ember, leaf, tide, stone, bloom) and does
// exactly what its text says: damage, shield, healing, poison, sunlight or
// card draw. Costs are sunlight, refilled to 3 at the start of each turn.

export const CARDS = [
  { id: 'thorn',    name: 'Thorn Lash',    suit: 'leaf',  glyph: '\u{1F33F}', cost: 1, kind: 'attack', dmg: 5,
    text: 'Deal <b>5</b> damage.' },
  { id: 'ember',    name: 'Ember Seed',    suit: 'ember', glyph: '\u{1F525}', cost: 1, kind: 'attack', dmg: 4, poison: 1,
    text: 'Deal <b>4</b> damage and plant <b>1</b> poison.' },
  { id: 'bark',     name: 'Bark Aegis',    suit: 'stone', glyph: '\u{1F6E1}\uFE0F', cost: 1, kind: 'guard', shield: 7,
    text: 'Gain <b>7</b> shield.' },
  { id: 'dew',      name: 'Morning Dew',   suit: 'tide',  glyph: '\u{1F4A7}', cost: 1, kind: 'mend', heal: 6,
    text: 'Restore <b>6</b> petals.' },
  { id: 'sunbeam',  name: 'Sunbeam',       suit: 'bloom', glyph: '\u2600\uFE0F', cost: 0, kind: 'surge', sun: 2,
    text: 'Gain <b>2</b> sunlight this turn.' },
  { id: 'sprout',   name: 'Quick Sprout',  suit: 'leaf',  glyph: '\u{1F331}', cost: 0, kind: 'surge', draw: 2,
    text: 'Draw <b>2</b> cards.' },
  { id: 'briar',    name: 'Briar Volley',  suit: 'leaf',  glyph: '\u{1F3F9}', cost: 2, kind: 'attack', dmg: 9,
    text: 'Deal <b>9</b> damage.' },
  { id: 'venom',    name: 'Nightshade',    suit: 'bloom', glyph: '\u{1F347}', cost: 2, kind: 'attack', dmg: 3, poison: 3,
    text: 'Deal <b>3</b> damage and plant <b>3</b> poison.' },
  { id: 'canopy',   name: 'Canopy Wall',   suit: 'stone', glyph: '\u{1F333}', cost: 2, kind: 'guard', shield: 13,
    text: 'Gain <b>13</b> shield.' },
  { id: 'bloom',    name: 'Second Bloom',  suit: 'bloom', glyph: '\u{1F338}', cost: 2, kind: 'mend', heal: 11,
    text: 'Restore <b>11</b> petals.' },
  { id: 'tide',     name: 'Tidal Root',    suit: 'tide',  glyph: '\u{1F30A}', cost: 2, kind: 'attack', dmg: 6, heal: 4,
    text: 'Deal <b>6</b> damage and restore <b>4</b> petals.' },
  { id: 'wildfire', name: 'Wildfire Crown', suit: 'ember', glyph: '\u{1F451}', cost: 3, kind: 'attack', dmg: 15,
    text: 'Deal <b>15</b> damage. The crown burns.' },
  { id: 'photosyn', name: 'Photosynthesis', suit: 'leaf', glyph: '\u{1F33B}', cost: 1, kind: 'surge', sun: 1, draw: 1,
    text: 'Gain <b>1</b> sunlight and draw <b>1</b> card.' },
  { id: 'stonefall', name: 'Stonefall',    suit: 'stone', glyph: '\u{1FAA8}', cost: 3, kind: 'attack', dmg: 11, shield: 6,
    text: 'Deal <b>11</b> damage and gain <b>6</b> shield.' },
];

export const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A 30-card deck: cheap staples in triplicate, finishers once or twice.
const RECIPE = [
  ['thorn', 3], ['ember', 3], ['bark', 3], ['dew', 2], ['sunbeam', 2],
  ['sprout', 2], ['briar', 3], ['venom', 2], ['canopy', 2], ['bloom', 2],
  ['tide', 2], ['photosyn', 2], ['wildfire', 1], ['stonefall', 1],
];

export function buildDeck(rng) {
  const deck = [];
  for (const [id, n] of RECIPE) for (let i = 0; i < n; i++) deck.push(byId[id]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const RIVALS = [
  { id: 'pip', face: '\u{1F430}', name: 'Pip', title: 'the Seedling', hp: 24,
    blurb: 'A gentle first duel.', skill: 0.35 },
  { id: 'moss', face: '\u{1F989}', name: 'Mother Moss', title: 'Warden of the Hollow', hp: 30,
    blurb: 'Patient, thorny, fair.', skill: 0.65 },
  { id: 'ash', face: '\u{1F98A}', name: 'Ash', title: 'the Crownburner', hp: 36,
    blurb: 'Plays to end you fast.', skill: 0.92 },
];

// Small deterministic PRNG so ?seed= reproduces a duel (and screenshots).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
