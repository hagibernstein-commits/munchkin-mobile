import { CARD_TYPES, DECKS } from '../data/cards.js';
import { STRINGS } from '../data/strings.js';
import {
  PHASES,
  createGame,
  listenAtDoor,
  kickOpenDoor,
  lookForTrouble,
  lootRoom,
  getCombatSummary,
  resolveCombatVictory,
  resolveCombatNonFight,
  startRunAway,
  rollRunAwayCurrent,
  playCardFromHand,
  toggleEquipItem,
  sellItemsForLevels,
  discardRaceOrClass,
  charityGiveCard,
  advanceTurn,
  lootBodyPick,
  useWarriorBerserk,
  useWizardCharm,
  useClericTurnUndead,
  useThiefBackstab,
  useThiefSteal,
  getHandLimit,
  getPlayerRaces,
  getPlayerClasses,
  getPlayerRunAwayBonus,
  getHint,
  addLog,
  hasClass,
  hasRace
} from '../engine/gameEngine.js';
import { runBotStep, evaluateBotHelpOffer, botInterfereCheck } from '../ai/bot.js';
import { getCardSvg } from './art.js';
import { sfx, setMuted, isMuted } from './sound.js';
import { getViewerIndex, canHumanAct } from './viewState.js';

const SAVE_KEY = 'munchkin_mobile_save_v1';
const SETTINGS_KEY = 'munchkin_mobile_settings_v1';

let settings = loadSettings();
let state = null;
let screen = 'home'; // 'home' | 'setup' | 'pass' | 'game' | 'tutorial' | 'settings'
let modal = null; // null | { type, ... }
let activeHumanViewIdx = null;
let acknowledgedHumanIdx = null;
let botInterferencePaused = false;
let sellSelection = new Set();
let interfereTimer = null;
let interfereProgress = 100;
let botTimer = null;
let resetStep = 0;

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { lang: 'he', muted: false, fontScale: 1, ...JSON.parse(raw) };
  } catch {}
  return { lang: 'he', muted: false, fontScale: 1 };
}

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {}
  setMuted(settings.muted);
  document.documentElement.dir = settings.lang === 'he' ? 'rtl' : 'ltr';
  document.documentElement.lang = settings.lang;
  document.documentElement.style.setProperty('--font-scale', settings.fontScale);
}

function saveGame() {
  if (!state) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch {}
}

function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function t(key) {
  return (STRINGS[settings.lang] && STRINGS[settings.lang][key]) || STRINGS.he[key] || key;
}

function txt(obj) {
  if (!obj) return '';
  return obj[settings.lang] || obj.he || obj.en || '';
}

function raceLabel(rId) {
  return t(rId === 'human' ? 'humanRace' : rId);
}

function classLabel(cId) {
  return t(cId);
}

function typeBadge(type) {
  if (settings.lang !== 'he') return type.toUpperCase();
  const map = {
    monster: 'מפלצת',
    enhancer: 'משפר',
    action: 'פעולה',
    curse: 'קללה',
    race: 'גזע',
    class: 'מקצוע',
    booster: 'חיזוק',
    item: 'פריט',
    oneshot: 'חד-פעמי',
    gual: 'עלה דרגה',
    hireling: 'שכיר',
    hoard: 'אוצר גדול'
  };
  return map[type] || type;
}

function stopTimers() {
  if (interfereTimer) { clearInterval(interfereTimer); interfereTimer = null; }
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
}

function scheduleBotIfNeeded() {
  stopTimers();
  if (!state || screen !== 'game' || state.phase === PHASES.GAME_OVER || botInterferencePaused) return;

  // Check if current actor is a bot
  let actorIdx = state.currentPlayerIndex;
  if (state.phase === PHASES.RUN_AWAY && state.runAwayState) {
    const e = state.runAwayState.queue[state.runAwayState.currentIdx];
    if (e) actorIdx = e.playerIndex;
  } else if (state.phase === PHASES.LOOT_BODY && state.lootBodyState) {
    actorIdx = state.lootBodyState.order[state.lootBodyState.turnIdx];
  }

  const actor = state.players[actorIdx];
  if (actor && actor.type !== 'human') {
    // 8s interference window before bot resolves combat
    const hasHuman = state.players.some(p => p.type === 'human' && !p.dead);
    if (
      state.phase === PHASES.COMBAT &&
      state.combat &&
      state.combat.interferenceOpen &&
      !state.combat.botInterferenceDone &&
      !state.options.friendlyMode &&
      hasHuman
    ) {
      interfereProgress = 100;
      const start = Date.now();
      interfereTimer = setInterval(() => {
        const elapsed = Date.now() - start;
        interfereProgress = Math.max(0, 100 - (elapsed / 8000) * 100);
        const fill = document.getElementById('interfere-fill');
        if (fill) fill.style.width = `${interfereProgress}%`;
        if (elapsed >= 8000) {
          clearInterval(interfereTimer);
          interfereTimer = null;
          if (state.combat) {
            state.combat.botInterferenceDone = true;
            state.combat.interferenceOpen = false;
          }
          render();
          scheduleBotIfNeeded();
        }
      }, 100);
      return;
    }

    botTimer = setTimeout(() => {
      runBotStep(state);
      saveGame();
      maybePassPhone();
      render();
      scheduleBotIfNeeded();
    }, 1500);
    return;
  }

  // If human is winning combat, run 2.6s interference bar, then let bots interfere at end
  if (state.phase === PHASES.COMBAT && state.combat && state.combat.interferenceOpen && !state.options.friendlyMode) {
    const sum = getCombatSummary(state);
    if (sum && sum.playerWins) {
      interfereProgress = 100;
      const start = Date.now();
      interfereTimer = setInterval(() => {
        const elapsed = Date.now() - start;
        interfereProgress = Math.max(0, 100 - (elapsed / 2600) * 100);
        const fill = document.getElementById('interfere-fill');
        if (fill) fill.style.width = `${interfereProgress}%`;
        if (elapsed >= 2600) {
          clearInterval(interfereTimer);
          interfereTimer = null;
          botInterfereCheck(state, state.currentPlayerIndex);
          if (state.combat) state.combat.interferenceOpen = false;
          saveGame();
          render();
        }
      }, 80);
    }
  }
}

function maybePassPhone() {
  if (!state || state.phase === PHASES.GAME_OVER) {
    screen = 'game';
    return;
  }
  const cur = state.players[state.currentPlayerIndex];
  if (cur.type !== 'human') {
    if (!botInterferencePaused) activeHumanViewIdx = null;
    screen = 'game';
    return;
  }
  activeHumanViewIdx = state.currentPlayerIndex;
  screen = 'game';
}

// ================= RENDERING =================

export function render() {
  const app = document.getElementById('app');
  if (!app) return;

  let html = renderTopBar();
  if (screen === 'home') html += renderHome();
  else if (screen === 'setup') html += renderSetup();
  else if (screen === 'settings') html += renderSettings();
  else if (screen === 'tutorial') html += renderTutorial();
  else if (screen === 'pass') html += renderPassPhone();
  else if (screen === 'game' && state) html += renderGame();

  if (modal) html += renderModal();

  app.innerHTML = html;
  bindEvents();
}

function renderTopBar() {
  return `
    <header class="topbar">
      <div class="topbar-title">⚔️ ${t('appTitle')}</div>
      <div class="topbar-actions">
        <button class="icon-btn" id="btn-lang">${settings.lang === 'he' ? 'EN' : 'עב'}</button>
        <button class="icon-btn" id="btn-help">?</button>
        ${screen !== 'home' ? `<button class="icon-btn" id="btn-home">🏠</button>` : ''}
      </div>
    </header>
  `;
}

function renderHome() {
  const saved = loadSavedGame();
  return `
    <div class="stage" style="justify-content:center; gap:14px; padding:20px;">
      <div class="panel" style="text-align:center; padding:22px 16px;">
        <div style="width:76px; margin:0 auto 8px;">${getCardSvg('dragon', 'monster')}</div>
        <h1 style="margin:0 0 6px; font-size:1.7rem;">${t('appTitle')}</h1>
        <p class="text-muted" style="margin:0;">${t('subtitle')}</p>
      </div>
      ${saved ? `<button class="btn-primary" id="btn-continue">▶️ ${t('continueGame')} (${saved.players[saved.currentPlayerIndex]?.name || ''})</button>` : ''}
      <button class="btn-success" id="btn-new-game">🎲 ${t('newGame')}</button>
      <button id="btn-tutorial">📖 ${t('howToPlay')}</button>
      <button id="btn-settings">⚙️ ${t('settings')}</button>
      ${saved ? `
        <div class="panel" style="text-align:center; border-color:var(--crimson);">
          ${resetStep === 0
            ? `<button class="btn-danger btn-sm" id="btn-reset-1">🗑️ ${t('resetAll')}</button>`
            : `<p style="margin:0 0 8px; font-weight:700;">${resetStep === 1 ? t('resetConfirm1') : t('resetConfirm2')}</p>
               <div class="row-gap" style="justify-content:center;">
                 <button class="btn-danger btn-sm" id="btn-reset-confirm">${t('yesDelete')}</button>
                 <button class="btn-sm" id="btn-reset-cancel">${t('cancel')}</button>
               </div>`
          }
        </div>
      ` : ''}
    </div>
  `;
}

let setupConfig = {
  count: 3,
  targetLevel: 10,
  listenAtDoor: false,
  sharedVictory: false,
  friendlyMode: false,
  players: [
    { name: 'גיבור 1', color: '#e11d48', type: 'human', sex: 'male' },
    { name: 'בוט בינוני 2', color: '#2563eb', type: 'medium', sex: 'female' },
    { name: 'בוט קל 3', color: '#16a34a', type: 'easy', sex: 'male' },
    { name: 'בוט בינוני 4', color: '#d97706', type: 'medium', sex: 'female' },
    { name: 'בוט קשה 5', color: '#9333ea', type: 'hard', sex: 'male' },
    { name: 'בוט קל 6', color: '#0891b2', type: 'easy', sex: 'female' }
  ]
};

function renderSetup() {
  const rows = setupConfig.players.slice(0, setupConfig.count).map((p, i) => `
    <div class="panel" style="padding:8px 10px; display:flex; flex-direction:column; gap:6px;">
      <div class="row-gap" style="align-items:center;">
        <span style="width:14px; height:14px; border-radius:50%; background:${p.color}; display:inline-block;"></span>
        <input type="text" class="setup-name" data-idx="${i}" value="${p.name}" style="flex:1; padding:6px; border-radius:8px; border:2px solid var(--border); font-weight:700;" />
        <select class="setup-sex" data-idx="${i}" style="padding:6px; border-radius:8px; border:2px solid var(--border);">
          <option value="male" ${p.sex === 'male' ? 'selected' : ''}>${t('male')}</option>
          <option value="female" ${p.sex === 'female' ? 'selected' : ''}>${t('female')}</option>
        </select>
      </div>
      ${i === 0
        ? `<div style="padding:6px 8px; border-radius:8px; background:var(--gold-light); border:1.5px solid var(--gold); font-weight:700; font-size:0.88rem;">👤 ${t('human')}</div>`
        : `<select class="setup-type" data-idx="${i}" style="padding:6px; border-radius:8px; border:2px solid var(--border); font-weight:700;">
             <option value="easy" ${p.type === 'easy' ? 'selected' : ''}>🤖 ${t('botEasy')}</option>
             <option value="medium" ${p.type === 'medium' ? 'selected' : ''}>🤖 ${t('botMed')}</option>
             <option value="hard" ${p.type === 'hard' ? 'selected' : ''}>🤖 ${t('botHard')}</option>
           </select>`
      }
    </div>
  `).join('');

  return `
    <div class="stage">
      <div class="panel col-gap">
        <div style="font-weight:800; color:var(--blue);">${settings.lang === 'he' ? '👤 שחקן אחד מול המחשב (עד 6 שחקנים)' : '👤 1 Human vs. AI Bots (up to 6 players)'}</div>
        <label style="font-weight:800;">${t('playersCount')}: ${setupConfig.count} ${setupConfig.count === 2 ? `<span style="color:var(--crimson); font-size:0.8rem;">(${t('twoPlayersNote')})</span>` : ''}</label>
        <div class="row-gap">
          ${[2, 3, 4, 5, 6].map(n => `<button class="btn-sm ${setupConfig.count === n ? 'btn-primary' : ''}" data-pcount="${n}">${n}</button>`).join('')}
        </div>
      </div>
      ${rows}
      <div class="panel col-gap">
        <div style="font-weight:800;">${t('gameMode')}</div>
        <div class="row-gap">
          <button class="btn-sm ${setupConfig.targetLevel === 10 ? 'btn-primary' : ''}" id="mode-full">${t('fullGame')}</button>
          <button class="btn-sm ${setupConfig.targetLevel === 7 ? 'btn-primary' : ''}" id="mode-short">${t('shortGame')}</button>
          <button class="btn-sm ${setupConfig.targetLevel === 5 ? 'btn-primary' : ''}" id="mode-quick">${settings.lang === 'he' ? 'מהיר (דרגה 5)' : 'Quick (Lv 5)'}</button>
        </div>
        <div style="font-weight:800; margin-top:4px;">${t('optionalRules')}</div>
        <label><input type="checkbox" id="opt-listen" ${setupConfig.listenAtDoor ? 'checked' : ''} /> ${t('listenAtDoor')}</label>
        <label><input type="checkbox" id="opt-shared" ${setupConfig.sharedVictory ? 'checked' : ''} /> ${t('sharedVictory')}</label>
        <label><input type="checkbox" id="opt-friendly" ${setupConfig.friendlyMode ? 'checked' : ''} /> ${t('friendlyMode')}</label>
      </div>
      <div class="row-gap">
        <button class="btn-success" id="btn-start-match" style="flex:1;">⚔️ ${t('startGame')}</button>
        <button id="btn-back-home">${t('back')}</button>
      </div>
    </div>
  `;
}

function renderSettings() {
  return `
    <div class="stage">
      <div class="panel col-gap">
        <h2 style="margin:0;">⚙️ ${t('settings')}</h2>
        <label><input type="checkbox" id="set-mute" ${!settings.muted ? 'checked' : ''} /> ${t('soundEffects')}</label>
        <div>
          <div style="font-weight:700; margin-bottom:4px;">${t('fontSize')}</div>
          <div class="row-gap">
            <button class="btn-sm ${settings.fontScale === 0.9 ? 'btn-primary' : ''}" data-fscale="0.9">A-</button>
            <button class="btn-sm ${settings.fontScale === 1 ? 'btn-primary' : ''}" data-fscale="1">A</button>
            <button class="btn-sm ${settings.fontScale === 1.15 ? 'btn-primary' : ''}" data-fscale="1.15">A+</button>
          </div>
        </div>
      </div>
      <button id="btn-back-home">${t('back')}</button>
    </div>
  `;
}

function renderTutorial() {
  const isHe = settings.lang === 'he';
  return `
    <div class="stage">
      <div class="panel col-gap">
        <h2 style="margin:0;">📖 ${t('tutorialTitle')}</h2>
        <p>${isHe
          ? 'מטרת המשחק: להיות הראשון שמגיע לדרגה 10 (או 7 במשחק קצר) — ורק על ידי הריגת מפלצת!'
          : 'Goal: Be the first to reach Level 10 (or 7 in Short mode) — and only by slaying a Monster!'}</p>
        <ul style="margin:0; padding-inline-start:20px;">
          <li>${isHe ? '1. פתיחת דלת: מפלצת -> קרב! קללה -> חלה מיד. אחר -> ליד.' : '1. Kick Open the Door: Monster -> Combat! Curse -> Applies. Other -> Hand.'}</li>
          <li>${isHe ? '2. אם אין מפלצת: חפשו צרות (מפלצת מהיד) או בזזו את החדר (קלף הפוך).' : '2. If no Monster: Look for Trouble or Loot the Room.'}</li>
          <li>${isHe ? '3. קרב: דרגה + בונוסי ציוד מול דרגת המפלצת. בשוויון המפלצת מנצחת (חוץ מלוחם!).' : '3. Combat: Level + Gear vs Monster. Ties go to Monster (unless Warrior!).'}</li>
          <li>${isHe ? '4. צדקה: בסוף התור נשארים עם עד 5 קלפים ביד (6 לגמד).' : '4. Charity: End turn with at most 5 cards (6 for Dwarf).'}</li>
        </ul>
      </div>
      <button class="btn-primary" id="btn-back-prev">${t('back')}</button>
    </div>
  `;
}

function renderPassPhone() {
  const p = state.players[state.currentPlayerIndex];
  return `
    <div class="pass-screen">
      <div class="panel" style="width:100%; padding:28px 18px; border-color:${p.color};">
        <div style="font-size:1.1rem; color:var(--muted);">${t('passPhoneTitle')}</div>
        <h1 style="margin:8px 0; font-size:2rem; color:${p.color};">${p.name}</h1>
        <p class="text-muted">${t('passPhoneSub')}</p>
        <button class="btn-primary" id="btn-reveal-hand" style="width:100%; margin-top:12px;">👁️ ${t('showMyHand')}</button>
      </div>
    </div>
  `;
}

function renderGame() {
  if (state.phase === PHASES.GAME_OVER) return renderGameOver();

  const cur = state.players[state.currentPlayerIndex];
  // The human always sees their own hand at the bottom, even during bot battles.
  const viewIdx = getViewerIndex(state, activeHumanViewIdx);
  const viewer = state.players[viewIdx];
  const canAct = canHumanAct(state, botInterferencePaused);
  const viewerIsBot = viewer.type !== 'human';
  const isMyTurn = viewIdx === state.currentPlayerIndex && cur.type === 'human';

  // Top player strip
  const strip = state.players.map((p, i) => {
    const races = getPlayerRaces(p).map(raceLabel).join('/');
    const classes = getPlayerClasses(p).map(classLabel).join('/') || t('noClass');
    return `
      <div class="player-chip ${i === state.currentPlayerIndex ? 'active' : ''} ${p.dead ? 'dead' : ''}" data-inspect="${i}">
        <div class="chip-top">
          <span style="color:${p.color};">${p.dead ? '💀' : ''}${p.name}</span>
          <span class="chip-lvl">${p.level}</span>
        </div>
        <div class="chip-sub">${races} • ${classes}</div>
      </div>
    `;
  }).join('');

  // Phase banner + Hint
  const hintsRemaining = state.options.friendlyMode ? t('unlimited') : Math.max(0, 3 - viewer.hintsUsed);
  const phaseLabel = {
    [PHASES.LISTEN]: t('phaseListen'),
    [PHASES.KICK_DOOR]: t('phaseDoor'),
    [PHASES.TROUBLE_OR_LOOT]: t('phaseTroubleOrLoot'),
    [PHASES.COMBAT]: t('phaseCombat'),
    [PHASES.RUN_AWAY]: t('phaseRunAway'),
    [PHASES.CHARITY]: t('phaseCharity'),
    [PHASES.LOOT_BODY]: t('phaseLootBody')
  }[state.phase] || '';

  const runAwayBannerHtml = state.lastRunAwayResult ? `
    <div class="panel" style="background:${state.lastRunAwayResult.escaped ? '#dcfce7' : '#fef3c7'}; border-color:${state.lastRunAwayResult.escaped ? 'var(--green)' : 'var(--gold)'}; padding:8px 10px;">
      <div style="font-weight:800;">
        🎲 ${state.lastRunAwayResult.playerName}: ${settings.lang === 'he'
          ? `הטיל ${state.lastRunAwayResult.roll}${state.lastRunAwayResult.mod ? ` (${state.lastRunAwayResult.mod >= 0 ? '+' : ''}${state.lastRunAwayResult.mod})` : ''} — ${state.lastRunAwayResult.escaped ? 'ברחת!' : 'נכשלת!'}`
          : `Rolled ${state.lastRunAwayResult.roll}${state.lastRunAwayResult.mod ? ` (${state.lastRunAwayResult.mod >= 0 ? '+' : ''}${state.lastRunAwayResult.mod})` : ''} — ${state.lastRunAwayResult.escaped ? 'Escaped!' : 'Failed!'}`}
      </div>
    </div>
  ` : '';

  const badStuffHtml = state.lastBadStuff ? `
    <div class="panel" style="background:#fee2e2; border-color:var(--crimson); padding:8px 10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800; color:var(--crimson);">
        <span>⚠️ ${settings.lang === 'he' ? 'תוצאה רעה' : 'Bad Stuff'} — ${state.lastBadStuff.playerName}</span>
        <button class="btn-sm" id="btn-dismiss-badstuff" style="min-height:26px; padding:2px 8px;">✕</button>
      </div>
      <div style="font-size:0.88rem; font-weight:700; margin-top:4px;">
        ${settings.lang === 'he' ? state.lastBadStuff.detailHe : state.lastBadStuff.detailEn}
      </div>
    </div>
  ` : '';

  let centerHtml = '';
  if (state.phase === PHASES.COMBAT && state.combat) {
    centerHtml = renderCombatArena(isMyTurn);
  } else if (state.phase === PHASES.RUN_AWAY && state.runAwayState) {
    centerHtml = renderRunAwayPanel();
  } else if (state.phase === PHASES.LOOT_BODY && state.lootBodyState) {
    centerHtml = renderLootBodyPanel();
  } else if (state.phase === PHASES.CHARITY) {
    centerHtml = renderCharityPanel(isMyTurn, viewer);
  } else {
    centerHtml = renderTurnStage(isMyTurn, cur);
  }

  // Viewer gear strip
  const gearHtml = viewer.items.length
    ? viewer.items.map(it => `
        <span class="gear-pill ${it.equipped ? 'equipped' : 'unequipped'}" ${canAct ? `data-gear-uid="${it.card.uid}"` : ''}>
          ${it.equipped ? '✅' : '🎒'} ${txt(it.card.name)} ${it.card.bonus ? `+${it.card.bonus}` : ''}
        </span>
      `).join('')
    : `<span class="text-muted">${settings.lang === 'he' ? 'אין פריטים על השולחן' : 'No items on table'}</span>`;

  // Viewer hand (never leak bot hand!). The human's own cards stay visible during
  // bot battles, but are tappable only when acting is allowed (own turn / interfering).
  const handHtml = viewerIsBot
    ? viewer.hand.map(() => `
        <div class="hand-card" style="background:repeating-linear-gradient(45deg,#3e2723,#3e2723 8px,#5d4037 8px,#5d4037 16px); color:#fef3c7; align-items:center; justify-content:center; cursor:default;">
          <div style="font-size:1.6rem;">🃏</div>
        </div>
      `).join('')
    : viewer.hand.map(c => `
        <div class="hand-card type-${c.type}" ${canAct ? `data-hand-uid="${c.uid}"` : ''}>
          <div class="hand-card-title">${txt(c.name)}</div>
          <div style="width:42px; margin:2px auto;">${getCardSvg(c.art, c.type)}</div>
          <div class="hand-card-meta">${c.type === 'monster' ? `Lv ${c.level}` : c.bonus ? `+${c.bonus}` : c.value ? `${c.value}G` : ''}</div>
        </div>
      `).join('');

  // Recent log (12 lines)
  const logHtml = state.log.slice(0, 12).map(l => `<div class="log-line">${txt(l)}</div>`).join('');

  return `
    <div class="player-strip">${strip}</div>
    <div class="stage">
      <div class="phase-banner">
        <span>${cur.name}: ${phaseLabel}</span>
        <button class="btn-sm" id="btn-hint" style="min-height:30px; padding:2px 8px;">💡 ${t('hintBtn')} (${hintsRemaining})</button>
      </div>
      ${runAwayBannerHtml}
      ${badStuffHtml}
      ${centerHtml}
      <div class="panel" style="padding:8px 10px;">
        <div style="font-weight:800; font-size:0.85rem; margin-bottom:4px;">
          ${viewer.name}: ${getPlayerRaces(viewer).map(raceLabel).join('/')} • ${getPlayerClasses(viewer).map(classLabel).join('/') || t('noClass')}
          ${viewer.hireling ? `• 🤝 ${txt(viewer.hireling.card.name)}` : ''}
        </div>
        <div class="gear-list">${gearHtml}</div>
      </div>
      <div class="log-box">${logHtml}</div>
    </div>
    <div class="hand-section">
      <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800; font-size:0.85rem;">
        <span>🃏 ${viewer.name} — ${settings.lang === 'he' ? (viewerIsBot ? 'יד נסתרת' : 'קלפים ביד') : (viewerIsBot ? 'Hidden Hand' : 'Hand')} (${viewer.hand.length}/${getHandLimit(viewer)})</span>
        ${canAct && cur.type === 'human' ? `<button class="btn-sm" id="btn-sell-mode">💰 ${t('sellItem')}</button>` : ''}
      </div>
      <div class="hand-scroll">${handHtml}</div>
    </div>
  `;
}

function renderTurnStage(isMyTurn, cur) {
  let cardPreview = '';
  if (state.revealedCard) {
    const c = state.revealedCard;
    cardPreview = `
      <div class="card-frame type-${c.type}">
        <div class="card-header">
          <span>${txt(c.name)}</span>
          <span class="card-badge">${typeBadge(c.type)}</span>
        </div>
        ${getCardSvg(c.art, c.type)}
        <div style="font-size:0.88rem;">${txt(c.desc)}</div>
      </div>
    `;
  }

  let actions = '';
  if (!isMyTurn) {
    actions = `<div class="text-muted" style="text-align:center;">⏳ ${cur.name}...</div>`;
  } else if (state.phase === PHASES.LISTEN) {
    actions = `
      <button class="btn-primary" id="btn-listen">👂 ${t('listenDoorBtn')}</button>
      <button class="btn-danger" id="btn-kick-door">🚪 ${t('kickDoor')}</button>
    `;
  } else if (state.phase === PHASES.KICK_DOOR) {
    const canRes = hasClass(cur, 'cleric') && state.doorDiscard.length > 0 && cur.hand.length > 0;
    actions = `
      <button class="btn-danger" id="btn-kick-door">🚪 ${t('kickDoor')}</button>
      ${canRes ? `<button class="btn-blue btn-sm" id="btn-cleric-res">✝️ ${t('resurrectBtn')}</button>` : ''}
    `;
  } else if (state.phase === PHASES.TROUBLE_OR_LOOT) {
    const hasMonster = cur.hand.some(c => c.type === CARD_TYPES.MONSTER);
    actions = `
      <button class="btn-primary" id="btn-loot-room">🎒 ${t('lootRoom')}</button>
      ${hasMonster ? `<button class="btn-danger" id="btn-look-trouble">😈 ${t('lookForTrouble')}</button>` : ''}
    `;
  }

  return `${cardPreview}<div class="panel col-gap">${actions}</div>`;
}

function renderCombatArena(isMyTurn) {
  const sum = getCombatSummary(state);
  const combat = state.combat;
  const cur = state.players[state.currentPlayerIndex];
  const helper = combat.helperIndex !== null ? state.players[combat.helperIndex] : null;
  const firstM = combat.monsters[0].card;

  const monsterCards = combat.monsters.map(m => `
    <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800;">
      <span>👹 ${txt(m.card.name)} ${m.isMate ? '(Mate)' : ''} (Lv ${m.card.level})</span>
      <span style="font-size:0.8rem;">🎁 ${m.card.treasures}</span>
    </div>
    <div class="text-muted">${txt(m.card.desc)}</div>
    <div style="font-size:0.78rem; color:var(--crimson);">${txt(m.card.badStuff)}</div>
  `).join('<hr style="border:none; border-top:1px dashed #ccc; margin:4px 0;">');

  const isBotCombat = cur.type !== 'human';
  const showInterfereBar = !state.options.friendlyMode && combat.interferenceOpen && (
    (isBotCombat && !combat.botInterferenceDone && state.players.some(p => p.type === 'human' && !p.dead)) ||
    (!isBotCombat && sum.playerWins)
  );

  const interfereHtml = botInterferencePaused ? `
    <div class="interfere-bar" style="background:#dbeafe; border-color:var(--blue);">
      <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800; font-size:0.85rem;">
        <span>✋ ${settings.lang === 'he' ? 'התערבות בקרב הבוט — שחק קלפים ולחץ המשך' : 'Interfering in bot combat — play cards then Resume'}</span>
        <button class="btn-primary btn-sm" id="btn-resume-bot">▶️ ${settings.lang === 'he' ? 'המשך' : 'Resume'}</button>
      </div>
    </div>
  ` : (showInterfereBar ? `
    <div class="interfere-bar">
      <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800; font-size:0.85rem;">
        <span>${isBotCombat ? `✋ ${t('interfereBar')}` : `🤖 ${settings.lang === 'he' ? 'בודק תגובת בוטים...' : 'Checking bot interference...'}`}</span>
        ${isBotCombat ? `<button class="btn-danger btn-sm" id="btn-interfere">${t('interfereBtn')}</button>` : ''}
      </div>
      <div class="progress-track"><div class="progress-fill" id="interfere-fill" style="width:${interfereProgress}%"></div></div>
    </div>
  ` : '');

  const winBlocked = !state.options.friendlyMode && combat.interferenceOpen;

  return `
    <div class="card-frame type-monster col-gap">
      <div class="combat-vs">
        <div class="power-box hero">
          <div style="font-size:0.8rem; font-weight:700;">${t('yourSide')}${helper ? ` + ${helper.name}` : ''}</div>
          <div class="power-num">${sum.playerPower}</div>
        </div>
        <div class="vs-badge">VS</div>
        <div class="power-box monster">
          <div style="font-size:0.8rem; font-weight:700;">${t('monsterSide')} (${combat.monsters.length})</div>
          <div class="power-num">${sum.monsterPower}</div>
        </div>
      </div>

      <div class="breakdown-list">
        ${sum.playerBreakdown.map(b => `<span class="breakdown-pill">+${b.value} ${settings.lang === 'he' ? b.he : b.en}</span>`).join('')}
        ${sum.monsterBreakdown.map(b => `<span class="breakdown-pill" style="background:#fee2e2;">👹 ${b.value} ${settings.lang === 'he' ? b.he : b.en}</span>`).join('')}
      </div>

      ${monsterCards}
      ${interfereHtml}

      ${isMyTurn ? `
        <div class="row-gap">
          ${sum.playerWins
            ? `<button class="btn-success" id="btn-win-combat" style="flex:1;" ${winBlocked ? 'disabled' : ''}>⚔️ ${t('acceptWinBtn')}</button>`
            : `<button class="btn-danger" id="btn-run-away" style="flex:1;">🏃 ${t('runAway')}</button>
               ${combat.helperIndex === null && !combat.monsters.some(m => m.card.noHelp) ? `<button class="btn-primary" id="btn-ask-help">🤝 ${t('askHelp')}</button>` : ''}`
          }
        </div>
        <div class="row-gap">
          ${sum.canIgnoreGolem ? `<button class="btn-sm" id="btn-ignore-golem">${t('ignoreBtn')}</button>` : ''}
          ${sum.isAmazonFemale ? `<button class="btn-sm btn-primary" id="btn-amazon-gift">Amazon: +1 Treasure</button>` : ''}
          ${sum.isLawyersThief ? `<button class="btn-sm btn-primary" id="btn-lawyers-pass">Lawyers: Pass</button>` : ''}
          ${firstM.id === 'floating_nose' && cur.items.some(i => (i.card.value || 0) >= 200) ? `<button class="btn-sm" id="btn-bribe-nose">${t('bribeNoseBtn')}</button>` : ''}
          ${firstM.clericCanBanish && hasClass(cur, 'cleric') ? `<button class="btn-sm btn-blue" id="btn-banish-vamp">${t('banishVampireBtn')}</button>` : ''}
          ${hasClass(cur, 'warrior') && cur.hand.length > 0 && combat.warriorDiscards < 3 ? `<button class="btn-sm btn-danger" id="btn-berserk">${t('berserkBtn')}</button>` : ''}
          ${hasClass(cur, 'wizard') && cur.hand.length >= 3 ? `<button class="btn-sm btn-blue" id="btn-charm">${t('charmBtn')}</button>` : ''}
          ${hasClass(cur, 'cleric') && combat.monsters.some(m => m.card.undead) && cur.hand.length > 0 && combat.clericDiscards < 3 ? `<button class="btn-sm btn-blue" id="btn-turn-undead">${t('turnUndeadBtn')}</button>` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

function renderRunAwayPanel() {
  const ra = state.runAwayState;
  const entry = ra.queue[ra.currentIdx];
  if (!entry) return '';
  const runner = state.players[entry.playerIndex];
  const monster = state.combat.monsters[entry.monsterIndex].card;
  const mod = getPlayerRunAwayBonus(runner) + (monster.runAwayMod || 0);
  const escapeItem = runner.items.find(it => it.card.autoEscapeMaxLevel && monster.level <= it.card.autoEscapeMaxLevel);

  return `
    <div class="panel col-gap" style="text-align:center;">
      <h3 style="margin:0;">🏃 ${runner.name} vs ${txt(monster.name)}</h3>
      <div class="die-box">🎲</div>
      <div class="text-muted">${settings.lang === 'he' ? `בונוס בריחה: ${mod >= 0 ? '+' : ''}${mod} (צריך 5+)` : `Run Away mod: ${mod >= 0 ? '+' : ''}${mod} (need 5+)`}</div>
      ${runner.type === 'human' ? `
        <button class="btn-danger" id="btn-roll-escape">🎲 ${t('rollDie')}</button>
        ${escapeItem ? `<button class="btn-sm btn-primary" id="btn-rat-escape">${txt(escapeItem.card.name)}: ${t('discardEscapeBtn')}</button>` : ''}
        ${runner.hireling ? `<button class="btn-sm btn-primary" id="btn-hireling-escape">${txt(runner.hireling.card.name)}: ${t('discardEscapeBtn')}</button>` : ''}
      ` : `<div class="text-muted">🤖 ...</div>`}
    </div>
  `;
}

function renderLootBodyPanel() {
  const lb = state.lootBodyState;
  const picker = state.players[lb.order[lb.turnIdx]];
  const deadP = state.players[lb.deadPlayerIndex];
  return `
    <div class="panel col-gap">
      <h3 style="margin:0;">💀 ${t('phaseLootBody')}: ${deadP.name}</h3>
      <div>${picker.name} ${settings.lang === 'he' ? 'בוחר קלף:' : 'picks a card:'}</div>
      <div class="row-gap">
        ${lb.pool.map(c => `<button class="btn-sm" data-loot-uid="${c.uid}">${txt(c.name)}</button>`).join('')}
      </div>
    </div>
  `;
}

function getCharityRecipients(viewerIdx) {
  const viewer = state.players[viewerIdx];
  const aliveOthers = state.players
    .map((p, i) => ({ p, i }))
    .filter(x => x.i !== viewerIdx && !x.p.dead);
  if (aliveOthers.length === 0) return [];
  const minLvl = Math.min(...aliveOthers.map(x => x.p.level));
  if (minLvl >= viewer.level) return [];
  return aliveOthers.filter(x => x.p.level === minLvl);
}

function renderCharityPanel(isMyTurn, viewer) {
  const excess = Math.max(0, viewer.hand.length - getHandLimit(viewer));
  const recipients = getCharityRecipients(state.currentPlayerIndex);
  const recNames = recipients.map(x => x.p.name).join(', ');
  const recLvl = recipients[0]?.p.level;
  const tiedWith = state.players
    .filter((p, i) => i !== state.currentPlayerIndex && !p.dead && p.level === viewer.level)
    .map(p => p.name);

  return `
    <div class="panel col-gap">
      <h3 style="margin:0;">🎁 ${t('phaseCharity')} (${excess} ${settings.lang === 'he' ? 'קלפים עודפים' : 'excess'})</h3>
      <p class="text-muted" style="margin:0;">
        ${recipients.length > 0
          ? (settings.lang === 'he'
              ? `הקש על קלף ביד כדי למסור לדרגה הנמוכה ביותר (${recNames}, דרגה ${recLvl}), או שחק/מכור קלפים.`
              : `Tap a card to give to lowest Level (${recNames}, Lv ${recLvl}), or play/sell cards.`)
          : (settings.lang === 'he'
              ? `${tiedWith.length ? `שווה רמה ל-${tiedWith.join(', ')} (בין הנמוכים ביותר) — ` : 'אתה בדרגה הנמוכה ביותר — '}לפי החוקים משליכים את העודף, או משחקים/מוכרים קלפים.`
              : `${tiedWith.length ? `Tied for lowest with ${tiedWith.join(', ')} — ` : 'You are lowest Level — '}discard excess cards, or play/sell cards.`)}
      </p>
      ${isMyTurn && excess === 0 ? `<button class="btn-primary" id="btn-charity-end-turn">✅ ${t('endTurn')}</button>` : ''}
    </div>
  `;
}

function renderGameOver() {
  const winner = state.players[state.winnerIndex];
  return `
    <div class="stage">
      <div class="panel col-gap" style="text-align:center; padding:24px 16px; border-color:var(--gold);">
        <div style="font-size:3rem;">🏆</div>
        <h1 style="margin:0;">${t('winnerTitle')} ${winner.name}!</h1>
        <p class="text-muted">${winner.name} ${t('winnerSub')}</p>
        <div class="col-gap" style="text-align:start; margin-top:8px;">
          ${state.players.map(p => `
            <div class="panel" style="padding:8px 10px;">
              <strong>${p.name}</strong> — ${t('level')} ${p.level} • ${t('monstersKilled')}: ${p.monstersKilled}
            </div>
          `).join('')}
        </div>
        <button class="btn-primary" id="btn-play-again">🔄 ${t('playAgain')}</button>
      </div>
    </div>
  `;
}

function renderModal() {
  if (modal.type === 'card') {
    const c = modal.card;
    const ownerIdx = modal.ownerIdx;
    const isMyTurn = ownerIdx === state.currentPlayerIndex;
    const inCombat = state.phase === PHASES.COMBAT;
    let btns = '';
    let note = '';

    if (state.phase === PHASES.CHARITY && isMyTurn) {
      const recipients = getCharityRecipients(ownerIdx);
      if (recipients.length > 0) {
        btns += recipients.map(r => `<button class="btn-purple btn-sm" data-charity-target="${r.i}">🎁 ${settings.lang === 'he' ? `מסור ל-${r.p.name}` : `Give to ${r.p.name}`}</button>`).join('');
      } else {
        btns += `<button class="btn-purple" id="modal-charity-give">🗑️ ${settings.lang === 'he' ? 'השלך עודף' : 'Discard Excess'}</button>`;
        modal._charityTarget = null;
      }
    }

    if (c.type === CARD_TYPES.MONSTER) {
      if (inCombat && c.undead && state.combat?.monsters.some(m => m.card.undead)) {
        btns += `<button class="btn-danger" id="modal-play-card">💀 ${settings.lang === 'he' ? 'הוסף אל-מת לקרב' : 'Add Undead to Combat'}</button>`;
      } else if (inCombat) {
        note = settings.lang === 'he'
          ? 'מפלצת מהיד מצטרפת לקרב רק עם קלף "מפלצת משוטטת".'
          : 'Monsters join combat only via Wandering Monster.';
      } else if (state.phase === PHASES.TROUBLE_OR_LOOT && isMyTurn) {
        btns += `<button class="btn-danger" id="modal-trouble-direct">😈 ${t('lookForTrouble')}</button>`;
      }
    } else if (c.type === CARD_TYPES.ONESHOT && inCombat && c.oneshotType === 'transferral') {
      const others = state.players.map((p, idx) => ({ p, idx })).filter(x => x.idx !== state.currentPlayerIndex && !x.p.dead);
      btns += others.map(x => `<button class="btn-purple btn-sm" data-transfer-target="${x.idx}">🌀 ${x.p.name}</button>`).join('');
    } else if (c.type === CARD_TYPES.ONESHOT && inCombat && (c.oneshotType === 'combat_bonus' || c.oneshotType === 'halitosis')) {
      btns += `<button class="btn-success" id="modal-play-hero">+${c.bonus} ${t('yourSide')}</button>`;
      if (!state.options.friendlyMode) {
        btns += `<button class="btn-danger" id="modal-play-monster">+${c.bonus} ${t('monsterSide')}</button>`;
      }
    } else if (c.type === CARD_TYPES.CURSE) {
      btns += state.players.map((p, idx) =>
        (!state.options.friendlyMode || idx === ownerIdx)
          ? `<button class="btn-purple btn-sm" data-curse-target="${idx}">🔮 ${p.name}</button>`
          : ''
      ).join('');
    } else if (c.type === CARD_TYPES.ACTION && c.actionType === 'wandering_monster' && inCombat) {
      const monsters = state.players[ownerIdx].hand.filter(x => x.type === CARD_TYPES.MONSTER);
      btns += monsters.map(m => `<button class="btn-danger btn-sm" data-wm-monster="${m.uid}">👹 +${txt(m.name)}</button>`).join('');
    } else if (c.type === CARD_TYPES.ACTION && c.actionType === 'illusion' && inCombat) {
      const monsters = state.players[ownerIdx].hand.filter(x => x.type === CARD_TYPES.MONSTER);
      if (monsters.length > 0) {
        btns += monsters.map(m => `<button class="btn-danger btn-sm" data-illusion-monster="${m.uid}">👹 ${txt(m.name)}</button>`).join('');
      } else {
        note = settings.lang === 'he' ? 'אין מפלצת ביד להחלפה.' : 'No Monster in hand to swap.';
      }
    } else if (c.type === CARD_TYPES.ACTION && c.actionType === 'help_me_out_here' && inCombat && isMyTurn) {
      const donors = state.players.map((p, idx) => ({ p, idx })).filter(x => x.idx !== ownerIdx && x.p.items.length > 0);
      if (donors.length > 0) {
        btns += donors.map(x => `<button class="btn-primary btn-sm" data-helpme-target="${x.idx}">🎒 ${x.p.name}</button>`).join('');
      } else {
        note = settings.lang === 'he' ? 'לאף שחקן אין פריט על השולחן.' : 'No other player has items.';
      }
    } else if (c.type === CARD_TYPES.ACTION && c.actionType === 'cheat') {
      const items = state.players[ownerIdx].items;
      btns += items.map(it => `<button class="btn-primary btn-sm" data-cheat-item="${it.card.uid}">🃏 ${txt(it.card.name)}</button>`).join('');
    } else if (c.type === CARD_TYPES.GUAL && c.stealLevel) {
      btns += state.players.map((p, idx) =>
        (idx !== ownerIdx && p.level > 1) ? `<button class="btn-primary btn-sm" data-steal-lvl="${idx}">⬇️ ${p.name}</button>` : ''
      ).join('');
    } else {
      btns += `<button class="btn-primary" id="modal-play-card">${t('playCard')}</button>`;
    }

    return `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-sheet">
          <div class="card-frame type-${c.type}">
            <div class="card-header"><span>${txt(c.name)}</span><span class="card-badge">${typeBadge(c.type)}</span></div>
            ${getCardSvg(c.art, c.type)}
            <div>${txt(c.desc)}</div>
            ${c.badStuff ? `<div style="color:var(--crimson); font-size:0.85rem;">${txt(c.badStuff)}</div>` : ''}
          </div>
          ${note ? `<div class="text-muted" style="text-align:center;">${note}</div>` : ''}
          <div class="row-gap">${btns}</div>
          <button id="modal-close">${t('close')}</button>
        </div>
      </div>
    `;
  }

  if (modal.type === 'help') {
    const others = state.players.map((p, i) => ({ p, i })).filter(x => x.i !== state.currentPlayerIndex && !x.p.dead);
    return `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-sheet">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3 style="margin:0;">🤝 ${t('askHelp')}</h3>
            <button class="btn-sm" id="modal-close">${t('cancel')}</button>
          </div>
          <label>${settings.lang === 'he' ? 'הצע אוצרות לעוזר:' : 'Offer Treasures:'}
            <input type="number" id="help-offer-num" min="0" max="5" value="1" style="width:60px; padding:4px; font-weight:800;" />
          </label>
          <div class="col-gap">
            ${others.map(x => `<button class="btn-primary" data-ask-helper="${x.i}">${x.p.name} (Lv ${x.p.level})</button>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  if (modal.type === 'sell') {
    const p = state.players[state.currentPlayerIndex];
    const sellables = [
      ...p.hand.filter(c => (c.value || 0) > 0),
      ...p.items.filter(it => (it.card.value || 0) > 0).map(it => it.card)
    ];
    let sum = 0;
    for (const c of sellables) if (sellSelection.has(c.uid)) sum += c.value || 0;
    const unit = settings.lang === 'he' ? 'זהב' : 'GP';
    return `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-sheet">
          <h3 style="margin:0;">💰 ${t('sellItem')}</h3>
          <div class="text-muted">${t('goldTotal')}: ${sum} ${unit} (1,000 = +1 ${t('level')})</div>
          <div class="col-gap">
            ${sellables.map(c => `
              <label style="display:flex; justify-content:space-between; padding:6px; border:1.5px solid var(--border); border-radius:8px;">
                <span><input type="checkbox" class="sell-chk" value="${c.uid}" ${sellSelection.has(c.uid) ? 'checked' : ''} /> ${txt(c.name)}</span>
                <strong>${c.value} ${unit}</strong>
              </label>
            `).join('') || `<div class="text-muted">${settings.lang === 'he' ? 'אין פריטים למכירה' : 'No sellable items'}</div>`}
          </div>
          <button class="btn-success" id="modal-confirm-sell" ${sum < 1000 ? 'disabled' : ''}>${t('sellSelected')}</button>
          <button id="modal-close">${t('close')}</button>
        </div>
      </div>
    `;
  }

  if (modal.type === 'inspect') {
    const p = state.players[modal.idx];
    const cur = state.players[state.currentPlayerIndex];
    const canSteal = hasClass(cur, 'thief') && modal.idx !== state.currentPlayerIndex && state.phase !== PHASES.COMBAT && !state.options.friendlyMode && cur.hand.length > 0 && p.items.some(i => !i.card.big);
    return `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-sheet">
          <h3 style="margin:0; color:${p.color};">${p.name} (Lv ${p.level})</h3>
          <div>${getPlayerRaces(p).map(raceLabel).join('/')} • ${getPlayerClasses(p).map(classLabel).join('/') || t('noClass')}</div>
          <div class="gear-list">
            ${p.items.map(it => `<span class="gear-pill ${it.equipped ? 'equipped' : 'unequipped'}">${txt(it.card.name)} ${it.card.bonus ? `+${it.card.bonus}` : ''}</span>`).join('') || `<span class="text-muted">No items</span>`}
          </div>
          ${canSteal ? `<button class="btn-danger btn-sm" id="modal-thief-steal">🗡️ ${t('stealBtn')}</button>` : ''}
          <button id="modal-close">${t('close')}</button>
        </div>
      </div>
    `;
  }

  if (modal.type === 'hint') {
    return `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-sheet">
          <h3 style="margin:0;">💡 ${t('hintBtn')}</h3>
          <p>${modal.text}</p>
          <button class="btn-primary" id="modal-close">${t('close')}</button>
        </div>
      </div>
    `;
  }

  if (modal.type === 'trouble') {
    const p = state.players[state.currentPlayerIndex];
    const monsters = p.hand.filter(c => c.type === CARD_TYPES.MONSTER);
    return `
      <div class="modal-backdrop" id="modal-bg">
        <div class="modal-sheet">
          <h3 style="margin:0;">😈 ${t('lookForTrouble')}</h3>
          <div class="col-gap">
            ${monsters.map(m => `<button class="btn-danger" data-trouble-uid="${m.uid}">${txt(m.name)} (Lv ${m.level})</button>`).join('')}
          </div>
          <button id="modal-close">${t('cancel')}</button>
        </div>
      </div>
    `;
  }

  return '';
}

// ================= EVENT BINDING =================

function bindEvents() {
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };

  on('btn-lang', () => { settings.lang = settings.lang === 'he' ? 'en' : 'he'; saveSettings(); render(); });
  on('btn-help', () => { sfx.tap(); screen = 'tutorial'; render(); });
  on('btn-home', () => { sfx.tap(); stopTimers(); screen = 'home'; render(); });
  on('btn-new-game', () => { sfx.tap(); screen = 'setup'; render(); });
  on('btn-tutorial', () => { sfx.tap(); screen = 'tutorial'; render(); });
  on('btn-settings', () => { sfx.tap(); screen = 'settings'; render(); });
  on('btn-back-home', () => { sfx.tap(); screen = 'home'; render(); });
  on('btn-back-prev', () => { sfx.tap(); screen = state ? 'game' : 'home'; render(); });

  on('btn-continue', () => {
    const saved = loadSavedGame();
    if (saved) { state = saved; sfx.tap(); maybePassPhone(); render(); scheduleBotIfNeeded(); }
  });

  on('btn-reset-1', () => { resetStep = 1; render(); });
  on('btn-reset-confirm', () => {
    if (resetStep === 1) { resetStep = 2; render(); }
    else { localStorage.removeItem(SAVE_KEY); state = null; resetStep = 0; render(); }
  });
  on('btn-reset-cancel', () => { resetStep = 0; render(); });

  // Setup bindings
  document.querySelectorAll('[data-pcount]').forEach(b => b.onclick = () => {
    setupConfig.count = Number(b.dataset.pcount); render();
  });
  document.querySelectorAll('.setup-name').forEach(inp => inp.onchange = () => {
    setupConfig.players[Number(inp.dataset.idx)].name = inp.value;
  });
  document.querySelectorAll('.setup-sex').forEach(sel => sel.onchange = () => {
    setupConfig.players[Number(sel.dataset.idx)].sex = sel.value;
  });
  document.querySelectorAll('.setup-type').forEach(sel => sel.onchange = () => {
    setupConfig.players[Number(sel.dataset.idx)].type = sel.value;
  });
  on('mode-full', () => { setupConfig.targetLevel = 10; render(); });
  on('mode-short', () => { setupConfig.targetLevel = 7; render(); });
  on('mode-quick', () => { setupConfig.targetLevel = 5; render(); });
  on('opt-listen', () => { setupConfig.listenAtDoor = document.getElementById('opt-listen').checked; });
  on('opt-shared', () => { setupConfig.sharedVictory = document.getElementById('opt-shared').checked; });
  on('opt-friendly', () => { setupConfig.friendlyMode = document.getElementById('opt-friendly').checked; });

  on('btn-start-match', () => {
    sfx.win();
    acknowledgedHumanIdx = null;
    botInterferencePaused = false;
    const matchPlayers = setupConfig.players.slice(0, setupConfig.count).map((p, idx) => ({
      ...p,
      type: idx === 0 ? 'human' : (p.type === 'human' ? 'medium' : p.type)
    }));
    state = createGame({
      players: matchPlayers,
      targetLevel: setupConfig.targetLevel,
      listenAtDoor: setupConfig.listenAtDoor,
      sharedVictory: setupConfig.sharedVictory,
      friendlyMode: setupConfig.friendlyMode
    });
    saveGame();
    maybePassPhone();
    render();
    scheduleBotIfNeeded();
  });

  // Settings
  const muteChk = document.getElementById('set-mute');
  if (muteChk) muteChk.onchange = () => { settings.muted = !muteChk.checked; saveSettings(); };
  document.querySelectorAll('[data-fscale]').forEach(b => b.onclick = () => {
    settings.fontScale = Number(b.dataset.fscale); saveSettings(); render();
  });

  // Pass phone
  on('btn-reveal-hand', () => {
    sfx.flip();
    acknowledgedHumanIdx = state.currentPlayerIndex;
    activeHumanViewIdx = state.currentPlayerIndex;
    screen = 'game';
    render();
    scheduleBotIfNeeded();
  });

  on('btn-dismiss-badstuff', () => {
    if (state) state.lastBadStuff = null;
    saveGame();
    render();
  });

  // Turn actions
  on('btn-listen', () => { sfx.flip(); listenAtDoor(state); saveGame(); render(); });
  on('btn-kick-door', () => {
    sfx.flip();
    const res = kickOpenDoor(state, false);
    if (res.outcome === 'curse') sfx.curse();
    saveGame(); render(); scheduleBotIfNeeded();
  });
  on('btn-cleric-res', () => { sfx.flip(); kickOpenDoor(state, true); saveGame(); render(); scheduleBotIfNeeded(); });
  on('btn-loot-room', () => { sfx.flip(); lootRoom(state); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });
  on('btn-look-trouble', () => { modal = { type: 'trouble' }; render(); });

  // Combat actions
  on('btn-win-combat', () => {
    const res = resolveCombatVictory(state);
    if (res.wonGame) sfx.victory(); else sfx.win();
    saveGame();
    if (state.phase !== PHASES.GAME_OVER) maybePassPhone();
    render(); scheduleBotIfNeeded();
  });
  on('btn-run-away', () => { sfx.tap(); startRunAway(state); saveGame(); render(); scheduleBotIfNeeded(); });
  on('btn-ask-help', () => { modal = { type: 'help' }; render(); });
  on('btn-interfere', () => {
    stopTimers();
    const cur = state.players[state.currentPlayerIndex];
    if (cur.type !== 'human') {
      const humanIdx = state.players.findIndex(p => p.type === 'human' && !p.dead);
      if (humanIdx !== -1) {
        botInterferencePaused = true;
        activeHumanViewIdx = humanIdx;
        addLog(state, `✋ ${state.players[humanIdx].name} מתערב בקרב של ${cur.name}!`, `✋ ${state.players[humanIdx].name} is interfering in ${cur.name}'s combat!`);
        render();
      }
      return;
    }
    const otherHuman = state.players.findIndex((p, i) => i !== state.currentPlayerIndex && p.type === 'human');
    if (otherHuman !== -1) {
      activeHumanViewIdx = otherHuman;
      addLog(state, `✋ ${state.players[otherHuman].name} עצר את הקרב להתערבות!`, `✋ ${state.players[otherHuman].name} interrupted combat!`);
      render();
    }
  });

  on('btn-resume-bot', () => {
    botInterferencePaused = false;
    activeHumanViewIdx = null;
    if (state.combat) {
      state.combat.botInterferenceDone = true;
      state.combat.interferenceOpen = false;
    }
    saveGame();
    render();
    scheduleBotIfNeeded();
  });

  on('btn-charity-end-turn', () => {
    advanceTurn(state);
    saveGame();
    maybePassPhone();
    render();
    scheduleBotIfNeeded();
  });

  on('btn-ignore-golem', () => { resolveCombatNonFight(state, 'ignore_golem'); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });
  on('btn-amazon-gift', () => { resolveCombatNonFight(state, 'amazon_gift'); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });
  on('btn-lawyers-pass', () => { resolveCombatNonFight(state, 'lawyers_pass'); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });
  on('btn-bribe-nose', () => { resolveCombatNonFight(state, 'bribe_nose'); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });
  on('btn-banish-vamp', () => { resolveCombatNonFight(state, 'banish_vampire'); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });

  on('btn-berserk', () => {
    const p = state.players[state.currentPlayerIndex];
    if (p.hand[0]) { useWarriorBerserk(state, state.currentPlayerIndex, p.hand[0].uid); saveGame(); render(); }
  });
  on('btn-charm', () => { useWizardCharm(state); saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded(); });
  on('btn-turn-undead', () => {
    const p = state.players[state.currentPlayerIndex];
    if (p.hand[0]) { useClericTurnUndead(state, state.currentPlayerIndex, p.hand[0].uid); saveGame(); render(); }
  });

  // Run Away
  on('btn-roll-escape', () => {
    sfx.dice();
    rollRunAwayCurrent(state);
    saveGame();
    if (state.phase !== PHASES.RUN_AWAY && state.phase !== PHASES.LOOT_BODY && state.phase !== PHASES.CHARITY) maybePassPhone();
    render(); scheduleBotIfNeeded();
  });

  // Loot Body
  document.querySelectorAll('[data-loot-uid]').forEach(b => b.onclick = () => {
    lootBodyPick(state, b.dataset.lootUid);
    saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
  });

  // Hand & Gear
  document.querySelectorAll('[data-hand-uid]').forEach(el => el.onclick = () => {
    const pIdx = activeHumanViewIdx !== null ? activeHumanViewIdx : state.currentPlayerIndex;
    const p = state.players[pIdx];
    if (!p || p.type !== 'human') return;
    const card = p.hand.find(c => c.uid === el.dataset.handUid);
    if (card) { sfx.tap(); modal = { type: 'card', card, ownerIdx: pIdx }; render(); }
  });

  document.querySelectorAll('[data-gear-uid]').forEach(el => el.onclick = () => {
    const pIdx = activeHumanViewIdx !== null ? activeHumanViewIdx : state.currentPlayerIndex;
    const p = state.players[pIdx];
    if (!p || p.type !== 'human') return;
    const res = toggleEquipItem(state, pIdx, el.dataset.gearUid);
    if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
    saveGame(); render();
  });

  document.querySelectorAll('[data-inspect]').forEach(el => el.onclick = () => {
    modal = { type: 'inspect', idx: Number(el.dataset.inspect) }; render();
  });

  on('btn-sell-mode', () => { sellSelection.clear(); modal = { type: 'sell' }; render(); });
  on('btn-hint', () => {
    const p = state.players[state.currentPlayerIndex];
    if (!state.options.friendlyMode) {
      if (p.hintsUsed >= 3) {
        alert(settings.lang === 'he' ? 'נגמרו הרמזים למשחק זה.' : 'No hints left.');
        return;
      }
      const left = 3 - p.hintsUsed;
      if (!confirm(settings.lang === 'he' ? `להשתמש ברמז? (נותרו ${left})` : `Use a hint? (${left} left)`)) {
        return;
      }
    }
    p.hintsUsed++;
    modal = { type: 'hint', text: getHint(state, settings.lang) };
    render();
  });

  on('btn-play-again', () => { localStorage.removeItem(SAVE_KEY); state = null; screen = 'setup'; render(); });

  // Modal bindings
  on('modal-close', () => { modal = null; render(); });
  const bg = document.getElementById('modal-bg');
  if (bg) bg.onclick = (e) => { if (e.target === bg) { modal = null; render(); } };

  if (modal) {
    on('modal-play-card', () => {
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid);
      if (!res.ok) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    on('modal-play-hero', () => {
      playCardFromHand(state, modal.ownerIdx, modal.card.uid, { side: 'player' });
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    on('modal-play-monster', () => {
      playCardFromHand(state, modal.ownerIdx, modal.card.uid, { side: 'monster' });
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    on('modal-trouble-direct', () => {
      lookForTrouble(state, modal.card.uid);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    on('modal-charity-give', () => {
      charityGiveCard(state, modal.card.uid, modal._charityTarget);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-charity-target]').forEach(b => b.onclick = () => {
      charityGiveCard(state, modal.card.uid, Number(b.dataset.charityTarget));
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-curse-target]').forEach(b => b.onclick = () => {
      sfx.curse();
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid, { targetIndex: Number(b.dataset.curseTarget) });
      if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-wm-monster]').forEach(b => b.onclick = () => {
      playCardFromHand(state, modal.ownerIdx, modal.card.uid, { monsterUid: b.dataset.wmMonster });
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-transfer-target]').forEach(b => b.onclick = () => {
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid, { targetIndex: Number(b.dataset.transferTarget) });
      if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-illusion-monster]').forEach(b => b.onclick = () => {
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid, { monsterUid: b.dataset.illusionMonster });
      if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-helpme-target]').forEach(b => b.onclick = () => {
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid, { targetIndex: Number(b.dataset.helpmeTarget) });
      if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-cheat-item]').forEach(b => b.onclick = () => {
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid, { itemUid: b.dataset.cheatItem });
      if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-steal-lvl]').forEach(b => b.onclick = () => {
      const res = playCardFromHand(state, modal.ownerIdx, modal.card.uid, { targetIndex: Number(b.dataset.stealLvl) });
      if (!res.ok && res.reasonHe) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-trouble-uid]').forEach(b => b.onclick = () => {
      lookForTrouble(state, b.dataset.troubleUid);
      modal = null; saveGame(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('[data-ask-helper]').forEach(b => b.onclick = () => {
      const hIdx = Number(b.dataset.askHelper);
      const offer = Number(document.getElementById('help-offer-num')?.value || 1);
      const helper = state.players[hIdx];
      let accepted = true;
      if (helper.type !== 'human') {
        accepted = evaluateBotHelpOffer(state, hIdx, offer);
      } else {
        accepted = confirm(`${helper.name}: ${settings.lang === 'he' ? `הציעו לך ${offer} אוצרות לעזור בקרב. מסכים?` : `Offered ${offer} Treasures to help. Accept?`}`);
      }
      if (accepted) {
        state.combat.helperIndex = hIdx;
        addLog(state, `🤝 ${helper.name} הצטרף לעזרה בקרב!`, `🤝 ${helper.name} joined combat as Helper!`);
      } else {
        alert(`${helper.name} ${settings.lang === 'he' ? 'סירב לעזור!' : 'declined!'}`);
      }
      modal = null; saveGame(); render(); scheduleBotIfNeeded();
    });
    document.querySelectorAll('.sell-chk').forEach(chk => chk.onchange = () => {
      if (chk.checked) sellSelection.add(chk.value); else sellSelection.delete(chk.value);
      render();
    });
    on('modal-confirm-sell', () => {
      const res = sellItemsForLevels(state, state.currentPlayerIndex, [...sellSelection]);
      if (!res.ok) alert(settings.lang === 'he' ? res.reasonHe : res.reasonEn);
      else sfx.win();
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
    on('modal-thief-steal', () => {
      const cur = state.players[state.currentPlayerIndex];
      if (cur.hand[0]) {
        useThiefSteal(state, state.currentPlayerIndex, modal.idx, cur.hand[0].uid);
      }
      modal = null; saveGame(); maybePassPhone(); render(); scheduleBotIfNeeded();
    });
  }
}

saveSettings();
render();
