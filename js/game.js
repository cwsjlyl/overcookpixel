/**
 * OVERPIXEL! 64 — 64-Bit Hi-Bit / HD-2D 完整廚房遊戲引擎
 * 包含：
 *  - 9 款可選角色與專屬被動天賦
 *  - 4 大主題餐廳（傳統餐廳、水上餐廳、快餐店、中菜餐廳）與獨特地形／危機（水流積水、廚房老鼠）
 *  - 單人、雙人合作（含 AI 搭檔／Supabase 連線）、四人 2v2 紅藍對戰（含 4 人 AI／Supabase 連線）
 *  - 嚴格五階段工作台狀態機、不遮擋智慧中文回饋提示、右上角 FIFO 客人訂單、FEVER 狂熱時間與最後 30 秒衝刺
 */

const TILE_PX = 96;

class KitchenScene extends Phaser.Scene {
  constructor() {
    super('KitchenScene');
    this.levelData = window.LEVELS_DATA[0];
    this.playMode = 'solo'; // 'solo' | 'coop' | '2v2'
    this.localCharId = 'chef_male';
    this.gridW = 13;
    this.gridH = 8;
    this.grid = [];
    this.stations = [];
    this.stationByCoord = new Map();
    this.chefs = [];
    this.localChef = null;
    this.aiChefs = [];
    this.remoteChefs = new Map();

    // 動態環境危機（水流積水 / 偷吃老鼠）
    this.hazards = [];
    this.hazardSeq = 1;
    this.hazardSpawnTimer = 12;

    // 客人訂單佇列（FIFO 次序，顯示於右上角）
    this.orders = [];
    this.orderSeq = 1;
    this.score = 0;
    this.coins = 0;
    this.combo = 1;
    this.streak = 0;
    this.maxStreak = 0;
    this.completedOrders = 0;
    this.burntCount = 0;
    this.hazardsCleared = 0;
    this.vipServed = 0;
    this.isDailyChallenge = false;
    this.dailyModifier = null;
    this.shopMods = window.ShopManager.getModifiers();
    this.feverTimer = 0;
    this.rushHourTriggered = false;

    this.scores = { red: 0, blue: 0 };
    this.completedByTeam = { red: 0, blue: 0 };

    this.timeLeft = 180;
    this.matchActive = false;
    this._matchFinalized = false;
    this.texturesReady = false;
    this._pendingBuildArgs = null;
    this.isAndroid = /Android/i.test(navigator.userAgent || '');
    // Android 改採穩定 Canvas 渲染 + 停用重載 Light2D，杜絕黑底綠框貼圖遺失與卡頓！
    this.useLights = !this.isAndroid;
    this.lightsSupported = false;
    this.dynamicLights = [];
    this.dirtyReturnTimers = [];
    this.riverBoats = [];
    this.hostSyncAccum = 0;
    this.hudSyncAccum = 0;
    this.guidePulseAccum = 0;
    this._lastBubbleKey = '';
    this.selectedStation = null;
    this.pathDots = [];
    this.guidePulseGfx = null;
    this.seatWatchAccum = 0;
    this.humanSeatIds = new Set();
    this.takenOverIds = new Set();
    this._seatTakenNotified = false;
  }

  vibrateMobile(pattern) {
    try {
      if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
    } catch (_) {}
  }

  resetInputPointers() {
    try {
      if (this.game && this.game.input) this.game.input.enabled = true;
      if (this.input) {
        this.input.enabled = true;
        if (typeof this.input.resetPointers === 'function') this.input.resetPointers();
        const mgr = this.input.manager;
        if (mgr && Array.isArray(mgr.pointers)) {
          mgr.pointers.forEach((p) => {
            if (!p) return;
            p.isDown = false;
            p.primaryDown = false;
            p.buttons = 0;
          });
        }
      }
      if (this.scale) this.scale.refresh();
    } catch (_) {}
  }

  preload() {
    this.load.on('loaderror', () => {});
    window.AssetsPipeline.preloadExternalSheets(this);
  }

  create() {
    this.loadedSheetNames = window.AssetsPipeline.buildAllTextures(this);
    this.texturesReady = true;
    window.NET.scene = this;
    this.lightsSupported = this.sys.game.renderer.type === Phaser.WEBGL && !!this.lights;

    // 防止 Android/iOS 從背景切回或 WebGL Context 重置時貼圖變黑底綠框 (__MISSING)
    if (!this._boundRecovery) {
      this._boundRecovery = true;
      const recoverIfNeeded = () => {
        if (!this.textures || !this.textures.exists('floor_level1_a') || !this.textures.exists('st_counter')) {
          this.loadedSheetNames = window.AssetsPipeline.buildAllTextures(this);
          this.texturesReady = true;
          if (this.levelData && !this.matchActive) {
            this.buildLevel(this.levelData.id, this.playMode, this.localCharId, false);
          }
        }
        if (this.scale) this.scale.refresh();
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') setTimeout(recoverIfNeeded, 120);
      });
      if (this.game && this.game.canvas) {
        this.game.canvas.addEventListener('webglcontextrestored', () => {
          setTimeout(recoverIfNeeded, 80);
        }, false);
      }
    }

    this.input.on('pointerdown', (pointer) => {
      if (!this.matchActive) return;
      // 若食譜抽屜開啟中，點擊廚房畫面先收起食譜並即時執行操作
      const drawer = document.getElementById('recipe-drawer');
      if (drawer && !drawer.classList.contains('hidden')) {
        drawer.classList.add('hidden');
      }
      this.handleWorldTap(pointer.worldX, pointer.worldY);
    });

    this.setupKeyboard();

    if (window.UIController && window.UIController.onAssetsReady) {
      window.UIController.onAssetsReady(this.loadedSheetNames);
    }

    if (this._pendingBuildArgs) {
      const args = this._pendingBuildArgs;
      this._pendingBuildArgs = null;
      this.buildLevel(...args);
    } else {
      this.buildLevel('level1', 'solo', this.localCharId, false);
    }
  }

  setupKeyboard() {
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      e: Phaser.Input.Keyboard.KeyCodes.E
    });
    this.input.keyboard.on('keydown-SPACE', () => this.handleKeyboardInteract());
    this.input.keyboard.on('keydown-E', () => this.handleKeyboardInteract());
  }

  lit(obj) {
    if (this.lightsSupported && this.useLights && obj && obj.setPipeline) {
      obj.setPipeline('Light2D');
    }
    return obj;
  }

  toggleLighting() {
    this.useLights = !this.useLights;
    if (this.lightsSupported) {
      if (this.useLights) this.lights.enable().setAmbientColor(this.levelData.theme.ambientHex);
      else this.lights.disable();
      this.children.list.forEach((child) => {
        if (child.setPipeline && child.getData && child.getData('supportsLight')) {
          if (this.useLights) child.setPipeline('Light2D');
          else child.resetPipeline();
        }
      });
    }
    return this.useLights;
  }

  clearSceneWorld() {
    this.children.removeAll(true);
    if (this.lightsSupported) {
      this.lights.lights = [];
      this.lights.disable();
    }
    this.stations = [];
    this.stationByCoord.clear();
    this.chefs = [];
    this.localChef = null;
    this.aiChefs = [];
    this.remoteChefs.clear();
    this.hazards = [];
    this.riverBoats = [];
    this.dynamicLights = [];
    this.dirtyReturnTimers = [];
    this.pathDots = [];
    this.selectedStation = null;
    this.clearSeatGraceTimers();
    this.humanSeatIds = new Set();
    this.takenOverIds = new Set();
  }

  buildLevel(levelId, playMode = 'solo', characterId = 'chef_male', startImmediately = true, dailyConfig = null, customDurationSec = null) {
    // 若貼圖尚未載入完成（常見於 Android 剛重入／快速點開始），先排隊等待 create() 建好貼圖，杜絕黑底綠框！
    if (!this.texturesReady || !this.textures.exists('st_counter')) {
      this._pendingBuildArgs = [levelId, playMode, characterId, startImmediately, dailyConfig, customDurationSec];
      if (startImmediately) this.showBannerToast('⏳ 正在載入 64-Bit 廚房貼圖，馬上開工…', 'info');
      return;
    }
    this.clearSceneWorld();
    this.levelData = window.RecipeLogic.getLevelById(levelId);
    this.playMode = playMode;
    this.localCharId = characterId || 'chef_male';
    this.isDailyChallenge = !!dailyConfig;
    this.dailyModifier = dailyConfig ? dailyConfig.modifier : null;
    this.shopMods = window.ShopManager.getModifiers();
    this.bridgeTileSet = new Set();
    this.iceTileSet = new Set();
    this.beltTiles = new Map();
    this._matchFinalized = false;
    this._lastBubbleKey = '';
    this.hudSyncAccum = 0;
    this.guidePulseAccum = 0;
    this.localReqSeq = 0;
    this.pendingReqUntil = 0;
    this.pendingReqStationIdx = null;
    this.pendingReqBoatId = null;
    this.ackSeqByPlayer = {};
    this.handledReqByPlayer = {};
    this.lastCratePickupAt = 0;
    this.lastCratePickupIdx = -1;
    this.lastBoatTransferAt = 0;

    const rawRows = playMode === '2v2' ? this.levelData.versusMap : this.levelData.soloMap;
    this.gridH = rawRows.length;
    this.gridW = rawRows[0].length;
    const worldW = this.gridW * TILE_PX;
    const worldH = this.gridH * TILE_PX;

    this.scale.resize(worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBackgroundColor('#120c18');

    if (this.lightsSupported && this.useLights) {
      this.lights.enable().setAmbientColor(this.levelData.theme.ambientHex);
    }

    // 1. 鋪設地板、河道、木橋、中央牆與工作台
    this.grid = [];
    for (let gy = 0; gy < this.gridH; gy++) {
      const rowArr = [];
      const rowStr = rawRows[gy];
      for (let gx = 0; gx < this.gridW; gx++) {
        const ch = rowStr[gx];
        const px = gx * TILE_PX + TILE_PX / 2;
        const py = gy * TILE_PX + TILE_PX / 2;
        const teamSide = playMode === '2v2' ? (gx < 9 ? 'red' : gx > 9 ? 'blue' : 'center') : 'red';

        if (ch === '~') {
          rowArr.push(2); // River Water (non-walkable)
          const water = this.add.image(px, py, 'tile_river_water').setDisplaySize(TILE_PX, TILE_PX).setDepth(2);
          water.setData('supportsLight', true);
          this.lit(water);
          continue;
        }
        if (ch === 'L') {
          rowArr.push(2); // Volcano Lava River (non-walkable)
          const lava = this.add.image(px, py, 'tile_lava_river').setDisplaySize(TILE_PX, TILE_PX).setDepth(2);
          lava.setData('supportsLight', true);
          this.lit(lava);
          continue;
        }
        if (ch === '=') {
          rowArr.push(0); // Wooden/Stone Bridge (walkable!)
          this.bridgeTileSet.add(`${gx},${gy}`);
          const bridge = this.add.image(px, py, 'tile_wood_bridge').setDisplaySize(TILE_PX, TILE_PX).setDepth(2);
          bridge.setData('supportsLight', true);
          this.lit(bridge);
          continue;
        }
        if (ch === 'I') {
          rowArr.push(0); // Ice Speed Floor (+35% speed!)
          this.iceTileSet.add(`${gx},${gy}`);
          const ice = this.add.image(px, py, 'tile_ice_floor').setDisplaySize(TILE_PX, TILE_PX).setDepth(2);
          ice.setData('supportsLight', true);
          this.lit(ice);
          continue;
        }
        if (ch === '>' || ch === '<') {
          rowArr.push(0); // Starship Conveyor Belt (+45% with flow!)
          this.beltTiles.set(`${gx},${gy}`, ch === '>' ? 1 : -1);
          const belt = this.add.image(px, py, ch === '>' ? 'tile_belt_right' : 'tile_belt_left').setDisplaySize(TILE_PX, TILE_PX).setDepth(2);
          belt.setData('supportsLight', true);
          this.lit(belt);
          continue;
        }

        let floorTex = ((gx + gy) % 2 === 0) ? `floor_${this.levelData.id}_a` : `floor_${this.levelData.id}_b`;
        if (playMode === '2v2' && teamSide === 'blue') {
          floorTex = ((gx + gy) % 2 === 0) ? 'floor_blue_a' : 'floor_blue_b';
        }
        if (!this.textures.exists(floorTex)) floorTex = 'floor_level1_a';
        const floorImg = this.add.image(px, py, floorTex).setDisplaySize(TILE_PX, TILE_PX).setDepth(1);
        floorImg.setData('supportsLight', true);
        this.lit(floorImg);

        if (ch === '.') {
          rowArr.push(0);
        } else if (ch === '|') {
          rowArr.push(1);
          const wall = this.add.image(px, py, 'wall_divider').setDisplaySize(TILE_PX, TILE_PX).setDepth(6);
          wall.setData('supportsLight', true);
          this.lit(wall);
        } else {
          rowArr.push(1);
          this.createStation(gx, gy, ch, teamSide);
        }
      }
      this.grid.push(rowArr);
    }

    // 2. 輔助視覺層（引導光圈、選中框、氣泡）
    this.guidePulseGfx = this.add.graphics().setDepth(41);
    this.highlightGfx = this.add.graphics().setDepth(45);
    this.statusBubbleContainer = this.add.container(0, 0).setDepth(75).setVisible(false);
    this.statusBubbleBg = this.add.graphics();
    this.statusBubbleTxt = this.add.text(0, 0, '', {
      fontFamily: '"Noto Sans TC", sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#fffbeb',
      align: 'center'
    }).setOrigin(0.5);
    this.statusBubbleContainer.add([this.statusBubbleBg, this.statusBubbleTxt]);

    // 3. 建立角色（單人 / 雙人合作 / 四人 2v2 / 兩座孤島左右分工）與香港霓虹裝飾／河流漂流小船
    if (this.levelData.hasHkNeon && this.textures.exists('prop_hk_neon')) {
      const signCols = playMode === '2v2' ? [0, 9, 18] : [0, 6, 12];
      const labels = ['香港大排檔', '正宗魚蛋', '冰火菠蘿油'];
      signCols.forEach((sc, idx) => {
        const sx = sc * TILE_PX + TILE_PX / 2;
        const sy = (this.gridH - 1) * TILE_PX + TILE_PX / 2;
        this.add.image(sx, sy - 6, 'prop_hk_neon').setDisplaySize(54, 42).setDepth(16);
        this.add.text(sx, sy + 20, labels[idx % labels.length], {
          fontFamily: '"Noto Sans TC", sans-serif', fontSize: '11px', fontStyle: 'bold',
          color: '#5eead4', backgroundColor: 'rgba(15, 23, 42, 0.88)', padding: { x: 4, y: 1 }
        }).setOrigin(0.5).setDepth(17);
      });
    }
    this.spawnChefs();
    this.computeReachableFloors();
    if (this.levelData.isTwinIslands) {
      this.spawnRiverBoats();
    }

    // 4. 重設分數、訂單、危機與狀態（支援玩家自選 3 / 4 / 5 分鐘）
    this.score = 0;
    this.coins = 0;
    this.combo = 1;
    this.streak = 0;
    this.maxStreak = 0;
    this.completedOrders = 0;
    this.burntCount = 0;
    this.hazardsCleared = 0;
    this.vipServed = 0;
    this.feverTimer = 0;
    this.rushHourTriggered = false;
    this.scores = { red: 0, blue: 0 };
    this.completedByTeam = { red: 0, blue: 0 };
    this.isEndless = playMode === 'endless';
    this.endlessWave = 1;
    this.endlessHearts = window.GAME_CONSTANTS.ENDLESS_MAX_HEARTS;
    this.timeLeft = this.isEndless ? window.GAME_CONSTANTS.ENDLESS_START_SEC : (customDurationSec || this.levelData.duration);
    this.orders = [];
    this.orderSeq = 1;
    this.dirtyReturnTimers = [];
    const shieldMult = this.shopMods?.hasHazardShield ? 1.35 : 1.0;
    this.hazardSpawnTimer = Math.round(20 * shieldMult);
    this.specialEventTimer = Math.round((this.isEndless ? 24 : 34) * shieldMult);
    this.blackoutTimer = 0;
    this.repairsDone = 0;
    this.blackoutServed = 0;

    // 停電事件輕量遮罩層（100% Android 60FPS 友善：純矩形 + 角色頭燈加法光暈！）
    this.blackoutOverlay = this.add.rectangle(worldW / 2, worldH / 2, worldW + 20, worldH + 20, 0x050816, 0.62)
      .setDepth(57).setVisible(false);
    this.blackoutSpotlights = this.chefs.map((c) => {
      const spSize = this.shopMods?.hasBackupGen ? 340 : 230;
      return this.add.image(c.x, c.y, 'glow_warm')
        .setDisplaySize(spSize, spSize)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.88).setDepth(58).setVisible(false);
    });

    const resumeSnap = (startImmediately && window.NET && window.NET.consumePendingSnapshot)
      ? window.NET.consumePendingSnapshot()
      : null;

    if (startImmediately) {
      this.matchActive = true;
      window.SFX?.startBgm?.(this.levelData.id);
      if (!resumeSnap) {
        for (let i = 0; i < 3; i++) this.spawnOrder(i === 2 && this.isDailyChallenge);
      }
      this.syncHudUI();
      if (resumeSnap) {
        this.applyMatchSnapshot(resumeSnap);
        this.showBannerToast('已回到原來的座位，對局繼續。', 'ok');
      } else if (this.isEndless) {
        this.showBannerToast(`♾️ 無盡高峰模式【${this.levelData.name}】開始！出菜加時、波次升溫，撐住 5 顆愛心衝高分！`, 'ok');
      } else if (this.isDailyChallenge && this.dailyModifier) {
        this.showBannerToast(`📅 今日挑戰賽【${this.dailyModifier.title}】開始！達標即領 +200 🪙！`, 'ok');
      } else if (this.levelData.hazards.length > 0) {
        this.showBannerToast(`✨ 歡迎來到【${this.levelData.name}】！留意突發環境事件並點擊處理！`, 'info');
      } else {
        this.showBannerToast(`🍳 歡迎來到【${this.levelData.name}】！右上角依序為客人點餐，點擊工作台開煮！`, 'info');
      }
    } else {
      this.matchActive = false;
    }
  }

  createStation(gx, gy, ch, teamSide) {
    const px = gx * TILE_PX + TILE_PX / 2;
    const py = gy * TILE_PX + TILE_PX / 2;

    const charTypeMap = {
      '#': 'counter', 'C': 'chop', 'A': 'slicer', 'S': 'stove', 'F': 'fryer',
      'O': 'oven', 'R': 'rice_cooker', 'K': 'wok', 'M': 'steamer',
      'P': 'plates', 'W': 'sink', 'T': 'trash', 'V': 'serve', 'D': 'return'
    };

    let type = charTypeMap[ch] || 'counter';
    let crateItem = null;
    if (ch >= '1' && ch <= '5') {
      type = 'crate';
      crateItem = this.levelData.crates[parseInt(ch, 10) - 1] || this.levelData.crates[0];
    }

    const texKey = `st_${type}`;
    this.add.image(px, py + TILE_PX * 0.42, 'shadow_ao').setDisplaySize(TILE_PX * 1.05, TILE_PX * 0.45).setAlpha(0.55).setDepth(4);
    const sprite = this.add.image(px, py, texKey).setDisplaySize(TILE_PX, TILE_PX).setDepth(10);
    sprite.setData('supportsLight', true);
    this.lit(sprite);

    const st = {
      idx: this.stations.length,
      gx, gy, x: px, y: py,
      type, team: teamSide, crateItem, sprite,
      state: 'EMPTY',
      item: null,
      progress: 0,
      cookTarget: null,
      cookDuration: 4.0,
      cookSpeedMult: 1.0,
      burnGraceBonus: 0,
      overcookTimer: 0,
      plateCount: type === 'plates' ? 4 : 0,
      dirtyCount: 0,
      choppingBy: null,
      washingBy: null,
      broken: false,
      repairProgress: 0,
      repairingBy: null,
      itemSprites: [],
      badgeText: null,
      barBg: null,
      barFill: null,
      stateIcon: null,
      particleAccum: 0
    };

    if (type === 'crate' && crateItem) {
      const meta = window.ITEMS_META[crateItem];
      if (meta) {
        const icon = this.add.image(px, py - 10, meta.sprite).setDisplaySize(54, 54).setDepth(14);
        icon.setData('supportsLight', true);
        this.lit(icon);
        this.add.text(px, py + 26, meta.badge, {
          fontFamily: '"Noto Sans TC", sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fffbeb',
          backgroundColor: 'rgba(24, 14, 10, 0.82)',
          padding: { x: 5, y: 2 }
        }).setOrigin(0.5).setDepth(15);
      }
    }

    if (['stove', 'fryer', 'oven', 'wok', 'steamer', 'serve'].includes(type)) {
      this.add.image(px, py - 6, 'glow_warm')
        .setDisplaySize(TILE_PX * 1.85, TILE_PX * 1.85)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(type === 'serve' ? 0.28 : 0.38)
        .setDepth(12);
      if (this.lightsSupported) {
        const lightCol = type === 'serve' ? 0xfde047 : type === 'fryer' ? 0xfbbf24 : type === 'wok' ? 0x60a5fa : 0xff8c42;
        const pt = this.lights.addLight(px, py, 230, lightCol, 1.3);
        this.dynamicLights.push({ light: pt, baseIntensity: 1.3, phase: Math.random() * 6.28 });
      }
    }

    // 進度條放置於不超出頂邊界的位置
    const barY = gy === 0 ? py + 38 : py - 42;
    const iconY = gy === 0 ? py + 20 : py - 58;

    st.barBg = this.add.rectangle(px, barY, 72, 12, 0x111827, 0.92)
      .setStrokeStyle(2, 0xfef3c7, 0.9)
      .setDepth(42).setVisible(false);
    st.barFill = this.add.rectangle(px - 34, barY, 0, 8, 0x22c55e, 1)
      .setOrigin(0, 0.5).setDepth(43).setVisible(false);

    st.badgeText = this.add.text(px, py + 32, '', {
      fontFamily: '"Noto Sans TC", sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#fef08a',
      backgroundColor: 'rgba(15, 10, 24, 0.86)',
      padding: { x: 5, y: 2 }
    }).setOrigin(0.5).setDepth(44).setVisible(false);

    st.stateIcon = this.add.text(px, iconY, '', {
      fontFamily: '"Noto Sans TC", sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#181020',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(46).setVisible(false);

    this.stations.push(st);
    this.stationByCoord.set(`${gx},${gy}`, st);
    this.refreshStationVisual(st);
  }

  spawnChefs() {
    const allChars = window.CHARACTERS_DATA;
    const pickOtherChar = (excludeIds, idx = 0) => {
      const pool = allChars.filter((c) => !excludeIds.includes(c.id));
      return pool[idx % pool.length]?.id || 'chef_female';
    };

    const createChefEntity = (id, nickname, team, charId, gx, gy, isLocal = false, isAI = false) => {
      const charData = window.RecipeLogic.getCharacterById(charId);
      const px = gx * TILE_PX + TILE_PX / 2;
      const py = gy * TILE_PX + TILE_PX / 2;

      const shadow = this.add.image(px, py + 32, 'shadow_ao').setDisplaySize(70, 32).setDepth(20);
      const ringColor = team === 'red' ? 0xf87171 : 0x38bdf8;
      const ring = this.add.ellipse(px, py + 30, 64, 26, ringColor, 0.25)
        .setStrokeStyle(3.5, ringColor, 0.95).setDepth(21);

      const sprite = this.add.image(px, py - 8, charData.sprite).setDisplaySize(86, 86).setDepth(26);
      sprite.setData('supportsLight', true);
      this.lit(sprite);

      const nameTag = this.add.text(px, py + 46, nickname, {
        fontFamily: '"Noto Sans TC", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: team === 'red' ? '#fecaca' : '#bae6fd',
        backgroundColor: 'rgba(15, 10, 24, 0.82)',
        padding: { x: 6, y: 1 }
      }).setOrigin(0.5).setDepth(35);

      const heldContainer = this.add.container(px, py - 44).setDepth(32);
      const actionRing = this.add.graphics().setDepth(48);

      // 商店外觀特效（僅套用於本地玩家角色，支援皇冠／光環／星塵拖尾！）
      const cos = isLocal ? (this.shopMods?.cosmetics || {}) : {};
      let crownSprite = null;
      if (cos.hat === 'crown_gold') {
        crownSprite = this.add.text(px, py - 54, '👑', { fontSize: '20px' }).setOrigin(0.5).setDepth(34);
      }
      if (cos.aura === 'aura_flame') ring.setFillStyle(0xf97316, 0.35).setStrokeStyle(4, 0xfacc15, 0.98);
      else if (cos.aura === 'aura_frost') ring.setFillStyle(0x38bdf8, 0.35).setStrokeStyle(4, 0xe0f2fe, 0.98);
      else if (cos.aura === 'aura_rainbow') ring.setFillStyle(0xec4899, 0.32).setStrokeStyle(4, 0x38bdf8, 0.98);

      const chef = {
        id, nickname, team, charId, charData, isLocal, isAI,
        x: px, y: py, gx, gy,
        facing: 'down',
        walkPhase: 0,
        path: [],
        pendingStation: null,
        pendingHazard: null,
        pendingBoat: null,
        pendingBoatDock: null,
        activeAction: null,
        held: null,
        baseSpeed: 315 * (charData.mods.speed || 1),
        slowTimer: 0,
        stunTimer: 0,
        statusTag: this.add.text(px, py - 62, '', {
          fontFamily: '"Noto Sans TC", sans-serif', fontSize: '13px', fontStyle: 'bold',
          color: '#fde047', stroke: '#120c18', strokeThickness: 4
        }).setOrigin(0.5).setDepth(49).setVisible(false),
        chopSfxAccum: 0,
        trailAccum: 0,
        aiThinkAccum: Math.random() * 0.5,
        cosmetics: cos,
        crownSprite,
        shadow, ring, sprite, nameTag, heldContainer, actionRing
      };
      this.chefs.push(chef);
      if (isAI) this.aiChefs.push(chef);
      return chef;
    };

    const usedChars = [this.localCharId];
    const isTwin = !!this.levelData.isTwinIslands;
    const localTeam = this.playMode === '2v2' ? window.NET.team : 'red';
    // 兩座孤島模式：房主／本機玩家在左島(gx=3)備料切菜，合作夥伴／AI 在右島(gx=9)烹調出餐！
    let prefLocalX = localTeam === 'blue' ? 14 : 3;
    if (isTwin) {
      if (this.playMode === '2v2') {
        prefLocalX = localTeam === 'blue' ? (window.NET.isHost ? 16 : 12) : (window.NET.isHost ? 2 : 6);
      } else {
        prefLocalX = (!window.NET.connected || window.NET.isHost) ? 3 : 9;
      }
    }
    const localPos = this.findWalkableNear(prefLocalX, 3);
    this.localChef = createChefEntity(
      window.NET.playerId,
      window.NET.nickname || '玩家',
      localTeam,
      this.localCharId,
      localPos.gx, localPos.gy,
      true, false
    );

    // 連線真實玩家加入（合作最多再加 1 人；2v2 每隊最多 2 人，含自己）
    const remoteMembers = window.NET.connected
      ? Object.values(window.NET.roster).filter((m) => m && m.id !== window.NET.playerId)
      : [];
    let redHumans = localTeam === 'red' ? 1 : 0;
    let blueHumans = localTeam === 'blue' ? 1 : 0;

    remoteMembers.forEach((m, i) => {
      const mTeam = this.playMode === '2v2' ? (m.team === 'blue' ? 'blue' : 'red') : 'red';
      if (this.playMode === 'coop' && this.chefs.length >= 2) return;
      if (this.playMode === '2v2') {
        if (mTeam === 'red' && redHumans >= 2) return;
        if (mTeam === 'blue' && blueHumans >= 2) return;
      }
      let prefRx = mTeam === 'blue' && this.playMode === '2v2' ? 15 : 8;
      if (isTwin) {
        if (this.playMode === '2v2') {
          prefRx = mTeam === 'blue' ? (localTeam === 'blue' && prefLocalX > 14 ? 12 : 16) : (localTeam === 'red' && prefLocalX < 4 ? 6 : 2);
        } else {
          prefRx = prefLocalX < 6 ? 9 : 3;
        }
      }
      const pos = this.findWalkableNear(prefRx, 3 + (i % 3));
      const rc = createChefEntity(m.id, m.nickname || '夥伴', mTeam, m.characterId || pickOtherChar(usedChars, i), pos.gx, pos.gy, false, false);
      usedChars.push(rc.charId);
      this.remoteChefs.set(m.id, rc);
      if (mTeam === 'blue') blueHumans += 1;
      else redHumans += 1;
    });

    // 雙人合作 (coop) 或 兩座孤島（即使單人／無盡也自動配一位對岸孤島 AI 搭檔才能隔河送餐！）：
    if ((this.playMode === 'coop' || (isTwin && this.playMode !== '2v2')) && this.chefs.length < 2) {
      const partnerChar = pickOtherChar(usedChars, 0);
      usedChars.push(partnerChar);
      const partnerX = isTwin ? (prefLocalX < 6 ? 9 : 3) : 8;
      const pos = this.findWalkableNear(partnerX, 4);
      createChefEntity('ai_coop_1', isTwin ? '對岸搭檔 AI' : 'AI 搭檔', 'red', partnerChar, pos.gx, pos.gy, false, true);
    }

    // 四人 2v2 對戰：確保紅隊 2 人、藍隊 2 人（兩座孤島保證每隊左右島各 1 人！）
    if (this.playMode === '2v2') {
      const redChefs = this.chefs.filter((c) => c.team === 'red');
      const blueChefs = this.chefs.filter((c) => c.team === 'blue');

      for (let i = redChefs.length; i < 2; i++) {
        const cid = pickOtherChar(usedChars, i + 1);
        usedChars.push(cid);
        const rx = isTwin ? (redChefs.some((c) => c.gx < 4) ? 6 : 2) : 5;
        const pos = this.findWalkableNear(rx, 4 + i);
        const c = createChefEntity(`ai_red_${i}`, '紅隊 AI 隊友', 'red', cid, pos.gx, pos.gy, false, true);
        redChefs.push(c);
      }
      for (let i = blueChefs.length; i < 2; i++) {
        const cid = pickOtherChar(usedChars, i + 3);
        usedChars.push(cid);
        const bx = isTwin ? (blueChefs.some((c) => c.gx > 14) ? 12 : 16) : (13 + i);
        const pos = this.findWalkableNear(bx, 3 + i * 2);
        const c = createChefEntity(`ai_blue_${i}`, `藍隊 AI #${i + 1}`, 'blue', cid, pos.gx, pos.gy, false, true);
        blueChefs.push(c);
      }
    }

    this.humanSeatIds = new Set(this.chefs.filter((c) => !c.isAI).map((c) => c.id));
    if (window.NET && window.NET.connected && window.NET.phase === 'playing') {
      window.NET.resetPeerTimers();
    }
  }

  findWalkableNear(prefX, prefY, teamLimit = null) {
    for (let r = 0; r < 8; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = prefX + dx;
          const ny = prefY + dy;
          if (!this.isWalkable(nx, ny)) continue;
          if (teamLimit === 'red' && nx >= 9) continue;
          if (teamLimit === 'blue' && nx <= 9) continue;
          return { gx: nx, gy: ny };
        }
      }
    }
    return { gx: 2, gy: 2 };
  }

  isWalkable(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= this.gridW || gy >= this.gridH) return false;
    return this.grid[gy][gx] === 0;
  }

  // ==================== A* 最短路徑尋路 ====================
  findPathAStar(startX, startY, goalX, goalY, team = null) {
    if (startX === goalX && startY === goalY) return [];
    if (!this.isWalkable(goalX, goalY)) return null;

    const key = (x, y) => `${x},${y}`;
    const open = [{ x: startX, y: startY, g: 0, f: Math.abs(goalX - startX) + Math.abs(goalY - startY) }];
    const cameFrom = new Map();
    const gScore = new Map([[key(startX, startY), 0]]);
    const closed = new Set();

    while (open.length > 0) {
      open.sort((a, b) => a.f - b.f);
      const cur = open.shift();
      const ck = key(cur.x, cur.y);
      if (cur.x === goalX && cur.y === goalY) {
        const path = [];
        let trace = ck;
        while (trace && trace !== key(startX, startY)) {
          const [tx, ty] = trace.split(',').map(Number);
          path.unshift({ gx: tx, gy: ty });
          trace = cameFrom.get(trace);
        }
        return path;
      }
      closed.add(ck);

      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const nk = key(nx, ny);
        if (!this.isWalkable(nx, ny) || closed.has(nk)) continue;
        if (this.playMode === '2v2' && team) {
          if (team === 'red' && nx >= 9) continue;
          if (team === 'blue' && nx <= 9) continue;
        }
        const tentG = cur.g + 1;
        if (tentG < (gScore.get(nk) ?? Infinity)) {
          cameFrom.set(nk, ck);
          gScore.set(nk, tentG);
          const h = Math.abs(goalX - nx) + Math.abs(goalY - ny);
          const exist = open.find((n) => n.x === nx && n.y === ny);
          if (exist) { exist.g = tentG; exist.f = tentG + h; }
          else open.push({ x: nx, y: ny, g: tentG, f: tentG + h });
        }
      }
    }
    return null;
  }

  findBestAdjacentPath(chef, gx, gy) {
    const cx = Math.floor(chef.x / TILE_PX);
    const cy = Math.floor(chef.y / TILE_PX);
    if (Math.abs(cx - gx) + Math.abs(cy - gy) <= 1) {
      return { adjacent: true, path: [], targetTile: { gx: cx, gy: cy } };
    }
    let bestPath = null;
    let bestTile = null;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = gx + dx;
      const ny = gy + dy;
      if (!this.isWalkable(nx, ny)) continue;
      const p = this.findPathAStar(cx, cy, nx, ny, chef.team);
      if (p && (!bestPath || p.length < bestPath.length)) {
        bestPath = p;
        bestTile = { gx: nx, gy: ny };
      }
    }
    return bestPath ? { adjacent: false, path: bestPath, targetTile: bestTile } : null;
  }

  // ==================== 兩座孤島：河流漂流小船系統（由上而下流動 5 艘船，雙邊協力傳菜！） ====================
  getRiverCols() {
    if (!this.levelData || !this.levelData.isTwinIslands) return [];
    return this.playMode === '2v2'
      ? (this.levelData.riverColsVersus || [4, 14])
      : (this.levelData.riverColsSolo || [6]);
  }

  spawnRiverBoats() {
    this.riverBoats = [];
    const cols = this.getRiverCols();
    const perRiver = this.playMode === '2v2' ? 5 : (this.levelData.boatCount || 6);
    const worldH = this.gridH * TILE_PX;
    const spacing = worldH / perRiver;
    let uid = 1;

    cols.forEach((col) => {
      const bx = col * TILE_PX + TILE_PX / 2;
      for (let i = 0; i < perRiver; i++) {
        const by = i * spacing + TILE_PX * 0.5;
        const ring = this.add.ellipse(bx, by + 2, 78, 90, 0x34d399, 0.14)
          .setStrokeStyle(3.5, 0x34d399, 0.8).setDepth(12).setVisible(false);
        const sprite = this.add.image(bx, by, this.textures.exists('prop_river_boat') ? 'prop_river_boat' : 'st_counter')
          .setDisplaySize(74, 86).setDepth(13);
        const itemImg = this.add.image(bx, by - 4, 'item_plate_clean')
          .setDisplaySize(50, 50).setDepth(17).setVisible(false);
        const badgeTxt = this.add.text(bx, by + 28, '', {
          fontFamily: '"Noto Sans TC", sans-serif', fontSize: '13px', fontStyle: 'bold',
          color: '#fef08a', backgroundColor: 'rgba(15, 10, 24, 0.88)', padding: { x: 5, y: 1 }
        }).setOrigin(0.5).setDepth(18).setVisible(false);
        this.riverBoats.push({
          id: uid++,
          col,
          x: bx,
          y: by,
          speed: 24,
          item: null,
          ring,
          sprite,
          itemImg,
          badgeTxt
        });
      }
    });
  }

  refreshBoatVisual(boat) {
    if (!boat) return;
    if (!boat.item) {
      boat.itemImg.setVisible(false);
      boat.badgeTxt.setVisible(false);
      return;
    }
    const RL = window.RecipeLogic;
    const key = RL.getItemSpriteKey(boat.item, this.levelData);
    if (key && this.textures.exists(key)) {
      boat.itemImg.setTexture(key).setVisible(true);
    } else {
      boat.itemImg.setVisible(false);
    }
    const lbl = boat.item.kind === 'item' ? (window.ITEMS_META[boat.item.id]?.badge || '') : RL.getBadges(boat.item).join('+');
    if (lbl) boat.badgeTxt.setText(lbl).setVisible(true);
    else boat.badgeTxt.setVisible(false);
  }

  updateRiverBoats(dt) {
    if (!this.riverBoats || !this.riverBoats.length) return;
    const worldH = this.gridH * TILE_PX;
    const hasCaptain = this.chefs.some((c) => c.charData?.mods?.boatReach);
    const speedMult = hasCaptain ? 1.12 : 1.0;
    const localHeld = this.localChef ? this.localChef.held : null;
    const RL = window.RecipeLogic;
    const now = performance.now();
    const pulse = 0.55 + Math.sin(now * 0.007) * 0.3;

    for (const b of this.riverBoats) {
      // 雙端平滑漂流（Host 為主裁決，Guest 同步微調，不再出現 0.45s 頓挫跳動！）
      b.y += b.speed * speedMult * dt;
      if (b.y > worldH + TILE_PX * 0.45) b.y = -TILE_PX * 0.45;

      const sway = Math.sin(now * 0.004 + b.id * 1.3) * 2;
      b.sprite.setPosition(b.x + sway, b.y);
      b.itemImg.setPosition(b.x + sway, b.y - 4);
      b.badgeTxt.setPosition(b.x + sway, b.y + 24);
      if (b.ring) {
        b.ring.setPosition(b.x + sway, b.y + 2);
        const onScreen = b.y > TILE_PX * 0.25 && b.y < worldH - TILE_PX * 0.25;
        if (!onScreen) {
          b.ring.setVisible(false);
        } else if (localHeld && !b.item) {
          b.ring.setFillStyle(0x34d399, 0.14).setStrokeStyle(3, 0x34d399, pulse).setVisible(true);
        } else if (!localHeld && b.item) {
          b.ring.setFillStyle(0xfacc15, 0.18).setStrokeStyle(3.5, 0xfde047, pulse).setVisible(true);
        } else if (localHeld && localHeld.kind === 'plate' && b.item?.kind === 'item' && RL.canAddToPlate(localHeld, b.item, this.levelData)) {
          b.ring.setFillStyle(0x38bdf8, 0.18).setStrokeStyle(3.5, 0x7dd3fc, pulse).setVisible(true);
        } else {
          b.ring.setVisible(false);
        }
      }
    }
  }

  canTransferWithBoat(chef, boat, forcedKind = null) {
    if (!chef || !boat) return false;
    const RL = window.RecipeLogic;
    const held = chef.held;
    if (forcedKind === 'boat_load') return !!(held && !boat.item);
    if (forcedKind === 'boat_unload') return !!(!held && boat.item);
    if (forcedKind === 'boat_plate') return !!(held && held.kind === 'plate' && boat.item?.kind === 'item' && RL.canAddToPlate(held, boat.item, this.levelData));
    if (held && !boat.item) return true;
    if (!held && boat.item) return true;
    if (held && held.kind === 'plate' && boat.item?.kind === 'item' && RL.canAddToPlate(held, boat.item, this.levelData)) {
      return true;
    }
    return false;
  }

  findBestTransferBoat(chef, riverCol, preferredBoatId = null, maxDist = null, refY = null, forcedKind = null) {
    if (!this.riverBoats || !this.riverBoats.length) return null;
    const limit = maxDist || (chef.charData?.mods?.boatReach ? TILE_PX * 3.5 : TILE_PX * 3.0);
    const cy = refY !== null ? refY : chef.y;
    const sameRiver = this.riverBoats.filter((b) => riverCol === null || riverCol === undefined || b.col === riverCol);
    const matches = sameRiver.filter((b) => this.canTransferWithBoat(chef, b, forcedKind) && Math.abs(b.y - cy) <= limit);
    if (!matches.length) return null;
    if (preferredBoatId) {
      const pref = matches.find((b) => b.id === preferredBoatId);
      if (pref) return pref;
    }
    matches.sort((a, b) => Math.abs(a.y - cy) - Math.abs(b.y - cy));
    return matches[0];
  }

  tryTransferAtRiverbank(chef, preferredBoatId = null, riverCol = null) {
    if (!chef || !this.riverBoats || !this.riverBoats.length) return false;
    const cols = this.getRiverCols();
    const cx = Math.floor(chef.x / TILE_PX);
    const col = riverCol !== null ? riverCol : cols.find((c) => Math.abs(cx - c) <= 1);
    if (col === undefined || col === null) return false;
    if (Math.abs(cx - col) > 1) return false;
    const boat = this.findBestTransferBoat(chef, col, preferredBoatId);
    if (!boat) return false;
    return this.interactWithBoat(chef, boat, { bankRow: Math.floor(chef.y / TILE_PX) });
  }

  applyBoatTransferLocal(chef, boat, forcedKind = null) {
    const RL = window.RecipeLogic;
    const held = chef.held;
    if ((!forcedKind || forcedKind === 'boat_load') && held && !boat.item) {
      boat.item = RL.cloneItem(held);
      chef.held = null;
      window.SFX.boatSplash();
      if (chef.isLocal) this.showFloatingToast(boat.x, boat.y, '🚣 已放上小船傳送！', '#7dd3fc');
      return true;
    }
    if ((!forcedKind || forcedKind === 'boat_unload') && !held && boat.item) {
      chef.held = RL.cloneItem(boat.item);
      boat.item = null;
      window.SFX.pickup();
      if (chef.isLocal) this.showFloatingToast(boat.x, boat.y, '🙌 已從小船接起食材！', '#fde047');
      return true;
    }
    if ((!forcedKind || forcedKind === 'boat_plate') && held && held.kind === 'plate' && boat.item?.kind === 'item' && RL.canAddToPlate(held, boat.item, this.levelData)) {
      held.ingredients.push(boat.item.id);
      boat.item = null;
      window.SFX.pickup();
      this.spawnSparkles(boat.x, boat.y, 0xfde047, 8);
      return true;
    }
    return false;
  }

  interactWithBoat(chef, boat, opts = {}) {
    if (!chef || !boat) return false;
    const RL = window.RecipeLogic;
    const bankRow = opts.bankRow !== undefined ? opts.bankRow : Math.floor(chef.y / TILE_PX);

    // 防止剛放上／拿走小船 600ms 內誤連點把同一份食物瞬間拿回或放回！
    if (chef.isLocal && !opts.fromRemote && (performance.now() - (this.lastBoatTransferAt || 0)) < 600) {
      return false;
    }

    if (!window.NET.isHost && window.NET.connected && chef.isLocal) {
      const reachDist = chef.charData?.mods?.boatReach ? TILE_PX * 3.5 : TILE_PX * 3.0;
      if (Math.abs(chef.y - boat.y) > reachDist) return false;
      let actionKind = 'boat_interact';
      if (chef.held && !boat.item) actionKind = 'boat_load';
      else if (!chef.held && boat.item) actionKind = 'boat_unload';
      else if (chef.held && chef.held.kind === 'plate' && boat.item?.kind === 'item' && RL.canAddToPlate(chef.held, boat.item, this.levelData)) actionKind = 'boat_plate';
      else return false;

      this.localReqSeq = (this.localReqSeq || 0) + 1;
      const reqSeq = this.localReqSeq;
      window.NET.sendBoatRequest(boat.id, { riverCol: boat.col, bankRow, actionKind, reqSeq });
      if (this.applyBoatTransferLocal(chef, boat, actionKind)) {
        this.lastBoatTransferAt = performance.now();
        this.pendingReqUntil = performance.now() + 1800;
        this.pendingReqStationIdx = null;
        this.pendingReqBoatId = boat.id;
        this.refreshBoatVisual(boat);
        this.renderChefHeld(chef);
        this.syncHudUI();
      }
      return true;
    }

    if (!opts.fromRemote) {
      const reachDist = chef.charData?.mods?.boatReach ? TILE_PX * 3.5 : TILE_PX * 3.0;
      if (Math.abs(chef.y - boat.y) > reachDist || Math.abs(chef.x - boat.x) > TILE_PX * 2.5) {
        if (chef.isLocal) this.showFloatingToast(boat.x, boat.y, '🚣 等下一艘小船靠近...', '#7dd3fc');
        return false;
      }
    }

    const changed = this.applyBoatTransferLocal(chef, boat, opts.forcedKind || null);
    if (!changed && chef.isLocal && chef.held && boat.item) {
      this.showActionError(boat.x, boat.y, '這艘小船已經載有食材，請放別艘空船或空手拿取！');
    }
    if (changed) {
      if (chef.isLocal) this.lastBoatTransferAt = performance.now();
      this.refreshBoatVisual(boat);
      this.renderChefHeld(chef);
      this.syncHudUI();
      if (window.NET.connected && window.NET.isHost) this.broadcastAuthoritativeState();
    }
    return changed;
  }

  handleHostBoatRequest(payload) {
    if (!payload) return;
    const rc = this.resolveRemoteChef(payload.playerId, payload.team);
    if (!rc) return;

    const seq = Number(payload.reqSeq) || 0;
    if (seq > 0) {
      const lastDone = this.handledReqByPlayer[payload.playerId] || 0;
      if (seq <= lastDone) {
        this.broadcastAuthoritativeState();
        return;
      }
      this.handledReqByPlayer[payload.playerId] = seq;
      this.ackSeqByPlayer[payload.playerId] = Math.max(this.ackSeqByPlayer[payload.playerId] || 0, seq);
    }

    const forcedKind = ['boat_load', 'boat_unload', 'boat_plate'].includes(payload.actionKind) ? payload.actionKind : null;
    const reqBoat = this.riverBoats.find((b) => b.id === payload.boatId);
    const riverCol = payload.riverCol !== undefined ? payload.riverCol : (reqBoat ? reqBoat.col : null);
    const refY = payload.bankRow !== undefined ? (payload.bankRow * TILE_PX + TILE_PX / 2) : rc.y;
    // 優先用指定小船，若已漂動或被隊友佔用則在同河道內大方自動配對最近符合意圖(放船／拿船)的小船，絕不因延遲而失敗！
    let targetBoat = (reqBoat && this.canTransferWithBoat(rc, reqBoat, forcedKind) && Math.abs(reqBoat.y - refY) <= TILE_PX * 5.0)
      ? reqBoat
      : this.findBestTransferBoat(rc, riverCol, payload.boatId, TILE_PX * 6.5, refY, forcedKind);
    if (!targetBoat) {
      targetBoat = this.findBestTransferBoat(rc, riverCol, payload.boatId, TILE_PX * 12, refY, forcedKind);
    }
    if (targetBoat) {
      const ok = this.interactWithBoat(rc, targetBoat, { fromRemote: true, bankRow: payload.bankRow, forcedKind });
      if (!ok) this.broadcastAuthoritativeState();
    } else {
      this.broadcastAuthoritativeState();
    }
  }

  // ==================== 觸控點擊互動（含危機處理、李小龍/殭屍/蝙蝠、以及兩座孤島小船） ====================
  handleWorldTap(worldX, worldY) {
    const chef = this.localChef;
    if (!chef) return;
    if (chef.stunTimer > 0) {
      this.showFloatingToast(chef.x, chef.y - 44, `💫 暈眩中 (${chef.stunTimer.toFixed(1)}s)`, '#facc15');
      return;
    }

    const gx = Math.floor(worldX / TILE_PX);
    const gy = Math.floor(worldY / TILE_PX);
    if (gx < 0 || gy < 0 || gx >= this.gridW || gy >= this.gridH) return;

    if (this.playMode === '2v2') {
      if (chef.team === 'red' && gx >= 9) return;
      if (chef.team === 'blue' && gx <= 9) return;
    }

    window.SFX.tap();
    this.spawnTapRipple(gx * TILE_PX + TILE_PX / 2, gy * TILE_PX + TILE_PX / 2);

    // 優先檢查是否點擊到「兩座孤島漂流小船」或「河道任一格」（自動預測攔截點＋靠岸自動等船傳菜！）
    if (this.riverBoats && this.riverBoats.length) {
      const riverCols = this.getRiverCols();
      const tappedBoat = this.riverBoats.find((b) => Math.hypot(b.x - worldX, b.y - worldY) <= 78);
      const tappedRiverCol = tappedBoat ? tappedBoat.col : (riverCols.includes(gx) ? gx : null);
      if (tappedRiverCol !== null) {
        this.interruptChefAction(chef);
        this.clearStationHighlight();
        const bankCol = chef.x < (tappedRiverCol * TILE_PX + TILE_PX / 2) ? tappedRiverCol - 1 : tappedRiverCol + 1;
        const cx = Math.floor(chef.x / TILE_PX);
        const cy = Math.floor(chef.y / TILE_PX);

        let targetRow = Phaser.Math.Clamp(gy, 1, this.gridH - 2);
        let preferredBoatId = tappedBoat ? tappedBoat.id : null;
        if (tappedBoat && this.canTransferWithBoat(chef, tappedBoat)) {
          const estSteps = Math.abs(cx - bankCol) + Math.abs(cy - Math.floor(tappedBoat.y / TILE_PX));
          const estTime = (estSteps * TILE_PX) / Math.max(180, chef.baseSpeed || 315);
          const predY = tappedBoat.y + tappedBoat.speed * estTime;
          targetRow = Phaser.Math.Clamp(Math.floor(predY / TILE_PX), 1, this.gridH - 2);
        } else if (chef.held) {
          // 手上有食材：走到離自己最近一格河岸，直接放上身旁經過的空船，無需追著遠處的船跑！
          targetRow = Phaser.Math.Clamp(cy, 1, this.gridH - 2);
          const bestNear = this.findBestTransferBoat(chef, tappedRiverCol, null, TILE_PX * 4.0, chef.y);
          if (bestNear) preferredBoatId = bestNear.id;
        } else {
          // 空手點河面：自動找最靠近的載貨小船攔截！
          const bestNear = this.findBestTransferBoat(chef, tappedRiverCol, null, TILE_PX * 7.0, worldY);
          if (bestNear) {
            preferredBoatId = bestNear.id;
            targetRow = Phaser.Math.Clamp(Math.floor((bestNear.y + 36) / TILE_PX), 1, this.gridH - 2);
          }
        }

        if (!this.isWalkable(bankCol, targetRow)) {
          for (let d = 1; d < this.gridH; d++) {
            if (this.isWalkable(bankCol, targetRow + d)) { targetRow += d; break; }
            if (this.isWalkable(bankCol, targetRow - d)) { targetRow -= d; break; }
          }
        }

        if (cx === bankCol && Math.abs(cy - targetRow) <= 1) {
          chef.path = [];
          chef.pendingBoat = null;
          this.clearPathDots();
          if (!this.tryTransferAtRiverbank(chef, preferredBoatId, tappedRiverCol)) {
            chef.pendingBoatDock = { riverCol: tappedRiverCol, preferredBoatId, waitTimer: 6.0 };
            this.showFloatingToast(chef.x, chef.y - 34, '🚣 等小船靠近自動傳菜...', '#7dd3fc');
          } else {
            chef.pendingBoatDock = null;
          }
        } else {
          const path = this.findPathAStar(cx, cy, bankCol, targetRow, chef.team);
          if (path) {
            chef.path = path;
            chef.pendingStation = null;
            chef.pendingHazard = null;
            chef.pendingBoat = null;
            chef.pendingBoatDock = { riverCol: tappedRiverCol, preferredBoatId, waitTimer: 6.0 };
            this.drawPathDots(path);
            window.NET.sendMoveTarget({
              targetTileX: bankCol,
              targetTileY: targetRow,
              x: chef.x, y: chef.y, facing: chef.facing
            }, true);
          } else {
            this.showActionError(worldX, worldY, '請點擊自己這一側河岸旁的小船！');
          }
        }
        return;
      }
    }

    // 優先檢查是否點擊到「突發危機」（老鼠／積水／蝙蝠／殭屍／李小龍）！
    const tappedHazard = this.hazards.find((h) => !h.telegraphing && Math.hypot(h.x - worldX, h.y - worldY) <= 62);
    if (tappedHazard) {
      this.interruptChefAction(chef);
      this.clearStationHighlight();
      chef.pendingBoat = null;
      chef.pendingBoatDock = null;
      const nav = this.findBestAdjacentPath(chef, Math.floor(tappedHazard.x / TILE_PX), Math.floor(tappedHazard.y / TILE_PX));
      if (nav) {
        if (nav.adjacent) {
          chef.path = [];
          chef.pendingStation = null;
          chef.pendingHazard = null;
          this.clearPathDots();
          this.interactWithHazard(chef, tappedHazard);
        } else {
          chef.path = nav.path;
          chef.pendingStation = null;
          chef.pendingHazard = tappedHazard;
          this.drawPathDots(nav.path);
          window.NET.sendMoveTarget({
            targetTileX: nav.targetTile.gx,
            targetTileY: nav.targetTile.gy,
            x: chef.x, y: chef.y, facing: chef.facing
          }, true);
        }
      }
      return;
    }

    // 檢查是否點擊工作台
    const st = this.stationByCoord.get(`${gx},${gy}`);
    if (st) {
      if (chef.activeAction && chef.activeAction.stationIdx !== st.idx) {
        this.interruptChefAction(chef);
      }
      chef.pendingHazard = null;
      chef.pendingBoat = null;
      chef.pendingBoatDock = null;
      this.selectStationHighlight(st);

      const nav = this.findBestAdjacentPath(chef, st.gx, st.gy);
      if (!nav) {
        this.showActionError(st.x, st.y, '無法繞路到達這個工作台！');
        return;
      }

      if (nav.adjacent) {
        chef.path = [];
        chef.pendingStation = null;
        this.clearPathDots();
        this.faceToward(chef, st.gx, st.gy);
        this.triggerStationInteract(chef, st);
      } else {
        chef.path = nav.path;
        chef.pendingStation = st;
        this.drawPathDots(nav.path);
        window.NET.sendMoveTarget({
          targetTileX: nav.targetTile.gx,
          targetTileY: nav.targetTile.gy,
          x: chef.x, y: chef.y, facing: chef.facing
        }, true);
      }
      return;
    }

    // 點擊一般地板（含木橋）：中斷目前動作並走過去
    if (this.isWalkable(gx, gy)) {
      this.interruptChefAction(chef);
      this.clearStationHighlight();
      const cx = Math.floor(chef.x / TILE_PX);
      const cy = Math.floor(chef.y / TILE_PX);
      const path = this.findPathAStar(cx, cy, gx, gy, chef.team);
      if (path) {
        chef.path = path;
        chef.pendingStation = null;
        chef.pendingHazard = null;
        chef.pendingBoat = null;
        chef.pendingBoatDock = null;
        this.drawPathDots(path);
        window.NET.sendMoveTarget({
          targetTileX: gx, targetTileY: gy,
          x: chef.x, y: chef.y, facing: chef.facing
        }, true);
      }
    }
  }

  handleKeyboardInteract() {
    if (!this.matchActive || !this.localChef) return;
    const chef = this.localChef;
    const cx = Math.floor(chef.x / TILE_PX);
    const cy = Math.floor(chef.y / TILE_PX);

    // 優先檢查身旁危機
    const nearHaz = this.hazards.find((h) => !h.telegraphing && Math.abs(h.gx - cx) + Math.abs(h.gy - cy) <= 1);
    if (nearHaz) {
      this.interactWithHazard(chef, nearHaz);
      return;
    }

    // 兩座孤島：站在河岸按空白鍵／E 也可直接將食物放上或拿下小船！
    if (this.riverBoats && this.riverBoats.length) {
      if (this.tryTransferAtRiverbank(chef)) return;
    }

    const dirOffsets = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const [dx, dy] = dirOffsets[chef.facing] || [0, 1];
    let st = this.stationByCoord.get(`${cx + dx},${cy + dy}`);
    if (!st) {
      for (const [ox, oy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const cand = this.stationByCoord.get(`${cx + ox},${cy + oy}`);
        if (cand) { st = cand; break; }
      }
    }
    if (st) {
      this.selectStationHighlight(st);
      this.faceToward(chef, st.gx, st.gy);
      this.triggerStationInteract(chef, st);
    }
  }

  interruptChefAction(chef) {
    if (!chef.activeAction) return;
    if (chef.activeAction.stationIdx !== undefined) {
      const st = this.stations[chef.activeAction.stationIdx];
      if (st) {
        if (st.choppingBy === chef.id) st.choppingBy = null;
        if (st.washingBy === chef.id) st.washingBy = null;
      }
    }
    chef.activeAction = null;
    chef.actionRing.clear();
  }

  faceToward(chef, targetGx, targetGy) {
    const cx = Math.floor(chef.x / TILE_PX);
    const cy = Math.floor(chef.y / TILE_PX);
    const dx = targetGx - cx;
    const dy = targetGy - cy;
    if (Math.abs(dx) >= Math.abs(dy)) chef.facing = dx >= 0 ? 'right' : 'left';
    else chef.facing = dy >= 0 ? 'down' : 'up';
  }

  // 預先以 BFS 計算每個角色可到達的地板，確保老鼠／水流絕不會生成於死角或狹窄木橋
  computeReachableFloors() {
    this.reachableFloorSet = new Set();
    const starts = this.chefs.map((c) => [Math.floor(c.x / TILE_PX), Math.floor(c.y / TILE_PX)]);
    for (const [sx, sy] of starts) {
      const k0 = `${sx},${sy}`;
      if (this.reachableFloorSet.has(k0)) continue;
      this.reachableFloorSet.add(k0);
      const q = [[sx, sy]];
      while (q.length) {
        const [x, y] = q.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          const nk = `${nx},${ny}`;
          if (this.isWalkable(nx, ny) && !this.reachableFloorSet.has(nk)) {
            this.reachableFloorSet.add(nk);
            q.push([nx, ny]);
          }
        }
      }
    }
  }

  // ==================== 突發環境危機系統（老鼠 🐭 / 水流積水 🌊，已控管數量與可達性） ====================
  spawnRandomHazard() {
    const types = this.levelData.hazards;
    if (!types || !types.length) return;
    // 減少同時出現的危機上限：單人/合作最多 1 個；2v2 每側最多 1 個（全場最多 2 個）
    const maxHazards = this.playMode === '2v2' ? 2 : 1;
    if (this.hazards.length >= maxHazards) return;

    const kind = types[Math.floor(Math.random() * types.length)];
    // 聖誕雪地特別事件：聖誕老人驚喜空降送「已備好食材」！
    if (kind === 'santa') {
      this.triggerSantaDelivery();
      return;
    }

    const candidates = [];
    for (let gy = 1; gy < this.gridH - 1; gy++) {
      for (let gx = 1; gx < this.gridW - 1; gx++) {
        const coordKey = `${gx},${gy}`;
        if (!this.isWalkable(gx, gy)) continue;
        // 僅允許在 BFS 驗證玩家確定走得到的安全地板生成（避開木橋瓶頸與任何死角）
        if (this.reachableFloorSet && !this.reachableFloorSet.has(coordKey)) continue;
        if (this.bridgeTileSet && this.bridgeTileSet.has(coordKey)) continue;
        if (this.hazards.some((h) => h.gx === gx && h.gy === gy)) continue;
        if (this.playMode === '2v2') {
          const isRedSide = gx < 9;
          const sideHas = this.hazards.some((h) => (isRedSide ? h.gx < 9 : h.gx > 9));
          if (sideHas) continue;
        }
        const tooClose = this.chefs.some((c) => Math.abs(Math.floor(c.x / TILE_PX) - gx) + Math.abs(Math.floor(c.y / TILE_PX) - gy) <= 1);
        if (!tooClose) candidates.push({ gx, gy });
      }
    }
    if (!candidates.length) return;
    const spot = candidates[Math.floor(Math.random() * candidates.length)];
    const px = spot.gx * TILE_PX + TILE_PX / 2;
    const py = spot.gy * TILE_PX + TILE_PX / 2;

    const ringColors = { rat: 0xef4444, water: 0x38bdf8, bat: 0xa855f7, zombie: 0x14b8a6, bruce: 0xfacc15 };
    const warnLabels = {
      rat: '⚠️ 老鼠出沒！',
      water: '🌊 河水湧入！',
      bat: '🦇 蝙蝠俯衝！',
      zombie: '🧟 殭屍現身！',
      bruce: '🥋 李小龍登場！'
    };

    const warnRing = this.add.circle(px, py, 36, ringColors[kind] || 0xef4444, 0.25)
      .setStrokeStyle(4, ringColors[kind] || 0xf87171, 0.95)
      .setDepth(19);
    const warnTxt = this.add.text(px, py - 42, warnLabels[kind] || '⚠️ 突發危機！', {
      fontFamily: '"Noto Sans TC", sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#fffbeb', stroke: '#120c18', strokeThickness: 4
    }).setOrigin(0.5).setDepth(49);

    const haz = {
      uid: this.hazardSeq++,
      kind, // 'rat' | 'water' | 'bat' | 'zombie' | 'bruce'
      gx: spot.gx,
      gy: spot.gy,
      x: px,
      y: py,
      telegraphing: true,
      telegraphTimer: 1.4,
      lifeTimer: kind === 'water' ? 28.0 : kind === 'bruce' ? 11.0 : kind === 'zombie' ? 14.0 : 15.0,
      mopProgress: 0,
      moveAccum: 0,
      targetStation: null,
      warnRing,
      warnTxt,
      sprite: null,
      alertBadge: null
    };
    this.hazards.push(haz);

    if (kind === 'rat') {
      window.SFX.ratSqueak();
      this.showBannerToast('🐭 警告：廚房出現偷吃老鼠！請點擊老鼠將牠趕走（+25分）！', 'warn');
    } else if (kind === 'bat') {
      window.SFX.batSwoop();
      this.showBannerToast('🦇 吸血鬼蝙蝠來偷食物了！快點擊蝙蝠驅趕（+35分）！', 'warn');
    } else if (kind === 'zombie') {
      window.SFX.zombieGroan();
      this.showBannerToast('🧟 殭屍追過來了！被咬會減速 5 秒，快點擊貼符驅逐（+40分）！', 'warn');
    } else if (kind === 'bruce') {
      window.SFX.bruceWatah();
      this.showBannerToast('🥋 阿打！李小龍衝進廚房！被踢暈會停 2 秒，快閃避或點擊切磋（+45分）！', 'warn');
    } else {
      window.SFX.waterSplash();
      this.showBannerToast('🌊 注意：河水湧上地板造成積水減速！點擊積水清理（+20分）！', 'info');
    }
  }

  triggerSantaDelivery() {
    if (!this.orders.length) return;
    const emptyCounters = this.stations.filter((s) => s.type === 'counter' && !s.item);
    if (!emptyCounters.length) return;
    const RL = window.RecipeLogic;
    const firstOrd = this.orders[0];
    const rec = this.levelData.recipes.find((r) => r.id === firstOrd.recipeId);
    if (!rec) return;
    const needed = rec.rawParts ? rec.rawParts : rec.ingredients;
    const giftPool = needed.filter((id) => window.ITEMS_META[id]);
    if (!giftPool.length) return;

    const dropCount = Math.min(2, emptyCounters.length, giftPool.length);
    const chosenCounters = emptyCounters.sort(() => Math.random() - 0.5).slice(0, dropCount);
    const giftNames = [];
    chosenCounters.forEach((st, idx) => {
      const gid = giftPool[idx % giftPool.length];
      st.item = { kind: 'item', id: gid };
      this.refreshStationVisual(st);
      this.spawnSparkles(st.x, st.y, 0xfde047, 14);
      giftNames.push(window.ITEMS_META[gid]?.name || gid);
    });

    // 聖誕老人飛越廚房動畫精靈
    window.SFX.santaHoHo();
    const worldW = this.gridW * TILE_PX;
    const sy = Math.floor(this.gridH * 0.4) * TILE_PX;
    const santaSp = this.add.image(-40, sy, this.textures.exists('event_santa') ? 'event_santa' : 'char_chef_male')
      .setDisplaySize(86, 86).setDepth(56);
    this.tweens.add({
      targets: santaSp,
      x: worldW + 60,
      y: sy - 24,
      duration: 2400,
      ease: 'Sine.easeInOut',
      onComplete: () => santaSp.destroy()
    });
    this.showBannerToast(`🎅 Ho Ho Ho! 聖誕老人送來已備好的「${giftNames.join('、')}」放在空工作台上！`, 'ok');
  }

  interactWithHazard(chef, haz) {
    if (!this.hazards.includes(haz)) return;
    const dailyMult = this.dailyModifier?.hazardRewardMult || 1.0;
    if (haz.kind === 'rat') {
      const bonus = Math.round(25 * (chef.charData?.mods?.ratBonus || 1) * dailyMult);
      this.awardBonusPoints(chef.team, bonus);
      this.hazardsCleared++;
      window.AchievementManager?.recordStat('hazardsCleared', 1);
      window.SFX.pickup();
      this.spawnSparkles(haz.x, haz.y, 0xfde047, 12);
      this.showFloatingToast(haz.x, haz.y, `🐭 趕走老鼠！+${bonus}分`, '#86efac');
      this.showBannerToast(`✅ 成功趕走偷吃老鼠，獲得額外獎勵 +${bonus} 分！`, 'ok');
      this.removeHazard(haz);
    } else if (haz.kind === 'bat') {
      const bonus = Math.round(35 * (chef.charData?.mods?.ratBonus || 1) * dailyMult);
      this.awardBonusPoints(chef.team, bonus);
      this.hazardsCleared++;
      window.AchievementManager?.recordStat('hazardsCleared', 1);
      window.SFX.pickup();
      this.spawnSparkles(haz.x, haz.y, 0xc084fc, 12);
      this.showFloatingToast(haz.x, haz.y, `🦇 驅散蝙蝠！+${bonus}分`, '#e9d5ff');
      this.removeHazard(haz);
    } else if (haz.kind === 'zombie') {
      const bonus = Math.round((40 + (chef.charData?.mods?.zombieBonus || 0)) * dailyMult);
      this.awardBonusPoints(chef.team, bonus);
      this.hazardsCleared++;
      window.AchievementManager?.recordStat('hazardsCleared', 1);
      window.SFX.chopDone();
      this.spawnSparkles(haz.x, haz.y, 0xfde047, 14);
      this.showFloatingToast(haz.x, haz.y, `📜 貼符鎮殭屍！+${bonus}分`, '#fde047');
      this.showBannerToast(`📜 成功貼符驅逐殭屍！獲得 +${bonus} 分！`, 'ok');
      this.removeHazard(haz);
    } else if (haz.kind === 'bruce') {
      const bonus = Math.round(45 * dailyMult);
      this.awardBonusPoints(chef.team, bonus);
      this.hazardsCleared++;
      window.AchievementManager?.recordStat('hazardsCleared', 1);
      window.SFX.pickup();
      this.spawnSparkles(haz.x, haz.y, 0xfacc15, 14);
      this.showFloatingToast(haz.x, haz.y, `🙏 切磋過招！+${bonus}分`, '#fde047');
      this.showBannerToast(`🥋 與李小龍精彩過招成功化解危機！+${bonus} 分！`, 'ok');
      this.removeHazard(haz);
    } else if (haz.kind === 'water') {
      chef.activeAction = { type: 'mop', hazardUid: haz.uid };
      window.SFX.wash();
    }
  }

  removeHazard(haz) {
    haz.warnRing?.destroy();
    haz.warnTxt?.destroy();
    haz.shadow?.destroy();
    haz.sprite?.destroy();
    haz.alertBadge?.destroy();
    this.hazards = this.hazards.filter((h) => h.uid !== haz.uid);
  }

  updateHazards(dt) {
    const shieldMult = this.shopMods?.hasHazardShield ? 1.35 : 1.0;
    const hasElf = this.chefs.some((c) => c.charData?.mods?.santaBoost);
    const isSantaStage = this.levelData.hazards.includes('santa');
    if ((this.levelData.hazards.length > 0 || this.isEndless) && window.NET.isHost) {
      this.hazardSpawnTimer -= dt;
      if (this.hazardSpawnTimer <= 0) {
        const baseMin = isSantaStage ? (hasElf ? 15 : 21) : (this.isEndless ? Math.max(16, 26 - this.endlessWave * 1.5) : 25);
        const mult = isSantaStage ? 1.0 : shieldMult;
        this.hazardSpawnTimer = Phaser.Math.FloatBetween(baseMin, baseMin + 7) * mult;
        if (this.levelData.hazards.length > 0) this.spawnRandomHazard();
      }
    }

    // 關卡隨機「限時廚具故障 / 停電事件」排程（第 2–7 關與無盡高峰模式）
    if ((this.levelData.index >= 2 || this.isEndless) && window.NET.isHost) {
      if (this.blackoutTimer > 0) {
        this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);
        if (this.blackoutTimer <= 0) {
          this.setBlackoutVisual(false);
          window.SFX.powerUp();
          this.showBannerToast('💡 電力恢復正常！廚房重現光明！', 'ok');
        }
      }
      this.specialEventTimer -= dt;
      if (this.specialEventTimer <= 0) {
        const nextInterval = (this.isEndless ? Math.max(24, 38 - this.endlessWave * 2) : 42) * shieldMult;
        this.specialEventTimer = Phaser.Math.FloatBetween(nextInterval, nextInterval + 10);
        const allowBlackout = (this.levelData.index >= 3 || this.isEndless) && this.blackoutTimer <= 0;
        const hasBroken = this.stations.some((s) => s.broken);
        if (allowBlackout && (hasBroken || Math.random() < 0.42)) {
          this.triggerBlackoutEvent();
        } else if (!hasBroken) {
          this.triggerApplianceFaultEvent();
        }
      }
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.telegraphing) {
        h.telegraphTimer -= dt;
        h.warnRing.setScale(1 + Math.sin(performance.now() * 0.015) * 0.12);
        if (h.telegraphTimer <= 0) {
          h.telegraphing = false;
          h.warnRing.destroy();
          h.warnTxt.destroy();
          h.warnRing = null;
          h.warnTxt = null;

          const texMap = {
            rat: 'hazard_rat', water: 'hazard_water',
            bat: 'hazard_bat', zombie: 'hazard_zombie', bruce: 'hazard_bruce'
          };
          const szMap = { rat: 66, water: 82, bat: 74, zombie: 76, bruce: 80 };
          const badgeTxtMap = {
            rat: '👆點擊驅趕!', water: '👆點擊拖乾',
            bat: '👆驅散蝙蝠!', zombie: '📜點擊貼符!', bruce: '🥋點擊過招!'
          };
          const bgColMap = {
            rat: 'rgba(220,38,38,0.88)', water: 'rgba(2,132,199,0.88)',
            bat: 'rgba(126,34,206,0.9)', zombie: 'rgba(15,118,110,0.9)', bruce: 'rgba(180,83,9,0.92)'
          };
          const tex = this.textures.exists(texMap[h.kind]) ? texMap[h.kind] : 'hazard_rat';
          const sz = szMap[h.kind] || 70;
          if (h.kind === 'zombie' || h.kind === 'bruce') {
            h.shadow = this.add.image(h.x, h.y + 30, 'shadow_ao').setDisplaySize(64, 28).setDepth(19);
            h.path = [];
            h.repathTimer = 0;
            h.walkPhase = 0;
          }
          h.sprite = this.add.image(h.x, h.y, tex)
            .setDisplaySize(sz, sz)
            .setDepth(h.kind === 'water' ? 8 : h.kind === 'bat' ? 45 : 27);
          h.alertBadge = this.add.text(h.x, h.y - 40, badgeTxtMap[h.kind] || '👆點擊處理', {
            fontFamily: '"Noto Sans TC", sans-serif', fontSize: '13px', fontStyle: 'bold',
            color: '#fffbeb', backgroundColor: bgColMap[h.kind] || 'rgba(220,38,38,0.88)',
            padding: { x: 5, y: 2 }
          }).setOrigin(0.5).setDepth(47);
        }
        continue;
      }

      h.lifeTimer -= dt;
      if (h.kind === 'rat' && h.sprite) {
        h.moveAccum += dt;
        h.sprite.setY(h.y + Math.sin(performance.now() * 0.018) * 3);
        if (h.moveAccum >= 2.4) {
          h.moveAccum = 0;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => Math.random() - 0.5);
          for (const [dx, dy] of dirs) {
            const nx = h.gx + dx;
            const ny = h.gy + dy;
            if (this.isWalkable(nx, ny)) {
              h.gx = nx; h.gy = ny;
              h.x = nx * TILE_PX + TILE_PX / 2;
              h.y = ny * TILE_PX + TILE_PX / 2;
              h.sprite.setFlipX(dx > 0);
              this.tweens.add({ targets: [h.sprite, h.alertBadge], x: h.x, duration: 380 });
              this.tweens.add({ targets: h.sprite, y: h.y, duration: 380 });
              this.tweens.add({ targets: h.alertBadge, y: h.y - 40, duration: 380 });
              break;
            }
          }
        }
      } else if (h.kind === 'bat' && h.sprite) {
        // 🦇 吸血鬼蝙蝠：飛向有食物的工作台偷走食物（避開獵魔神父 3 格內的工作台！）
        const hunter = this.chefs.find((c) => c.charData?.mods?.batRepel);
        if (!h.targetStation || !h.targetStation.item) {
          const foodStations = this.stations.filter((s) =>
            s.item && s.type !== 'crate' && s.type !== 'plates' && s.type !== 'return'
            && (!hunter || Math.hypot(s.x - hunter.x, s.y - hunter.y) > TILE_PX * 3)
          );
          h.targetStation = foodStations.length ? foodStations[Math.floor(Math.random() * foodStations.length)] : null;
        }
        const tx = h.targetStation ? h.targetStation.x : (this.gridW * TILE_PX * 0.5);
        const ty = h.targetStation ? h.targetStation.y : (this.gridH * TILE_PX * 0.5);
        const dx = tx - h.x;
        const dy = ty - h.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const bSpd = 105;
          h.x += (dx / dist) * bSpd * dt;
          h.y += (dy / dist) * bSpd * dt;
          h.gx = Math.floor(h.x / TILE_PX);
          h.gy = Math.floor(h.y / TILE_PX);
          h.sprite.setFlipX(dx > 0);
        }
        const flap = Math.sin(performance.now() * 0.022) * 7;
        h.sprite.setPosition(h.x, h.y + flap);
        h.alertBadge.setPosition(h.x, h.y - 40 + flap * 0.5);
        if (h.targetStation && h.targetStation.item && dist <= 26) {
          const st = h.targetStation;
          const stolenName = window.RecipeLogic.getItemLabel(st.item, this.levelData).split(' ')[0];
          st.item = null;
          if (st.state !== 'EMPTY') { st.state = 'EMPTY'; st.progress = 0; st.overcookTimer = 0; }
          this.refreshStationVisual(st);
          window.SFX.batSwoop();
          this.showFloatingToast(st.x, st.y, '🦇 食物被偷走了!', '#c084fc');
          this.showBannerToast(`🦇 糟糕！吸血鬼蝙蝠偷走了「${stolenName}」並飛走了！`, 'err');
          this.removeHazard(h);
          continue;
        }
      } else if ((h.kind === 'zombie' || h.kind === 'bruce') && h.sprite) {
        // 🧟 殭屍與 🥋 李小龍沿可行走地板使用 A* 尋路繞過廚具工作台「步行」追趕玩家，絕不穿牆飛過來！
        const sideTeam = this.playMode === '2v2' ? (h.gx < 9 ? 'red' : 'blue') : null;
        let targetChef = null;
        let bestD = Infinity;
        for (const c of this.chefs) {
          if (c.isAI && this.chefs.some((x) => !x.isAI && (!sideTeam || x.team === sideTeam))) continue;
          if (sideTeam && c.team !== sideTeam) continue;
          const d = Math.hypot(c.x - h.x, c.y - h.y);
          if (d < bestD) { bestD = d; targetChef = c; }
        }
        if (targetChef) {
          const curGx = Math.floor(h.x / TILE_PX);
          const curGy = Math.floor(h.y / TILE_PX);
          const targetGx = Math.floor(targetChef.x / TILE_PX);
          const targetGy = Math.floor(targetChef.y / TILE_PX);
          h.repathTimer = (h.repathTimer || 0) - dt;

          if (!h.path || h.path.length === 0 || h.repathTimer <= 0) {
            h.repathTimer = 0.4;
            const found = this.findPathAStar(curGx, curGy, targetGx, targetGy, sideTeam);
            if (found) h.path = found;
          }

          const chaseSpd = h.kind === 'bruce' ? 155 : 105;
          let stepDx = 0;
          let moved = false;

          if (h.path && h.path.length > 0) {
            const node = h.path[0];
            const tx = node.gx * TILE_PX + TILE_PX / 2;
            const ty = node.gy * TILE_PX + TILE_PX / 2;
            const dx = tx - h.x;
            const dy = ty - h.y;
            const segDist = Math.hypot(dx, dy);
            if (segDist <= chaseSpd * dt + 2) {
              h.x = tx;
              h.y = ty;
              h.gx = node.gx;
              h.gy = node.gy;
              h.path.shift();
              stepDx = dx;
              moved = true;
            } else {
              h.x += (dx / segDist) * chaseSpd * dt;
              h.y += (dy / segDist) * chaseSpd * dt;
              h.gx = Math.floor(h.x / TILE_PX);
              h.gy = Math.floor(h.y / TILE_PX);
              stepDx = dx;
              moved = true;
            }
          } else if (curGx === targetGx && curGy === targetGy) {
            const dx = targetChef.x - h.x;
            const dy = targetChef.y - h.y;
            const segDist = Math.hypot(dx, dy);
            if (segDist > 4) {
              h.x += (dx / segDist) * chaseSpd * dt;
              h.y += (dy / segDist) * chaseSpd * dt;
              stepDx = dx;
              moved = true;
            }
          }

          if (Math.abs(stepDx) > 0.5) h.sprite.setFlipX(stepDx < 0);
          if (moved) h.walkPhase = (h.walkPhase || 0) + dt * (h.kind === 'bruce' ? 15 : 10);
          const hop = h.kind === 'zombie'
            ? Math.abs(Math.sin(h.walkPhase || 0)) * -12
            : Math.abs(Math.sin(h.walkPhase || 0)) * -5;
          const tilt = moved ? Math.sin(h.walkPhase || 0) * (h.kind === 'bruce' ? 6 : 4) : 0;
          if (h.shadow) h.shadow.setPosition(h.x, h.y + 30);
          h.sprite.setPosition(h.x, h.y - 6 + hop).setAngle(tilt);
          h.alertBadge.setPosition(h.x, h.y - 46 + hop * 0.5);

          const dist = Math.hypot(targetChef.x - h.x, targetChef.y - h.y);
          if (dist <= 36) {
            if (h.kind === 'zombie') {
              if (targetChef.charData?.mods?.zombieImmune) {
                this.awardBonusPoints(targetChef.team, 50);
                window.SFX.chopDone();
                this.spawnSparkles(h.x, h.y, 0xfde047, 14);
                this.showFloatingToast(targetChef.x, targetChef.y - 36, '📜 鎮魂金符反制! +50分', '#fde047');
                this.showBannerToast('📜 茅山道長金符護體！免疫減速並瞬間驅逐殭屍 (+50分)！', 'ok');
              } else {
                targetChef.slowTimer = 5.0;
                window.SFX.zombieGroan();
                this.vibrateMobile([30, 30, 30]);
                this.showFloatingToast(targetChef.x, targetChef.y - 36, '🧟 被咬中！減速 5 秒', '#5eead4');
                this.showBannerToast('🧟 糟糕！被殭屍咬到，移動速度減慢 5 秒！', 'err');
              }
              this.removeHazard(h);
              continue;
            } else if (h.kind === 'bruce') {
              if (targetChef.charData?.mods?.stunImmune) {
                this.awardBonusPoints(targetChef.team, 40);
                window.SFX.pickup();
                this.spawnSparkles(h.x, h.y, 0xfacc15, 14);
                this.showFloatingToast(targetChef.x, targetChef.y - 36, '💥 截拳閃避! +40分', '#fde047');
                this.showBannerToast('🥋 功夫大師完美格擋李小龍飛踢！免疫暈眩 (+40分)！', 'ok');
              } else {
                targetChef.stunTimer = 2.0;
                this.interruptChefAction(targetChef);
                targetChef.path = [];
                targetChef.pendingStation = null;
                targetChef.pendingHazard = null;
                targetChef.pendingBoat = null;
                window.SFX.bruceWatah();
                this.vibrateMobile([50, 30, 50]);
                this.showFloatingToast(targetChef.x, targetChef.y - 36, '💫 被李小龍打暈 2 秒!', '#facc15');
                this.showBannerToast('🥋 阿打！被李小龍飛踢打暈，需暫停 2 秒才能再活動！', 'err');
              }
              this.removeHazard(h);
              continue;
            }
          }
        }
      } else if (h.kind === 'water' && h.sprite) {
        h.sprite.setScale(0.64 + Math.sin(performance.now() * 0.006) * 0.03);
      }

      if (h.lifeTimer <= 0) {
        if (h.kind === 'rat') {
          // 老鼠逃跑並順手偷走工作台上一份無人看管的食材（若有）
          const victim = this.stations.find((s) => s.type === 'counter' && s.item && s.item.kind === 'item');
          if (victim) {
            victim.item = null;
            this.refreshStationVisual(victim);
            this.showBannerToast('🐭 糟糕！老鼠偷走了檯面上的食材並溜走了！', 'err');
          } else {
            this.showBannerToast('🐭 老鼠搗蛋一陣後溜走了！', 'warn');
          }
          window.SFX.ratSqueak();
        }
        this.removeHazard(h);
      }
    }
  }

  triggerApplianceFaultEvent() {
    const candidates = this.stations.filter((s) =>
      ['stove', 'fryer', 'oven', 'rice_cooker', 'wok', 'steamer', 'slicer'].includes(s.type)
      && !s.broken && s.state !== 'BURNT'
    );
    if (!candidates.length) return;
    const st = candidates[Math.floor(Math.random() * candidates.length)];
    st.broken = true;
    st.repairProgress = 0;
    st.repairingBy = null;
    window.SFX.faultSpark();
    this.vibrateMobile([20, 25, 20]);
    this.spawnSmoke(st.x, st.y, 0xfacc15, 5);
    this.refreshStationVisual(st);
    const eqNames = { stove: '平底鍋', fryer: '炸爐', oven: '柴火焗爐', rice_cooker: '電飯煲', wok: '大火鑊', steamer: '竹蒸籠', slicer: '自動切片機' };
    this.showFloatingToast(st.x, st.y, '⚡ 故障停機!', '#f97316');
    this.showBannerToast(`🔧 突發故障！【${eqNames[st.type] || '廚具'}】冒火花停機了！點擊搶修 1.5s (+30分)`, 'warn');
  }

  triggerBlackoutEvent() {
    const dur = this.shopMods?.hasBackupGen ? 5.4 : 9.0;
    this.blackoutTimer = dur;
    this.setBlackoutVisual(true);
    window.SFX.powerDown();
    this.vibrateMobile([30, 40, 30]);
    const extraTxt = this.shopMods?.hasBackupGen ? '🔋備用發電機啟動！頭燈加大且烹調+15%！' : '主廚頭燈已開啟，停電出菜享 1.25× 分數！';
    this.showBannerToast(`💡 廚房突然停電（${Math.round(dur)}秒）！${extraTxt}`, 'warn');
  }

  setBlackoutVisual(active) {
    if (!this.blackoutOverlay) return;
    const alpha = this.shopMods?.hasBackupGen ? 0.36 : 0.62;
    this.blackoutOverlay.setAlpha(alpha).setVisible(!!active);
    if (Array.isArray(this.blackoutSpotlights)) {
      this.blackoutSpotlights.forEach((sp, i) => {
        if (!sp) return;
        const c = this.chefs[i];
        if (c) sp.setPosition(c.x, c.y);
        sp.setVisible(!!active);
      });
    }
  }

  awardBonusPoints(team, pts) {
    this.score += pts;
    this.scores[team] = (this.scores[team] || 0) + pts;
  }

  // ==================== 嚴格五階段工作台狀態機 ====================
  triggerStationInteract(chef, st) {
    // 防止手機誤連點食材箱把剛拿起的食材瞬間放回箱子消失
    if (chef.isLocal && st.type === 'crate' && chef.held && chef.held.kind === 'item' && chef.held.id === st.crateItem) {
      if (this.lastCratePickupIdx === st.idx && (performance.now() - this.lastCratePickupAt) < 350) {
        return;
      }
    }
    const wasEmpty = !chef.held;

    if (window.NET.connected && !window.NET.isHost && chef.isLocal) {
      this.localReqSeq = (this.localReqSeq || 0) + 1;
      const reqSeq = this.localReqSeq;
      let actionKind = 'interact';
      if (st.type === 'crate') {
        if (wasEmpty) actionKind = 'crate_pickup';
        else if (chef.held && chef.held.kind === 'item' && chef.held.id === st.crateItem) actionKind = 'crate_return';
      }
      window.NET.sendStationRequest(st.idx, null, actionKind, reqSeq);
      // 樂觀執行並以序號鎖保護 1800ms（收到房主 ackSeq 即秒解鎖），絕不被飛行中的舊快照把剛拿的食物洗回空手！
      const changed = this.resolveStationInteraction(chef, st);
      if (changed) {
        if (wasEmpty && st.type === 'crate' && chef.held) {
          this.lastCratePickupAt = performance.now();
          this.lastCratePickupIdx = st.idx;
        }
        this.pendingReqUntil = performance.now() + 1800;
        this.pendingReqStationIdx = st.idx;
        this.pendingReqBoatId = null;
        this.refreshStationVisual(st);
        this.renderChefHeld(chef);
        this.updateSelectedBubble();
        this.syncHudUI();
      }
      return;
    }

    const changed = this.resolveStationInteraction(chef, st);
    if (changed) {
      if (chef.isLocal && wasEmpty && st.type === 'crate' && chef.held) {
        this.lastCratePickupAt = performance.now();
        this.lastCratePickupIdx = st.idx;
      }
      this.refreshStationVisual(st);
      this.renderChefHeld(chef);
      this.updateSelectedBubble();
      this.syncHudUI();
      if (window.NET.connected && window.NET.isHost) this.broadcastAuthoritativeState();
    }
  }

  resolveStationInteraction(chef, st) {
    const RL = window.RecipeLogic;
    const held = chef.held;
    const isLocal = chef.isLocal;

    const notifyErr = (msg) => {
      if (isLocal) this.showActionError(st.x, st.y, msg);
    };

    // 1. 食材箱
    // 0. 優先處理「故障停機」的廚具（空手或手持物品皆可直接點擊 1.5s 搶修！）
    if (st.broken) {
      if (st.repairingBy && st.repairingBy !== chef.id) {
        notifyErr('隊友正在搶修這台設備中！');
        return false;
      }
      chef.activeAction = { type: 'repair', stationIdx: st.idx };
      st.repairingBy = chef.id;
      chef.chopSfxAccum = 0.25;
      window.SFX.faultSpark();
      if (isLocal) this.showFloatingToast(st.x, st.y, '🔧 搶修中...', '#fde047');
      return true;
    }

    if (st.type === 'crate') {
      if (!held) {
        chef.held = { kind: 'item', id: st.crateItem };
        window.SFX.pickup();
        this.popSprite(st.sprite);
        return true;
      }
      if (held.kind === 'item' && held.id === st.crateItem) {
        chef.held = null;
        window.SFX.drop();
        this.popSprite(st.sprite);
        return true;
      }
      notifyErr('雙手已拿著物品！請先放到工作台或放回原本的食材箱');
      return false;
    }

    // 2. 砧板 (EMPTY -> RAW_PLACED -> 2.5s 切菜 -> CHOPPED_READY)
    if (st.type === 'chop') {
      if (st.state === 'EMPTY') {
        if (held && held.kind === 'item' && window.ITEMS_META[held.id]?.chopTo) {
          st.item = RL.cloneItem(held);
          st.state = 'RAW_PLACED';
          st.progress = 0;
          chef.held = null;
          window.SFX.drop();
          if (isLocal) {
            this.showFloatingToast(st.x, st.y, '再點一次快速切菜！', '#fde047');
            this.showBannerToast(`🔪 已放上砧板！再次點擊立即切菜（${window.GAME_CONSTANTS.CHOP_DURATION} 秒）`, 'info');
          }
          return true;
        }
        if (held) notifyErr('這項物品不需要切菜，請直接烹調或裝碟！');
        return false;
      }

      if (st.state === 'RAW_PLACED') {
        if (!held) {
          if (st.choppingBy && st.choppingBy !== chef.id) {
            notifyErr('已有其他廚師正在這塊砧板切菜中！');
            return false;
          }
          chef.activeAction = { type: 'chop', stationIdx: st.idx };
          st.choppingBy = chef.id;
          chef.chopSfxAccum = 0.25;
          return true;
        }
        notifyErr('請先空手再點擊砧板進行切菜！');
        return false;
      }

      if (st.state === 'CHOPPED_READY') {
        if (!held) {
          chef.held = RL.cloneItem(st.item);
          st.item = null; st.state = 'EMPTY'; st.progress = 0;
          window.SFX.pickup();
          return true;
        }
        if (held.kind === 'plate' && st.item?.kind === 'item') {
          const m = window.ITEMS_META[st.item.id];
          if (m && m.noCookPlatable && RL.canAddToPlate(held, st.item, this.levelData)) {
            held.ingredients.push(st.item.id);
            st.item = null; st.state = 'EMPTY'; st.progress = 0;
            window.SFX.pickup();
            this.spawnSparkles(st.x, st.y, 0xfde047, 8);
            return true;
          }
        }
        const mergedPizza = RL.tryCombineRawPizza(held, st.item);
        if (mergedPizza) {
          chef.held = mergedPizza;
          st.item = null; st.state = 'EMPTY'; st.progress = 0;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfb923c, 8);
          return true;
        }
        const mergedDimsum = RL.tryCombineRawDimsum(held, st.item);
        if (mergedDimsum) {
          chef.held = mergedDimsum;
          st.item = null; st.state = 'EMPTY'; st.progress = 0;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfde047, 8);
          return true;
        }
        notifyErr('砧板已有切好的食材，請空手點擊拿走！');
        return false;
      }
    }

    // 2B. 【⚡ 自動切片機 Slicer】— 放入可切片食材自動切好 (2.0s)，廚師可馬上離開！
    if (st.type === 'slicer') {
      if (st.state === 'EMPTY') {
        if (held && held.kind === 'item') {
          const meta = window.ITEMS_META[held.id];
          if (meta && meta.sliceable && meta.chopTo) {
            st.item = RL.cloneItem(held);
            st.cookTarget = meta.chopTo;
            st.cookDuration = window.GAME_CONSTANTS.SLICER_DURATION;
            st.cookSpeedMult = (chef.charData?.mods?.slicer || chef.charData?.mods?.chop || 1.0) * (this.shopMods?.chopMult || 1.0) * (this.shopMods?.slicerMult || 1.0);
            st.progress = 0;
            st.state = 'SLICING';
            chef.held = null;
            window.SFX.slicerTick();
            if (isLocal) {
              this.showFloatingToast(st.x, st.y, '⚡ 自動切片中！可先去忙別的', '#7dd3fc');
            }
            return true;
          }
          if (meta?.chopTo) {
            notifyErr(`「${meta.name}」需用 🔪 砧板手切／處理，切片機適用於芝士、蔬果、三文魚、肉腸、叉燒等！`);
          } else {
            notifyErr('自動切片機只能放入需要切片的生食材！');
          }
        }
        return false;
      }
      if (st.state === 'SLICING') {
        const rem = Math.max(0.1, (st.cookDuration - st.progress) / (st.cookSpeedMult || 1)).toFixed(1);
        if (isLocal) this.showFloatingToast(st.x, st.y, `⚡ 自動切片中... ${rem}s`, '#7dd3fc');
        return false;
      }
      if (st.state === 'CHOPPED_READY') {
        if (!held) {
          chef.held = RL.cloneItem(st.item);
          st.item = null; st.state = 'EMPTY'; st.progress = 0;
          window.SFX.pickup();
          return true;
        }
        if (held.kind === 'plate' && st.item?.kind === 'item') {
          const m = window.ITEMS_META[st.item.id];
          if (m && m.noCookPlatable && RL.canAddToPlate(held, st.item, this.levelData)) {
            held.ingredients.push(st.item.id);
            st.item = null; st.state = 'EMPTY'; st.progress = 0;
            window.SFX.pickup();
            this.spawnSparkles(st.x, st.y, 0x38bdf8, 8);
            return true;
          }
        }
        const mergedPizza = RL.tryCombineRawPizza(held, st.item);
        if (mergedPizza) {
          chef.held = mergedPizza;
          st.item = null; st.state = 'EMPTY'; st.progress = 0;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfb923c, 8);
          return true;
        }
        const mergedDimsum = RL.tryCombineRawDimsum(held, st.item);
        if (mergedDimsum) {
          chef.held = mergedDimsum;
          st.item = null; st.state = 'EMPTY'; st.progress = 0;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfde047, 8);
          return true;
        }
        notifyErr('切片機裡已有切好的食材，請空手點擊拿走！');
        return false;
      }
    }

    // 3. 烹調設備（平底鍋 / 炸爐 / 焗爐 / 電飯煲 / 大火鑊 / 竹蒸籠）
    if (['stove', 'fryer', 'oven', 'rice_cooker', 'wok', 'steamer'].includes(st.type)) {
      const equipNames = {
        stove: '平底鍋', fryer: '炸爐', oven: '柴火焗爐',
        rice_cooker: '電飯煲', wok: '大火鑊', steamer: '竹蒸籠'
      };
      const eqName = equipNames[st.type];

      if (st.state === 'EMPTY') {
        if (!held) return false;
        const levelCookBonus = this.levelData?.cookSpeedBonus || 1.0;
        const cookMod = (chef.charData?.mods?.cook || 1.0) * (this.shopMods?.cookMult || 1.0) * levelCookBonus;
        const graceMod = (chef.charData?.mods?.burnGrace || 0) + (this.shopMods?.burnGraceAdd || 0);

        // 焗爐（第 3 關薄餅 ＋ 第 5 關窩夫麵糊）
        if (st.type === 'oven') {
          if (held.kind === 'raw_pizza') {
            const outId = RL.resolveRawPizzaOutput(held);
            if (!outId) {
              notifyErr('生薄餅配料不足！請先加上「蕃茄醬」與「芝士絲」再放進焗爐');
              return false;
            }
            st.item = RL.cloneItem(held);
            st.cookTarget = outId;
            st.cookDuration = window.GAME_CONSTANTS.OVEN_DURATION;
            st.cookSpeedMult = cookMod;
            st.burnGraceBonus = graceMod;
            st.progress = 0; st.overcookTimer = 0; st.state = 'COOKING';
            chef.held = null;
            window.SFX.drop(); window.SFX.sizzle('oven');
            return true;
          }
          if (held.kind === 'item') {
            const meta = window.ITEMS_META[held.id];
            const mapped = meta?.cookMap?.oven || (meta?.cookIn === 'oven' ? { to: meta.cookTo, time: meta.cookTime } : null);
            if (mapped) {
              st.item = RL.cloneItem(held);
              st.cookTarget = mapped.to;
              st.cookDuration = mapped.time || window.GAME_CONSTANTS.COOK_DURATION;
              st.cookSpeedMult = cookMod;
              st.burnGraceBonus = graceMod;
              st.progress = 0; st.overcookTimer = 0; st.state = 'COOKING';
              chef.held = null;
              window.SFX.drop(); window.SFX.sizzle('oven');
              return true;
            }
            if (meta?.chopTo) {
              notifyErr(`「${meta.name}」不能直接進焗爐！請先拿到【砧板】處理再烤`);
              return false;
            }
            if (meta?.cookIn && meta.cookIn !== 'oven') {
              notifyErr(`「${meta.name}」應放進【${equipNames[meta.cookIn]}】，而不是柴火焗爐！`);
              return false;
            }
          }
          const ovenHints = {
            level5: '焗爐可把「甜品麵糊」烤成金黃窩夫！',
            level8: '焗爐用來烤「切條蒜包」（蒜香麵團先切好）！',
            level10: '焗爐用來烤「生菠蘿包麵團」成新鮮菠蘿包！',
            level11: '焗爐用來烤「醃好火雞排」或「生薑餅人」（先在砧板切好）！'
          };
          notifyErr(ovenHints[this.levelData.id] || '焗爐只能烤「組裝好的生薄餅」（餅皮＋茄醬＋芝士絲）！');
          return false;
        }

        // 竹蒸籠（支援第 4 關生點心組合 ＋ 第 9 關包好糯米雞等單一蒸食！）
        if (st.type === 'steamer') {
          if (held.kind === 'raw_dimsum') {
            const outId = RL.resolveRawDimsumOutput(held);
            if (outId) {
              st.item = RL.cloneItem(held);
              st.cookTarget = outId;
              st.cookDuration = window.GAME_CONSTANTS.STEAMER_DURATION;
              st.cookSpeedMult = cookMod;
              st.burnGraceBonus = graceMod;
              st.progress = 0; st.overcookTimer = 0; st.state = 'COOKING';
              chef.held = null;
              window.SFX.drop(); window.SFX.sizzle('rice_cooker');
              return true;
            }
          }
          if (held.kind === 'item') {
            const meta = window.ITEMS_META[held.id];
            const mapped = meta?.cookMap?.steamer || (meta?.cookIn === 'steamer' ? { to: meta.cookTo, time: meta.cookTime } : null);
            if (mapped) {
              st.item = RL.cloneItem(held);
              st.cookTarget = mapped.to;
              st.cookDuration = mapped.time || window.GAME_CONSTANTS.STEAMER_DURATION;
              st.cookSpeedMult = cookMod;
              st.burnGraceBonus = graceMod;
              st.progress = 0; st.overcookTimer = 0; st.state = 'COOKING';
              chef.held = null;
              window.SFX.drop(); window.SFX.sizzle('rice_cooker');
              return true;
            }
            if (meta?.chopTo) {
              notifyErr(`「${meta.name}」不能直接進竹蒸籠！請先拿到【砧板】切好再蒸`);
              return false;
            }
            if (meta?.cookIn && meta.cookIn !== 'steamer') {
              notifyErr(`「${meta.name}」應放進【${equipNames[meta.cookIn]}】，而不是竹蒸籠！`);
              return false;
            }
          }
          notifyErr(this.levelData.id === 'level9'
            ? '竹蒸籠用來蒸「包好糯米雞」（生糯米雞料先在砧板切好）！'
            : '竹蒸籠用來蒸「生點心」：先將點心皮與叉燒丁（或去殼蝦仁）在工作台合成！');
          return false;
        }

        // 平底鍋 / 炸爐 / 電飯煲 / 大火鑊（支援多爐具對映 cookMap）
        if (held.kind === 'item') {
          const meta = window.ITEMS_META[held.id];
          const mapped = meta?.cookMap?.[st.type] || (meta?.cookIn === st.type ? { to: meta.cookTo, time: meta.cookTime } : null);
          if (mapped) {
            st.item = RL.cloneItem(held);
            st.cookTarget = mapped.to;
            st.cookDuration = mapped.time || window.GAME_CONSTANTS.COOK_DURATION;
            st.cookSpeedMult = cookMod;
            st.burnGraceBonus = graceMod;
            st.progress = 0; st.overcookTimer = 0; st.state = 'COOKING';
            chef.held = null;
            window.SFX.drop(); window.SFX.sizzle(st.type);
            return true;
          }
          if (meta?.chopTo) {
            notifyErr(`「${meta.name}」不能直接進${eqName}！請先拿到【砧板】切好再下鍋`);
          } else if (meta?.cookIn) {
            notifyErr(`「${meta.name}」應放進【${equipNames[meta.cookIn]}】，而不是${eqName}！`);
          } else {
            notifyErr(`「${meta?.name || '此物品'}」不需要放進${eqName}，請直接裝碟組合！`);
          }
          return false;
        }
        notifyErr(`這個物品無法放進${eqName}中烹調！`);
        return false;
      }

      if (st.state === 'COOKING') {
        const rem = Math.max(0.1, (st.cookDuration - st.progress) / (st.cookSpeedMult || 1)).toFixed(1);
        if (isLocal) this.showFloatingToast(st.x, st.y, `烹調中... 剩 ${rem}s`, '#86efac');
        return false;
      }

      if (st.state === 'COOKED_READY' || st.state === 'OVERCOOKING') {
        if (!held) {
          chef.held = RL.cloneItem(st.item);
          this.resetAppliance(st);
          window.SFX.pickup();
          return true;
        }
        if (held.kind === 'plate' && RL.canAddToPlate(held, st.item, this.levelData)) {
          held.ingredients.push(st.item.id);
          this.resetAppliance(st);
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfde047, 10);
          return true;
        }
        notifyErr(`${eqName}已煮熟！請空手點擊拿取，或拿乾淨碟子直接裝盤`);
        return false;
      }

      if (st.state === 'BURNT') {
        if (!held) {
          chef.held = { kind: 'burnt' };
          this.resetAppliance(st);
          window.SFX.pickup();
          if (isLocal) this.showBannerToast('💀 食物燒焦了！請點擊【垃圾桶】把焦黑物丟掉', 'err');
          return true;
        }
        notifyErr('請先空手點擊拿出焦黑食物，再丟進垃圾桶！');
        return false;
      }
    }

    // 4. 碟子架
    if (st.type === 'plates') {
      if (!held && st.plateCount > 0) {
        st.plateCount--;
        chef.held = { kind: 'plate', ingredients: [] };
        window.SFX.pickup();
        return true;
      }
      if (held && held.kind === 'plate' && held.ingredients.length === 0) {
        st.plateCount++;
        chef.held = null;
        window.SFX.drop();
        return true;
      }
      if (!held && st.plateCount <= 0) {
        notifyErr('乾淨碟子用完了！請從回收口拿髒碟到【洗碗槽】清洗（2 秒）');
      }
      return false;
    }

    // 5. 普通工作台（放/拿 + 多層裝碟 + 生薄餅 / 生點心組合）
    if (st.type === 'counter') {
      if (!st.item && held) {
        st.item = RL.cloneItem(held);
        chef.held = null;
        window.SFX.drop();
        return true;
      }
      if (st.item && !held) {
        chef.held = RL.cloneItem(st.item);
        st.item = null;
        window.SFX.pickup();
        return true;
      }
      if (st.item && held) {
        if (st.item.kind === 'plate' && RL.canAddToPlate(st.item, held, this.levelData)) {
          st.item.ingredients.push(held.id);
          chef.held = null;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfde047, 10);
          return true;
        }
        if (held.kind === 'plate' && RL.canAddToPlate(held, st.item, this.levelData)) {
          held.ingredients.push(st.item.id);
          st.item = null;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfde047, 10);
          return true;
        }
        const mergedPizza = RL.tryCombineRawPizza(st.item, held);
        if (mergedPizza) {
          st.item = mergedPizza;
          chef.held = null;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfb923c, 10);
          if (isLocal && RL.resolveRawPizzaOutput(st.item)) {
            this.showBannerToast('✨ 生薄餅配料齊全！拿去放進【柴火焗爐】烤熟（5 秒）', 'ok');
          }
          return true;
        }
        const mergedDimsum = RL.tryCombineRawDimsum(st.item, held);
        if (mergedDimsum) {
          st.item = mergedDimsum;
          chef.held = null;
          window.SFX.pickup();
          this.spawnSparkles(st.x, st.y, 0xfde047, 10);
          if (isLocal) {
            this.showBannerToast('🥟 生點心已包好！拿去放進【竹蒸籠】蒸熟（4.5 秒）', 'ok');
          }
          return true;
        }
        notifyErr('這兩項食材無法組合！請參考上方「📖 食譜」確認搭配');
        return false;
      }
    }

    // 6. 出菜口（按右上角客人點餐 FIFO 次序交付並消失加分！）
    if (st.type === 'serve') {
      if (!held || held.kind !== 'plate' || held.ingredients.length === 0) {
        notifyErr('出菜口只接受「裝在乾淨碟子上的完成料理」！請先拿碟裝盤');
        return false;
      }
      const matchedRecipe = RL.matchCompletedRecipe(held, this.levelData);
      if (!matchedRecipe) {
        window.SFX.serveWrong();
        notifyErr('這碟料理配料還未齊全，請檢查右上角客人菜單或「📖 食譜」！');
        return false;
      }

      // 嚴格依客人點餐順序（FIFO，最前面最早下單的客人）優先抵銷！
      const targetOrder = this.orders.find((o) => o.recipeId === matchedRecipe.id);
      if (!targetOrder) {
        window.SFX.serveWrong();
        notifyErr(`右上角目前沒有客人點「${matchedRecipe.name}」！請先核對客人訂單`);
        return false;
      }

      // 移除該客人點餐提示
      this.orders = this.orders.filter((o) => o.uid !== targetOrder.uid);

      const team = chef.team || 'red';
      this.streak++;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.combo = Math.min(5, 1 + Math.floor(this.streak / 2));

      // 連擊觸發 FEVER 狂熱模式（每日挑戰或招財貓可縮短為 2 連擊！）
      const charFeverReq = chef.charData?.mods?.feverStreak || window.GAME_CONSTANTS.FEVER_STREAK;
      const feverReq = Math.min(this.dailyModifier?.feverStreak || window.GAME_CONSTANTS.FEVER_STREAK, charFeverReq);
      if (this.streak >= feverReq && this.feverTimer <= 0) {
        const extraSec = chef.charData?.mods?.feverBonusSec || 0;
        this.feverTimer = window.GAME_CONSTANTS.FEVER_DURATION + extraSec;
        window.SFX.feverStart();
        this.vibrateMobile([20, 30, 35]);
        this.showBannerToast(`🔥 FEVER TIME 狂熱模式啟動！${Math.round(this.feverTimer)} 秒內所有上菜分數 ×1.5 倍！`, 'ok');
      }

      // 計算分數：基礎分 × 連擊 × 極速小費(>60%) × 角色天賦 × 商店佈置 × VIP雙倍 × FEVER × 最後30秒衝刺
      const happyRatio = targetOrder.timeLeft / targetOrder.maxTime;
      const fastTipMult = happyRatio >= 0.6 ? 1.3 : 1.0;
      const charTipMult = chef.charData?.mods?.tip || 1.0;
      const charCoinMult = chef.charData?.mods?.coinMult || 1.0;
      const shopTipMult = this.shopMods?.coinTipMult || 1.0;
      const vipMult = targetOrder.isVip ? 2.0 : 1.0;
      const feverMult = this.feverTimer > 0 ? 1.5 : 1.0;
      const rushMult = (!this.isEndless && this.timeLeft <= 30) ? 1.25 : 1.0;
      const waveMult = this.isEndless ? (1 + (this.endlessWave - 1) * 0.15) : 1.0;
      const blackoutMult = this.blackoutTimer > 0 ? (1.25 + (this.shopMods?.blackoutBonusAdd || 0)) : 1.0;
      const comboMult = 1 + (this.combo - 1) * 0.2;

      const earnedPts = Math.round(matchedRecipe.points * comboMult * fastTipMult * charTipMult * shopTipMult * vipMult * feverMult * rushMult * waveMult * blackoutMult);
      const midasFlat = this.shopMods?.hasMidasTouch ? 8 : 0;
      const earnedCoins = Math.round((matchedRecipe.coins + (happyRatio >= 0.6 ? 10 : 0) + (this.combo - 1) * 5) * shopTipMult * charCoinMult * vipMult) + midasFlat;

      this.score += earnedPts;
      this.coins += earnedCoins;
      if (isLocal) this.vibrateMobile([15, 25, 20]);
      // 即時將賺到的金錢永久累積入錢包（即使提早返回主選單也不會歸零！）
      const myTeam = this.localChef ? this.localChef.team : 'red';
      if (this.playMode !== '2v2' || team === myTeam) {
        window.ShopManager.addCoins(earnedCoins);
      }
      this.completedOrders++;
      if (targetOrder.isVip) this.vipServed++;
      this.scores[team] = (this.scores[team] || 0) + earnedPts;
      this.completedByTeam[team] = (this.completedByTeam[team] || 0) + 1;

      // 無盡高峰模式：出菜加時 ＋ 每 5 單升溫至下一波！
      let endlessAddTxt = '';
      if (this.isEndless) {
        const addSec = Math.max(6, (targetOrder.isVip ? 16 : 11) - Math.floor((this.endlessWave - 1) * 0.7));
        this.timeLeft = Math.min(99, this.timeLeft + addSec);
        endlessAddTxt = ` ⏱+${addSec}s`;
        const nextWave = 1 + Math.floor(this.completedOrders / 5);
        if (nextWave > this.endlessWave) {
          this.endlessWave = nextWave;
          window.SFX.feverStart();
          window.AchievementManager?.recordStat('maxEndlessWave', this.endlessWave, true);
          this.showBannerToast(`🌪️ 無盡高峰升級【第 ${this.endlessWave} 波】！所有積分倍率提升至 ${(1 + (this.endlessWave - 1) * 0.15).toFixed(2)}×！`, 'ok');
        }
      }

      // 成就追蹤（連擊、停電出菜、雙人共用成就即時同步！）
      window.AchievementManager?.recordStat('maxStreak', this.maxStreak, true);
      if (this.blackoutTimer > 0) {
        this.blackoutServed++;
        window.AchievementManager?.recordStat('blackoutServed', 1);
      }
      if (this.playMode === 'coop') {
        if (this.completedOrders >= 5 && window.AchievementManager?.unlock('coop_first5')) {
          window.NET.broadcastCoopAchievement?.('coop_first5');
        }
        if (this.score >= 800 && window.AchievementManager?.unlock('coop_800')) {
          window.NET.broadcastCoopAchievement?.('coop_800');
        }
      }

      chef.held = null;
      window.SFX.serveSuccess(this.combo + (targetOrder.isVip ? 2 : 0));
      this.spawnServeCelebration(st.x, st.y);
      const tipTag = happyRatio >= 0.6 ? ' 極速小費!' : '';
      const vipTag = targetOrder.isVip ? '👑 VIP雙倍! ' : '';
      const darkTag = this.blackoutTimer > 0 ? ' 🔦暗夜加成!' : '';
      this.showFloatingToast(st.x, st.y, `${vipTag}客人#${targetOrder.uid} +${earnedPts}分${endlessAddTxt}`, targetOrder.isVip ? '#f59e0b' : '#fde047');
      if (isLocal) {
        this.showBannerToast(`🎉 ${vipTag}客人 #${targetOrder.uid} 收到「${matchedRecipe.name}」！+${earnedPts}分 🪙+${earnedCoins}${tipTag}${darkTag}${endlessAddTxt}`, 'ok');
      }

      // 髒碟回流（磁吸回碟裝備延後 +3 秒）
      const retDelay = window.GAME_CONSTANTS.DIRTY_RETURN_DELAY + (this.shopMods?.hasMagnetPlates ? 3.0 : 0);
      this.dirtyReturnTimers.push({ delay: retDelay, team });
      this.spawnOrder();
      return true;
    }

    // 7. 髒碟回收口
    if (st.type === 'return') {
      if (!held && st.dirtyCount > 0) {
        st.dirtyCount--;
        chef.held = { kind: 'dirty_plate' };
        window.SFX.pickup();
        return true;
      }
      if (!held && st.dirtyCount === 0) notifyErr('目前沒有待洗的髒碟子');
      return false;
    }

    // 8. 洗碗槽
    if (st.type === 'sink') {
      if (st.state === 'EMPTY') {
        if (held && held.kind === 'dirty_plate') {
          st.state = 'WASHING';
          st.progress = 0;
          chef.held = null;
          chef.activeAction = { type: 'wash', stationIdx: st.idx };
          st.washingBy = chef.id;
          window.SFX.wash();
          return true;
        }
        notifyErr('洗碗槽只能洗「髒碟子」（出菜 5 秒後在回收口領取）！');
        return false;
      }
      if (st.state === 'WASHING') {
        if (!held) {
          chef.activeAction = { type: 'wash', stationIdx: st.idx };
          st.washingBy = chef.id;
          window.SFX.wash();
          return true;
        }
        notifyErr('請先空手點擊洗碗槽繼續把碟子洗乾淨！');
        return false;
      }
    }

    // 9. 垃圾桶
    if (st.type === 'trash') {
      if (!held) return false;
      if (held.kind === 'dirty_plate') {
        notifyErr('髒碟不能丟垃圾桶！請拿到【洗碗槽】洗淨重用');
        return false;
      }
      if (held.kind === 'plate') {
        if (held.ingredients.length > 0) {
          held.ingredients = [];
          window.SFX.trash();
          this.showFloatingToast(st.x, st.y, '已倒掉碟內食材', '#cbd5e1');
          return true;
        }
        notifyErr('空碟子不需要丟棄！');
        return false;
      }
      chef.held = null;
      window.SFX.trash();
      this.showFloatingToast(st.x, st.y, '已丟棄食材', '#cbd5e1');
      return true;
    }

    return false;
  }

  resetAppliance(st) {
    st.item = null;
    st.state = 'EMPTY';
    st.progress = 0;
    st.overcookTimer = 0;
    st.cookTarget = null;
    st.cookSpeedMult = 1.0;
    st.burnGraceBonus = 0;
  }

  // ==================== 客人點餐 FIFO 佇列（含 👑 VIP 美食評論家雙倍訂單！） ====================
  spawnOrder(forceVip = false) {
    if (this.orders.length >= 4) return;
    const recipes = this.levelData.recipes;
    const pick = recipes[Math.floor(Math.random() * recipes.length)];
    const hasVip = this.orders.some((o) => o.isVip);
    const vipChance = (this.dailyModifier?.vipChance ?? 0.28) + (this.shopMods?.hasMidasTouch ? 0.15 : 0);
    const isVip = !hasVip && (forceVip || (this.orderSeq >= 3 && Math.random() < vipChance));

    const avatars = ['🧑', '👩', '👴', '👧', '🧔', '👱‍♀️', '🎩', '🦊'];
    const uid = this.orderSeq++;
    const waveTrim = this.isEndless ? Math.min(24, (this.endlessWave - 1) * 4) : 0;
    const baseLimit = isVip ? Math.max(70, pick.timeLimit - 12 - waveTrim) : Math.max(60, pick.timeLimit - waveTrim);
    const limit = Math.round(baseLimit * (this.shopMods?.orderTimeMult || 1.0));

    this.orders.push({
      uid,
      isVip,
      avatar: isVip ? '👑' : avatars[(uid - 1) % avatars.length],
      recipeId: pick.id,
      name: pick.name,
      points: isVip ? pick.points * 2 : pick.points,
      sprite: pick.sprite,
      ingredients: pick.ingredients,
      rawParts: pick.rawParts || null,
      maxTime: limit,
      timeLeft: limit
    });

    if (isVip && this.matchActive) {
      window.SFX.vipArrive();
      this.showBannerToast(`👑 VIP 美食評論家 (#${uid}) 駕到！點了「${pick.name}」，準時上菜享 2 倍分數與雙倍金幣！`, 'ok');
    }
  }

  // ==================== 主迴圈 Update（針對 Android 深度優化至 60 FPS） ====================
  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);

    if (this.useLights && this.lightsSupported && this.dynamicLights.length) {
      for (const dl of this.dynamicLights) {
        dl.light.intensity = dl.baseIntensity + Math.sin(time * 0.006 + dl.phase) * 0.14;
      }
    }

    if (!this.matchActive) return;

    this.handleKeyboardWalk(dt);
    this.updateRiverBoats(dt);

    for (const chef of this.chefs) {
      this.updateChef(chef, dt);
    }

    if (window.NET.isHost && !(window.NET.isReconnecting && window.NET.isReconnecting())) {
      for (const ai of this.aiChefs) {
        this.updateAIChef(ai, dt);
      }
      this.updateStationsSimulation(dt);
      this.updateHazards(dt);
      this.updateMatchTimers(dt);

      if (window.NET.connected && this.matchActive) {
        this.hostSyncAccum += dt;
        this.seatWatchAccum += dt;
        if (this.seatWatchAccum >= 0.5) {
          this.seatWatchAccum = 0;
          this.watchHumanSeats();
        }
        if (this.hostSyncAccum >= 0.45) {
          this.hostSyncAccum = 0;
          this.broadcastAuthoritativeState();
        }
      }
    }

    this.guidePulseAccum += dt;
    if (this.guidePulseAccum >= (this.isAndroid ? 0.1 : 0.06)) {
      this.guidePulseAccum = 0;
      this.updateGuidePulse(time);
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= (this.isAndroid ? 0.16 : 0.1)) {
      this.hudSyncAccum = 0;
      this.updateSelectedBubble();
      this.syncHudUI();
    }
  }

  // 智慧防呆引導光圈：手持物品時提示下一個推薦工作台；空手時溫和提示 #1 急單欠缺的食材箱！
  updateGuidePulse(time) {
    if (!this.guidePulseGfx || !this.localChef) return;
    this.guidePulseGfx.clear();
    const held = this.localChef.held;
    const RL = window.RecipeLogic;

    if (!held) {
      // 空手引導：柔和金框提示第 1 張最急訂單尚缺的生食材箱（手機免背食譜！）
      const firstOrd = this.orders[0];
      if (!firstOrd || !this.levelData) return;
      const rec = this.levelData.recipes.find((r) => r.id === firstOrd.recipeId);
      if (!rec) return;
      const teamStations = this.stations.filter((s) => this.playMode !== '2v2' || s.team === this.localChef.team);
      const teamChefs = this.chefs.filter((c) => this.playMode !== '2v2' || c.team === this.localChef.team);
      const needed = rec.rawParts ? rec.rawParts : rec.ingredients;
      let wantCrateItem = null;
      for (const reqId of needed) {
        if (this._aiCountItemInKitchen(reqId, teamStations, teamChefs) > 0) continue;
        const chain = this._getRawChainForItem(reqId);
        if (chain.choppedId && this._aiCountItemInKitchen(chain.choppedId, teamStations, teamChefs) > 0) continue;
        if (this._aiCountItemInKitchen(chain.rawId, teamStations, teamChefs) > 0) continue;
        wantCrateItem = chain.rawId;
        break;
      }
      if (!wantCrateItem) return;
      const alpha = 0.28 + (Math.sin(time * 0.006) + 1) * 0.22;
      teamStations.forEach((st) => {
        if (st.type === 'crate' && st.crateItem === wantCrateItem) {
          this.guidePulseGfx.lineStyle(3.5, 0xfde047, alpha);
          this.guidePulseGfx.strokeRoundedRect(st.x - TILE_PX / 2 + 5, st.y - TILE_PX / 2 + 5, TILE_PX - 10, TILE_PX - 10, 12);
        }
      });
      return;
    }

    let targetTypes = [];
    if (held.kind === 'dirty_plate') targetTypes = ['sink'];
    else if (held.kind === 'burnt') targetTypes = ['trash'];
    else if (held.kind === 'raw_pizza' && RL.resolveRawPizzaOutput(held)) targetTypes = ['oven'];
    else if (held.kind === 'raw_dimsum') targetTypes = ['steamer'];
    else if (held.kind === 'plate' && RL.matchCompletedRecipe(held, this.levelData)) targetTypes = ['serve'];
    else if (held.kind === 'item') {
      const m = window.ITEMS_META[held.id];
      if (m?.chopTo) targetTypes = m.sliceable ? ['slicer', 'chop'] : ['chop'];
      else if (m?.cookMap) targetTypes = Object.keys(m.cookMap);
      else if (m?.cookIn) targetTypes = [m.cookIn];
    }

    if (!targetTypes.length) return;
    const alpha = 0.35 + (Math.sin(time * 0.008) + 1) * 0.25;
    this.stations.forEach((st) => {
      if (this.playMode === '2v2' && st.team !== this.localChef.team) return;
      if (!targetTypes.includes(st.type)) return;
      if (['chop', 'slicer', 'stove', 'fryer', 'oven', 'rice_cooker', 'wok', 'steamer'].includes(st.type) && st.state !== 'EMPTY') return;
      this.guidePulseGfx.lineStyle(4, 0x34d399, alpha);
      this.guidePulseGfx.strokeRoundedRect(st.x - TILE_PX / 2 + 5, st.y - TILE_PX / 2 + 5, TILE_PX - 10, TILE_PX - 10, 12);
    });
  }

  handleKeyboardWalk(dt) {
    const chef = this.localChef;
    if (!chef || !this.keys || chef.stunTimer > 0) return;
    let vx = 0, vy = 0;
    if (this.keys.a.isDown || this.keys.left.isDown) vx -= 1;
    if (this.keys.d.isDown || this.keys.right.isDown) vx += 1;
    if (this.keys.w.isDown || this.keys.up.isDown) vy -= 1;
    if (this.keys.s.isDown || this.keys.down.isDown) vy += 1;

    if (vx !== 0 || vy !== 0) {
      this.interruptChefAction(chef);
      chef.path = [];
      chef.pendingStation = null;
      chef.pendingHazard = null;
      chef.pendingBoat = null;
      chef.pendingBoatDock = null;
      this.clearPathDots();

      const len = Math.hypot(vx, vy);
      vx /= len; vy /= len;
      if (Math.abs(vx) >= Math.abs(vy)) chef.facing = vx > 0 ? 'right' : 'left';
      else chef.facing = vy > 0 ? 'down' : 'up';

      const spd = this.getEffectiveChefSpeed(chef, vx);
      const nx = chef.x + vx * spd * dt;
      const ny = chef.y + vy * spd * dt;
      if (this.canChefStandAt(nx, chef.y, chef.team)) chef.x = nx;
      if (this.canChefStandAt(chef.x, ny, chef.team)) chef.y = ny;
      chef.walkPhase += dt * 12;
      this.syncChefSprites(chef, true);
    }
  }

  getEffectiveChefSpeed(chef, moveDx = 0) {
    let spd = chef.baseSpeed * (this.shopMods?.speedMult || 1.0);
    const gx = Math.floor(chef.x / TILE_PX);
    const gy = Math.floor(chef.y / TILE_PX);
    const tKey = `${gx},${gy}`;

    // 1. 冰雪甜點屋／聖誕雪地滑冰加速道 (+35% 移速！馴鹿精靈再加成！)
    if (this.iceTileSet && this.iceTileSet.has(tKey)) {
      spd *= 1.35 * (chef.charData?.mods?.iceBoost || 1.0);
    }
    // 2. 太空拉麵艦光能傳送帶（順向 +45%、逆向 -20%，機甲廚神免疫逆向減速！）
    if (this.beltTiles && this.beltTiles.has(tKey)) {
      const bDir = this.beltTiles.get(tKey);
      const dir = moveDx !== 0 ? Math.sign(moveDx) : (chef.facing === 'right' ? 1 : chef.facing === 'left' ? -1 : 0);
      if (dir === bDir) spd *= 1.45;
      else if (dir === -bDir && !chef.charData?.mods?.beltImmune) spd *= 0.80;
    }
    // 3. 踩到積水會減速（小孩／機甲廚神免疫！危機防護罩減速減半！）
    if (!chef.charData?.mods?.waterImmune) {
      const inWater = this.hazards.some((h) => !h.telegraphing && h.kind === 'water' && h.gx === gx && h.gy === gy);
      if (inWater) spd *= this.shopMods?.hasHazardShield ? 0.78 : 0.55;
    }
    // 4. 殭屍咬傷減速 (-45%)
    if (chef.slowTimer > 0) spd *= 0.55;
    if (this.blackoutTimer > 0 && this.shopMods?.hasBackupGen) spd *= 1.15;
    if (this.feverTimer > 0) spd *= 1.1;
    return spd;
  }

  canChefStandAt(wx, wy, team) {
    const r = 24;
    for (const [px, py] of [[wx - r, wy - r], [wx + r, wy - r], [wx - r, wy + r], [wx + r, wy + r]]) {
      const gx = Math.floor(px / TILE_PX);
      const gy = Math.floor(py / TILE_PX);
      if (!this.isWalkable(gx, gy)) return false;
      if (this.playMode === '2v2') {
        if (team === 'red' && gx >= 9) return false;
        if (team === 'blue' && gx <= 9) return false;
      }
    }
    return true;
  }

  updateChef(chef, dt) {
    // 狀態異常倒數：李小龍擊暈 (2s) 與 殭屍咬傷減速 (5s)
    if (chef.slowTimer > 0) chef.slowTimer = Math.max(0, chef.slowTimer - dt);
    if (chef.stunTimer > 0) {
      chef.stunTimer = Math.max(0, chef.stunTimer - dt);
      chef.actionRing.clear();
      if (chef.statusTag) {
        chef.statusTag.setPosition(chef.x, chef.y - 62).setText(`💫 暈眩 ${chef.stunTimer.toFixed(1)}s`).setColor('#facc15').setVisible(true);
      }
      this.syncChefSprites(chef, false);
      return;
    } else if (chef.slowTimer > 0 && chef.statusTag) {
      chef.statusTag.setPosition(chef.x, chef.y - 62).setText(`🧟 減速 ${chef.slowTimer.toFixed(1)}s`).setColor('#5eead4').setVisible(true);
    } else if (chef.pendingBoatDock && chef.path.length === 0 && chef.statusTag) {
      chef.statusTag.setPosition(chef.x, chef.y - 62).setText('🚣 等小船...').setColor('#7dd3fc').setVisible(true);
    } else if (chef.statusTag && chef.statusTag.visible) {
      chef.statusTag.setVisible(false);
    }

    let isMoving = false;
    const nextNodePreview = chef.path && chef.path.length > 0 ? chef.path[0] : null;
    const previewDx = nextNodePreview ? (nextNodePreview.gx * TILE_PX + TILE_PX / 2) - chef.x : 0;
    const spd = this.getEffectiveChefSpeed(chef, previewDx);

    if (chef.path && chef.path.length > 0) {
      const nextNode = chef.path[0];
      const tx = nextNode.gx * TILE_PX + TILE_PX / 2;
      const ty = nextNode.gy * TILE_PX + TILE_PX / 2;
      const dx = tx - chef.x;
      const dy = ty - chef.y;
      const dist = Math.hypot(dx, dy);

      if (dist <= spd * dt + 2) {
        chef.x = tx; chef.y = ty;
        chef.gx = nextNode.gx; chef.gy = nextNode.gy;
        chef.path.shift();
        if (chef.isLocal) this.drawPathDots(chef.path);

        if (chef.path.length === 0) {
          if (chef.pendingBoatDock) {
            const dock = chef.pendingBoatDock;
            if (this.tryTransferAtRiverbank(chef, dock.preferredBoatId, dock.riverCol)) {
              chef.pendingBoatDock = null;
            } else if (chef.isLocal) {
              this.showFloatingToast(chef.x, chef.y - 34, '🚣 等小船靠近自動傳菜...', '#7dd3fc');
            }
          } else if (chef.pendingBoat) {
            const bt = chef.pendingBoat;
            chef.pendingBoat = null;
            this.interactWithBoat(chef, bt);
          } else if (chef.pendingHazard) {
            const hz = chef.pendingHazard;
            chef.pendingHazard = null;
            this.interactWithHazard(chef, hz);
          } else if (chef.pendingStation) {
            const st = chef.pendingStation;
            chef.pendingStation = null;
            this.faceToward(chef, st.gx, st.gy);
            this.triggerStationInteract(chef, st);
          }
        }
      } else {
        isMoving = true;
        chef.x += (dx / dist) * spd * dt;
        chef.y += (dy / dist) * spd * dt;
        if (Math.abs(dx) >= Math.abs(dy)) chef.facing = dx > 0 ? 'right' : 'left';
        else chef.facing = dy >= 0 ? 'down' : 'up';
        chef.walkPhase += dt * 12;
      }
    } else if (chef.pendingBoatDock) {
      const dock = chef.pendingBoatDock;
      dock.waitTimer -= dt;
      if (this.tryTransferAtRiverbank(chef, dock.preferredBoatId, dock.riverCol)) {
        chef.pendingBoatDock = null;
      } else if (dock.waitTimer <= 0) {
        chef.pendingBoatDock = null;
      }
    }

    // 執行讀秒動作：切菜 (2.5s) / 洗碗 (2.0s) / 清理積水 (1.2s)
    chef.actionRing.clear();
    if (chef.activeAction) {
      if (chef.activeAction.type === 'chop') {
        const st = this.stations[chef.activeAction.stationIdx];
        if (!st || st.state !== 'RAW_PLACED') {
          chef.activeAction = null;
        } else {
          const chopMult = (chef.charData?.mods?.chop || 1) * (this.shopMods?.chopMult || 1) * (this.feverTimer > 0 ? 1.15 : 1);
          st.progress += dt * chopMult;
          chef.chopSfxAccum += dt;
          chef.walkPhase += dt * 14;
          const pct = Math.min(1, st.progress / window.GAME_CONSTANTS.CHOP_DURATION);
          this.drawCircularProgress(chef.actionRing, chef.x, chef.y - 68, 17, pct, 0x34d399);
          this.updateStationProgressOnly(st);

          if (chef.chopSfxAccum >= 0.3) {
            chef.chopSfxAccum = 0;
            window.SFX.chop();
            this.spawnChopParticles(st.x, st.y - 12, window.ITEMS_META[st.item?.id]?.color || 0xfde047);
          }
          if (st.progress >= window.GAME_CONSTANTS.CHOP_DURATION) {
            const nextId = window.ITEMS_META[st.item.id]?.chopTo;
            if (nextId) st.item = { kind: 'item', id: nextId };
            st.state = 'CHOPPED_READY';
            st.progress = window.GAME_CONSTANTS.CHOP_DURATION;
            st.choppingBy = null;
            chef.activeAction = null;
            window.SFX.chopDone();
            if (chef.isLocal) this.vibrateMobile(16);
            this.spawnSparkles(st.x, st.y, 0x34d399, 12);
            this.refreshStationVisual(st);
          }
        }
      } else if (chef.activeAction.type === 'wash') {
        const st = this.stations[chef.activeAction.stationIdx];
        if (!st || st.state !== 'WASHING') {
          chef.activeAction = null;
        } else {
          const washMult = (chef.charData?.mods?.wash || 1) * (this.shopMods?.washMult || 1);
          st.progress += dt * washMult;
          chef.chopSfxAccum += dt;
          const pct = Math.min(1, st.progress / window.GAME_CONSTANTS.WASH_DURATION);
          this.drawCircularProgress(chef.actionRing, chef.x, chef.y - 68, 17, pct, 0x38bdf8);
          this.updateStationProgressOnly(st);

          if (chef.chopSfxAccum >= 0.35) {
            chef.chopSfxAccum = 0;
            window.SFX.wash();
            this.spawnSparkles(st.x, st.y, 0x7dd3fc, 5);
          }
          if (st.progress >= window.GAME_CONSTANTS.WASH_DURATION) {
            st.state = 'EMPTY'; st.progress = 0; st.washingBy = null;
            chef.activeAction = null;
            window.SFX.washDone();
            const rack = this.stations.find((s) => s.type === 'plates' && s.team === chef.team)
              || this.stations.find((s) => s.type === 'plates');
            if (rack) {
              rack.plateCount++;
              this.refreshStationVisual(rack);
              this.spawnSparkles(rack.x, rack.y, 0x38bdf8, 10);
              const magBonus = this.shopMods?.hasMagnetPlates ? 15 : 0;
              if (magBonus > 0) this.awardBonusPoints(chef.team, magBonus);
              this.showFloatingToast(rack.x, rack.y, magBonus > 0 ? `✨ +1 乾淨碟 (+${magBonus}分)` : '✨ +1 乾淨碟', '#7dd3fc');
            }
            this.refreshStationVisual(st);
          }
        }
      } else if (chef.activeAction.type === 'repair') {
        const st = this.stations[chef.activeAction.stationIdx];
        if (!st || !st.broken) {
          chef.activeAction = null;
        } else {
          const repMult = (this.shopMods?.repairMult || 1.0) * (chef.charData?.mods?.repairBonus || 1.0);
          st.repairProgress += dt * repMult;
          chef.chopSfxAccum += dt;
          chef.walkPhase += dt * 14;
          const pct = Math.min(1, st.repairProgress / window.GAME_CONSTANTS.REPAIR_DURATION);
          this.drawCircularProgress(chef.actionRing, chef.x, chef.y - 68, 17, pct, 0xf97316);
          this.updateStationProgressOnly(st);
          if (chef.chopSfxAccum >= 0.32) {
            chef.chopSfxAccum = 0;
            window.SFX.slicerTick();
            this.spawnSparkles(st.x, st.y - 8, 0xfacc15, 3);
          }
          if (st.repairProgress >= window.GAME_CONSTANTS.REPAIR_DURATION) {
            st.broken = false;
            st.repairProgress = 0;
            st.repairingBy = null;
            chef.activeAction = null;
            this.repairsDone++;
            this.awardBonusPoints(chef.team, 30);
            window.SFX.repairDone();
            if (chef.isLocal) this.vibrateMobile(20);
            window.AchievementManager?.recordStat('repairsDone', 1);
            this.spawnSparkles(st.x, st.y, 0xfde047, 12);
            this.showFloatingToast(st.x, st.y, '🔧 搶修完成! +30分', '#86efac');
            this.refreshStationVisual(st);
          }
        }
      } else if (chef.activeAction.type === 'mop') {
        const haz = this.hazards.find((h) => h.uid === chef.activeAction.hazardUid);
        if (!haz) {
          chef.activeAction = null;
        } else {
          const washMult = (chef.charData?.mods?.wash || 1) * (this.shopMods?.washMult || 1);
          haz.mopProgress += dt * washMult;
          const pct = Math.min(1, haz.mopProgress / window.GAME_CONSTANTS.MOP_DURATION);
          this.drawCircularProgress(chef.actionRing, chef.x, chef.y - 68, 17, pct, 0x38bdf8);
          if (haz.mopProgress >= window.GAME_CONSTANTS.MOP_DURATION) {
            chef.activeAction = null;
            const bonus = Math.round(20 * (this.dailyModifier?.hazardRewardMult || 1.0));
            this.awardBonusPoints(chef.team, bonus);
            this.hazardsCleared++;
            window.AchievementManager?.recordStat('hazardsCleared', 1);
            window.SFX.washDone();
            this.spawnSparkles(haz.x, haz.y, 0x7dd3fc, 12);
            this.showFloatingToast(haz.x, haz.y, `🌊 積水已清理! +${bonus}分`, '#7dd3fc');
            this.removeHazard(haz);
          }
        }
      }
    }

    this.syncChefSprites(chef, isMoving);
  }

  syncChefSprites(chef, isMoving) {
    const bobY = isMoving ? Math.abs(Math.sin(chef.walkPhase)) * -7 : Math.sin(performance.now() * 0.004) * 1.5;
    const tilt = isMoving ? Math.sin(chef.walkPhase) * 4 : (chef.activeAction ? Math.sin(chef.walkPhase) * 9 : 0);

    chef.shadow.setPosition(chef.x, chef.y + 32);
    chef.ring.setPosition(chef.x, chef.y + 30);
    chef.sprite.setPosition(chef.x, chef.y - 8 + bobY);
    chef.sprite.setAngle(tilt);
    if (chef.facing === 'left') chef.sprite.setFlipX(true);
    else if (chef.facing === 'right') chef.sprite.setFlipX(false);

    chef.nameTag.setPosition(chef.x, chef.y + 46);
    chef.heldContainer.setPosition(chef.x, chef.y - 46 + bobY * 0.6);
    if (chef.crownSprite) {
      chef.crownSprite.setPosition(chef.x, chef.y - 54 + bobY * 0.9);
    }
    if (chef.cosmetics?.aura === 'aura_rainbow') {
      const palette = [0xf43f5e, 0xf59e0b, 0x22c55e, 0x38bdf8, 0xa855f7];
      const col = palette[Math.floor(performance.now() / 220) % palette.length];
      chef.ring.setStrokeStyle(4, col, 0.95);
    }
    if (isMoving && chef.cosmetics?.trail === 'trail_stardust') {
      chef.trailAccum = (chef.trailAccum || 0) + 1;
      if (chef.trailAccum >= (this.isAndroid ? 14 : 7)) {
        chef.trailAccum = 0;
        const stDot = this.add.image(chef.x, chef.y + 24, 'p_star').setDisplaySize(13, 13).setTint(0xfde047).setDepth(22);
        this.tweens.add({ targets: stDot, alpha: 0, scale: 0.3, y: chef.y + 14, duration: 360, onComplete: () => stDot.destroy() });
      }
    }
    if (this.blackoutTimer > 0 && Array.isArray(this.blackoutSpotlights)) {
      const idx = this.chefs.indexOf(chef);
      if (idx >= 0 && this.blackoutSpotlights[idx]) {
        this.blackoutSpotlights[idx].setPosition(chef.x, chef.y);
      }
    }
  }

  updateStationsSimulation(dt) {
    const genCookBoost = (this.blackoutTimer > 0 && this.shopMods?.hasBackupGen) ? 1.15 : 1.0;
    for (const st of this.stations) {
      // 故障中的設備暫停烹調／切片（也不會燒焦），並間歇冒出火花提示搶修
      if (st.broken) {
        st.particleAccum += dt;
        if (st.particleAccum >= 0.85) {
          st.particleAccum = 0;
          this.spawnSmoke(st.x, st.y - 6, 0xfacc15, 2);
        }
        continue;
      }
      // ⚡ 自動切片機自動運轉（絕不燒焦！）
      if (st.type === 'slicer' && st.state === 'SLICING') {
        const feverBoost = this.feverTimer > 0 ? 1.15 : 1.0;
        st.progress += dt * (st.cookSpeedMult || 1.0) * feverBoost * genCookBoost;
        st.particleAccum += dt;
        if (st.particleAccum >= 0.32) {
          st.particleAccum = 0;
          window.SFX.slicerTick();
          this.spawnChopParticles(st.x, st.y - 10, window.ITEMS_META[st.item?.id]?.color || 0x38bdf8);
        }
        if (st.progress >= st.cookDuration) {
          st.item = { kind: 'item', id: st.cookTarget };
          st.state = 'CHOPPED_READY';
          st.progress = st.cookDuration;
          window.SFX.chopDone();
          window.AchievementManager?.recordStat('slicerDone', 1);
          this.spawnSparkles(st.x, st.y, 0x38bdf8, 12);
          this.popSprite(st.sprite);
          this.refreshStationVisual(st);
        } else {
          this.updateStationProgressOnly(st);
        }
        continue;
      }
      if (!['stove', 'fryer', 'oven', 'rice_cooker', 'wok', 'steamer'].includes(st.type)) continue;

      if (st.state === 'COOKING') {
        const feverBoost = this.feverTimer > 0 ? 1.15 : 1.0;
        st.progress += dt * (st.cookSpeedMult || 1.0) * feverBoost * genCookBoost;
        st.particleAccum += dt;
        if (st.particleAccum >= (this.isAndroid ? 0.48 : 0.28)) {
          st.particleAccum = 0;
          this.spawnCookingParticles(st);
          if (Math.random() < 0.4) window.SFX.sizzle(st.type);
        }
        if (st.progress >= st.cookDuration) {
          st.item = { kind: 'item', id: st.cookTarget };
          st.state = 'COOKED_READY';
          st.overcookTimer = 0;
          window.SFX.cookReady();
          this.vibrateMobile(18);
          this.spawnSparkles(st.x, st.y, 0xfde047, 14);
          this.popSprite(st.sprite);
          this.refreshStationVisual(st);
        } else {
          this.updateStationProgressOnly(st);
        }
      } else if (st.state === 'COOKED_READY' || st.state === 'OVERCOOKING') {
        st.overcookTimer += dt;
        st.particleAccum += dt;
        const limit = window.GAME_CONSTANTS.OVERCOOK_LIMIT + (st.burnGraceBonus || 0);

        if (st.overcookTimer >= window.GAME_CONSTANTS.OVERCOOK_WARN_AT && st.state !== 'OVERCOOKING') {
          st.state = 'OVERCOOKING';
          this.refreshStationVisual(st);
        }
        if (st.state === 'OVERCOOKING' && st.particleAccum >= (limit - st.overcookTimer < 2.8 ? 0.30 : 0.50)) {
          st.particleAccum = 0;
          window.SFX.overcookWarn();
          this.vibrateMobile(24);
          this.spawnSmoke(st.x, st.y, 0x9ca3af, 3);
        }
        if (st.overcookTimer >= limit) {
          st.state = 'BURNT';
          st.item = { kind: 'burnt' };
          this.burntCount++;
          window.SFX.burnt();
          this.vibrateMobile([40, 30, 60]);
          this.spawnSmoke(st.x, st.y, 0x18181b, 10);
          this.showFloatingToast(st.x, st.y, '🔥 燒焦了！快丟垃圾桶', '#ef4444');
          this.showBannerToast('🔥 糟糕！有鍋具內的食物燒焦了，請拿起來丟進垃圾桶！', 'err');
          this.refreshStationVisual(st);
        } else if (st.state === 'OVERCOOKING') {
          this.updateStationProgressOnly(st);
        }
      } else if (st.state === 'BURNT') {
        st.particleAccum += dt;
        if (st.particleAccum >= 0.55) {
          st.particleAccum = 0;
          this.spawnSmoke(st.x, st.y, 0x27272a, 2);
        }
      }
    }
  }

  updateMatchTimers(dt) {
    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
    }

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    const excitedBgm = this.feverTimer > 0 || (!this.isEndless && this.timeLeft <= 30);
    window.SFX?.setBgmTempoBoost?.(excitedBgm ? 1.12 : 1.0);
    if (!this.isEndless && this.timeLeft <= 30 && !this.rushHourTriggered) {
      this.rushHourTriggered = true;
      window.SFX.feverStart();
      this.showBannerToast('⏰ 最後 30 秒黃金衝刺時段！所有上菜分數額外 +25%！', 'ok');
    }

    if (this.timeLeft <= 0 || (this.isEndless && this.endlessHearts <= 0)) {
      const resultPayload = {
        levelId: this.levelData.id,
        playMode: this.playMode,
        isDaily: this.isDailyChallenge,
        isEndless: this.isEndless,
        endlessWave: this.endlessWave,
        score: this.score,
        coins: this.coins,
        completedOrders: this.completedOrders,
        maxStreak: this.maxStreak,
        burntCount: this.burntCount,
        hazardsCleared: this.hazardsCleared,
        repairsDone: this.repairsDone,
        vipServed: this.vipServed,
        scores: { ...this.scores },
        completedByTeam: { ...this.completedByTeam }
      };
      // 房主即時廣播 MATCH_ENDED 給所有連線隊員，確保全員同秒顯示結算且不斷線！
      if (window.NET.connected && window.NET.isHost) {
        window.NET.broadcastMatchEnded(resultPayload);
      }
      this.finalizeMatch(resultPayload);
      return;
    }

    // 5 秒髒碟回流
    for (let i = this.dirtyReturnTimers.length - 1; i >= 0; i--) {
      this.dirtyReturnTimers[i].delay -= dt;
      if (this.dirtyReturnTimers[i].delay <= 0) {
        const { team } = this.dirtyReturnTimers[i];
        this.dirtyReturnTimers.splice(i, 1);
        const ret = this.stations.find((s) => s.type === 'return' && s.team === team)
          || this.stations.find((s) => s.type === 'return');
        if (ret) {
          ret.dirtyCount++;
          this.refreshStationVisual(ret);
          this.showFloatingToast(ret.x, ret.y, '髒碟送回', '#cbd5e1');
        }
      }
    }

    // 右上角客人訂單倒數（充足時限，超時才離場並換新客人）
    for (let i = this.orders.length - 1; i >= 0; i--) {
      this.orders[i].timeLeft -= dt;
      if (this.orders[i].timeLeft <= 0) {
        const gone = this.orders.splice(i, 1)[0];
        this.streak = 0;
        this.combo = 1;
        window.SFX.serveWrong();
        if (this.isEndless) {
          this.endlessHearts = Math.max(0, this.endlessHearts - 1);
          this.vibrateMobile([35, 25, 35]);
          this.showBannerToast(`💔 客人 #${gone.uid} 等太久離場！剩餘生命 ❤️×${this.endlessHearts}`, 'err');
        } else {
          this.showBannerToast(`😢 客人 #${gone.uid} 等太久離開了，已迎接下一位客人！`, 'warn');
        }
        this.spawnOrder();
      }
    }
    if (this.orders.length < 3 && Math.random() < dt * 0.5) {
      this.spawnOrder();
    }
  }

  finalizeMatch(payload = null) {
    if (this._matchFinalized) return;
    this._matchFinalized = true;
    this.matchActive = false;
    this.timeLeft = 0;
    if (payload) {
      if (typeof payload.score === 'number') this.score = payload.score;
      if (typeof payload.coins === 'number') this.coins = payload.coins;
      if (typeof payload.completedOrders === 'number') this.completedOrders = payload.completedOrders;
      if (typeof payload.maxStreak === 'number') this.maxStreak = payload.maxStreak;
      if (typeof payload.burntCount === 'number') this.burntCount = payload.burntCount;
      if (typeof payload.hazardsCleared === 'number') this.hazardsCleared = payload.hazardsCleared;
      if (typeof payload.vipServed === 'number') this.vipServed = payload.vipServed;
      if (payload.scores) this.scores = payload.scores;
      if (payload.completedByTeam) this.completedByTeam = payload.completedByTeam;
    }
    this.syncHudUI();
    window.SFX?.stopBgm?.();
    window.SFX.roundOver();
    this.saveLevelRecord();
    this.setBlackoutVisual(false);

    // 結算時檢查 2v2 勝場、無盡波次與 12 星總數成就
    if (this.playMode === '2v2') {
      const myTeam = this.localChef ? this.localChef.team : 'red';
      const oppTeam = myTeam === 'red' ? 'blue' : 'red';
      if ((this.scores[myTeam] || 0) > (this.scores[oppTeam] || 0)) {
        if (window.AchievementManager?.unlock('versus_win')) {
          window.NET.broadcastCoopAchievement?.('versus_win');
        }
      }
    }
    if (this.isEndless) {
      window.AchievementManager?.recordStat('maxEndlessWave', this.endlessWave, true);
    }
    window.AchievementManager?.evaluateStats();

    window.LeaderboardManager.recordEntry({
      nickname: window.NET.nickname || '主廚',
      charId: this.localCharId,
      levelId: this.levelData.id,
      playMode: this.playMode,
      isDaily: this.isDailyChallenge,
      wave: this.isEndless ? this.endlessWave : 0,
      score: this.score,
      maxStreak: this.maxStreak,
      vipServed: this.vipServed,
      completedOrders: this.completedOrders
    });

    let dailyBonusGranted = false;
    if (this.isDailyChallenge) {
      const dc = window.DailyChallengeManager.getTodayChallenge();
      if (this.score >= dc.targetScore) {
        dailyBonusGranted = window.DailyChallengeManager.markClearedToday();
      }
    }

    if (window.UIController && window.UIController.showResultModal) {
      window.UIController.showResultModal({
        level: this.levelData,
        playMode: this.playMode,
        isDaily: this.isDailyChallenge,
        isEndless: this.isEndless,
        endlessWave: this.endlessWave,
        dailyBonusGranted,
        score: this.score,
        coins: this.coins,
        totalWallet: window.ShopManager.getCoins(),
        completedOrders: this.completedOrders,
        maxStreak: this.maxStreak,
        burntCount: this.burntCount,
        hazardsCleared: this.hazardsCleared,
        repairsDone: this.repairsDone,
        vipServed: this.vipServed,
        scores: this.scores,
        completedByTeam: this.completedByTeam
      });
    }
  }

  // ==================== 擬真合作型 AI 廚師引擎（100% 遵守真實步驟，絕不作弊！） ====================
  _getRawChainForItem(targetId) {
    // 將目標成品配料回溯成依序所需的實際操作鏈（支援多爐具 cookMap）
    const meta = window.ITEMS_META[targetId];
    if (!meta) return { rawId: targetId, needsChop: false, cookIn: null };
    for (const [id, m] of Object.entries(window.ITEMS_META)) {
      let matchedEquip = null;
      if (m.cookMap) {
        for (const [eq, cfg] of Object.entries(m.cookMap)) {
          if (cfg && cfg.to === targetId) { matchedEquip = eq; break; }
        }
      } else if (m.cookTo === targetId) {
        matchedEquip = m.cookIn;
      }
      if (matchedEquip) {
        for (const [rid, rm] of Object.entries(window.ITEMS_META)) {
          if (rm.chopTo === id) return { rawId: rid, choppedId: id, needsChop: true, sliceable: !!rm.sliceable, cookIn: matchedEquip };
        }
        return { rawId: id, choppedId: null, needsChop: false, sliceable: false, cookIn: matchedEquip };
      }
    }
    for (const [rid, rm] of Object.entries(window.ITEMS_META)) {
      if (rm.chopTo === targetId) return { rawId: rid, choppedId: targetId, needsChop: true, sliceable: !!rm.sliceable, cookIn: null };
    }
    return { rawId: targetId, choppedId: null, needsChop: false, sliceable: false, cookIn: null };
  }

  _aiCanReachStation(ai, st) {
    if (!st) return false;
    return !!this.findBestAdjacentPath(ai, st.gx, st.gy);
  }

  _aiFindNearest(ai, list) {
    let best = null;
    let bestDist = Infinity;
    for (const st of list) {
      if (!this._aiCanReachStation(ai, st)) continue;
      const d = Math.abs(st.x - ai.x) + Math.abs(st.y - ai.y);
      if (d < bestDist) { bestDist = d; best = st; }
    }
    return best;
  }

  _aiCountItemInKitchen(targetId, myStations, teamChefs) {
    let n = 0;
    for (const st of myStations) {
      if (st.item?.kind === 'item' && st.item.id === targetId) n++;
      if (st.item?.kind === 'plate' && st.item.ingredients.includes(targetId)) n++;
      if ((st.state === 'COOKING' || st.state === 'SLICING') && st.cookTarget === targetId) n++;
      if (st.type === 'chop' && st.state === 'RAW_PLACED' && window.ITEMS_META[st.item?.id]?.chopTo === targetId) n++;
    }
    for (const c of teamChefs) {
      if (c.held?.kind === 'item' && c.held.id === targetId) n++;
      if (c.held?.kind === 'plate' && c.held.ingredients.includes(targetId)) n++;
    }
    return n;
  }

  updateAIChef(ai, dt) {
    if (!ai || ai.path.length > 0 || ai.activeAction || ai.pendingBoatDock) return;
    ai.aiThinkAccum += dt;
    if (ai.aiThinkAccum < 0.45) return;
    ai.aiThinkAccum = 0;

    const RL = window.RecipeLogic;
    const myStations = this.playMode === '2v2'
      ? this.stations.filter((s) => s.team === ai.team)
      : this.stations;
    if (!myStations.length) return;

    const teamChefs = this.chefs.filter((c) => this.playMode !== '2v2' || c.team === ai.team);
    const otherTeammates = teamChefs.filter((c) => c.id !== ai.id);
    const isClaimedByTeammate = (st) => otherTeammates.some((o) => o.pendingStation?.idx === st.idx || o.activeAction?.stationIdx === st.idx);
    const serveSt = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'serve'));
    const trashSt = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'trash'));

    // 最高優先：主動搶修我方區域故障停機的廚具！
    const brokenSt = this._aiFindNearest(ai, myStations.filter((s) => s.broken && !isClaimedByTeammate(s)));
    if (brokenSt) { this.commandChefToStation(ai, brokenSt); return; }

    // 🏝️ 兩座孤島專屬 AI 分工邏輯（左島備料放上小船 ／ 右島從小船接料烹調出餐！）
    if (this.levelData.isTwinIslands && this.riverBoats && this.riverBoats.length) {
      const canReachServe = !!serveSt;
      const myRiverBoats = this.riverBoats.filter((b) => {
        if (this.playMode !== '2v2') return true;
        return ai.team === 'red' ? b.col < 9 : b.col > 9;
      });
      // 左島 AI（負責備料切菜 -> 放上空小船送往右島）
      if (!canReachServe) {
        if (ai.held && ai.held.kind === 'item') {
          const hm = window.ITEMS_META[ai.held.id];
          if (hm && !hm.chopTo) {
            // 已經切好／免切，放到附近空船上！
            const emptyBoat = myRiverBoats
              .filter((b) => !b.item && b.y > TILE_PX * 0.6 && b.y < (this.gridH - 1.2) * TILE_PX)
              .sort((a, b) => Math.abs(a.y - ai.y) - Math.abs(b.y - ai.y))[0];
            if (emptyBoat) {
              const bankCol = ai.x < emptyBoat.x ? emptyBoat.col - 1 : emptyBoat.col + 1;
              const targetRow = Phaser.Math.Clamp(Math.floor((emptyBoat.y + 42) / TILE_PX), 1, this.gridH - 2);
              const cx = Math.floor(ai.x / TILE_PX), cy = Math.floor(ai.y / TILE_PX);
              if (cx === bankCol && Math.abs(cy - targetRow) <= 1) {
                if (!this.tryTransferAtRiverbank(ai, emptyBoat.id, emptyBoat.col)) {
                  ai.pendingBoatDock = { riverCol: emptyBoat.col, preferredBoatId: emptyBoat.id, waitTimer: 2.5 };
                }
                return;
              }
              const path = this.findPathAStar(cx, cy, bankCol, targetRow, ai.team);
              if (path) { ai.path = path; ai.pendingBoatDock = { riverCol: emptyBoat.col, preferredBoatId: emptyBoat.id, waitTimer: 2.5 }; return; }
            }
            return;
          }
        }
      } else {
        // 右島 AI（如果空手，優先從經過的小船接起右島烹調／組裝需要的食材！）
        if (!ai.held) {
          const loadedBoat = myRiverBoats
            .filter((b) => b.item && b.y > TILE_PX * 0.4 && b.y < (this.gridH - 0.8) * TILE_PX)
            .sort((a, b) => Math.abs(a.y - ai.y) - Math.abs(b.y - ai.y))[0];
          if (loadedBoat) {
            const bankCol = ai.x < loadedBoat.x ? loadedBoat.col - 1 : loadedBoat.col + 1;
            const targetRow = Phaser.Math.Clamp(Math.floor((loadedBoat.y + 42) / TILE_PX), 1, this.gridH - 2);
            const cx = Math.floor(ai.x / TILE_PX), cy = Math.floor(ai.y / TILE_PX);
            if (cx === bankCol && Math.abs(cy - targetRow) <= 1) {
              if (!this.tryTransferAtRiverbank(ai, loadedBoat.id, loadedBoat.col)) {
                ai.pendingBoatDock = { riverCol: loadedBoat.col, preferredBoatId: loadedBoat.id, waitTimer: 2.5 };
              }
              return;
            }
            const path = this.findPathAStar(cx, cy, bankCol, targetRow, ai.team);
            if (path) { ai.path = path; ai.pendingBoatDock = { riverCol: loadedBoat.col, preferredBoatId: loadedBoat.id, waitTimer: 2.5 }; return; }
          }
        }
      }
    }
    const emptyCounters = myStations.filter((s) => s.type === 'counter' && !s.item && !isClaimedByTeammate(s));

    // ===== A. 手上有東西時的真實逐步處理邏輯 =====
    if (ai.held) {
      const h = ai.held;

      // A1. 焦黑食物 -> 立刻丟垃圾桶
      if (h.kind === 'burnt') {
        if (trashSt) this.commandChefToStation(ai, trashSt);
        return;
      }

      // A2. 髒碟 -> 拿去空洗碗槽清洗
      if (h.kind === 'dirty_plate') {
        const sink = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'sink' && s.state === 'EMPTY'));
        if (sink) { this.commandChefToStation(ai, sink); return; }
      }

      // A3. 碟子：若已完成且符合任一客人訂單 -> 立刻送上出菜口！
      if (h.kind === 'plate') {
        const done = RL.matchCompletedRecipe(h, this.levelData);
        if (done && this.orders.some((o) => o.recipeId === done.id) && serveSt) {
          this.commandChefToStation(ai, serveSt);
          return;
        }
        // 尋找可以直接裝進這個碟子的熟食／已切配料（爐具、砧板、切片機、工作台）
        const addSource = this._aiFindNearest(ai, myStations.filter((s) => {
          if (isClaimedByTeammate(s)) return false;
          if (['stove', 'fryer', 'oven', 'rice_cooker', 'wok', 'steamer'].includes(s.type) && ['COOKED_READY', 'OVERCOOKING'].includes(s.state)) {
            return RL.canAddToPlate(h, s.item, this.levelData);
          }
          if ((s.type === 'chop' || s.type === 'slicer') && s.state === 'CHOPPED_READY' && window.ITEMS_META[s.item?.id]?.noCookPlatable) {
            return RL.canAddToPlate(h, s.item, this.levelData);
          }
          if (s.type === 'counter' && s.item?.kind === 'item') {
            return RL.canAddToPlate(h, s.item, this.levelData);
          }
          return false;
        }));
        if (addSource) { this.commandChefToStation(ai, addSource); return; }

        // 沒東西立刻可裝 -> 把碟子放到空工作台，空出手來繼續備料！
        const cEmpty = this._aiFindNearest(ai, emptyCounters);
        if (cEmpty) { this.commandChefToStation(ai, cEmpty); return; }
        return;
      }

      // A4. 生薄餅 -> 齊全就入焗爐，未齊就放工作台等加料
      if (h.kind === 'raw_pizza') {
        if (RL.resolveRawPizzaOutput(h)) {
          const oven = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'oven' && s.state === 'EMPTY'));
          if (oven) { this.commandChefToStation(ai, oven); return; }
        }
        const cEmpty = this._aiFindNearest(ai, emptyCounters);
        if (cEmpty) { this.commandChefToStation(ai, cEmpty); return; }
        return;
      }

      // A5. 生點心 -> 放入空竹蒸籠！
      if (h.kind === 'raw_dimsum') {
        const steamer = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'steamer' && s.state === 'EMPTY'));
        if (steamer) { this.commandChefToStation(ai, steamer); return; }
        const cEmpty = this._aiFindNearest(ai, emptyCounters);
        if (cEmpty) { this.commandChefToStation(ai, cEmpty); return; }
        return;
      }

      // A6. 單一食材：判斷要切、要進切片機、要下鍋、要組薄餅/點心，還是裝碟！
      if (h.kind === 'item') {
        const meta = window.ITEMS_META[h.id];
        // 需要切菜：優先放空切片機（若可切片），否則放空砧板
        if (meta?.chopTo) {
          if (meta.sliceable) {
            const slicer = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'slicer' && s.state === 'EMPTY' && !isClaimedByTeammate(s)));
            if (slicer) { this.commandChefToStation(ai, slicer); return; }
          }
          const board = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'chop' && s.state === 'EMPTY' && !isClaimedByTeammate(s)));
          if (board) { this.commandChefToStation(ai, board); return; }
        }

        // 需要下鍋（平底鍋 / 炸爐 / 電飯煲 / 大火鑊）
        if (meta?.cookIn) {
          // 特例：第 4 關的去殼蝦仁若要包燒賣，先檢查是否有點心皮在工作台等著包！
          if (this.levelData.id === 'level4' && h.id === 'shrimp_peeled') {
            const dsTarget = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'counter' && s.item && RL.tryCombineRawDimsum(s.item, h)));
            if (dsTarget) { this.commandChefToStation(ai, dsTarget); return; }
          } else {
            const app = this._aiFindNearest(ai, myStations.filter((s) => s.type === meta.cookIn && s.state === 'EMPTY' && !isClaimedByTeammate(s)));
            if (app) { this.commandChefToStation(ai, app); return; }
          }
        }

        // 第 3 關生薄餅組裝 / 第 4 關生點心組裝
        const pizzaCounter = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'counter' && s.item && RL.tryCombineRawPizza(s.item, h)));
        if (pizzaCounter) { this.commandChefToStation(ai, pizzaCounter); return; }

        const dimsumCounter = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'counter' && s.item && RL.tryCombineRawDimsum(s.item, h)));
        if (dimsumCounter) { this.commandChefToStation(ai, dimsumCounter); return; }

        // 若可以裝進工作台上的碟子 -> 直接裝盤！
        if (meta?.platable) {
          const plateCounter = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'counter' && s.item?.kind === 'plate' && RL.canAddToPlate(s.item, h, this.levelData)));
          if (plateCounter) { this.commandChefToStation(ai, plateCounter); return; }
        }

        // 暫無空設備或碟子 -> 先整齊放上空工作台（讓自己或人類隊友接手！）
        const cEmpty = this._aiFindNearest(ai, emptyCounters);
        if (cEmpty) { this.commandChefToStation(ai, cEmpty); return; }
        if (trashSt) this.commandChefToStation(ai, trashSt);
        return;
      }
      return;
    }

    // ===== B. 空手時的合作決策（像真人搭檔一樣分工！） =====

    // B1. 搶救快燒焦或已煮熟的鍋具／焗爐／蒸籠！
    const urgentCooker = this._aiFindNearest(ai, myStations.filter((s) =>
      ['stove', 'fryer', 'oven', 'rice_cooker', 'wok', 'steamer'].includes(s.type)
      && ['OVERCOOKING', 'COOKED_READY', 'BURNT'].includes(s.state)
      && !isClaimedByTeammate(s)
    ));
    if (urgentCooker) { this.commandChefToStation(ai, urgentCooker); return; }

    // B2. 主動幫忙趕老鼠或清積水！
    const haz = this.hazards.find((h) => {
      if (h.telegraphing) return false;
      if (this.playMode === '2v2') {
        if (ai.team === 'red' && h.gx >= 9) return false;
        if (ai.team === 'blue' && h.gx <= 9) return false;
      }
      return true;
    });
    if (haz) {
      const nav = this.findBestAdjacentPath(ai, haz.gx, haz.gy);
      if (nav) {
        if (nav.adjacent) this.interactWithHazard(ai, haz);
        else { ai.path = nav.path; ai.pendingHazard = haz; }
        return;
      }
    }

    // B3. 若工作台上已有「組裝完成且符合訂單的碟子」 -> 立刻拿去出菜！
    const readyDishCounter = this._aiFindNearest(ai, myStations.filter((s) => {
      if (s.type !== 'counter' || s.item?.kind !== 'plate' || isClaimedByTeammate(s)) return false;
      const done = RL.matchCompletedRecipe(s.item, this.levelData);
      return done && this.orders.some((o) => o.recipeId === done.id);
    }));
    if (readyDishCounter) { this.commandChefToStation(ai, readyDishCounter); return; }

    // B4. 若有未洗完的洗碗槽 -> 接手洗淨；若碟子剩 <= 1 且有髒碟 -> 去收髒碟洗碗！
    const washingSink = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'sink' && s.state === 'WASHING' && !s.washingBy));
    if (washingSink) { this.commandChefToStation(ai, washingSink); return; }
    const totalCleanPlates = myStations.filter((s) => s.type === 'plates').reduce((a, b) => a + b.plateCount, 0);
    if (totalCleanPlates <= 1) {
      const ret = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'return' && s.dirtyCount > 0 && !isClaimedByTeammate(s)));
      if (ret) { this.commandChefToStation(ai, ret); return; }
    }

    // B5. 幫忙切完砧板上的生食材（真切 1.6 秒！）
    const rawBoard = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'chop' && s.state === 'RAW_PLACED' && !s.choppingBy && !isClaimedByTeammate(s)));
    if (rawBoard) { this.commandChefToStation(ai, rawBoard); return; }

    // B6. 若工作台上有已組裝好的生薄餅／生點心 -> 拿起來入焗爐／竹蒸籠！
    const readyRawSpecial = this._aiFindNearest(ai, myStations.filter((s) => {
      if (s.type !== 'counter' || !s.item || isClaimedByTeammate(s)) return false;
      if (s.item.kind === 'raw_pizza' && RL.resolveRawPizzaOutput(s.item)) {
        return myStations.some((o) => o.type === 'oven' && o.state === 'EMPTY');
      }
      if (s.item.kind === 'raw_dimsum' && RL.resolveRawDimsumOutput(s.item)) {
        return myStations.some((o) => o.type === 'steamer' && o.state === 'EMPTY');
      }
      return false;
    }));
    if (readyRawSpecial) { this.commandChefToStation(ai, readyRawSpecial); return; }

    // B7. 從砧板或自動切片機拿走已切好的食材（去下鍋、組合或裝碟）
    const readyChop = this._aiFindNearest(ai, myStations.filter((s) =>
      (s.type === 'chop' || s.type === 'slicer') && s.state === 'CHOPPED_READY' && !isClaimedByTeammate(s)
    ));
    if (readyChop) { this.commandChefToStation(ai, readyChop); return; }

    // B8. 檢查檯面上是否有「已備好可裝碟食材」，若檯面尚無相容碟子 -> 去拿一隻乾淨碟來裝盤！
    const waitingPlatable = myStations.find((s) => s.type === 'counter' && s.item?.kind === 'item' && window.ITEMS_META[s.item.id]?.platable);
    const hasOpenPlate = myStations.some((s) => s.type === 'counter' && s.item?.kind === 'plate');
    if (waitingPlatable && !hasOpenPlate) {
      const rack = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'plates' && s.plateCount > 0));
      if (rack) { this.commandChefToStation(ai, rack); return; }
    }
    // 若檯面上已有碟子且另一處工作台有相容食材 -> 拿該食材去合進碟子！
    if (hasOpenPlate) {
      const targetPlateSt = myStations.find((s) => s.type === 'counter' && s.item?.kind === 'plate');
      const looseIng = this._aiFindNearest(ai, myStations.filter((s) =>
        s.type === 'counter' && s.item?.kind === 'item' && !isClaimedByTeammate(s) && RL.canAddToPlate(targetPlateSt.item, s.item, this.levelData)
      ));
      if (looseIng) { this.commandChefToStation(ai, looseIng); return; }
    }

    // B9. 根據目前客人訂單，挑選最欠缺的「原始食材箱」開始真實備料（與人類隊友錯開！）
    if (!this.orders.length) return;
    // 若同隊有多位廚師，AI 優先協助第 1 張訂單缺少的材料，若第 1 張已在處理則備第 2 張！
    const aiRank = teamChefs.findIndex((c) => c.id === ai.id);
    const orderedCandidates = this.orders.length > 1 && aiRank % 2 === 1
      ? [this.orders[1], this.orders[0], ...this.orders.slice(2)]
      : this.orders;

    for (const ord of orderedCandidates) {
      const rec = this.levelData.recipes.find((r) => r.id === ord.recipeId);
      if (!rec) continue;
      // 決定這張食譜需要準備的清單（薄餅/點心用 rawParts，其餘用 ingredients）
      const neededList = rec.rawParts ? rec.rawParts : rec.ingredients;
      for (const reqItemId of neededList) {
        if (this._aiCountItemInKitchen(reqItemId, myStations, teamChefs) > 0) continue;
        // 檢查對應的原始食材是否已經在備料途中
        const chain = this._getRawChainForItem(reqItemId);
        if (chain.choppedId && this._aiCountItemInKitchen(chain.choppedId, myStations, teamChefs) > 0) continue;
        if (this._aiCountItemInKitchen(chain.rawId, myStations, teamChefs) > 0) continue;

        const crate = this._aiFindNearest(ai, myStations.filter((s) => s.type === 'crate' && s.crateItem === chain.rawId));
        if (crate) {
          this.commandChefToStation(ai, crate);
          return;
        }
      }
    }
  }

  commandChefToStation(chef, st) {
    const nav = this.findBestAdjacentPath(chef, st.gx, st.gy);
    if (!nav) return;
    if (nav.adjacent) {
      this.faceToward(chef, st.gx, st.gy);
      this.triggerStationInteract(chef, st);
    } else {
      chef.path = nav.path;
      chef.pendingStation = st;
    }
  }

  // ==================== 視覺渲染、防裁切中文提示與粒子 ====================
  showActionError(x, y, msg) {
    window.SFX.serveWrong();
    this.showFloatingToast(x, y, `⚠️ ${msg}`, '#fca5a5');
    this.showBannerToast(`⚠️ ${msg}`, 'err');
  }

  showBannerToast(msg, kind = 'info') {
    if (window.UIController && window.UIController.showToastBanner) {
      window.UIController.showToastBanner(msg, kind);
    }
  }

  // 智慧防邊界裁切浮動文字（頂排平底鍋與出菜口自動往下彈出，絕不會被畫面上緣截斷！）
  showFloatingToast(x, y, msg, color = '#fffbeb') {
    const worldW = this.gridW * TILE_PX;
    const isTopEdge = y < 115;
    const safeX = Phaser.Math.Clamp(x, 165, worldW - 165);
    const startY = isTopEdge ? y + 54 : y - 42;
    const endY = isTopEdge ? startY + 28 : startY - 36;

    const txt = this.add.text(safeX, startY, msg, {
      fontFamily: '"Noto Sans TC", sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color,
      backgroundColor: 'rgba(15, 10, 24, 0.86)',
      padding: { x: 10, y: 4 },
      stroke: '#0d0814',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(85);

    this.tweens.add({
      targets: txt,
      y: endY,
      alpha: 0,
      delay: 750,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy()
    });
  }

  // ⚡ Android 60FPS 關鍵優化：進行中僅更新進度條寬度與顏色，零精靈重建、零 WebGL 文字貼圖重傳！
  updateStationProgressOnly(st) {
    if (!st || !st.barBg || !st.barFill) return;
    if (st.broken) {
      const pct = Math.min(1, (st.repairProgress || 0) / window.GAME_CONSTANTS.REPAIR_DURATION);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0xf97316).setSize(68 * pct, 8);
      return;
    }
    if (st.state === 'RAW_PLACED' && st.progress > 0) {
      const pct = Math.min(1, st.progress / window.GAME_CONSTANTS.CHOP_DURATION);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x34d399).setSize(68 * pct, 8);
    } else if (st.state === 'SLICING') {
      const pct = Math.min(1, st.progress / (st.cookDuration || 2.0));
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x38bdf8).setSize(68 * pct, 8);
    } else if (st.state === 'COOKING') {
      const pct = Math.min(1, st.progress / (st.cookDuration || 4.0));
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x22c55e).setSize(68 * pct, 8);
    } else if (st.state === 'WASHING') {
      const pct = Math.min(1, st.progress / window.GAME_CONSTANTS.WASH_DURATION);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x38bdf8).setSize(68 * pct, 8);
    } else if (st.state === 'OVERCOOKING') {
      const lim = window.GAME_CONSTANTS.OVERCOOK_LIMIT + (st.burnGraceBonus || 0);
      const warnPct = Math.min(1, st.overcookTimer / lim);
      const flash = Math.floor(performance.now() / 220) % 2 === 0;
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(flash ? 0xef4444 : 0xfca5a5).setSize(68 * warnPct, 8);
    }
  }

  refreshStationVisual(st) {
    st.itemSprites.forEach((o) => o.destroy());
    st.itemSprites = [];

    const RL = window.RecipeLogic;
    if (st.item) {
      const mainKey = RL.getItemSpriteKey(st.item, this.levelData);
      if (mainKey && this.textures.exists(mainKey)) {
        const sp = this.add.image(st.x, st.y - 10, mainKey).setDisplaySize(56, 56).setDepth(16);
        st.itemSprites.push(sp);
      }
      if (st.item.kind === 'plate' && st.item.ingredients.length > 0 && !RL.matchCompletedRecipe(st.item, this.levelData)) {
        st.item.ingredients.forEach((ingId, idx) => {
          const meta = window.ITEMS_META[ingId];
          if (meta && this.textures.exists(meta.sprite)) {
            const ox = (idx - (st.item.ingredients.length - 1) / 2) * 16;
            const mini = this.add.image(st.x + ox, st.y - 16 - idx * 3, meta.sprite).setDisplaySize(34, 34).setDepth(17 + idx);
            st.itemSprites.push(mini);
          }
        });
      }
    }

    if (st.type === 'plates') {
      st.badgeText.setText(`碟 ×${st.plateCount}`).setVisible(true);
    } else if (st.type === 'return') {
      if (st.dirtyCount > 0) {
        const dirtyImg = this.add.image(st.x, st.y - 10, 'item_plate_dirty').setDisplaySize(54, 54).setDepth(16);
        st.itemSprites.push(dirtyImg);
        st.badgeText.setText(`髒碟 ×${st.dirtyCount}`).setVisible(true);
      } else {
        st.badgeText.setVisible(false);
      }
    } else {
      const badges = RL.getBadges(st.item);
      if (badges.length > 0) st.badgeText.setText(badges.join('+')).setVisible(true);
      else st.badgeText.setVisible(false);
    }

    st.barBg.setVisible(false);
    st.barFill.setVisible(false);
    st.stateIcon.setVisible(false);

    if (st.broken) {
      const pct = Math.min(1, (st.repairProgress || 0) / window.GAME_CONSTANTS.REPAIR_DURATION);
      st.stateIcon.setText('⚡🔧 故障!').setColor('#fb923c').setVisible(true);
      if (pct > 0) {
        st.barBg.setVisible(true);
        st.barFill.setVisible(true).setFillStyle(0xf97316).setSize(68 * pct, 8);
      }
      return;
    }

    if (st.state === 'RAW_PLACED' && st.progress > 0) {
      const pct = Math.min(1, st.progress / window.GAME_CONSTANTS.CHOP_DURATION);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x34d399).setSize(68 * pct, 8);
    } else if (st.state === 'SLICING') {
      const pct = Math.min(1, st.progress / st.cookDuration);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x38bdf8).setSize(68 * pct, 8);
    } else if (st.state === 'CHOPPED_READY') {
      st.stateIcon.setText(st.type === 'slicer' ? '⚡ 切好' : '✓ 切好').setColor(st.type === 'slicer' ? '#7dd3fc' : '#86efac').setVisible(true);
    } else if (st.state === 'COOKING') {
      const pct = Math.min(1, st.progress / st.cookDuration);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x22c55e).setSize(68 * pct, 8);
    } else if (st.state === 'COOKED_READY') {
      st.stateIcon.setText('✨ 煮熟!').setColor('#fde047').setVisible(true);
    } else if (st.state === 'OVERCOOKING') {
      const lim = window.GAME_CONSTANTS.OVERCOOK_LIMIT + (st.burnGraceBonus || 0);
      const warnPct = Math.min(1, st.overcookTimer / lim);
      const flash = Math.floor(performance.now() / 160) % 2 === 0;
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(flash ? 0xef4444 : 0xfca5a5).setSize(68 * warnPct, 8);
      st.stateIcon.setText('⚠️ 快焦了!').setColor(flash ? '#f87171' : '#fef08a').setVisible(true);
    } else if (st.state === 'BURNT') {
      st.stateIcon.setText('💀 燒焦').setColor('#f87171').setVisible(true);
    } else if (st.state === 'WASHING') {
      const pct = Math.min(1, st.progress / window.GAME_CONSTANTS.WASH_DURATION);
      st.barBg.setVisible(true);
      st.barFill.setVisible(true).setFillStyle(0x38bdf8).setSize(68 * pct, 8);
    }
  }

  renderChefHeld(chef) {
    chef.heldContainer.removeAll(true);
    if (!chef.held) return;
    const RL = window.RecipeLogic;
    const key = RL.getItemSpriteKey(chef.held, this.levelData);
    if (key && this.textures.exists(key)) {
      chef.heldContainer.add(this.add.image(0, 0, key).setDisplaySize(50, 50));
    }
    if (chef.held.kind === 'plate' && chef.held.ingredients.length > 0 && !RL.matchCompletedRecipe(chef.held, this.levelData)) {
      chef.held.ingredients.forEach((ingId, idx) => {
        const meta = window.ITEMS_META[ingId];
        if (meta && this.textures.exists(meta.sprite)) {
          const ox = (idx - (chef.held.ingredients.length - 1) / 2) * 14;
          chef.heldContainer.add(this.add.image(ox, -6 - idx * 3, meta.sprite).setDisplaySize(30, 30));
        }
      });
    }
  }

  drawCircularProgress(gfx, cx, cy, r, pct, color) {
    gfx.fillStyle(0x0f0a18, 0.88);
    gfx.fillCircle(cx, cy, r + 3);
    gfx.lineStyle(4, 0x334155, 0.85);
    gfx.strokeCircle(cx, cy, r);
    gfx.lineStyle(5, color, 1);
    gfx.beginPath();
    gfx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct, false);
    gfx.strokePath();
  }

  selectStationHighlight(st) {
    this.selectedStation = st;
    this.highlightGfx.clear();
    this.highlightGfx.lineStyle(4, 0xfde047, 0.95);
    this.highlightGfx.strokeRoundedRect(st.x - TILE_PX / 2 + 3, st.y - TILE_PX / 2 + 3, TILE_PX - 6, TILE_PX - 6, 10);
    this.updateSelectedBubble();
  }

  clearStationHighlight() {
    this.selectedStation = null;
    this.highlightGfx?.clear();
    this.statusBubbleContainer?.setVisible(false);
  }

  updateSelectedBubble() {
    if (!this.selectedStation || !this.statusBubbleContainer) return;
    const st = this.selectedStation;
    const eqNames = { stove: '平底鍋', fryer: '炸爐', oven: '柴火焗爐', rice_cooker: '電飯煲', wok: '大火鑊', steamer: '竹蒸籠' };
    let label = '';
    if (st.broken) label = `⚡ 設備故障停機！點擊搶修 ${(st.repairProgress || 0).toFixed(1)}s / ${window.GAME_CONSTANTS.REPAIR_DURATION}s`;
    else if (st.type === 'crate') label = `食材箱：${window.ITEMS_META[st.crateItem]?.name || ''}`;
    else if (st.type === 'chop') {
      label = st.state === 'EMPTY' ? `砧板（手切 ${window.GAME_CONSTANTS.CHOP_DURATION}s）`
        : st.state === 'RAW_PLACED' ? `切菜 ${st.progress.toFixed(1)}s / ${window.GAME_CONSTANTS.CHOP_DURATION}s` : '切好完成！點擊拿取';
    } else if (st.type === 'slicer') {
      label = st.state === 'EMPTY' ? '⚡ 自動切片機（放入自動切 2s）'
        : st.state === 'SLICING' ? `⚡ 自動切片 ${st.progress.toFixed(1)}s / ${st.cookDuration}s` : '⚡ 切片完成！點擊拿取';
    } else if (eqNames[st.type]) {
      const nm = eqNames[st.type];
      if (st.state === 'EMPTY') label = `${nm}（空閒）`;
      else if (st.state === 'COOKING') label = `${nm}烹調 ${st.progress.toFixed(1)}s/${st.cookDuration}s`;
      else if (st.state === 'COOKED_READY') label = `✨ ${nm}煮熟了！快拿取`;
      else if (st.state === 'OVERCOOKING') label = `⚠️ 快焦了！請立即拿走`;
      else label = '💀 已燒焦，請丟垃圾桶';
    } else if (st.type === 'plates') label = `碟子架（剩 ${st.plateCount} 隻）`;
    else if (st.type === 'sink') label = st.state === 'WASHING' ? `洗碗中 ${st.progress.toFixed(1)}s / 2.0s` : '洗碗槽（洗髒碟 2s）';
    else if (st.type === 'serve') label = '出菜口（提交完成料理）';
    else if (st.type === 'return') label = `髒碟回收口（${st.dirtyCount} 隻）`;
    else if (st.type === 'trash') label = '垃圾桶';
    else if (st.type === 'counter') label = st.item ? window.RecipeLogic.getItemLabel(st.item, this.levelData) : '組合工作台';

    if (!label) {
      this._lastBubbleKey = '';
      this.statusBubbleContainer.setVisible(false);
      return;
    }

    const bKey = `${st.idx}|${label}`;
    if (bKey === this._lastBubbleKey) return;
    this._lastBubbleKey = bKey;

    this.statusBubbleTxt.setText(label);
    const bw = Math.max(120, this.statusBubbleTxt.width + 24);
    const bh = 34;
    this.statusBubbleBg.clear();
    this.statusBubbleBg.fillStyle(0x160f24, 0.94);
    this.statusBubbleBg.lineStyle(2, 0xf4b41b, 0.95);
    this.statusBubbleBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    this.statusBubbleBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);

    const bx = Phaser.Math.Clamp(st.x, bw / 2 + 12, this.gridW * TILE_PX - bw / 2 - 12);
    const by = st.gy === 0 ? st.y + 66 : st.y - 68;
    this.statusBubbleContainer.setPosition(bx, by).setVisible(true);
  }

  drawPathDots(path) {
    this.clearPathDots();
    if (!path || !path.length) return;
    path.forEach((node, idx) => {
      this.pathDots.push(
        this.add.circle(node.gx * TILE_PX + 48, node.gy * TILE_PX + 48, idx === path.length - 1 ? 8 : 5, 0xfde047, 0.72).setDepth(18)
      );
    });
  }

  clearPathDots() {
    this.pathDots.forEach((d) => d.destroy());
    this.pathDots = [];
  }

  spawnTapRipple(x, y) {
    const rip = this.add.image(x, y, 'tap_ripple').setDisplaySize(26, 26).setAlpha(0.95).setDepth(50);
    this.tweens.add({ targets: rip, displayWidth: 96, displayHeight: 96, alpha: 0, duration: 320, ease: 'Cubic.easeOut', onComplete: () => rip.destroy() });
  }

  popSprite(sp) {
    if (!sp) return;
    this.tweens.add({ targets: sp, scaleX: sp.scaleX * 1.12, scaleY: sp.scaleY * 0.92, duration: 85, yoyo: true });
  }

  spawnChopParticles(x, y, tint) {
    const slash = this.add.image(x, y, 'p_slash').setDisplaySize(54, 54).setAngle(Phaser.Math.Between(-35, 35)).setDepth(52);
    this.tweens.add({ targets: slash, alpha: 0, scale: 1.35, duration: 150, onComplete: () => slash.destroy() });
    const cnt = this.isAndroid ? 3 : 6;
    for (let i = 0; i < cnt; i++) {
      const p = this.add.image(x, y, 'p_circle').setDisplaySize(10, 10).setTint(tint).setDepth(51);
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(18, 44);
      this.tweens.add({ targets: p, x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist - 10, alpha: 0, scale: 0.3, duration: 340, onComplete: () => p.destroy() });
    }
  }

  spawnCookingParticles(st) {
    const col = st.type === 'fryer' ? 0xfde047 : st.type === 'wok' ? 0xfb923c : 0xf1f5f9;
    const cnt = this.isAndroid ? 1 : 3;
    for (let i = 0; i < cnt; i++) {
      const px = st.x + Phaser.Math.Between(-20, 20);
      const py = st.y - 8;
      const p = this.add.image(px, py, 'p_circle').setDisplaySize(14, 14).setTint(col).setAlpha(0.85).setDepth(40);
      this.tweens.add({ targets: p, y: py - Phaser.Math.Between(28, 48), x: px + Phaser.Math.Between(-12, 12), alpha: 0, scale: 1.4, duration: 540, onComplete: () => p.destroy() });
    }
  }

  spawnSmoke(x, y, tint, count = 4) {
    const cnt = this.isAndroid ? Math.max(1, Math.ceil(count * 0.45)) : count;
    for (let i = 0; i < cnt; i++) {
      const p = this.add.image(x + Phaser.Math.Between(-16, 16), y, 'p_circle').setDisplaySize(22, 22).setTint(tint).setAlpha(0.82).setDepth(45);
      this.tweens.add({ targets: p, y: y - Phaser.Math.Between(36, 64), scale: 1.8, alpha: 0, duration: 720, onComplete: () => p.destroy() });
    }
  }

  spawnSparkles(x, y, tint, count = 10) {
    const cnt = this.isAndroid ? Math.max(3, Math.ceil(count * 0.45)) : count;
    for (let i = 0; i < cnt; i++) {
      const p = this.add.image(x, y, 'p_star').setDisplaySize(16, 16).setTint(tint).setDepth(55);
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(24, 62);
      this.tweens.add({ targets: p, x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist, angle: 180, alpha: 0, duration: 520, onComplete: () => p.destroy() });
    }
  }

  spawnServeCelebration(x, y) {
    const colors = [0xfde047, 0xf43f5e, 0x38bdf8, 0x34d399, 0xf97316];
    const cnt = this.isAndroid ? 8 : 20;
    for (let i = 0; i < cnt; i++) {
      const isStar = i % 3 === 0;
      const p = this.add.image(x, y, isStar ? 'p_star' : 'p_confetti')
        .setDisplaySize(isStar ? 20 : 14, isStar ? 20 : 8).setTint(colors[i % colors.length]).setDepth(60);
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(45, 115);
      this.tweens.add({ targets: p, x: x + Math.cos(ang) * dist, y: y + Math.sin(ang) * dist + 28, angle: Phaser.Math.Between(-360, 360), alpha: 0, duration: 920, onComplete: () => p.destroy() });
    }
  }

  // ==================== 多人連線同步 ====================
  resolveRemoteChef(playerId, teamHint = null) {
    if (!playerId || playerId === window.NET.playerId) return null;
    let rc = this.remoteChefs.get(playerId);
    if (rc) return rc;

    // 兜底 1：該玩家已在場景中（例如剛從 AI 接回或 Presence 延遲）
    rc = this.chefs.find((c) => c.id === playerId);
    if (rc) {
      rc.isAI = false;
      rc.path = [];
      rc.pendingStation = null;
      rc.pendingBoat = null;
      rc.pendingBoatDock = null;
      this.takenOverIds.delete(playerId);
      this.aiChefs = this.aiChefs.filter((c) => c.id !== playerId);
      this.remoteChefs.set(playerId, rc);
      return rc;
    }

    // 兜底 2：房主開局瞬間 Presence 尚未同步，曾先補了一隻 AI 夥伴 -> 立刻把該座位綁給這位真人玩家！
    const aiSlot = this.aiChefs.find((c) => !teamHint || this.playMode !== '2v2' || c.team === teamHint) || this.aiChefs[0];
    if (aiSlot) {
      aiSlot.id = playerId;
      aiSlot.isAI = false;
      aiSlot.path = [];
      aiSlot.pendingStation = null;
      aiSlot.pendingBoat = null;
      aiSlot.pendingBoatDock = null;
      this.takenOverIds.delete(playerId);
      const rosterInfo = window.NET.roster && window.NET.roster[playerId];
      if (rosterInfo && rosterInfo.nickname) {
        aiSlot.nickname = rosterInfo.nickname;
        if (aiSlot.nameTag) aiSlot.nameTag.setText(rosterInfo.nickname);
      }
      this.aiChefs = this.aiChefs.filter((c) => c !== aiSlot);
      this.remoteChefs.set(playerId, aiSlot);
      this.humanSeatIds.add(playerId);
      return aiSlot;
    }

    // 兜底 3：若有已不在名單上的幽靈遠端席位，改綁給目前發送操作的真人隊友！
    for (const [oldId, cand] of this.remoteChefs.entries()) {
      if (oldId !== window.NET.playerId && (!window.NET.roster || !window.NET.roster[oldId])) {
        this.remoteChefs.delete(oldId);
        cand.id = playerId;
        cand.isAI = false;
        cand.path = [];
        cand.pendingStation = null;
        this.remoteChefs.set(playerId, cand);
        this.humanSeatIds.add(playerId);
        return cand;
      }
    }
    return null;
  }

  onRemoteMoveTarget(payload) {
    const rc = this.resolveRemoteChef(payload.playerId, payload.team);
    if (!rc) return;
    // 重要：絕不在此用 MOVE_TARGET 覆寫 rc.held！房主對所有廚師手持物擁有唯一權威，避免過期移動封包把剛拿的食物洗成空手！
    if (payload.targetTileX !== undefined && payload.targetTileY !== undefined) {
      const p = this.findPathAStar(Math.floor(rc.x / TILE_PX), Math.floor(rc.y / TILE_PX), payload.targetTileX, payload.targetTileY, rc.team);
      if (p) {
        if (p.length > 0) this.interruptChefAction(rc);
        rc.path = p;
      }
    }
  }

  handleHostStationRequest(payload) {
    if (!payload) return;
    const st = this.stations[payload.stationIdx];
    const rc = this.resolveRemoteChef(payload.playerId, payload.team);
    if (!st || !rc) return;

    const seq = Number(payload.reqSeq) || 0;
    if (seq > 0) {
      const lastDone = this.handledReqByPlayer[payload.playerId] || 0;
      if (seq <= lastDone) {
        this.broadcastAuthoritativeState();
        return;
      }
      this.handledReqByPlayer[payload.playerId] = seq;
      this.ackSeqByPlayer[payload.playerId] = Math.max(this.ackSeqByPlayer[payload.playerId] || 0, seq);
    }

    // 冪等處理食材箱拿取／放回，徹底防止任何重複封包把剛拿的食物放回箱子消失！
    let changed = false;
    if (st.type === 'crate' && payload.actionKind === 'crate_pickup') {
      if (!rc.held) {
        rc.held = { kind: 'item', id: st.crateItem };
        this.popSprite(st.sprite);
        changed = true;
      } else if (rc.held.kind === 'item' && rc.held.id === st.crateItem) {
        changed = false; // 已持有該食材，保持不動！
      }
    } else if (st.type === 'crate' && payload.actionKind === 'crate_return') {
      if (rc.held && rc.held.kind === 'item' && rc.held.id === st.crateItem) {
        rc.held = null;
        this.popSprite(st.sprite);
        changed = true;
      }
    } else {
      changed = this.resolveStationInteraction(rc, st);
    }

    if (changed) {
      this.refreshStationVisual(st);
      this.renderChefHeld(rc);
    }
    // 無論成功或駁回皆立即廣播權威狀態與 ackSeq，讓隊友端零延遲對齊！
    this.broadcastAuthoritativeState();
  }

  exportMatchSnapshot() {
    return {
      levelId: this.levelData && this.levelData.id,
      playMode: this.playMode,
      timeLeft: this.timeLeft,
      score: this.score,
      coins: this.coins,
      combo: this.combo,
      feverTimer: this.feverTimer,
      blackoutTimer: this.blackoutTimer,
      endlessWave: this.endlessWave,
      endlessHearts: this.endlessHearts,
      scores: this.scores,
      completedOrders: this.completedOrders,
      orderSeq: this.orderSeq,
      orders: this.orders,
      ackSeq: { ...(this.ackSeqByPlayer || {}) },
      takenOverIds: Array.from(this.takenOverIds || []),
      chefHeld: Object.fromEntries(this.chefs.map((c) => [c.id, c.held])),
      chefs: this.chefs.map((c) => ({
        id: c.id, x: c.x, y: c.y, held: c.held, isAI: !!c.isAI,
        team: c.team, nickname: c.nickname, charId: c.charId
      })),
      stations: this.stations.map((s) => ({
        idx: s.idx, state: s.state, item: s.item, progress: s.progress,
        cookTarget: s.cookTarget, cookDuration: s.cookDuration,
        overcookTimer: s.overcookTimer, plateCount: s.plateCount, dirtyCount: s.dirtyCount,
        broken: !!s.broken, repairProgress: s.repairProgress || 0
      })),
      boats: (this.riverBoats || []).map((b) => ({ id: b.id, y: b.y, item: b.item }))
    };
  }

  broadcastAuthoritativeState() {
    window.NET.broadcastStationSync(this.exportMatchSnapshot());
  }

  clearSeatGraceTimers() {
    /* 逾時改由 watchHumanSeats 每半秒檢查，這裡只清標記 */
  }

  watchHumanSeats() {
    if (!this.matchActive || !window.NET.isHost || window.NET.isReconnecting()) return;
    const budget = (window.OP64_NET && window.OP64_NET.RECONNECT_BUDGET_MS) || 10000;
    this.humanSeatIds.forEach((id) => {
      if (!id || id === window.NET.playerId || this.takenOverIds.has(id)) return;
      const absentFor = window.NET.peerAbsentFor(id);
      const silentFor = window.NET.peerSilentFor(id);
      const presenceGone = absentFor != null && absentFor >= budget;
      const silent = silentFor != null && silentFor >= budget;
      if (presenceGone || silent) this.takeOverSeat(id);
    });
  }

  takeOverSeat(playerId) {
    if (!playerId || this.takenOverIds.has(playerId) || playerId === window.NET.playerId) return;
    const chef = this.remoteChefs.get(playerId) || this.chefs.find((c) => c.id === playerId);
    const fromRoster = window.NET.roster && window.NET.roster[playerId];
    const nickname = (chef && chef.nickname) || (fromRoster && fromRoster.nickname) || '同學';
    this.convertHumanSeatToAI(playerId, nickname, { reason: 'drop' });
    window.NET.broadcastSeatAi({ playerId, nickname });
  }

  convertHumanSeatToAI(playerId, nickname, opts = {}) {
    if (!playerId) return;
    this.takenOverIds.add(playerId);
    const cleanName = String(nickname || '同學').replace(/ · AI$/, '');
    if (playerId === window.NET.playerId) {
      if (!opts.silent && window.UIController && window.UIController.notifySeatTaken) {
        window.UIController.notifySeatTaken();
      }
      return;
    }
    const chef = this.remoteChefs.get(playerId);
    if (chef && !chef.isAI) {
      chef.isAI = true;
      this.remoteChefs.delete(playerId);
      if (!this.aiChefs.includes(chef)) this.aiChefs.push(chef);
      chef.nickname = `${cleanName} · AI`;
      if (chef.nameTag) chef.nameTag.setText(chef.nickname);
    }
    const verb = opts.reason === 'leave'
      ? `「${cleanName}」暫離廚房，已由 AI 接管；重新輸入相同房號即可隨時接回！`
      : `「${cleanName}」連線中斷，已由 AI 暫代操作；重新輸入相同房號即可立即接回！`;
    if (!opts.silent) this.showBannerToast(verb, 'warn');
  }

  getReclaimableSeats() {
    const out = [];
    this.takenOverIds.forEach((id) => {
      const chef = this.chefs.find((c) => c.id === id);
      if (!chef) return;
      out.push({
        playerId: id,
        nickname: String(chef.nickname || '同學').replace(/ · AI$/, ''),
        team: chef.team || 'red',
        charId: chef.charId || 'chef_male'
      });
    });
    return out;
  }

  reclaimAISeat(payload) {
    if (!payload || !payload.playerId) return false;
    const pid = payload.playerId;
    const cleanName = String(payload.nickname || '同學').replace(/ · AI$/, '');
    this.takenOverIds.delete(pid);
    this.humanSeatIds.add(pid);
    if (window.NET && window.NET.notePeerSeen) window.NET.notePeerSeen(pid);

    if (pid === window.NET.playerId) return true;
    const chef = this.chefs.find((c) => c.id === pid);
    if (!chef) return false;
    chef.isAI = false;
    chef.path = [];
    chef.pendingStation = null;
    chef.pendingHazard = null;
    this.aiChefs = this.aiChefs.filter((c) => c.id !== pid);
    this.remoteChefs.set(pid, chef);
    chef.nickname = cleanName;
    if (chef.nameTag) chef.nameTag.setText(cleanName);
    this.showBannerToast(`🎉 「${cleanName}」已重返房間並從 AI 接回控制權！`, 'ok');
    this.spawnSparkles(chef.x, chef.y, 0x38bdf8, 10);
    return true;
  }

  showQuickPingBubble(playerId, label) {
    const chef = this.chefs.find((c) => c.id === playerId) || this.localChef;
    if (!chef || !label) return;
    this.showFloatingToast(chef.x, chef.y - 38, label, '#fef08a');
    window.SFX.tap();
  }

  applyMatchSnapshot(snap) {
    if (!snap) return;
    this.applyStationStateSync(snap);
    if (snap.orderSeq) this.orderSeq = snap.orderSeq;
    const takenSet = new Set(snap.takenOverIds || []);
    takenSet.forEach((id) => {
      if (id === window.NET.playerId) return; // 允許自己接回，不再被踢回大廳！
      const chefSnap = (snap.chefs || []).find((c) => c.id === id);
      this.convertHumanSeatToAI(id, (chefSnap && chefSnap.nickname) || '同學', { silent: true, reason: 'drop' });
    });
    (snap.chefs || []).forEach((saved) => {
      const chef = this.chefs.find((c) => c.id === saved.id);
      if (!chef) return;
      if (!saved.isAI && chef.isAI && saved.id !== window.NET.playerId) {
        this.reclaimAISeat({ playerId: saved.id, nickname: saved.nickname });
      }
      if (typeof saved.x === 'number' && typeof saved.y === 'number') {
        chef.x = saved.x;
        chef.y = saved.y;
        chef.gx = Math.floor(saved.x / TILE_PX);
        chef.gy = Math.floor(saved.y / TILE_PX);
        chef.path = [];
      }
    });
    this.syncHudUI();
  }

  applyStationStateSync(snap) {
    if (!snap) return;
    this.timeLeft = snap.timeLeft ?? this.timeLeft;
    this.score = snap.score ?? this.score;
    this.coins = snap.coins ?? this.coins;
    this.combo = snap.combo ?? this.combo;
    this.feverTimer = snap.feverTimer ?? this.feverTimer;
    if (snap.blackoutTimer !== undefined) {
      const wasDark = this.blackoutTimer > 0;
      this.blackoutTimer = snap.blackoutTimer;
      if ((this.blackoutTimer > 0) !== wasDark) this.setBlackoutVisual(this.blackoutTimer > 0);
    }
    if (snap.endlessWave !== undefined) this.endlessWave = snap.endlessWave;
    if (snap.endlessHearts !== undefined) this.endlessHearts = snap.endlessHearts;
    if (snap.scores) this.scores = snap.scores;
    if (snap.completedOrders !== undefined) this.completedOrders = snap.completedOrders;
    if (snap.orders) this.orders = snap.orders;
    const myId = window.NET.playerId;
    const myAck = (snap.ackSeq && typeof snap.ackSeq[myId] === 'number') ? snap.ackSeq[myId] : 0;
    const awaitingAck = (this.localReqSeq || 0) > myAck && performance.now() < (this.pendingReqUntil || 0);
    if (!awaitingAck && myAck >= (this.localReqSeq || 0)) {
      this.pendingReqUntil = 0;
      this.pendingReqStationIdx = null;
      this.pendingReqBoatId = null;
    }

    if (snap.chefHeld) {
      this.chefs.forEach((c) => {
        if (awaitingAck && c.isLocal) return; // 保留剛送出的樂觀手持物，直到房主確認該序號！
        if (snap.chefHeld[c.id] !== undefined) { c.held = snap.chefHeld[c.id]; this.renderChefHeld(c); }
      });
    }
    if (snap.stations) {
      snap.stations.forEach((ss) => {
        if (awaitingAck && ss.idx === this.pendingReqStationIdx) return;
        const st = this.stations[ss.idx];
        if (!st) return;
        Object.assign(st, ss);
        this.refreshStationVisual(st);
      });
    }
    if (snap.boats && this.riverBoats && this.riverBoats.length) {
      snap.boats.forEach((sb) => {
        const b = this.riverBoats.find((x) => x.id === sb.id);
        if (!b) return;
        const dy = sb.y - b.y;
        if (Math.abs(dy) > 48) b.y = sb.y;
        else b.y += dy * 0.45;
        if (!(awaitingAck && b.id === this.pendingReqBoatId)) {
          b.item = sb.item;
        }
        this.refreshBoatVisual(b);
      });
    }
    this.syncHudUI();
    if (this.matchActive && (snap.matchEnded || (typeof snap.timeLeft === 'number' && snap.timeLeft <= 0))) {
      this.finalizeMatch(snap);
    }
  }

  saveLevelRecord() {
    try {
      const key = `op64_best_${this.levelData.id}`;
      const prev = JSON.parse(localStorage.getItem(key) || '{"score":0,"stars":0}');
      const stars = this.levelData.starTargets.filter((t) => this.score >= t).length;
      localStorage.setItem(key, JSON.stringify({
        score: Math.max(prev.score, this.score),
        stars: Math.max(prev.stars, stars)
      }));
    } catch (_) {}
  }

  syncHudUI() {
    if (window.UIController && window.UIController.updateHud) {
      window.UIController.updateHud({
        level: this.levelData,
        playMode: this.playMode,
        timeLeft: this.timeLeft,
        score: this.score,
        coins: this.coins,
        combo: this.combo,
        feverTimer: this.feverTimer,
        blackoutTimer: this.blackoutTimer,
        isEndless: this.isEndless,
        endlessWave: this.endlessWave,
        endlessHearts: this.endlessHearts,
        scores: this.scores,
        orders: this.orders,
        heldItem: this.localChef ? this.localChef.held : null
      });
    }
  }
}

// ==================== 主畫面（模式 → 9 角色 → 4 餐廳）與 HUD 控制器 ====================
window.UIController = {
  currentStep: 1, // 1: 模式主畫面, 2: 9角色外形, 3: 4餐廳關卡
  selectedMode: 'solo', // 'solo' | 'coop' | '2v2'
  roomMode: 'coop',
  selectedCharId: localStorage.getItem('op64_char') || 'chef_male',
  selectedLevelId: 'level1',
  selectedTeam: 'red',
  _reconnectToast: false,
  _seatTakenNotified: false,
  activeLeaderboardTab: 'daily',
  activeShopTab: 'upgrades',
  activeAchCat: 'all',
  activeDailyConfig: null,
  game: null,
  scene: null,
  lastOrdersHash: '',
  toastTimeout: null,

  init() {
    const saved = window.NET.loadSavedCredentials();
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    setVal('inp-nickname', saved.nickname);
    setVal('inp-room', '');
    this.selectedTeam = saved.team === 'blue' ? 'blue' : 'red';
    this.roomMode = this.selectedMode === '2v2' ? '2v2' : 'coop';
    const savedMin = parseInt(localStorage.getItem('op64_duration_min') || '3', 10);
    this.selectedDurationMin = [3, 4, 5].includes(savedMin) ? savedMin : 3;
    this.deferredInstallPrompt = null;

    this.initPwaInstall();
    this.bindEvents();
    this.syncDurationPills();
    this.setLobbyStep(1);
    this.syncMpChrome();
    this.renderWalletAndDaily();
    this.renderCharacterGrid();
    this.renderLevelCards();

    window.NET.onRosterChanged = () => this.renderRoster();
    window.NET.onRoomChanged = () => {
      this.renderRoster();
      if (window.NET.pendingNotice) {
        this.setMpStatus(window.NET.pendingNotice);
        window.NET.pendingNotice = '';
      }
    };
    window.NET.onStartMatch = (cfg) => {
      if (!cfg) return;
      const mode = cfg.playMode === '2v2' ? '2v2' : 'coop';
      this.selectedMode = mode;
      this.roomMode = mode;
      if (cfg.levelId) this.selectedLevelId = cfg.levelId;
      document.getElementById('result-modal')?.classList.add('hidden');
      window.NET.markMatchStarted(this.selectedLevelId, mode, { hostId: cfg.hostId });
      this.launchMatch(this.selectedLevelId, mode, this.selectedCharId, null, cfg.durationSec || this.selectedDurationMin * 60);
    };
    window.NET.onMatchEnded = (payload) => {
      if (!payload || !this.scene) return;
      this.scene.finalizeMatch(payload);
    };
    window.NET.onRematchRequest = (payload) => {
      if (!payload) return;
      const act = payload.action === 'next' ? '挑戰下一關' : '再玩一場';
      this.showToastBanner(`🙋 「${payload.nickname || '隊友'}」想${act}！房主按下按鈕即可全員同步再開！`, 'ok');
      const btnId = payload.action === 'next' ? 'btn-next-level' : 'btn-replay';
      const btn = document.getElementById(btnId);
      if (btn) {
        btn.classList.add('rematch-pulse');
        setTimeout(() => btn.classList.remove('rematch-pulse'), 2800);
      }
    };
    window.NET.onSeatAiTakeover = (payload) => {
      if (!payload || !this.scene) return;
      this.scene.convertHumanSeatToAI(payload.playerId, payload.nickname, { reason: 'drop' });
    };
    window.NET.onSeatReclaimed = (payload) => {
      if (!payload || !this.scene) return;
      this.scene.reclaimAISeat(payload);
    };
    window.NET.onQuickPing = (payload) => {
      if (!payload || !this.scene || !this.scene.matchActive) return;
      this.scene.showQuickPingBubble(payload.playerId, payload.label);
    };
    window.NET.onCoopAchievement = (payload) => {
      if (!payload || !payload.achId) return;
      window.AchievementManager?.unlock(payload.achId, true);
    };
    window.AchievementManager.onUnlocked = (def, fromPartner) => {
      window.SFX.achievementUnlock();
      const tag = fromPartner ? '🤝 雙人共用成就解鎖！' : '🏅 成就徽章解鎖！';
      this.showToastBanner(`${tag}【${def.icon} ${def.name}】獎勵 +${def.reward}🪙`, 'ok');
      this.renderWalletAndDaily();
    };
    window.NET.onSnapshot = (snap) => {
      if (!snap) return;
      if (this.scene && this.scene.matchActive) this.scene.applyMatchSnapshot(snap);
      else window.NET.pendingSnapshot = snap;
    };
    window.NET.onReconnectStatus = (info) => this.onReconnectStatus(info);

    const isAndroidDevice = /Android/i.test(navigator.userAgent || '');
    if (isAndroidDevice) document.documentElement.classList.add('is-android');

    this.game = new Phaser.Game({
      // Android 採用高穩定硬體加速 2D Canvas，徹底根治重入頁面 WebGL 貼圖遺失（黑底綠框）與卡頓！
      type: isAndroidDevice ? Phaser.CANVAS : Phaser.AUTO,
      parent: 'game-viewport',
      width: 13 * TILE_PX,
      height: 8 * TILE_PX,
      backgroundColor: '#120c18',
      antialias: !isAndroidDevice,
      pixelArt: false,
      roundPixels: isAndroidDevice,
      powerPreference: 'high-performance',
      input: {
        activePointers: 2,
        touch: { capture: false }
      },
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
      },
      scene: [KitchenScene]
    });
    this.game.events.once('ready', () => {
      this.scene = this.game.scene.getScene('KitchenScene');
      const lightBtn = document.getElementById('btn-light');
      if (lightBtn && this.scene && !this.scene.useLights) {
        lightBtn.classList.add('is-off');
        const lbl = lightBtn.querySelector('.btn-lbl');
        if (lbl) lbl.textContent = '無光';
      }
      const vp = document.getElementById('game-viewport');
      if (vp && typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => {
          this.game?.scale?.refresh();
        }).observe(vp);
      }
      this.tryResumeRoom();
    });
  },

  async tryResumeRoom() {
    if (!window.NET || !window.NET.resumeIfNeeded) return;
    const resumed = await window.NET.resumeIfNeeded();
    if (!resumed || !resumed.ok) return;
    this.roomMode = resumed.playMode === '2v2' ? '2v2' : 'coop';
    this.syncMpChrome();
    if (resumed.phase === 'playing') {
      this.selectedMode = this.roomMode;
      this.selectedLevelId = resumed.levelId || this.selectedLevelId;
      if (resumed.preferLocalSnap && resumed.localSnap) window.NET.pendingSnapshot = resumed.localSnap;
      this.launchMatch(this.selectedLevelId, this.roomMode, this.selectedCharId);
      if (!resumed.preferLocalSnap) window.NET.requestSnapshot();
      return;
    }
    document.getElementById('mp-modal')?.classList.remove('hidden');
    this.setMpStatus(`已回到房間 #${resumed.roomCode}。把房號告訴還沒進來的同學。`);
  },

  initPwaInstall() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    const installBtn = document.getElementById('btn-install-pwa');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      if (installBtn) {
        installBtn.classList.remove('hidden');
        installBtn.classList.add('ready');
      }
    });
    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      if (installBtn) installBtn.classList.add('hidden');
      this.showToastBanner('🎉 已安裝 OVERPIXEL! 64 至手機桌面！', 'ok');
    });
    installBtn?.addEventListener('click', async () => {
      window.SFX.tap();
      if (this.deferredInstallPrompt) {
        this.deferredInstallPrompt.prompt();
        await this.deferredInstallPrompt.userChoice.catch(() => {});
        this.deferredInstallPrompt = null;
      } else {
        this.showToastBanner('📲 iPhone：點 Safari 分享鈕→「加入主畫面」；Android：點 Chrome 右上選單→「安裝應用程式」', 'info');
      }
    });
  },

  syncDurationPills() {
    document.querySelectorAll('.dur-pill').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.min) === this.selectedDurationMin);
    });
  },

  onAssetsReady(loadedSheets) {
    this.scene = this.game.scene.getScene('KitchenScene');
    this.renderCharacterGrid();
    this.renderLevelCards();
    const totalSheets = Object.keys(window.ASSET_MANIFEST.sheets).length;
    const badge = document.getElementById('asset-status-badge');
    if (badge) {
      badge.textContent = loadedSheets.length
        ? `✨ 64-Bit 圖集 (${loadedSheets.length}/${totalSheets})`
        : '🎨 64-Bit 貼圖就緒';
    }
  },

  setLobbyStep(step) {
    this.currentStep = step;
    document.querySelectorAll('.step-tab').forEach((t) => {
      t.classList.toggle('active', Number(t.dataset.step) === step);
    });
    document.querySelectorAll('.lobby-step-pane').forEach((p) => {
      p.classList.toggle('hidden', Number(p.dataset.step) !== step);
    });
    this.updateSummaryBar();
  },

  updateSummaryBar() {
    const modeNames = { solo: '單人遊戲', coop: '雙人合作', '2v2': '四人 2v2 對戰', endless: '♾️ 無盡高峰模式' };
    const ch = window.RecipeLogic.getCharacterById(this.selectedCharId);
    const lv = window.RecipeLogic.getLevelById(this.selectedLevelId);
    const el = document.getElementById('lobby-selection-summary');
    const durLabel = this.selectedMode === 'endless' ? '♾️ 無盡加時' : `⏱ ${this.selectedDurationMin} 分鐘`;
    if (el) {
      el.innerHTML = `目前選擇：<strong>${modeNames[this.selectedMode] || '單人遊戲'}</strong> ｜ <strong>${ch.name}</strong> ｜ <strong>${lv.icon} ${lv.name}</strong> ｜ <strong>${durLabel}</strong>`;
    }
    const durBar = document.querySelector('.duration-bar');
    if (durBar) {
      durBar.querySelectorAll('.dur-pill').forEach((p) => { p.disabled = this.selectedMode === 'endless'; });
    }
    const startBtn = document.getElementById('btn-start-game');
    if (startBtn) {
      if (window.NET.connected && window.NET.isHost) {
        const roomName = window.NET.playMode === '2v2' ? '四人 2v2 對戰' : '雙人合作';
        startBtn.textContent = `▶ 開始對局（空位由 AI 補上）【${lv.name}】（${roomName}）`;
      } else if (window.NET.connected) {
        startBtn.textContent = '等待房主開始對局';
      } else {
        startBtn.textContent = `▶ 開工！進入【${lv.name}】（${modeNames[this.selectedMode] || '單人遊戲'}）`;
      }
    }
  },

  bindEvents() {
    // 步驟切換列
    document.querySelectorAll('.step-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SFX.tap();
        this.setLobbyStep(Number(btn.dataset.step));
      });
    });

    // Step 1: 3 種模式大卡片
    document.querySelectorAll('.mode-card').forEach((card) => {
      card.addEventListener('click', () => {
        window.SFX.tap();
        document.querySelectorAll('.mode-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selectedMode = card.dataset.mode;
        if (!window.NET.connected && (this.selectedMode === 'coop' || this.selectedMode === '2v2')) {
          this.roomMode = this.selectedMode;
          this.syncMpChrome();
        }
        this.updateSummaryBar();
      });
    });

    document.getElementById('btn-to-step-2')?.addEventListener('click', () => { window.SFX.tap(); this.setLobbyStep(2); });
    document.getElementById('btn-to-step-3')?.addEventListener('click', () => { window.SFX.tap(); this.setLobbyStep(3); });
    document.getElementById('btn-back-step-1')?.addEventListener('click', () => { window.SFX.tap(); this.setLobbyStep(1); });
    document.getElementById('btn-back-step-2')?.addEventListener('click', () => { window.SFX.tap(); this.setLobbyStep(2); });

    // 遊玩時間選擇（3 / 4 / 5 分鐘）
    document.querySelectorAll('.dur-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SFX.tap();
        this.selectedDurationMin = Number(btn.dataset.min) || 3;
        try { localStorage.setItem('op64_duration_min', String(this.selectedDurationMin)); } catch (_) {}
        this.syncDurationPills();
        this.updateSummaryBar();
      });
    });

    // 啟動遊戲（已連線時由房主開局，不必等其他人按準備）
    document.getElementById('btn-start-game')?.addEventListener('click', () => this.startSelectedMatch());
    document.getElementById('btn-host-start')?.addEventListener('click', () => this.startSelectedMatch());

    // 每日挑戰賽一鍵開戰！
    document.getElementById('btn-start-daily')?.addEventListener('click', () => {
      window.SFX.ensure();
      const dc = window.DailyChallengeManager.getTodayChallenge();
      window.NET.nickname = document.getElementById('inp-nickname')?.value.trim() || '主廚';
      this.activeDailyConfig = dc;
      this.launchMatch(dc.levelId, 'solo', this.selectedCharId, dc, this.selectedDurationMin * 60);
    });

    // 商店彈窗（3 頁籤：廚具升級 / 外觀特效 / 特殊能力）
    document.getElementById('btn-open-shop')?.addEventListener('click', () => {
      window.SFX.tap();
      this.renderShopModal(this.activeShopTab);
      document.getElementById('shop-modal')?.classList.remove('hidden');
    });
    document.getElementById('btn-close-shop')?.addEventListener('click', () => {
      document.getElementById('shop-modal')?.classList.add('hidden');
      this.renderWalletAndDaily();
    });
    document.querySelectorAll('.shop-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        window.SFX.tap();
        this.activeShopTab = tab.dataset.shopTab || 'upgrades';
        this.renderShopModal(this.activeShopTab);
      });
    });

    // 成就徽章牆彈窗
    document.getElementById('btn-open-ach')?.addEventListener('click', () => {
      window.SFX.tap();
      this.renderAchievementModal(this.activeAchCat);
      document.getElementById('ach-modal')?.classList.remove('hidden');
    });
    document.getElementById('btn-close-ach')?.addEventListener('click', () => {
      document.getElementById('ach-modal')?.classList.add('hidden');
      this.renderWalletAndDaily();
    });
    document.querySelectorAll('.ach-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        window.SFX.tap();
        this.activeAchCat = tab.dataset.achCat || 'all';
        this.renderAchievementModal(this.activeAchCat);
      });
    });
    document.getElementById('btn-daily-checkin')?.addEventListener('click', () => {
      const res = window.ShopManager.claimDailyCheckIn();
      if (res.ok) {
        window.SFX.shopBuy();
        this.renderShopModal();
        this.renderWalletAndDaily();
      }
    });

    // 排行榜彈窗 (#10 榮譽排行榜)
    document.getElementById('btn-open-lb')?.addEventListener('click', () => {
      window.SFX.tap();
      this.renderLeaderboardModal(this.activeLeaderboardTab);
      document.getElementById('lb-modal')?.classList.remove('hidden');
    });
    document.getElementById('btn-close-lb')?.addEventListener('click', () => {
      document.getElementById('lb-modal')?.classList.add('hidden');
    });
    document.querySelectorAll('.lb-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        window.SFX.tap();
        this.activeLeaderboardTab = tab.dataset.tab;
        this.renderLeaderboardModal(this.activeLeaderboardTab);
      });
    });
    document.getElementById('btn-res-open-shop')?.addEventListener('click', () => {
      document.getElementById('result-modal')?.classList.add('hidden');
      this.returnToLobby();
      this.renderShopModal();
      document.getElementById('shop-modal')?.classList.remove('hidden');
    });

    document.getElementById('btn-open-mp')?.addEventListener('click', () => {
      window.SFX.tap();
      document.getElementById('mp-modal')?.classList.remove('hidden');
      this.syncMpChrome();
    });
    document.getElementById('btn-close-mp')?.addEventListener('click', () => document.getElementById('mp-modal')?.classList.add('hidden'));
    document.querySelectorAll('[data-room-mode]').forEach((btn) => {
      btn.addEventListener('click', () => this.setRoomMode(btn.dataset.roomMode));
    });
    document.querySelectorAll('[data-team]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-team]').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        this.selectedTeam = btn.dataset.team;
        window.NET.team = this.selectedTeam;
        if (window.NET.connected) window.NET.trackPresence();
      });
    });
    document.getElementById('btn-create-room')?.addEventListener('click', () => this.createClassroomRoom());
    document.getElementById('btn-join-room')?.addEventListener('click', () => this.joinClassroomRoom());
    document.getElementById('inp-room')?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.joinClassroomRoom();
    });
    document.getElementById('btn-copy-room')?.addEventListener('click', () => this.copyRoomCode());
    document.getElementById('btn-leave-room')?.addEventListener('click', async () => {
      await window.NET.leaveRoom();
      this.setMpStatus('已離開房間。單人、AI 與每日挑戰仍可直接開始。');
      this.renderRoster();
    });
    document.getElementById('btn-ready-sb')?.addEventListener('click', async () => {
      if (!window.NET.connected) return;
      window.NET.ready = !window.NET.ready;
      await window.NET.trackPresence();
      const btn = document.getElementById('btn-ready-sb');
      if (btn) btn.textContent = window.NET.ready ? '已標記準備' : '標記準備（可不按）';
      this.renderRoster();
    });
    document.getElementById('btn-toggle-advanced')?.addEventListener('click', () => {
      const pane = document.getElementById('mp-advanced');
      const btn = document.getElementById('btn-toggle-advanced');
      if (!pane || !btn) return;
      const open = pane.classList.toggle('hidden') === false;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.getElementById('btn-save-override')?.addEventListener('click', () => {
      const res = window.OP64_NET.saveOverride(
        document.getElementById('inp-sb-url')?.value,
        document.getElementById('inp-sb-key')?.value
      );
      this.setMpStatus(res.ok
        ? (res.cleared ? '已回復課堂連線。下一間房會用課堂預設。' : '已記住這台瀏覽器的覆寫。離開房間後再開新房才會改用它。')
        : res.reason);
      if (res.ok) {
        const url = document.getElementById('inp-sb-url');
        const key = document.getElementById('inp-sb-key');
        if (res.cleared && url && key) { url.value = ''; key.value = ''; }
      }
    });
    document.getElementById('btn-clear-override')?.addEventListener('click', () => {
      window.OP64_NET.clearOverride();
      const url = document.getElementById('inp-sb-url');
      const key = document.getElementById('inp-sb-key');
      if (url) url.value = '';
      if (key) key.value = '';
      this.setMpStatus('已清除覆寫，之後會使用內建的課堂連線。');
    });

    // 遊戲中 HUD 按鈕（保留 64-Bit 生成圖示並切換靜音／音樂／無光狀態）
    document.getElementById('btn-bgm')?.addEventListener('click', (e) => {
      const off = window.SFX.toggleBgmMute();
      e.currentTarget.classList.toggle('is-off', off);
      e.currentTarget.textContent = off ? '🔇' : '🎵';
    });
    document.getElementById('btn-mute')?.addEventListener('click', (e) => {
      const off = window.SFX.toggleMute();
      e.currentTarget.classList.toggle('is-off', off);
    });
    document.getElementById('btn-light')?.addEventListener('click', (e) => {
      if (!this.scene) return;
      const on = this.scene.toggleLighting();
      e.currentTarget.classList.toggle('is-off', !on);
      const lbl = e.currentTarget.querySelector('.btn-lbl');
      if (lbl) lbl.textContent = on ? '光影' : '無光';
    });
    // 徹底阻斷食譜抽屜／頂部列觸控事件干擾 Phaser Pointer，關閉食譜後立即重置觸控指標！
    const setRecipeDrawerOpen = (open) => {
      const drawer = document.getElementById('recipe-drawer');
      if (!drawer) return;
      drawer.classList.toggle('hidden', !open);
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      if (!open) {
        requestAnimationFrame(() => {
          this.scene?.resetInputPointers?.();
        });
      }
    };
    this.setRecipeDrawerOpen = setRecipeDrawerOpen;

    const drawerEl = document.getElementById('recipe-drawer');
    ['pointerdown', 'touchstart'].forEach((ev) => {
      drawerEl?.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    });

    document.getElementById('btn-recipes-toggle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = document.getElementById('recipe-drawer')?.classList.contains('hidden');
      setRecipeDrawerOpen(!!isHidden);
    });
    // 點擊右上角任一張客人訂單卡也可直接開關食譜圖解！
    document.getElementById('order-queue')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isHidden = document.getElementById('recipe-drawer')?.classList.contains('hidden');
      setRecipeDrawerOpen(!!isHidden);
    });
    document.getElementById('btn-close-recipe-drawer')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      setRecipeDrawerOpen(false);
    });
    document.getElementById('btn-back-menu')?.addEventListener('click', () => this.returnToLobby());

    // 多人快捷訊號（手機免打字，一鍵呼叫隊友！）
    document.querySelectorAll('.quick-ping-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.blur();
        const kind = btn.dataset.ping || 'ok';
        const label = btn.dataset.label || '👍 好波!';
        if (this.scene && this.scene.matchActive) {
          this.scene.showQuickPingBubble(window.NET.playerId, label);
        }
        window.AchievementManager?.recordStat('pingsSent', 1);
        if (window.NET.connected) {
          window.NET.sendQuickPing(kind, label);
        }
      });
    });

    // 結算按鈕（多人模式不斷線！房主直接全員同步再開，隊員通知房主）
    document.getElementById('btn-replay')?.addEventListener('click', () => {
      if (window.NET.connected) {
        if (window.NET.isHost) {
          document.getElementById('result-modal')?.classList.add('hidden');
          const mode = window.NET.playMode === '2v2' ? '2v2' : 'coop';
          const durationSec = this.selectedDurationMin * 60;
          window.NET.broadcastStartMatch({ levelId: this.selectedLevelId, playMode: mode, durationSec });
          window.NET.markMatchStarted(this.selectedLevelId, mode, { hostId: window.NET.playerId });
          if (window.AchievementManager?.unlock('coop_rematch')) window.NET.broadcastCoopAchievement?.('coop_rematch');
          this.launchMatch(this.selectedLevelId, mode, this.selectedCharId, null, durationSec);
        } else {
          window.NET.sendRematchRequest({ action: 'replay', levelId: this.selectedLevelId });
          this.showToastBanner('🙋 已通知房主再玩一場！房主按下後全員會同步開局，不會斷線。', 'info');
        }
        return;
      }
      document.getElementById('result-modal')?.classList.add('hidden');
      this.launchMatch(this.selectedLevelId, this.selectedMode, this.selectedCharId, null, this.selectedDurationMin * 60);
    });
    document.getElementById('btn-next-level')?.addEventListener('click', () => {
      const idx = window.LEVELS_DATA.findIndex((l) => l.id === this.selectedLevelId);
      const nextId = window.LEVELS_DATA[(idx + 1) % window.LEVELS_DATA.length].id;
      if (window.NET.connected) {
        if (window.NET.isHost) {
          this.selectedLevelId = nextId;
          this.renderLevelCards();
          document.getElementById('result-modal')?.classList.add('hidden');
          const mode = window.NET.playMode === '2v2' ? '2v2' : 'coop';
          const durationSec = this.selectedDurationMin * 60;
          window.NET.broadcastStartMatch({ levelId: nextId, playMode: mode, durationSec });
          window.NET.markMatchStarted(nextId, mode, { hostId: window.NET.playerId });
          this.launchMatch(nextId, mode, this.selectedCharId, null, durationSec);
        } else {
          window.NET.sendRematchRequest({ action: 'next', levelId: nextId });
          this.showToastBanner('🙋 已通知房主挑戰下一關！房主按下後全員會同步開局。', 'info');
        }
        return;
      }
      this.selectedLevelId = nextId;
      this.renderLevelCards();
      document.getElementById('result-modal')?.classList.add('hidden');
      this.launchMatch(this.selectedLevelId, this.selectedMode, this.selectedCharId, null, this.selectedDurationMin * 60);
    });
    document.getElementById('btn-result-menu')?.addEventListener('click', () => {
      document.getElementById('result-modal')?.classList.add('hidden');
      this.returnToLobby();
    });
    document.getElementById('btn-dismiss-portrait')?.addEventListener('click', () => {
      document.getElementById('portrait-guard')?.classList.add('dismissed');
    });
  },

  renderCharacterGrid() {
    const grid = document.getElementById('char-cards-grid');
    if (!grid) return;
    grid.innerHTML = '';

    window.CHARACTERS_DATA.forEach((ch) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `char-card ${ch.id === this.selectedCharId ? 'selected' : ''}`;
      const imgUrl = window.IconDataUrls[ch.sprite] || '';
      card.innerHTML = `
        <div class="char-avatar-wrap">
          ${imgUrl ? `<img class="char-avatar" src="${imgUrl}" alt="${ch.name}">` : '<span class="char-fallback">🧑‍🍳</span>'}
        </div>
        <div class="char-name">${ch.name}</div>
        <div class="char-perk-badge">${ch.perkTitle}</div>
        <div class="char-perk-desc">${ch.perkDesc}</div>
      `;
      card.addEventListener('click', () => {
        window.SFX.tap();
        this.selectedCharId = ch.id;
        try { localStorage.setItem('op64_char', ch.id); } catch (_) {}
        this.renderCharacterGrid();
        this.updateSummaryBar();
      });
      grid.appendChild(card);
    });
  },

  renderLevelCards() {
    const wrap = document.getElementById('level-cards-grid');
    if (!wrap) return;
    wrap.innerHTML = '';

    let totalStars = 0;
    window.LEVELS_DATA.forEach((lv) => {
      const rec = JSON.parse(localStorage.getItem(`op64_best_${lv.id}`) || '{"score":0,"stars":0}');
      totalStars += Math.min(3, rec.stars || 0);
      const card = document.createElement('article');
      card.className = `level-card ${lv.id === this.selectedLevelId ? 'selected' : ''}`;
      card.style.background = lv.theme.cardBg;

      const starsHtml = [1, 2, 3].map((n) => `<span class="star ${rec.stars >= n ? 'lit' : ''}">★</span>`).join('');
      const recipesHtml = lv.recipes.map((r) => {
        const iconUrl = window.IconDataUrls[r.sprite] || '';
        return `
          <div class="recipe-mini-row">
            ${iconUrl ? `<img class="recipe-mini-icon" src="${iconUrl}" alt="${r.name}">` : ''}
            <div class="recipe-mini-info">
              <div class="recipe-mini-name">${r.name} <span class="pts">+${r.points}</span></div>
              <div class="recipe-mini-steps">${r.stepSummary}</div>
            </div>
          </div>
        `;
      }).join('');

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-badge" style="border-color:${lv.theme.accentCss};color:${lv.theme.accentCss}">${lv.badge}</span>
          <div class="level-stars">${starsHtml}</div>
        </div>
        <h3 class="level-title">${lv.icon} ${lv.name}</h3>
        <div class="hazard-tag">${lv.hazardSummary}</div>
        <div class="recipe-preview-list">${recipesHtml}</div>
        <div class="level-best">最高分：<strong>${rec.score}</strong> ｜ 三星：${lv.starTargets[2]}</div>
      `;

      card.addEventListener('click', () => {
        window.SFX.tap();
        this.selectedLevelId = lv.id;
        this.renderLevelCards();
        this.updateSummaryBar();
      });
      wrap.appendChild(card);
    });
    const spEl = document.getElementById('lobby-star-progress');
    if (spEl) spEl.textContent = `⭐ ${totalStars} / ${window.LEVELS_DATA.length * 3} ★`;
    this.updateSummaryBar();
  },

  setMpStatus(text) {
    const el = document.getElementById('mp-status');
    if (el) el.textContent = text;
  },

  readNickname() {
    const name = document.getElementById('inp-nickname')?.value.trim() || '主廚';
    window.NET.nickname = name.slice(0, 14);
    try { localStorage.setItem('op64_nick', window.NET.nickname); } catch (_) {}
    return window.NET.nickname;
  },

  roomProfile() {
    this.readNickname();
    window.NET.characterId = this.selectedCharId;
    try { localStorage.setItem('op64_char', this.selectedCharId); } catch (_) {}
    return {
      nickname: window.NET.nickname,
      characterId: this.selectedCharId,
      team: this.selectedTeam,
      playMode: this.roomMode === '2v2' ? '2v2' : 'coop',
      levelId: this.selectedLevelId
    };
  },

  setRoomMode(mode) {
    const next = mode === '2v2' ? '2v2' : 'coop';
    if (window.NET.connected && !window.NET.isHost) {
      this.setMpStatus('房間玩法由房主決定。');
      this.syncMpChrome();
      return;
    }
    if (window.NET.connected && window.NET.isHost && next === 'coop' && Object.keys(window.NET.roster).length > 2) {
      this.setMpStatus('房裡已有超過 2 位真人，不能改成雙人合作。');
      return;
    }
    this.roomMode = next;
    if (!window.NET.connected && (this.selectedMode === 'coop' || this.selectedMode === '2v2' || this.selectedMode === 'solo')) {
      if (this.selectedMode !== 'solo') this.selectedMode = next;
    }
    if (window.NET.connected && window.NET.isHost) {
      window.NET.playMode = next;
      window.NET.trackPresence();
    }
    this.syncMpChrome();
    this.updateSummaryBar();
  },

  syncMpChrome() {
    const connected = !!(window.NET && window.NET.connected && window.NET.roomCode && !window.NET._claiming);
    document.getElementById('mp-setup')?.classList.toggle('hidden', connected);
    document.getElementById('mp-in-room')?.classList.toggle('hidden', !connected);
    document.getElementById('mp-team-row')?.classList.toggle('hidden', this.roomMode !== '2v2');
    document.querySelectorAll('[data-room-mode]').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.roomMode === this.roomMode);
    });
    document.querySelectorAll('[data-team]').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.team === this.selectedTeam);
    });
    const codeEl = document.getElementById('mp-room-code');
    if (codeEl) codeEl.textContent = connected ? String(window.NET.roomCode) : '----';
    const roleEl = document.getElementById('mp-room-role');
    const hostBtn = document.getElementById('btn-host-start');
    const waitNote = document.getElementById('mp-wait-note');
    if (connected && roleEl) {
      const modeLabel = window.NET.playMode === '2v2' ? '四人 2v2' : '雙人合作';
      roleEl.textContent = window.NET.isHost
        ? `你是房主 · ${modeLabel} · 可以開始，空位由 AI 補上`
        : `你已加入 · ${modeLabel} · 等房主開始即可，不用按準備`;
    }
    if (hostBtn) hostBtn.classList.toggle('hidden', !(connected && window.NET.isHost));
    if (waitNote) {
      waitNote.textContent = connected && window.NET.isHost
        ? '不用等所有人按準備。空著的位子會由 AI 補上。'
        : '房主開始後就會進入廚房。短暫斷線約 10 秒內可以重連；逾時該座位改由 AI 接手，房間不會解散。';
    }
    const usingOverride = window.OP64_NET && window.OP64_NET.resolveCredentials().usingOverride;
    const advancedBtn = document.getElementById('btn-toggle-advanced');
    if (advancedBtn && !advancedBtn.dataset.boundLabel) {
      advancedBtn.dataset.boundLabel = '1';
    }
    if (advancedBtn) {
      advancedBtn.textContent = usingOverride
        ? '進階設定（這台瀏覽器正在使用自訂連線）'
        : '進階設定（一般課堂不用）';
    }
    this.updateSummaryBar();
  },

  async createClassroomRoom() {
    const btn = document.getElementById('btn-create-room');
    if (btn) btn.disabled = true;
    this.setMpStatus('正在建立房間…');
    const res = await window.NET.createRoom(this.roomProfile());
    if (btn) btn.disabled = false;
    if (!res.ok) {
      this.setMpStatus(res.reason || '建立房間失敗。單人與 AI 仍可遊玩。');
      this.syncMpChrome();
      return;
    }
    this.roomMode = res.playMode === '2v2' ? '2v2' : 'coop';
    this.setMpStatus(`房間 #${res.roomCode} 已建立。把 4 位房號告訴同學，你可以直接開始。`);
    this.renderRoster();
  },

  async joinClassroomRoom() {
    const btn = document.getElementById('btn-join-room');
    const code = document.getElementById('inp-room')?.value || '';
    if (btn) btn.disabled = true;
    this.setMpStatus('正在加入房間…');
    const res = await window.NET.joinRoom(code, this.roomProfile());
    if (btn) btn.disabled = false;
    if (!res.ok) {
      this.setMpStatus(res.reason || '加入失敗。');
      this.syncMpChrome();
      return;
    }
    this.roomMode = res.playMode === '2v2' ? '2v2' : 'coop';
    this.selectedTeam = res.team === 'blue' ? 'blue' : 'red';
    const roomInput = document.getElementById('inp-room');
    if (roomInput) roomInput.value = '';

    // 斷線後重入相同房號 -> 立即接回 AI 暫代的座位並無縫繼續對局！
    if (res.reclaimed) {
      this.selectedMode = this.roomMode;
      if (res.levelId) this.selectedLevelId = res.levelId;
      this.setMpStatus(`🎉 已重返房間 #${res.roomCode}，正在從 AI 接回控制權…`);
      if (window.AchievementManager?.unlock('coop_rematch')) window.NET.broadcastCoopAchievement?.('coop_rematch');
      this.launchMatch(this.selectedLevelId, this.roomMode, this.selectedCharId);
      window.NET.requestSnapshot();
      this.showToastBanner(`🎉 已回到房間 #${res.roomCode} 並從 AI 接回控制權，繼續遊戲！`, 'ok');
      return;
    }

    let msg = res.isHost
      ? `已進入 #${res.roomCode}。這組房號目前還沒有其他人，你是房主。`
      : `已加入房間 #${res.roomCode}。等房主開始即可。`;
    if (res.switched) msg += res.team === 'blue' ? ' 紅隊已滿，已幫你改到藍隊。' : ' 藍隊已滿，已幫你改到紅隊。';
    this.setMpStatus(msg);
    this.renderRoster();
  },

  async copyRoomCode() {
    const code = window.NET.roomCode || '';
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.setMpStatus(`已複製房號 ${code}。`);
    } catch (_) {
      this.setMpStatus(`房號是 ${code}，請手動告訴同學。`);
    }
  },

  startSelectedMatch() {
    window.SFX.ensure();
    this.readNickname();
    window.NET.characterId = this.selectedCharId;
    try { localStorage.setItem('op64_char', this.selectedCharId); } catch (_) {}
    this.activeDailyConfig = null;

    if (window.NET.connected) {
      if (!window.NET.isHost) {
        this.setMpStatus('請等房主開始。不用按準備，空位會由 AI 補上。');
        document.getElementById('mp-modal')?.classList.remove('hidden');
        this.showToastBanner('請等房主開始對局。', 'info');
        return;
      }
      const mode = window.NET.playMode === '2v2' ? '2v2' : 'coop';
      this.selectedMode = mode;
      this.roomMode = mode;
      const durationSec = this.selectedDurationMin * 60;
      window.NET.broadcastStartMatch({ levelId: this.selectedLevelId, playMode: mode, durationSec });
      window.NET.markMatchStarted(this.selectedLevelId, mode, { hostId: window.NET.playerId });
      this.launchMatch(this.selectedLevelId, mode, this.selectedCharId, null, durationSec);
      return;
    }

    this.launchMatch(this.selectedLevelId, this.selectedMode, this.selectedCharId, null, this.selectedDurationMin * 60);
  },

  onReconnectStatus(info) {
    if (!info) return;
    if (info.state === 'retrying') {
      const sec = Math.max(1, Math.ceil((info.remain || 10000) / 1000));
      this.setMpStatus(`連線不穩，約 ${sec} 秒內自動重試。房間不會解散。`);
      if (!this._reconnectToast) {
        this._reconnectToast = true;
        this.showToastBanner('網絡不穩，10 秒內會自動重連，對局不會因此結束。', 'warn');
      }
      return;
    }
    this._reconnectToast = false;
    if (info.state === 'restored') {
      this.setMpStatus(`已重新連上房間 #${window.NET.roomCode}。`);
      this.showToastBanner('已重新連線。', 'ok');
      this.renderRoster();
      return;
    }
    if (info.state === 'failed') {
      const lastCode = window.NET._readLastSeat?.()?.roomCode || '';
      const rejoinTip = lastCode ? `稍後重新輸入房號 #${lastCode} 即可立即接回控制權！` : '稍後輸入相同房號即可接回！';
      this.showToastBanner(info.wasPlaying
        ? `連線中斷，AI 已暫代你的角色。${rejoinTip}`
        : '超過 10 秒仍連不上，已離開房間。單人與 AI 仍可遊玩。', 'warn');
      if (this.scene) this.scene.matchActive = false;
      this.returnToLobby();
      this.syncMpChrome();
    }
  },

  notifySeatTaken() {
    if (this._seatTakenNotified) return;
    this._seatTakenNotified = true;
    const code = window.NET.roomCode || window.NET._readLastSeat?.()?.roomCode || '';
    this.showToastBanner(`連線暫時中斷，AI 已先接管你的座位。重新輸入房號 ${code ? '#' + code : ''} 即可立即接回！`, 'warn');
    if (this.scene) this.scene.matchActive = false;
    window.NET.phase = 'lobby';
    window.NET.leaveRoom();
    this.returnToLobby();
    this.syncMpChrome();
  },

  renderRoster() {
    const ul = document.getElementById('mp-roster');
    if (!ul) return;
    if (window.NET.connected && !window.NET.isHost) {
      const host = Object.values(window.NET.roster).slice().sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0))[0];
      if (host && (host.playMode === 'coop' || host.playMode === '2v2')) this.roomMode = host.playMode;
      const mine = window.NET.roster[window.NET.playerId];
      if (mine && (mine.team === 'red' || mine.team === 'blue')) this.selectedTeam = mine.team;
    }
    const members = Object.values(window.NET.roster);
    if (!window.NET.connected || !members.length) {
      ul.innerHTML = '<li class="roster-empty">尚未加入房間。離線可直接玩單人、雙人 AI 合作、四人 2v2 AI 與每日挑戰。</li>';
      this.syncMpChrome();
      return;
    }
    const playing = members.filter((m) => m.phase === 'playing');
    const pool = playing.length ? playing : members;
    const hostId = pool.slice().sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0))[0]?.id;
    ul.innerHTML = members.map((m) => {
      const ch = window.RecipeLogic.getCharacterById(m.characterId);
      const role = m.id === hostId ? '房主' : '隊員';
      return `
      <li>
        <span>${m.team === 'blue' ? '🔵' : '🔴'} <strong>${m.nickname}</strong>（${ch.name}）</span>
        <span class="roster-tag ${m.id === hostId ? 'host' : ''} ${m.ready ? 'ready' : ''}">${role}${m.ready ? ' · 已準備' : ''}</span>
      </li>`;
    }).join('');
    this.syncMpChrome();
  },

  renderWalletAndDaily() {
    const coins = window.ShopManager.getCoins();
    const wEl = document.getElementById('lobby-wallet-coins');
    if (wEl) wEl.textContent = `${coins} 金幣`;
    const swEl = document.getElementById('shop-wallet-coins');
    if (swEl) swEl.textContent = `🪙 目前金庫：${coins} 金幣`;
    const achSum = window.AchievementManager?.getSummary?.();
    const achCnt = document.getElementById('lobby-ach-count');
    if (achCnt && achSum) achCnt.textContent = `(${achSum.unlocked}/${achSum.total})`;

    const dc = window.DailyChallengeManager.getTodayChallenge();
    const dcInfo = document.getElementById('daily-banner-info');
    if (dcInfo) {
      dcInfo.innerHTML = `
        <strong>📅 今日挑戰 (${dc.dateKey})：${dc.levelIcon} ${dc.levelName} · ${dc.modifier.title}</strong>
        <span>${dc.modifier.desc}（目標 ${dc.targetScore} 分，首通獎 +${dc.rewardCoins}🪙${dc.cleared ? ' ✅ 今日已通關' : ''}）</span>
      `;
    }
  },

  renderShopModal(tab = this.activeShopTab || 'upgrades') {
    this.activeShopTab = tab;
    document.querySelectorAll('.shop-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.shopTab === tab);
    });
    const coins = window.ShopManager.getCoins();
    const swEl = document.getElementById('shop-wallet-coins');
    if (swEl) swEl.textContent = `🪙 目前金庫：${coins} 金幣`;

    const checkinBtn = document.getElementById('btn-daily-checkin');
    if (checkinBtn) {
      const can = window.ShopManager.canDailyCheckIn();
      checkinBtn.disabled = !can;
      checkinBtn.textContent = can ? '🎁 每日簽到領取 +150🪙' : '✅ 今日已簽到';
    }

    const grid = document.getElementById('shop-upgrades-grid');
    if (!grid) return;
    grid.innerHTML = '';

    if (tab === 'upgrades') {
      window.SHOP_UPGRADES.forEach((u) => {
        const lv = window.ShopManager.getLevel(u.id);
        const isMax = lv >= u.costs.length;
        const nextCost = isMax ? 0 : u.costs[lv];
        const canAfford = !isMax && coins >= nextCost;

        const card = document.createElement('div');
        card.className = `shop-item-card ${isMax ? 'maxed' : ''}`;
        const dots = u.costs.map((_, i) => `<span class="lv-dot ${i < lv ? 'on' : ''}"></span>`).join('');
        card.innerHTML = `
          <div class="shop-item-head">
            <span class="shop-icon">${u.icon}</span>
            <div>
              <div class="shop-name">${u.name}</div>
              <div class="shop-lv-row">${dots} <span>Lv.${lv}/${u.costs.length}</span></div>
            </div>
          </div>
          <p class="shop-desc">${u.desc}</p>
          <div class="shop-effect">目前效果：<strong>${lv > 0 ? u.perLevelText(lv) : '尚未升級'}</strong></div>
          <button type="button" class="shop-buy-btn ${canAfford ? 'ready' : ''}" ${isMax || !canAfford ? 'disabled' : ''}>
            ${isMax ? '✨ 已達最高等級 MAX' : `🪙 ${nextCost} 升級至 Lv.${lv + 1}`}
          </button>
        `;
        card.querySelector('.shop-buy-btn')?.addEventListener('click', () => {
          const res = window.ShopManager.buyUpgrade(u.id);
          if (res.ok) {
            window.SFX.shopBuy();
            this.renderShopModal('upgrades');
            this.renderWalletAndDaily();
          }
        });
        grid.appendChild(card);
      });
    } else if (tab === 'cosmetics') {
      const owned = window.ShopManager.getOwnedCosmetics();
      const eq = window.ShopManager.getEquippedCosmetics();
      const slotNames = { hat: '頭飾外觀', aura: '腳底光環', trail: '移動特效' };
      window.SHOP_COSMETICS.forEach((c) => {
        const isOwned = owned.includes(c.id);
        const isEquipped = isOwned && eq[c.slot] === c.id;
        const canAfford = !isOwned && coins >= c.cost;

        const card = document.createElement('div');
        card.className = `shop-item-card ${isEquipped ? 'maxed' : ''}`;
        card.innerHTML = `
          <div class="shop-item-head">
            <span class="shop-icon">${c.icon}</span>
            <div>
              <div class="shop-name">${c.name}</div>
              <div class="shop-lv-row"><span>${slotNames[c.slot] || '外觀'}</span></div>
            </div>
          </div>
          <p class="shop-desc">${c.desc}</p>
          <div class="shop-effect">狀態：<strong>${isEquipped ? '✅ 穿戴中（立即生效）' : isOwned ? '🎒 已擁有' : '尚未購買'}</strong></div>
          <button type="button" class="shop-buy-btn ${isEquipped ? 'equipped' : isOwned ? 'owned-off' : canAfford ? 'ready' : ''}" ${!isOwned && !canAfford ? 'disabled' : ''}>
            ${isEquipped ? '✅ 穿戴中（點擊卸下）' : isOwned ? '✨ 點擊穿戴外觀' : `🪙 ${c.cost} 購買並穿戴`}
          </button>
        `;
        card.querySelector('.shop-buy-btn')?.addEventListener('click', () => {
          const res = isOwned ? window.ShopManager.toggleCosmetic(c.id) : window.ShopManager.buyCosmetic(c.id);
          if (res.ok) {
            window.SFX.shopBuy();
            this.renderShopModal('cosmetics');
            this.renderWalletAndDaily();
          }
        });
        grid.appendChild(card);
      });
    } else if (tab === 'abilities') {
      const owned = window.ShopManager.getOwnedAbilities();
      const onMap = window.ShopManager.getEnabledAbilities();
      window.SHOP_ABILITIES.forEach((a) => {
        const isOwned = owned.includes(a.id);
        const isEnabled = isOwned && onMap[a.id] !== false;
        const canAfford = !isOwned && coins >= a.cost;

        const card = document.createElement('div');
        card.className = `shop-item-card ${isEnabled ? 'maxed' : ''}`;
        card.innerHTML = `
          <div class="shop-item-head">
            <span class="shop-icon">${a.icon}</span>
            <div>
              <div class="shop-name">${a.name}</div>
              <div class="shop-lv-row"><span>⚡ 永久特殊裝備</span></div>
            </div>
          </div>
          <p class="shop-desc">${a.desc}</p>
          <div class="shop-effect">狀態：<strong>${isEnabled ? '⚡ 已啟用（全模式生效）' : isOwned ? '⏸ 已暫停' : '尚未解鎖'}</strong></div>
          <button type="button" class="shop-buy-btn ${isEnabled ? 'equipped' : isOwned ? 'owned-off' : canAfford ? 'ready' : ''}" ${!isOwned && !canAfford ? 'disabled' : ''}>
            ${isEnabled ? '⚡ 啟用中（點擊關閉）' : isOwned ? '▶ 點擊啟用能力' : `🪙 ${a.cost} 永久解鎖`}
          </button>
        `;
        card.querySelector('.shop-buy-btn')?.addEventListener('click', () => {
          const res = isOwned ? window.ShopManager.toggleAbility(a.id) : window.ShopManager.buyAbility(a.id);
          if (res.ok) {
            window.SFX.shopBuy();
            this.renderShopModal('abilities');
            this.renderWalletAndDaily();
          }
        });
        grid.appendChild(card);
      });
    }
  },

  renderAchievementModal(cat = this.activeAchCat || 'all') {
    this.activeAchCat = cat;
    document.querySelectorAll('.ach-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.achCat === cat);
    });
    const sum = window.AchievementManager.getSummary();
    const progEl = document.getElementById('ach-progress-pill');
    if (progEl) progEl.textContent = `已解鎖 ${sum.unlocked} / ${sum.total}`;

    const grid = document.getElementById('ach-wall-grid');
    if (!grid) return;
    const list = cat === 'all'
      ? window.ACHIEVEMENTS_DATA
      : window.ACHIEVEMENTS_DATA.filter((a) => a.cat === cat);

    grid.innerHTML = list.map((a) => {
      const rec = sum.map[a.id];
      const unlocked = !!rec;
      const shareTag = rec?.shared ? ' · 🤝隊友同步' : '';
      return `
        <div class="ach-badge-card ${unlocked ? 'unlocked' : 'locked'}">
          <div class="ach-badge-ic">${unlocked ? a.icon : '🔒'}</div>
          <div class="ach-badge-body">
            <div class="ach-badge-name">${a.name}</div>
            <div class="ach-badge-desc">${a.desc}</div>
            <div class="ach-badge-foot">${unlocked ? `✅ 已解鎖（已領 +${a.reward}🪙${shareTag}）` : `🎁 獎勵 +${a.reward}🪙`}</div>
          </div>
        </div>
      `;
    }).join('');
  },

  renderLeaderboardModal(tab = 'daily') {
    document.querySelectorAll('.lb-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === tab);
    });
    const listEl = document.getElementById('lb-list-body');
    if (!listEl) return;
    const rows = window.LeaderboardManager.getTopForTab(tab);
    if (!rows.length) {
      listEl.innerHTML = '<div class="lb-empty">目前尚無紀錄，快去開一局寫下你的傳奇成績吧！🍳</div>';
      return;
    }
    listEl.innerHTML = rows.map((r, i) => {
      const ch = window.RecipeLogic.getCharacterById(r.charId);
      const lv = window.RecipeLogic.getLevelById(r.levelId);
      const avatarUrl = window.IconDataUrls[ch.sprite] || '';
      const rankBadge = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
      return `
        <div class="lb-row ${i < 3 ? 'top3' : ''}">
          <span class="lb-rank">${rankBadge}</span>
          ${avatarUrl ? `<img class="lb-avatar" src="${avatarUrl}" alt="${ch.name}">` : ''}
          <div class="lb-info">
            <div class="lb-nick">${r.nickname} <span class="lb-char-tag">${ch.name}</span></div>
            <div class="lb-sub">${lv.icon} ${lv.name} · 完成 ${r.completedOrders} 單 · 最高 ${r.maxStreak} 連擊 · 👑VIP×${r.vipServed || 0}</div>
          </div>
          <div class="lb-score">${tab === 'streak' ? `🔥 ${r.maxStreak} 連擊` : tab === 'endless' ? `♾️ 第${r.wave || 1}波 · ${r.score}分` : `${r.score} 分`}</div>
        </div>
      `;
    }).join('');
  },

  launchMatch(levelId, playMode, charId, dailyConfig = null, durationSec = null) {
    this.selectedLevelId = levelId;
    this.selectedMode = playMode;
    this.selectedCharId = charId || this.selectedCharId;
    const useSec = durationSec || (this.selectedDurationMin * 60);

    document.getElementById('level-select-screen')?.classList.add('hidden');
    document.getElementById('mp-modal')?.classList.add('hidden');
    document.getElementById('shop-modal')?.classList.add('hidden');
    document.getElementById('lb-modal')?.classList.add('hidden');
    document.getElementById('result-modal')?.classList.add('hidden');
    document.getElementById('hud-top-bar')?.classList.remove('hidden');
    document.getElementById('hud-bottom-bar')?.classList.remove('hidden');

    this.populateRecipeDrawer(window.RecipeLogic.getLevelById(levelId));

    const vsBox = document.getElementById('hud-versus-scores');
    const soloBox = document.getElementById('hud-solo-scores');
    if (vsBox && soloBox) {
      vsBox.classList.toggle('hidden', playMode !== '2v2');
      soloBox.classList.toggle('hidden', playMode === '2v2');
    }
    const pingBox = document.getElementById('hud-quick-pings');
    if (pingBox) pingBox.classList.toggle('hidden', playMode === 'solo' || playMode === 'endless');
    const endlessEl = document.getElementById('hud-endless-pill');
    if (endlessEl) endlessEl.classList.toggle('hidden', playMode !== 'endless');
    document.getElementById('hud-blackout-pill')?.classList.add('hidden');
    this._lastOrdersStruct = '';
    this._lastClockText = '';
    this._lastScoreKey = '';
    this._lastEndlessKey = '';
    this._lastBlackoutSec = 0;
    this._lastHeldKey = '';
    this._seatTakenNotified = false;
    document.getElementById('app-shell')?.classList.remove('fever-active');

    if (!this.scene) this.scene = this.game.scene.getScene('KitchenScene');
    this.scene.buildLevel(levelId, playMode, this.selectedCharId, true, dailyConfig, useSec);
    requestAnimationFrame(() => {
      this.game?.scale?.refresh();
      this.scene?.resetInputPointers?.();
    });
  },

  populateRecipeDrawer(lv) {
    const body = document.getElementById('recipe-drawer-body');
    if (!body) return;
    const RL = window.RecipeLogic;
    body.innerHTML = lv.recipes.map((r) => {
      const iconUrl = window.IconDataUrls[r.sprite] || '';
      const displayIngs = r.rawParts ? r.rawParts : r.ingredients;
      const procIcon = RL.getRecipeProcessIcon(r);
      const ingFlow = displayIngs.map((id) => {
        const m = window.ITEMS_META[id];
        const u = m ? (window.IconDataUrls[m.sprite] || '') : '';
        return `<span class="drawer-ing-chip">${u ? `<img src="${u}" alt="${m?.badge || ''}">` : ''}${m?.badge || id}</span>`;
      }).join('<span class="flow-plus">+</span>');
      const procHtml = procIcon ? `<span class="flow-arrow">➔</span><span class="flow-proc">${procIcon}</span>` : '';
      return `
        <div class="drawer-recipe-card">
          ${iconUrl ? `<img class="drawer-dish-img" src="${iconUrl}" alt="${r.name}">` : ''}
          <div class="drawer-recipe-main">
            <div class="drawer-recipe-title"><strong>${r.name}</strong> <span class="pts">+${r.points}</span></div>
            <div class="drawer-ing-flow">${ingFlow}${procHtml}<span class="flow-arrow">➔</span><span>🍽️</span></div>
            <p class="drawer-step-sub">${r.stepSummary}</p>
          </div>
        </div>
      `;
    }).join('');
  },

  returnToLobby() {
    window.SFX?.stopBgm?.();
    if (window.NET && window.NET.connected && window.NET.phase === 'playing' && !window.NET._closing) {
      window.NET.markMatchEnded();
    }
    if (this.scene) this.scene.matchActive = false;
    document.getElementById('hud-top-bar')?.classList.add('hidden');
    document.getElementById('hud-bottom-bar')?.classList.add('hidden');
    document.getElementById('recipe-drawer')?.classList.add('hidden');
    document.getElementById('level-select-screen')?.classList.remove('hidden');
    this.renderWalletAndDaily();
    this.renderLevelCards();
  },

  // 清晰醒目的中文回饋 Toast 橫幅（確保頂排爐具／出菜口提示 100% 看得見！）
  showToastBanner(msg, kind = 'info') {
    const el = document.getElementById('hud-feedback-toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `feedback-toast show ${kind}`;
    clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      el.classList.remove('show');
    }, 3400);
  },

  updateHud(state) {
    const mins = String(Math.floor(state.timeLeft / 60)).padStart(2, '0');
    const secs = String(Math.floor(state.timeLeft % 60)).padStart(2, '0');
    const clockStr = `${mins}:${secs}`;
    if (clockStr !== this._lastClockText) {
      this._lastClockText = clockStr;
      const clockEl = document.getElementById('hud-clock');
      if (clockEl) {
        clockEl.textContent = clockStr;
        clockEl.classList.toggle('danger', state.timeLeft <= 30);
      }
    }

    const feverSec = state.feverTimer > 0 ? Math.ceil(state.feverTimer) : 0;
    if (feverSec !== this._lastFeverSec) {
      this._lastFeverSec = feverSec;
      const feverEl = document.getElementById('hud-fever-pill');
      if (feverEl) {
        feverEl.classList.toggle('hidden', feverSec <= 0);
        if (feverSec > 0) feverEl.textContent = `🔥×1.5 ${feverSec}s`;
      }
      document.getElementById('app-shell')?.classList.toggle('fever-active', feverSec > 0);
    }

    const bSec = state.blackoutTimer > 0 ? Math.ceil(state.blackoutTimer) : 0;
    if (bSec !== this._lastBlackoutSec) {
      this._lastBlackoutSec = bSec;
      const bEl = document.getElementById('hud-blackout-pill');
      if (bEl) {
        bEl.classList.toggle('hidden', bSec <= 0);
        if (bSec > 0) bEl.textContent = `💡 停電 ${bSec}s`;
      }
    }

    if (state.isEndless) {
      const eKey = `${state.endlessWave}:${state.endlessHearts}`;
      if (eKey !== this._lastEndlessKey) {
        this._lastEndlessKey = eKey;
        const eEl = document.getElementById('hud-endless-pill');
        if (eEl) eEl.textContent = `♾️W${state.endlessWave} ❤️×${state.endlessHearts}`;
      }
    }

    const walletCoins = window.ShopManager.getCoins();
    const scoreKey = state.playMode === '2v2'
      ? `2v2:${state.scores.red || 0}:${state.scores.blue || 0}`
      : `s:${state.score}:${walletCoins}:${state.combo}`;
    if (scoreKey !== this._lastScoreKey) {
      this._lastScoreKey = scoreKey;
      if (state.playMode === '2v2') {
        document.getElementById('hud-red-score').textContent = state.scores.red || 0;
        document.getElementById('hud-blue-score').textContent = state.scores.blue || 0;
      } else {
        document.getElementById('hud-score').textContent = state.score;
        document.getElementById('hud-coins').textContent = walletCoins;
        document.getElementById('hud-combo').textContent = `x${state.combo}`;
        const stars = state.level.starTargets.filter((t) => state.score >= t).length;
        document.getElementById('hud-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      }
    }

    const hintEl = document.getElementById('hud-held-hint');
    if (hintEl) {
      const heldKey = state.heldItem ? JSON.stringify(state.heldItem) : '';
      if (heldKey !== this._lastHeldKey) {
        this._lastHeldKey = heldKey;
        if (state.heldItem) {
          const spKey = window.RecipeLogic.getItemSpriteKey(state.heldItem, state.level);
          const spUrl = window.IconDataUrls[spKey] || '';
          const lbl = window.RecipeLogic.getItemLabel(state.heldItem, state.level);
          hintEl.innerHTML = `${spUrl ? `<img class="hint-item-ic" src="${spUrl}" alt="">` : '✋ '}<span>${lbl}</span>`;
        } else {
          hintEl.textContent = '👆 點食材箱拿料 ｜ 🐭🌊 點危機清理 ｜ 點右上訂單看食譜';
        }
      }
    }

    // 右上角客人點餐圖案佇列（局部 DOM 更新，避免 Android 每秒重繪 base64 圖片！）
    const qEl = document.getElementById('order-queue');
    if (!qEl) return;
    const structHash = state.orders.map((o) => `${o.uid}:${o.recipeId}:${o.isVip ? 1 : 0}`).join('|');
    const RL = window.RecipeLogic;

    if (structHash !== this._lastOrdersStruct) {
      this._lastOrdersStruct = structHash;
      qEl.innerHTML = state.orders.map((o, idx) => {
        const pct = Math.max(0, Math.min(100, (o.timeLeft / o.maxTime) * 100));
        const barCol = pct > 55 ? '#22c55e' : pct > 28 ? '#f59e0b' : '#ef4444';
        const mood = pct > 60 ? '😄' : pct > 30 ? '🙂' : '😰';
        const iconUrl = window.IconDataUrls[o.sprite] || '';
        const rec = state.level.recipes.find((r) => r.id === o.recipeId);
        const displayIngs = o.rawParts ? o.rawParts : o.ingredients;
        const procIcon = RL.getRecipeProcessIcon(rec);

        const ingIconsHtml = displayIngs.map((id) => {
          const meta = window.ITEMS_META[id];
          const u = meta ? (window.IconDataUrls[meta.sprite] || '') : '';
          return u
            ? `<img class="ing-ic" src="${u}" alt="${meta.badge}" title="${meta.name}">`
            : `<span class="ing-pill">${meta?.badge || id}</span>`;
        }).join('');

        const custBadge = o.isVip ? `👑×2` : `#${o.uid}${mood}`;
        return `
          <div class="order-card ${o.isVip ? 'vip-order' : ''} ${idx === 0 ? 'first-order' : ''} ${pct < 28 ? 'urgent' : ''}" data-uid="${o.uid}" title="${o.name}（點擊看食譜）">
            <div class="order-top-strip">
              <span class="cust-seq">${custBadge}</span>
              <span class="order-title-inline">${o.name}</span>
              <span class="cust-sec">${Math.ceil(o.timeLeft)}s</span>
            </div>
            <div class="order-timer"><div class="order-timer-fill" style="width:${pct.toFixed(1)}%;background:${barCol}"></div></div>
            <div class="order-visual-body">
              ${iconUrl ? `<img class="order-icon" src="${iconUrl}" alt="${o.name}">` : ''}
              <div class="order-ings-icons">
                ${ingIconsHtml}
                ${procIcon ? `<span class="ing-proc-ic" title="烹調設備">${procIcon}</span>` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    // 訂單列表未變動：僅原地更新秒數與進度條，零圖片重繪！
    const timerHash = state.orders.map((o) => Math.ceil(o.timeLeft)).join(',');
    if (timerHash === this.lastOrdersHash) return;
    this.lastOrdersHash = timerHash;
    const cards = qEl.children;
    for (let i = 0; i < state.orders.length && i < cards.length; i++) {
      const o = state.orders[i];
      const card = cards[i];
      const pct = Math.max(0, Math.min(100, (o.timeLeft / o.maxTime) * 100));
      const barCol = pct > 55 ? '#22c55e' : pct > 28 ? '#f59e0b' : '#ef4444';
      const mood = pct > 60 ? '😄' : pct > 30 ? '🙂' : '😰';
      card.classList.toggle('urgent', pct < 28);
      const secEl = card.querySelector('.cust-sec');
      if (secEl) secEl.textContent = `${Math.ceil(o.timeLeft)}s`;
      if (!o.isVip) {
        const seqEl = card.querySelector('.cust-seq');
        if (seqEl) seqEl.textContent = `#${o.uid}${mood}`;
      }
      const fillEl = card.querySelector('.order-timer-fill');
      if (fillEl) {
        fillEl.style.width = `${pct.toFixed(1)}%`;
        fillEl.style.background = barCol;
      }
    }
  },

  showResultModal(res) {
    const modal = document.getElementById('result-modal');
    if (!modal) return;
    const stars = res.level.starTargets.filter((t) => res.score >= t).length;
    document.getElementById('res-level-name').textContent = `${res.level.icon} ${res.level.name}`;

    if (res.playMode === '2v2') {
      const winner = res.scores.red > res.scores.blue ? '🏆 紅隊 (2P) 獲勝！'
        : res.scores.blue > res.scores.red ? '🏆 藍隊 (2P) 獲勝！' : '🤝 紅藍平手！';
      document.getElementById('res-stars').textContent = winner;
      document.getElementById('res-score').textContent = `紅 ${res.scores.red} : 藍 ${res.scores.blue}`;
    } else if (res.isEndless || res.playMode === 'endless') {
      document.getElementById('res-stars').textContent = `♾️ 撐過第 ${res.endlessWave || 1} 波！`;
      document.getElementById('res-score').textContent = `${res.score} 分`;
    } else {
      document.getElementById('res-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      document.getElementById('res-score').textContent = `${res.score} 分`;
    }
    document.getElementById('res-coins').textContent = `🪙 ${res.coins}`;
    document.getElementById('res-orders').textContent = `${res.completedOrders} 單`;

    // 成就徽章清單（含 VIP 評論家與每日挑戰獎勵）
    const badges = [];
    if (res.dailyBonusGranted) badges.push('📅 每日挑戰通關！額外獲贈 +200🪙');
    if (res.vipServed > 0) badges.push(`👑 評論家盛讚 (服務 ${res.vipServed} 位 VIP)`);
    if (res.burntCount === 0 && res.completedOrders > 0) badges.push('🏅 零燒焦大師');
    if (res.maxStreak >= 3) badges.push(`🔥 ${res.maxStreak} 連擊廚神`);
    if (res.hazardsCleared >= 1) badges.push(`🛡️ 衛生守護者 (處理 ${res.hazardsCleared} 次危機)`);
    if (res.repairsDone >= 1) badges.push(`🔧 閃電維修手 (搶修 ${res.repairsDone} 次故障)`);
    if (res.isEndless) badges.push(`♾️ 無盡高峰第 ${res.endlessWave || 1} 波`);
    if (stars === 3) badges.push('🌟 米芝蓮三星主廚');
    document.getElementById('res-coins').textContent = `🪙 +${res.coins} (庫存 ${res.totalWallet})`;
    const achEl = document.getElementById('res-achievements');
    if (achEl) {
      achEl.innerHTML = badges.length
        ? badges.map((b) => `<span class="ach-pill">${b}</span>`).join('')
        : '<span class="ach-pill">🍳 繼續加油，挑戰連擊與三星評級！</span>';
    }
    const replayBtn = document.getElementById('btn-replay');
    const nextBtn = document.getElementById('btn-next-level');
    if (window.NET.connected && !window.NET.isHost) {
      if (replayBtn) replayBtn.textContent = '🙋 邀請房主再玩一場';
      if (nextBtn) nextBtn.textContent = '🙋 邀請房主下一關';
    } else {
      if (replayBtn) replayBtn.textContent = '🔄 再玩一場';
      if (nextBtn) nextBtn.textContent = '➡ 下一關';
    }
    modal.classList.remove('hidden');
  }
};

window.addEventListener('DOMContentLoaded', () => {
  window.UIController.init();
});
