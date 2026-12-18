// Headless checks for the card pool and a full AI-vs-AI duel loop that
// mirrors the browser rules: 3 sunlight a turn, draw back to 5, shield soaks
// damage, poison ticks and decays, first crown to 0 petals loses.
import assert from 'node:assert';
import { CARDS, RIVALS, buildDeck, mulberry32 } from '../game/src/cards.js';

assert.equal(CARDS.length, 14, 'card pool size');
for (const c of CARDS) {
  assert.ok(c.cost >= 0 && c.cost <= 3, `${c.id} cost in range`);
  assert.ok(c.text.includes('<b>'), `${c.id} text states its numbers`);
}
assert.equal(RIVALS.length, 3, 'three rivals');

const rng = mulberry32(7);
const deck = buildDeck(rng);
assert.equal(deck.length, 30, 'deck is 30 cards');
const again = buildDeck(mulberry32(7));
assert.deepEqual(deck.map((c) => c.id), again.map((c) => c.id), 'seeded shuffle is stable');

function combatant(hp, r) {
  return { hp, maxHp: hp, shield: 0, poison: 0, sun: 0, deck: buildDeck(r), hand: [], discard: [] };
}
function draw(who, n) {
  while (n-- > 0 && who.hand.length < 7) {
    if (!who.deck.length) { who.deck = who.discard.splice(0); if (!who.deck.length) return; }
    who.hand.push(who.deck.pop());
  }
}
function play(me, them, card) {
  if (card.dmg) {
    const soaked = Math.min(them.shield, card.dmg);
    them.shield -= soaked;
    them.hp = Math.max(0, them.hp - (card.dmg - soaked));
  }
  if (card.poison) them.poison += card.poison;
  if (card.shield) me.shield += card.shield;
  if (card.heal) me.hp = Math.min(me.maxHp, me.hp + card.heal);
  if (card.sun) me.sun += card.sun;
  if (card.draw) draw(me, card.draw);
}

for (const rival of RIVALS) {
  const r = mulberry32(42);
  const a = combatant(30, r);
  const b = combatant(rival.hp, r);
  draw(a, 5); draw(b, 5);
  let turns = 0;
  while (a.hp > 0 && b.hp > 0 && turns < 200) {
    for (const [me, them] of [[a, b], [b, a]]) {
      if (me.hp <= 0 || them.hp <= 0) break;
      if (me.poison) { me.hp = Math.max(0, me.hp - me.poison); me.poison -= 1; }
      if (me.hp <= 0) break;
      me.sun = 3;
      draw(me, Math.max(0, 5 - me.hand.length));
      let guard = 0;
      while (guard++ < 12) {
        const i = me.hand.findIndex((c) => c.cost <= me.sun);
        if (i < 0) break;
        const [card] = me.hand.splice(i, 1);
        me.sun -= card.cost;
        me.discard.push(card);
        play(me, them, card);
        if (them.hp <= 0) break;
      }
    }
    turns += 1;
  }
  assert.ok(turns < 200, `duel vs ${rival.name} terminates`);
  assert.ok(a.hp === 0 || b.hp === 0, `duel vs ${rival.name} has a winner in ${turns} turns`);
  console.log(`vs ${rival.name}: ${turns} turns, petals ${a.hp} vs ${b.hp}`);
}
console.log('all logic checks passed');
