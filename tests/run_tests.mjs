import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDecks, CARD_TEMPLATES, CARD_TYPES } from '../data/cards.js';
import {
  createGame,
  PHASES,
  kickOpenDoor,
  startCombat,
  getCombatSummary,
  resolveCombatVictory,
  startRunAway,
  rollRunAwayCurrent,
  playCardFromHand,
  sellItemsForLevels,
  applyCurse,
  handleDeath,
  lootBodyPick,
  checkEndTurnOrCharity,
  charityGiveCard,
  advanceTurn,
  getHandLimit
} from '../engine/gameEngine.js';
import { runBotStep } from '../ai/bot.js';

function makeTestGame(overrides = {}) {
  return createGame({
    players: [
      { name: 'Alice', type: 'human', sex: 'female' },
      { name: 'Bob', type: 'human', sex: 'male' },
      { name: 'Charlie', type: 'human', sex: 'male' }
    ],
    targetLevel: 10,
    ...overrides
  });
}

test('Deck composition matches original Munchkin Base Set (168 cards)', () => {
  const { doors, treasures } = buildDecks();
  assert.equal(doors.length, 95, `Expected 95 doors, got ${doors.length}`);
  assert.equal(treasures.length, 73, `Expected 73 treasures, got ${treasures.length}`);
  assert.equal(doors.length + treasures.length, 168);
});

test('Warrior wins ties in combat, non-Warrior loses ties', () => {
  const state = makeTestGame();
  const p = state.players[state.currentPlayerIndex];
  p.level = 4;
  p.classes = [];
  const monster = {
    uid: 'm1', id: 'test_m', deck: 'door', type: CARD_TYPES.MONSTER,
    name: { he: 'מפלצת', en: 'Test Monster' }, level: 4, treasures: 1, levelsGained: 1
  };
  startCombat(state, monster);
  let sum = getCombatSummary(state);
  assert.equal(sum.playerPower, 4);
  assert.equal(sum.monsterPower, 4);
  assert.equal(sum.playerWins, false);

  // Give Warrior class
  p.classes.push({ uid: 'w1', classId: 'warrior', type: CARD_TYPES.CLASS, name: { he: 'לוחם', en: 'Warrior' } });
  sum = getCombatSummary(state);
  assert.equal(sum.playerWins, true);
});

test('Cannot reach Level 10 via GUAL or Selling, only by killing monster or Divine Intervention', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.level = 9;

  const gual = { uid: 'g1', id: 'gual_anthill', deck: 'treasure', type: CARD_TYPES.GUAL, name: { he: 'תל', en: 'Anthill' } };
  p.hand.push(gual);
  const res1 = playCardFromHand(state, idx, 'g1');
  assert.equal(res1.ok, false);
  assert.equal(p.level, 9);

  const item = { uid: 'it1', id: 'sword', deck: 'treasure', type: CARD_TYPES.ITEM, value: 1000, name: { he: 'חרב', en: 'Sword' } };
  p.hand.push(item);
  const res2 = sellItemsForLevels(state, idx, ['it1']);
  assert.equal(res2.ok, false);
  assert.equal(p.level, 9);

  // Kill a monster to win!
  const monster = { uid: 'm1', id: 'goblin', deck: 'door', type: CARD_TYPES.MONSTER, level: 1, treasures: 1, levelsGained: 1, name: { he: 'גובלין', en: 'Goblin' } };
  startCombat(state, monster);
  const res3 = resolveCombatVictory(state);
  assert.equal(res3.ok, true);
  assert.equal(res3.wonGame, true);
  assert.equal(p.level, 10);
  assert.equal(state.phase, PHASES.GAME_OVER);
});

test('Run Away: 5+ succeeds, Elf +1, Non-pursuit skips roll', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.level = 3;
  p.races.push({ uid: 'e1', raceId: 'elf', type: CARD_TYPES.RACE, name: { he: 'אלף', en: 'Elf' } });

  const dragon = {
    uid: 'd1', id: 'plutonium_dragon', deck: 'door', type: CARD_TYPES.MONSTER,
    level: 20, treasures: 5, levelsGained: 2, noPursueLevel: 5,
    badStuffEffect: { type: 'death' }, name: { he: 'דרקון', en: 'Dragon' }
  };
  startCombat(state, dragon);
  startRunAway(state);
  rollRunAwayCurrent(state, Math.random, 1); // Non-pursuit should auto-escape!
  assert.equal(p.dead, false);

  // Now test roll 4 + Elf (+1) = 5 -> escapes!
  const monster = {
    uid: 'm2', id: 'orc', deck: 'door', type: CARD_TYPES.MONSTER,
    level: 10, treasures: 2, levelsGained: 1,
    badStuffEffect: { type: 'lose_levels', levels: 2 }, name: { he: 'אורק', en: 'Orc' }
  };
  startCombat(state, monster);
  startRunAway(state);
  rollRunAwayCurrent(state, Math.random, 4);
  assert.equal(p.level, 3); // Escaped, didn't lose levels
});

test('Malign Mirror disables non-armor item bonuses during next combat', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.level = 2;
  p.items = [
    { card: { uid: 'sw1', slot: 'hand1', bonus: 4, name: { he: 'חרב', en: 'Sword' } }, equipped: true, cheated: false },
    { card: { uid: 'ar1', slot: 'armor', bonus: 2, name: { he: 'שריון', en: 'Armor' } }, equipped: true, cheated: false }
  ];
  const mirror = { uid: 'mm1', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'malign_mirror', persistent: true, name: { he: 'מראה', en: 'Malign Mirror' } };
  applyCurse(state, idx, mirror, false);

  const monster = { uid: 'm1', deck: 'door', type: CARD_TYPES.MONSTER, level: 3, treasures: 1, levelsGained: 1, name: { he: 'מ', en: 'M' } };
  startCombat(state, monster);
  const sum = getCombatSummary(state);
  // Level 2 + Armor 2 = 4 (Sword +4 ignored!)
  assert.equal(sum.playerPower, 4);
});

test('Charity enforces hand limit (5, or 6 for Dwarf)', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  assert.equal(getHandLimit(p), 5);
  p.races.push({ uid: 'dw1', raceId: 'dwarf', type: CARD_TYPES.RACE, name: { he: 'גמד', en: 'Dwarf' } });
  assert.equal(getHandLimit(p), 6);
});

test('AI Bot simulation completes turns without errors', () => {
  const state = createGame({
    players: [
      { name: 'Bot1', type: 'easy', sex: 'male' },
      { name: 'Bot2', type: 'medium', sex: 'female' },
      { name: 'Bot3', type: 'hard', sex: 'male' }
    ],
    targetLevel: 7
  });

  let steps = 0;
  while (state.phase !== PHASES.GAME_OVER && steps < 400) {
    runBotStep(state);
    steps++;
  }
  assert.ok(steps > 0);
  assert.ok(state.players.every(p => p.level >= 1));
});
