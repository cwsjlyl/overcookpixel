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
  REPAIR_DURATION: 1.5,
  DIRTY_RETURN_DELAY: 5.0,
  MOP_DURATION: 1.2,
  FEVER_STREAK: 3,
  FEVER_DURATION: 15.0,
  ENDLESS_START_SEC: 65,
  ENDLESS_MAX_HEARTS: 5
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
  },
  {
    id: 'robot',
    name: '機甲廚神',
    sprite: 'char_robot',
    perkTitle: '機械超頻',
    perkDesc: '自動切片機 +40%、免疫減速',
    mods: { speed: 1.04, chop: 1.05, cook: 1.08, slicer: 1.40, wash: 1.05, tip: 1.0, burnGrace: 1.0, waterImmune: true, beltImmune: true, ratBonus: 1.0 }
  },
  {
    id: 'ninja',
    name: '影刃忍者',
    sprite: 'char_ninja',
    perkTitle: '瞬步雙刀',
    perkDesc: '移速 +12%、切菜 +15%、清危機 +40%',
    mods: { speed: 1.12, chop: 1.15, cook: 1.0, wash: 1.40, tip: 1.0, burnGrace: 0, waterImmune: false, ratBonus: 1.5 }
  },
  {
    id: 'cat',
    name: '招財貓店長',
    sprite: 'char_cat',
    perkTitle: '招財進寶',
    perkDesc: '金幣 +35%、2連擊即開狂熱',
    mods: { speed: 1.05, chop: 1.0, cook: 1.0, wash: 1.0, tip: 1.08, coinMult: 1.35, feverStreak: 2, feverBonusSec: 3, burnGrace: 0, waterImmune: false, ratBonus: 1.4 }
  },
  {
    id: 'hunter',
    name: '獵魔神父',
    sprite: 'char_hunter',
    perkTitle: '驅魔聖光',
    perkDesc: '蝙蝠不敢靠近、驅逐蝙蝠/老鼠 2.5 倍分、切菜 +12%',
    mods: { speed: 1.05, chop: 1.12, cook: 1.0, wash: 1.0, tip: 1.0, batRepel: true, ratBonus: 2.5, burnGrace: 0, waterImmune: false }
  },
  {
    id: 'taoist',
    name: '茅山道長',
    sprite: 'char_taoist',
    perkTitle: '鎮魂金符',
    perkDesc: '完全免疫殭屍咬傷減速、貼符驅鬼 +50分、烹調 +10%',
    mods: { speed: 1.03, chop: 1.0, cook: 1.10, wash: 1.0, tip: 1.0, zombieImmune: true, zombieBonus: 50, burnGrace: 0, waterImmune: false, ratBonus: 1.2 }
  },
  {
    id: 'kungfu',
    name: '功夫大師',
    sprite: 'char_kungfu',
    perkTitle: '截拳閃避',
    perkDesc: '免疫李小龍擊暈、移速 +14%、鑊與煎鍋 +15%',
    mods: { speed: 1.14, chop: 1.05, cook: 1.15, wash: 1.0, tip: 1.0, stunImmune: true, burnGrace: 0, waterImmune: false, ratBonus: 1.3 }
  },
  {
    id: 'elf',
    name: '聖誕馴鹿精靈',
    sprite: 'char_elf',
    perkTitle: '馴鹿禮遇',
    perkDesc: '聖誕老人多來 +35%、冰面極速、金幣 +25%',
    mods: { speed: 1.06, chop: 1.05, cook: 1.0, wash: 1.0, tip: 1.06, coinMult: 1.25, santaBoost: 1.35, iceBoost: 1.15, burnGrace: 0, waterImmune: true, ratBonus: 1.0 }
  },
  {
    id: 'captain',
    name: '孤島船長',
    sprite: 'char_captain',
    perkTitle: '順風航行',
    perkDesc: '孤島小船隔岸好抓且航速更快、洗碗與搶修 +35%',
    mods: { speed: 1.07, chop: 1.05, cook: 1.05, wash: 1.35, repairBonus: 1.35, boatReach: true, tip: 1.0, burnGrace: 0, waterImmune: true, ratBonus: 1.0 }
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
  siumai_cooked:      { id: 'siumai_cooked', name: '蟹籽鮮蝦燒賣', badge: '燒賣', sprite: 'item_siumai', color: 0xf59e0b, platable: true },

  // ===== 第 5 關：冰雪甜點屋（滑冰加速道＋甜品烘烤） =====
  batter_raw:        { id: 'batter_raw', name: '甜品麵糊', badge: '麵糊', sprite: 'item_batter_raw', color: 0xfef3c7, cookIn: 'oven', cookTo: 'waffle_cooked', cookTime: 4.0, cookMap: { oven: { to: 'waffle_cooked', time: 4.0 }, stove: { to: 'pancake_cooked', time: 4.0 } } },
  waffle_cooked:     { id: 'waffle_cooked', name: '金黃窩夫', badge: '窩夫', sprite: 'item_waffle_cooked', color: 0xf59e0b, platable: true },
  pancake_cooked:    { id: 'pancake_cooked', name: '鬆軟班戟', badge: '班戟', sprite: 'item_pancake_cooked', color: 0xd97706, platable: true },
  strawberry_raw:    { id: 'strawberry_raw', name: '新鮮士多啤梨', badge: '士多啤梨', sprite: 'item_strawberry_raw', color: 0xef4444, chopTo: 'strawberry_sliced', sliceable: true },
  strawberry_sliced: { id: 'strawberry_sliced', name: '士多啤梨片', badge: '莓片', sprite: 'item_strawberry_sliced', color: 0xf87171, platable: true, noCookPlatable: true },
  banana_raw:        { id: 'banana_raw', name: '香甜香蕉', badge: '香蕉', sprite: 'item_banana_raw', color: 0xfacc15, chopTo: 'banana_sliced', sliceable: true },
  banana_sliced:     { id: 'banana_sliced', name: '香蕉切片', badge: '蕉片', sprite: 'item_banana_sliced', color: 0xfef08a, platable: true, noCookPlatable: true },
  cream:             { id: 'cream', name: '鮮打忌廉', badge: '忌廉', sprite: 'item_cream', color: 0xf8fafc, platable: true },
  choco_sauce:       { id: 'choco_sauce', name: '香濃朱古力醬', badge: '朱古力', sprite: 'item_choco_sauce', color: 0x78350f, platable: true },

  // ===== 第 6 關：火山燒烤屋（熔岩隔岸＋猛火快烤） =====
  wagyu_raw:          { id: 'wagyu_raw', name: '頂級生和牛', badge: '生和牛', sprite: 'item_wagyu_raw', color: 0xdc2626, chopTo: 'wagyu_sliced', sliceable: true },
  wagyu_sliced:       { id: 'wagyu_sliced', name: '厚切和牛片', badge: '和牛片', sprite: 'item_wagyu_sliced', color: 0xf87171, cookIn: 'stove', cookTo: 'wagyu_cooked', cookTime: 4.0 },
  wagyu_cooked:       { id: 'wagyu_cooked', name: '火山烤和牛', badge: '烤和牛', sprite: 'item_wagyu_cooked', color: 0x7c2d12, platable: true },
  chicken_raw:        { id: 'chicken_raw', name: '新鮮雞柳', badge: '生雞', sprite: 'item_chicken_raw', color: 0xfecaca, chopTo: 'chicken_skewer_raw' },
  chicken_skewer_raw: { id: 'chicken_skewer_raw', name: '生雞肉串', badge: '生雞串', sprite: 'item_chicken_skewer_raw', color: 0xfda4af, cookIn: 'wok', cookTo: 'chicken_cooked', cookTime: 4.0 },
  chicken_cooked:     { id: 'chicken_cooked', name: '炭燒雞肉串', badge: '烤雞串', sprite: 'item_chicken_cooked', color: 0xb45309, platable: true },
  pepper_raw:         { id: 'pepper_raw', name: '彩椒雙拼', badge: '彩椒', sprite: 'item_pepper_raw', color: 0x16a34a, chopTo: 'pepper_sliced', sliceable: true },
  pepper_sliced:      { id: 'pepper_sliced', name: '彩椒圈', badge: '彩椒片', sprite: 'item_pepper_sliced', color: 0x4ade80, platable: true, noCookPlatable: true },
  garlic_raw:         { id: 'garlic_raw', name: '原粒蒜頭', badge: '蒜頭', sprite: 'item_garlic_raw', color: 0xf5f5f4, chopTo: 'garlic_sliced', sliceable: true },
  garlic_sliced:      { id: 'garlic_sliced', name: '金黃蒜片', badge: '蒜片', sprite: 'item_garlic_sliced', color: 0xfde68a, platable: true, noCookPlatable: true },
  bbq_sauce:          { id: 'bbq_sauce', name: '秘製黑椒燒烤醬', badge: '燒烤醬', sprite: 'item_bbq_sauce', color: 0x451a03, platable: true },

  // ===== 第 7 關：太空拉麵艦（光能傳送帶＋拉麵吉列豬扒） =====
  ramen_raw:     { id: 'ramen_raw', name: '生拉麵團', badge: '生拉麵', sprite: 'item_ramen_raw', color: 0xfde68a, cookIn: 'wok', cookTo: 'ramen_cooked', cookTime: 4.0 },
  ramen_cooked:  { id: 'ramen_cooked', name: '濃湯豚骨麵', badge: '熟拉麵', sprite: 'item_ramen_cooked', color: 0xf59e0b, platable: true },
  pork_raw:      { id: 'pork_raw', name: '厚切生豚肉', badge: '生豬扒', sprite: 'item_pork_raw', color: 0xfca5a5, chopTo: 'pork_breaded' },
  pork_breaded:  { id: 'pork_breaded', name: '沾粉豬扒', badge: '沾粉扒', sprite: 'item_pork_breaded', color: 0xfef3c7, cookIn: 'fryer', cookTo: 'katsu_cooked', cookTime: 4.0 },
  katsu_cooked:  { id: 'katsu_cooked', name: '脆皮吉列豬扒', badge: '吉列扒', sprite: 'item_katsu_cooked', color: 0xd97706, platable: true },
  egg_raw:       { id: 'egg_raw', name: '溫泉蛋', badge: '溫泉蛋', sprite: 'item_egg_raw', color: 0xd6a676, chopTo: 'egg_halved', sliceable: true },
  egg_halved:    { id: 'egg_halved', name: '溏心蛋', badge: '溏心蛋', sprite: 'item_egg_halved', color: 0xfb923c, platable: true, noCookPlatable: true },
  corn_raw:      { id: 'corn_raw', name: '原條甜粟米', badge: '粟米', sprite: 'item_corn_raw', color: 0xfacc15, chopTo: 'corn_kernels', sliceable: true },
  corn_kernels:  { id: 'corn_kernels', name: '金黃粟米粒', badge: '粟米粒', sprite: 'item_corn_kernels', color: 0xfde047, platable: true, noCookPlatable: true },

  // ===== 第 8 關：吸血鬼城堡（蝙蝠突襲偷食） =====
  blood_tomato_raw:    { id: 'blood_tomato_raw', name: '血紅蕃茄', badge: '血蕃茄', sprite: 'item_blood_tomato_raw', color: 0xdc2626, chopTo: 'blood_tomato_chop', sliceable: true },
  blood_tomato_chop:   { id: 'blood_tomato_chop', name: '切丁血蕃茄', badge: '茄丁', sprite: 'item_blood_tomato_chop', color: 0xef4444, cookIn: 'stove', cookTo: 'blood_soup_cooked', cookTime: 4.0 },
  blood_soup_cooked:   { id: 'blood_soup_cooked', name: '紅寶石濃湯', badge: '紅寶湯', sprite: 'item_blood_soup_cooked', color: 0xb91c1c, platable: true },
  garlic_dough_raw:    { id: 'garlic_dough_raw', name: '蒜香麵團', badge: '蒜麵團', sprite: 'item_garlic_dough_raw', color: 0xfef3c7, chopTo: 'garlic_dough_chop', sliceable: true },
  garlic_dough_chop:   { id: 'garlic_dough_chop', name: '切條蒜包', badge: '生蒜包', sprite: 'item_garlic_dough_chop', color: 0xfde68a, cookIn: 'oven', cookTo: 'garlic_bread_cooked', cookTime: 4.0 },
  garlic_bread_cooked: { id: 'garlic_bread_cooked', name: '黃金蒜蓉包', badge: '蒜蓉包', sprite: 'item_garlic_bread_cooked', color: 0xd97706, platable: true },
  bat_berry_raw:       { id: 'bat_berry_raw', name: '古堡夜莓', badge: '夜莓', sprite: 'item_bat_berry_raw', color: 0x6d28d9, chopTo: 'bat_berry_sliced', sliceable: true },
  bat_berry_sliced:    { id: 'bat_berry_sliced', name: '夜莓切片', badge: '夜莓片', sprite: 'item_bat_berry_sliced', color: 0x8b5cf6, platable: true, noCookPlatable: true },
  vamp_steak_raw:      { id: 'vamp_steak_raw', name: '古堡菲力牛', badge: '古堡牛', sprite: 'item_vamp_steak_raw', color: 0x991b1b, cookIn: 'stove', cookTo: 'vamp_steak_cooked', cookTime: 4.0 },
  vamp_steak_cooked:   { id: 'vamp_steak_cooked', name: '炙烤菲力牛扒', badge: '菲力扒', sprite: 'item_vamp_steak_cooked', color: 0x7c2d12, platable: true },
  wine_grape:          { id: 'wine_grape', name: '紅酒秘製醬', badge: '紅酒醬', sprite: 'item_wine_grape', color: 0x881337, platable: true },

  // ===== 第 9 關：殭屍中國城（跳跳殭屍追逐咬人減速） =====
  sticky_raw:      { id: 'sticky_raw', name: '生糯米雞料', badge: '糯米料', sprite: 'item_sticky_raw', color: 0x4d7c0f, chopTo: 'sticky_prep', sliceable: true },
  sticky_prep:     { id: 'sticky_prep', name: '包好糯米雞', badge: '生糯雞', sprite: 'item_sticky_prep', color: 0x65a30d, cookIn: 'steamer', cookTo: 'sticky_cooked', cookTime: 4.2 },
  sticky_cooked:   { id: 'sticky_cooked', name: '鎮魂荷葉糯米雞', badge: '糯米雞', sprite: 'item_sticky_cooked', color: 0xd97706, platable: true },
  tofu_raw:        { id: 'tofu_raw', name: '白玉老豆腐', badge: '白豆腐', sprite: 'item_tofu_raw', color: 0xfefce8, chopTo: 'tofu_chop', sliceable: true },
  tofu_chop:       { id: 'tofu_chop', name: '切塊豆腐', badge: '豆腐粒', sprite: 'item_tofu_chop', color: 0xfef9c3, cookIn: 'fryer', cookTo: 'tofu_fried', cookTime: 3.8 },
  tofu_fried:      { id: 'tofu_fried', name: '金黃脆皮豆腐', badge: '脆豆腐', sprite: 'item_tofu_fried', color: 0xf59e0b, platable: true },
  chili_raw:       { id: 'chili_raw', name: '朝天紅辣椒', badge: '辣椒', sprite: 'item_chili_raw', color: 0xdc2626, chopTo: 'chili_sliced', sliceable: true },
  chili_sliced:    { id: 'chili_sliced', name: '鮮辣紅椒圈', badge: '辣椒圈', sprite: 'item_chili_sliced', color: 0xef4444, platable: true, noCookPlatable: true },
  duck_raw:        { id: 'duck_raw', name: '秘製生鴨胸', badge: '生鴨胸', sprite: 'item_duck_raw', color: 0xb91c1c, chopTo: 'duck_chop', sliceable: true },
  duck_chop:       { id: 'duck_chop', name: '生鴨片', badge: '生鴨片', sprite: 'item_duck_chop', color: 0xf87171, cookIn: 'wok', cookTo: 'duck_cooked', cookTime: 4.0 },
  duck_cooked:     { id: 'duck_cooked', name: '夜市香酥烤鴨', badge: '香酥鴨', sprite: 'item_duck_cooked', color: 0x92400e, platable: true },
  herbs_tea:       { id: 'herbs_tea', name: '古法八寶涼茶', badge: '涼茶', sprite: 'item_herbs_tea', color: 0x78350f, platable: true },

  // ===== 第 10 關：香港大排檔（香港特色小食 ＋ 李小龍追逐擊暈2秒） =====
  fishball_raw:    { id: 'fishball_raw', name: '彈牙生魚蛋', badge: '生魚蛋', sprite: 'item_fishball_raw', color: 0xfef3c7, cookIn: 'wok', cookTo: 'curry_fishball', cookTime: 3.8 },
  curry_fishball:  { id: 'curry_fishball', name: '陳皮咖哩魚蛋', badge: '咖哩魚蛋', sprite: 'item_curry_fishball', color: 0xea580c, platable: true },
  egglet_batter:   { id: 'egglet_batter', name: '雞蛋仔蛋漿', badge: '蛋仔漿', sprite: 'item_egglet_batter', color: 0xfde68a, cookIn: 'stove', cookTo: 'egglet_cooked', cookTime: 4.0 },
  egglet_cooked:   { id: 'egglet_cooked', name: '黃金脆雞蛋仔', badge: '雞蛋仔', sprite: 'item_egglet_cooked', color: 0xd97706, platable: true },
  pinebun_raw:     { id: 'pinebun_raw', name: '生菠蘿包麵團', badge: '生菠蘿包', sprite: 'item_pinebun_raw', color: 0xfef3c7, cookIn: 'oven', cookTo: 'pinebun_cooked', cookTime: 4.0 },
  pinebun_cooked:  { id: 'pinebun_cooked', name: '新鮮出爐菠蘿包', badge: '菠蘿包', sprite: 'item_pinebun_cooked', color: 0xf59e0b, platable: true },
  butter_raw:      { id: 'butter_raw', name: '冰凍厚牛油塊', badge: '牛油塊', sprite: 'item_butter_raw', color: 0xfef08a, chopTo: 'butter_sliced', sliceable: true },
  butter_sliced:   { id: 'butter_sliced', name: '冰鎮厚切牛油', badge: '厚牛油', sprite: 'item_butter_sliced', color: 0xfacc15, platable: true, noCookPlatable: true },
  hk_milktea:      { id: 'hk_milktea', name: '港式絲襪奶茶', badge: '絲襪奶茶', sprite: 'item_hk_milktea', color: 0x92400e, platable: true },

  // ===== 第 11 關：聖誕雪地（聖誕老人驚喜空降送備好食材） =====
  turkey_raw:       { id: 'turkey_raw', name: '聖誕生火雞', badge: '生火雞', sprite: 'item_turkey_raw', color: 0xfecaca, chopTo: 'turkey_prep' },
  turkey_prep:      { id: 'turkey_prep', name: '醃好火雞排', badge: '醃火雞', sprite: 'item_turkey_prep', color: 0xfca5a5, cookIn: 'oven', cookTo: 'turkey_cooked', cookTime: 4.2 },
  turkey_cooked:    { id: 'turkey_cooked', name: '金黃烤火雞', badge: '烤火雞', sprite: 'item_turkey_cooked', color: 0xb45309, platable: true },
  ginger_raw:       { id: 'ginger_raw', name: '薑餅麵團', badge: '薑餅團', sprite: 'item_ginger_raw', color: 0x92400e, chopTo: 'ginger_cut', sliceable: true },
  ginger_cut:       { id: 'ginger_cut', name: '生薑餅人', badge: '生薑餅', sprite: 'item_ginger_cut', color: 0xb45309, cookIn: 'oven', cookTo: 'ginger_cooked', cookTime: 3.8 },
  ginger_cooked:    { id: 'ginger_cooked', name: '糖霜薑餅人', badge: '薑餅人', sprite: 'item_ginger_cooked', color: 0xd97706, platable: true },
  cranberry_raw:    { id: 'cranberry_raw', name: '鮮紅蔓越莓', badge: '紅莓果', sprite: 'item_cranberry_raw', color: 0xdc2626, chopTo: 'cranberry_sliced', sliceable: true },
  cranberry_sliced: { id: 'cranberry_sliced', name: '聖誕紅莓醬', badge: '紅莓醬', sprite: 'item_cranberry_sliced', color: 0xef4444, platable: true, noCookPlatable: true },
  mash_raw:         { id: 'mash_raw', name: '奶油薯仔料', badge: '生薯仔', sprite: 'item_mash_raw', color: 0xfef3c7, cookIn: 'stove', cookTo: 'mash_cooked', cookTime: 3.8 },
  mash_cooked:      { id: 'mash_cooked', name: '香滑牛油薯蓉', badge: '牛油薯蓉', sprite: 'item_mash_cooked', color: 0xfde68a, platable: true },
  cocoa_cup:        { id: 'cocoa_cup', name: '棉花糖熱朱古力', badge: '熱可可', sprite: 'item_cocoa_cup', color: 0x78350f, platable: true },

  // ===== 第 12 關：兩座孤島（左右分工 ＋ 5 艘由上而下漂流小船傳餐） =====
  coconut_raw:       { id: 'coconut_raw', name: '熱帶青椰子', badge: '青椰子', sprite: 'item_coconut_raw', color: 0x65a30d, chopTo: 'coconut_sliced', sliceable: true },
  coconut_sliced:    { id: 'coconut_sliced', name: '鮮甜椰肉片', badge: '椰肉片', sprite: 'item_coconut_sliced', color: 0xf8fafc, platable: true, noCookPlatable: true },
  crab_raw:          { id: 'crab_raw', name: '生猛海藍蟹', badge: '生海蟹', sprite: 'item_crab_raw', color: 0x0284c7, chopTo: 'crab_chop' },
  crab_chop:         { id: 'crab_chop', name: '切好海蟹件', badge: '蟹件', sprite: 'item_crab_chop', color: 0xf97316, cookIn: 'stove', cookTo: 'crab_cooked', cookTime: 4.0 },
  crab_cooked:       { id: 'crab_cooked', name: '香烤黃金蟹', badge: '黃金蟹', sprite: 'item_crab_cooked', color: 0xea580c, platable: true },
  pineapple_raw:     { id: 'pineapple_raw', name: '金鑽熱帶菠蘿', badge: '大菠蘿', sprite: 'item_pineapple_raw', color: 0xeab308, chopTo: 'pineapple_sliced', sliceable: true },
  pineapple_sliced:  { id: 'pineapple_sliced', name: '多汁菠蘿片', badge: '菠蘿片', sprite: 'item_pineapple_sliced', color: 0xfacc15, platable: true, noCookPlatable: true },
  island_fish_raw:   { id: 'island_fish_raw', name: '鮮撈海魚', badge: '鮮海魚', sprite: 'item_island_fish_raw', color: 0x64748b, chopTo: 'island_fish_chop', sliceable: true },
  island_fish_chop:  { id: 'island_fish_chop', name: '鮮魚柳', badge: '生魚柳', sprite: 'item_island_fish_chop', color: 0xfca5a5, cookIn: 'fryer', cookTo: 'island_fish_fried', cookTime: 3.8 },
  island_fish_fried: { id: 'island_fish_fried', name: '黃金脆炸魚柳', badge: '炸魚柳', sprite: 'item_island_fish_fried', color: 0xf59e0b, platable: true },
  lime_herb:         { id: 'lime_herb', name: '青檸香草葉', badge: '青檸葉', sprite: 'item_lime_herb', color: 0x22c55e, platable: true }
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
  },
  {
    id: 'level5',
    index: 5,
    name: '冰雪甜點屋',
    englishName: 'Frosty Waffle & Parfait Café',
    badge: 'LEVEL 5',
    icon: '❄️',
    hazardSummary: '⛸️ 滑冰極速通道 (+35%移速) ＋ 雙切片機甜品狂潮',
    hazards: ['water'],
    equipmentLabels: ['滑冰加速道', '焗爐/煎鍋', '雙切片機'],
    starTargets: [340, 680, 1080],
    duration: 180,
    theme: {
      ambientHex: 0xdff4ff,
      accentCss: '#38bdf8',
      cardBg: 'linear-gradient(135deg, #103b5c 0%, #172542 100%)'
    },
    crates: ['batter_raw', 'strawberry_raw', 'banana_raw', 'cream', 'choco_sauce'],
    recipes: [
      {
        id: 'strawberry_waffle',
        name: '士多啤梨忌廉窩夫',
        points: 155,
        coins: 38,
        timeLimit: 95,
        sprite: 'dish_strawberry_waffle',
        ingredients: ['waffle_cooked', 'strawberry_sliced', 'cream'],
        stepSummary: '麵糊(焗爐4s) + 士多啤梨(切) + 鮮忌廉'
      },
      {
        id: 'choco_pancake',
        name: '朱古力香蕉班戟',
        points: 155,
        coins: 38,
        timeLimit: 95,
        sprite: 'dish_choco_pancake',
        ingredients: ['pancake_cooked', 'banana_sliced', 'choco_sauce'],
        stepSummary: '麵糊(平底鍋4s) + 香蕉(切) + 朱古力醬'
      },
      {
        id: 'berry_parfait',
        name: '莓果朱古力芭菲',
        points: 140,
        coins: 35,
        timeLimit: 90,
        sprite: 'dish_berry_parfait',
        ingredients: ['cream', 'strawberry_sliced', 'banana_sliced', 'choco_sauce'],
        stepSummary: '鮮忌廉 + 士多啤梨片 + 香蕉片 + 朱古力醬'
      }
    ],
    soloMap: [
      '##O#O#S#S#VD#',
      '1IIIIIIIIIIIW',
      '2...#A#C#...W',
      '3..I.....I..P',
      '4...#C#A#...P',
      '5IIIIIIIIIII#',
      '#...........T',
      '#############'
    ],
    versusMap: [
      '#O#S#O#V#|#V#O#S#O#',
      '1IIIIIIID|DIIIIIII1',
      '2..#A#..W|W..#A#..2',
      '3.......P|P.......3',
      '4..#C#..#|#..#C#..4',
      '5IIIIIII#|#IIIIIII5',
      '#..#A#..#|#..#A#..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level6',
    index: 6,
    name: '火山燒烤屋',
    englishName: 'Volcano Teppanyaki & Grill',
    badge: 'LEVEL 6',
    icon: '🌋',
    hazardSummary: '🌋 熔岩河石橋 ＋ 火山猛火爐具(烹調+20%) ＋ 偷吃鼠',
    hazards: ['rat'],
    cookSpeedBonus: 1.2,
    equipmentLabels: ['熔岩隔岸', '猛火烤盤', '大火鐵板'],
    starTargets: [360, 740, 1160],
    duration: 180,
    theme: {
      ambientHex: 0xffd7ba,
      accentCss: '#f97316',
      cardBg: 'linear-gradient(135deg, #521a0f 0%, #241010 100%)'
    },
    crates: ['wagyu_raw', 'chicken_raw', 'pepper_raw', 'garlic_raw', 'bbq_sauce'],
    recipes: [
      {
        id: 'volcano_wagyu_steak',
        name: '火山黑椒和牛扒',
        points: 170,
        coins: 44,
        timeLimit: 95,
        sprite: 'item_wagyu_cooked',
        ingredients: ['wagyu_cooked', 'garlic_sliced', 'bbq_sauce'],
        stepSummary: '生和牛(切→平底鍋) + 蒜片 + 燒烤醬'
      },
      {
        id: 'grilled_chicken_skewer',
        name: '炭燒彩椒雞肉串',
        points: 165,
        coins: 42,
        timeLimit: 95,
        sprite: 'item_chicken_cooked',
        ingredients: ['chicken_cooked', 'pepper_sliced', 'bbq_sauce'],
        stepSummary: '生雞(切串→大火鑊) + 彩椒片 + 燒烤醬'
      },
      {
        id: 'volcano_mixed_platter',
        name: '火山雙拼鐵板燒',
        points: 220,
        coins: 55,
        timeLimit: 110,
        sprite: 'dish_volcano_platter',
        ingredients: ['wagyu_cooked', 'chicken_cooked', 'pepper_sliced', 'garlic_sliced'],
        stepSummary: '烤和牛 + 烤雞串 + 彩椒片 + 蒜片'
      }
    ],
    soloMap: [
      '#S#S#L#K#KVD#',
      '1....=......W',
      '2..C.L.#A#..W',
      '3....=......P',
      '4..#.L.#C#..P',
      '5....=......#',
      '#....L......T',
      '#####L#######'
    ],
    versusMap: [
      '#SS#L#KV#|#VK#L#SS#',
      '1...=...D|D...=...1',
      '2.C.L.#.W|W.#.L.C.2',
      '3...=...P|P...=...3',
      '4.A.L.#.#|#.#.L.A.4',
      '5...=...#|#...=...5',
      '#.C.L...#|#...L.C.#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level7',
    index: 7,
    name: '太空拉麵艦',
    englishName: 'Starship Galactic Ramen & Bento',
    badge: 'LEVEL 7',
    icon: '🚀',
    hazardSummary: '⚡ 雙向光能傳送帶(順向+45%加速) ＋ 老鼠＆積水終極考驗',
    hazards: ['rat', 'water'],
    equipmentLabels: ['光能傳送帶', '拉麵湯鍋', '炸豬扒爐'],
    starTargets: [380, 780, 1220],
    duration: 180,
    theme: {
      ambientHex: 0xdae8ff,
      accentCss: '#818cf8',
      cardBg: 'linear-gradient(135deg, #1b1e4b 0%, #121226 100%)'
    },
    crates: ['ramen_raw', 'pork_raw', 'egg_raw', 'corn_raw', 'rice_raw'],
    recipes: [
      {
        id: 'tonkotsu_ramen',
        name: '黃金豚骨拉麵',
        points: 165,
        coins: 42,
        timeLimit: 95,
        sprite: 'dish_tonkotsu_ramen',
        ingredients: ['ramen_cooked', 'egg_halved', 'corn_kernels'],
        stepSummary: '生拉麵(大火鑊) + 溏心蛋(切) + 粟米粒(切)'
      },
      {
        id: 'katsu_bento',
        name: '酥脆吉列豬扒飯',
        points: 180,
        coins: 46,
        timeLimit: 100,
        sprite: 'dish_katsu_bento',
        ingredients: ['rice_cooked', 'katsu_cooked', 'egg_halved'],
        stepSummary: '白米(電飯煲) + 豬扒(切→炸爐) + 溏心蛋'
      },
      {
        id: 'galactic_combo',
        name: '宇宙豪華拉麵定食',
        points: 230,
        coins: 58,
        timeLimit: 115,
        sprite: 'dish_galactic_combo',
        ingredients: ['ramen_cooked', 'katsu_cooked', 'egg_halved', 'corn_kernels'],
        stepSummary: '熟拉麵 + 脆皮吉列扒 + 溏心蛋 + 粟米粒'
      }
    ],
    soloMap: [
      '#K#K#F#F#RVD#',
      '1>>>>>>>>>>>W',
      '2...#C#A#...W',
      '3...........P',
      '4...#R#C#...P',
      '5<<<<<<<<<<<#',
      '#...........T',
      '#############'
    ],
    versusMap: [
      '#K#F#R#V#|#V#R#F#K#',
      '1>>>>>>>D|D<<<<<<<1',
      '2..#C#..W|W..#C#..2',
      '3.......P|P.......3',
      '4..#A#..#|#..#A#..4',
      '5<<<<<<<#|#>>>>>>>5',
      '#..#C#..#|#..#C#..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level8',
    index: 8,
    name: '吸血鬼城堡',
    englishName: 'Dracula Gothic Castle Banquet',
    badge: 'LEVEL 8',
    icon: '🧛',
    hazardSummary: '🦇 吸血鬼蝙蝠突襲偷走食物！（點擊驅趕 +35分）',
    hazards: ['bat'],
    equipmentLabels: ['古堡煎鍋', '古堡焗爐', '自動切片機'],
    starTargets: [360, 740, 1150],
    duration: 180,
    theme: {
      ambientHex: 0xdec8ff,
      accentCss: '#a855f7',
      cardBg: 'linear-gradient(135deg, #32124a 0%, #170a24 100%)'
    },
    crates: ['blood_tomato_raw', 'garlic_dough_raw', 'bat_berry_raw', 'vamp_steak_raw', 'wine_grape'],
    recipes: [
      {
        id: 'ruby_soup_set',
        name: '紅寶石蕃茄濃湯',
        points: 165,
        coins: 42,
        timeLimit: 95,
        sprite: 'item_blood_soup_cooked',
        ingredients: ['blood_soup_cooked', 'garlic_bread_cooked'],
        stepSummary: '血蕃茄(切→鍋) + 蒜麵團(切→焗爐)'
      },
      {
        id: 'castle_steak',
        name: '古堡紅酒菲力扒',
        points: 185,
        coins: 48,
        timeLimit: 100,
        sprite: 'item_vamp_steak_cooked',
        ingredients: ['vamp_steak_cooked', 'wine_grape', 'bat_berry_sliced'],
        stepSummary: '古堡牛(平底鍋) + 紅酒醬 + 夜莓(切)'
      },
      {
        id: 'dracula_banquet',
        name: '德古拉深夜全餐',
        points: 240,
        coins: 60,
        timeLimit: 115,
        sprite: 'dish_dracula_banquet',
        ingredients: ['blood_soup_cooked', 'vamp_steak_cooked', 'garlic_bread_cooked', 'wine_grape'],
        stepSummary: '紅寶湯 + 菲力扒 + 蒜蓉包 + 紅酒醬'
      }
    ],
    soloMap: [
      '#S#S#O#O##VD#',
      '1...........W',
      '2..#C#.#A#..W',
      '3...........P',
      '4..###.###..P',
      '5...........#',
      '#...........T',
      '####C###C####'
    ],
    versusMap: [
      '#S#S#O#V#|#V#O#S#S#',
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
    id: 'level9',
    index: 9,
    name: '殭屍中國城',
    englishName: 'Jiangshi Midnight Chinatown',
    badge: 'LEVEL 9',
    icon: '🧟',
    hazardSummary: '🧟 跳跳殭屍追逐玩家（被咬減速 5s！點擊貼符驅逐 +40分）',
    hazards: ['zombie'],
    equipmentLabels: ['竹蒸籠', '炸爐/大火鑊', '自動切片機'],
    starTargets: [380, 760, 1180],
    duration: 180,
    theme: {
      ambientHex: 0xc9f2ec,
      accentCss: '#14b8a6',
      cardBg: 'linear-gradient(135deg, #10383a 0%, #0e1c24 100%)'
    },
    crates: ['sticky_raw', 'tofu_raw', 'chili_raw', 'duck_raw', 'herbs_tea'],
    recipes: [
      {
        id: 'spicy_tofu',
        name: '香辣黃金脆豆腐',
        points: 160,
        coins: 40,
        timeLimit: 95,
        sprite: 'item_tofu_fried',
        ingredients: ['tofu_fried', 'chili_sliced'],
        stepSummary: '白豆腐(切→炸爐) + 辣椒(切)'
      },
      {
        id: 'chinatown_duck',
        name: '夜市麻辣香酥鴨',
        points: 190,
        coins: 48,
        timeLimit: 100,
        sprite: 'item_duck_cooked',
        ingredients: ['duck_cooked', 'chili_sliced', 'herbs_tea'],
        stepSummary: '生鴨胸(切→鑊) + 辣椒圈 + 八寶涼茶'
      },
      {
        id: 'jiangshi_feast',
        name: '鎮魂糯米夜市席',
        points: 235,
        coins: 60,
        timeLimit: 115,
        sprite: 'item_sticky_cooked',
        ingredients: ['sticky_cooked', 'duck_cooked', 'tofu_fried'],
        stepSummary: '糯米雞(切→蒸籠) + 香酥鴨 + 脆豆腐'
      }
    ],
    soloMap: [
      '#M#M#F#K#KVD#',
      '1...........W',
      '2..#C#A#....W',
      '3...........P',
      '4....#C###..P',
      '5...........#',
      '#...........T',
      '####C###C####'
    ],
    versusMap: [
      '#M#F#K#V#|#V#K#F#M#',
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
    id: 'level10',
    index: 10,
    name: '香港大排檔',
    englishName: 'Hong Kong Neon Street Market',
    badge: 'LEVEL 10',
    icon: '🏙️',
    hazardSummary: '🥋 香港霓虹街景＋李小龍突襲追逐（打暈停 2 秒！點擊過招 +45分）',
    hazards: ['bruce'],
    hasHkNeon: true,
    equipmentLabels: ['港式大火鑊', '菠蘿包焗爐', '雞蛋仔煎盤'],
    starTargets: [380, 780, 1220],
    duration: 180,
    theme: {
      ambientHex: 0xdfffe8,
      accentCss: '#10b981',
      cardBg: 'linear-gradient(135deg, #0d3d33 0%, #1c162b 100%)'
    },
    crates: ['fishball_raw', 'egglet_batter', 'pinebun_raw', 'butter_raw', 'hk_milktea'],
    recipes: [
      {
        id: 'hk_curry_fishball',
        name: '咖哩魚蛋配奶茶',
        points: 165,
        coins: 42,
        timeLimit: 95,
        sprite: 'dish_hk_fishball_set',
        ingredients: ['curry_fishball', 'hk_milktea'],
        stepSummary: '生魚蛋(大火鑊) + 絲襪奶茶'
      },
      {
        id: 'hk_boloyau',
        name: '冰火菠蘿油',
        points: 175,
        coins: 45,
        timeLimit: 95,
        sprite: 'dish_hk_boloyau',
        ingredients: ['pinebun_cooked', 'butter_sliced'],
        stepSummary: '生菠蘿包(焗爐) + 牛油塊(切)'
      },
      {
        id: 'hk_egglet_set',
        name: '雞蛋仔下午茶餐',
        points: 215,
        coins: 54,
        timeLimit: 105,
        sprite: 'dish_hk_egglet_tea',
        ingredients: ['egglet_cooked', 'butter_sliced', 'hk_milktea'],
        stepSummary: '蛋仔漿(平底鍋) + 厚牛油 + 絲襪奶茶'
      }
    ],
    soloMap: [
      '#K#K#O#S#SVD#',
      '1...........W',
      '2..#A#.#C#..W',
      '3...........P',
      '4..###.###..P',
      '5...........#',
      '#...........T',
      '####C###C####'
    ],
    versusMap: [
      '#K#O#S#V#|#V#S#O#K#',
      '1.......D|D.......1',
      '2..#A#..W|W..#A#..2',
      '3.......P|P.......3',
      '4..#C#..#|#..#C#..4',
      '5.......#|#.......5',
      '#..#C#..#|#..#C#..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level11',
    index: 11,
    name: '聖誕雪地',
    englishName: 'Santa Snowy Wonderland',
    badge: 'LEVEL 11',
    icon: '🎅',
    hazardSummary: '🎅 聖誕老人驚喜空降送「已備好食材」＋ 冰雪滑道 (+35% 移速)',
    hazards: ['santa'],
    equipmentLabels: ['火雞焗爐', '薯蓉煎鍋', '聖誕禮物空投'],
    starTargets: [400, 800, 1260],
    duration: 180,
    theme: {
      ambientHex: 0xeaf6ff,
      accentCss: '#ef4444',
      cardBg: 'linear-gradient(135deg, #4f141e 0%, #123347 100%)'
    },
    crates: ['turkey_raw', 'ginger_raw', 'cranberry_raw', 'mash_raw', 'cocoa_cup'],
    recipes: [
      {
        id: 'xmas_ginger_cocoa',
        name: '薑餅人熱可可組',
        points: 165,
        coins: 42,
        timeLimit: 95,
        sprite: 'item_ginger_cooked',
        ingredients: ['ginger_cooked', 'cocoa_cup'],
        stepSummary: '薑餅團(切→焗爐) + 熱可可'
      },
      {
        id: 'xmas_turkey_plate',
        name: '烤火雞配紅莓薯蓉',
        points: 205,
        coins: 52,
        timeLimit: 105,
        sprite: 'item_turkey_cooked',
        ingredients: ['turkey_cooked', 'cranberry_sliced', 'mash_cooked'],
        stepSummary: '生火雞(切→焗爐) + 紅莓(切) + 薯蓉(鍋)'
      },
      {
        id: 'xmas_grand_feast',
        name: '聖誕平安夜大餐',
        points: 255,
        coins: 65,
        timeLimit: 115,
        sprite: 'dish_xmas_feast',
        ingredients: ['turkey_cooked', 'ginger_cooked', 'cranberry_sliced', 'cocoa_cup'],
        stepSummary: '烤火雞 + 薑餅人 + 紅莓醬 + 熱可可'
      }
    ],
    soloMap: [
      '#O#O#S#S##VD#',
      '1IIIIIIIIIIIW',
      '2..#C#.#A#..W',
      '3...........P',
      '4..#C#.#A#..P',
      '5IIIIIIIIIII#',
      '#...........T',
      '#############'
    ],
    versusMap: [
      '#O#O#S#V#|#V#S#O#O#',
      '1IIIIIIID|DIIIIIII1',
      '2..#C#..W|W..#C#..2',
      '3.......P|P.......3',
      '4..#A#..#|#..#A#..4',
      '5IIIIIII#|#IIIIIII5',
      '#..#C#..#|#..#C#..#',
      '#.......T|T.......#',
      '#########|#########'
    ]
  },
  {
    id: 'level12',
    index: 12,
    name: '兩座孤島',
    englishName: 'Twin Islands River Co-op',
    badge: 'LEVEL 12',
    icon: '🏝️',
    hazardSummary: '🚣 左右孤島分工協力！中間河流 5 艘小船由上而下漂流傳菜送餐！',
    hazards: [],
    isTwinIslands: true,
    riverColsSolo: [6],
    riverColsVersus: [4, 14],
    boatCount: 6,
    equipmentLabels: ['左島備料切菜', '5艘漂流小船', '右島烹調出餐'],
    starTargets: [360, 720, 1120],
    duration: 180,
    theme: {
      ambientHex: 0xfff0d4,
      accentCss: '#06b6d4',
      cardBg: 'linear-gradient(135deg, #0d4354 0%, #3b2d14 100%)'
    },
    crates: ['coconut_raw', 'crab_raw', 'pineapple_raw', 'island_fish_raw', 'lime_herb'],
    recipes: [
      {
        id: 'island_fried_fish',
        name: '孤島脆炸海魚柳',
        points: 170,
        coins: 44,
        timeLimit: 110,
        sprite: 'item_island_fish_fried',
        ingredients: ['island_fish_fried', 'lime_herb'],
        stepSummary: '左島切魚+青檸放小船 ➔ 右島炸魚裝碟出餐'
      },
      {
        id: 'island_crab_plate',
        name: '香烤菠蘿黃金蟹',
        points: 205,
        coins: 52,
        timeLimit: 120,
        sprite: 'item_crab_cooked',
        ingredients: ['crab_cooked', 'pineapple_sliced', 'lime_herb'],
        stepSummary: '左島切蟹+菠蘿+青檸放船 ➔ 右島烤蟹組裝'
      },
      {
        id: 'island_royal_feast',
        name: '雙島海皇椰香盛宴',
        points: 260,
        coins: 68,
        timeLimit: 130,
        sprite: 'dish_island_feast',
        ingredients: ['crab_cooked', 'island_fish_fried', 'coconut_sliced', 'pineapple_sliced'],
        stepSummary: '左島備齊蟹/魚/椰/菠蘿上船 ➔ 右島烹調合餐'
      }
    ],
    // 兩座完全隔河孤島：左島(0..5)備料切菜、中河(col 6) 5艘小船由上而下流動、右島(7..12)烹調/碟子/洗碗/出餐！
    soloMap: [
      '##C#A#~S#FVD#',
      '1.....~.....W',
      '2..#..~..#..W',
      '3.....~.....P',
      '4..C..~..S..P',
      '5.....~.....#',
      '#.....~.....T',
      '###T##~######'
    ],
    // 2v2 雙孤島對戰：紅隊(col 4 河道) vs 藍隊(col 14 河道)，每隊 2 人分守左右島！
    versusMap: [
      '#C#A~SVD#|#DVS~A#C#',
      '1...~...W|W...~...1',
      '2...~...P|P...~...2',
      '3.C.~.F.P|P.F.~.C.3',
      '4...~...#|#...~...4',
      '5...~...#|#...~...5',
      '#...~...T|T...~...#',
      '#T..~...#|#...~..T#',
      '####~####|####~####'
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
      if (m.cookMap) return `${m.badge} ➔ 🔥焗爐(窩夫) / 🍳煎鍋(班戟)`;
      if (m.cookIn === 'stove') return `${m.badge} ➔ 🍳 平底鍋`;
      if (m.cookIn === 'fryer') return `${m.badge} ➔ 🍟 炸爐`;
      if (m.cookIn === 'rice_cooker') return `${m.badge} ➔ 🍚 電飯煲`;
      if (m.cookIn === 'wok') return `${m.badge} ➔ 🥘 大火鑊`;
      if (m.cookIn === 'oven') return `${m.badge} ➔ 🔥 焗爐`;
      if (m.cookIn === 'steamer') return `${m.badge} ➔ ♨️ 竹蒸籠`;
      if (m.pizzaBase || m.pizzaTopping) return `${m.badge} ➔ 🍕 組生薄餅`;
      if (m.dimsumBase) return `${m.badge} ➔ ➕叉燒/蝦仁`;
      if (m.dimsumFilling && levelData?.id === 'level4') {
        return m.id === 'char_siu_diced' ? `${m.badge} ➔ 🥟 包叉燒包 / 🍽️ 炒飯` : `${m.badge} ➔ 🥟 包燒賣`;
      }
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
  },
  {
    id: 'slicer_motor',
    icon: '⚡',
    name: '超頻切片馬達',
    desc: '自動切片機運轉速度每級 +18%，備料效率狂飆',
    costs: [110, 210, 350],
    perLevelText: (lv) => `切片機加速 +${lv * 18}%`
  },
  {
    id: 'golden_wrench',
    icon: '🔧',
    name: '黃金極速維修扳手',
    desc: '搶修故障廚具速度每級 +35%，停電期間出菜再 +10% 分',
    costs: [100, 190, 320],
    perLevelText: (lv) => `搶修 +${lv * 35}% · 停電分 +${lv * 10}%`
  },
  {
    id: 'aroma_patience',
    icon: '⏳',
    name: '舒壓香薰候餐區',
    desc: '所有客人點餐耐心倒數時間每級 +12%，容錯空間大增',
    costs: [110, 210, 340],
    perLevelText: (lv) => `客人時限 +${lv * 12}%`
  }
];

/**
 * 商鋪 Tab 2：廚師外觀與特效裝備（一次購買，隨時自由穿戴／切換！）
 */
window.SHOP_COSMETICS = [
  {
    id: 'crown_gold',
    slot: 'hat',
    icon: '👑',
    name: '黃金米芝蓮皇冠',
    desc: '角色頭頂戴上閃耀金色小皇冠，盡顯星級主廚氣場！',
    cost: 180,
    previewColor: '#facc15'
  },
  {
    id: 'aura_rainbow',
    slot: 'aura',
    icon: '🌈',
    name: '七彩彩虹光輪',
    desc: '腳底圓環升級為動態流動七彩霓虹光圈（手機順暢無卡頓）',
    cost: 220,
    previewColor: '#38bdf8'
  },
  {
    id: 'aura_flame',
    slot: 'aura',
    icon: '🔥',
    name: '烈焰戰神光環',
    desc: '腳底燃起赤金熾熱光環，進入廚房氣勢壓倒全場！',
    cost: 300,
    previewColor: '#f97316'
  },
  {
    id: 'aura_frost',
    slot: 'aura',
    icon: '❄️',
    name: '極光冰晶光環',
    desc: '腳底散發透亮冰藍星芒，搭配冰雪甜點屋絕配！',
    cost: 280,
    previewColor: '#7dd3fc'
  },
  {
    id: 'trail_stardust',
    slot: 'trail',
    icon: '✨',
    name: '星塵閃耀步履',
    desc: '移動時腳步後方飄出輕量金色星塵粒子特效！',
    cost: 260,
    previewColor: '#fde047'
  }
];

/**
 * 商鋪 Tab 3：強力特殊能力裝備（永久解鎖，可自由啟用／關閉！）
 */
window.SHOP_ABILITIES = [
  {
    id: 'magnet_plates',
    icon: '🧲',
    name: '磁吸極速回碟系統',
    desc: '出菜後髒碟回流延後 +3 秒（減少爆槽），且每次洗淨額外 +15 分！',
    cost: 280
  },
  {
    id: 'hazard_shield',
    icon: '🛡️',
    name: '全廚房危機防護罩',
    desc: '老鼠／積水／廚具故障出現間隔延長 +35%，踩到積水減速減半！',
    cost: 340
  },
  {
    id: 'midas_touch',
    icon: '💎',
    name: '財神點金手套',
    desc: 'VIP 美食評論家登場率 +15%，且每完成一單額外獲得 +8 🪙！',
    cost: 380
  },
  {
    id: 'backup_gen',
    icon: '🔋',
    name: '緊急備用發電機',
    desc: '停電時間縮短 40%，停電期間主廚頭燈範圍加倍且全場烹調 +15%！',
    cost: 360
  }
];

window.ShopManager = {
  WALLET_KEY: 'op64_wallet_coins',
  UPGRADES_KEY: 'op64_shop_upgrades',
  COSMETICS_KEY: 'op64_shop_cosmetics',
  EQUIPPED_KEY: 'op64_shop_equipped',
  ABILITIES_KEY: 'op64_shop_abilities',
  ABILITY_ON_KEY: 'op64_shop_abilities_on',
  CHECKIN_KEY: 'op64_last_checkin',

  getCoins() {
    try {
      const raw = localStorage.getItem(this.WALLET_KEY);
      if (raw === null) {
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
    try { return JSON.parse(localStorage.getItem(this.UPGRADES_KEY) || '{}'); } catch (_) { return {}; }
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
    window.AchievementManager?.recordStat('shopBuys', 1);
    return { ok: true, newLevel: lv + 1, remaining: this.getCoins() };
  },

  // 外觀裝備（hat / aura / trail）
  getOwnedCosmetics() {
    try { return JSON.parse(localStorage.getItem(this.COSMETICS_KEY) || '[]'); } catch (_) { return []; }
  },

  getEquippedCosmetics() {
    try { return JSON.parse(localStorage.getItem(this.EQUIPPED_KEY) || '{}'); } catch (_) { return {}; }
  },

  buyCosmetic(id) {
    const def = window.SHOP_COSMETICS.find((c) => c.id === id);
    if (!def) return { ok: false, reason: '找不到此外觀' };
    const owned = this.getOwnedCosmetics();
    if (owned.includes(id)) return this.toggleCosmetic(id);
    const coins = this.getCoins();
    if (coins < def.cost) return { ok: false, reason: `金幣不足！還差 ${def.cost - coins} 🪙` };
    this.addCoins(-def.cost);
    owned.push(id);
    try { localStorage.setItem(this.COSMETICS_KEY, JSON.stringify(owned)); } catch (_) {}
    const eq = this.getEquippedCosmetics();
    eq[def.slot] = id;
    try { localStorage.setItem(this.EQUIPPED_KEY, JSON.stringify(eq)); } catch (_) {}
    window.AchievementManager?.recordStat('shopBuys', 1);
    return { ok: true, equipped: true };
  },

  toggleCosmetic(id) {
    const def = window.SHOP_COSMETICS.find((c) => c.id === id);
    if (!def) return { ok: false };
    const owned = this.getOwnedCosmetics();
    if (!owned.includes(id)) return { ok: false };
    const eq = this.getEquippedCosmetics();
    const nextOn = eq[def.slot] !== id;
    eq[def.slot] = nextOn ? id : null;
    try { localStorage.setItem(this.EQUIPPED_KEY, JSON.stringify(eq)); } catch (_) {}
    return { ok: true, equipped: nextOn };
  },

  // 特殊能力裝備
  getOwnedAbilities() {
    try { return JSON.parse(localStorage.getItem(this.ABILITIES_KEY) || '[]'); } catch (_) { return []; }
  },

  getEnabledAbilities() {
    try { return JSON.parse(localStorage.getItem(this.ABILITY_ON_KEY) || '{}'); } catch (_) { return {}; }
  },

  buyAbility(id) {
    const def = window.SHOP_ABILITIES.find((a) => a.id === id);
    if (!def) return { ok: false, reason: '找不到此能力裝備' };
    const owned = this.getOwnedAbilities();
    if (owned.includes(id)) return this.toggleAbility(id);
    const coins = this.getCoins();
    if (coins < def.cost) return { ok: false, reason: `金幣不足！還差 ${def.cost - coins} 🪙` };
    this.addCoins(-def.cost);
    owned.push(id);
    try { localStorage.setItem(this.ABILITIES_KEY, JSON.stringify(owned)); } catch (_) {}
    const onMap = this.getEnabledAbilities();
    onMap[id] = true;
    try { localStorage.setItem(this.ABILITY_ON_KEY, JSON.stringify(onMap)); } catch (_) {}
    window.AchievementManager?.recordStat('shopBuys', 1);
    return { ok: true, enabled: true };
  },

  toggleAbility(id) {
    const owned = this.getOwnedAbilities();
    if (!owned.includes(id)) return { ok: false };
    const onMap = this.getEnabledAbilities();
    onMap[id] = !onMap[id];
    try { localStorage.setItem(this.ABILITY_ON_KEY, JSON.stringify(onMap)); } catch (_) {}
    return { ok: true, enabled: !!onMap[id] };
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
    const ab = this.getEnabledAbilities();
    const ownedAb = new Set(this.getOwnedAbilities());
    const hasAb = (id) => ownedAb.has(id) && ab[id] !== false;
    return {
      burnGraceAdd: (u.nonstick || 0) * 2.5,
      chopMult: 1 + (u.knife || 0) * 0.12,
      washMult: 1 + (u.dishwasher || 0) * 0.20,
      cookMult: 1 + (u.burner || 0) * 0.10,
      speedMult: 1 + (u.shoes || 0) * 0.08,
      coinTipMult: 1 + (u.decor || 0) * 0.15,
      slicerMult: 1 + (u.slicer_motor || 0) * 0.18,
      repairMult: 1 + (u.golden_wrench || 0) * 0.35,
      blackoutBonusAdd: (u.golden_wrench || 0) * 0.10,
      orderTimeMult: 1 + (u.aroma_patience || 0) * 0.12,
      cosmetics: this.getEquippedCosmetics(),
      hasMagnetPlates: hasAb('magnet_plates'),
      hasHazardShield: hasAb('hazard_shield'),
      hasMidasTouch: hasAb('midas_touch'),
      hasBackupGen: hasAb('backup_gen')
    };
  }
};

/**
 * 雙人共用料理成就徽章牆 (AchievementManager)
 * 涵蓋雙人合作共用徽章、突發事件搶修、無盡高峰與收藏成就，解鎖自動送金幣！
 */
window.ACHIEVEMENTS_DATA = [
  // 🤝 雙人／多人共用料理成就
  { id: 'coop_first5',   cat: 'coop', icon: '🤝', name: '默契好拍檔',   desc: '雙人合作單局共同出餐達 5 單以上',           reward: 80  },
  { id: 'coop_800',      cat: 'coop', icon: '💞', name: '黃金雙廚傳說', desc: '雙人合作單局攜手突破 800 分',               reward: 150 },
  { id: 'coop_pings',    cat: 'coop', icon: '📡', name: '無聲勝有聲',   desc: '合作／2v2 累積發送快捷訊號 5 次',           reward: 60  },
  { id: 'coop_rematch',  cat: 'coop', icon: '🔄', name: '永不散場',     desc: '多人連線完成「再玩一場」或斷線重連歸隊',     reward: 100 },
  { id: 'versus_win',    cat: 'coop', icon: '⚔️', name: '紅藍對決王',   desc: '在四人 2v2 紅藍對戰中獲得勝利',             reward: 120 },
  // 🔥 技巧與突發事件成就
  { id: 'repair_3',      cat: 'skill', icon: '🔧', name: '閃電維修師',  desc: '累積搶修故障廚具達 3 次',                   reward: 100 },
  { id: 'blackout_chef', cat: 'skill', icon: '🔦', name: '暗夜米芝蓮',  desc: '在停電事件期間依然準時成功出菜',             reward: 110 },
  { id: 'slicer_10',     cat: 'skill', icon: '⚡', name: '切片機達人',  desc: '使用自動切片機完成切片達 10 次',            reward: 90  },
  { id: 'hazard_10',     cat: 'skill', icon: '🛡️', name: '衛生總監',    desc: '累積驅趕老鼠／清理積水達 10 次',            reward: 100 },
  { id: 'streak_5',      cat: 'skill', icon: '🔥', name: '五連狂熱神',  desc: '單局達成 5 連擊以上不斷線',                 reward: 120 },
  // ♾️ 無盡高峰與收藏成就
  { id: 'endless_w3',    cat: 'master', icon: '♾️', name: '無盡新星',   desc: '無盡高峰模式成功撐到第 3 波以上',           reward: 120 },
  { id: 'endless_w6',    cat: 'master', icon: '🌪️', name: '高峰傳奇',   desc: '無盡高峰模式成功撐到第 6 波以上',           reward: 250 },
  { id: 'shop_5',        cat: 'master', icon: '🛍️', name: '豪氣大買家', desc: '在商店累積購買 5 次升級／外觀／能力',       reward: 120 },
  { id: 'stars_12',      cat: 'master', icon: '🌟', name: '星級大滿貫', desc: '全 7 大餐廳累積獲得 12 顆星以上',           reward: 200 }
];

window.AchievementManager = {
  UNLOCKED_KEY: 'op64_ach_unlocked',
  STATS_KEY: 'op64_ach_stats',
  onUnlocked: null,

  getUnlocked() {
    try { return JSON.parse(localStorage.getItem(this.UNLOCKED_KEY) || '{}'); } catch (_) { return {}; }
  },

  getStats() {
    try { return JSON.parse(localStorage.getItem(this.STATS_KEY) || '{}'); } catch (_) { return {}; }
  },

  recordStat(key, delta = 1, setMax = false) {
    const st = this.getStats();
    if (setMax) st[key] = Math.max(st[key] || 0, delta);
    else st[key] = (st[key] || 0) + delta;
    try { localStorage.setItem(this.STATS_KEY, JSON.stringify(st)); } catch (_) {}
    this.evaluateStats(st);
    return st[key];
  },

  unlock(id, fromPartner = false) {
    const def = window.ACHIEVEMENTS_DATA.find((a) => a.id === id);
    if (!def) return false;
    const map = this.getUnlocked();
    if (map[id]) return false;
    map[id] = { at: Date.now(), shared: !!fromPartner };
    try { localStorage.setItem(this.UNLOCKED_KEY, JSON.stringify(map)); } catch (_) {}
    if (def.reward) window.ShopManager.addCoins(def.reward);
    if (this.onUnlocked) this.onUnlocked(def, fromPartner);
    return true;
  },

  evaluateStats(st) {
    const s = st || this.getStats();
    if ((s.pingsSent || 0) >= 5) this.unlock('coop_pings');
    if ((s.repairsDone || 0) >= 3) this.unlock('repair_3');
    if ((s.blackoutServed || 0) >= 1) this.unlock('blackout_chef');
    if ((s.slicerDone || 0) >= 10) this.unlock('slicer_10');
    if ((s.hazardsCleared || 0) >= 10) this.unlock('hazard_10');
    if ((s.maxStreak || 0) >= 5) this.unlock('streak_5');
    if ((s.maxEndlessWave || 0) >= 3) this.unlock('endless_w3');
    if ((s.maxEndlessWave || 0) >= 6) this.unlock('endless_w6');
    if ((s.shopBuys || 0) >= 5) this.unlock('shop_5');
    // 計算全 7 關總星數
    let totalStars = 0;
    (window.LEVELS_DATA || []).forEach((lv) => {
      try {
        const rec = JSON.parse(localStorage.getItem(`op64_best_${lv.id}`) || '{"stars":0}');
        totalStars += Math.min(3, rec.stars || 0);
      } catch (_) {}
    });
    if (totalStars >= 12) this.unlock('stars_12');
  },

  getSummary() {
    const map = this.getUnlocked();
    const count = window.ACHIEVEMENTS_DATA.filter((a) => !!map[a.id]).length;
    return { unlocked: count, total: window.ACHIEVEMENTS_DATA.length, map };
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
      isEndless: entry.playMode === 'endless',
      wave: entry.wave || 0,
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
    if (tab === 'endless') {
      return all.filter((e) => e.isEndless || e.playMode === 'endless').sort((a, b) => (b.wave || 0) - (a.wave || 0) || b.score - a.score).slice(0, 10);
    }
    if (tab === 'streak') {
      return [...all].sort((a, b) => b.maxStreak - a.maxStreak || b.score - a.score).slice(0, 10);
    }
    return all.filter((e) => e.levelId === tab).sort((a, b) => b.score - a.score).slice(0, 10);
  }
};
