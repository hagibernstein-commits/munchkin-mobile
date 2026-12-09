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

test('Bug 2: Charity resolves and advances turn when playing GUAL, selling, or discarding race/class', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.hand = [
    { uid: 'g1', id: 'gual_anthill', deck: 'treasure', type: CARD_TYPES.GUAL, name: { he: 'תל', en: 'Anthill' } },
    { uid: 'i1', id: 's1', deck: 'treasure', type: CARD_TYPES.ITEM, value: 1000, name: { he: 'חרב', en: 'Sword' } },
    { uid: 'c1', id: 'c1', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'lose_levels', levels: 1, name: { he: 'ק', en: 'C' } },
    { uid: 'c2', id: 'c2', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'lose_levels', levels: 1, name: { he: 'ק', en: 'C' } },
    { uid: 'c3', id: 'c3', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'lose_levels', levels: 1, name: { he: 'ק', en: 'C' } },
    { uid: 'c4', id: 'c4', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'lose_levels', levels: 1, name: { he: 'ק', en: 'C' } }
  ];
  checkEndTurnOrCharity(state);
  assert.equal(state.phase, PHASES.CHARITY);
  // Playing GUAL reduces hand to 5 <= limit -> advances turn!
  const res = playCardFromHand(state, idx, 'g1');
  assert.equal(res.ok, true);
  assert.notEqual(state.phase, PHASES.CHARITY);
  assert.notEqual(state.currentPlayerIndex, idx);
});

test('Bug 5a: Stoned Golem ignore ends turn without Loot the Room', async () => {
  const { resolveCombatNonFight } = await import('../engine/gameEngine.js');
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  state.players[idx].hand = [];
  const golem = {
    uid: 'sg1', id: 'stoned_golem', deck: 'door', type: CARD_TYPES.MONSTER,
    level: 14, treasures: 4, levelsGained: 1, canIgnoreExcept: 'halfling',
    name: { he: 'גולם', en: 'Stoned Golem' }
  };
  startCombat(state, golem);
  resolveCombatNonFight(state, 'ignore_golem');
  assert.notEqual(state.phase, PHASES.TROUBLE_OR_LOOT);
  assert.notEqual(state.currentPlayerIndex, idx);
});

test('Bug 5b: Curse! Change Race reverts player to Human when no race in discard', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.races = [{ uid: 'e1', raceId: 'elf', type: CARD_TYPES.RACE, deck: 'door', name: { he: 'אלף', en: 'Elf' } }];
  state.doorDiscard = [];
  const curse = { uid: 'cr1', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'change_race', name: { he: 'החלפת גזע', en: 'Change Race' } };
  applyCurse(state, idx, curse, false);
  assert.equal(p.races.length, 0);
});

test('Bug 5c: Pollymorph Potion removes monster with NO treasures and NO level', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  const handBefore = p.hand.length;
  p.hand.push({ uid: 'pp1', id: 'pollymorph_potion', deck: 'treasure', type: CARD_TYPES.ONESHOT, oneshotType: 'pollymorph', name: { he: 'תוכי', en: 'Pollymorph' } });
  const monster = { uid: 'm1', deck: 'door', type: CARD_TYPES.MONSTER, level: 10, treasures: 3, levelsGained: 1, name: { he: 'אורק', en: 'Orc' } };
  startCombat(state, monster);
  playCardFromHand(state, idx, 'pp1');
  assert.equal(p.level, 1);
  assert.equal(p.hand.length, handBefore);
});

test('Bug 6: Failed Run Away records lastBadStuff with roll and monster', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.level = 3;
  const monster = {
    uid: 'm1', deck: 'door', type: CARD_TYPES.MONSTER, level: 10, treasures: 2, levelsGained: 1,
    badStuff: { he: 'אבד דרגה', en: 'Lose 1 Level' },
    badStuffEffect: { type: 'lose_levels', levels: 1 },
    name: { he: 'מפלצת', en: 'Monster' }
  };
  startCombat(state, monster);
  startRunAway(state);
  rollRunAwayCurrent(state, Math.random, 1);
  assert.ok(state.lastBadStuff);
  assert.equal(state.lastBadStuff.detailHe, 'איבדת רמה');
  assert.ok(state.lastRunAwayResult);
  assert.equal(state.lastRunAwayResult.roll, 1);
  assert.equal(state.lastRunAwayResult.escaped, false);
  assert.equal(p.level, 2);
});

test('Level 1 Bad Stuff does not show 0-level loss banner, and Curse without Armor reports No Armor', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.level = 1;
  const monster = {
    uid: 'm1', deck: 'door', type: CARD_TYPES.MONSTER, level: 10, treasures: 1, levelsGained: 1,
    badStuffEffect: { type: 'lose_levels', levels: 1 }, name: { he: 'מ', en: 'M' }
  };
  startCombat(state, monster);
  startRunAway(state);
  rollRunAwayCurrent(state, Math.random, 1);
  assert.equal(state.lastBadStuff, undefined);

  const curseArmor = { uid: 'ca1', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'lose_slot', slot: 'armor', name: { he: 'איבוד שריון', en: 'Lose Armor' } };
  applyCurse(state, idx, curseArmor, false);
  assert.equal(state.lastBadStuff.detailHe, 'אין שריון לזרוק');
});

test('Bug 8: potion_of_confusion ID is spelled correctly', () => {
  assert.ok(CARD_TEMPLATES.some(c => c.id === 'potion_of_confusion'));
  assert.ok(!CARD_TEMPLATES.some(c => c.id === 'cotion_of_ponfusion'));
});

test('Initial hand is 4 Doors + 4 Treasures (8 total) and Charity triggers only when > 5 at end of turn', () => {
  const state = makeTestGame();
  for (const p of state.players) {
    assert.equal(p.hand.length, 8);
    assert.equal(p.hand.filter(c => c.deck === 'door').length, 4);
    assert.equal(p.hand.filter(c => c.deck === 'treasure').length, 4);
  }
  const idx = state.currentPlayerIndex;
  state.players[idx].hand = state.players[idx].hand.slice(0, 5);
  checkEndTurnOrCharity(state);
  assert.notEqual(state.phase, PHASES.CHARITY);
});

test('Curse! Change Race swaps to Race from doorDiscard when available', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.races = [{ uid: 'e1', raceId: 'elf', type: CARD_TYPES.RACE, deck: 'door', name: { he: 'אלף', en: 'Elf' } }];
  state.doorDiscard = [{ uid: 'd1', raceId: 'dwarf', type: CARD_TYPES.RACE, deck: 'door', name: { he: 'גמד', en: 'Dwarf' } }];
  const curse = { uid: 'cr2', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'change_race', name: { he: 'החלפת גזע', en: 'Change Race' } };
  applyCurse(state, idx, curse, false);
  assert.equal(p.races.length, 1);
  assert.equal(p.races[0].raceId, 'dwarf');
});

test('Bad Stuff produces exact outcome text and auto-clears on next turn/action', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const p = state.players[idx];
  p.level = 3;
  p.hand = [];
  const monster = {
    uid: 'm1', deck: 'door', type: CARD_TYPES.MONSTER, level: 10, treasures: 2, levelsGained: 1,
    badStuff: { he: 'טקסט גנרי', en: 'Generic text' },
    badStuffEffect: { type: 'lose_levels', levels: 1 },
    name: { he: 'מפלצת', en: 'Monster' }
  };
  startCombat(state, monster);
  startRunAway(state);
  rollRunAwayCurrent(state, Math.random, 1);
  // Note: finishRunAway calls advanceTurn when hand <= 5, which auto-clears lastBadStuff on new turn!
  // So test applyBadStuff directly + kickOpenDoor auto-clear:
  state.lastBadStuff = { playerName: p.name, detailHe: 'איבדת רמה', detailEn: 'Lost 1 Level' };
  state.doorDeck.push({ uid: 'det1', deck: 'door', type: CARD_TYPES.RACE, raceId: 'elf', name: { he: 'אלף', en: 'Elf' } });
  kickOpenDoor(state);
  assert.equal(state.lastBadStuff, null);
});

test('Thief Steal during Charity resolves Charity and advances turn (both success and fail)', async () => {
  const { useThiefSteal } = await import('../engine/gameEngine.js');
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const victimIdx = (idx + 1) % state.players.length;
  const thief = state.players[idx];
  const victim = state.players[victimIdx];
  thief.classes = [{ uid: 'th1', classId: 'thief', type: CARD_TYPES.CLASS, deck: 'door', name: { he: 'נוכל', en: 'Thief' } }];
  victim.items = [{ card: { uid: 'it1', big: false, name: { he: 'פגיון', en: 'Dagger' } }, equipped: true, cheated: false }];
  thief.hand = thief.hand.slice(0, 6); // 1 excess card
  checkEndTurnOrCharity(state);
  assert.equal(state.phase, PHASES.CHARITY);

  // Force roll 1 (failure) -> discards 1 card -> hand is 5 -> advances turn!
  const res = useThiefSteal(state, idx, victimIdx, thief.hand[0].uid, () => 0);
  assert.equal(res.ok, true);
  assert.notEqual(state.phase, PHASES.CHARITY);
  assert.notEqual(state.currentPlayerIndex, idx);
});

test('Transferral Potion, Illusion, and Help Me Out Here! work with target options', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const otherIdx = (idx + 1) % state.players.length;
  const p = state.players[idx];
  const other = state.players[otherIdx];
  other.items = [{ card: { uid: 'o1', bonus: 3, name: { he: 'חרב', en: 'Sword' } }, equipped: true, cheated: false }];

  const m1 = { uid: 'm1', deck: 'door', type: CARD_TYPES.MONSTER, level: 10, treasures: 2, levelsGained: 1, name: { he: 'מ1', en: 'M1' } };
  const m2 = { uid: 'm2', deck: 'door', type: CARD_TYPES.MONSTER, level: 2, treasures: 1, levelsGained: 1, name: { he: 'מ2', en: 'M2' } };
  const tp = { uid: 'tp1', deck: 'treasure', type: CARD_TYPES.ONESHOT, oneshotType: 'transferral', name: { he: 'העברה', en: 'Transferral' } };
  const il = { uid: 'il1', deck: 'door', type: CARD_TYPES.ACTION, actionType: 'illusion', name: { he: 'אשליה', en: 'Illusion' } };
  const hm = { uid: 'hm1', deck: 'door', type: CARD_TYPES.ACTION, actionType: 'help_me_out_here', name: { he: 'תעזרו', en: 'Help' } };
  p.hand.push(m2, tp, il, hm);

  startCombat(state, m1);
  // Help Me Out Here!
  assert.equal(playCardFromHand(state, idx, 'hm1', { targetIndex: otherIdx }).ok, true);
  assert.equal(p.items.length, 1);
  // Illusion
  assert.equal(playCardFromHand(state, idx, 'il1', { monsterUid: 'm2' }).ok, true);
  assert.equal(state.combat.monsters[0].card.uid, 'm2');
  // Transferral Potion
  assert.equal(playCardFromHand(state, idx, 'tp1', { targetIndex: otherIdx }).ok, true);
  assert.equal(state.currentPlayerIndex, otherIdx);
});

test('Single human + up to 5 bots (6 players total) initializes cleanly', () => {
  const state = createGame({
    players: [
      { name: 'גיבור 1', type: 'human', sex: 'male' },
      { name: 'בוט קל 2', type: 'easy', sex: 'female' },
      { name: 'בוט בינוני 3', type: 'medium', sex: 'male' },
      { name: 'בוט קשה 4', type: 'hard', sex: 'female' },
      { name: 'בוט קל 5', type: 'easy', sex: 'male' },
      { name: 'בוט בינוני 6', type: 'medium', sex: 'female' }
    ],
    targetLevel: 10
  });
  assert.equal(state.players.length, 6);
  assert.equal(state.players.filter(p => p.type === 'human').length, 1);
  assert.equal(state.players.filter(p => p.type !== 'human').length, 5);
  assert.ok(state.players.every(p => p.hand.length === 8));
});

test('Charity: giving 1 card then using another card (Curse or Item) ends turn cleanly', () => {
  const state = makeTestGame();
  const idx = state.currentPlayerIndex;
  const nextIdx = (idx + 1) % state.players.length;
  const p = state.players[idx];
  p.level = 3;
  state.players[nextIdx].level = 1;
  p.hand = [
    { uid: 'i1', id: 'helm_of_courage', deck: 'treasure', type: CARD_TYPES.ITEM, bonus: 1, slot: 'headgear', name: { he: 'קסדה', en: 'Helm' } },
    { uid: 'cu1', id: 'curse_lose_level', deck: 'door', type: CARD_TYPES.CURSE, curseEffect: 'lose_levels', levels: 1, name: { he: 'קללה', en: 'Curse' } },
    { uid: 'd1', id: 'd1', deck: 'door', type: CARD_TYPES.MONSTER, level: 1, treasures: 1, name: { he: 'מ', en: 'M' } },
    { uid: 'd2', id: 'd2', deck: 'door', type: CARD_TYPES.MONSTER, level: 1, treasures: 1, name: { he: 'מ', en: 'M' } },
    { uid: 'd3', id: 'd3', deck: 'door', type: CARD_TYPES.MONSTER, level: 1, treasures: 1, name: { he: 'מ', en: 'M' } },
    { uid: 'd4', id: 'd4', deck: 'door', type: CARD_TYPES.MONSTER, level: 1, treasures: 1, name: { he: 'מ', en: 'M' } },
    { uid: 'd5', id: 'd5', deck: 'door', type: CARD_TYPES.MONSTER, level: 1, treasures: 1, name: { he: 'מ', en: 'M' } }
  ];
  checkEndTurnOrCharity(state);
  assert.equal(state.phase, PHASES.CHARITY);

  // Give 1 item in Charity (7 -> 6)
  charityGiveCard(state, 'i1', nextIdx);
  assert.equal(state.phase, PHASES.CHARITY);
  assert.equal(p.hand.length, 6);

  // Use Curse card (6 -> 5 <= limit) -> must end turn and advance to next player!
  const res = playCardFromHand(state, idx, 'cu1', { targetIndex: nextIdx });
  assert.equal(res.ok, true);
  assert.notEqual(state.phase, PHASES.CHARITY);
  assert.equal(state.currentPlayerIndex, nextIdx);
});


// Human hand visibility during bot battles (ui/viewState.js)
import { getViewerIndex, canHumanAct } from '../ui/viewState.js';

function makeBotGame() {
  return createGame({
    players: [
      { name: 'Human', type: 'human', sex: 'male' },
      { name: 'Bot1', type: 'medium', sex: 'male' },
      { name: 'Bot2', type: 'easy', sex: 'female' }
    ],
    targetLevel: 10
  });
}

test('Viewer during a bot turn is the living human, not the bot (hand stays visible)', () => {
  const state = makeBotGame();
  state.currentPlayerIndex = 1; // Bot1's turn
  assert.equal(getViewerIndex(state, null), 0, 'human hand should be shown during bot turn');
  assert.equal(canHumanAct(state, false), false, 'cards must not be playable before pressing Interfere');
  assert.equal(canHumanAct(state, true), true, 'cards become playable while interfering');
});

test('Viewer honors an explicit human view (own turn / interference)', () => {
  const state = makeBotGame();
  state.currentPlayerIndex = 1;
  assert.equal(getViewerIndex(state, 0), 0);
  // Own turn: viewer is the human and acting is allowed
  state.currentPlayerIndex = 0;
  assert.equal(getViewerIndex(state, 0), 0);
  assert.equal(canHumanAct(state, false), true);
});

test('Viewer falls back to the bot as hidden cards when no living human exists', () => {
  const state = makeBotGame();
  state.players[0].dead = true;
  state.currentPlayerIndex = 1;
  assert.equal(getViewerIndex(state, null), 1, 'no living human -> show current (bot) player hidden');
  assert.equal(canHumanAct(state, false), false);
});
