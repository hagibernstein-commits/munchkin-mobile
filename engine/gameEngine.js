import { buildDecks, CARD_TYPES, DECKS } from '../data/cards.js';

export const PHASES = {
  LISTEN: 'listen',
  PRE_DOOR: 'pre_door',
  KICK_DOOR: 'kick_door',
  TROUBLE_OR_LOOT: 'trouble_or_loot',
  COMBAT: 'combat',
  RUN_AWAY: 'run_away',
  LOOT_BODY: 'loot_body',
  CHARITY: 'charity',
  GAME_OVER: 'game_over'
};

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function rollDie(rng = Math.random) {
  return Math.floor(rng() * 6) + 1;
}

export function createGame(config, rng = Math.random) {
  const { doors, treasures } = buildDecks();
  const doorDeck = shuffle(doors, rng);
  const treasureDeck = shuffle(treasures, rng);

  const options = {
    targetLevel: config.targetLevel || 10,
    listenAtDoor: !!config.listenAtDoor,
    sharedVictory: !!config.sharedVictory,
    friendlyMode: !!config.friendlyMode,
    smartassMode: !!config.smartassMode
  };

  const players = config.players.map((p, idx) => ({
    id: idx,
    name: p.name || `שחקן ${idx + 1}`,
    color: p.color || ['#e11d48', '#2563eb', '#16a34a', '#d97706', '#9333ea', '#0891b2'][idx % 6],
    type: p.type || 'human', // 'human' | 'easy' | 'medium' | 'hard'
    sex: p.sex || 'male',
    level: 1,
    hand: [],
    races: [], // max 1 (or 2 with Half-Breed)
    classes: [], // max 1 (or 2 with Super Munchkin)
    halfBreed: null,
    superMunchkin: null,
    items: [], // { card, equipped: bool, cheated: bool }
    hireling: null, // { card, carriedItem: null }
    curses: [], // persistent curses: 'chicken_on_head', 'malign_mirror'
    dead: false,
    justRevived: false,
    halflingSoldDoubleThisTurn: false,
    monstersKilled: 0,
    hintsUsed: 0
  }));

  // Deal 4 Doors and 4 Treasures to each player
  for (const p of players) {
    for (let i = 0; i < 4; i++) {
      if (doorDeck.length) p.hand.push(doorDeck.pop());
      if (treasureDeck.length) p.hand.push(treasureDeck.pop());
    }
  }

  // Roll die to determine starting player
  const startRolls = players.map(() => rollDie(rng));
  let startIdx = 0;
  for (let i = 1; i < startRolls.length; i++) {
    if (startRolls[i] > startRolls[startIdx]) startIdx = i;
  }

  const state = {
    version: 1,
    options,
    players,
    currentPlayerIndex: startIdx,
    phase: options.listenAtDoor ? PHASES.LISTEN : PHASES.KICK_DOOR,
    listenedThisTurn: false,
    doorDeck,
    treasureDeck,
    doorDiscard: [],
    treasureDiscard: [],
    revealedCard: null,
    combat: null,
    runAwayState: null,
    lootBodyState: null,
    winnerIndex: null,
    lastDieRoll: startRolls[startIdx],
    log: [
      {
        he: `המשחק התחיל! ${players[startIdx].name} מתחיל (הטיל ${startRolls[startIdx]}).`,
        en: `Game started! ${players[startIdx].name} goes first (rolled ${startRolls[startIdx]}).`
      }
    ]
  };

  return state;
}

export function addLog(state, he, en) {
  state.log.unshift({ he, en });
  if (state.log.length > 60) state.log.length = 60;
}

function txtOr(a, b) {
  return a || b || '';
}

export function drawCard(state, deckType, rng = Math.random) {
  const deck = deckType === DECKS.DOOR ? state.doorDeck : state.treasureDeck;
  const discard = deckType === DECKS.DOOR ? state.doorDiscard : state.treasureDiscard;
  if (deck.length === 0) {
    if (discard.length === 0) return null;
    const reshuffled = shuffle(discard, rng);
    discard.length = 0;
    deck.push(...reshuffled);
  }
  return deck.pop() || null;
}

export function discardCard(state, card) {
  if (!card) return;
  if (card.deck === DECKS.DOOR) state.doorDiscard.push(card);
  else state.treasureDiscard.push(card);
}

// ================= CHARACTER & EQUIPMENT HELPERS =================

export function getPlayerRaces(player) {
  if (!player.races || player.races.length === 0) return ['human'];
  return player.races.map(c => c.raceId);
}

export function hasRace(player, raceId) {
  return getPlayerRaces(player).includes(raceId);
}

export function hasRaceDisadvantage(player, raceId) {
  if (!hasRace(player, raceId)) return false;
  // Half-Breed with 1 race = all advantages, no disadvantages!
  if (player.halfBreed && player.races.length === 1) return false;
  return true;
}

export function getPlayerClasses(player) {
  if (!player.classes || player.classes.length === 0) return [];
  return player.classes.map(c => c.classId);
}

export function hasClass(player, classId) {
  return getPlayerClasses(player).includes(classId);
}

export function hasClassDisadvantage(player, classId) {
  if (!hasClass(player, classId)) return false;
  // Super Munchkin with 1 class = all advantages, no disadvantages!
  if (player.superMunchkin && player.classes.length === 1) return false;
  return true;
}

export function getHandLimit(player) {
  return hasRace(player, 'dwarf') ? 6 : 5;
}

export function canUseItem(player, card, isCheated = false) {
  if (isCheated) return true;
  if (!card.restrict) return true;
  const r = card.restrict;
  if (r.race && !hasRace(player, r.race)) return false;
  if (r.notRace && hasRaceDisadvantage(player, r.notRace)) return false;
  if (r.class && !hasClass(player, r.class)) return false;
  if (r.notClass && hasClassDisadvantage(player, r.notClass)) return false;
  if (r.sex && player.sex !== r.sex) return false;
  return true;
}

export function getBigItemCount(player) {
  return player.items.filter(it => it.card.big && !it.cheated).length;
}

export function canCarryBigItem(player) {
  if (hasRace(player, 'dwarf')) return true;
  const limit = player.hireling ? 2 : 1;
  return getBigItemCount(player) < limit;
}

export function getUsedSlots(player) {
  let headgear = 0, armor = 0, footgear = 0, hands = 0;
  for (const it of player.items) {
    if (!it.equipped || it.cheated) continue;
    const s = it.card.slot;
    if (s === 'headgear') headgear++;
    else if (s === 'armor') armor++;
    else if (s === 'footgear') footgear++;
    else if (s === 'hand1') hands += 1;
    else if (s === 'hand2') hands += 2;
  }
  return { headgear, armor, footgear, hands };
}

export function canEquipItem(player, itemEntry) {
  if (itemEntry.cheated) return { ok: true };
  const card = itemEntry.card;
  if (!canUseItem(player, card, false)) {
    return { ok: false, reasonHe: 'הדמות לא עומדת בהגבלות הפריט.', reasonEn: 'Character does not meet item restrictions.' };
  }
  const used = getUsedSlots(player);
  const hirelingExtra = player.hireling ? 1 : 0; // Hireling allows 1 extra item beyond limits
  if (card.slot === 'headgear' && used.headgear >= 1 + hirelingExtra) {
    return { ok: false, reasonHe: 'כבר חובש כובע.', reasonEn: 'Headgear slot full.' };
  }
  if (card.slot === 'armor' && used.armor >= 1 + hirelingExtra) {
    return { ok: false, reasonHe: 'כבר לובש שריון.', reasonEn: 'Armor slot full.' };
  }
  if (card.slot === 'footgear' && used.footgear >= 1 + hirelingExtra) {
    return { ok: false, reasonHe: 'כבר נועל נעליים.', reasonEn: 'Footgear slot full.' };
  }
  if (card.slot === 'hand1' && used.hands + 1 > 2 + hirelingExtra) {
    return { ok: false, reasonHe: 'אין ידיים פנויות.', reasonEn: 'Not enough free hands.' };
  }
  if (card.slot === 'hand2' && used.hands + 2 > 2 + hirelingExtra) {
    return { ok: false, reasonHe: 'צריך 2 ידיים פנויות.', reasonEn: 'Need 2 free hands.' };
  }
  return { ok: true };
}

export function revalidateEquipment(player) {
  for (const it of player.items) {
    if (it.equipped && !canUseItem(player, it.card, it.cheated)) {
      it.equipped = false;
    }
  }
}

export function getPlayerRunAwayBonus(player) {
  let mod = 0;
  if (hasRace(player, 'elf')) mod += 1;
  if (player.curses.some(c => c.curseEffect === 'chicken_on_head')) mod -= 1;
  for (const it of player.items) {
    if (it.equipped && it.card.runAwayBonus && canUseItem(player, it.card, it.cheated)) {
      mod += it.card.runAwayBonus;
    }
  }
  return mod;
}

export function getPlayerItemBonus(player, combatMonsters = []) {
  const hasMalignMirror = player.curses.some(c => c.curseEffect === 'malign_mirror');
  const levelOnly = combatMonsters.some(m => m.card.levelOnly);
  if (levelOnly) return 0;

  let total = 0;
  for (const it of player.items) {
    if (!it.equipped) continue;
    if (!canUseItem(player, it.card, it.cheated)) continue;
    if (hasMalignMirror && it.card.slot !== 'armor') continue;
    let b = it.card.bonus || 0;
    if (it.card.elfBonus && hasRace(player, 'elf')) {
      b = it.card.elfBonus;
    }
    total += b;
  }
  return total;
}

export function playerHasFire(player, combatOneShots = []) {
  for (const it of player.items) {
    if (it.equipped && it.card.isFire && canUseItem(player, it.card, it.cheated)) return true;
  }
  for (const os of combatOneShots) {
    if (os.side === 'player' && os.card.isFire) return true;
  }
  return false;
}

// ================= COMBAT ENGINE =================

export function startCombat(state, monsterCard, source = 'door') {
  const player = state.players[state.currentPlayerIndex];
  const monsters = [{
    uid: monsterCard.uid,
    card: monsterCard,
    enhancers: [],
    isMate: false
  }];

  // Tongue Demon: must discard 1 item before combat if player has any
  if (monsterCard.mustDiscardItemBeforeCombat && player.items.length > 0) {
    const dropped = player.items.pop();
    discardCard(state, dropped.card);
    addLog(state,
      `שד הלשון אילץ את ${player.name} להשליך ${dropped.card.name.he} לפני הקרב.`,
      `Tongue Demon forced ${player.name} to discard ${dropped.card.name.en} before combat.`
    );
  }

  state.phase = PHASES.COMBAT;
  state.revealedCard = monsterCard;
  state.combat = {
    source,
    monsters,
    helperIndex: null,
    compelledHelper: false,
    playerBonuses: [], // { labelHe, labelEn, value, card }
    monsterBonuses: [], // { labelHe, labelEn, value, card }
    oneShotsUsed: [], // { side: 'player'|'monster', card, playerIndex }
    warriorDiscards: 0,
    clericDiscards: 0,
    backstabbedPlayers: [], // playerIndices already backstabbed
    dopplegangerActive: false,
    interferenceOpen: true
  };
}

export function getCombatSummary(state) {
  const combat = state.combat;
  if (!combat) return null;

  const mainPlayer = state.players[state.currentPlayerIndex];
  const helper = combat.helperIndex !== null ? state.players[combat.helperIndex] : null;
  const combatants = helper ? [mainPlayer, helper] : [mainPlayer];

  const levelOnly = combat.monsters.some(m => m.card.levelOnly);
  const bonusesOnly = combat.monsters.some(m => m.card.bonusesOnly);

  const playerBreakdown = [];
  let playerPower = 0;

  for (const p of combatants) {
    if (!bonusesOnly) {
      playerPower += p.level;
      playerBreakdown.push({ he: `${p.name} (דרגה)`, en: `${p.name} (Level)`, value: p.level });
    }
    if (!levelOnly) {
      const itemB = getPlayerItemBonus(p, combat.monsters);
      if (itemB !== 0) {
        playerPower += itemB;
        playerBreakdown.push({ he: `${p.name} (ציוד)`, en: `${p.name} (Gear)`, value: itemB });
      }
    }
  }

  if (!levelOnly) {
    for (const pb of combat.playerBonuses) {
      playerPower += pb.value;
      playerBreakdown.push({ he: pb.labelHe, en: pb.labelEn, value: pb.value });
    }
  }

  if (combat.dopplegangerActive && !helper) {
    playerBreakdown.push({ he: 'הכפיל (x2)', en: 'Doppleganger (x2)', value: playerPower });
    playerPower *= 2;
  }

  // Monster side
  const monsterBreakdown = [];
  let monsterPower = 0;
  let totalTreasures = 0;
  let totalLevels = 0;

  for (const m of combat.monsters) {
    let mPower = m.card.level;
    monsterBreakdown.push({ he: m.card.name.he, en: m.card.name.en, value: m.card.level });

    // Race/Class bonuses against combatants
    if (m.card.bonusVs) {
      for (const [key, val] of Object.entries(m.card.bonusVs)) {
        const affected = combatants.some(p => hasRaceDisadvantage(p, key) || hasClassDisadvantage(p, key));
        if (affected) {
          mPower += val;
          monsterBreakdown.push({
            he: `${m.card.name.he} נגד ${key}`,
            en: `${m.card.name.en} vs ${key}`,
            value: val
          });
        }
      }
    }

    let mTreasures = m.card.treasures;
    for (const enh of m.enhancers) {
      mPower += enh.monsterBonus || 0;
      mTreasures += enh.treasureBonus || 0;
      monsterBreakdown.push({ he: enh.name.he, en: enh.name.en, value: enh.monsterBonus || 0 });
    }

    monsterPower += mPower;
    totalTreasures += Math.max(1, mTreasures);
    totalLevels += m.card.levelsGained || 1;
  }

  for (const mb of combat.monsterBonuses) {
    monsterPower += mb.value;
    monsterBreakdown.push({ he: mb.labelHe, en: mb.labelEn, value: mb.value });
  }

  const hasWarrior = combatants.some(p => hasClass(p, 'warrior'));
  const playerWins = hasWarrior ? playerPower >= monsterPower : playerPower > monsterPower;

  // Check special non-combat resolutions
  const canIgnoreGolem = combat.monsters.length === 1 &&
    combat.monsters[0].card.canIgnoreExcept &&
    !combatants.some(p => hasRaceDisadvantage(p, combat.monsters[0].card.canIgnoreExcept));

  const isAmazonFemale = combat.monsters.length === 1 &&
    combat.monsters[0].card.special === 'no_attack_female' &&
    mainPlayer.sex === 'female' && !helper;

  const isLawyersThief = combat.monsters.length === 1 &&
    combat.monsters[0].card.noAttackClass === 'thief' &&
    combatants.every(p => hasClass(p, 'thief'));

  return {
    playerPower,
    monsterPower,
    playerWins,
    hasWarrior,
    totalTreasures,
    totalLevels,
    playerBreakdown,
    monsterBreakdown,
    canIgnoreGolem,
    isAmazonFemale,
    isLawyersThief
  };
}

// ================= TURN ACTIONS =================

export function listenAtDoor(state, rng = Math.random) {
  if (state.phase !== PHASES.LISTEN) return { ok: false };
  state.lastBadStuff = null;
  state.lastRunAwayResult = null;
  const player = state.players[state.currentPlayerIndex];
  const card = drawCard(state, DECKS.DOOR, rng);
  if (card) {
    player.hand.push(card);
    addLog(state, `${player.name} האזין בדלת ושלף קלף הפוך.`, `${player.name} listened at the door and drew a face-down Door.`);
  }
  state.listenedThisTurn = true;
  state.phase = PHASES.KICK_DOOR;
  return { ok: true, card };
}

export function kickOpenDoor(state, useClericResurrect = false, rng = Math.random) {
  if (state.phase !== PHASES.KICK_DOOR && state.phase !== PHASES.LISTEN) return { ok: false };
  state.lastBadStuff = null;
  state.lastRunAwayResult = null;
  const player = state.players[state.currentPlayerIndex];

  // Revive dead player at start of their turn
  if (player.dead) {
    player.dead = false;
    for (let i = 0; i < 4; i++) {
      const d = drawCard(state, DECKS.DOOR, rng);
      if (d) player.hand.push(d);
      const t = drawCard(state, DECKS.TREASURE, rng);
      if (t) player.hand.push(t);
    }
    addLog(state, `${player.name} חזר לחיים ושלף 8 קלפים חדשים!`, `${player.name} revived and drew 8 new cards!`);
  }

  let card = null;
  if (useClericResurrect && hasClass(player, 'cleric') && state.doorDiscard.length > 0 && player.hand.length > 0) {
    card = state.doorDiscard.pop();
    const disc = player.hand.pop();
    discardCard(state, disc);
    addLog(state, `${player.name} (כוהן) הפעיל תחייה ולקח ${card.name.he}.`, `${player.name} (Cleric) used Resurrection for ${card.name.en}.`);
  } else {
    card = drawCard(state, DECKS.DOOR, rng);
  }

  if (!card) {
    state.phase = PHASES.TROUBLE_OR_LOOT;
    return { ok: true, card: null };
  }

  state.revealedCard = card;

  if (card.type === CARD_TYPES.MONSTER) {
    addLog(state, `${player.name} בעט בדלת ומצא: ${card.name.he} (דרגה ${card.level})!`, `${player.name} kicked down the door and found: ${card.name.en} (Level ${card.level})!`);
    startCombat(state, card, 'door');
    return { ok: true, card, outcome: 'combat' };
  }

  if (card.type === CARD_TYPES.CURSE) {
    addLog(state, `${player.name} פתח דלת וחטף קללה: ${card.name.he}!`, `${player.name} kicked down the door and hit a Curse: ${card.name.en}!`);
    applyCurse(state, state.currentPlayerIndex, card, true);
    state.phase = PHASES.TROUBLE_OR_LOOT;
    return { ok: true, card, outcome: 'curse' };
  }

  if (card.actionType === 'divine_intervention') {
    playDivineIntervention(state, card);
    state.phase = PHASES.TROUBLE_OR_LOOT;
    return { ok: true, card, outcome: 'divine' };
  }

  player.hand.push(card);
  addLog(state, `${player.name} פתח דלת ושלף ${card.name.he} ליד.`, `${player.name} kicked down the door and took ${card.name.en}.`);
  state.phase = PHASES.TROUBLE_OR_LOOT;
  return { ok: true, card, outcome: 'hand' };
}

export function lookForTrouble(state, monsterUid) {
  if (state.phase !== PHASES.TROUBLE_OR_LOOT) return { ok: false };
  state.lastBadStuff = null;
  const player = state.players[state.currentPlayerIndex];
  const idx = player.hand.findIndex(c => c.uid === monsterUid && c.type === CARD_TYPES.MONSTER);
  if (idx === -1) return { ok: false };
  const [monster] = player.hand.splice(idx, 1);
  addLog(state, `${player.name} חיפש צרות ונלחם ב-${monster.name.he}!`, `${player.name} Looked for Trouble and fought ${monster.name.en}!`);
  startCombat(state, monster, 'trouble');
  return { ok: true };
}

export function lootRoom(state, rng = Math.random) {
  if (state.phase !== PHASES.TROUBLE_OR_LOOT) return { ok: false };
  state.lastBadStuff = null;
  const player = state.players[state.currentPlayerIndex];
  const deckToDraw = state.listenedThisTurn ? DECKS.TREASURE : DECKS.DOOR;
  const card = drawCard(state, deckToDraw, rng);
  if (card) {
    if (card.actionType === 'divine_intervention') {
      playDivineIntervention(state, card);
    } else {
      player.hand.push(card);
    }
    addLog(state, `${player.name} בזז את החדר ושלף קלף.`, `${player.name} Looted the Room.`);
  }
  return checkEndTurnOrCharity(state);
}

export function checkEndTurnOrCharity(state) {
  const player = state.players[state.currentPlayerIndex];
  // Clear Malign Mirror? Only cleared after combat, not here.
  const limit = getHandLimit(player);
  if (player.hand.length > limit) {
    state.phase = PHASES.CHARITY;
    return { ok: true, phase: PHASES.CHARITY };
  }
  return advanceTurn(state);
}

export function advanceTurn(state) {
  const prev = state.players[state.currentPlayerIndex];
  prev.halflingSoldDoubleThisTurn = false;
  state.revealedCard = null;
  state.combat = null;
  state.runAwayState = null;
  state.lastBadStuff = null;

  state.currentPlayerIndex = (state.currentPlayerIndex + 1) % state.players.length;
  const next = state.players[state.currentPlayerIndex];
  state.listenedThisTurn = false;
  state.phase = state.options.listenAtDoor && !next.dead ? PHASES.LISTEN : PHASES.KICK_DOOR;

  // If next player was dead, they revive on kickOpenDoor (or immediately for table presence)
  if (next.dead) {
    next.dead = false;
    for (let i = 0; i < 4; i++) {
      const d = drawCard(state, DECKS.DOOR);
      if (d) next.hand.push(d);
      const t = drawCard(state, DECKS.TREASURE);
      if (t) next.hand.push(t);
    }
    addLog(state, `${next.name} חזר לחיים בתחילת תורו ושלף 8 קלפים!`, `${next.name} revived at turn start and drew 8 cards!`);
  }

  addLog(state, `--- תור של ${next.name} ---`, `--- ${next.name}'s Turn ---`);
  return { ok: true, phase: state.phase };
}

// ================= RESOLVE COMBAT =================

export function resolveCombatNonFight(state, kind, rng = Math.random) {
  if (state.phase !== PHASES.COMBAT || !state.combat) return { ok: false };
  const player = state.players[state.currentPlayerIndex];

  if (kind === 'ignore_golem') {
    for (const m of state.combat.monsters) discardCard(state, m.card);
    state.combat = null;
    addLog(state, `${player.name} התעלם מגולם האבן וסיים את תורו בלי לבזוז.`, `${player.name} ignored Stoned Golem and ended turn without looting.`);
    return checkEndTurnOrCharity(state);
  }

  if (kind === 'amazon_gift' || kind === 'lawyers_pass') {
    const t = drawCard(state, DECKS.TREASURE, rng);
    if (kind === 'amazon_gift' && t) player.hand.push(t);
    for (const m of state.combat.monsters) discardCard(state, m.card);
    state.combat = null;
    addLog(state,
      kind === 'amazon_gift' ? `האמזונה לא תוקפת שחקנית! ${player.name} קיבלה אוצר.` : `עורכי הדין לא תוקפים נוכלים!`,
      kind === 'amazon_gift' ? `Amazon gave ${player.name} 1 Treasure.` : `Lawyers refused to attack Thief.`
    );
    return checkEndTurnOrCharity(state);
  }

  if (kind === 'bribe_nose') {
    const idx = player.items.findIndex(it => (it.card.value || 0) >= 200);
    if (idx === -1) return { ok: false };
    const [bribe] = player.items.splice(idx, 1);
    discardCard(state, bribe.card);
    for (const m of state.combat.monsters) discardCard(state, m.card);
    state.combat = null;
    addLog(state, `${player.name} שיחד את האף המרחף ב-${bribe.card.name.he}.`, `${player.name} bribed Floating Nose with ${bribe.card.name.en}.`);
    return checkEndTurnOrCharity(state);
  }

  if (kind === 'banish_vampire') {
    if (!hasClass(player, 'cleric')) return { ok: false };
    const m = state.combat.monsters[0];
    const tCount = m.card.treasures;
    for (let i = 0; i < tCount; i++) {
      const tr = drawCard(state, DECKS.TREASURE, rng);
      if (tr) player.hand.push(tr);
    }
    discardCard(state, m.card);
    state.combat = null;
    addLog(state, `${player.name} גירש את הערפד ולקח ${tCount} אוצרות!`, `${player.name} banished Wannabe Vampire for ${tCount} Treasures!`);
    return checkEndTurnOrCharity(state);
  }

  return { ok: false };
}

export function resolveCombatVictory(state, rng = Math.random) {
  if (state.phase !== PHASES.COMBAT || !state.combat) return { ok: false };
  const summary = getCombatSummary(state);
  if (!summary.playerWins) return { ok: false };

  const combat = state.combat;
  const player = state.players[state.currentPlayerIndex];
  const helper = combat.helperIndex !== null ? state.players[combat.helperIndex] : null;

  let levelsGained = summary.totalLevels;

  // Large Angry Chicken: +1 extra level if defeated with Fire
  if (combat.monsters.some(m => m.card.extraLevelIfFire) && playerHasFire(player, combat.oneShotsUsed)) {
    levelsGained += 1;
  }

  // Pukachu: +1 extra level if defeated solo with no bonuses
  if (combat.monsters.some(m => m.card.extraLevelIfLevelOnlySolo) && !helper) {
    const itemB = getPlayerItemBonus(player, combat.monsters);
    if (itemB === 0 && combat.playerBonuses.length === 0) {
      levelsGained += 1;
    }
  }

  // Compelled helper (Kneepads of Allure) cannot win Level 10
  const target = state.options.targetLevel;
  if (combat.compelledHelper && player.level + levelsGained >= target) {
    addLog(state, `אי אפשר לנצח את המשחק בעזרה כפויה! העוזר פורש.`, `Cannot win with compelled help! Helper steps aside.`);
    combat.helperIndex = null;
    combat.compelledHelper = false;
    return { ok: false, reason: 'compelled_win_blocked' };
  }

  player.level = Math.min(target, player.level + levelsGained);
  player.monstersKilled += combat.monsters.length;

  // Elf helper gains +1 level per monster helped kill
  if (helper && hasRace(helper, 'elf')) {
    const elfGain = Math.min(target - helper.level, combat.monsters.length);
    if (elfGain > 0 && (helper.level + elfGain < target || state.options.sharedVictory)) {
      helper.level += elfGain;
    }
  }

  // Shared Victory optional rule
  if (helper && state.options.sharedVictory && player.level >= target) {
    helper.level = target;
  }

  // Draw treasures
  const drawnTreasures = [];
  for (let i = 0; i < summary.totalTreasures; i++) {
    const t = drawCard(state, DECKS.TREASURE, rng);
    if (t) {
      if (t.actionType === 'divine_intervention') {
        playDivineIntervention(state, t);
      } else {
        drawnTreasures.push(t);
        player.hand.push(t);
      }
    }
  }

  // Clear Malign Mirror after combat
  for (const cIdx of [state.currentPlayerIndex, combat.helperIndex].filter(x => x !== null)) {
    const p = state.players[cIdx];
    p.curses = p.curses.filter(c => {
      if (c.curseEffect === 'malign_mirror') {
        discardCard(state, c);
        return false;
      }
      return true;
    });
  }

  // Discard monsters, enhancers, one-shots
  for (const m of combat.monsters) {
    discardCard(state, m.card);
    for (const enh of m.enhancers) discardCard(state, enh);
  }
  for (const os of combat.oneShotsUsed) discardCard(state, os.card);

  addLog(state,
    `${player.name} ניצח בקרב! עלה לדרגה ${player.level} ושלף ${drawnTreasures.length} אוצרות.`,
    `${player.name} won the combat! Reached Level ${player.level} and drew ${drawnTreasures.length} Treasures.`
  );

  state.combat = null;

  if (player.level >= target) {
    state.phase = PHASES.GAME_OVER;
    state.winnerIndex = state.currentPlayerIndex;
    addLog(state, `🏆 ${player.name} ניצח במשחק!`, `🏆 ${player.name} WON THE GAME!`);
    return { ok: true, wonGame: true, drawnTreasures };
  }

  checkEndTurnOrCharity(state);
  return { ok: true, wonGame: false, drawnTreasures };
}

// ================= RUN AWAY & BAD STUFF =================

export function startRunAway(state) {
  if (state.phase !== PHASES.COMBAT || !state.combat) return { ok: false };
  const combat = state.combat;
  const queue = [];

  const runners = combat.helperIndex !== null
    ? [state.currentPlayerIndex, combat.helperIndex]
    : [state.currentPlayerIndex];

  for (const pIdx of runners) {
    for (let mIdx = 0; mIdx < combat.monsters.length; mIdx++) {
      queue.push({ playerIndex: pIdx, monsterIndex: mIdx, resolved: false, roll: null, escaped: null });
    }
  }

  state.phase = PHASES.RUN_AWAY;
  state.runAwayState = {
    queue,
    currentIdx: 0
  };
  return { ok: true };
}

export function rollRunAwayCurrent(state, rng = Math.random, forcedRoll = null) {
  if (state.phase !== PHASES.RUN_AWAY || !state.runAwayState) return { ok: false };
  const ra = state.runAwayState;
  const entry = ra.queue[ra.currentIdx];
  if (!entry) return finishRunAway(state);

  const player = state.players[entry.playerIndex];
  const monster = state.combat.monsters[entry.monsterIndex].card;

  // If player already died in this combat, skip remaining monsters
  if (player.dead) {
    entry.resolved = true;
    entry.escaped = false;
    return advanceRunAwayQueue(state);
  }

  // Non-pursuit check
  if (monster.noPursueLevel && player.level <= monster.noPursueLevel) {
    const exception = monster.noPursueExcept && hasRaceDisadvantage(player, monster.noPursueExcept);
    if (!exception) {
      entry.resolved = true;
      entry.escaped = true;
      addLog(state, `${monster.name.he} לא רודף אחרי ${player.name} (דרגה ${player.level}).`, `${monster.name.en} does not pursue ${player.name} (Level ${player.level}).`);
      return advanceRunAwayQueue(state);
    }
  }

  if (monster.autoEscape) {
    entry.resolved = true;
    entry.escaped = true;
    addLog(state, `${player.name} ברח אוטומטית מ-${monster.name.he}.`, `${player.name} automatically escaped ${monster.name.en}.`);
    return advanceRunAwayQueue(state);
  }

  if (monster.cannotRunAway) {
    entry.resolved = true;
    entry.escaped = false;
    entry.roll = 1;
    addLog(state, `אי אפשר לברוח מ-${monster.name.he}!`, `Cannot Run Away from ${monster.name.en}!`);
    applyBadStuff(state, entry.playerIndex, monster, rng);
    return advanceRunAwayQueue(state);
  }

  const rawRoll = forcedRoll !== null ? forcedRoll : rollDie(rng);
  state.lastDieRoll = rawRoll;
  const mod = getPlayerRunAwayBonus(player) + (monster.runAwayMod || 0);
  const total = rawRoll + mod;
  const escaped = total >= 5;

  entry.roll = rawRoll;
  entry.mod = mod;
  entry.total = total;
  entry.resolved = true;
  entry.escaped = escaped;

  state.lastRunAwayResult = {
    playerName: player.name,
    monsterHe: monster.name.he,
    monsterEn: monster.name.en,
    roll: rawRoll,
    mod,
    total,
    escaped
  };

  if (escaped) {
    addLog(state, `${player.name} הטיל ${rawRoll} (${mod >= 0 ? '+' : ''}${mod}) וברח מ-${monster.name.he}!`, `${player.name} rolled ${rawRoll} (${mod >= 0 ? '+' : ''}${mod}) and escaped ${monster.name.en}!`);
    if (monster.loseLevelsOnEscape && (!monster.noPursueLevel || player.level > monster.noPursueLevel)) {
      player.level = Math.max(1, player.level - monster.loseLevelsOnEscape);
    }
    // Tuba of Charm: draw 1 face-down treasure on escape
    const hasTuba = player.items.some(it => it.equipped && it.card.treasureOnEscape);
    if (hasTuba) {
      const t = drawCard(state, DECKS.TREASURE, rng);
      if (t) player.hand.push(t);
    }
  } else {
    const outcome = applyBadStuff(state, entry.playerIndex, monster, rng);
    if (!outcome.noBanner) {
      state.lastBadStuff = {
        playerIndex: entry.playerIndex,
        playerName: player.name,
        detailHe: outcome.he,
        detailEn: outcome.en
      };
    }
    addLog(state,
      `⚠️ תוצאה רעה: ${player.name} — ${outcome.he}`,
      `⚠️ Bad Stuff: ${player.name} — ${outcome.en}`
    );
  }

  return advanceRunAwayQueue(state);
}

function advanceRunAwayQueue(state) {
  const ra = state.runAwayState;
  ra.currentIdx++;
  if (ra.currentIdx >= ra.queue.length) {
    return finishRunAway(state);
  }
  return { ok: true, done: false };
}

function finishRunAway(state) {
  if (state.combat) {
    for (const m of state.combat.monsters) {
      discardCard(state, m.card);
      for (const enh of m.enhancers) discardCard(state, enh);
    }
    for (const os of state.combat.oneShotsUsed) discardCard(state, os.card);
    state.combat = null;
  }
  state.runAwayState = null;

  // Check if any player died and needs body looting
  const deadIdx = state.players.findIndex(p => p.dead && (p.hand.length > 0 || p.items.length > 0 || p.hireling));
  if (deadIdx !== -1) {
    return startLootBody(state, deadIdx);
  }
  return checkEndTurnOrCharity(state);
}

const SLOT_NAMES = {
  headgear: { he: 'כיסוי ראש', en: 'Headgear' },
  armor: { he: 'שריון', en: 'Armor' },
  footgear: { he: 'נעליים', en: 'Footgear' }
};

export function applyBadStuff(state, playerIndex, monster, rng = Math.random) {
  const player = state.players[playerIndex];
  const eff = monster.badStuffEffect || { type: 'none' };

  switch (eff.type) {
    case 'none':
      return { he: 'לא קרה כלום.', en: 'Nothing happened.' };
    case 'death': {
      const lostItems = player.items.length;
      const lostHand = player.hand.length;
      handleDeath(state, playerIndex);
      return {
        he: `מתת! איבדת ${lostItems} פריטים ו-${lostHand} קלפים ביד (שמרת דרגה, גזע ומקצוע)`,
        en: `You died! Lost ${lostItems} items and ${lostHand} hand cards (kept Level, Race & Class)`
      };
    }
    case 'death_unless_wizard':
      if (hasClass(player, 'wizard')) {
        const idx = player.classes.findIndex(c => c.classId === 'wizard');
        if (idx !== -1) {
          const [c] = player.classes.splice(idx, 1);
          discardCard(state, c);
        }
        revalidateEquipment(player);
        return { he: 'נזרק מקצוע: אשף', en: 'Lost Class: Wizard' };
      } else {
        const lostItems = player.items.length;
        const lostHand = player.hand.length;
        handleDeath(state, playerIndex);
        return {
          he: `מתת! איבדת ${lostItems} פריטים ו-${lostHand} קלפים ביד (שמרת דרגה, גזע ומקצוע)`,
          en: `You died! Lost ${lostItems} items and ${lostHand} hand cards (kept Level, Race & Class)`
        };
      }
    case 'lose_levels': {
      const amt = (eff.elfLevels && hasRace(player, 'elf')) ? eff.elfLevels : eff.levels;
      const before = player.level;
      player.level = Math.max(1, player.level - amt);
      const lost = before - player.level;
      if (lost === 0) {
        return { he: 'כבר ברמה 1, לא ירדה רמה', en: 'Already Level 1, no Level lost', noBanner: true };
      }
      return lost === 1
        ? { he: 'איבדת רמה', en: 'Lost 1 Level' }
        : { he: `איבדת ${lost} רמות`, en: `Lost ${lost} Levels` };
    }
    case 'reset_level_1':
      player.level = 1;
      return { he: 'ירדת לרמה 1', en: 'Reduced to Level 1' };
    case 'orcs_roll': {
      const r = rollDie(rng);
      if (r <= 2) {
        const lostItems = player.items.length;
        const lostHand = player.hand.length;
        handleDeath(state, playerIndex);
        return { he: `הקובייה: ${r}, מתת! איבדת ${lostItems} פריטים ו-${lostHand} קלפים ביד`, en: `Die: ${r}, died! Lost ${lostItems} items and ${lostHand} cards` };
      }
      const before = player.level;
      player.level = Math.max(1, player.level - r);
      const lost = before - player.level;
      if (lost === 0) return { he: `הקובייה: ${r}, כבר ברמה 1, לא ירדה רמה`, en: `Die: ${r}, already Level 1`, noBanner: true };
      return { he: `הקובייה: ${r}, איבדת ${lost} רמות`, en: `Die: ${r}, lost ${lost} Levels` };
    }
    case 'lose_slot': {
      const rem = removeItemBySlot(state, player, eff.slot);
      const sn = SLOT_NAMES[eff.slot] || { he: eff.slot, en: eff.slot };
      return rem
        ? { he: `נזרק: ${rem.name.he}`, en: `Discarded: ${rem.name.en}` }
        : { he: `אין ${sn.he} לזרוק`, en: `No ${sn.en} to discard` };
    }
    case 'lose_slots': {
      const dropped = [];
      for (const s of eff.slots) {
        const rem = removeItemBySlot(state, player, s);
        if (rem) dropped.push(rem);
      }
      return dropped.length
        ? { he: `נזרק: ${dropped.map(c => c.name.he).join(', ')}`, en: `Discarded: ${dropped.map(c => c.name.en).join(', ')}` }
        : { he: 'אין שריון או נעליים לזרוק', en: 'No Armor or Footgear to discard' };
    }
    case 'lose_slot_or_level': {
      const rem = removeItemBySlot(state, player, eff.slot);
      if (rem) return { he: `נזרק: ${rem.name.he}`, en: `Discarded: ${rem.name.en}` };
      const before = player.level;
      player.level = Math.max(1, player.level - eff.levels);
      const lost = before - player.level;
      return lost > 0
        ? { he: 'אין נעליים — איבדת רמה', en: 'No Footgear — lost 1 Level' }
        : { he: 'אין נעליים, וכבר ברמה 1', en: 'No Footgear, already Level 1', noBanner: true };
    }
    case 'lose_slot_and_level': {
      const rem = removeItemBySlot(state, player, eff.slot);
      const before = player.level;
      player.level = Math.max(1, player.level - eff.levels);
      const lost = before - player.level;
      const sn = SLOT_NAMES[eff.slot] || { he: eff.slot, en: eff.slot };
      const lvlHe = lost > 0 ? ', ואיבדת רמה' : '';
      const lvlEn = lost > 0 ? ', lost 1 Level' : '';
      return rem
        ? { he: `נזרק: ${rem.name.he}${lvlHe}`, en: `Discarded: ${rem.name.en}${lvlEn}` }
        : { he: `אין ${sn.he} לזרוק${lvlHe}`, en: `No ${sn.en} to discard${lvlEn}` };
    }
    case 'lose_class_or_levels':
      if (player.classes.length > 0) {
        const lostNames = player.classes.map(c => c.name);
        while (player.classes.length) discardCard(state, player.classes.pop());
        revalidateEquipment(player);
        return { he: `נזרק מקצוע: ${lostNames.map(n => n.he).join(', ')}`, en: `Lost Class: ${lostNames.map(n => n.en).join(', ')}` };
      } else {
        const before = player.level;
        player.level = Math.max(1, player.level - eff.levels);
        const lost = before - player.level;
        if (lost === 0) return { he: 'כבר ברמה 1, לא ירדה רמה', en: 'Already Level 1, no Level lost', noBanner: true };
        return { he: `איבדת ${lost} רמות`, en: `Lost ${lost} Levels` };
      }
    case 'lose_race_and_class': {
      while (player.races.length) discardCard(state, player.races.pop());
      while (player.classes.length) discardCard(state, player.classes.pop());
      if (player.halfBreed) { discardCard(state, player.halfBreed); player.halfBreed = null; }
      if (player.superMunchkin) { discardCard(state, player.superMunchkin); player.superMunchkin = null; }
      revalidateEquipment(player);
      return { he: 'איבדת גזע ומקצוע (חזרת לאדם)', en: 'Lost Race and Class (now Human)' };
    }
    case 'lose_big_items': {
      const dropped = [];
      player.items = player.items.filter(it => {
        if (it.card.big) { dropped.push(it.card); discardCard(state, it.card); return false; }
        return true;
      });
      return dropped.length
        ? { he: `נזרקו פריטים גדולים: ${dropped.map(c => c.name.he).join(', ')}`, en: `Dropped Big items: ${dropped.map(c => c.name.en).join(', ')}` }
        : { he: 'אין פריטים גדולים לזרוק', en: 'No Big items to drop' };
    }
    case 'match_lowest_level': {
      const minLvl = Math.min(...state.players.map(p => p.level));
      player.level = minLvl;
      return { he: `ירדת לרמה הנמוכה ביותר (עכשיו רמה ${player.level})`, en: `Reduced to lowest Level (now Level ${player.level})` };
    }
    case 'discard_hand': {
      const names = player.hand.map(c => c.name);
      while (player.hand.length) discardCard(state, player.hand.pop());
      return names.length
        ? { he: `נזרקו ${names.length} קלפים מהיד: ${names.map(n => n.he).join(', ')}`, en: `Discarded ${names.length} cards: ${names.map(n => n.en).join(', ')}` }
        : { he: 'אין קלפים ביד לזרוק', en: 'No cards in hand to discard' };
    }
    case 'discard_hand_or_levels':
      if (player.hand.length > 0) {
        const names = player.hand.map(c => c.name);
        while (player.hand.length) discardCard(state, player.hand.pop());
        return { he: `נזרקו ${names.length} קלפים מהיד: ${names.map(n => n.he).join(', ')}`, en: `Discarded ${names.length} cards: ${names.map(n => n.en).join(', ')}` };
      } else {
        player.level = Math.max(1, player.level - eff.levels);
        return { he: `איבדת ${eff.levels} רמות (עכשיו רמה ${player.level})`, en: `Lost ${eff.levels} Levels (now Level ${player.level})` };
      }
    case 'lose_all_items_and_hand':
      while (player.items.length) discardCard(state, player.items.pop().card);
      while (player.hand.length) discardCard(state, player.hand.pop());
      return { he: 'איבדת את כל הציוד וכל הקלפים ביד', en: 'Lost all Items and entire hand' };
    case 'lose_items_value': {
      let remaining = eff.value;
      const dropped = [];
      player.items.sort((a, b) => (a.card.value || 0) - (b.card.value || 0));
      while (player.items.length > 0 && remaining > 0) {
        const it = player.items.pop();
        remaining -= (it.card.value || 0);
        dropped.push(it.card);
        discardCard(state, it.card);
      }
      return dropped.length
        ? { he: `נזרק: ${dropped.map(c => c.name.he).join(', ')}`, en: `Discarded: ${dropped.map(c => c.name.en).join(', ')}` }
        : { he: 'אין פריטים לזרוק', en: 'No items to discard' };
    }
    case 'lose_items_count': {
      const dropped = [];
      for (let i = 0; i < eff.count && player.items.length > 0; i++) {
        const c = player.items.pop().card;
        dropped.push(c);
        discardCard(state, c);
      }
      return dropped.length
        ? { he: `נזרק: ${dropped.map(c => c.name.he).join(', ')}`, en: `Discarded: ${dropped.map(c => c.name.en).join(', ')}` }
        : { he: 'אין פריטים לזרוק', en: 'No items to discard' };
    }
    case 'lose_roll_cards_or_items': {
      const rolled = rollDie(rng);
      let count = rolled;
      const lost = [];
      while (count > 0 && (player.hand.length > 0 || player.items.length > 0)) {
        const c = player.hand.length > 0 ? player.hand.pop() : player.items.pop().card;
        lost.push(c.name);
        discardCard(state, c);
        count--;
      }
      return lost.length
        ? { he: `הקובייה: ${rolled}, איבדת ${lost.length} קלפים: ${lost.map(n => n.he).join(', ')}`, en: `Die: ${rolled}, lost ${lost.length} cards: ${lost.map(n => n.en).join(', ')}` }
        : { he: `הקובייה: ${rolled}, אין קלפים לזרוק`, en: `Die: ${rolled}, no cards to lose` };
    }
    case 'each_player_steals_one': {
      let stolen = 0;
      for (let i = 0; i < state.players.length; i++) {
        if (i === playerIndex || state.players[i].dead) continue;
        if (player.items.length > 0) {
          state.players[i].hand.push(player.items.pop().card);
          stolen++;
        } else if (player.hand.length > 0) {
          state.players[i].hand.push(player.hand.pop());
          stolen++;
        }
      }
      return { he: `שחקנים לקחו ממך ${stolen} קלפים`, en: `Other players took ${stolen} cards` };
    }
    case 'each_player_takes_hand': {
      let taken = 0;
      for (let i = 0; i < state.players.length; i++) {
        if (i === playerIndex || state.players[i].dead) continue;
        if (player.hand.length > 0) {
          state.players[i].hand.push(player.hand.pop());
          taken++;
        }
      }
      while (player.hand.length) discardCard(state, player.hand.pop());
      return { he: `שחקנים לקחו ${taken} קלפים מהיד והשאר נזרק`, en: `Players took ${taken} cards, rest discarded` };
    }
    case 'highest_players_steal_item': {
      const maxLvl = Math.max(...state.players.filter((_, idx) => idx !== playerIndex).map(p => p.level));
      let taken = 0;
      for (let i = 0; i < state.players.length; i++) {
        if (i === playerIndex || state.players[i].dead) continue;
        if (state.players[i].level === maxLvl && player.items.length > 0) {
          state.players[i].hand.push(player.items.pop().card);
          taken++;
        }
      }
      return { he: `נלקחו ממך ${taken} פריטים`, en: `${taken} items taken from you` };
    }
  }
  return { he: '', en: '' };
}

function removeItemBySlot(state, player, slot) {
  const idx = player.items.findIndex(it => it.equipped && it.card.slot === slot);
  if (idx !== -1) {
    const [removed] = player.items.splice(idx, 1);
    discardCard(state, removed.card);
    if (slot === 'headgear') {
      player.curses = player.curses.filter(c => {
        if (c.curseEffect === 'chicken_on_head') { discardCard(state, c); return false; }
        return true;
      });
    }
    return removed.card;
  }
  return null;
}

export function handleDeath(state, playerIndex) {
  const player = state.players[playerIndex];
  player.dead = true;
  // Keeps Level, Race, Class, Half-Breed, Super Munchkin, persistent curses
  addLog(state, `💀 ${player.name} מת! (שומר על דרגה, גזע ומקצוע)`, `💀 ${player.name} died! (Keeps Level, Race & Class)`);
}

function startLootBody(state, deadPlayerIndex) {
  const deadPlayer = state.players[deadPlayerIndex];
  const pool = [...deadPlayer.hand, ...deadPlayer.items.map(it => it.card)];
  if (deadPlayer.hireling) pool.push(deadPlayer.hireling.card);
  deadPlayer.hand = [];
  deadPlayer.items = [];
  deadPlayer.hireling = null;

  const order = state.players
    .map((p, idx) => ({ idx, level: p.level, dead: p.dead }))
    .filter(x => x.idx !== deadPlayerIndex && !x.dead)
    .sort((a, b) => b.level - a.level)
    .map(x => x.idx);

  if (pool.length === 0 || order.length === 0) {
    for (const c of pool) discardCard(state, c);
    return checkEndTurnOrCharity(state);
  }

  state.phase = PHASES.LOOT_BODY;
  state.lootBodyState = {
    deadPlayerIndex,
    pool,
    order,
    turnIdx: 0
  };
  return { ok: true };
}

export function lootBodyPick(state, cardUid) {
  if (state.phase !== PHASES.LOOT_BODY || !state.lootBodyState) return { ok: false };
  const lb = state.lootBodyState;
  const pickerIdx = lb.order[lb.turnIdx];
  const cardIdx = lb.pool.findIndex(c => c.uid === cardUid);
  if (cardIdx === -1) return { ok: false };

  const [card] = lb.pool.splice(cardIdx, 1);
  state.players[pickerIdx].hand.push(card);
  addLog(state, `${state.players[pickerIdx].name} בזז ${card.name.he} מהגופה.`, `${state.players[pickerIdx].name} looted ${card.name.en}.`);

  lb.turnIdx++;
  if (lb.turnIdx >= lb.order.length || lb.pool.length === 0) {
    for (const rem of lb.pool) discardCard(state, rem);
    state.lootBodyState = null;
    return checkEndTurnOrCharity(state);
  }
  return { ok: true };
}

// ================= CURSES & SPECIAL ACTIONS =================

export function applyCurse(state, targetIndex, curseCard, fromDoor = false) {
  const target = state.players[targetIndex];
  if (fromDoor && target.items.some(it => it.equipped && it.card.blocksDoorCurse && canUseItem(target, it.card, it.cheated))) {
    addLog(state, `סנדלי ההגנה של ${target.name} ביטלו את הקללה!`, `${target.name}'s Sandals of Protection blocked the Curse!`);
    discardCard(state, curseCard);
    return { blocked: true };
  }

  const eff = curseCard.curseEffect;
  if (curseCard.persistent) {
    target.curses.push(curseCard);
    return { applied: true, persistent: true };
  }

  let outcome = null;
  switch (eff) {
    case 'lose_levels': {
      const before = target.level;
      target.level = Math.max(1, target.level - (curseCard.levels || 1));
      const lost = before - target.level;
      outcome = lost > 0
        ? { he: lost === 1 ? 'איבדת רמה' : `איבדת ${lost} רמות`, en: lost === 1 ? 'Lost 1 Level' : `Lost ${lost} Levels` }
        : { he: 'כבר ברמה 1, לא ירדה רמה', en: 'Already Level 1, no Level lost' };
      break;
    }
    case 'change_sex':
      target.sex = target.sex === 'male' ? 'female' : 'male';
      revalidateEquipment(target);
      outcome = { he: `המין השתנה ל-${target.sex === 'male' ? 'זכר' : 'נקבה'}`, en: `Sex changed to ${target.sex}` };
      break;
    case 'lose_slot': {
      const rem = removeItemBySlot(state, target, curseCard.slot);
      const sn = SLOT_NAMES[curseCard.slot] || { he: curseCard.slot, en: curseCard.slot };
      outcome = rem
        ? { he: `נזרק: ${rem.name.he}`, en: `Discarded: ${rem.name.en}` }
        : { he: `אין ${sn.he} לזרוק`, en: `No ${sn.en} to discard` };
      break;
    }
    case 'lose_class':
      if (target.classes.length > 0) {
        const old = target.classes.pop();
        discardCard(state, old);
        if (target.classes.length === 0 && target.superMunchkin) {
          discardCard(state, target.superMunchkin);
          target.superMunchkin = null;
        }
        revalidateEquipment(target);
        outcome = { he: `נזרק מקצוע: ${old.name.he}`, en: `Lost Class: ${old.name.en}` };
      } else {
        outcome = { he: 'אין מקצוע לזרוק', en: 'No Class to lose' };
      }
      break;
    case 'lose_race':
      if (target.races.length > 0) {
        const old = target.races.pop();
        discardCard(state, old);
        if (target.races.length === 0 && target.halfBreed) {
          discardCard(state, target.halfBreed);
          target.halfBreed = null;
        }
        revalidateEquipment(target);
        outcome = { he: `נזרק גזע: ${old.name.he} (חזרת לאדם)`, en: `Lost Race: ${old.name.en} (now Human)` };
      } else {
        outcome = { he: 'אין גזע לזרוק', en: 'No Race to lose' };
      }
      break;
    case 'change_class':
      if (target.classes.length > 0) {
        const oldClass = target.classes.pop();
        const repl = [...state.doorDiscard].reverse().find(c => c.type === CARD_TYPES.CLASS);
        discardCard(state, oldClass);
        if (repl) {
          state.doorDiscard.splice(state.doorDiscard.indexOf(repl), 1);
          target.classes.push(repl);
          addLog(state, `${target.name} שינה מקצוע ל-${repl.name.he}.`, `${target.name} changed Class to ${repl.name.en}.`);
        } else {
          if (target.classes.length === 0 && target.superMunchkin) {
            discardCard(state, target.superMunchkin);
            target.superMunchkin = null;
          }
          addLog(state, `${target.name} איבד את המקצוע.`, `${target.name} lost Class.`);
        }
        revalidateEquipment(target);
      }
      break;
    case 'change_race':
      if (target.races.length > 0) {
        const oldRace = target.races.pop();
        const repl = [...state.doorDiscard].reverse().find(c => c.type === CARD_TYPES.RACE);
        discardCard(state, oldRace);
        if (repl) {
          state.doorDiscard.splice(state.doorDiscard.indexOf(repl), 1);
          target.races.push(repl);
          addLog(state, `${target.name} שינה גזע ל-${repl.name.he}.`, `${target.name} changed Race to ${repl.name.en}.`);
        } else {
          if (target.races.length === 0 && target.halfBreed) {
            discardCard(state, target.halfBreed);
            target.halfBreed = null;
          }
          addLog(state, `${target.name} איבד את הגזע והפך לאדם (Human).`, `${target.name} lost Race and became Human.`);
        }
        revalidateEquipment(target);
      }
      break;
    case 'lose_big_item': {
      const idx = target.items.findIndex(it => it.card.big);
      if (idx !== -1) discardCard(state, target.items.splice(idx, 1)[0].card);
      break;
    }
    case 'lose_small_item': {
      const idx = target.items.findIndex(it => !it.card.big);
      if (idx !== -1) discardCard(state, target.items.splice(idx, 1)[0].card);
      break;
    }
    case 'lose_biggest_item': {
      if (target.items.length > 0) {
        let bestIdx = 0;
        for (let i = 1; i < target.items.length; i++) {
          if ((target.items[i].card.bonus || 0) > (target.items[bestIdx].card.bonus || 0)) bestIdx = i;
        }
        discardCard(state, target.items.splice(bestIdx, 1)[0].card);
      }
      break;
    }
    case 'lose_two_cards':
      for (let i = 0; i < 2 && target.hand.length > 0; i++) {
        discardCard(state, target.hand.pop());
      }
      break;
    case 'income_tax': {
      if (target.items.length > 0) {
        const first = target.items.pop();
        const taxVal = first.card.value || 0;
        discardCard(state, first.card);
        for (let i = 0; i < state.players.length; i++) {
          if (i === targetIndex) continue;
          const p = state.players[i];
          let paid = 0;
          p.items.sort((a, b) => (a.card.value || 0) - (b.card.value || 0));
          while (p.items.length > 0 && paid < taxVal) {
            const it = p.items.pop();
            paid += (it.card.value || 0);
            discardCard(state, it.card);
          }
          if (paid < taxVal) p.level = Math.max(1, p.level - 1);
        }
      }
      break;
    }
  }
  if (outcome) {
    state.lastBadStuff = {
      playerIndex: targetIndex,
      playerName: target.name,
      detailHe: outcome.he,
      detailEn: outcome.en
    };
    addLog(state, `🔮 ${target.name}: ${outcome.he}`, `🔮 ${target.name}: ${outcome.en}`);
  }
  discardCard(state, curseCard);
  return { applied: true, outcome };
}

export function playDivineIntervention(state, card) {
  const target = state.options.targetLevel;
  for (const p of state.players) {
    if (!p.dead && hasClass(p, 'cleric')) {
      p.level = Math.min(target, p.level + 1);
    }
  }
  discardCard(state, card);
  addLog(state, `✨ התערבות אלוהית! כל הכוהנים עלו דרגה!`, `✨ Divine Intervention! All Clerics gained a Level!`);
  const winnerIdx = state.players.findIndex(p => p.level >= target);
  if (winnerIdx !== -1) {
    state.phase = PHASES.GAME_OVER;
    state.winnerIndex = winnerIdx;
  }
}

// ================= PLAY CARD FROM HAND / EQUIPMENT / ABILITIES =================

function resolveCharityIfSatisfied(state) {
  if (state.phase === PHASES.CHARITY) {
    const cur = state.players[state.currentPlayerIndex];
    if (cur.hand.length <= getHandLimit(cur)) {
      advanceTurn(state);
    }
  }
}

export function playCardFromHand(state, playerIndex, cardUid, opts = {}, rng = Math.random) {
  const res = _playCardFromHand(state, playerIndex, cardUid, opts, rng);
  if (res.ok) {
    state.lastBadStuff = null;
    resolveCharityIfSatisfied(state);
  }
  return res;
}

function _playCardFromHand(state, playerIndex, cardUid, opts = {}, rng = Math.random) {
  const player = state.players[playerIndex];
  const cardIdx = player.hand.findIndex(c => c.uid === cardUid);
  if (cardIdx === -1) return { ok: false, reasonHe: 'קלף לא נמצא.', reasonEn: 'Card not found.' };
  const card = player.hand[cardIdx];

  const isMyTurn = playerIndex === state.currentPlayerIndex;
  const inCombat = state.phase === PHASES.COMBAT;

  // RACE
  if (card.type === CARD_TYPES.RACE) {
    if (!isMyTurn) return { ok: false, reasonHe: 'אפשר לשחק גזע רק בתורך.', reasonEn: 'Can only play Race on your turn.' };
    const maxRaces = player.halfBreed ? 2 : 1;
    if (player.races.some(r => r.raceId === card.raceId)) {
      return { ok: false, reasonHe: 'כבר יש לך גזע זהה.', reasonEn: 'Duplicate Race not allowed.' };
    }
    if (player.races.length >= maxRaces) {
      discardCard(state, player.races.shift());
    }
    player.hand.splice(cardIdx, 1);
    player.races.push(card);
    revalidateEquipment(player);
    addLog(state, `${player.name} הפך ל-${card.name.he}.`, `${player.name} became ${card.name.en}.`);
    return { ok: true };
  }

  // CLASS
  if (card.type === CARD_TYPES.CLASS) {
    if (!isMyTurn) return { ok: false, reasonHe: 'אפשר לשחק מקצוע רק בתורך.', reasonEn: 'Can only play Class on your turn.' };
    const maxClasses = player.superMunchkin ? 2 : 1;
    if (player.classes.some(c => c.classId === card.classId)) {
      return { ok: false, reasonHe: 'כבר יש לך מקצוע זהה.', reasonEn: 'Duplicate Class not allowed.' };
    }
    if (player.classes.length >= maxClasses) {
      discardCard(state, player.classes.shift());
    }
    player.hand.splice(cardIdx, 1);
    player.classes.push(card);
    revalidateEquipment(player);
    addLog(state, `${player.name} הפך ל-${card.name.he}.`, `${player.name} became ${card.name.en}.`);
    return { ok: true };
  }

  // BOOSTER (Half-Breed / Super Munchkin)
  if (card.type === CARD_TYPES.BOOSTER) {
    if (!isMyTurn) return { ok: false, reasonHe: 'אפשר לשחק רק בתורך.', reasonEn: 'Only on your turn.' };
    if (card.boosterType === 'race') {
      if (player.races.length === 0) return { ok: false, reasonHe: 'חייב להיות לך לפחות גזע אחד.', reasonEn: 'Must have at least 1 Race.' };
      if (player.halfBreed) discardCard(state, player.halfBreed);
      player.hand.splice(cardIdx, 1);
      player.halfBreed = card;
    } else {
      if (player.classes.length === 0) return { ok: false, reasonHe: 'חייב להיות לך לפחות מקצוע אחד.', reasonEn: 'Must have at least 1 Class.' };
      if (player.superMunchkin) discardCard(state, player.superMunchkin);
      player.hand.splice(cardIdx, 1);
      player.superMunchkin = card;
    }
    revalidateEquipment(player);
    return { ok: true };
  }

  // ITEM
  if (card.type === CARD_TYPES.ITEM) {
    if (!isMyTurn || inCombat || state.phase === PHASES.RUN_AWAY) {
      return { ok: false, reasonHe: 'אפשר להניח פריט רק בתורך מחוץ לקרב.', reasonEn: 'Can only play Items on your turn outside combat.' };
    }
    if (card.big && !canCarryBigItem(player)) {
      return { ok: false, reasonHe: 'אי אפשר לשאת עוד פריט גדול.', reasonEn: 'Cannot carry another Big item.' };
    }
    player.hand.splice(cardIdx, 1);
    const entry = { card, equipped: false, cheated: false };
    const eq = canEquipItem(player, entry);
    if (eq.ok) entry.equipped = true;
    player.items.push(entry);
    addLog(state, `${player.name} הניח ${card.name.he}.`, `${player.name} played ${card.name.en}.`);
    return { ok: true };
  }

  // HIRELING
  if (card.type === CARD_TYPES.HIRELING) {
    if (player.hireling) discardCard(state, player.hireling.card);
    player.hand.splice(cardIdx, 1);
    player.hireling = { card };
    addLog(state, `${player.name} גייס שכיר!`, `${player.name} played a Hireling!`);
    return { ok: true };
  }

  // HOARD
  if (card.type === CARD_TYPES.HOARD) {
    player.hand.splice(cardIdx, 1);
    for (let i = 0; i < 3; i++) {
      const t = drawCard(state, DECKS.TREASURE, rng);
      if (t) player.hand.push(t);
    }
    discardCard(state, card);
    addLog(state, `${player.name} פתח אוצר גדול ושלף 3 אוצרות!`, `${player.name} played Hoard! and drew 3 Treasures!`);
    return { ok: true };
  }

  // GO UP A LEVEL
  if (card.type === CARD_TYPES.GUAL) {
    const targetLevel = state.options.targetLevel;
    const targetIdx = opts.targetIndex !== undefined ? opts.targetIndex : playerIndex;
    const targetPlayer = state.players[targetIdx];

    if (card.requiresHireling) {
      const hOwner = state.players.find(p => p.hireling);
      if (!hOwner) return { ok: false, reasonHe: 'אין שכיר במשחק.', reasonEn: 'No Hireling in play.' };
      discardCard(state, hOwner.hireling.card);
      hOwner.hireling = null;
    }
    if (card.notHighest) {
      const maxLvl = Math.max(...state.players.map(p => p.level));
      if (player.level >= maxLvl) {
        return { ok: false, reasonHe: 'אסור לשחק כשאתה בדרגה הגבוהה ביותר.', reasonEn: 'Cannot play if at/tied for highest Level.' };
      }
    }
    if (card.stealLevel) {
      const victim = state.players[targetIdx];
      if (targetIdx === playerIndex || victim.level <= 1) {
        return { ok: false, reasonHe: 'בחר שחקן אחר בדרגה 2 ומעלה.', reasonEn: 'Pick another player at Level 2+.' };
      }
      if (player.level + 1 >= targetLevel) {
        return { ok: false, reasonHe: 'אי אפשר להגיע לדרגה המנצחת עם קלף עלה דרגה.', reasonEn: 'Cannot reach winning Level with GUAL.' };
      }
      victim.level -= 1;
      player.level += 1;
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      addLog(state, `${player.name} גנב דרגה מ-${victim.name}!`, `${player.name} stole a Level from ${victim.name}!`);
      return { ok: true };
    }

    if (targetPlayer.dead || targetPlayer.level + 1 >= targetLevel) {
      return { ok: false, reasonHe: 'אי אפשר לתת את הדרגה המנצחת עם קלף זה.', reasonEn: 'Cannot gain winning Level with this card.' };
    }
    targetPlayer.level += 1;
    player.hand.splice(cardIdx, 1);
    discardCard(state, card);
    addLog(state, `${targetPlayer.name} עלה לדרגה ${targetPlayer.level} (${card.name.he})!`, `${targetPlayer.name} went up to Level ${targetPlayer.level} (${card.name.en})!`);
    return { ok: true };
  }

  // CURSE
  if (card.type === CARD_TYPES.CURSE) {
    if (state.options.friendlyMode && opts.targetIndex !== playerIndex) {
      return { ok: false, reasonHe: 'מצב ידידותי פעיל — אי אפשר לקלל אחרים.', reasonEn: 'Friendly mode active.' };
    }
    const targetIdx = opts.targetIndex !== undefined ? opts.targetIndex : playerIndex;
    player.hand.splice(cardIdx, 1);
    addLog(state, `${player.name} הטיל ${card.name.he} על ${state.players[targetIdx].name}!`, `${player.name} cast ${card.name.en} on ${state.players[targetIdx].name}!`);
    applyCurse(state, targetIdx, card, false);
    return { ok: true };
  }

  // MONSTER ENHANCER (in combat)
  if (card.type === CARD_TYPES.ENHANCER) {
    if (!inCombat || !state.combat) return { ok: false, reasonHe: 'אפשר לשחק רק בזמן קרב.', reasonEn: 'Only usable in combat.' };
    if (state.options.friendlyMode && playerIndex !== state.currentPlayerIndex && (card.monsterBonus || 0) > 0) {
      return { ok: false, reasonHe: 'מצב ידידותי פעיל.', reasonEn: 'Friendly mode active.' };
    }
    player.hand.splice(cardIdx, 1);
    const mIdx = opts.monsterIndex || 0;
    const targetMonster = state.combat.monsters[mIdx] || state.combat.monsters[0];
    if (card.isMate) {
      const mate = {
        uid: `${targetMonster.uid}_mate_${Date.now()}`,
        card: targetMonster.card,
        enhancers: [...targetMonster.enhancers],
        isMate: true
      };
      state.combat.monsters.push(mate);
      discardCard(state, card);
      addLog(state, `${player.name} הוסיף בן זוג ל-${targetMonster.card.name.he}!`, `${player.name} added a Mate to ${targetMonster.card.name.en}!`);
    } else {
      // Mate rule: anything enhancing a monster also enhances its Mate
      for (const m of state.combat.monsters) {
        if (m.card.id === targetMonster.card.id) {
          m.enhancers.push(card);
        }
      }
      addLog(state, `${player.name} שיחק ${card.name.he} על ${targetMonster.card.name.he}!`, `${player.name} played ${card.name.en} on ${targetMonster.card.name.en}!`);
    }
    return { ok: true };
  }

  // ACTION CARDS
  if (card.type === CARD_TYPES.ACTION) {
    if (card.actionType === 'wandering_monster') {
      if (!inCombat || !state.combat) return { ok: false, reasonHe: 'רק בזמן קרב.', reasonEn: 'Only in combat.' };
      const mCard = player.hand.find(c => c.uid === opts.monsterUid && c.type === CARD_TYPES.MONSTER);
      if (!mCard) return { ok: false, reasonHe: 'בחר מפלצת מהיד.', reasonEn: 'Select a Monster from hand.' };
      player.hand.splice(player.hand.indexOf(mCard), 1);
      player.hand.splice(player.hand.findIndex(c => c.uid === cardUid), 1);
      discardCard(state, card);
      state.combat.monsters.push({ uid: mCard.uid, card: mCard, enhancers: [], isMate: false });
      addLog(state, `${player.name} הוסיף מפלצת משוטטת: ${mCard.name.he}!`, `${player.name} added Wandering Monster: ${mCard.name.en}!`);
      return { ok: true };
    }
    if (card.actionType === 'out_to_lunch') {
      if (!inCombat || !state.combat) return { ok: false, reasonHe: 'רק בזמן קרב.', reasonEn: 'Only in combat.' };
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      const fighter = state.players[state.currentPlayerIndex];
      for (let i = 0; i < 2; i++) {
        const t = drawCard(state, DECKS.TREASURE, rng);
        if (t) fighter.hand.push(t);
      }
      for (const m of state.combat.monsters) discardCard(state, m.card);
      state.combat = null;
      addLog(state, `יצאו לארוחה! ${fighter.name} שלף 2 אוצרות בלי דרגה.`, `Out to Lunch! ${fighter.name} drew 2 Treasures.`);
      return checkEndTurnOrCharity(state);
    }
    if (card.actionType === 'illusion') {
      if (!inCombat || !state.combat) return { ok: false, reasonHe: 'רק בזמן קרב.', reasonEn: 'Only in combat.' };
      const newM = player.hand.find(c => c.uid === opts.monsterUid && c.type === CARD_TYPES.MONSTER);
      if (!newM) return { ok: false, reasonHe: 'בחר מפלצת מהיד להחלפה.', reasonEn: 'Select a Monster from hand.' };
      player.hand.splice(player.hand.indexOf(newM), 1);
      player.hand.splice(player.hand.findIndex(c => c.uid === cardUid), 1);
      discardCard(state, card);
      const oldM = state.combat.monsters.shift();
      if (oldM) discardCard(state, oldM.card);
      state.combat.monsters.push({ uid: newM.uid, card: newM, enhancers: [], isMate: false });
      addLog(state, `אשליה! ${oldM?.card.name.he} הוחלף ב-${newM.name.he}!`, `Illusion! Replaced ${oldM?.card.name.en} with ${newM.name.en}!`);
      return { ok: true };
    }
    if (card.actionType === 'cheat') {
      const targetItem = player.items.find(it => it.card.uid === opts.itemUid);
      if (!targetItem) return { ok: false, reasonHe: 'בחר פריט שעל השולחן.', reasonEn: 'Pick an Item on your table.' };
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      targetItem.cheated = true;
      targetItem.equipped = true;
      addLog(state, `${player.name} הצמיד רמאות ל-${targetItem.card.name.he}!`, `${player.name} attached Cheat! to ${targetItem.card.name.en}!`);
      return { ok: true };
    }
    if (card.actionType === 'divine_intervention') {
      player.hand.splice(cardIdx, 1);
      playDivineIntervention(state, card);
      return { ok: true };
    }
    if (card.actionType === 'help_me_out_here') {
      if (!inCombat || !state.combat || !isMyTurn) return { ok: false, reasonHe: 'רק בקרב שלך.', reasonEn: 'Only in your combat.' };
      const donorIdx = opts.targetIndex;
      const donor = state.players[donorIdx];
      if (!donor || donorIdx === playerIndex || donor.items.length === 0) {
        return { ok: false, reasonHe: 'בחר שחקן עם פריט.', reasonEn: 'Pick a player with an Item.' };
      }
      const stolen = donor.items.pop();
      player.items.push(stolen);
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      addLog(state, `תעזרו לי כאן! ${player.name} לקח ${stolen.card.name.he} מ-${donor.name}!`, `Help Me Out Here! ${player.name} took ${stolen.card.name.en} from ${donor.name}!`);
      return { ok: true };
    }
  }

  // UNDEAD MONSTER joining Undead combat without Wandering Monster
  if (card.type === CARD_TYPES.MONSTER && inCombat && state.combat && card.undead) {
    if (state.combat.monsters.some(m => m.card.undead)) {
      player.hand.splice(cardIdx, 1);
      state.combat.monsters.push({ uid: card.uid, card, enhancers: [], isMate: false });
      addLog(state, `${player.name} צירף אל-מת (${card.name.he}) לקרב!`, `${player.name} added Undead ${card.name.en} to combat!`);
      return { ok: true };
    }
  }

  // ONE-SHOTS
  if (card.type === CARD_TYPES.ONESHOT) {
    if (card.oneshotType === 'wishing_ring') {
      const cursedPlayer = state.players[opts.targetIndex ?? playerIndex];
      if (cursedPlayer.curses.length > 0) {
        const removed = cursedPlayer.curses.pop();
        discardCard(state, removed);
        player.hand.splice(cardIdx, 1);
        discardCard(state, card);
        addLog(state, `טבעת משאלות ביטלה את ${removed.name.he}!`, `Wishing Ring canceled ${removed.name.en}!`);
        return { ok: true };
      }
      return { ok: false, reasonHe: 'אין קללה מתמשכת לבטל.', reasonEn: 'No active curse to cancel.' };
    }

    if (card.oneshotType === 'wand_of_dowsing') {
      const targetDiscard = opts.discardDeck === 'treasure' ? state.treasureDiscard : state.doorDiscard;
      if (targetDiscard.length === 0) return { ok: false, reasonHe: 'ערימת הזריקה ריקה.', reasonEn: 'Discard pile is empty.' };
      const pick = opts.pickUid
        ? targetDiscard.find(c => c.uid === opts.pickUid)
        : targetDiscard[targetDiscard.length - 1];
      if (!pick) return { ok: false };
      targetDiscard.splice(targetDiscard.indexOf(pick), 1);
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      player.hand.push(pick);
      addLog(state, `${player.name} השתמש בשרביט גילוי ולקח ${pick.name.he}.`, `${player.name} used Wand of Dowsing for ${pick.name.en}.`);
      return { ok: true };
    }

    if (card.oneshotType === 'auto_escape' && state.phase === PHASES.RUN_AWAY && state.runAwayState) {
      const ra = state.runAwayState;
      const entry = ra.queue[ra.currentIdx];
      if (entry && entry.playerIndex === playerIndex) {
        player.hand.splice(cardIdx, 1);
        discardCard(state, card);
        entry.resolved = true;
        entry.escaped = true;
        addLog(state, `${player.name} ברח אוטומטית עם ${card.name.he}!`, `${player.name} escaped automatically with ${card.name.en}!`);
        advanceRunAwayQueue(state);
        return { ok: true };
      }
    }

    if (!inCombat || !state.combat) {
      return { ok: false, reasonHe: 'קלף חד-פעמי לקרב בלבד.', reasonEn: 'Usable in combat only.' };
    }

    const side = opts.side || (isMyTurn ? 'player' : 'monster');
    if (card.oneshotType === 'combat_bonus' || card.oneshotType === 'halitosis') {
      if (card.oneshotType === 'halitosis' && state.combat.monsters.some(m => m.card.id === 'floating_nose')) {
        player.hand.splice(cardIdx, 1);
        discardCard(state, card);
        state.combat.monsters = state.combat.monsters.filter(m => m.card.id !== 'floating_nose');
        addLog(state, `שיקוי הנשימה הרעה חיסל את האף המרחף!`, `Potion of Halitosis instantly killed Floating Nose!`);
        if (state.combat.monsters.length === 0) {
          state.combat = null;
          state.players[state.currentPlayerIndex].level = Math.min(state.options.targetLevel, state.players[state.currentPlayerIndex].level + 1);
          return checkEndTurnOrCharity(state);
        }
        return { ok: true };
      }
      player.hand.splice(cardIdx, 1);
      const entry = { labelHe: card.name.he, labelEn: card.name.en, value: card.bonus, card };
      if (side === 'player') state.combat.playerBonuses.push(entry);
      else state.combat.monsterBonuses.push(entry);
      state.combat.oneShotsUsed.push({ side, card, playerIndex });
      addLog(state, `${player.name} שיחק ${card.name.he} (+${card.bonus} ל${side === 'player' ? 'שחקן' : 'מפלצת'}).`, `${player.name} played ${card.name.en} (+${card.bonus} to ${side}).`);
      return { ok: true };
    }

    if (card.oneshotType === 'yuppie_water') {
      const elfCount = [state.players[state.currentPlayerIndex], state.combat.helperIndex !== null ? state.players[state.combat.helperIndex] : null]
        .filter(p => p && hasRace(p, 'elf')).length;
      if (elfCount === 0) return { ok: false, reasonHe: 'אין אלפים בקרב.', reasonEn: 'No Elves in combat.' };
      player.hand.splice(cardIdx, 1);
      const bonus = elfCount * 2;
      state.combat.playerBonuses.push({ labelHe: card.name.he, labelEn: card.name.en, value: bonus, card });
      state.combat.oneShotsUsed.push({ side: 'player', card, playerIndex });
      return { ok: true };
    }

    if (card.oneshotType === 'doppleganger') {
      if (state.combat.helperIndex !== null || !isMyTurn) {
        return { ok: false, reasonHe: 'הכפיל עובד רק בקרב לבד!', reasonEn: 'Doppleganger works in solo combat only!' };
      }
      player.hand.splice(cardIdx, 1);
      state.combat.dopplegangerActive = true;
      state.combat.oneShotsUsed.push({ side: 'player', card, playerIndex });
      addLog(state, `${player.name} הפעיל הכפיל (x2 עוצמה)!`, `${player.name} activated Doppleganger (2x strength)!`);
      return { ok: true };
    }

    if (card.oneshotType === 'pollymorph') {
      if (!isMyTurn) return { ok: false, reasonHe: 'רק בתורך.', reasonEn: 'Only on your turn.' };
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      const m = state.combat.monsters.shift();
      if (m) discardCard(state, m.card);
      addLog(state, `${player.name} הפך את המפלצת לתוכי שעף — בלי אוצרות ובלי דרגה!`, `${player.name} turned the Monster into a parrot — no Treasure, no Level!`);
      if (state.combat.monsters.length === 0) {
        state.combat = null;
        return checkEndTurnOrCharity(state);
      }
      return { ok: true };
    }

    if (card.oneshotType === 'magic_lamp') {
      if (!isMyTurn) return { ok: false, reasonHe: 'רק בתורך.', reasonEn: 'Only on your turn.' };
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      const m = state.combat.monsters.shift();
      if (m) {
        for (let i = 0; i < m.card.treasures; i++) {
          const t = drawCard(state, DECKS.TREASURE, rng);
          if (t) player.hand.push(t);
        }
        discardCard(state, m.card);
      }
      addLog(state, `${player.name} העלים מפלצת עם ${card.name.he} ולקח את אוצרה!`, `${player.name} vanished a Monster with ${card.name.en} and took its Treasure!`);
      if (state.combat.monsters.length === 0) {
        state.combat = null;
        return checkEndTurnOrCharity(state);
      }
      return { ok: true };
    }

    if (card.oneshotType === 'friendship_potion') {
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      for (const m of state.combat.monsters) discardCard(state, m.card);
      state.combat = null;
      state.phase = PHASES.TROUBLE_OR_LOOT;
      addLog(state, `שיקוי ידידות! כל המפלצות עזבו. מותר לבזוז החדר.`, `Friendship Potion! All Monsters left. May Loot the Room.`);
      return { ok: true };
    }

    if (card.oneshotType === 'transferral') {
      const targetIdx = opts.targetIndex;
      if (targetIdx === undefined || targetIdx === state.currentPlayerIndex) {
        return { ok: false, reasonHe: 'בחר שחקן להעברת הקרב.', reasonEn: 'Pick another player.' };
      }
      player.hand.splice(cardIdx, 1);
      discardCard(state, card);
      state.currentPlayerIndex = targetIdx;
      state.combat.helperIndex = null;
      addLog(state, `שיקוי העברה! הקרב עבר ל-${state.players[targetIdx].name}!`, `Transferral Potion! Combat transferred to ${state.players[targetIdx].name}!`);
      return { ok: true };
    }
  }

  return { ok: false, reasonHe: 'לא ניתן לשחק קלף זה כעת.', reasonEn: 'Cannot play this card right now.' };
}

// ================= CLASS & RACE ABILITIES =================

export function useWarriorBerserk(state, playerIndex, discardUid) {
  const player = state.players[playerIndex];
  if (state.phase !== PHASES.COMBAT || !state.combat || !hasClass(player, 'warrior')) return { ok: false };
  if (state.combat.warriorDiscards >= 3) return { ok: false, reasonHe: 'מקסימום 3 קלפים בזעם.', reasonEn: 'Max 3 cards for Berserk.' };
  const idx = player.hand.findIndex(c => c.uid === discardUid);
  if (idx === -1) return { ok: false };
  const [c] = player.hand.splice(idx, 1);
  discardCard(state, c);
  state.combat.warriorDiscards++;
  state.combat.playerBonuses.push({ labelHe: 'זעם לוחם', labelEn: 'Warrior Berserk', value: 1 });
  addLog(state, `${player.name} השליך קלף לזעם (+1).`, `${player.name} discarded a card for Berserk (+1).`);
  return { ok: true };
}

export function useWizardCharm(state, rng = Math.random) {
  const player = state.players[state.currentPlayerIndex];
  if (state.phase !== PHASES.COMBAT || !state.combat || !hasClass(player, 'wizard')) return { ok: false };
  if (player.hand.length < 3) return { ok: false, reasonHe: 'צריך לפחות 3 קלפים ביד.', reasonEn: 'Need at least 3 cards in hand.' };
  while (player.hand.length) discardCard(state, player.hand.pop());
  const m = state.combat.monsters.shift();
  if (m) {
    for (let i = 0; i < m.card.treasures; i++) {
      const t = drawCard(state, DECKS.TREASURE, rng);
      if (t) player.hand.push(t);
    }
    discardCard(state, m.card);
  }
  addLog(state, `${player.name} (אשף) הפעיל כישוף קסם ולקח אוצרות!`, `${player.name} (Wizard) used Charm Spell and took Treasures!`);
  if (state.combat.monsters.length === 0) {
    state.combat = null;
    return checkEndTurnOrCharity(state);
  }
  return { ok: true };
}

export function useClericTurnUndead(state, playerIndex, discardUid) {
  const player = state.players[playerIndex];
  if (state.phase !== PHASES.COMBAT || !state.combat || !hasClass(player, 'cleric')) return { ok: false };
  if (!state.combat.monsters.some(m => m.card.undead)) return { ok: false, reasonHe: 'אין מפלצת אל-מתה.', reasonEn: 'No Undead monster.' };
  if (state.combat.clericDiscards >= 3) return { ok: false };
  const idx = player.hand.findIndex(c => c.uid === discardUid);
  if (idx === -1) return { ok: false };
  discardCard(state, player.hand.splice(idx, 1)[0]);
  state.combat.clericDiscards++;
  state.combat.playerBonuses.push({ labelHe: 'גירוש אל-מתים', labelEn: 'Cleric Turning', value: 3 });
  return { ok: true };
}

export function useThiefBackstab(state, thiefIndex, targetPlayerIndex, discardUid) {
  const thief = state.players[thiefIndex];
  if (state.phase !== PHASES.COMBAT || !state.combat || !hasClass(thief, 'thief')) return { ok: false };
  if (state.options.friendlyMode) return { ok: false };
  if (state.combat.backstabbedPlayers.includes(targetPlayerIndex)) {
    return { ok: false, reasonHe: 'כבר דקרת שחקן זה בקרב.', reasonEn: 'Already backstabbed this player.' };
  }
  const idx = thief.hand.findIndex(c => c.uid === discardUid);
  if (idx === -1) return { ok: false };
  discardCard(state, thief.hand.splice(idx, 1)[0]);
  state.combat.backstabbedPlayers.push(targetPlayerIndex);
  state.combat.playerBonuses.push({ labelHe: `דקירה בגב (${thief.name})`, labelEn: `Backstab (${thief.name})`, value: -2 });
  addLog(state, `🗡️ ${thief.name} דקר בגב (-2)!`, `🗡️ ${thief.name} Backstabbed (-2)!`);
  return { ok: true };
}

export function useThiefSteal(state, thiefIndex, victimIndex, discardUid, rng = Math.random) {
  const thief = state.players[thiefIndex];
  const victim = state.players[victimIndex];
  if (state.phase === PHASES.COMBAT || state.options.friendlyMode || !hasClass(thief, 'thief')) return { ok: false };
  const smallIdx = victim.items.findIndex(it => !it.card.big);
  if (smallIdx === -1) return { ok: false, reasonHe: 'לקורבן אין פריט קטן.', reasonEn: 'Victim has no Small item.' };
  const dIdx = thief.hand.findIndex(c => c.uid === discardUid);
  if (dIdx === -1) return { ok: false };
  discardCard(state, thief.hand.splice(dIdx, 1)[0]);

  const roll = rollDie(rng);
  state.lastDieRoll = roll;
  if (roll >= 4) {
    const [stolen] = victim.items.splice(smallIdx, 1);
    stolen.equipped = false;
    thief.items.push(stolen);
    addLog(state, `🗡️ ${thief.name} הטיל ${roll} וגנב ${stolen.card.name.he} מ-${victim.name}!`, `🗡️ ${thief.name} rolled ${roll} and stole ${stolen.card.name.en}!`);
    resolveCharityIfSatisfied(state);
    return { ok: true, success: true, roll };
  } else {
    thief.level = Math.max(1, thief.level - 1);
    addLog(state, `${thief.name} נכשל בגניבה (הטיל ${roll}) ואיבד דרגה!`, `${thief.name} failed Theft (rolled ${roll}) and lost 1 Level!`);
    resolveCharityIfSatisfied(state);
    return { ok: true, success: false, roll };
  }
}

export function toggleEquipItem(state, playerIndex, cardUid) {
  if (state.phase === PHASES.COMBAT || state.phase === PHASES.RUN_AWAY) {
    return { ok: false, reasonHe: 'אי אפשר להחליף ציוד בזמן קרב.', reasonEn: 'Cannot change gear during combat.' };
  }
  const player = state.players[playerIndex];
  const item = player.items.find(it => it.card.uid === cardUid);
  if (!item) return { ok: false };
  if (item.equipped) {
    item.equipped = false;
    return { ok: true };
  }
  const check = canEquipItem(player, item);
  if (!check.ok) return check;
  item.equipped = true;
  return { ok: true };
}

export function sellItemsForLevels(state, playerIndex, cardUids) {
  if (playerIndex !== state.currentPlayerIndex || state.phase === PHASES.COMBAT || state.phase === PHASES.RUN_AWAY) {
    return { ok: false, reasonHe: 'אפשר למכור רק בתורך מחוץ לקרב.', reasonEn: 'Sell only on your turn outside combat.' };
  }
  const player = state.players[playerIndex];
  let totalGold = 0;
  const toRemove = [];

  for (const uid of cardUids) {
    const hIdx = player.hand.findIndex(c => c.uid === uid && (c.value || 0) > 0);
    if (hIdx !== -1) {
      let val = player.hand[hIdx].value || 0;
      if (hasRace(player, 'halfling') && !player.halflingSoldDoubleThisTurn) {
        val *= 2;
        player.halflingSoldDoubleThisTurn = true;
      }
      totalGold += val;
      toRemove.push({ where: 'hand', uid });
      continue;
    }
    const iIdx = player.items.findIndex(it => it.card.uid === uid && (it.card.value || 0) > 0);
    if (iIdx !== -1) {
      let val = player.items[iIdx].card.value || 0;
      if (hasRace(player, 'halfling') && !player.halflingSoldDoubleThisTurn) {
        val *= 2;
        player.halflingSoldDoubleThisTurn = true;
      }
      totalGold += val;
      toRemove.push({ where: 'items', uid });
    }
  }

  const levelsGained = Math.floor(totalGold / 1000);
  if (levelsGained < 1) {
    return { ok: false, reasonHe: 'צריך לפחות 1,000 זהב למכירה.', reasonEn: 'Need at least 1,000 GP.' };
  }
  const target = state.options.targetLevel;
  if (player.level + levelsGained >= target) {
    return { ok: false, reasonHe: 'אי אפשר להגיע לדרגה המנצחת ממכירה.', reasonEn: 'Cannot reach winning Level by selling.' };
  }

  for (const rem of toRemove) {
    if (rem.where === 'hand') {
      const idx = player.hand.findIndex(c => c.uid === rem.uid);
      if (idx !== -1) discardCard(state, player.hand.splice(idx, 1)[0]);
    } else {
      const idx = player.items.findIndex(it => it.card.uid === rem.uid);
      if (idx !== -1) discardCard(state, player.items.splice(idx, 1)[0].card);
    }
  }

  player.level += levelsGained;
  addLog(state, `💰 ${player.name} מכר ציוד ב-${totalGold} זהב ועלה ${levelsGained} דרגות!`, `💰 ${player.name} sold ${totalGold} GP for ${levelsGained} Level(s)!`);
  resolveCharityIfSatisfied(state);
  return { ok: true, levelsGained, totalGold };
}

export function discardRaceOrClass(state, playerIndex, kind, uid) {
  const player = state.players[playerIndex];
  if (kind === 'race') {
    const idx = player.races.findIndex(r => r.uid === uid);
    if (idx !== -1) discardCard(state, player.races.splice(idx, 1)[0]);
    if (player.races.length === 0 && player.halfBreed) {
      discardCard(state, player.halfBreed);
      player.halfBreed = null;
    }
  } else {
    const idx = player.classes.findIndex(c => c.uid === uid);
    if (idx !== -1) discardCard(state, player.classes.splice(idx, 1)[0]);
    if (player.classes.length === 0 && player.superMunchkin) {
      discardCard(state, player.superMunchkin);
      player.superMunchkin = null;
    }
  }
  revalidateEquipment(player);
  resolveCharityIfSatisfied(state);
  return { ok: true };
}

export function charityGiveCard(state, cardUid, targetPlayerIdx) {
  if (state.phase !== PHASES.CHARITY) return { ok: false };
  const player = state.players[state.currentPlayerIndex];
  const idx = player.hand.findIndex(c => c.uid === cardUid);
  if (idx === -1) return { ok: false };
  const [card] = player.hand.splice(idx, 1);

  const lowestAlive = state.players
    .filter((p, i) => i !== state.currentPlayerIndex && !p.dead)
    .sort((a, b) => a.level - b.level);

  const isCurrentLowest = lowestAlive.length === 0 || player.level <= lowestAlive[0].level;
  if (isCurrentLowest || targetPlayerIdx === null) {
    discardCard(state, card);
  } else {
    const target = state.players[targetPlayerIdx];
    target.hand.push(card);
    addLog(state, `${player.name} מסר קלף בצדקה ל-${target.name}.`, `${player.name} gave a Charity card to ${target.name}.`);
  }

  if (player.hand.length <= getHandLimit(player)) {
    return advanceTurn(state);
  }
  return { ok: true, remaining: player.hand.length - getHandLimit(player) };
}

export function getHint(state, lang = 'he') {
  const player = state.players[state.currentPlayerIndex];
  if (state.phase === PHASES.COMBAT && state.combat) {
    const s = getCombatSummary(state);
    if (s.playerWins) {
      return lang === 'he'
        ? `העוצמה שלך (${s.playerPower}) מנצחת את המפלצת (${s.monsterPower})! סגור את הקרב כדי לקחת דרגה ואוצרות.`
        : `Your power (${s.playerPower}) beats the monster (${s.monsterPower})! Resolve combat to claim your rewards.`;
    }
    return lang === 'he'
      ? `העוצמה שלך ${s.playerPower} והמפלצת ${s.monsterPower}. כדאי לבקש עזרה, להשתמש בשיקוי חד-פעמי, או לברוח.`
      : `Your power is ${s.playerPower} vs Monster ${s.monsterPower}. Ask for help, play a one-shot, or Run Away.`;
  }
  if (state.phase === PHASES.KICK_DOOR || state.phase === PHASES.LISTEN) {
    return lang === 'he'
      ? `סדר ציוד, גזע ומקצוע לפני שפותחים את הדלת. יש לך ${player.items.filter(i => !i.equipped).length} פריטים לא מצוידים.`
      : `Arrange your gear, Race, and Class before kicking the door.`;
  }
  if (state.phase === PHASES.TROUBLE_OR_LOOT) {
    const hasMonster = player.hand.some(c => c.type === CARD_TYPES.MONSTER);
    return lang === 'he'
      ? (hasMonster ? 'יש לך מפלצת ביד — אם היא חלשה ממך, אפשר לחפש צרות ולהרוויח דרגה! אחרת בזוז את החדר.' : 'בזוז את החדר כדי לשלוף קלף מבוך נוסף.')
      : (hasMonster ? 'You have a Monster in hand — Look for Trouble if you can beat it, or Loot the Room.' : 'Loot the Room to draw another Door card.');
  }
  if (state.phase === PHASES.CHARITY) {
    return lang === 'he'
      ? `יש לך יותר מדי קלפים ביד. שחק פריטים/קללות, מכור ציוד ל-1,000 זהב, או מסור עודפים לשחקן בדרגה הנמוכה ביותר.`
      : `Too many cards in hand! Play, sell for 1,000 GP, or give excess to the lowest-Level player.`;
  }
  return lang === 'he' ? 'הקש על קלף כדי לראות מה הוא עושה.' : 'Tap any card to see its rules.';
}
