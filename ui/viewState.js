// View-state helpers for the game screen.
// The human player's own hand is always shown at the bottom of the screen,
// even during a bot's turn (never the bot's hidden hand), so the human can
// plan an interference before pressing "Interfere". Hand/gear interactions
// stay locked until the human is actually allowed to act.

// Which player's hand/gear is shown at the bottom of the game screen.
// - An explicitly set human view (own turn / interference) wins.
// - During a bot's turn, fall back to the living human so their hand stays visible.
// - If no living human exists, show the current (bot) player as hidden cards.
export function getViewerIndex(state, activeHumanViewIdx) {
  if (
    activeHumanViewIdx !== null &&
    activeHumanViewIdx !== undefined &&
    state.players[activeHumanViewIdx] &&
    state.players[activeHumanViewIdx].type === 'human'
  ) {
    return activeHumanViewIdx;
  }
  const cur = state.players[state.currentPlayerIndex];
  if (cur.type !== 'human') {
    const humanIdx = state.players.findIndex(p => p.type === 'human' && !p.dead);
    if (humanIdx !== -1) return humanIdx;
  }
  return state.currentPlayerIndex;
}

// The human may tap hand cards / gear only on their own turn or while
// interfering in a bot's battle (after pressing "Interfere").
export function canHumanAct(state, botInterferencePaused) {
  return state.players[state.currentPlayerIndex].type === 'human' || !!botInterferencePaused;
}
