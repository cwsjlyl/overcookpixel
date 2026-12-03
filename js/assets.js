/**
 * ASSETS_CONFIG & HD-2D 像素圖集處理管線
 * 1. 自動嘗試從 `sprites/` 載入外部像素圖集（chef.png, tileset.png, map.png, items.png）
 * 2. 支援從大廳直接選取本機 4 張 PNG 即時轉換快取（localStorage）並熱更新至場景
 * 3. 對高解析 AI 生圖（如 1024x1024 / 1408x768）自動執行 1/4 最近鄰插值（2::4 中心取樣）消除假像素毛邊
 * 4. 自動執行 #FF00FF 洋紅背景與深紫色格線去背（Chroma-Key），並提供全套 32-bit 程序化像素 Fallback
 */
window.ASSETS_CONFIG = {
  autoLoadExternal: true,
  chromaKeyMagenta: true,
  tileSize: 32,
  storagePrefix: 'overpixel_sheet_',
  externalPaths: {
    chef: 'sprites/chef.png',
    tileset: 'sprites/tileset.png',
    map: 'sprites/map.png',
    items: 'sprites/items.png'
  }
};

/**
 * 將高解析 AI 像素圖（>= 700px）以精準 1/4 中心點最近鄰插值縮小，轉為銳利原生像素圖
 */
function normalizePixelSheetCanvas(srcImg) {
  const w = srcImg.naturalWidth || srcImg.width;
  const h = srcImg.naturalHeight || srcImg.height;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sctx = srcCanvas.getContext('2d');
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(srcImg, 0, 0);

  if (w < 700 && h < 500) {
    return srcCanvas;
  }

  const dw = Math.floor(w / 4);
  const dh = Math.floor(h / 4);
  const srcData = sctx.getImageData(0, 0, w, h).data;
  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = dw;
  dstCanvas.height = dh;
  const dctx = dstCanvas.getContext('2d');
  const outImg = dctx.createImageData(dw, dh);
  const out = outImg.data;

  for (let y = 0; y < dh; y++) {
    const sy = Math.min(h - 1, y * 4 + 2);
    for (let x = 0; x < dw; x++) {
      const sx = Math.min(w - 1, x * 4 + 2);
      const si = (sy * w + sx) * 4;
      const di = (y * dw + x) * 4;
      out[di] = srcData[si];
      out[di + 1] = srcData[si + 1];
      out[di + 2] = srcData[si + 2];
      out[di + 3] = srcData[si + 3];
    }
  }
  dctx.putImageData(outImg, 0, 0);
  return dstCanvas;
}

/**
 * 裁切指定區域、執行洋紅與格線去背，並等比例置中寫入 Phaser Texture
 */
function registerCroppedSprite(scene, key, sheetCanvas, sx, sy, sw, sh, dw, dh, removeMagenta = true) {
  if (!sheetCanvas || !sheetCanvas.width) return false;
  if (scene.textures.exists(key)) scene.textures.remove(key);

  const cut = document.createElement('canvas');
  cut.width = Math.max(1, sw);
  cut.height = Math.max(1, sh);
  const cctx = cut.getContext('2d');
  cctx.imageSmoothingEnabled = false;
  cctx.drawImage(sheetCanvas, sx, sy, sw, sh, 0, 0, cut.width, cut.height);

  if (removeMagenta && window.ASSETS_CONFIG.chromaKeyMagenta) {
    const imgData = cctx.getImageData(0, 0, cut.width, cut.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      if (r > 125 && b > 125 && g < 75 && Math.abs(r - b) < 55) {
        d[i + 3] = 0;
      }
    }
    cctx.putImageData(imgData, 0, 0);
  }

  const dst = document.createElement('canvas');
  dst.width = dw;
  dst.height = dh;
  const dctx = dst.getContext('2d');
  dctx.imageSmoothingEnabled = false;

  const scale = Math.min(dw / cut.width, dh / cut.height);
  const rw = Math.max(1, Math.round(cut.width * scale));
  const rh = Math.max(1, Math.round(cut.height * scale));
  const ox = Math.floor((dw - rw) / 2);
  const oy = Math.floor((dh - rh) / 2);
  dctx.drawImage(cut, 0, 0, cut.width, cut.height, ox, oy, rw, rh);

  scene.textures.addCanvas(key, dst);
  return true;
}

/**
 * 自動辨識使用者匯入的 PNG 屬於哪一張圖集（依長寬比、洋紅背景比例與像素分佈）
 */
function classifySpriteSheetCanvas(normCanvas) {
  const w = normCanvas.width;
  const h = normCanvas.height;
  const ctx = normCanvas.getContext('2d');
  const d = ctx.getImageData(0, 0, w, h).data;

  // 正方形 1:1 必為廚師 8x8 Sprite Sheet
  if (Math.abs(w - h) <= 12) return 'chef';

  // 統計洋紅背景佔比：地圖底圖無洋紅背景（佔比極低）
  let magentaCount = 0;
  const total = w * h;
  for (let i = 0; i < d.length; i += 16) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (r > 140 && b > 140 && g < 70 && Math.abs(r - b) < 55) magentaCount++;
  }
  const magRatio = magentaCount / (total / 4);
  if (magRatio < 0.08) return 'map';

  // 區分工作台 Tileset 與食材圖示 Sheet：工作台上半部物件高度較滿，食材呈 5 欄整齊小圖示洋紅佔比較高
  return magRatio > 0.52 ? 'items' : 'tileset';
}

window.LoadedSheetCanvases = {
  chef: null,
  tileset: null,
  map: null,
  items: null
};

function loadCachedSheetsFromStorage() {
  const keys = ['chef', 'tileset', 'map', 'items'];
  const promises = keys.map((k) => {
    const dataUrl = localStorage.getItem(window.ASSETS_CONFIG.storagePrefix + k);
    if (!dataUrl) return Promise.resolve();
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        window.LoadedSheetCanvases[k] = normalizePixelSheetCanvas(img);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = dataUrl;
    });
  });
  return Promise.all(promises);
}

window.importLocalSpriteFiles = async function importLocalSpriteFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return [];
  const imported = [];

  for (const file of files) {
    const bmpUrl = URL.createObjectURL(file);
    await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const norm = normalizePixelSheetCanvas(img);
        const fname = file.name.toLowerCase();
        let slot = null;
        if (fname.includes('chef')) slot = 'chef';
        else if (fname.includes('tile') || fname.includes('station')) slot = 'tileset';
        else if (fname.includes('map') || fname.includes('bg') || fname.includes('floor')) slot = 'map';
        else if (fname.includes('item') || fname.includes('food')) slot = 'items';
        else slot = classifySpriteSheetCanvas(norm);

        window.LoadedSheetCanvases[slot] = norm;
        try {
          localStorage.setItem(window.ASSETS_CONFIG.storagePrefix + slot, norm.toDataURL('image/png'));
        } catch (_) {}
        imported.push(slot);
        URL.revokeObjectURL(bmpUrl);
        resolve();
      };
      img.onerror = () => {
        URL.revokeObjectURL(bmpUrl);
        resolve();
      };
      img.src = bmpUrl;
    });
  }
  return imported;
};

window.clearCachedSpriteFiles = function clearCachedSpriteFiles() {
  ['chef', 'tileset', 'map', 'items'].forEach((k) => {
    localStorage.removeItem(window.ASSETS_CONFIG.storagePrefix + k);
    window.LoadedSheetCanvases[k] = null;
  });
};

/**
 * 建立全套遊戲貼圖：優先使用外部 `sprites/*.png` 或快取圖集，缺省項目由高精度 32-bit 程序化像素自動補齊
 */
window.buildAllGameTextures = function buildAllGameTextures(scene, gameW, gameH) {
  const mk = (key, w, h, drawFn) => {
    if (scene.textures.exists(key)) scene.textures.remove(key);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    scene.textures.addCanvas(key, c);
  };

  const px = (ctx, x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // 1) 先建立完整 32-bit 程序化像素基礎貼圖（確保單機/GitHub Pages 未上傳 PNG 前 100% 零破圖）
  mk('floor_red_a', 32, 32, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#8c4a38');
    px(ctx, 1, 1, 30, 30, '#9e5642');
    px(ctx, 2, 2, 28, 2, '#b26852');
    px(ctx, 5, 22, 3, 2, '#7d4030');
  });
  mk('floor_red_b', 32, 32, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#733b2c');
    px(ctx, 1, 1, 30, 30, '#824434');
    px(ctx, 2, 2, 28, 2, '#91503f');
  });
  mk('floor_blue_a', 32, 32, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#364863');
    px(ctx, 1, 1, 30, 30, '#415675');
    px(ctx, 2, 2, 28, 2, '#526b8f');
  });
  mk('floor_blue_b', 32, 32, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#2b3a52');
    px(ctx, 1, 1, 30, 30, '#334561');
    px(ctx, 2, 2, 28, 2, '#3f5475');
  });
  mk('wall_divider', 32, 32, (ctx) => {
    px(ctx, 0, 0, 32, 32, '#221712');
    px(ctx, 2, 0, 28, 24, '#5c3c28');
    px(ctx, 4, 2, 24, 6, '#7a5238');
    px(ctx, 2, 24, 28, 8, '#3d271a');
    px(ctx, 14, 0, 4, 32, '#f4b41b');
  });
  mk('wall_invisible', 32, 32, (ctx) => ctx.clearRect(0, 0, 32, 32));

  const drawCounterBase = (ctx, topCol = '#d6a874', frontCol = '#8a5a36') => {
    px(ctx, 0, 0, 32, 32, '#261810');
    px(ctx, 1, 1, 30, 21, topCol);
    px(ctx, 2, 2, 28, 3, '#ebdcc3');
    px(ctx, 1, 22, 30, 9, frontCol);
    px(ctx, 3, 24, 26, 5, '#6e4527');
  };

  mk('st_counter', 32, 32, (ctx) => drawCounterBase(ctx));
  mk('st_chop', 32, 32, (ctx) => {
    drawCounterBase(ctx);
    px(ctx, 5, 4, 22, 14, '#f3e5ab');
    px(ctx, 6, 5, 20, 12, '#e6cf8b');
    px(ctx, 23, 5, 3, 8, '#dce4ec');
    px(ctx, 24, 13, 2, 4, '#3b2314');
  });
  mk('st_stove', 32, 32, (ctx) => {
    drawCounterBase(ctx, '#9aa5b4', '#525d6b');
    px(ctx, 2, 2, 28, 18, '#bfc8d4');
    px(ctx, 7, 4, 18, 14, '#22272e');
    px(ctx, 10, 6, 12, 10, '#3a424d');
    px(ctx, 13, 8, 6, 6, '#ff6b1a');
    px(ctx, 6, 25, 3, 3, '#ef4444');
    px(ctx, 14, 25, 3, 3, '#1f2937');
  });
  mk('st_sink', 32, 32, (ctx) => {
    drawCounterBase(ctx, '#94a3b8', '#475569');
    px(ctx, 4, 4, 24, 14, '#1e293b');
    px(ctx, 5, 5, 22, 12, '#38bdf8');
    px(ctx, 7, 7, 4, 3, '#e0f2fe');
    px(ctx, 18, 10, 5, 4, '#ffffff');
    px(ctx, 14, 1, 4, 5, '#e2e8f0');
  });
  mk('st_serve', 32, 32, (ctx) => {
    drawCounterBase(ctx, '#f59e0b', '#92400e');
    px(ctx, 3, 3, 26, 16, '#334155');
    for (let x = 5; x < 27; x += 5) px(ctx, x, 4, 2, 14, '#64748b');
    px(ctx, 12, 8, 8, 6, '#fde047');
  });
  mk('st_return', 32, 32, (ctx) => {
    drawCounterBase(ctx, '#78716c', '#44403c');
    px(ctx, 5, 5, 22, 12, '#57534e');
    px(ctx, 8, 8, 16, 6, '#cbd5e1');
  });
  mk('st_plates', 32, 32, (ctx) => {
    drawCounterBase(ctx);
    px(ctx, 7, 4, 18, 14, '#cbd5e1');
    px(ctx, 9, 6, 14, 10, '#f8fafc');
  });
  mk('st_trash', 32, 32, (ctx) => {
    px(ctx, 3, 3, 26, 26, '#1f2937');
    px(ctx, 5, 5, 22, 20, '#374151');
    px(ctx, 8, 8, 16, 14, '#111827');
    px(ctx, 11, 25, 10, 3, '#ef4444');
  });

  const mkCrate = (key, iconDraw) => {
    mk(key, 32, 32, (ctx) => {
      px(ctx, 0, 0, 32, 32, '#2b190d');
      px(ctx, 1, 1, 30, 21, '#b87b44');
      px(ctx, 3, 3, 26, 17, '#7c4d25');
      px(ctx, 1, 22, 30, 9, '#8c582b');
      iconDraw(ctx);
    });
  };
  mkCrate('crate_tomato', (ctx) => { px(ctx, 10, 6, 12, 11, '#ef4444'); px(ctx, 14, 4, 4, 3, '#22c55e'); });
  mkCrate('crate_meat', (ctx) => { px(ctx, 8, 6, 16, 11, '#b91c1c'); px(ctx, 12, 9, 6, 2, '#fecaca'); });
  mkCrate('crate_lettuce', (ctx) => { px(ctx, 9, 5, 14, 12, '#16a34a'); px(ctx, 11, 7, 10, 8, '#4ade80'); });
  mkCrate('crate_bun', (ctx) => { px(ctx, 9, 6, 14, 11, '#d97706'); px(ctx, 10, 7, 12, 8, '#f59e0b'); });

  mk('item_pan', 24, 24, (ctx) => { px(ctx, 3, 4, 16, 15, '#111827'); px(ctx, 5, 6, 12, 11, '#374151'); px(ctx, 18, 15, 5, 4, '#111827'); });
  mk('item_tomato', 22, 22, (ctx) => { px(ctx, 4, 5, 14, 13, '#7f1d1d'); px(ctx, 5, 6, 12, 11, '#ef4444'); px(ctx, 9, 3, 4, 3, '#16a34a'); });
  mk('item_tomato_chopped', 22, 22, (ctx) => { px(ctx, 3, 7, 9, 8, '#dc2626'); px(ctx, 10, 9, 9, 8, '#ef4444'); px(ctx, 5, 9, 5, 4, '#fca5a5'); });
  mk('item_lettuce', 22, 22, (ctx) => { px(ctx, 4, 4, 14, 14, '#14532d'); px(ctx, 5, 5, 12, 12, '#22c55e'); px(ctx, 8, 7, 6, 6, '#86efac'); });
  mk('item_lettuce_chopped', 22, 22, (ctx) => { px(ctx, 3, 8, 16, 8, '#15803d'); px(ctx, 5, 6, 5, 5, '#4ade80'); px(ctx, 11, 9, 6, 5, '#86efac'); });
  mk('item_meat_raw', 22, 22, (ctx) => { px(ctx, 3, 6, 16, 11, '#7f1d1d'); px(ctx, 4, 7, 14, 9, '#ef4444'); px(ctx, 6, 9, 9, 2, '#fee2e2'); });
  mk('item_meat_cooked', 22, 22, (ctx) => { px(ctx, 3, 6, 16, 11, '#3b180c'); px(ctx, 4, 7, 14, 9, '#7c3a1d'); px(ctx, 6, 8, 2, 7, '#291007'); px(ctx, 11, 8, 2, 7, '#291007'); });
  mk('item_meat_burnt', 22, 22, (ctx) => { px(ctx, 3, 6, 16, 11, '#09090b'); px(ctx, 5, 8, 12, 7, '#27272a'); });
  mk('item_bun', 22, 22, (ctx) => { px(ctx, 3, 5, 16, 12, '#78350f'); px(ctx, 4, 6, 14, 10, '#f59e0b'); px(ctx, 8, 8, 2, 2, '#fef3c7'); });
  mk('item_plate', 24, 24, (ctx) => { px(ctx, 2, 4, 20, 16, '#64748b'); px(ctx, 3, 5, 18, 14, '#f8fafc'); px(ctx, 6, 8, 12, 8, '#e2e8f0'); });
  mk('item_plate_dirty', 24, 24, (ctx) => { px(ctx, 2, 4, 20, 16, '#475569'); px(ctx, 3, 5, 18, 14, '#cbd5e1'); px(ctx, 6, 8, 6, 5, '#78350f'); px(ctx, 12, 10, 5, 4, '#65a30d'); });
  mk('item_burger_done', 26, 26, (ctx) => {
    px(ctx, 3, 7, 20, 14, '#64748b');
    px(ctx, 4, 8, 18, 12, '#f8fafc');
    px(ctx, 6, 14, 14, 4, '#d97706');
    px(ctx, 5, 11, 16, 3, '#7c3a1d');
    px(ctx, 5, 9, 16, 2, '#22c55e');
    px(ctx, 6, 4, 14, 5, '#f59e0b');
  });
  mk('item_extinguisher', 22, 26, (ctx) => {
    px(ctx, 7, 6, 9, 15, '#991b1b');
    px(ctx, 8, 7, 7, 13, '#ef4444');
    px(ctx, 9, 3, 5, 3, '#e2e8f0');
    px(ctx, 9, 11, 5, 4, '#fef08a');
  });

  // Procedural 4-dir animated fallback chefs
  const mkProcChef = (key, dir, handsUp, stepOffset, withKnife = false) => {
    mk(key, 34, 38, (ctx) => {
      px(ctx, 11, 30 + stepOffset, 5, 5, '#1f1612');
      px(ctx, 18, 30 - stepOffset, 5, 5, '#1f1612');
      px(ctx, 9, 19, 16, 12, '#231815');
      px(ctx, 10, 20, 14, 10, '#f8fafc');
      if (dir === 'up') {
        px(ctx, 10, 23, 14, 3, '#e84a3c');
      } else {
        px(ctx, 11, 21, 12, 9, '#e84a3c');
        px(ctx, 11, 27, 12, 3, '#991b1b');
      }
      px(ctx, 9, 10, 16, 11, '#231815');
      if (dir === 'up') {
        px(ctx, 10, 11, 14, 9, '#4a2e1b');
      } else {
        px(ctx, 10, 11, 14, 9, '#ffcca8');
        const ex = dir === 'left' ? 11 : dir === 'right' ? 16 : 12;
        px(ctx, ex, 14, 2, 3, '#1c1917');
        px(ctx, ex + 6, 14, 2, 3, '#1c1917');
      }
      px(ctx, 8, 2, 18, 9, '#1e293b');
      px(ctx, 9, 3, 16, 7, '#ffffff');
      const hy = handsUp ? 14 : 21;
      px(ctx, 6, hy, 4, 5, '#ffcca8');
      px(ctx, 24, hy, 4, 5, '#ffcca8');
      if (withKnife) px(ctx, 25, hy - 5, 3, 7, '#e2e8f0');
    });
  };

  ['down', 'up', 'left', 'right'].forEach((d) => {
    mkProcChef(`chef_${d}_idle_0`, d, false, 0);
    mkProcChef(`chef_${d}_idle_1`, d, false, 0);
    mkProcChef(`chef_${d}_walk_0`, d, false, 1);
    mkProcChef(`chef_${d}_walk_1`, d, false, -1);
    mkProcChef(`chef_${d}_carry_0`, d, true, 0);
    mkProcChef(`chef_${d}_carry_1`, d, true, 1);
  });
  mkProcChef('chef_chop_0', 'down', false, 0, true);
  mkProcChef('chef_chop_1', 'down', true, 0, true);

  // 2) 若外部 `sprites/*.png` 或大廳本機匯入圖集存在，立即覆寫為實機 32-bit 像素圖集！
  const getSheet = (slot, phaserKey) => {
    if (window.LoadedSheetCanvases[slot]) return window.LoadedSheetCanvases[slot];
    if (scene.textures.exists(phaserKey)) {
      const raw = scene.textures.get(phaserKey).getSourceImage();
      if (raw && raw.width > 0) {
        window.LoadedSheetCanvases[slot] = normalizePixelSheetCanvas(raw);
        return window.LoadedSheetCanvases[slot];
      }
    }
    return null;
  };

  const mapSheet = getSheet('map', 'ext_map');
  const chefSheet = getSheet('chef', 'ext_chef');
  const tileSheet = getSheet('tileset', 'ext_tileset');
  const itemSheet = getSheet('items', 'ext_items');

  const loadedNames = [];

  if (mapSheet) {
    registerCroppedSprite(scene, 'arena_map_bg', mapSheet, 0, 0, mapSheet.width, mapSheet.height, gameW, gameH, false);
    loadedNames.push('地圖');
  }

  if (chefSheet) {
    const cw = chefSheet.width / 8;
    const ch = chefSheet.height / 8;
    const pad = Math.max(1, Math.round(cw / 32));
    const sliceCell = (key, col, row) => registerCroppedSprite(
      scene, key, chefSheet,
      Math.round(col * cw) + pad,
      Math.round(row * ch) + pad,
      Math.round(cw) - pad * 2,
      Math.round(ch) - pad * 2,
      34, 38, true
    );

    sliceCell('chef_down_idle_0',  0, 0);
    sliceCell('chef_down_idle_1',  3, 0);
    sliceCell('chef_down_walk_0',  6, 0);
    sliceCell('chef_down_walk_1',  3, 1);

    sliceCell('chef_up_idle_0',    2, 0);
    sliceCell('chef_up_idle_1',    2, 0);
    sliceCell('chef_up_walk_0',    5, 0);
    sliceCell('chef_up_walk_1',    2, 1);

    sliceCell('chef_right_idle_0', 1, 0);
    sliceCell('chef_right_idle_1', 7, 0);
    sliceCell('chef_right_walk_0', 1, 1);
    sliceCell('chef_right_walk_1', 4, 1);

    sliceCell('chef_left_idle_0',  1, 4);
    sliceCell('chef_left_idle_1',  1, 5);
    sliceCell('chef_left_walk_0',  2, 7);
    sliceCell('chef_left_walk_1',  5, 7);

    sliceCell('chef_down_carry_0',  6, 2);
    sliceCell('chef_down_carry_1',  6, 3);
    sliceCell('chef_up_carry_0',    7, 6);
    sliceCell('chef_up_carry_1',    5, 2);
    sliceCell('chef_right_carry_0', 7, 2);
    sliceCell('chef_right_carry_1', 4, 2);
    sliceCell('chef_left_carry_0',  2, 6);
    sliceCell('chef_left_carry_1',  5, 6);

    sliceCell('chef_chop_0', 0, 2);
    sliceCell('chef_chop_1', 0, 3);
    loadedNames.push('廚師');
  }

  if (tileSheet) {
    const sx = tileSheet.width / 352;
    const sy = tileSheet.height / 192;
    const cutT = (key, x, y, w, h, dw = 32, dh = 32) => registerCroppedSprite(
      scene, key, tileSheet,
      Math.round(x * sx), Math.round(y * sy), Math.round(w * sx), Math.round(h * sy),
      dw, dh, true
    );
    cutT('st_chop',        3,  19, 113, 75, 32, 32);
    cutT('st_stove',     133,   1,  87, 93, 32, 32);
    cutT('st_sink',      236,   5,  64, 89, 32, 32);
    cutT('st_plates',    297,   5,  53, 89, 32, 32);
    cutT('crate_tomato',  61,  97,  25, 30, 32, 32);
    cutT('crate_lettuce', 90,  97,  25, 30, 32, 32);
    cutT('crate_meat',   149,  97,  25, 30, 32, 32);
    cutT('crate_bun',    237,  97,  25, 30, 32, 32);
    cutT('st_serve',      47, 131,  96, 59, 32, 32);
    cutT('st_trash',     285, 126,  49, 65, 32, 32);
    cutT('st_counter',     4,  20,  58, 74, 32, 32);
    cutT('item_pan',     177,  22,  39, 39, 24, 24);
    loadedNames.push('工作台');
  }

  if (itemSheet) {
    const sx = itemSheet.width / 352;
    const sy = itemSheet.height / 192;
    const cutI = (key, x, y, w, h, dw = 22, dh = 22) => registerCroppedSprite(
      scene, key, itemSheet,
      Math.round(x * sx), Math.round(y * sy), Math.round(w * sx), Math.round(h * sy),
      dw, dh, true
    );
    cutI('item_tomato',          16,   8, 49, 47, 22, 22);
    cutI('item_tomato_chopped',  80,  12, 58, 38, 22, 22);
    cutI('item_meat_raw',       148,   9, 58, 44, 22, 22);
    cutI('item_meat_cooked',    216,   9, 57, 44, 22, 22);
    cutI('item_meat_burnt',     283,   9, 58, 44, 22, 22);
    cutI('item_lettuce',         17,  66, 49, 52, 22, 22);
    cutI('item_lettuce_chopped', 78,  71, 60, 42, 22, 22);
    cutI('item_bun',            145,  72, 62, 37, 22, 22);
    cutI('item_plate',          216,  66, 56, 52, 24, 24);
    cutI('item_plate_dirty',    283,  66, 56, 52, 24, 24);
    cutI('item_burger_done',     81, 129, 56, 55, 26, 26);
    cutI('item_soup',           150, 126, 53, 56, 24, 24);
    cutI('item_extinguisher',   226, 126, 35, 59, 22, 26);
    loadedNames.push('食材');
  }

  // 3) 隊伍光環、橢圓陰影與 HD-2D 粒子貼圖
  mk('ring_red', 34, 18, (ctx) => {
    ctx.strokeStyle = '#ff4d3d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(17, 9, 14, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(232, 74, 60, 0.25)';
    ctx.fill();
  });
  mk('ring_blue', 34, 18, (ctx) => {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(17, 9, 14, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fill();
  });
  mk('shadow_oval', 28, 12, (ctx) => {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
    ctx.beginPath();
    ctx.ellipse(14, 6, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  mk('p_smoke', 8, 8, (ctx) => { px(ctx, 1, 1, 6, 6, '#e2e8f0'); px(ctx, 2, 2, 4, 4, '#ffffff'); });
  mk('p_crumb', 4, 4, (ctx) => px(ctx, 0, 0, 4, 4, '#86efac'));
  mk('p_star', 8, 8, (ctx) => { px(ctx, 3, 0, 2, 8, '#fde047'); px(ctx, 0, 3, 8, 2, '#fde047'); px(ctx, 2, 2, 4, 4, '#ffffff'); });
  mk('p_flame', 8, 8, (ctx) => { px(ctx, 1, 1, 6, 6, '#f97316'); px(ctx, 2, 2, 4, 4, '#fde047'); });
  mk('p_frost', 6, 6, (ctx) => { px(ctx, 1, 1, 4, 4, '#7dd3fc'); px(ctx, 2, 2, 2, 2, '#ffffff'); });
  mk('p_ember', 4, 4, (ctx) => { px(ctx, 0, 0, 4, 4, '#fb923c'); px(ctx, 1, 1, 2, 2, '#fef08a'); });

  const statusEl = document.getElementById('sprite-pack-status');
  if (statusEl) {
    statusEl.innerHTML = loadedNames.length
      ? `✨ 已啟用實機 32-bit 像素圖集（<strong>${loadedNames.join('、')}</strong>）｜1/4 最近鄰銳利格線 + 自動洋紅去背`
      : '🎨 目前使用內建 32-bit 程序化像素貼圖（可將 4 張 PNG 放入 <code>sprites/</code> 或點擊右側按鈕即時匯入）';
  }
};

window.loadCachedSheetsFromStorage = loadCachedSheetsFromStorage;
