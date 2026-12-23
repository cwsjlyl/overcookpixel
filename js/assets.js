/**
 * 64-Bit Hi-Bit / HD-2D 模組化資產管理與貼圖管線 (ASSET_MANIFEST)
 * 支援 8 套高清透明 PNG Sprite Sheets：
 *  - 4 大餐廳食材與料理 (items_l1_64, items_l2_64, items_l3_64, items_l4_64)
 *  - 廚房工作台 + 中式大火鑊/竹蒸籠 + 危機精靈(老鼠、水流)
 *  - 9 款可選角色外形 (characters_9_64)
 */
window.ASSET_MANIFEST = {
  cellSize: 128,
  sheets: {
    items_l1:         { path: 'sprites/items_l1_64.png',         cols: 4, rows: 4 },
    items_l2:         { path: 'sprites/items_l2_64.png',         cols: 4, rows: 3 },
    items_l3:         { path: 'sprites/items_l3_64.png',         cols: 4, rows: 3 },
    items_l4:         { path: 'sprites/items_l4_64.png',         cols: 4, rows: 4 },
    items_l5:         { path: 'sprites/items_l5_64.png',         cols: 4, rows: 3 },
    items_l6:         { path: 'sprites/items_l6_64.png',         cols: 4, rows: 3 },
    items_l7:         { path: 'sprites/items_l7_64.png',         cols: 4, rows: 3 },
    items_l8:         { path: 'sprites/items_l8_64.png',         cols: 4, rows: 3 },
    items_l9:         { path: 'sprites/items_l9_64.png',         cols: 4, rows: 3 },
    items_l10:        { path: 'sprites/items_l10_64.png',        cols: 4, rows: 3 },
    items_l11:        { path: 'sprites/items_l11_64.png',        cols: 4, rows: 3 },
    items_l12:        { path: 'sprites/items_l12_64.png',        cols: 4, rows: 3 },
    hazards_extra:    { path: 'sprites/hazards_extra_64.png',    cols: 3, rows: 2 },
    stations:         { path: 'sprites/stations_64.png',         cols: 4, rows: 3 },
    slicer:           { path: 'sprites/station_slicer_64.png',   cols: 1, rows: 1 },
    characters_9:     { path: 'sprites/characters_9_64.png',     cols: 3, rows: 3 },
    characters_extra: { path: 'sprites/characters_extra_64.png', cols: 3, rows: 1 },
    characters_extra2:{ path: 'sprites/characters_extra2_64.png',cols: 5, rows: 1 }
  },
  itemMap: {
    // Level 1: 傳統餐廳 (4x4)
    item_bun:                 ['items_l1', 0, 0],
    item_beef_raw:            ['items_l1', 1, 0],
    item_beef_chopped:        ['items_l1', 2, 0],
    item_beef_cooked:         ['items_l1', 3, 0],
    item_cheese_raw:          ['items_l1', 0, 1],
    item_cheese_sliced:       ['items_l1', 1, 1],
    item_tomato_raw:          ['items_l1', 2, 1],
    item_tomato_sliced:       ['items_l1', 3, 1],
    item_potato_raw:          ['items_l1', 0, 2],
    item_potato_chopped:      ['items_l1', 1, 2],
    item_fries_cooked:        ['items_l1', 2, 2],
    item_burnt:               ['items_l1', 3, 2],
    dish_cheeseburger:        ['items_l1', 0, 3],
    dish_tomato_cheeseburger: ['items_l1', 1, 3],
    item_plate_clean:         ['items_l1', 2, 3],
    item_plate_dirty:         ['items_l1', 3, 3],

    // Level 3: 快餐薄餅店 (4x3)
    item_dough_raw:           ['items_l2', 0, 0],
    item_dough_flat:          ['items_l2', 1, 0],
    item_tomato_sauce:        ['items_l2', 2, 0],
    item_cheese_shred:        ['items_l2', 3, 0],
    item_pepperoni_raw:       ['items_l2', 0, 1],
    item_pepperoni_sliced:    ['items_l2', 1, 1],
    item_mushroom_raw:        ['items_l2', 2, 1],
    item_mushroom_sliced:     ['items_l2', 3, 1],
    item_pizza_raw:           ['items_l2', 0, 2],
    item_pizza_margherita:    ['items_l2', 1, 2],
    item_pizza_pepperoni:     ['items_l2', 2, 2],
    item_pizza_mushroom:      ['items_l2', 3, 2],

    // Level 2: 水上日料餐廳 (4x3)
    item_rice_raw:            ['items_l3', 0, 0],
    item_rice_cooked:         ['items_l3', 1, 0],
    item_salmon_raw:          ['items_l3', 2, 0],
    item_salmon_sliced:       ['items_l3', 3, 0],
    item_nori:                ['items_l3', 0, 1],
    item_avocado_raw:         ['items_l3', 1, 1],
    item_avocado_sliced:      ['items_l3', 2, 1],
    item_shrimp_raw:          ['items_l3', 3, 1],
    item_shrimp_peeled:       ['items_l3', 0, 2],
    item_tempura_cooked:      ['items_l3', 1, 2],
    dish_salmon_nigiri:       ['items_l3', 2, 2],
    dish_salmon_avocado_roll: ['items_l3', 3, 2],

    // Level 4: 中菜餐廳與危機圖示 (4x4)
    item_cn_rice_raw:         ['items_l4', 0, 0],
    item_cn_fried_rice:       ['items_l4', 1, 0],
    item_char_siu_raw:        ['items_l4', 2, 0],
    item_char_siu_diced:      ['items_l4', 3, 0],
    item_scallion_raw:        ['items_l4', 0, 1],
    item_scallion_chopped:    ['items_l4', 1, 1],
    item_dimsum_dough:        ['items_l4', 2, 1],
    item_dimsum_wrapper:      ['items_l4', 3, 1],
    item_charsiu_bao:         ['items_l4', 0, 2],
    item_siumai:              ['items_l4', 1, 2],
    dish_yangzhou_fried_rice: ['items_l4', 2, 2],
    item_dimsum_raw:          ['items_l4', 3, 2],
    hazard_rat:               ['items_l4', 2, 3],
    hazard_water:             ['items_l4', 3, 3],

    // Level 5: 冰雪甜點屋 (4x3)
    item_batter_raw:          ['items_l5', 0, 0],
    item_waffle_cooked:       ['items_l5', 1, 0],
    item_pancake_cooked:      ['items_l5', 2, 0],
    item_strawberry_raw:      ['items_l5', 3, 0],
    item_strawberry_sliced:   ['items_l5', 0, 1],
    item_banana_raw:          ['items_l5', 1, 1],
    item_banana_sliced:       ['items_l5', 2, 1],
    item_cream:               ['items_l5', 3, 1],
    item_choco_sauce:         ['items_l5', 0, 2],
    dish_strawberry_waffle:   ['items_l5', 1, 2],
    dish_choco_pancake:       ['items_l5', 2, 2],
    dish_berry_parfait:       ['items_l5', 3, 2],

    // Level 6: 火山燒烤屋 (4x3)
    item_wagyu_raw:           ['items_l6', 0, 0],
    item_wagyu_sliced:        ['items_l6', 1, 0],
    item_wagyu_cooked:        ['items_l6', 2, 0],
    item_chicken_raw:         ['items_l6', 3, 0],
    item_chicken_skewer_raw:  ['items_l6', 0, 1],
    item_chicken_cooked:      ['items_l6', 1, 1],
    item_pepper_raw:          ['items_l6', 2, 1],
    item_pepper_sliced:       ['items_l6', 3, 1],
    item_garlic_raw:          ['items_l6', 0, 2],
    item_garlic_sliced:       ['items_l6', 1, 2],
    item_bbq_sauce:           ['items_l6', 2, 2],
    dish_volcano_platter:     ['items_l6', 3, 2],

    // Level 7: 太空拉麵艦 (4x3)
    item_ramen_raw:           ['items_l7', 0, 0],
    item_ramen_cooked:        ['items_l7', 1, 0],
    item_pork_raw:            ['items_l7', 2, 0],
    item_pork_breaded:        ['items_l7', 3, 0],
    item_katsu_cooked:        ['items_l7', 0, 1],
    item_egg_raw:             ['items_l7', 1, 1],
    item_egg_halved:          ['items_l7', 2, 1],
    item_corn_raw:            ['items_l7', 3, 1],
    item_corn_kernels:        ['items_l7', 0, 2],
    dish_tonkotsu_ramen:      ['items_l7', 1, 2],
    dish_katsu_bento:         ['items_l7', 2, 2],
    dish_galactic_combo:      ['items_l7', 3, 2],

    // 5 大全新事件與場景精靈 (3x2)
    hazard_bat:               ['hazards_extra', 0, 0],
    hazard_zombie:            ['hazards_extra', 1, 0],
    hazard_bruce:             ['hazards_extra', 2, 0],
    event_santa:              ['hazards_extra', 0, 1],
    prop_river_boat:          ['hazards_extra', 1, 1],
    prop_hk_neon:             ['hazards_extra', 2, 1],

    // Level 8: 吸血鬼城堡 (4x3)
    item_blood_tomato_raw:    ['items_l8', 0, 0],
    item_blood_tomato_chop:   ['items_l8', 1, 0],
    item_blood_soup_cooked:   ['items_l8', 2, 0],
    item_garlic_dough_raw:    ['items_l8', 3, 0],
    item_garlic_dough_chop:   ['items_l8', 0, 1],
    item_garlic_bread_cooked: ['items_l8', 1, 1],
    item_bat_berry_raw:       ['items_l8', 2, 1],
    item_bat_berry_sliced:    ['items_l8', 3, 1],
    item_vamp_steak_raw:      ['items_l8', 0, 2],
    item_vamp_steak_cooked:   ['items_l8', 1, 2],
    item_wine_grape:          ['items_l8', 2, 2],
    dish_dracula_banquet:     ['items_l8', 3, 2],

    // Level 9: 殭屍中國城 (4x3)
    item_sticky_raw:          ['items_l9', 0, 0],
    item_sticky_prep:         ['items_l9', 1, 0],
    item_sticky_cooked:       ['items_l9', 2, 0],
    item_tofu_raw:            ['items_l9', 3, 0],
    item_tofu_chop:           ['items_l9', 0, 1],
    item_tofu_fried:          ['items_l9', 1, 1],
    item_chili_raw:           ['items_l9', 2, 1],
    item_chili_sliced:        ['items_l9', 3, 1],
    item_duck_raw:            ['items_l9', 0, 2],
    item_duck_chop:           ['items_l9', 1, 2],
    item_duck_cooked:         ['items_l9', 2, 2],
    item_herbs_tea:           ['items_l9', 3, 2],

    // Level 10: 香港大排檔 (4x3)
    item_fishball_raw:        ['items_l10', 0, 0],
    item_curry_fishball:      ['items_l10', 1, 0],
    item_egglet_batter:       ['items_l10', 2, 0],
    item_egglet_cooked:       ['items_l10', 3, 0],
    item_pinebun_raw:         ['items_l10', 0, 1],
    item_pinebun_cooked:      ['items_l10', 1, 1],
    item_butter_raw:          ['items_l10', 2, 1],
    item_butter_sliced:       ['items_l10', 3, 1],
    item_hk_milktea:          ['items_l10', 0, 2],
    dish_hk_fishball_set:     ['items_l10', 1, 2],
    dish_hk_boloyau:          ['items_l10', 2, 2],
    dish_hk_egglet_tea:       ['items_l10', 3, 2],

    // Level 11: 聖誕雪地 (4x3)
    item_turkey_raw:          ['items_l11', 0, 0],
    item_turkey_prep:         ['items_l11', 1, 0],
    item_turkey_cooked:       ['items_l11', 2, 0],
    item_ginger_raw:          ['items_l11', 3, 0],
    item_ginger_cut:          ['items_l11', 0, 1],
    item_ginger_cooked:       ['items_l11', 1, 1],
    item_cranberry_raw:       ['items_l11', 2, 1],
    item_cranberry_sliced:    ['items_l11', 3, 1],
    item_mash_raw:            ['items_l11', 0, 2],
    item_mash_cooked:         ['items_l11', 1, 2],
    item_cocoa_cup:           ['items_l11', 2, 2],
    dish_xmas_feast:          ['items_l11', 3, 2],

    // Level 12: 兩座孤島 (4x3)
    item_coconut_raw:         ['items_l12', 0, 0],
    item_coconut_sliced:      ['items_l12', 1, 0],
    item_crab_raw:            ['items_l12', 2, 0],
    item_crab_chop:           ['items_l12', 3, 0],
    item_crab_cooked:         ['items_l12', 0, 1],
    item_pineapple_raw:       ['items_l12', 1, 1],
    item_pineapple_sliced:    ['items_l12', 2, 1],
    item_island_fish_raw:     ['items_l12', 3, 1],
    item_island_fish_chop:    ['items_l12', 0, 2],
    item_island_fish_fried:   ['items_l12', 1, 2],
    item_lime_herb:           ['items_l12', 2, 2],
    dish_island_feast:        ['items_l12', 3, 2]
  },
  stationMap: {
    st_counter:     ['stations', 0, 0],
    st_chop:        ['stations', 1, 0],
    st_stove:       ['stations', 2, 0],
    st_fryer:       ['stations', 3, 0],
    st_oven:        ['stations', 0, 1],
    st_rice_cooker: ['stations', 1, 1],
    st_sink:        ['stations', 2, 1],
    st_plates:      ['stations', 3, 1],
    st_serve:       ['stations', 0, 2],
    st_trash:       ['stations', 1, 2],
    st_crate:       ['stations', 2, 2],
    st_return:      ['stations', 3, 2],
    st_wok:         ['items_l4', 0, 3],
    st_steamer:     ['items_l4', 1, 3],
    st_slicer:      ['slicer', 0, 0]
  },
  characterMap: {
    char_chef_male:    ['characters_9', 0, 0],
    char_chef_female:  ['characters_9', 1, 0],
    char_chef_kid:     ['characters_9', 2, 0],
    char_demon_lord:   ['characters_9', 0, 1],
    char_dragon_big:   ['characters_9', 1, 1],
    char_dragon_small: ['characters_9', 2, 1],
    char_princess:     ['characters_9', 0, 2],
    char_footballer:   ['characters_9', 1, 2],
    char_hero:         ['characters_9', 2, 2],
    char_robot:        ['characters_extra', 0, 0],
    char_ninja:        ['characters_extra', 1, 0],
    char_cat:          ['characters_extra', 2, 0],
    char_hunter:       ['characters_extra2', 0, 0],
    char_taoist:       ['characters_extra2', 1, 0],
    char_kungfu:       ['characters_extra2', 2, 0],
    char_elf:          ['characters_extra2', 3, 0],
    char_captain:      ['characters_extra2', 4, 0]
  }
};

window.IconDataUrls = {};

window.AssetsPipeline = {
  preloadExternalSheets(scene) {
    Object.entries(window.ASSET_MANIFEST.sheets).forEach(([key, cfg]) => {
      scene.load.image(`sheet_${key}`, `${cfg.path}?v=20261223a`);
    });
  },

  _sliceCellToCanvas(srcImg, col, row, cols, rows, outSize = 128) {
    const cw = srcImg.width / cols;
    const ch = srcImg.height / rows;
    const c = document.createElement('canvas');
    c.width = outSize;
    c.height = outSize;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcImg, col * cw, row * ch, cw, ch, 0, 0, outSize, outSize);
    return c;
  },

  _makeCanvas(scene, key, w, h, drawFn) {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    scene.textures.addCanvas(key, c);
    return c;
  },

  buildAllTextures(scene) {
    const manifest = window.ASSET_MANIFEST;
    const loadedSheets = {};
    const isAndroid = /Android/i.test(navigator.userAgent || '');
    const cellPx = isAndroid ? 96 : 128;

    Object.keys(manifest.sheets).forEach((sKey) => {
      const pk = `sheet_${sKey}`;
      if (scene.textures.exists(pk)) {
        const src = scene.textures.get(pk).getSourceImage();
        if (src && src.width > 0) {
          loadedSheets[sKey] = { img: src, ...manifest.sheets[sKey] };
        }
      }
    });

    this._buildFloorTextures(scene);

    // 1. 工作台貼圖
    Object.entries(manifest.stationMap).forEach(([texKey, [sheetKey, col, row]]) => {
      if (loadedSheets[sheetKey]) {
        const s = loadedSheets[sheetKey];
        const c = this._sliceCellToCanvas(s.img, col, row, s.cols, s.rows, cellPx);
        if (scene.textures.exists(texKey)) scene.textures.remove(texKey);
        scene.textures.addCanvas(texKey, c);
      } else {
        this._buildProceduralFallback(scene, texKey, '#b87c44');
      }
    });

    // 2. 食材與危機貼圖 + UI DataURL 快取
    Object.entries(manifest.itemMap).forEach(([texKey, [sheetKey, col, row]]) => {
      let c = null;
      if (loadedSheets[sheetKey]) {
        const s = loadedSheets[sheetKey];
        c = this._sliceCellToCanvas(s.img, col, row, s.cols, s.rows, cellPx);
        if (scene.textures.exists(texKey)) scene.textures.remove(texKey);
        scene.textures.addCanvas(texKey, c);
      } else {
        c = this._buildProceduralFallback(scene, texKey, '#f59e0b');
      }
      if (c) {
        try { window.IconDataUrls[texKey] = c.toDataURL('image/png'); } catch (_) {}
      }
    });

    // 3. 17 款可選角色貼圖 + 選角大頭貼 DataURL 快取
    Object.entries(manifest.characterMap).forEach(([texKey, [sheetKey, col, row]]) => {
      let c = null;
      if (loadedSheets[sheetKey]) {
        const s = loadedSheets[sheetKey];
        c = this._sliceCellToCanvas(s.img, col, row, s.cols, s.rows, cellPx);
        if (scene.textures.exists(texKey)) scene.textures.remove(texKey);
        scene.textures.addCanvas(texKey, c);
      } else {
        c = this._buildProceduralFallback(scene, texKey, '#38bdf8');
      }
      if (c) {
        try { window.IconDataUrls[texKey] = c.toDataURL('image/png'); } catch (_) {}
      }
    });

    this._buildVfxTextures(scene);
    return Object.keys(loadedSheets);
  },

  _buildFloorTextures(scene) {
    const drawTile = (ctx, w, h, base, hi, lo, seam, style = 'checker') => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, hi);
      grad.addColorStop(0.55, base);
      grad.addColorStop(1, lo);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      if (style === 'wood') {
        ctx.strokeStyle = 'rgba(255,245,220,0.12)';
        ctx.lineWidth = 3;
        for (let y = 14; y < h; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(w * 0.35, y - 3, w * 0.7, y + 3, w, y);
          ctx.stroke();
        }
      } else if (style === 'imperial') {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.15)';
        ctx.lineWidth = 2;
        ctx.strokeRect(10, 10, w - 20, h - 20);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(4, 4, w - 8, 6);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(4, h - 8, w - 8, 4);
      }

      ctx.strokeStyle = seam;
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    };

    // Level 1: 傳統餐廳暖陶磚
    this._makeCanvas(scene, 'floor_level1_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#b87a56', '#cca07a', '#9c6240', '#5e3824'));
    this._makeCanvas(scene, 'floor_level1_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#995f41', '#ad7252', '#804c31', '#54301d'));

    // Level 2: 水上餐廳檜木棧道 + 活水河道 + 木橋
    this._makeCanvas(scene, 'floor_level2_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#9e825a', '#b89a6e', '#856a46', '#4a3822', 'wood'));
    this._makeCanvas(scene, 'floor_level2_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#8a704c', '#a3865e', '#735b3c', '#45341f', 'wood'));

    this._makeCanvas(scene, 'tile_river_water', 128, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0284c7');
      grad.addColorStop(0.5, '#0369a1');
      grad.addColorStop(1, '#075985');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 4;
      for (let y = 20; y < h; y += 30) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.quadraticCurveTo(w * 0.35, y - 10, w * 0.65, y);
        ctx.quadraticCurveTo(w * 0.85, y + 8, w - 10, y);
        ctx.stroke();
      }
    });

    this._makeCanvas(scene, 'tile_wood_bridge', 128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, 0, w, h);
      for (let x = 6; x < w - 6; x += 24) {
        const g = ctx.createLinearGradient(x, 0, x + 20, 0);
        g.addColorStop(0, '#c28546');
        g.addColorStop(0.5, '#d99c5b');
        g.addColorStop(1, '#9e6630');
        ctx.fillStyle = g;
        ctx.fillRect(x, 8, 20, h - 16);
        ctx.strokeStyle = '#472812';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 8, 20, h - 16);
      }
      // 橋邊木欄桿
      ctx.fillStyle = '#783f18';
      ctx.fillRect(0, 4, w, 10);
      ctx.fillRect(0, h - 14, w, 10);
    });

    // Level 3: 快餐店復古格紋地磚
    this._makeCanvas(scene, 'floor_level3_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#d6c5a9', '#ebe0cc', '#bfb095', '#786852'));
    this._makeCanvas(scene, 'floor_level3_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#a8524a', '#bd645c', '#8f413a', '#592520'));

    // Level 4: 中菜大酒樓紅金花梨木地磚
    this._makeCanvas(scene, 'floor_level4_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#8a352b', '#a34439', '#702820', '#401410', 'imperial'));
    this._makeCanvas(scene, 'floor_level4_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#732922', '#8a372e', '#5e1f19', '#38100c', 'imperial'));

    // Level 5: 冰雪甜點屋冰晶地磚 + 滑冰加速道 (I)
    this._makeCanvas(scene, 'floor_level5_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#5a88ad', '#74a5cc', '#477091', '#274661'));
    this._makeCanvas(scene, 'floor_level5_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#4a7599', '#6290b5', '#3a6080', '#203b54'));
    this._makeCanvas(scene, 'tile_ice_floor', 128, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#bae6fd');
      grad.addColorStop(0.5, '#7dd3fc');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(16, 26); ctx.lineTo(54, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(64, 96); ctx.lineTo(112, 76); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, 102); ctx.lineTo(48, 88); ctx.stroke();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, w - 3, h - 3);
    });

    // Level 6: 火山燒烤屋黑曜岩地磚 + 滾燙熔岩河 (L)
    this._makeCanvas(scene, 'floor_level6_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#4a3a3a', '#5e4b4b', '#382a2a', '#241818'));
    this._makeCanvas(scene, 'floor_level6_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#3d2f2f', '#4f3e3e', '#2d2121', '#1c1212'));
    this._makeCanvas(scene, 'tile_lava_river', 128, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#ea580c');
      grad.addColorStop(0.5, '#dc2626');
      grad.addColorStop(1, '#991b1b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.lineWidth = 5;
      for (let y = 22; y < h; y += 34) {
        ctx.beginPath();
        ctx.moveTo(8, y);
        ctx.quadraticCurveTo(w * 0.35, y - 10, w * 0.65, y + 6);
        ctx.quadraticCurveTo(w * 0.85, y + 10, w - 8, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(253, 224, 71, 0.6)';
      ctx.beginPath(); ctx.arc(38, 44, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(90, 88, 6, 0, Math.PI * 2); ctx.fill();
    });

    // Level 7: 太空拉麵艦金屬甲板 + 光能加速傳送帶 (>, <)
    this._makeCanvas(scene, 'floor_level7_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#334155', '#475569', '#253142', '#172030'));
    this._makeCanvas(scene, 'floor_level7_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#293548', '#3b4a61', '#1e293b', '#131b29'));
    const drawBelt = (ctx, w, h, dirRight) => {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 12, w, h - 24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 8, w, 5);
      ctx.fillRect(0, h - 13, w, 5);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const cx of [34, 86]) {
        ctx.beginPath();
        if (dirRight) {
          ctx.moveTo(cx - 14, 34); ctx.lineTo(cx + 12, 64); ctx.lineTo(cx - 14, 94);
        } else {
          ctx.moveTo(cx + 14, 34); ctx.lineTo(cx - 12, 64); ctx.lineTo(cx + 14, 94);
        }
        ctx.stroke();
      }
    };
    this._makeCanvas(scene, 'tile_belt_right', 128, 128, (ctx, w, h) => drawBelt(ctx, w, h, true));
    this._makeCanvas(scene, 'tile_belt_left', 128, 128, (ctx, w, h) => drawBelt(ctx, w, h, false));

    // Level 8: 吸血鬼城堡哥德暗紫石磚
    this._makeCanvas(scene, 'floor_level8_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#3b294a', '#4e3761', '#2b1d36', '#1a1024', 'imperial'));
    this._makeCanvas(scene, 'floor_level8_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#2f203d', '#402c52', '#22162e', '#140c1c', 'imperial'));

    // Level 9: 殭屍中國城青石古巷
    this._makeCanvas(scene, 'floor_level9_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#2c5454', '#3b6e6e', '#1f3f3f', '#122626', 'imperial'));
    this._makeCanvas(scene, 'floor_level9_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#244545', '#325c5c', '#193333', '#0e1f1f', 'imperial'));

    // Level 10: 香港大排檔經典懷舊冰室綠白格仔磚
    this._makeCanvas(scene, 'floor_level10_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#d8e3d5', '#edf5eb', '#bfccb9', '#5d7a64'));
    this._makeCanvas(scene, 'floor_level10_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#2c7a5b', '#3a9470', '#1e5e44', '#133d2c'));

    // Level 11: 聖誕雪地溫暖雪松地磚
    this._makeCanvas(scene, 'floor_level11_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#dce8f2', '#f1f7fc', '#bfd4e6', '#7b9cb8'));
    this._makeCanvas(scene, 'floor_level11_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#b8d1e5', '#cee2f2', '#9bb9d1', '#6687a3'));

    // Level 12: 兩座孤島熱帶金沙竹木地台
    this._makeCanvas(scene, 'floor_level12_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#c8a165', '#ddb77c', '#ad874d', '#6e5229', 'wood'));
    this._makeCanvas(scene, 'floor_level12_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#b58d52', '#caa164', '#9c763f', '#634822', 'wood'));

    // 2v2 藍隊地板
    this._makeCanvas(scene, 'floor_blue_a', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#4f688a', '#6380a6', '#3e5473', '#233045'));
    this._makeCanvas(scene, 'floor_blue_b', 128, 128, (ctx, w, h) => drawTile(ctx, w, h, '#3d5370', '#4f688a', '#31445c', '#1e2a3b'));

    // 中央分隔牆
    this._makeCanvas(scene, 'wall_divider', 128, 128, (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#3a2216');
      grad.addColorStop(0.5, '#a86b3e');
      grad.addColorStop(1, '#3a2216');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(w * 0.45, 0, w * 0.1, h);
      ctx.strokeStyle = '#1e110a';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
    });
  },

  _buildProceduralFallback(scene, key, col) {
    return this._makeCanvas(scene, key, 128, 128, (ctx) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(64, 64, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1c120d'; ctx.lineWidth = 5; ctx.stroke();
    });
  },

  _buildVfxTextures(scene) {
    this._makeCanvas(scene, 'shadow_ao', 128, 64, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.46);
      grad.addColorStop(0, 'rgba(10, 6, 16, 0.52)');
      grad.addColorStop(0.65, 'rgba(10, 6, 16, 0.28)');
      grad.addColorStop(1, 'rgba(10, 6, 16, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

    this._makeCanvas(scene, 'glow_warm', 256, 256, (ctx, w, h) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
      grad.addColorStop(0, 'rgba(255, 190, 92, 0.52)');
      grad.addColorStop(0.45, 'rgba(255, 130, 48, 0.2)');
      grad.addColorStop(1, 'rgba(255, 110, 30, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });

    this._makeCanvas(scene, 'tap_ripple', 128, 128, (ctx, w, h) => {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 46, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 34, 0, Math.PI * 2); ctx.stroke();
    });

    this._makeCanvas(scene, 'p_circle', 32, 32, (ctx) => {
      const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.7)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 32, 32);
    });

    this._makeCanvas(scene, 'p_star', 32, 32, (ctx) => {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? 14 : 5;
        const a = (i * Math.PI) / 4;
        const x = 16 + Math.cos(a) * r;
        const y = 16 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(16, 16, 4, 0, Math.PI * 2); ctx.fill();
    });

    this._makeCanvas(scene, 'p_confetti', 24, 14, (ctx) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, 2, 20, 10);
    });

    this._makeCanvas(scene, 'p_slash', 64, 64, (ctx) => {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(32, 32, 22, -0.8, 0.85); ctx.stroke();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(32, 32, 16, -0.7, 0.75); ctx.stroke();
    });
  }
};
