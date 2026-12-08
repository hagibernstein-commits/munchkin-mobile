import { CARD_TYPES } from '../data/cards.js';
import {
  PHASES,
  playCardFromHand,
  kickOpenDoor,
  lookForTrouble,
  lootRoom,
  getCombatSummary,
  resolveCombatVictory,
  startRunAway,
  rollRunAwayCurrent,
  sellItemsForLevels,
  charityGiveCard,
  lootBodyPick,
  getHandLimit,
  useWarriorBerserk,
  useWizardCharm,
  useClericTurnUndead,
  canUseItem,
  canCarryBigItem,
  addLog
} from '../engine/gameEngine.js';

export function prepareBotPreTurn(state, botIdx) {
  const bot = state.players[botIdx];
  // Play race/class/hireling/items from hand
  const handCopy = [...bot.hand];
  for (const c of handCopy) {
    if (c.type === CARD_TYPES.RACE && bot.races.length === 0) {
      playCardFromHand(state, botIdx, c.uid);
    } else if (c.type === CARD_TYPES.CLASS && bot.classes.length === 0) {
      playCardFromHand(state, botIdx, c.uid);
    } else if (c.type === CARD_TYPES.HIRELING && !bot.hireling) {
      playCardFromHand(state, botIdx, c.uid);
    } else if (c.type === CARD_TYPES.ITEM) {
      if ((!c.big || canCarryBigItem(bot)) && canUseItem(bot, c)) {
        playCardFromHand(state, botIdx, c.uid);
      }
    } else if (c.type === CARD_TYPES.GUAL && !c.stealLevel && !c.requiresHireling) {
      if (bot.level + 1 < state.options.targetLevel) {
        playCardFromHand(state, botIdx, c.uid);
      }
    }
  }

  // Sell excess items if >= 1000 GP and not winning level
  if (bot.level + 1 < state.options.targetLevel) {
    const sellable = [
      ...bot.hand.filter(c => c.type === CARD_TYPES.ITEM && (c.value || 0) > 0 && !canUseItem(bot, c)),
      ...bot.items.filter(it => !it.equipped && (it.card.value || 0) > 0).map(it => it.card)
    ];
    let sum = 0;
    const chosen = [];
    for (const c of sellable) {
      chosen.push(c.uid);
      sum += c.value || 0;
      if (sum >= 1000) break;
    }
    if (sum >= 1000) {
      sellItemsForLevels(state, botIdx, chosen);
    }
  }
}

export function runBotStep(state, rng = Math.random) {
  if (state.phase === PHASES.GAME_OVER) return { done: true };

  if (state.phase === PHASES.LOOT_BODY && state.lootBodyState) {
    const lb = state.lootBodyState;
    const pickerIdx = lb.order[lb.turnIdx];
    const picker = state.players[pickerIdx];
    if (picker.type === 'human') return { waitHuman: true };
    const sorted = [...lb.pool].sort((a, b) => (b.bonus || b.value || 0) - (a.bonus || a.value || 0));
    if (sorted[0]) lootBodyPick(state, sorted[0].uid);
    return { stepped: true };
  }

  if (state.phase === PHASES.RUN_AWAY && state.runAwayState) {
    const entry = state.runAwayState.queue[state.runAwayState.currentIdx];
    if (!entry) return { stepped: true };
    const runner = state.players[entry.playerIndex];
    if (runner.type === 'human') return { waitHuman: true };
    rollRunAwayCurrent(state, rng);
    return { stepped: true };
  }

  const idx = state.currentPlayerIndex;
  const bot = state.players[idx];
  if (bot.type === 'human') return { waitHuman: true };

  if (state.phase === PHASES.LISTEN || state.phase === PHASES.KICK_DOOR) {
    prepareBotPreTurn(state, idx);
    kickOpenDoor(state, false, rng);
    return { stepped: true };
  }

  if (state.phase === PHASES.TROUBLE_OR_LOOT) {
    const monsters = bot.hand.filter(c => c.type === CARD_TYPES.MONSTER);
    const botPower = bot.level + bot.items.filter(i => i.equipped).reduce((s, i) => s + (i.card.bonus || 0), 0);
    const winnable = monsters.find(m => {
      const margin = bot.type === 'easy' ? -2 : bot.type === 'hard' ? 3 : 1;
      return botPower >= m.level + margin;
    });
    if (winnable) {
      lookForTrouble(state, winnable.uid);
    } else {
      lootRoom(state, rng);
    }
    return { stepped: true };
  }

  if (state.phase === PHASES.COMBAT && state.combat) {
    let summary = getCombatSummary(state);

    // If losing, try one-shots or class abilities
    if (!summary.playerWins) {
      // Try one-shot combat bonus
      const oneshots = bot.hand.filter(c => c.type === CARD_TYPES.ONESHOT && (c.oneshotType === 'combat_bonus' || c.oneshotType === 'halitosis'));
      for (const os of oneshots) {
        if (summary.playerPower + (os.bonus || 0) > summary.monsterPower || bot.type === 'easy') {
          playCardFromHand(state, idx, os.uid, { side: 'player' }, rng);
          summary = getCombatSummary(state);
          if (summary.playerWins) break;
        }
      }
    }

    if (!summary.playerWins && bot.hand.length > 0) {
      // Warrior Berserk / Cleric Turning
      while (!summary.playerWins && state.combat.warriorDiscards < 3 && bot.hand.length > 0) {
        const res = useWarriorBerserk(state, idx, bot.hand[0].uid);
        if (!res.ok) break;
        summary = getCombatSummary(state);
      }
      while (!summary.playerWins && state.combat.clericDiscards < 3 && bot.hand.length > 0) {
        const res = useClericTurnUndead(state, idx, bot.hand[0].uid);
        if (!res.ok) break;
        summary = getCombatSummary(state);
      }
    }

    if (!summary.playerWins && bot.hand.length >= 3) {
      useWizardCharm(state, rng);
      if (!state.combat) return { stepped: true };
      summary = getCombatSummary(state);
    }

    // Try asking another bot for help if still losing
    if (!summary.playerWins && state.combat.helperIndex === null && !state.combat.monsters.some(m => m.card.noHelp)) {
      for (let hIdx = 0; hIdx < state.players.length; hIdx++) {
        if (hIdx === idx || state.players[hIdx].dead) continue;
        const helper = state.players[hIdx];
        if (helper.type === 'human') continue; // bots don't block on human help modal
        const helperPower = helper.level + helper.items.filter(i => i.equipped).reduce((s, i) => s + (i.card.bonus || 0), 0);
        if (summary.playerPower + helperPower > summary.monsterPower) {
          if (evaluateBotHelpOffer(state, hIdx, Math.max(1, Math.floor(summary.totalTreasures / 2)))) {
            state.combat.helperIndex = hIdx;
            addLog(state, `${helper.name} הסכים לעזור ל-${bot.name} בקרב!`, `${helper.name} agreed to help ${bot.name}!`);
            summary = getCombatSummary(state);
            break;
          }
        }
      }
    }

    // Bots might interfere against human/leader!
    botInterfereCheck(state, idx);
    summary = getCombatSummary(state);

    if (summary.playerWins) {
      resolveCombatVictory(state, rng);
    } else {
      startRunAway(state);
    }
    return { stepped: true };
  }

  if (state.phase === PHASES.CHARITY) {
    const limit = getHandLimit(bot);
    const lowest = state.players
      .map((p, i) => ({ i, level: p.level, dead: p.dead }))
      .filter(x => x.i !== idx && !x.dead)
      .sort((a, b) => a.level - b.level)[0];
    while (bot.hand.length > limit && state.phase === PHASES.CHARITY) {
      charityGiveCard(state, bot.hand[0].uid, lowest ? lowest.i : null);
    }
    return { stepped: true };
  }

  return { stepped: false };
}

export function evaluateBotHelpOffer(state, botIdx, treasuresOffered) {
  const bot = state.players[botIdx];
  const fighter = state.players[state.currentPlayerIndex];
  const target = state.options.targetLevel;

  if (bot.type === 'easy') return true;
  if (fighter.level >= target - 1 && !state.options.sharedVictory) return false;
  if (bot.type === 'medium') return treasuresOffered >= 1;
  // Hard bot: only helps if it gets 2+ treasures or is an Elf gaining a level, and fighter isn't leading
  const isElf = bot.races.some(r => r.raceId === 'elf');
  if (fighter.level >= target - 2 && !state.options.sharedVictory) return false;
  return treasuresOffered >= 2 || (isElf && treasuresOffered >= 1);
}

export function botInterfereCheck(state, fighterIdx) {
  if (!state.combat || state.options.friendlyMode) return false;
  const fighter = state.players[fighterIdx];
  const summary = getCombatSummary(state);
  if (!summary.playerWins) return false;

  const isWinningFight = fighter.level + summary.totalLevels >= state.options.targetLevel;

  for (let i = 0; i < state.players.length; i++) {
    if (i === fighterIdx || i === state.combat.helperIndex) continue;
    const b = state.players[i];
    if (b.type === 'human' || b.dead) continue;

    if (b.type === 'easy') continue;
    if (b.type === 'medium' && fighter.level < state.options.targetLevel - 2) continue;
    if (b.type === 'hard' && !isWinningFight && fighter.level < state.options.targetLevel - 3) continue;

    // Try enhancer
    const enh = b.hand.find(c => c.type === CARD_TYPES.ENHANCER && (c.monsterBonus || 0) > 0);
    if (enh) {
      playCardFromHand(state, i, enh.uid, { monsterIndex: 0 });
      return true;
    }
    // Try monster oneshot
    const os = b.hand.find(c => c.type === CARD_TYPES.ONESHOT && c.oneshotType === 'combat_bonus');
    if (os) {
      playCardFromHand(state, i, os.uid, { side: 'monster' });
      return true;
    }
  }
  return false;
}
