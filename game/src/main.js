// Verdant Crown — a complete single-player card duel against a rival AI.
//
// Rules in one breath: both crowns start with a pool of petals (health).
// Each turn you refill to 3 sunlight, draw back up to 5 cards, and play any
// cards you can afford — attacks wilt the rival, guards raise shield that
// soaks damage, mends restore petals, poison ticks at the start of a turn.
// Reduce the rival to 0 petals to win; fall to 0 yourself and you lose.
import { RIVALS, buildDeck, mulberry32 } from './cards.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 100000));
const shot = params.get('shot'); // title | play | win | loss — screenshot poses
let rng = mulberry32(seed);

const HAND_MAX = 7;
const SUN_PER_TURN = 3;

let rival = RIVALS[1];
let state = null;
let busy = false; // true while animations / the rival's turn resolve

function freshCombatant(name, face, title, hp) {
  return {
    name, face, title, hp, maxHp: hp, shield: 0, poison: 0,
    deck: buildDeck(rng), hand: [], discard: [], sun: 0,
  };
}

function newDuel() {
  rng = mulberry32(seed + Math.floor(Math.random() * 0)); // same seed, same shuffle
  state = {
    turn: 1,
    phase: 'player',
    player: freshCombatant('You', '\u{1F9D1}\u200D\u{1F33E}', 'Keeper of the Crown', 30),
    foe: freshCombatant(rival.name, rival.face, rival.title, rival.hp),
    played: 0, damageDealt: 0, over: false,
  };
  drawCards(state.player, 5);
  drawCards(state.foe, 5);
  state.player.sun = SUN_PER_TURN;
  log(`A duel begins. ${rival.name} ${rival.title} unfurls ${rival.hp} petals. Your move.`);
  render();
}

function drawCards(who, n) {
  for (let i = 0; i < n; i++) {
    if (who.hand.length >= HAND_MAX) return;
    if (who.deck.length === 0) {
      who.deck = who.discard.splice(0);
      for (let k = who.deck.length - 1; k > 0; k--) {
        const j = Math.floor(rng() * (k + 1));
        [who.deck[k], who.deck[j]] = [who.deck[j], who.deck[k]];
      }
      if (who.deck.length === 0) return;
    }
    who.hand.push(who.deck.pop());
  }
}

function log(text) { $('log').textContent = text; }

function banner(text) {
  const el = $('banner');
  el.textContent = text;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 1100);
}

function floatNum(anchorEl, text, color) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${r.left + r.width / 2 - 20}px`;
  el.style.top = `${r.top + 6}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

// Apply one card's effects. `me` plays it, `them` receives the hostile parts.
// Returns a sentence describing what happened, for the table log.
function applyCard(me, them, card, meBar, themBar) {
  const parts = [];
  if (card.dmg) {
    const soaked = Math.min(them.shield, card.dmg);
    them.shield -= soaked;
    const through = card.dmg - soaked;
    them.hp = Math.max(0, them.hp - through);
    if (me === state.player) state.damageDealt += through;
    parts.push(soaked
      ? `${card.dmg} damage (${soaked} soaked by shield)`
      : `${through} damage`);
    floatNum(themBar, `-${card.dmg}`, '#ff9d7a');
    themBar.classList.remove('shake'); void themBar.offsetWidth; themBar.classList.add('shake');
    sfx.hit();
  }
  if (card.poison) {
    them.poison += card.poison;
    parts.push(`${card.poison} poison planted`);
    sfx.poison();
  }
  if (card.shield) {
    me.shield += card.shield;
    parts.push(`+${card.shield} shield`);
    floatNum(meBar, `+${card.shield} \u{1F6E1}`, '#a9d8ff');
    sfx.shield();
  }
  if (card.heal) {
    const healed = Math.min(card.heal, me.maxHp - me.hp);
    me.hp += healed;
    parts.push(`+${healed} petals restored`);
    floatNum(meBar, `+${healed}`, '#a8e88a');
    sfx.heal();
  }
  if (card.sun) { me.sun += card.sun; parts.push(`+${card.sun} sunlight`); }
  if (card.draw) { drawCards(me, card.draw); parts.push(`drew ${card.draw}`); sfx.draw(); }
  return parts.join(', ');
}

function checkEnd() {
  if (state.foe.hp <= 0) return endDuel(true);
  if (state.player.hp <= 0) return endDuel(false);
  return false;
}

function endDuel(won) {
  state.over = true;
  busy = false;
  if (won) sfx.win(); else sfx.lose();
  $('end-screen').classList.toggle('lost', !won);
  $('end-emblem').textContent = won ? '\u{1F451}' : '\u{1F940}';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-text').textContent = won
    ? `${rival.name}'s crown wilts to the last petal. The greenhouse bows to you, Keeper.`
    : `Your crown scatters on the stone. ${rival.name} keeps the light — this time.`;
  $('end-stats').innerHTML = [
    [state.turn, 'turns'], [state.played, 'cards played'],
    [state.damageDealt, 'damage dealt'], [`${state.player.hp}/${state.player.maxHp}`, 'petals left'],
  ].map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
  setTimeout(() => show('end-screen'), 650);
  return true;
}

function show(id) {
  for (const s of ['title-screen', 'duel-screen', 'end-screen']) {
    $(s).classList.toggle('hidden', s !== id);
  }
}

// ---------- player actions ----------
function playCard(index) {
  if (!state || state.over || busy || state.phase !== 'player') return;
  const me = state.player;
  const card = me.hand[index];
  if (!card) return;
  if (card.cost > me.sun) {
    sfx.denied();
    log(`Not enough sunlight for ${card.name} — it costs ${card.cost}, you have ${me.sun}.`);
    return;
  }
  busy = true;
  me.sun -= card.cost;
  me.hand.splice(index, 1);
  me.discard.push(card);
  state.played += 1;
  sfx.play();
  const what = applyCard(me, state.foe, card, $('player-bar'), $('foe-bar'));
  log(`You play ${card.name}: ${what}.`);
  render();
  setTimeout(() => { busy = false; checkEnd(); render(); }, 420);
}

function endTurn() {
  if (!state || state.over || busy || state.phase !== 'player') return;
  state.phase = 'foe';
  sfx.turn();
  banner(`${rival.name.toUpperCase()}'S TURN`);
  render();
  setTimeout(foeTurn, 750);
}

// ---------- rival AI ----------
// Score each affordable card by how much it swings the duel, add noise scaled
// by (1 - skill) so weaker rivals misplay, then greedily play the best while
// sunlight lasts. Healing is worthless at full health; lethal is priceless.
function cardValue(me, them, card) {
  let v = 0;
  if (card.dmg) v += Math.min(card.dmg, them.hp + them.shield) * 1.15;
  if (card.dmg && card.dmg - them.shield >= them.hp) v += 100;
  if (card.poison) v += card.poison * 2.2;
  if (card.shield) v += card.shield * 0.72;
  if (card.heal) v += Math.min(card.heal, me.maxHp - me.hp) * 0.95;
  if (card.sun) v += card.sun * 1.6;
  if (card.draw) v += card.draw * 1.8;
  return v - card.cost * 0.4;
}

function foeTurn() {
  const me = state.foe;
  const them = state.player;
  if (tickPoison(me, $('foe-bar'))) return; // poison may finish the rival
  me.sun = SUN_PER_TURN;
  drawCards(me, Math.max(0, 5 - me.hand.length));
  render();

  const step = () => {
    if (state.over) return;
    const options = me.hand
      .map((card, i) => ({ card, i, v: cardValue(me, them, card) + rng() * 9 * (1 - rival.skill) }))
      .filter((o) => o.card.cost <= me.sun && o.v > 0.5)
      .sort((a, b) => b.v - a.v);
    if (options.length === 0) return startPlayerTurn();
    const { card, i } = options[0];
    me.sun -= card.cost;
    me.hand.splice(i, 1);
    me.discard.push(card);
    sfx.play();
    const what = applyCard(me, them, card, $('foe-bar'), $('player-bar'));
    log(`${rival.name} plays ${card.name}: ${what}.`);
    render();
    if (checkEnd()) return;
    setTimeout(step, 780);
  };
  setTimeout(step, 420);
}

function tickPoison(who, bar) {
  if (who.poison <= 0) return false;
  who.hp = Math.max(0, who.hp - who.poison);
  floatNum(bar, `-${who.poison} \u2620`, '#c6f08a');
  log(`Poison wilts ${who.name} for ${who.poison}.`);
  who.poison = Math.max(0, who.poison - 1);
  sfx.poison();
  render();
  return checkEnd();
}

function startPlayerTurn() {
  state.turn += 1;
  state.phase = 'player';
  const me = state.player;
  if (tickPoison(me, $('player-bar'))) return;
  me.sun = SUN_PER_TURN;
  drawCards(me, Math.max(0, 5 - me.hand.length));
  sfx.turn();
  banner('YOUR TURN');
  log(`Turn ${state.turn}. Sunlight refills, your hand blooms back to ${me.hand.length}.`);
  render();
}

// ---------- rendering ----------
function combatantBar(who, isPlayer) {
  const hpPct = Math.max(0, (who.hp / who.maxHp) * 100);
  const badges = [
    who.shield ? `<span class="badge shield">\u{1F6E1} ${who.shield} shield</span>` : '',
    who.poison ? `<span class="badge poison">\u2620 ${who.poison} poison</span>` : '',
    isPlayer
      ? `<span class="badge sun">\u2600 ${who.sun} sunlight</span>`
      : `<span class="badge">\u{1F0CF} ${who.hand.length} in hand</span>`,
    `<span class="badge">deck ${who.deck.length}</span>`,
  ].join('');
  return `
    <div class="portrait">${who.face}</div>
    <div class="who"><div class="name">${who.name}</div><div class="sub">${who.title}</div></div>
    <div class="meters"><div class="meter"><span>\u{1F33A}</span>
      <div class="bar"><div class="fill hp-fill${isPlayer ? ' player' : ''}" style="width:${hpPct}%"></div></div>
      <span class="num">${who.hp} / ${who.maxHp}</span></div></div>
    <div class="badges">${badges}</div>`;
}

function cardEl(card, index, playable) {
  const el = document.createElement('button');
  el.className = 'card' + (playable ? '' : ' unaffordable');
  const n = state.player.hand.length;
  const tilt = (index - (n - 1) / 2) * 3.2;
  const lift = Math.abs(index - (n - 1) / 2) * 7;
  el.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
  el.innerHTML = `
    <span class="cost">${card.cost}</span><span class="key">${index + 1}</span>
    <div class="art ${card.suit}">${card.glyph}</div>
    <div class="cname">${card.name}</div>
    <div class="ctype">${card.suit} &middot; ${card.kind}</div>
    <div class="ctext">${card.text}</div>`;
  el.title = `${card.name} — costs ${card.cost} sunlight`;
  el.addEventListener('click', () => playCard(index));
  return el;
}

function render() {
  if (!state) return;
  $('foe-bar').innerHTML = combatantBar(state.foe, false);
  $('player-bar').innerHTML = combatantBar(state.player, true);
  const foeHand = $('foe-hand');
  foeHand.innerHTML = '';
  state.foe.hand.forEach((_, i) => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = '\u10087';
    const n = state.foe.hand.length;
    back.style.transform = `rotate(${(i - (n - 1) / 2) * -3}deg) translateY(${Math.abs(i - (n - 1) / 2) * 5}px)`;
    foeHand.appendChild(back);
  });
  const hand = $('player-hand');
  hand.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    hand.appendChild(cardEl(card, i, state.phase === 'player' && card.cost <= state.player.sun));
  });
  $('end-turn-btn').disabled = state.phase !== 'player' || state.over;
}

// ---------- title screen ----------
function renderFoes() {
  const row = $('foe-row');
  row.innerHTML = '';
  for (const r of RIVALS) {
    const el = document.createElement('button');
    el.className = 'foe-card' + (r === rival ? ' selected' : '');
    el.innerHTML = `
      <div class="foe-face">${r.face}</div>
      <div class="foe-name">${r.name}</div>
      <div class="foe-title">${r.title}</div>
      <div class="foe-stats">\u{1F33A} ${r.hp} petals<br>${r.blurb}</div>`;
    el.addEventListener('click', () => { rival = r; sfx.draw(); renderFoes(); });
    row.appendChild(el);
  }
}

function startDuel() {
  show('duel-screen');
  newDuel();
  banner('YOUR TURN');
}

$('start-btn').addEventListener('click', startDuel);
$('end-turn-btn').addEventListener('click', endTurn);
$('again-btn').addEventListener('click', startDuel);
$('menu-btn').addEventListener('click', () => { renderFoes(); show('title-screen'); });

document.addEventListener('keydown', (e) => {
  if (e.key >= '1' && e.key <= '7') playCard(Number(e.key) - 1);
  else if (e.key === 'Enter') {
    if (!$('title-screen').classList.contains('hidden')) startDuel();
    else if (!$('end-screen').classList.contains('hidden')) startDuel();
    else endTurn();
  } else if (e.key === 'r' || e.key === 'R') {
    if (!$('duel-screen').classList.contains('hidden')) startDuel();
  }
});

renderFoes();

// Screenshot poses: real game states, arranged deterministically by seed so
// the cover shows a mid-duel table rather than an empty one.
if (shot === 'play' || shot === 'win' || shot === 'loss') {
  rival = RIVALS[1];
  show('duel-screen');
  newDuel();
  state.turn = 4;
  state.foe.hp = 17; state.foe.shield = 6; state.foe.poison = 2;
  state.player.hp = 22; state.player.shield = 7;
  state.player.sun = 2;
  log('Mother Moss plays Briar Volley: 9 damage (7 soaked by shield). Your move — 2 sunlight left.');
  render();
  if (shot === 'win' || shot === 'loss') {
    state.turn = 8; state.played = 17; state.damageDealt = shot === 'win' ? 41 : 26;
    if (shot === 'win') { state.foe.hp = 0; state.player.hp = 13; }
    else { state.player.hp = 0; state.foe.hp = 9; }
    endDuel(shot === 'win');
    show('end-screen'); // poses skip the settle delay
  }
}
