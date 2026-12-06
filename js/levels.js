/**
 * OVERPIXEL! 64 — 9 款可選角色、4 大主題餐廳關卡（含環境地形與危機）與 12 款食譜系統
 */

window.GAME_CONSTANTS = {
  TILE: 64,
  CHOP_DURATION: 1.6,
  SLICER_DURATION: 2.0,
  COOK_DURATION: 4.0,
  OVEN_DURATION: 5.0,
  STEAMER_DURATION: 4.5,
  OVERCOOK_LIMIT: 9.0,
  OVERCOOK_WARN_AT: 4.0,
  WASH_DURATION: 1.8,
  DIRTY_RETURN_DELAY: 5.0,
  MOP_DURATION: 1.2,
  FEVER_STREAK: 3,
  FEVER_DURATION: 15.0
};

/**
 * 9 款可選角色外形與專屬被動天賦
 */
window.CHARACTERS_DATA = [
  {
    id: 'chef_male',
    name: '傳統廚師(男)',
    sprite: 'char_chef_male',
    perkTitle: '全能廚藝',
    perkDesc: '切菜與烹調速度 +6%',
    mods: { speed: 1.0, chop: 1.06, cook: 1.06, wash: 1.0, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 1.0 }
  },
  {
    id: 'chef_female',
    name: '傳統廚師(女)',
    sprite: 'char_chef_female',
    perkTitle: '快手潔淨',
    perkDesc: '洗碗與清積水速度 +30%',
    mods: { speed: 1.02, chop: 1.0, cook: 1.0, wash: 1.30, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 1.0 }
  },
  {
    id: 'chef_kid',
    name: '傳統廚師(小孩)',
    sprite: 'char_chef_kid',
    perkTitle: '靈活小步',
    perkDesc: '免疫水流減速、移速 +8%',
    mods: { speed: 1.08, chop: 1.0, cook: 1.0, wash: 1.0, tip: 1.0, burnGrace: 0, waterImmune: true, ratBonus: 1.0 }
  },
  {
    id: 'demon_lord',
    name: '魔王',
    sprite: 'char_demon_lord',
    perkTitle: '魔王威懾',
    perkDesc: '趕老鼠雙倍加分、移速 +6%',
    mods: { speed: 1.06, chop: 1.05, cook: 1.0, wash: 1.0, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 2.0 }
  },
  {
    id: 'dragon_big',
    name: '惡龍(大)',
    sprite: 'char_dragon_big',
    perkTitle: '龍炎猛火',
    perkDesc: '所有爐具／蒸籠烹調 +15%',
    mods: { speed: 0.98, chop: 1.0, cook: 1.15, wash: 1.0, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 1.2 }
  },
  {
    id: 'dragon_small',
    name: '惡龍(小)',
    sprite: 'char_dragon_small',
    perkTitle: '微火控溫',
    perkDesc: '熟食防燒焦寬限 +3 秒',
    mods: { speed: 1.05, chop: 1.0, cook: 1.04, wash: 1.0, tip: 1.0, burnGrace: 3.0, waterImmune: false, ratBonus: 1.0 }
  },
  {
    id: 'princess',
    name: '公主',
    sprite: 'char_princess',
    perkTitle: '皇室魅力',
    perkDesc: '客人上菜得分與小費 +15%',
    mods: { speed: 1.0, chop: 1.0, cook: 1.0, wash: 1.0, tip: 1.15, burnGrace: 0, waterImmune: false, ratBonus: 1.0 }
  },
  {
    id: 'footballer',
    name: '足球員',
    sprite: 'char_footballer',
    perkTitle: '閃電腳法',
    perkDesc: '全場移動速度 +15%',
    mods: { speed: 1.15, chop: 1.0, cook: 1.0, wash: 1.0, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 1.0 }
  },
  {
    id: 'hero',
    name: '勇者',
    sprite: 'char_hero',
    perkTitle: '聖劍刀工',
    perkDesc: '砧板切菜速度 +20%',
    mods: { speed: 1.03, chop: 1.20, cook: 1.0, wash: 1.0, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 1.3 }
  }
];

/**
 * 所有食材與道具定義表
 */
window.ITEMS_META = {
  // ===== 通用道具 =====
  plate_clean: { id: 'plate_clean', name: '乾淨碟子', badge: '碟', sprite: 'item_plate_clean', color: 0xf8fafc, isPlate: true },
  plate_dirty: { id: 'plate_dirty', name: '髒碟子', badge: '髒碟', sprite: 'item_plate_dirty', color: 0x94a3b8, isDirtyPlate: true },
  burnt:       { id: 'burnt', name: '燒焦食物', badge: '焦黑', sprite: 'item_burnt', color: 0x27272a, isBurnt: true },

  // ===== 第 1 關：傳統餐廳（美式西餐） =====
  bun:            { id: 'bun', name: '漢堡包', badge: '麵包', sprite: 'item_bun', color: 0xf59e0b, platable: true },
  beef_raw:       { id: 'beef_raw', name: '生牛肉', badge: '生牛', sprite: 'item_beef_raw', color: 0xef4444, chopTo: 'beef_chopped' },
  beef_chopped:   { id: 'beef_chopped', name: '免治牛肉', badge: '碎牛', sprite: 'item_beef_chopped', color: 0xf87171, cookIn: 'stove', cookTo: 'beef_cooked', cookTime: 4.0 },
  beef_cooked:    { id: 'beef_cooked', name: '煎熟牛扒', badge: '熟牛', sprite: 'item_beef_cooked', color: 0x92400e, platable: true },
  cheese_raw:     { id: 'cheese_raw', name: '芝士塊', badge: '芝士塊', sprite: 'item_cheese_raw', color: 0xfbbf24, chopTo: 'cheese_sliced', sliceable: true },
  cheese_sliced:  { id: 'cheese_sliced', name: '芝士片', badge: '芝士', sprite: 'item_cheese_sliced', color: 0xfde047, platable: true, noCookPlatable: true },
  tomato_raw:     { id: 'tomato_raw', name: '蕃茄', badge: '蕃茄', sprite: 'item_tomato_raw', color: 0xdc2626, chopTo: 'tomato_sliced', sliceable: true },
  tomato_sliced:  { id: 'tomato_sliced', name: '蕃茄片', badge: '蕃茄片', sprite: 'item_tomato_sliced', color: 0xf87171, platable: true, noCookPlatable: true },
  potato_raw:     { id: 'potato_raw', name: '馬鈴薯', badge: '薯仔', sprite: 'item_potato_raw', color: 0xb45309, chopTo: 'potato_chopped', sliceable: true },
  potato_chopped: { id: 'potato_chopped', name: '切條生薯', badge: '生薯條', sprite: 'item_potato_chopped', color: 0xfef3c7, cookIn: 'fryer', cookTo: 'fries_cooked', cookTime: 4.0 },
  fries_cooked:   { id: 'fries_cooked', name: '金黃炸薯條', badge: '炸薯條', sprite: 'item_fries_cooked', color: 0xf59e0b, platable: true },

  // ===== 第 2 關：水上餐廳（海鮮日式水榭） =====
  rice_raw:       { id: 'rice_raw', name: '生白米', badge: '生米', sprite: 'item_rice_raw', color: 0xf8fafc, cookIn: 'rice_cooker', cookTo: 'rice_cooked', cookTime: 4.0 },
  rice_cooked:    { id: 'rice_cooked', name: '壽司白飯', badge: '熟飯', sprite: 'item_rice_cooked', color: 0xffffff, platable: true },
  salmon_raw:     { id: 'salmon_raw', name: '三文魚塊', badge: '魚塊', sprite: 'item_salmon_raw', color: 0xfb923c, chopTo: 'salmon_sliced', sliceable: true },
  salmon_sliced:  { id: 'salmon_sliced', name: '三文魚片', badge: '三文魚', sprite: 'item_salmon_sliced', color: 0xf97316, platable: true, noCookPlatable: true },
  nori:           { id: 'nori', name: '紫菜', badge: '紫菜', sprite: 'item_nori', color: 0x166534, platable: true },
  avocado_raw:    { id: 'avocado_raw', name: '牛油果', badge: '牛油果', sprite: 'item_avocado_raw', color: 0x15803d, chopTo: 'avocado_sliced', sliceable: true },
  avocado_sliced: { id: 'avocado_sliced', name: '牛油果片', badge: '果片', sprite: 'item_avocado_sliced', color: 0x84cc16, platable: true, noCookPlatable: true },
  shrimp_raw:     { id: 'shrimp_raw', name: '生海蝦', badge: '生蝦', sprite: 'item_shrimp_raw', color: 0xfda4af, chopTo: 'shrimp_peeled' },
  shrimp_peeled:  { id: 'shrimp_peeled', name: '去殼蝦仁', badge: '蝦仁', sprite: 'item_shrimp_peeled', color: 0xfb7185, cookIn: 'fryer', cookTo: 'tempura_cooked', cookTime: 4.0, dimsumFilling: true },
  tempura_cooked: { id: 'tempura_cooked', name: '黃金炸蝦天婦羅', badge: '炸蝦', sprite: 'item_tempura_cooked', color: 0xfbbf24, platable: true },

  // ===== 第 3 關：快餐店（極速薄餅店） =====
  dough_raw:         { id: 'dough_raw', name: '薄餅麵團', badge: '麵團', sprite: 'item_dough_raw', color: 0xfef3c7, chopTo: 'dough_flat' },
  dough_flat:        { id: 'dough_flat', name: '桿平餅皮', badge: '餅皮', sprite: 'item_dough_flat', color: 0xfde68a, pizzaBase: true, noCookPlatable: true },
  tomato_sauce_raw:  { id: 'tomato_sauce_raw', name: '意式蕃茄', badge: '蕃茄', sprite: 'item_tomato_raw', color: 0xdc2626, chopTo: 'tomato_sauce', sliceable: true },
  tomato_sauce:      { id: 'tomato_sauce', name: '蕃茄醬', badge: '茄醬', sprite: 'item_tomato_sauce', color: 0xef4444, pizzaTopping: true, noCookPlatable: true },
  mozz_raw:          { id: 'mozz_raw', name: '水牛芝士', badge: '芝士', sprite: 'item_cheese_raw', color: 0xfef9c3, chopTo: 'cheese_shred', sliceable: true },
  cheese_shred:      { id: 'cheese_shred', name: '芝士絲', badge: '芝士絲', sprite: 'item_cheese_shred', color: 0xfef08a, pizzaTopping: true, noCookPlatable: true },
  pepperoni_raw:     { id: 'pepperoni_raw', name: '辣肉腸', badge: '肉腸', sprite: 'item_pepperoni_raw', color: 0x991b1b, chopTo: 'pepperoni_sliced', sliceable: true },
  pepperoni_sliced:  { id: 'pepperoni_sliced', name: '辣肉腸片', badge: '肉腸片', sprite: 'item_pepperoni_sliced', color: 0xdc2626, pizzaTopping: true, noCookPlatable: true },
  mushroom_raw:      { id: 'mushroom_raw', name: '鮮蘑菇', badge: '蘑菇', sprite: 'item_mushroom_raw', color: 0x92400e, chopTo: 'mushroom_sliced', sliceable: true },
  mushroom_sliced:   { id: 'mushroom_sliced', name: '蘑菇片', badge: '蘑菇片', sprite: 'item_mushroom_sliced', color: 0xd6d3d1, pizzaTopping: true, noCookPlatable: true },
  pizza_margherita_cooked: { id: 'pizza_margherita_cooked', name: '瑪格麗特薄餅', badge: '瑪格麗特', sprite: 'item_pizza_margherita', color: 0xf97316, platable: true },
  pizza_pepperoni_cooked:  { id: 'pizza_pepperoni_cooked', name: '辣肉腸薄餅', badge: '辣肉腸餅', sprite: 'item_pizza_pepperoni', color: 0xea580c, platable: true },
  pizza_mushroom_cooked:   { id: 'pizza_mushroom_cooked', name: '鮮菇薄餅', badge: '鮮菇薄餅', sprite: 'item_pizza_mushroom', color: 0xd97706, platable: true },

  // ===== 第 4 關：中菜餐廳（粵式點心與鑊氣炒飯） =====
  cn_rice_raw:      { id: 'cn_rice_raw', name: '珍珠白米', badge: '白米', sprite: 'item_cn_rice_raw', color: 0xf8fafc, cookIn: 'wok', cookTo: 'cn_fried_rice', cookTime: 4.0 },
  cn_fried_rice:    { id: 'cn_fried_rice', name: '黃金蛋炒飯底', badge: '蛋炒飯', sprite: 'item_cn_fried_rice', color: 0xfbbf24, platable: true },
  char_siu_raw:     { id: 'char_siu_raw', name: '蜜汁叉燒', badge: '叉燒', sprite: 'item_char_siu_raw', color: 0xb91c1c, chopTo: 'char_siu_diced', sliceable: true },
  char_siu_diced:   { id: 'char_siu_diced', name: '切丁叉燒', badge: '叉燒丁', sprite: 'item_char_siu_diced', color: 0xdc2626, platable: true, noCookPlatable: true, dimsumFilling: true },
  scallion_raw:     { id: 'scallion_raw', name: '新鮮青蔥', badge: '青蔥', sprite: 'item_scallion_raw', color: 0x16a34a, chopTo: 'scallion_chopped', sliceable: true },
  scallion_chopped: { id: 'scallion_chopped', name: '翠綠蔥花', badge: '蔥花', sprite: 'item_scallion_chopped', color: 0x4ade80, platable: true, noCookPlatable: true },
  dimsum_dough_raw: { id: 'dimsum_dough_raw', name: '點心麵團', badge: '點心團', sprite: 'item_dimsum_dough', color: 0xfef3c7, chopTo: 'dimsum_wrapper' },
  dimsum_wrapper:   { id: 'dimsum_wrapper', name: '擀平點心皮', badge: '點心皮', sprite: 'item_dimsum_wrapper', color: 0xfde68a, dimsumBase: true },
  charsiu_bao_cooked: { id: 'charsiu_bao_cooked', name: '招牌叉燒包', badge: '叉燒包', sprite: 'item_charsiu_bao', color: 0xfef3c7, platable: true },
  siumai_cooked:      { id: 'siumai_cooked', name: '蟹籽鮮蝦燒賣', badge: '燒賣', sprite: 'item_siumai', color: 0xf59e0b, platable: true }
};

/**
 * 4 大餐廳關卡（每關獨立食物、獨立地形配置與特色環境危機）
 * 圖例 Legend:
 *  . = 可走地板   = = 木橋棧道（可走）   ~ = 河道水面（不可走，水上餐廳限定）
 *  # = 普通工作台   C = 砧板   S = 平底鍋   F = 炸爐   O = 焗爐
 *  R = 電飯煲   K = 大火鑊(Wok)   M = 竹蒸籠(Steamer)
 *  P = 碟子架   W = 洗碗槽   T = 垃圾桶   V = 出菜口   D = 髒碟回收口   | = 2v2 中央分隔牆
 *  1~5 = 該關卡 crates 陣列索引 (1-based)
 */
window.LEVELS_DATA = [
  {
    id: 'level1',
    index: 1,
    name: '傳統餐廳',
    englishName: 'Classic Traditional Bistro',
    badge: 'LEVEL 1',
    icon: '🍔',
    hazardSummary: '🛡️ 標準廚房（無環境干擾，適合熱身）',
    hazards: [],
    equipmentLabels: ['平底鍋', '炸爐', '自動切片機'],
    starTargets: [240, 500, 820],
    duration: 180,
    theme: {
      ambientHex: 0xffe8d1,
      accentCss: '#f59e0b',
      cardBg: 'linear-gradient(135deg, #3c1f16 0%, #24131c 100%)'
    },
    crates: ['bun', 'beef_raw', 'cheese_raw', 'tomato_raw', 'potato_raw'],
    recipes: [
      {
        id: 'cheeseburger',
        name: '芝士漢堡',
        points: 110,
        coins: 25,
        timeLimit: 90,
        sprite: 'dish_cheeseburger',
        ingredients: ['bun', 'beef_cooked', 'cheese_sliced'],
        stepSummary: '麵包 + 牛肉(切→煎) + 芝士(切)'
      },
      {
        id: 'tomato_cheeseburger',
        name: '蕃茄芝士漢堡',
        points: 145,
        coins: 35,
        timeLimit: 100,
        sprite: 'dish_tomato_cheeseburger',
        ingredients: ['bun', 'beef_cooked', 'cheese_sliced', 'tomato_sliced'],
        stepSummary: '麵包 + 煎牛 + 芝士片 + 蕃茄片'
      },
      {
        id: 'french_fries',
        name: '黃金炸薯條',
        points: 85,
        coins: 20,
        timeLimit: 85,
        sprite: 'item_fries_cooked',
        ingredients: ['fries_cooked'],
        stepSummary: '薯仔(切條→炸爐4s) → 裝碟'
      }
    ],
    soloMap: [
      '##S#S#F#F#VD#',
      '1...........W',
      '2...#C#A#...W',
      '3...........P',
      '4...#####...P',
      '5...........#',
      '#...........T',
      '###C##C######'
    ],
    versusMap: [
      '#S#S#F#V#|#V#F#S#S#',
      '1.......D|D.......1',
      '2..#C#..W|W..#C#..2',
      '3.......P|P.......3',
      '4..#A#..#|#..#A#..4',
      '5.......#|#.......5',
      '#..#C#..#|#..#C#..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level2',
    index: 2,
    name: '水上餐廳',
    englishName: 'Floating Waterfront Sushi House',
    badge: 'LEVEL 2',
    icon: '🌊',
    hazardSummary: '🌊 河道木橋地形 ＋ 突發水流積水（點擊清理）',
    hazards: ['water'],
    equipmentLabels: ['電飯煲', '炸爐', '河道木橋'],
    starTargets: [280, 560, 900],
    duration: 180,
    theme: {
      ambientHex: 0xe6f4f1,
      accentCss: '#38bdf8',
      cardBg: 'linear-gradient(135deg, #103242 0%, #151c2e 100%)'
    },
    crates: ['rice_raw', 'salmon_raw', 'nori', 'avocado_raw', 'shrimp_raw'],
    recipes: [
      {
        id: 'salmon_nigiri',
        name: '三文魚握壽司',
        points: 120,
        coins: 30,
        timeLimit: 90,
        sprite: 'dish_salmon_nigiri',
        ingredients: ['rice_cooked', 'salmon_sliced'],
        stepSummary: '白米(電飯煲4s) + 三文魚(切)'
      },
      {
        id: 'salmon_avocado_roll',
        name: '花之戀牛油果卷',
        points: 160,
        coins: 40,
        timeLimit: 105,
        sprite: 'dish_salmon_avocado_roll',
        ingredients: ['nori', 'rice_cooked', 'salmon_sliced', 'avocado_sliced'],
        stepSummary: '紫菜 + 熟飯 + 三文魚片 + 牛油果片'
      },
      {
        id: 'shrimp_tempura',
        name: '黃金炸蝦天婦羅',
        points: 110,
        coins: 28,
        timeLimit: 90,
        sprite: 'item_tempura_cooked',
        ingredients: ['tempura_cooked'],
        stepSummary: '生蝦(去殼→炸爐4s) → 裝碟'
      }
    ],
    // 水上餐廳獨特地形：中間貫穿河道 (~) 與三座木橋棧道 (=)＋自動切片機 (A)！
    soloMap: [
      '#R#R#~#F#FVD#',
      '1....=......W',
      '2..#.~.#A#..W',
      '3..C.=......P',
      '4..#.~.###..P',
      '5....=......#',
      '#....~..C...T',
      '#####~#######'
    ],
    versusMap: [
      '#RR~#F#V#|#V#F#~RR#',
      '1..~....D|D....~..1',
      '2..=.C..W|W..C.=..2',
      '3..~....P|P....~..3',
      '4..=.A..#|#..A.=..4',
      '5..~....#|#....~..5',
      '#..=.C..#|#..C.=..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level3',
    index: 3,
    name: '快餐店',
    englishName: 'Express Pizza Diner',
    badge: 'LEVEL 3',
    icon: '🍕',
    hazardSummary: '🐭 雙島快餐動線 ＋ 廚房老鼠出沒（點擊驅趕）',
    hazards: ['rat'],
    equipmentLabels: ['柴火焗爐', '砧板', '快餐雙島'],
    starTargets: [300, 600, 940],
    duration: 180,
    theme: {
      ambientHex: 0xffe4cc,
      accentCss: '#ef4444',
      cardBg: 'linear-gradient(135deg, #421a20 0%, #241422 100%)'
    },
    crates: ['dough_raw', 'tomato_sauce_raw', 'mozz_raw', 'pepperoni_raw', 'mushroom_raw'],
    recipes: [
      {
        id: 'margherita_pizza',
        name: '瑪格麗特薄餅',
        points: 135,
        coins: 32,
        timeLimit: 95,
        sprite: 'item_pizza_margherita',
        ingredients: ['pizza_margherita_cooked'],
        rawParts: ['dough_flat', 'tomato_sauce', 'cheese_shred'],
        stepSummary: '餅皮+茄醬+芝士絲 → 焗爐(5s) → 裝碟'
      },
      {
        id: 'pepperoni_pizza',
        name: '辣肉腸芝士薄餅',
        points: 170,
        coins: 42,
        timeLimit: 105,
        sprite: 'item_pizza_pepperoni',
        ingredients: ['pizza_pepperoni_cooked'],
        rawParts: ['dough_flat', 'tomato_sauce', 'cheese_shred', 'pepperoni_sliced'],
        stepSummary: '餅皮+茄醬+芝士絲+辣肉腸 → 焗爐(5s)'
      },
      {
        id: 'mushroom_pizza',
        name: '鮮菇芝士薄餅',
        points: 170,
        coins: 42,
        timeLimit: 105,
        sprite: 'item_pizza_mushroom',
        ingredients: ['pizza_mushroom_cooked'],
        rawParts: ['dough_flat', 'tomato_sauce', 'cheese_shred', 'mushroom_sliced'],
        stepSummary: '餅皮+茄醬+芝士絲+蘑菇片 → 焗爐(5s)'
      }
    ],
    // 快餐店獨特地形：左側焗爐牆＋右側食材牆＋上下雙中島＋自動切片機 (A)！
    soloMap: [
      '###V#D#P#P#W#',
      'O...........1',
      'O..#C#.#A#..2',
      '#...........3',
      'O..###.###..4',
      '#...........5',
      'T...........#',
      '####C###C####'
    ],
    versusMap: [
      '#O#O#V#D#|#D#V#O#O#',
      '1.......W|W.......1',
      '2..#C#..P|P..#C#..2',
      '3.......#|#.......3',
      '4..#A#..#|#..#A#..4',
      '5.......#|#.......5',
      'O..#C#..#|#..#C#..O',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level4',
    index: 4,
    name: '中菜餐廳',
    englishName: 'Imperial Cantonese Kitchen',
    badge: 'LEVEL 4',
    icon: '🥟',
    hazardSummary: '🔥 環形酒樓中島 ＋ 老鼠＆突發積水雙重考驗',
    hazards: ['rat', 'water'],
    equipmentLabels: ['大火鑊', '竹蒸籠', '砧板'],
    starTargets: [320, 650, 1020],
    duration: 180,
    theme: {
      ambientHex: 0xffdfc4,
      accentCss: '#fb7185',
      cardBg: 'linear-gradient(135deg, #47151a 0%, #261212 100%)'
    },
    crates: ['cn_rice_raw', 'char_siu_raw', 'scallion_raw', 'dimsum_dough_raw', 'shrimp_raw'],
    recipes: [
      {
        id: 'yangzhou_fried_rice',
        name: '揚州炒飯',
        points: 150,
        coins: 38,
        timeLimit: 95,
        sprite: 'dish_yangzhou_fried_rice',
        ingredients: ['cn_fried_rice', 'char_siu_diced', 'scallion_chopped'],
        stepSummary: '白米(大火鑊4s) + 叉燒丁 + 蔥花'
      },
      {
        id: 'charsiu_bao',
        name: '招牌叉燒包',
        points: 165,
        coins: 42,
        timeLimit: 105,
        sprite: 'item_charsiu_bao',
        ingredients: ['charsiu_bao_cooked'],
        rawParts: ['dimsum_wrapper', 'char_siu_diced'],
        stepSummary: '點心皮 + 叉燒丁 → 竹蒸籠(4.5s) → 裝碟'
      },
      {
        id: 'shrimp_siumai',
        name: '蟹籽鮮蝦燒賣',
        points: 165,
        coins: 42,
        timeLimit: 105,
        sprite: 'item_siumai',
        ingredients: ['siumai_cooked'],
        rawParts: ['dimsum_wrapper', 'shrimp_peeled'],
        stepSummary: '點心皮 + 去殼蝦仁 → 竹蒸籠(4.5s) → 裝碟'
      }
    ],
    // 中菜酒樓獨特地形：雙走道暢通中島（100% 無死角！）＋大火鑊＋竹蒸籠＋自動切片機 (A)！
    soloMap: [
      '###V#D###P#P#',
      '1...........W',
      '2..#K#M#K#..W',
      '3...........#',
      '4..#C#A#M#..#',
      '5...........T',
      '#...........#',
      '####C###C####'
    ],
    versusMap: [
      '#K#K#M#V#|#V#M#K#K#',
      '1.......D|D.......1',
      '2..#C#..W|W..#C#..2',
      '3.......P|P.......3',
      '4..#M#..#|#..#M#..4',
      '5.......#|#.......5',
      '#..#A#..#|#..#A#..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  }
];

/**
 * 物品、薄餅、中式點心與裝碟邏輯工具
 */
window.RecipeLogic = {
  getLevelById(id) {
    return window.LEVELS_DATA.find((l) => l.id === id) || window.LEVELS_DATA[0];
  },

  getCharacterById(id) {
    return window.CHARACTERS_DATA.find((c) => c.id === id) || window.CHARACTERS_DATA[0];
  },

  cloneItem(item) {
    if (!item) return null;
    if (item.kind === 'plate') return { kind: 'plate', ingredients: [...item.ingredients] };
    if (item.kind === 'raw_pizza') return { kind: 'raw_pizza', parts: [...item.parts] };
    if (item.kind === 'raw_dimsum') return { kind: 'raw_dimsum', parts: [...item.parts] };
    return { ...item };
  },

  canonical(arr) {
    return [...arr].sort().join('+');
  },

  // 第 3 關生薄餅輸出判定
  resolveRawPizzaOutput(rawPizzaItem) {
    if (!rawPizzaItem || rawPizzaItem.kind !== 'raw_pizza') return null;
    const key = this.canonical(rawPizzaItem.parts);
    if (key === this.canonical(['dough_flat', 'tomato_sauce', 'cheese_shred'])) return 'pizza_margherita_cooked';
    if (key === this.canonical(['dough_flat', 'tomato_sauce', 'cheese_shred', 'pepperoni_sliced'])) return 'pizza_pepperoni_cooked';
    if (key === this.canonical(['dough_flat', 'tomato_sauce', 'cheese_shred', 'mushroom_sliced'])) return 'pizza_mushroom_cooked';
    return null;
  },

  tryCombineRawPizza(a, b) {
    if (!a || !b) return null;
    const isPart = (it) => it.kind === 'raw_pizza' || (it.kind === 'item' && (window.ITEMS_META[it.id]?.pizzaBase || window.ITEMS_META[it.id]?.pizzaTopping));
    if (!isPart(a) || !isPart(b)) return null;
    const pa = a.kind === 'raw_pizza' ? a.parts : [a.id];
    const pb = b.kind === 'raw_pizza' ? b.parts : [b.id];
    const merged = Array.from(new Set([...pa, ...pb]));
    if (!merged.includes('dough_flat')) return null;
    if (merged.includes('pepperoni_sliced') && merged.includes('mushroom_sliced')) return null;
    if ((a.kind === 'raw_pizza' && merged.length === pa.length) || (b.kind === 'raw_pizza' && merged.length === pb.length)) return null;
    return { kind: 'raw_pizza', parts: merged };
  },

  // 第 4 關中式生點心組合與蒸熟輸出判定
  resolveRawDimsumOutput(rawDimsumItem) {
    if (!rawDimsumItem || rawDimsumItem.kind !== 'raw_dimsum') return null;
    const key = this.canonical(rawDimsumItem.parts);
    if (key === this.canonical(['dimsum_wrapper', 'char_siu_diced'])) return 'charsiu_bao_cooked';
    if (key === this.canonical(['dimsum_wrapper', 'shrimp_peeled'])) return 'siumai_cooked';
    return null;
  },

  tryCombineRawDimsum(a, b) {
    if (!a || !b) return null;
    const isPart = (it) => it.kind === 'raw_dimsum' || (it.kind === 'item' && (window.ITEMS_META[it.id]?.dimsumBase || window.ITEMS_META[it.id]?.dimsumFilling));
    if (!isPart(a) || !isPart(b)) return null;
    const pa = a.kind === 'raw_dimsum' ? a.parts : [a.id];
    const pb = b.kind === 'raw_dimsum' ? b.parts : [b.id];
    const merged = Array.from(new Set([...pa, ...pb]));
    if (!merged.includes('dimsum_wrapper')) return null;
    if (merged.includes('char_siu_diced') && merged.includes('shrimp_peeled')) return null;
    if (merged.length < 2) return null;
    return { kind: 'raw_dimsum', parts: merged };
  },

  canAddToPlate(plate, itemObj, levelData) {
    if (!plate || plate.kind !== 'plate' || !itemObj || itemObj.kind !== 'item') return false;
    const meta = window.ITEMS_META[itemObj.id];
    if (!meta || !meta.platable) return false;
    if (plate.ingredients.includes(itemObj.id)) return false;
    const nextSet = [...plate.ingredients, itemObj.id];
    return levelData.recipes.some((rec) => nextSet.every((ing) => rec.ingredients.includes(ing)));
  },

  matchCompletedRecipe(plate, levelData) {
    if (!plate || plate.kind !== 'plate' || !plate.ingredients.length) return null;
    const key = this.canonical(plate.ingredients);
    return levelData.recipes.find((rec) => this.canonical(rec.ingredients) === key) || null;
  },

  getItemSpriteKey(itemObj, levelData) {
    if (!itemObj) return null;
    if (itemObj.kind === 'dirty_plate') return 'item_plate_dirty';
    if (itemObj.kind === 'burnt') return 'item_burnt';
    if (itemObj.kind === 'raw_pizza') return itemObj.parts.length >= 2 ? 'item_pizza_raw' : 'item_dough_flat';
    if (itemObj.kind === 'raw_dimsum') return 'item_dimsum_raw';
    if (itemObj.kind === 'item') return window.ITEMS_META[itemObj.id]?.sprite || 'item_burnt';
    if (itemObj.kind === 'plate') {
      if (!itemObj.ingredients.length) return 'item_plate_clean';
      const done = levelData ? this.matchCompletedRecipe(itemObj, levelData) : null;
      return done ? done.sprite : 'item_plate_clean';
    }
    return 'item_plate_clean';
  },

  getItemLabel(itemObj, levelData) {
    if (!itemObj) return '空手';
    if (itemObj.kind === 'dirty_plate') return '髒碟 ➔ 🫧 洗碗槽';
    if (itemObj.kind === 'burnt') return '焦黑物 ➔ 🗑️ 垃圾桶';
    if (itemObj.kind === 'raw_pizza') {
      if (this.resolveRawPizzaOutput(itemObj)) return '生薄餅 ➔ 🔥 焗爐(5s)';
      return `生薄餅 [${itemObj.parts.map((id) => window.ITEMS_META[id]?.badge || id).join('+')}]`;
    }
    if (itemObj.kind === 'raw_dimsum') {
      return '生點心 ➔ ♨️ 竹蒸籠(4.5s)';
    }
    if (itemObj.kind === 'item') {
      const m = window.ITEMS_META[itemObj.id];
      if (!m) return itemObj.id;
      if (m.chopTo) return m.sliceable ? `${m.badge} ➔ ⚡切片機 / 🔪砧板` : `${m.badge} ➔ 🔪 砧板`;
      if (m.cookIn === 'stove') return `${m.badge} ➔ 🍳 平底鍋`;
      if (m.cookIn === 'fryer') return `${m.badge} ➔ 🍟 炸爐`;
      if (m.cookIn === 'rice_cooker') return `${m.badge} ➔ 🍚 電飯煲`;
      if (m.cookIn === 'wok') return `${m.badge} ➔ 🥘 大火鑊`;
      if (m.dimsumBase) return `${m.badge} ➔ ➕叉燒/蝦仁`;
      return `${m.badge} ➔ 🍽️ 裝碟`;
    }
    if (itemObj.kind === 'plate') {
      if (!itemObj.ingredients.length) return '乾淨碟 ➔ 🍽️ 盛裝食材';
      const done = levelData ? this.matchCompletedRecipe(itemObj, levelData) : null;
      if (done) return `${done.name} ➔ 🛎️ 出菜口！`;
      return `組裝 [${itemObj.ingredients.map((id) => window.ITEMS_META[id]?.badge || id).join('+')}]`;
    }
    return '';
  },

  // 取得菜式專屬處理設備圖示（用於極簡圖案訂單卡）
  getRecipeProcessIcon(recipe) {
    if (!recipe) return '';
    if (recipe.rawParts) {
      if (recipe.rawParts.includes('dough_flat')) return '🔥'; // 焗爐
      if (recipe.rawParts.includes('dimsum_wrapper')) return '♨️'; // 竹蒸籠
    }
    if (recipe.ingredients.includes('fries_cooked') || recipe.ingredients.includes('tempura_cooked')) return '🍟';
    return '';
  },

  getBadges(itemObj) {
    if (!itemObj) return [];
    if (itemObj.kind === 'plate') return itemObj.ingredients.map((id) => window.ITEMS_META[id]?.badge || id);
    if (itemObj.kind === 'raw_pizza') return itemObj.parts.map((id) => window.ITEMS_META[id]?.badge || id);
    if (itemObj.kind === 'raw_dimsum') return itemObj.parts.map((id) => window.ITEMS_META[id]?.badge || id);
    return [];
  }
};

/**
 * 建議 #9：餐廳金幣商店與永久廚具升級系統 (ShopManager)
 */
window.SHOP_UPGRADES = [
  {
    id: 'nonstick',
    icon: '🍳',
    name: '不沾鍋黃金塗層',
    desc: '所有鍋具、炸爐、焗爐與蒸籠的防燒焦寬限每級 +2.5 秒',
    costs: [80, 160, 280],
    perLevelText: (lv) => `防焦寬限 +${(lv * 2.5).toFixed(1)}s`
  },
  {
    id: 'knife',
    icon: '🔪',
    name: '職人鍛造主廚刀',
    desc: '全角色在砧板切菜速度每級 +12%',
    costs: [90, 180, 300],
    perLevelText: (lv) => `切菜速度 +${lv * 12}%`
  },
  {
    id: 'dishwasher',
    icon: '🫧',
    name: '高壓自動洗碗機',
    desc: '洗碗槽清洗與拖乾地板積水速度每級 +20%',
    costs: [80, 150, 250],
    perLevelText: (lv) => `清潔速度 +${lv * 20}%`
  },
  {
    id: 'burner',
    icon: '🔥',
    name: '商業級猛火灶頭',
    desc: '所有烹調設備（鍋／炸爐／焗爐／鑊／蒸籠）速度每級 +10%',
    costs: [100, 200, 340],
    perLevelText: (lv) => `烹調速度 +${lv * 10}%`
  },
  {
    id: 'shoes',
    icon: '👟',
    name: '防滑極速廚房鞋',
    desc: '全角色移動速度每級 +8%',
    costs: [90, 170, 280],
    perLevelText: (lv) => `移動速度 +${lv * 8}%`
  },
  {
    id: 'decor',
    icon: '💰',
    name: '米芝蓮豪華餐桌佈置',
    desc: '所有客人結帳金幣與上菜小費每級 +15%',
    costs: [120, 220, 360],
    perLevelText: (lv) => `金幣與小費 +${lv * 15}%`
  }
];

window.ShopManager = {
  WALLET_KEY: 'op64_wallet_coins',
  UPGRADES_KEY: 'op64_shop_upgrades',
  CHECKIN_KEY: 'op64_last_checkin',

  getCoins() {
    try {
      const raw = localStorage.getItem(this.WALLET_KEY);
      if (raw === null) {
        // 新手開張啟動資金 100 金幣，讓玩家首局前後就能體驗商店樂趣！
        localStorage.setItem(this.WALLET_KEY, '100');
        return 100;
      }
      return Math.max(0, parseInt(raw, 10) || 0);
    } catch (_) { return 100; }
  },

  addCoins(amount) {
    const next = Math.max(0, this.getCoins() + Math.round(amount));
    try { localStorage.setItem(this.WALLET_KEY, String(next)); } catch (_) {}
    return next;
  },

  getUpgrades() {
    try {
      return JSON.parse(localStorage.getItem(this.UPGRADES_KEY) || '{}');
    } catch (_) { return {}; }
  },

  getLevel(upgradeId) {
    return this.getUpgrades()[upgradeId] || 0;
  },

  buyUpgrade(upgradeId) {
    const def = window.SHOP_UPGRADES.find((u) => u.id === upgradeId);
    if (!def) return { ok: false, reason: '找不到此升級項目' };
    const lv = this.getLevel(upgradeId);
    if (lv >= def.costs.length) return { ok: false, reason: '已升級至最高等級 (MAX)！' };
    const cost = def.costs[lv];
    const coins = this.getCoins();
    if (coins < cost) return { ok: false, reason: `金幣不足！還差 ${cost - coins} 🪙` };

    this.addCoins(-cost);
    const up = this.getUpgrades();
    up[upgradeId] = lv + 1;
    try { localStorage.setItem(this.UPGRADES_KEY, JSON.stringify(up)); } catch (_) {}
    return { ok: true, newLevel: lv + 1, remaining: this.getCoins() };
  },

  canDailyCheckIn() {
    const today = window.DailyChallengeManager.getTodayKey();
    try { return localStorage.getItem(this.CHECKIN_KEY) !== today; } catch (_) { return true; }
  },

  claimDailyCheckIn() {
    if (!this.canDailyCheckIn()) return { ok: false, reason: '今日已領取過簽到金幣囉！' };
    const today = window.DailyChallengeManager.getTodayKey();
    try { localStorage.setItem(this.CHECKIN_KEY, today); } catch (_) {}
    const total = this.addCoins(150);
    return { ok: true, reward: 150, total };
  },

  getModifiers() {
    const u = this.getUpgrades();
    return {
      burnGraceAdd: (u.nonstick || 0) * 2.5,
      chopMult: 1 + (u.knife || 0) * 0.12,
      washMult: 1 + (u.dishwasher || 0) * 0.20,
      cookMult: 1 + (u.burner || 0) * 0.10,
      speedMult: 1 + (u.shoes || 0) * 0.08,
      coinTipMult: 1 + (u.decor || 0) * 0.15
    };
  }
};

/**
 * 建議 #10：每日挑戰賽 (DailyChallengeManager) 與榮譽排行榜 (LeaderboardManager)
 */
window.DailyChallengeManager = {
  DONE_KEY: 'op64_daily_cleared',

  getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },

  getTodayChallenge() {
    const key = this.getTodayKey();
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;

    const lv = window.LEVELS_DATA[hash % window.LEVELS_DATA.length];
    const modifiers = [
      {
        id: 'vip_surge',
        title: '👑 VIP 美食評鑑日',
        desc: 'VIP 雙倍評論家出現率大幅提升，搶先服務拿爆量積分！',
        vipChance: 0.55,
        feverStreak: 3,
        hazardRewardMult: 1.0
      },
      {
        id: 'fast_fever',
        title: '🔥 極速狂熱派對日',
        desc: '僅需 2 連擊即可觸發 FEVER 1.5 倍狂熱模式！',
        vipChance: 0.35,
        feverStreak: 2,
        hazardRewardMult: 1.2
      },
      {
        id: 'hazard_bounty',
        title: '🛡️ 衛生大作戰懸賞日',
        desc: '處理老鼠與積水獲得雙倍獎勵分數，VIP 評論家亦會造訪！',
        vipChance: 0.38,
        feverStreak: 3,
        hazardRewardMult: 2.0
      }
    ];
    const mod = modifiers[(hash >> 3) % modifiers.length];
    const targetScore = lv.starTargets[1]; // 以二星分數作為每日挑戰達標線
    const rewardCoins = 200;

    return {
      dateKey: key,
      levelId: lv.id,
      levelName: lv.name,
      levelIcon: lv.icon,
      modifier: mod,
      targetScore,
      rewardCoins,
      cleared: this.isClearedToday()
    };
  },

  isClearedToday() {
    try { return localStorage.getItem(this.DONE_KEY) === this.getTodayKey(); } catch (_) { return false; }
  },

  markClearedToday() {
    if (this.isClearedToday()) return false;
    try { localStorage.setItem(this.DONE_KEY, this.getTodayKey()); } catch (_) {}
    window.ShopManager.addCoins(200);
    return true;
  }
};

window.LeaderboardManager = {
  KEY: 'op64_leaderboard_v1',

  getAll() {
    try {
      const arr = JSON.parse(localStorage.getItem(this.KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  },

  recordEntry(entry) {
    const list = this.getAll();
    list.push({
      id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      nickname: entry.nickname || '主廚',
      charId: entry.charId || 'chef_male',
      levelId: entry.levelId || 'level1',
      playMode: entry.playMode || 'solo',
      isDaily: !!entry.isDaily,
      dateKey: window.DailyChallengeManager.getTodayKey(),
      score: entry.score || 0,
      maxStreak: entry.maxStreak || 0,
      vipServed: entry.vipServed || 0,
      completedOrders: entry.completedOrders || 0
    });
    // 僅保留前 80 筆高分紀錄，保持儲存輕量
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, 80);
    try { localStorage.setItem(this.KEY, JSON.stringify(trimmed)); } catch (_) {}
    return trimmed;
  },

  getTopForTab(tab) {
    const all = this.getAll();
    const today = window.DailyChallengeManager.getTodayKey();
    if (tab === 'daily') {
      return all.filter((e) => e.isDaily && e.dateKey === today).sort((a, b) => b.score - a.score).slice(0, 10);
    }
    if (tab === 'streak') {
      return [...all].sort((a, b) => b.maxStreak - a.maxStreak || b.score - a.score).slice(0, 10);
    }
    return all.filter((e) => e.levelId === tab).sort((a, b) => b.score - a.score).slice(0, 10);
  }
};
