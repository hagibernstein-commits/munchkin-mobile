// Complete Munchkin Base Set Catalog (168 cards: 95 Doors, 73 Treasures)
// Functional mechanics & neutral Hebrew + original English names/effects.

export const CARD_TYPES = {
  MONSTER: 'monster',
  ENHANCER: 'enhancer',
  ACTION: 'action',
  CURSE: 'curse',
  RACE: 'race',
  CLASS: 'class',
  BOOSTER: 'booster', // Half-Breed, Super Munchkin
  ITEM: 'item',
  ONESHOT: 'oneshot',
  GUAL: 'gual', // Go Up a Level
  HIRELING: 'hireling',
  HOARD: 'hoard'
};

export const DECKS = {
  DOOR: 'door',
  TREASURE: 'treasure'
};

// Base card definitions; `count` specifies how many copies exist in the 168-card deck.
export const CARD_TEMPLATES = [
  // ================= MONSTERS (37 Door cards) =================
  {
    id: '3872_orcs', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: '3,872 אורקים', en: '3,872 Orcs' },
    level: 10, treasures: 3, levelsGained: 1, undead: false,
    bonusVs: { dwarf: 6 },
    desc: { he: '+6 נגד גמדים.', en: '+6 against Dwarves.' },
    badStuff: { he: 'הטל קובייה: 1–2 מוות. אחרת אבד דרגות כמספר שיצא.', en: 'Roll a die: 1-2 = Death. Otherwise lose that many Levels.' },
    badStuffEffect: { type: 'orcs_roll' },
    art: 'orcs'
  },
  {
    id: 'amazon', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'אמזונה', en: 'Amazon' },
    level: 8, treasures: 2, levelsGained: 1, undead: false,
    special: 'no_attack_female',
    desc: { he: 'לא תוקפת שחקנית! במקום זאת נותנת לה אוצר 1.', en: 'Will not attack females; gives them 1 Treasure instead.' },
    badStuff: { he: 'אבד את המקצוע שלך. אם אין לך מקצוע, אבד 3 דרגות.', en: 'Lose your Class. If you have no Class, lose 3 Levels.' },
    badStuffEffect: { type: 'lose_class_or_levels', levels: 3 },
    art: 'amazon'
  },
  {
    id: 'bigfoot', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'רגל גדולה', en: 'Bigfoot' },
    level: 12, treasures: 3, levelsGained: 1, undead: false,
    bonusVs: { dwarf: 3, halfling: 3 },
    desc: { he: '+3 נגד גמדים ובני מחצית.', en: '+3 against Dwarves and Halflings.' },
    badStuff: { he: 'מועך אותך ואוכל את הכובע שלך (אבד כובע).', en: 'Stomps you flat and eats your Headgear.' },
    badStuffEffect: { type: 'lose_slot', slot: 'headgear' },
    art: 'bigfoot'
  },
  {
    id: 'bullrog', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'בולרוג', en: 'Bullrog' },
    level: 18, treasures: 5, levelsGained: 2, undead: false,
    noPursueLevel: 4,
    desc: { he: 'לא רודף אחרי דרגה 4 ומטה.', en: 'Will not pursue anyone of Level 4 or below.' },
    badStuff: { he: 'מוות!', en: 'You are flayed to death!' },
    badStuffEffect: { type: 'death' },
    art: 'bullrog'
  },
  {
    id: 'crabs', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'סרטנים', en: 'Crabs' },
    level: 1, treasures: 1, levelsGained: 1, undead: false,
    cannotRunAway: true,
    desc: { he: 'אי אפשר לברוח מהם!', en: 'Cannot be outrun!' },
    badStuff: { he: 'השלך שריון וכל פריט מתחת למותניים (נעליים).', en: 'Discard Armor and all items worn below the waist.' },
    badStuffEffect: { type: 'lose_slots', slots: ['armor', 'footgear'] },
    art: 'crabs'
  },
  {
    id: 'drooling_slime', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'רפש מטפטף', en: 'Drooling Slime' },
    level: 1, treasures: 1, levelsGained: 1, undead: false,
    bonusVs: { elf: 4 },
    desc: { he: '+4 נגד אלפים.', en: '+4 against Elves.' },
    badStuff: { he: 'השלך את הנעליים שלך. אם אין נעליים, אבד דרגה.', en: 'Discard Footgear. If no Footgear, lose 1 Level.' },
    badStuffEffect: { type: 'lose_slot_or_level', slot: 'footgear', levels: 1 },
    art: 'slime'
  },
  {
    id: 'face_sucker', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'מוצץ פנים', en: 'Face Sucker' },
    level: 8, treasures: 2, levelsGained: 1, undead: false,
    bonusVs: { elf: 6 },
    desc: { he: '+6 נגד אלפים.', en: '+6 against Elves.' },
    badStuff: { he: 'השלך את הכובע ואבד דרגה.', en: 'Discard Headgear and lose 1 Level.' },
    badStuffEffect: { type: 'lose_slot_and_level', slot: 'headgear', levels: 1 },
    art: 'facesucker'
  },
  {
    id: 'floating_nose', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'אף מרחף', en: 'Floating Nose' },
    level: 10, treasures: 3, levelsGained: 1, undead: false,
    special: 'bribe_200',
    desc: { he: 'אפשר לשחד בפריט של 200+ זהב להימנע מקרב. שיקוי נשימה רעה הורג אותו מיד.', en: 'Bribe with an Item worth 200+ GP to avoid combat. Potion of Halitosis kills it instantly.' },
    badStuff: { he: 'אי אפשר לברוח. אבד 3 דרגות.', en: 'Cannot Run Away. Lose 3 Levels.' },
    cannotRunAway: true,
    badStuffEffect: { type: 'lose_levels', levels: 3 },
    art: 'nose'
  },
  {
    id: 'flying_frogs', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'צפרדעים מעופפות', en: 'Flying Frogs' },
    level: 2, treasures: 1, levelsGained: 1, undead: false,
    runAwayMod: -1,
    desc: { he: '-1 לזריקת הבריחה.', en: '-1 to Run Away.' },
    badStuff: { he: 'אבד 2 דרגות.', en: 'Lose 2 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 2 },
    art: 'frogs'
  },
  {
    id: 'gazebo', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'ביתן גן', en: 'Gazebo' },
    level: 8, treasures: 2, levelsGained: 1, undead: false,
    noHelp: true,
    desc: { he: 'נלחמים לבד — אסור לקבל עזרה!', en: 'You must face the Gazebo alone. No one may help you.' },
    badStuff: { he: 'אבד 3 דרגות.', en: 'Lose 3 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 3 },
    art: 'gazebo'
  },
  {
    id: 'gelatinous_octahedron', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'שמינייה ג׳לטינית', en: 'Gelatinous Octahedron' },
    level: 2, treasures: 1, levelsGained: 1, undead: false,
    runAwayMod: 1,
    desc: { he: '+1 לזריקת הבריחה.', en: '+1 to Run Away.' },
    badStuff: { he: 'השלך את כל הפריטים הגדולים שלך.', en: 'Drop all your Big items.' },
    badStuffEffect: { type: 'lose_big_items' },
    art: 'octahedron'
  },
  {
    id: 'ghoulfiends', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'שלוש הזוועות', en: 'Ghoulfiends' },
    level: 8, treasures: 2, levelsGained: 1, undead: false,
    levelOnly: true,
    desc: { he: 'פריטים ובונוסים לא עוזרים — נלחמים עם הדרגה בלבד!', en: 'No items or other bonuses help — fight with your Level only!' },
    badStuff: { he: 'הדרגה שלך יורדת לדרגה הנמוכה ביותר במשחק.', en: 'Your Level becomes equal to the lowest-Level player.' },
    badStuffEffect: { type: 'match_lowest_level' },
    art: 'ghoulfiends'
  },
  {
    id: 'harpies', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'הארפיות', en: 'Harpies' },
    level: 4, treasures: 2, levelsGained: 1, undead: false,
    bonusVs: { wizard: 5 },
    desc: { he: '+5 נגד אשפים.', en: '+5 against Wizards.' },
    badStuff: { he: 'אבד 2 דרגות.', en: 'Lose 2 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 2 },
    art: 'harpies'
  },
  {
    id: 'hippogriff', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'היפוגריף', en: 'Hippogriff' },
    level: 16, treasures: 4, levelsGained: 2, undead: false,
    noPursueLevel: 3,
    desc: { he: 'לא רודף אחרי דרגה 3 ומטה.', en: 'Will not pursue anyone of Level 3 or below.' },
    badStuff: { he: 'כל שחקן אחר לוקח ממך קלף אוצר מהשולחן או קלף מהיד.', en: 'Each other player takes 1 Treasure from your table or 1 card from your hand.' },
    badStuffEffect: { type: 'each_player_steals_one' },
    art: 'hippogriff'
  },
  {
    id: 'insurance_salesman', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'סוכן ביטוח', en: 'Insurance Salesman' },
    level: 14, treasures: 4, levelsGained: 1, undead: false,
    bonusesOnly: true,
    desc: { he: 'הדרגה שלך לא נספרת! רק בונוסים מפריטים ומקלפים.', en: 'Your Level does not count! Fight with bonuses only.' },
    badStuff: { he: 'השלך פריטים בשווי 1,000 זהב (או את כולם אם אין).', en: 'Discard Items worth at least 1,000 GP (or all Items if less).' },
    badStuffEffect: { type: 'lose_items_value', value: 1000 },
    art: 'salesman'
  },
  {
    id: 'king_tut', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'תות', en: 'King Tut' },
    level: 16, treasures: 4, levelsGained: 2, undead: true,
    noPursueLevel: 3,
    loseLevelsOnEscape: 2,
    desc: { he: 'אל-מת. לא רודף אחרי דרגה 3 ומטה. מי שמעל דרגה 3 מאבד 2 דרגות גם אם ברח.', en: 'Undead. Will not pursue Level 3 or below. Higher levels lose 2 Levels even if they escape.' },
    badStuff: { he: 'השלך את כל הפריטים ואת כל הקלפים ביד!', en: 'Lose all your Items and all cards in your hand.' },
    badStuffEffect: { type: 'lose_all_items_and_hand' },
    art: 'kingtut'
  },
  {
    id: 'lame_goblin', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'גובלין צולע', en: 'Lame Goblin' },
    level: 1, treasures: 1, levelsGained: 1, undead: false,
    runAwayMod: 1,
    desc: { he: '+1 לזריקת הבריחה.', en: '+1 to Run Away.' },
    badStuff: { he: 'אבד דרגה 1.', en: 'Lose 1 Level.' },
    badStuffEffect: { type: 'lose_levels', levels: 1 },
    art: 'goblin'
  },
  {
    id: 'large_angry_chicken', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'תרנגול גדול וכועס', en: 'Large Angry Chicken' },
    level: 2, treasures: 1, levelsGained: 1, undead: false,
    extraLevelIfFire: true,
    desc: { he: 'אם מביסים אותו עם פריט אש, עולים דרגה נוספת!', en: 'If defeated with Fire or Flame, go up an extra Level!' },
    badStuff: { he: 'ניקור כואב! אבד דרגה 1.', en: 'Very painful pecking. Lose 1 Level.' },
    badStuffEffect: { type: 'lose_levels', levels: 1 },
    art: 'chicken'
  },
  {
    id: 'lawyers', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'עורכי דין', en: 'Lawyers' },
    level: 6, treasures: 3, levelsGained: 1, undead: false,
    noAttackClass: 'thief',
    desc: { he: 'לא תוקפים נוכלים (אדיבות מקצועית).', en: 'Will not attack Thieves (professional courtesy).' },
    badStuff: { he: 'כל שחקן אחר לוקח קלף אחד מהיד שלך (השאר מושלכים אם נגמר).', en: 'Each other player draws 1 card from your hand.' },
    badStuffEffect: { type: 'each_player_takes_hand' },
    art: 'lawyers'
  },
  {
    id: 'leperchaun', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'לפרכון', en: 'Leperchaun' },
    level: 4, treasures: 2, levelsGained: 1, undead: false,
    bonusVs: { elf: 5 },
    desc: { he: '+5 נגד אלפים.', en: '+5 against Elves.' },
    badStuff: { he: 'לוקח ממך 2 פריטים (נבחרים ע"י השחקנים משני צדדיך).', en: 'Takes 2 Items (chosen by the players on either side of you).' },
    badStuffEffect: { type: 'lose_items_count', count: 2 },
    art: 'leprechaun'
  },
  {
    id: 'maul_rat', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'חולדת פטיש', en: 'Maul Rat' },
    level: 1, treasures: 1, levelsGained: 1, undead: false,
    bonusVs: { cleric: 3 },
    desc: { he: '+3 נגד כוהנים.', en: '+3 against Clerics.' },
    badStuff: { he: 'אבד דרגה 1.', en: 'Lose 1 Level.' },
    badStuffEffect: { type: 'lose_levels', levels: 1 },
    art: 'rat'
  },
  {
    id: 'mr_bones', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'מר עצמות', en: 'Mr. Bones' },
    level: 2, treasures: 1, levelsGained: 1, undead: true,
    loseLevelsOnEscape: 1,
    desc: { he: 'אל-מת. מי שנאלץ לברוח מאבד דרגה גם אם הצליח!', en: 'Undead. If you must Run Away, lose 1 Level even if you succeed.' },
    badStuff: { he: 'אבד 2 דרגות.', en: 'Lose 2 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 2 },
    art: 'mrbones'
  },
  {
    id: 'net_troll', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'טרול הפורומים ★', en: 'Net Troll' },
    level: 10, treasures: 3, levelsGained: 1, undead: false,
    desc: { he: 'אין כוחות מיוחדים.', en: 'No special abilities.' },
    badStuff: { he: 'כל שחקן בדרגה הגבוהה ביותר לוקח ממך פריט אחד.', en: 'Each highest-Level player takes 1 Item from you.' },
    badStuffEffect: { type: 'highest_players_steal_item' },
    art: 'nettroll'
  },
  {
    id: 'pit_bull', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'פיטבול', en: 'Pit Bull' },
    level: 2, treasures: 1, levelsGained: 1, undead: false,
    desc: { he: 'אפשר לזרוק לו מוט, מקל או שרביט לבריחה אוטומטית.', en: 'Drop any stick, pole, or wand to escape automatically.' },
    badStuff: { he: 'אבד 2 דרגות.', en: 'Lose 2 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 2 },
    art: 'pitbull'
  },
  {
    id: 'platycore', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'פלטיקור', en: 'Platycore' },
    level: 6, treasures: 2, levelsGained: 1, undead: false,
    bonusVs: { wizard: 6 },
    desc: { he: '+6 נגד אשפים.', en: '+6 against Wizards.' },
    badStuff: { he: 'השלך את כל היד או אבד 2 דרגות.', en: 'Discard your whole hand or lose 2 Levels.' },
    badStuffEffect: { type: 'discard_hand_or_levels', levels: 2 },
    art: 'platycore'
  },
  {
    id: 'plutonium_dragon', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'דרקון הפלוטוניום', en: 'Plutonium Dragon' },
    level: 20, treasures: 5, levelsGained: 2, undead: false,
    noPursueLevel: 5,
    desc: { he: 'לא רודף אחרי דרגה 5 ומטה.', en: 'Will not pursue anyone of Level 5 or below.' },
    badStuff: { he: 'נשרפת ונאכלת! מוות!', en: 'You are roasted and eaten. You are dead.' },
    badStuffEffect: { type: 'death' },
    art: 'dragon'
  },
  {
    id: 'potted_plant', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'עציץ', en: 'Potted Plant' },
    level: 1, treasures: 1, levelsGained: 1, undead: false,
    bonusVs: { elf: -1 },
    autoEscape: true,
    desc: { he: 'אלפים מקבלים אוצר נוסף אם הורגים אותו לבד (בריחה אוטומטית).', en: 'Auto-escape. Elves draw an extra Treasure if they defeat it alone.' },
    badStuff: { he: 'אין! הבריחה ממנו תמיד מצליחה.', en: 'None. Escape is automatic.' },
    badStuffEffect: { type: 'none' },
    art: 'plant'
  },
  {
    id: 'pukachu', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'פוכאצ׳ו', en: 'Pukachu' },
    level: 6, treasures: 2, levelsGained: 1, undead: false,
    extraLevelIfLevelOnlySolo: true,
    desc: { he: 'מי שמנצח אותו לבד ובלי בונוסים עולה דרגה נוספת!', en: 'Gain an extra Level if you defeat it without help or bonuses.' },
    badStuff: { he: 'השלך את כל הקלפים ביד.', en: 'Discard your entire hand.' },
    badStuffEffect: { type: 'discard_hand' },
    art: 'pukachu'
  },
  {
    id: 'shrieking_geek', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'חנון צורח', en: 'Shrieking Geek' },
    level: 6, treasures: 2, levelsGained: 1, undead: false,
    bonusVs: { warrior: 6 },
    desc: { he: '+6 נגד לוחמים.', en: '+6 against Warriors.' },
    badStuff: { he: 'הופך לאדם רגיל: השלך את קלפי הגזע והמקצוע.', en: 'Become a normal, boring Human: discard any Race and Class cards.' },
    badStuffEffect: { type: 'lose_race_and_class' },
    art: 'geek'
  },
  {
    id: 'snails_on_speed', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'חלזונות מהירים', en: 'Snails on Speed' },
    level: 4, treasures: 2, levelsGained: 1, undead: false,
    runAwayMod: -2,
    desc: { he: '-2 לזריקת הבריחה.', en: '-2 to Run Away.' },
    badStuff: { he: 'הטל קובייה ואבד פריטים או קלפים מהיד כמספר שיצא.', en: 'Roll a die and lose that many Items or cards from your hand.' },
    badStuffEffect: { type: 'lose_roll_cards_or_items' },
    art: 'snails'
  },
  {
    id: 'squidzilla', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'דיונוזילה', en: 'Squidzilla' },
    level: 18, treasures: 4, levelsGained: 2, undead: false,
    noPursueLevel: 4,
    noPursueExcept: 'elf',
    bonusVs: { elf: 4 },
    desc: { he: 'לא רודף אחרי דרגה 4 ומטה (חוץ מאלפים). +4 נגד אלפים.', en: 'Will not pursue Level 4 or below, except Elves. +4 against Elves.' },
    badStuff: { he: 'נתפסת, נמחצת ונבלעת. מוות!', en: 'Grabbed, slimed, crushed, and gobbled. You are dead!' },
    badStuffEffect: { type: 'death' },
    art: 'squidzilla'
  },
  {
    id: 'stoned_golem', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'גולם אבן מסטול', en: 'Stoned Golem' },
    level: 14, treasures: 4, levelsGained: 1, undead: false,
    canIgnoreExcept: 'halfling',
    desc: { he: 'אפשר להתעלם ממנו (מסיים את התור בלי לבזוז; בני מחצית חייבים להילחם!).', en: 'You may ignore it (ends turn, no Loot the Room; Halflings must fight!).' },
    badStuff: { he: 'מועך אותך! מוות!', en: 'He squashes you. You are dead.' },
    badStuffEffect: { type: 'death' },
    art: 'golem'
  },
  {
    id: 'tongue_demon', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'שד הלשון', en: 'Tongue Demon' },
    level: 12, treasures: 3, levelsGained: 1, undead: false,
    bonusVs: { cleric: 4 },
    mustDiscardItemBeforeCombat: true,
    desc: { he: '+4 נגד כוהנים. לפני הקרב השלך פריט אחד לבחירתך.', en: '+4 against Clerics. Must discard 1 Item before combat.' },
    badStuff: { he: 'אבד 2 דרגות (אלפים מאבדים 3).', en: 'Lose 2 Levels (Elves lose 3).' },
    badStuffEffect: { type: 'lose_levels', levels: 2, elfLevels: 3 },
    art: 'tonguedemon'
  },
  {
    id: 'undead_horse', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'סוס מת', en: 'Undead Horse' },
    level: 4, treasures: 2, levelsGained: 1, undead: true,
    bonusVs: { dwarf: 5 },
    desc: { he: 'אל-מת. +5 נגד גמדים.', en: 'Undead. +5 against Dwarves.' },
    badStuff: { he: 'אבד 2 דרגות.', en: 'Lose 2 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 2 },
    art: 'undeadhorse'
  },
  {
    id: 'unspeakable_horror', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'הזוועה שאין לתאר', en: 'Unspeakably Awful Indescribable Horror' },
    level: 14, treasures: 4, levelsGained: 1, undead: false,
    bonusVs: { warrior: 4 },
    desc: { he: '+4 נגד לוחמים.', en: '+4 against Warriors.' },
    badStuff: { he: 'מוות! (אשף רק מאבד את קלף האשף).', en: 'Death! (A Wizard only loses the Wizard Class).' },
    badStuffEffect: { type: 'death_unless_wizard' },
    art: 'horror'
  },
  {
    id: 'wannabe_vampire', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'ערפד מתיימר', en: 'Wannabe Vampire' },
    level: 12, treasures: 3, levelsGained: 1, undead: false,
    clericCanBanish: true,
    desc: { he: 'כוהן יכול לגרש אותו ולקחת את האוצר בלי דרגה.', en: 'A Cleric may banish him and take his Treasure without gaining a Level.' },
    badStuff: { he: 'אבד 3 דרגות.', en: 'Lose 3 Levels.' },
    badStuffEffect: { type: 'lose_levels', levels: 3 },
    art: 'vampire'
  },
  {
    id: 'wight_brothers', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.MONSTER,
    name: { he: 'האחים העצמות', en: 'Wight Brothers' },
    level: 16, treasures: 4, levelsGained: 2, undead: true,
    noPursueLevel: 3,
    loseLevelsOnEscape: 2,
    desc: { he: 'אל-מת. לא רודפים אחרי דרגה 3 ומטה. גבוהים מ-3 מאבדים 2 דרגות גם בבריחה.', en: 'Undead. Will not pursue Level 3 or below. Higher levels lose 2 Levels even on escape.' },
    badStuff: { he: 'חוזרים לדרגה 1!', en: 'Reduced to Level 1!' },
    badStuffEffect: { type: 'reset_level_1' },
    art: 'wight'
  },

  // ================= MONSTER ENHANCERS & DOOR ACTIONS (17 Door cards) =================
  {
    id: 'ancient', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ENHANCER,
    name: { he: 'קדמון', en: 'Ancient' },
    monsterBonus: 10, treasureBonus: 2,
    desc: { he: '+10 לעוצמת המפלצת ו-2 אוצרות נוספים.', en: '+10 to Monster. +2 Treasures.' },
    art: 'enhancer_plus'
  },
  {
    id: 'baby', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ENHANCER,
    name: { he: 'תינוק', en: 'Baby' },
    monsterBonus: -5, treasureBonus: -1,
    desc: { he: '-5 לעוצמת המפלצת ואוצר 1 פחות (לפחות 1).', en: '-5 to Monster. -1 Treasure (min 1).' },
    art: 'enhancer_minus'
  },
  {
    id: 'enraged', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ENHANCER,
    name: { he: 'מרוגז ★', en: 'Enraged' },
    monsterBonus: 5, treasureBonus: 1,
    desc: { he: '+5 לעוצמת המפלצת ואוצר 1 נוסף.', en: '+5 to Monster. +1 Treasure.' },
    art: 'enhancer_plus'
  },
  {
    id: 'humongous', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ENHANCER,
    name: { he: 'ענקי', en: 'Humongous' },
    monsterBonus: 10, treasureBonus: 2,
    desc: { he: '+10 לעוצמת המפלצת ו-2 אוצרות נוספים.', en: '+10 to Monster. +2 Treasures.' },
    art: 'enhancer_plus'
  },
  {
    id: 'intelligent', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ENHANCER,
    name: { he: 'נבון', en: 'Intelligent' },
    monsterBonus: 5, treasureBonus: 1,
    desc: { he: '+5 לעוצמת המפלצת ואוצר 1 נוסף.', en: '+5 to Monster. +1 Treasure.' },
    art: 'enhancer_plus'
  },
  {
    id: 'mate', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ENHANCER,
    name: { he: 'בן זוג', en: 'Mate' },
    isMate: true,
    desc: { he: 'מוסיף למפלצת בן זוג זהה (כולל כל המשפרים והאוצרות)!', en: 'Adds an identical Mate (doubles monster strength, enhancers, and rewards)!' },
    art: 'mate'
  },
  {
    id: 'wandering_monster', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.ACTION,
    actionType: 'wandering_monster',
    name: { he: 'מפלצת משוטטת ★', en: 'Wandering Monster' },
    desc: { he: 'צרף מפלצת מהיד לקרב של כל שחקן!', en: 'Play a Monster from your hand to join any combat!' },
    art: 'wandering'
  },
  {
    id: 'illusion', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ACTION,
    actionType: 'illusion',
    name: { he: 'אשליה', en: 'Illusion' },
    desc: { he: 'השלך מפלצת מהקרב והחלף אותה במפלצת מהיד.', en: 'Discard one Monster in combat and replace it with one from your hand.' },
    art: 'illusion'
  },
  {
    id: 'out_to_lunch', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ACTION,
    actionType: 'out_to_lunch',
    name: { he: 'יצאו לארוחה', en: 'Out to Lunch' },
    desc: { he: 'כל המפלצות נעלמות. הלוחם שולף 2 אוצרות בלי דרגה.', en: 'All Monsters leave. Player draws 2 Treasures, no Level.' },
    art: 'lunch'
  },
  {
    id: 'cheat', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ACTION,
    actionType: 'cheat',
    name: { he: 'רמאות!', en: 'Cheat!' },
    desc: { he: 'הצמד לפריט כדי להשתמש בו למרות כל הגבלה (גזע, מקצוע, ידיים, גדול).', en: 'Attach to an Item to use it regardless of any restrictions.' },
    art: 'cheat'
  },
  {
    id: 'divine_intervention', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ACTION,
    actionType: 'divine_intervention',
    name: { he: 'התערבות אלוהית', en: 'Divine Intervention' },
    desc: { he: 'מופעל מיד! כל הכוהנים עולים דרגה (כולל דרגה 10 לניצחון!).', en: 'Played immediately! All Clerics go up a Level (can be the winning Level 10!).' },
    art: 'divine'
  },
  {
    id: 'help_me_out_here', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.ACTION,
    actionType: 'help_me_out_here',
    name: { he: 'תעזרו לי כאן!', en: 'Help Me Out Here!' },
    desc: { he: 'בקרב: קח פריט אחד משולחן של שחקן אחר כדי לנצח!', en: 'In combat: Take 1 Item from another player\'s table if it helps you win!' },
    art: 'helpme'
  },
  {
    id: 'half_breed', count: 2, deck: DECKS.DOOR, type: CARD_TYPES.BOOSTER,
    boosterType: 'race',
    name: { he: 'למחצה ★', en: 'Half-Breed' },
    desc: { he: 'מאפשר 2 גזעים, או גזע 1 עם כל היתרונות ובלי חסרונות.', en: 'Have 2 Races, or 1 Race with all advantages and no disadvantages.' },
    art: 'halfbreed'
  },
  {
    id: 'super_munchkin', count: 2, deck: DECKS.DOOR, type: CARD_TYPES.BOOSTER,
    boosterType: 'class',
    name: { he: 'סופר מנצ׳קין ★', en: 'Super Munchkin' },
    desc: { he: 'מאפשר 2 מקצועות, או מקצוע 1 עם כל היתרונות ובלי חסרונות.', en: 'Have 2 Classes, or 1 Class with all advantages and no disadvantages.' },
    art: 'supermunchkin'
  },

  // ================= CURSES (19 Door cards) =================
  {
    id: 'curse_change_class', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'change_class',
    name: { he: 'קללה! החלפת מקצוע', en: 'Curse! Change Class' },
    desc: { he: 'החלף מקצוע למקצוע הראשון בערימת הזריקה (או אבד מקצוע).', en: 'Replace your Class with the first Class in discards (or lose it).' },
    art: 'curse'
  },
  {
    id: 'curse_change_race', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'change_race',
    name: { he: 'קללה! החלפת גזע', en: 'Curse! Change Race' },
    desc: { he: 'החלף גזע לגזע הראשון בערימת הזריקה (או חזור לאדם).', en: 'Replace your Race with the first Race in discards (or become Human).' },
    art: 'curse'
  },
  {
    id: 'curse_change_sex', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'change_sex',
    name: { he: 'קללה! החלפת מין', en: 'Curse! Change Sex' },
    desc: { he: 'מין הדמות שלך מתחלף! (-5 בקרב הבא אופציונלי בהחלפה).', en: 'Your character changes sex!' },
    art: 'curse'
  },
  {
    id: 'curse_chicken_on_head', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'chicken_on_head', persistent: true,
    name: { he: 'קללה! תרנגול על הראש', en: 'Curse! Chicken on Your Head' },
    desc: { he: '-1 לכל זריקת קובייה! נעלם רק אם מאבדים כובע.', en: '-1 to all die rolls! Goes away only if you lose Headgear.' },
    art: 'curse_chicken'
  },
  {
    id: 'curse_duck_of_doom', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_levels', levels: 2,
    name: { he: 'קללה! ברווז האבדון', en: 'Curse! Duck of Doom' },
    desc: { he: 'היית צריך לדעת לא להרים ברווז במבוך. אבד 2 דרגות!', en: 'You should know better than to pick up a duck in a dungeon. Lose 2 Levels.' },
    art: 'curse_duck'
  },
  {
    id: 'curse_income_tax', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'income_tax',
    name: { he: 'קללה! מס הכנסה', en: 'Curse! Income Tax' },
    desc: { he: 'הקורבן משליך פריט; כל שחקן אחר משליך פריטים בשווי זהה לפחות (או הכול + דרגה).', en: 'Discard 1 Item; every other player must discard Items of at least equal value (or all + 1 Level).' },
    art: 'curse'
  },
  {
    id: 'curse_lose_big_item', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_big_item',
    name: { he: 'קללה! איבוד פריט גדול', en: 'Curse! Lose 1 Big Item' },
    desc: { he: 'השלך פריט גדול אחד.', en: 'Choose 1 Big Item to discard.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_level', count: 2, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_levels', levels: 1,
    name: { he: 'קללה! איבוד דרגה', en: 'Curse! Lose 1 Level' },
    desc: { he: 'אבד דרגה 1.', en: 'Lose 1 Level.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_small_item', count: 2, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_small_item',
    name: { he: 'קללה! איבוד פריט קטן', en: 'Curse! Lose 1 Small Item' },
    desc: { he: 'השלך פריט קטן אחד לבחירתך.', en: 'Choose 1 Small Item to discard.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_armor', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_slot', slot: 'armor',
    name: { he: 'קללה! איבוד השריון', en: 'Curse! Lose the Armor You Are Wearing' },
    desc: { he: 'השלך את השריון שלובשים.', en: 'Discard the Armor you are wearing.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_footgear', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_slot', slot: 'footgear',
    name: { he: 'קללה! איבוד הנעליים', en: 'Curse! Lose the Footgear You Are Wearing' },
    desc: { he: 'השלך את הנעליים שלובשים.', en: 'Discard the Footgear you are wearing.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_headgear', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_slot', slot: 'headgear',
    name: { he: 'קללה! איבוד הכובע', en: 'Curse! Lose the Headgear You Are Wearing' },
    desc: { he: 'השלך את הכובע שלובשים.', en: 'Discard the Headgear you are wearing.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_two_cards', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_two_cards',
    name: { he: 'קללה! איבוד שני קלפים', en: 'Curse! Lose Two Cards' },
    desc: { he: 'אבד 2 קלפים מהיד שלך.', en: 'Lose 2 cards from your hand.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_class', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_class',
    name: { he: 'קללה! איבוד מקצוע', en: 'Curse! Lose Your Class' },
    desc: { he: 'השלך את קלף המקצוע שלך.', en: 'Discard your Class card.' },
    art: 'curse'
  },
  {
    id: 'curse_lose_race', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_race',
    name: { he: 'קללה! איבוד גזע', en: 'Curse! Lose Your Race' },
    desc: { he: 'השלך את קלף הגזע וחזור להיות אדם.', en: 'Discard your Race card and become Human.' },
    art: 'curse'
  },
  {
    id: 'curse_malign_mirror', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'malign_mirror', persistent: true,
    name: { he: 'קללה! מראה זדונית', en: 'Curse! Malign Mirror' },
    desc: { he: 'בקרב הבא בלבד, בונוסים מפריטים (חוץ משריון) לא נספרים!', en: 'In your next combat only, Items (except Armor) give no bonus!' },
    art: 'curse_mirror'
  },
  {
    id: 'curse_truly_obnoxious', count: 1, deck: DECKS.DOOR, type: CARD_TYPES.CURSE,
    curseEffect: 'lose_biggest_item',
    name: { he: 'קללה מעצבנת באמת!', en: 'Truly Obnoxious Curse!' },
    desc: { he: 'השלך את הפריט שנותן לך את הבונוס הגבוה ביותר!', en: 'Lose the Item that gives you the biggest bonus!' },
    art: 'curse'
  },

  // ================= CLASSES (12 Door cards: 3 each) =================
  {
    id: 'warrior', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.CLASS, classId: 'warrior',
    name: { he: 'לוחם', en: 'Warrior' },
    desc: { he: 'מנצח בשוויון! זעם: השלך עד 3 קלפים ל-+1 כל אחד בקרב.', en: 'Wins ties in combat! Berserk: discard up to 3 cards for +1 each.' },
    art: 'warrior'
  },
  {
    id: 'wizard', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.CLASS, classId: 'wizard',
    name: { he: 'אשף', en: 'Wizard' },
    desc: { he: 'כישוף בריחה: השלך עד 3 קלפים ל-+1 לבריחה. כישוף קסם: השלך כל היד (3+) להעלמת מפלצת ולקיחת אוצרה.', en: 'Flight: discard up to 3 for +1 Run Away. Charm: discard whole hand (3+) to take Monster\'s treasure, no Level.' },
    art: 'wizard'
  },
  {
    id: 'thief', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.CLASS, classId: 'thief',
    name: { he: 'נוכל', en: 'Thief' },
    desc: { he: 'דקירה בגב: השלך קלף ל--2 לשחקן בקרב. גניבה: השלך קלף, הטל 4+ לגנוב פריט קטן (אחרת -1 דרגה).', en: 'Backstab: discard 1 for -2 to a player. Theft: discard 1, roll 4+ to steal Small item (else -1 Level).' },
    art: 'thief'
  },
  {
    id: 'cleric', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.CLASS, classId: 'cleric',
    name: { he: 'כוהן', en: 'Cleric' },
    desc: { he: 'תחייה: שלוף מערימת הזריקה (השלך 1). גירוש: מול אל-מתים השלך עד 3 קלפים ל-+3 כל אחד.', en: 'Resurrection: draw from discards (discard 1). Turning: discard up to 3 vs Undead for +3 each.' },
    art: 'cleric'
  },

  // ================= RACES (9 Door cards: 3 each) =================
  {
    id: 'elf', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.RACE, raceId: 'elf',
    name: { he: 'אלף', en: 'Elf' },
    desc: { he: '+1 לזריקת הבריחה. עולה דרגה על כל מפלצת שעזרת להרוג.', en: '+1 to Run Away. Go up 1 Level for every Monster you help kill.' },
    art: 'elf'
  },
  {
    id: 'dwarf', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.RACE, raceId: 'dwarf',
    name: { he: 'גמד', en: 'Dwarf' },
    desc: { he: 'נושא כמה פריטים גדולים שרוצה. מותר 6 קלפים ביד.', en: 'Carry any number of Big items. Hand limit is 6 cards.' },
    art: 'dwarf'
  },
  {
    id: 'halfling', count: 3, deck: DECKS.DOOR, type: CARD_TYPES.RACE, raceId: 'halfling',
    name: { he: 'בן מחצית', en: 'Halfling' },
    desc: { he: 'מוכר פריט אחד בתור במחיר כפול. הטל בריחה שוב בהשלכת קלף.', en: 'Sell 1 Item per turn at double price. Discard 1 to reroll failed Run Away.' },
    art: 'halfling'
  },

  // ================= ITEMS (38 Treasure cards) =================
  {
    id: 'bad_ass_bandanna', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'בנדנה קשוחה', en: 'Bad-Ass Bandanna' },
    bonus: 3, slot: 'headgear', big: false, value: 400, restrict: { race: 'human' },
    desc: { he: '+3. כובע. בני אדם בלבד. 400 זהב.', en: '+3. Headgear. Human only. 400 GP.' },
    art: 'headgear'
  },
  {
    id: 'boots_of_butt_kicking', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מגפיים של בעיטה בתחת ★', en: 'Boots of Butt-Kicking' },
    bonus: 2, slot: 'footgear', big: false, value: 400,
    desc: { he: '+2. נעליים. 400 זהב.', en: '+2. Footgear. 400 GP.' },
    art: 'footgear'
  },
  {
    id: 'boots_of_running_really_fast', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מגפי ריצה מהירה', en: 'Boots of Running Really Fast' },
    bonus: 0, runAwayBonus: 2, slot: 'footgear', big: false, value: 400,
    desc: { he: '+2 לזריקת בריחה. נעליים. 400 זהב.', en: '+2 to Run Away. Footgear. 400 GP.' },
    art: 'footgear'
  },
  {
    id: 'bow_with_ribbons', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'קשת עם סרטים', en: 'Bow with Ribbons' },
    bonus: 4, slot: 'hand2', big: false, value: 800, restrict: { race: 'elf' },
    desc: { he: '+4. שתי ידיים. אלפים בלבד. 800 זהב.', en: '+4. 2 Hands. Elf only. 800 GP.' },
    art: 'weapon'
  },
  {
    id: 'broad_sword', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'חרב רחבה', en: 'Broad Sword' },
    bonus: 3, slot: 'hand1', big: false, value: 400, restrict: { sex: 'female' },
    desc: { he: '+3. יד אחת. נשים בלבד. 400 זהב.', en: '+3. 1 Hand. Female only. 400 GP.' },
    art: 'sword'
  },
  {
    id: 'buckler_of_swashing', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מגן קטן של התפרעות', en: 'Buckler of Swashing' },
    bonus: 2, slot: 'hand1', big: false, value: 400,
    desc: { he: '+2. יד אחת. 400 זהב.', en: '+2. 1 Hand. 400 GP.' },
    art: 'shield'
  },
  {
    id: 'chainsaw', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מסור חשמלי של ביתור איברים ★', en: 'Chainsaw of Bloody Dismemberment' },
    bonus: 3, slot: 'hand2', big: true, value: 600,
    desc: { he: '+3. שתי ידיים. גדול. 600 זהב.', en: '+3. 2 Hands. Big. 600 GP.' },
    art: 'weapon'
  },
  {
    id: 'cheese_grater', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מגרדת גבינה של שלום', en: 'Cheese Grater of Peace' },
    bonus: 3, slot: 'hand1', big: false, value: 400, restrict: { class: 'cleric' },
    desc: { he: '+3. יד אחת. כוהנים בלבד. 400 זהב.', en: '+3. 1 Hand. Cleric only. 400 GP.' },
    art: 'weapon'
  },
  {
    id: 'cloak_of_obscurity', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'גלימת העלמות', en: 'Cloak of Obscurity' },
    bonus: 4, slot: 'none', big: false, value: 600, restrict: { class: 'thief' },
    desc: { he: '+4. ללא חלק גוף. נוכלים בלבד. 600 זהב.', en: '+4. No slot. Thief only. 600 GP.' },
    art: 'armor'
  },
  {
    id: 'dagger_of_treachery', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'פגיון בגידה', en: 'Dagger of Treachery' },
    bonus: 3, slot: 'hand1', big: false, value: 400, restrict: { class: 'thief' },
    desc: { he: '+3. יד אחת. נוכלים בלבד. 400 זהב.', en: '+3. 1 Hand. Thief only. 400 GP.' },
    art: 'sword'
  },
  {
    id: 'eleven_foot_pole', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מוט באורך 11 רגל', en: 'Eleven-Foot Pole' },
    bonus: 1, slot: 'hand2', big: false, value: 200, isStick: true,
    desc: { he: '+1. שתי ידיים. 200 זהב.', en: '+1. 2 Hands. 200 GP.' },
    art: 'weapon'
  },
  {
    id: 'flaming_armor', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'השריון הבוער ★', en: 'Flaming Armor' },
    bonus: 2, slot: 'armor', big: false, value: 400, isFire: true,
    desc: { he: '+2. שריון. פריט אש. 400 זהב.', en: '+2. Armor. Fire/Flame. 400 GP.' },
    art: 'armor'
  },
  {
    id: 'gentlemans_club', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'אלה של ג׳נטלמן', en: 'Gentleman\'s Club' },
    bonus: 3, slot: 'hand1', big: false, value: 400, restrict: { sex: 'male' },
    desc: { he: '+3. יד אחת. גברים בלבד. 400 זהב.', en: '+3. 1 Hand. Male only. 400 GP.' },
    art: 'weapon'
  },
  {
    id: 'hammer_of_kneecapping', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'פטיש שבירת ברכיים', en: 'Hammer of Kneecapping' },
    bonus: 4, slot: 'hand1', big: false, value: 600, restrict: { race: 'dwarf' },
    desc: { he: '+4. יד אחת. גמדים בלבד. 600 זהב.', en: '+4. 1 Hand. Dwarf only. 600 GP.' },
    art: 'weapon'
  },
  {
    id: 'helm_of_courage', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'קסדת אומץ', en: 'Helm of Courage' },
    bonus: 1, slot: 'headgear', big: false, value: 200,
    desc: { he: '+1. כובע. 200 זהב.', en: '+1. Headgear. 200 GP.' },
    art: 'headgear'
  },
  {
    id: 'horny_helmet', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'קסדה עם קרניים', en: 'Horny Helmet' },
    bonus: 1, elfBonus: 3, slot: 'headgear', big: false, value: 600,
    desc: { he: '+1 (+3 לאלפים). כובע. 600 זהב.', en: '+1 (+3 for Elves). Headgear. 600 GP.' },
    art: 'headgear'
  },
  {
    id: 'huge_rock', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'סלע ענק', en: 'Huge Rock' },
    bonus: 3, slot: 'none', big: true, value: 0,
    desc: { he: '+3. פריט גדול. ללא ערך.', en: '+3. Big. No Value.' },
    art: 'rock'
  },
  {
    id: 'kneepads_of_allure', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מגיני ברכיים של פיתוי ★', en: 'Kneepads of Allure' },
    bonus: 0, slot: 'none', big: false, value: 600, restrict: { notClass: 'cleric' },
    compelHelp: true,
    desc: { he: 'לא לכוהנים. כופה על שחקן בדרגה גבוהה יותר לעזור לך בחינם (לא לדרגה 10). 600 זהב.', en: 'Not usable by Clerics. Compels higher-Level player to help for free (not for Level 10). 600 GP.' },
    art: 'armor'
  },
  {
    id: 'leather_armor', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'שריון עור', en: 'Leather Armor' },
    bonus: 1, slot: 'armor', big: false, value: 200,
    desc: { he: '+1. שריון. 200 זהב.', en: '+1. Armor. 200 GP.' },
    art: 'armor'
  },
  {
    id: 'mace_of_sharpness', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'אלה חדה', en: 'Mace of Sharpness' },
    bonus: 4, slot: 'hand1', big: false, value: 600, restrict: { class: 'cleric' },
    desc: { he: '+4. יד אחת. כוהנים בלבד. 600 זהב.', en: '+4. 1 Hand. Cleric only. 600 GP.' },
    art: 'weapon'
  },
  {
    id: 'mithril_armor', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'שריון מיתריל', en: 'Mithril Armor' },
    bonus: 3, slot: 'armor', big: true, value: 600, restrict: { notClass: 'wizard' },
    desc: { he: '+3. שריון, גדול. לא לאשפים. 600 זהב.', en: '+3. Armor, Big. Not usable by Wizards. 600 GP.' },
    art: 'armor'
  },
  {
    id: 'pantyhose_giant_strength', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'גרבונים של כוח ענק', en: 'Pantyhose of Giant Strength' },
    bonus: 3, slot: 'none', big: false, value: 600, restrict: { notClass: 'warrior' },
    desc: { he: '+3. לא ללוחמים. 600 זהב.', en: '+3. Not usable by Warriors. 600 GP.' },
    art: 'armor'
  },
  {
    id: 'pointy_hat_of_power', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'כובע מחודד של עוצמה', en: 'Pointy Hat of Power' },
    bonus: 3, slot: 'headgear', big: false, value: 400, restrict: { class: 'wizard' },
    desc: { he: '+3. כובע. אשפים בלבד. 400 זהב.', en: '+3. Headgear. Wizard only. 400 GP.' },
    art: 'headgear'
  },
  {
    id: 'rapier_of_unfairness', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'רפיר חוסר הגינות', en: 'Rapier of Unfairness' },
    bonus: 3, slot: 'hand1', big: false, value: 600, restrict: { race: 'elf' },
    desc: { he: '+3. יד אחת. אלפים בלבד. 600 זהב.', en: '+3. 1 Hand. Elf only. 600 GP.' },
    art: 'sword'
  },
  {
    id: 'rat_on_a_stick', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'חולדה על מקל', en: 'Rat on a Stick' },
    bonus: 1, slot: 'hand1', big: false, value: 0, isStick: true, autoEscapeMaxLevel: 8,
    desc: { he: '+1. יד אחת. ניתן להשליך לבריחה אוטומטית ממפלצת עד דרגה 8. ללא ערך.', en: '+1. 1 Hand. Discard to escape any Monster Level 8 or below. No Value.' },
    art: 'ratstick'
  },
  {
    id: 'really_impressive_title', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'תואר מרשים מאוד', en: 'Really Impressive Title' },
    bonus: 3, slot: 'none', big: false, value: 0,
    desc: { he: '+3. ללא חלק גוף. ללא ערך.', en: '+3. No slot.' },
    art: 'title'
  },
  {
    id: 'sandals_of_protection', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'סנדלי הגנה', en: 'Sandals of Protection' },
    bonus: 0, slot: 'footgear', big: false, value: 700, blocksDoorCurse: true,
    desc: { he: 'מבטל קללה שנשלפה בפתיחת דלת! נעליים. 700 זהב.', en: 'Curses drawn when kicking down a door have no effect! Footgear. 700 GP.' },
    art: 'footgear'
  },
  {
    id: 'shield_of_ubiquity', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מגן נוכחות בכל מקום', en: 'Shield of Ubiquity' },
    bonus: 4, slot: 'hand1', big: true, value: 600, restrict: { class: 'warrior' },
    desc: { he: '+4. יד אחת, גדול. לוחמים בלבד. 600 זהב.', en: '+4. 1 Hand, Big. Warrior only. 600 GP.' },
    art: 'shield'
  },
  {
    id: 'short_wide_armor', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'שריון קצר ורחב', en: 'Short Wide Armor' },
    bonus: 3, slot: 'armor', big: false, value: 400, restrict: { race: 'dwarf' },
    desc: { he: '+3. שריון. גמדים בלבד. 400 זהב.', en: '+3. Armor. Dwarf only. 400 GP.' },
    art: 'armor'
  },
  {
    id: 'singing_dancing_sword', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'חרב שרה ורוקדת', en: 'Singing & Dancing Sword' },
    bonus: 2, slot: 'none', big: false, value: 400, restrict: { notClass: 'thief' },
    desc: { he: '+2. לא תופס יד! לא לנוכלים. 400 זהב.', en: '+2. Uses no hands! Not usable by Thieves. 400 GP.' },
    art: 'sword'
  },
  {
    id: 'slimy_armor', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'שריון רירי', en: 'Slimy Armor' },
    bonus: 1, slot: 'armor', big: false, value: 200,
    desc: { he: '+1. שריון. 200 זהב.', en: '+1. Armor. 200 GP.' },
    art: 'armor'
  },
  {
    id: 'sneaky_bastard_sword', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'חרב ערמומית', en: 'Sneaky Bastard Sword' },
    bonus: 2, slot: 'hand1', big: false, value: 400,
    desc: { he: '+2. יד אחת. 400 זהב.', en: '+2. 1 Hand. 400 GP.' },
    art: 'sword'
  },
  {
    id: 'spiky_knees', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'ברכיים דוקרניות', en: 'Spiky Knees' },
    bonus: 1, slot: 'none', big: false, value: 200,
    desc: { he: '+1. ללא חלק גוף. 200 זהב.', en: '+1. No slot. 200 GP.' },
    art: 'armor'
  },
  {
    id: 'staff_of_napalm', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'מטה קטיושות ★', en: 'Staff of Napalm' },
    bonus: 5, slot: 'hand1', big: false, value: 800, restrict: { class: 'wizard' }, isFire: true,
    desc: { he: '+5. יד אחת. אשפים בלבד. פריט אש. 800 זהב.', en: '+5. 1 Hand. Wizard only. Fire/Flame. 800 GP.' },
    art: 'staff'
  },
  {
    id: 'stepladder', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'סולם קטן', en: 'Stepladder' },
    bonus: 3, slot: 'none', big: true, value: 400, restrict: { race: 'halfling' },
    desc: { he: '+3. גדול. בני מחצית בלבד. 400 זהב.', en: '+3. Big. Halfling only. 400 GP.' },
    art: 'ladder'
  },
  {
    id: 'swiss_army_polearm', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'חנית צבאית שוויצרית', en: 'Swiss Army Polearm' },
    bonus: 4, slot: 'hand2', big: true, value: 600, restrict: { race: 'human' },
    desc: { he: '+4. שתי ידיים, גדול. בני אדם בלבד. 600 זהב.', en: '+4. 2 Hands, Big. Human only. 600 GP.' },
    art: 'weapon'
  },
  {
    id: 'tuba_of_charm', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ITEM,
    name: { he: 'טובה של קסם', en: 'Tuba of Charm' },
    bonus: 0, runAwayBonus: 3, treasureOnEscape: 1, slot: 'hand1', big: true, value: 300,
    desc: { he: '+3 לבריחה. אם ברחת, שלוף אוצר 1 הפוך. יד אחת, גדול. 300 זהב.', en: '+3 to Run Away. Draw 1 face-down Treasure if you escape. 1 Hand, Big. 300 GP.' },
    art: 'tuba'
  },
  {
    id: 'wand_of_dowsing', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'wand_of_dowsing', value: 200, isStick: true,
    name: { he: 'שרביט גילוי', en: 'Wand of Dowsing' },
    desc: { he: 'שימוש חד-פעמי: בחר כל קלף מערימת הזריקה וקח ליד. 200 זהב.', en: 'Usable once only: Go through discards to take any 1 card. 200 GP.' },
    art: 'wand'
  },

  // ================= ONE-SHOTS (22 Treasure cards: 20 types, Ring x2) =================
  {
    id: 'potion_of_confusion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 3, value: 100,
    name: { he: 'שיקוי בלבול', en: 'Cotion of Ponfusion' },
    desc: { he: '+3 לצד אחד בקרב. 100 זהב.', en: '+3 to either side in combat. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'doppleganger', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'doppleganger', value: 300,
    name: { he: 'הכפיל', en: 'Doppleganger' },
    desc: { he: 'מכפיל את עוצמתך בקרב (כשאתה נלחם לבד). 300 זהב.', en: 'Doubles your combat strength (solo combat only). 300 GP.' },
    art: 'dopple'
  },
  {
    id: 'electric_acid_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 5, value: 200,
    name: { he: 'שיקוי חומצה אלקטרי רדיואקטיבי', en: 'Electric Radioactive Acid Potion' },
    desc: { he: '+5 לצד אחד בקרב. 200 זהב.', en: '+5 to either side in combat. 200 GP.' },
    art: 'potion'
  },
  {
    id: 'flaming_poison_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 3, isFire: true, value: 100,
    name: { he: 'שיקוי רעל בוער', en: 'Flaming Poison Potion' },
    desc: { he: '+3 לצד אחד בקרב. פריט אש. 100 זהב.', en: '+3 to either side. Fire/Flame. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'flask_of_glue', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'flask_of_glue', value: 100,
    name: { he: 'בקבוק דבק', en: 'Flask of Glue' },
    desc: { he: 'כופה על שחקן שהצליח לברוח לזרוק קובייה שוב. 100 זהב.', en: 'Forces a player who escaped to roll Run Away again. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'freezing_explosive_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 3, value: 100,
    name: { he: 'שיקוי מתפוצץ וקפוא', en: 'Freezing Explosive Potion' },
    desc: { he: '+3 לצד אחד בקרב. 100 זהב.', en: '+3 to either side in combat. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'friendship_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'friendship_potion', value: 200,
    name: { he: 'שיקוי ידידות', en: 'Friendship Potion' },
    desc: { he: 'משליך את כל המפלצות מהקרב בלי אוצר ודרגה; מותר לבזוז החדר. 200 זהב.', en: 'Discards all Monsters (no Treasure/Level); player may Loot the Room. 200 GP.' },
    art: 'potion'
  },
  {
    id: 'instant_wall', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'auto_escape', value: 300,
    name: { he: 'חומה מיידית', en: 'Instant Wall' },
    desc: { he: 'בריחה אוטומטית מכל קרב! 300 זהב.', en: 'Automatic escape from any combat! 300 GP.' },
    art: 'wall'
  },
  {
    id: 'invisibility_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'auto_escape', value: 200,
    name: { he: 'שיקוי היעלמות', en: 'Invisibility Potion' },
    desc: { he: 'בריחה אוטומטית גם אחרי שנכשלת זריקה! 200 זהב.', en: 'Automatic escape even after a failed Run Away roll! 200 GP.' },
    art: 'potion'
  },
  {
    id: 'loaded_die', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'loaded_die', value: 300,
    name: { he: 'קובייה מזויפת', en: 'Loaded Die' },
    desc: { he: 'שנה תוצאת קובייה לכל מספר שתבחר (1–6). 300 זהב.', en: 'Turn the die to any number you choose! 300 GP.' },
    art: 'die'
  },
  {
    id: 'magic_lamp', count: 2, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'magic_lamp', value: 500,
    name: { he: 'מנורת קסמים', en: 'Magic Lamp' },
    desc: { he: 'מעלימה מפלצת אחת; קח את האוצרות שלה בלי דרגה. 500 זהב.', en: 'Vanishes 1 Monster; take its Treasures, no Level. 500 GP.' },
    art: 'lamp'
  },
  {
    id: 'magic_missile', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 5, value: 300,
    name: { he: 'קליע קסם ★', en: 'Magic Missile' },
    desc: { he: '+5 לצד אחד בקרב. 300 זהב.', en: '+5 to either side in combat. 300 GP.' },
    art: 'missile'
  },
  {
    id: 'nasty_sports_drink', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 2, value: 100,
    name: { he: 'משקה ספורט דוחה', en: 'Nasty-Tasting Sports Drink' },
    desc: { he: '+2 לצד אחד בקרב. 100 זהב.', en: '+2 to either side in combat. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'pollymorph_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'pollymorph', value: 300,
    name: { he: 'שיקוי הפיכה לתוכי', en: 'Pollymorph Potion' },
    desc: { he: 'הופך מפלצת לתוכי שעף — בלי אוצרות ובלי דרגה! 300 זהב.', en: 'Turns Monster into a parrot which flies away — no Treasure, no Level! 300 GP.' },
    art: 'potion'
  },
  {
    id: 'potion_of_halitosis', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'halitosis', bonus: 2, value: 100,
    name: { he: 'שיקוי נשימה רעה', en: 'Potion of Halitosis' },
    desc: { he: '+2 לצד אחד בקרב, או הורג מיד את האף המרחף! 100 זהב.', en: '+2 to either side, or instantly kills Floating Nose! 100 GP.' },
    art: 'potion'
  },
  {
    id: 'potion_idiotic_bravery', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 2, value: 100,
    name: { he: 'שיקוי אומץ טיפשי', en: 'Potion of Idiotic Bravery' },
    desc: { he: '+2 לצד אחד בקרב. 100 זהב.', en: '+2 to either side in combat. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'pretty_balloons', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 5, value: 0,
    name: { he: 'בלונים יפים', en: 'Pretty Balloons' },
    desc: { he: '+5 לצד אחד בקרב (להסחת דעת!). ללא ערך.', en: '+5 to either side in combat, for distraction! No Value.' },
    art: 'balloons'
  },
  {
    id: 'sleep_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'combat_bonus', bonus: 2, value: 100,
    name: { he: 'שיקוי שינה', en: 'Sleep Potion' },
    desc: { he: '+2 לצד אחד בקרב. 100 זהב.', en: '+2 to either side in combat. 100 GP.' },
    art: 'potion'
  },
  {
    id: 'transferral_potion', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'transferral', value: 300,
    name: { he: 'שיקוי העברה', en: 'Transferral Potion' },
    desc: { he: 'מעביר את הקרב לשחקן אחר (מקבל הכול); אתה רשאי לבזוז החדר. 300 זהב.', en: 'Transfers combat to another player; you may Loot the Room. 300 GP.' },
    art: 'potion'
  },
  {
    id: 'wishing_ring', count: 2, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'wishing_ring', value: 500,
    name: { he: 'טבעת משאלות', en: 'Wishing Ring' },
    desc: { he: 'מבטלת כל קללה בכל רגע! 500 זהב.', en: 'Cancels any Curse! Play at any time. 500 GP.' },
    art: 'ring'
  },
  {
    id: 'yuppie_water', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.ONESHOT,
    oneshotType: 'yuppie_water', value: 100,
    name: { he: 'מי סנוב ★', en: 'Yuppie Water' },
    desc: { he: '+2 לכל אלף בקרב. 100 זהב.', en: '+2 to each Elf in combat. 100 GP.' },
    art: 'potion'
  },

  // ================= GUAL, HIRELING, HOARD (12 Treasure cards) =================
  {
    id: 'hireling', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.HIRELING,
    name: { he: 'שכיר', en: 'Hireling' },
    desc: { he: 'מאפשר לשאת ולצייד פריט נוסף (כולל גדול). השלך לבריחה אוטומטית.', en: 'Carry & use 1 extra Item (even Big). Discard to auto-escape!' },
    art: 'hireling'
  },
  {
    id: 'hoard', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.HOARD,
    name: { he: 'אוצר גדול!', en: 'Hoard!' },
    desc: { he: 'שלוף מיד 3 קלפי אוצר נוספים!', en: 'Draw 3 more Treasure cards immediately!' },
    art: 'hoard'
  },
  {
    id: 'gual_anthill', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'להרתיח תל נמלים', en: 'Boil an Anthill' },
    desc: { he: 'עלה דרגה 1! (לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_1000_gp', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'אלף חתיכות זהב', en: '1,000 Gold Pieces' },
    desc: { he: 'עלה דרגה 1! (לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_bribe_gm', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'לשחד את מנהל המשחק באוכל', en: 'Bribe GM With Food' },
    desc: { he: 'עלה דרגה 1! (לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_addition_error', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'טעות חיבור נוחה', en: 'Convenient Addition Error' },
    desc: { he: 'עלה דרגה 1! (לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_obscure_rules', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'לצטט חוק עלום', en: 'Invoke Obscure Rules' },
    desc: { he: 'עלה דרגה 1! (לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_kill_hireling', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    requiresHireling: true,
    name: { he: 'להרוג את השכיר', en: 'Kill the Hireling' },
    desc: { he: 'השלך שכיר שבמשחק ועלה דרגה 1! (לא לדרגה 10).', en: 'Discard any Hireling in play and Go Up a Level!' },
    art: 'gual'
  },
  {
    id: 'gual_mutilate_bodies', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'לפגוע בגופות', en: 'Mutilate the Bodies' },
    desc: { he: 'עלה דרגה 1! (אחרי קרב, לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_studliness', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    name: { he: 'שיקוי גבריות כללית', en: 'Potion of General Studliness' },
    desc: { he: 'עלה דרגה 1! (לא לדרגה 10).', en: 'Go Up a Level! (Cannot reach Level 10).' },
    art: 'gual'
  },
  {
    id: 'gual_whine_gm', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    notHighest: true,
    name: { he: 'להתלונן בפני מנהל המשחק', en: 'Whine at the GM' },
    desc: { he: 'עלה דרגה 1! אסור אם אתה בדרגה הגבוהה ביותר.', en: 'Go Up a Level! Cannot use if tied for or at highest Level.' },
    art: 'gual'
  },
  {
    id: 'gual_steal_level', count: 1, deck: DECKS.TREASURE, type: CARD_TYPES.GUAL,
    stealLevel: true,
    name: { he: 'לגנוב דרגה', en: 'Steal a Level' },
    desc: { he: 'בחר שחקן (דרגה 2+): הוא יורד דרגה ואתה עולה דרגה!', en: 'Pick a player (Level 2+): they lose 1 Level, you gain 1!' },
    art: 'gual'
  }
];

export function buildDecks() {
  const doors = [];
  const treasures = [];
  let uid = 1;
  for (const tpl of CARD_TEMPLATES) {
    for (let i = 0; i < tpl.count; i++) {
      const card = { ...tpl, uid: `${tpl.id}_${uid++}` };
      if (tpl.deck === DECKS.DOOR) doors.push(card);
      else treasures.push(card);
    }
  }
  return { doors, treasures };
}
