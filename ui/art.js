// Crisp comic-style inline SVG illustrations (thick ink outlines, warm Munchkin palette)
export function getCardSvg(art = 'sword', type = 'item') {
  const stroke = '#2c1810';
  const icons = {
    sword: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M48 8 L56 16 L24 48 L16 40 Z" fill="#e2e8f0" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/><path d="M12 36 L28 52" stroke="#d97706" stroke-width="5" stroke-linecap="round"/><path d="M16 48 L8 56" stroke="#78350f" stroke-width="5" stroke-linecap="round"/></svg>`,
    weapon: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M20 52 L44 12" stroke="#78350f" stroke-width="5" stroke-linecap="round"/><path d="M36 12 C48 10 54 22 46 30 L34 22 Z" fill="#cbd5e1" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`,
    shield: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M14 14 L50 14 L50 32 C50 45 32 54 32 54 C32 54 14 45 14 32 Z" fill="#f59e0b" stroke="${stroke}" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 14 L32 54 M14 30 L50 30" stroke="${stroke}" stroke-width="2.5"/></svg>`,
    armor: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M18 14 L26 10 L32 16 L38 10 L46 14 L52 26 L44 30 L44 52 L20 52 L20 30 L12 26 Z" fill="#94a3b8" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`,
    headgear: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M14 40 C14 20 50 20 50 40 L54 46 L10 46 Z" fill="#fbbf24" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/><path d="M14 32 L6 20 L18 26 M50 32 L58 20 L46 26" fill="#fef3c7" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`,
    footgear: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M18 14 L34 14 L34 38 L52 42 L52 52 L18 52 Z" fill="#b45309" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`,
    potion: `<svg viewBox="0 0 64 64" class="card-svg"><rect x="26" y="10" width="12" height="8" rx="2" fill="#d97706" stroke="${stroke}" stroke-width="3"/><path d="M26 18 L20 28 C14 36 16 52 32 52 C48 52 50 36 44 28 L38 18 Z" fill="#34d399" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/><circle cx="28" cy="38" r="3" fill="#fff"/></svg>`,
    curse: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="30" r="18" fill="#a855f7" stroke="${stroke}" stroke-width="3"/><circle cx="25" cy="27" r="3.5" fill="#fef08a"/><circle cx="39" cy="27" r="3.5" fill="#fef08a"/><path d="M23 39 Q32 33 41 39" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round"/><path d="M20 14 L14 6 M44 14 L50 6" stroke="#a855f7" stroke-width="4" stroke-linecap="round"/></svg>`,
    dragon: `<svg viewBox="0 0 64 64" class="card-svg"><path d="M14 48 C14 26 24 14 38 14 C48 14 54 22 50 32 L56 36 L44 40 L48 50 L14 50 Z" fill="#ef4444" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/><circle cx="40" cy="23" r="3" fill="#fef08a"/><path d="M26 14 L22 6 L32 12" fill="#fbbf24" stroke="${stroke}" stroke-width="2.5"/></svg>`,
    goblin: `<svg viewBox="0 0 64 64" class="card-svg"><ellipse cx="32" cy="34" rx="16" ry="15" fill="#84cc16" stroke="${stroke}" stroke-width="3"/><path d="M16 30 L6 22 L16 36 M48 30 L58 22 L48 36" fill="#84cc16" stroke="${stroke}" stroke-width="3"/><circle cx="26" cy="31" r="3" fill="#fef08a" stroke="${stroke}" stroke-width="2"/><circle cx="38" cy="31" r="3" fill="#fef08a" stroke="${stroke}" stroke-width="2"/><path d="M25 41 Q32 45 39 41" fill="none" stroke="${stroke}" stroke-width="2.5"/></svg>`,
    gual: `<svg viewBox="0 0 64 64" class="card-svg"><polygon points="32,8 39,24 56,26 43,38 46,55 32,46 18,55 21,38 8,26 25,24" fill="#fbbf24" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/></svg>`,
    ring: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="36" r="15" fill="none" stroke="#fbbf24" stroke-width="7"/><circle cx="32" cy="36" r="15" fill="none" stroke="${stroke}" stroke-width="2"/><polygon points="32,12 40,20 32,26 24,20" fill="#38bdf8" stroke="${stroke}" stroke-width="2.5"/></svg>`,
    warrior: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="28" r="14" fill="#fde68a" stroke="${stroke}" stroke-width="3"/><path d="M16 26 C16 12 48 12 48 26 Z" fill="#ef4444" stroke="${stroke}" stroke-width="3"/><path d="M18 52 C18 42 46 42 46 52" fill="#dc2626" stroke="${stroke}" stroke-width="3"/></svg>`,
    wizard: `<svg viewBox="0 0 64 64" class="card-svg"><polygon points="32,6 16,32 48,32" fill="#3b82f6" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="32" cy="32" rx="22" ry="5" fill="#2563eb" stroke="${stroke}" stroke-width="3"/><circle cx="32" cy="20" r="3" fill="#fef08a"/></svg>`,
    thief: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="30" r="15" fill="#475569" stroke="${stroke}" stroke-width="3"/><rect x="20" y="24" width="24" height="9" rx="4" fill="#1e293b"/><circle cx="27" cy="28" r="2.5" fill="#fef08a"/><circle cx="37" cy="28" r="2.5" fill="#fef08a"/></svg>`,
    cleric: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="24" r="12" fill="#fde68a" stroke="${stroke}" stroke-width="3"/><path d="M16 54 L20 36 L44 36 L48 54 Z" fill="#f8fafc" stroke="${stroke}" stroke-width="3"/><path d="M32 39 L32 51 M26 45 L38 45" stroke="#eab308" stroke-width="4" stroke-linecap="round"/></svg>`,
    elf: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="32" r="14" fill="#fde68a" stroke="${stroke}" stroke-width="3"/><path d="M18 28 L6 18 L18 35 M46 28 L58 18 L46 35" fill="#fde68a" stroke="${stroke}" stroke-width="3"/><path d="M18 26 C22 14 42 14 46 26 Z" fill="#16a34a" stroke="${stroke}" stroke-width="3"/></svg>`,
    dwarf: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="26" r="13" fill="#fde68a" stroke="${stroke}" stroke-width="3"/><path d="M18 28 C16 48 24 56 32 56 C40 56 48 48 46 28 Z" fill="#b45309" stroke="${stroke}" stroke-width="3"/><path d="M18 22 L46 22 L42 12 L22 12 Z" fill="#94a3b8" stroke="${stroke}" stroke-width="3"/></svg>`,
    halfling: `<svg viewBox="0 0 64 64" class="card-svg"><circle cx="32" cy="28" r="12" fill="#fde68a" stroke="${stroke}" stroke-width="3"/><path d="M20 40 L44 40 L46 54 L18 54 Z" fill="#15803d" stroke="${stroke}" stroke-width="3"/></svg>`
  };

  if (icons[art]) return icons[art];
  if (type === 'monster') return icons.dragon;
  if (type === 'curse') return icons.curse;
  if (type === 'oneshot') return icons.potion;
  if (type === 'gual' || type === 'hoard') return icons.gual;
  if (type === 'race') return icons.elf;
  if (type === 'class' || type === 'booster') return icons.warrior;
  return icons.sword;
}
