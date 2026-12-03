/**
 * OVERPIXEL! 2 — Phaser 3 主競技場場景、HD-2D Light2D 光影、RWD 觸控與大廳控制
 */
const GRID_W = 19;
const GRID_H = 11;
const TILE = 32;
const GAME_W = GRID_W * TILE; // 608
const GAME_H = GRID_H * TILE; // 352

const RECIPES = [
  {
    id: 'classic_burger',
    name: '經典招牌漢堡',
    points: 120,
    duration: 42,
    ingredients: ['bun', 'meat_cooked', 'lettuce_chopped', 'tomato_chopped'],
    badges: ['麵包', '熟肉', '切生菜', '切蕃茄']
  },
  {
    id: 'steak_burger',
    name: '香煎肉排漢堡',
    points: 95,
    duration: 36,
    ingredients: ['bun', 'meat_cooked', 'lettuce_chopped'],
    badges: ['麵包', '熟肉', '切生菜']
  },
  {
    id: 'veggie_burger',
    name: '田園鮮蔬漢堡',
    points: 80,
    duration: 32,
    ingredients: ['bun', 'lettuce_chopped', 'tomato_chopped'],
    badges: ['麵包', '切生菜', '切蕃茄']
  }
];

function canonicalKey(ings) {
  return [...ings].sort().join('+');
}

const TouchState = {
  up: false,
  down: false,
  left: false,
  right: false,
  pickJust: false,
  interactJust: false,
  interactHeld: false,
  dashJust: false
};

class KitchenArenaScene extends Phaser.Scene {
  constructor() {
    super('KitchenArenaScene');
    this.stations = [];
    this.chefs = [];
    this.remoteChefs = new Map();
    this.thrownItems = [];
    this.orders = [];
    this.scores = { red: 0, blue: 0 };
    this.combos = { red: 1, blue: 1 };
    this.streaks = { red: 0, blue: 0 };
    this.completedCount = { red: 0, blue: 0 };
    this.sabotageState = {
      red: { iceTimer: 0, beltBoost: 0 },
      blue: { iceTimer: 0, beltBoost: 0 }
    };
    this.timeLeft = 150;
    this.matchActive = false;
    this.blueBotEnabled = true;
    this.useLights = false;
    this.hostSyncAccum = 0;
  }

  preload() {
    this.load.on('loaderror', () => {});
    if (window.ASSETS_CONFIG.autoLoadExternal) {
      const p = window.ASSETS_CONFIG.externalPaths;
      this.load.image('ext_chef', p.chef);
      this.load.image('ext_tileset', p.tileset);
      this.load.image('ext_map', p.map);
      this.load.image('ext_items', p.items);
    }
  }

  create() {
    window.buildAllGameTextures(this, GAME_W, GAME_H);

    window.NET.scene = this;
    this.useLights = this.sys.game.renderer.type === Phaser.WEBGL && !!this.lights;
    if (this.useLights) {
      this.lights.enable().setAmbientColor(0xe6d6c3);
    }

    this.buildSymmetricalKitchens();
    this.setupParticles();
    this.setupChefs();
    this.setupInputs();
    this.setupAmbientTimers();
  }

  lit(gameObj) {
    if (this.useLights && gameObj && gameObj.setPipeline) {
      gameObj.setPipeline('Light2D');
    }
    return gameObj;
  }

  rebuildVisualAssetsLive() {
    window.buildAllGameTextures(this, GAME_W, GAME_H);
    if (this.textures.exists('arena_map_bg')) {
      if (!this.arenaBackdrop) {
        this.arenaBackdrop = this.add.image(GAME_W / 2, GAME_H / 2, 'arena_map_bg').setDepth(1);
        this.lit(this.arenaBackdrop);
      } else {
        this.arenaBackdrop.setTexture('arena_map_bg').setVisible(true);
      }
      if (this.dividerSprites) {
        this.dividerSprites.forEach((w) => w.setTexture('wall_invisible'));
      }
    } else if (this.arenaBackdrop) {
      this.arenaBackdrop.setVisible(false);
    }

    this.stations.forEach((st) => {
      const mapTypeTex = {
        counter: 'st_counter',
        crate_bun: 'crate_bun',
        crate_meat: 'crate_meat',
        crate_tomato: 'crate_tomato',
        crate_lettuce: 'crate_lettuce',
        stove: 'st_stove',
        sink: 'st_sink',
        plates: 'st_plates',
        trash: 'st_trash',
        chop: 'st_chop',
        serve: 'st_serve',
        return: 'st_return'
      };
      const tk = mapTypeTex[st.type];
      if (tk && this.textures.exists(tk)) st.sprite.setTexture(tk);
      this.renderStationItem(st);
    });

    this.chefs.forEach((c) => this.renderChefHeld(c));
  }

  buildSymmetricalKitchens() {
    this.stations = [];
    this.dividerSprites = [];
    this.wallGroup = this.physics.add.staticGroup();

    const hasMapBg = this.textures.exists('arena_map_bg');
    for (let gy = 0; gy < GRID_H; gy++) {
      for (let gx = 0; gx < GRID_W; gx++) {
        const px = gx * TILE + TILE / 2;
        const py = gy * TILE + TILE / 2;
        if (gx === 9) {
          const w = this.wallGroup.create(px, py, hasMapBg ? 'wall_invisible' : 'wall_divider').setDepth(2);
          this.lit(w);
          this.dividerSprites.push(w);
          continue;
        }
        const isRed = gx < 9;
        const parity = (gx + gy) % 2 === 0;
        const tex = isRed
          ? (parity ? 'floor_red_a' : 'floor_red_b')
          : (parity ? 'floor_blue_a' : 'floor_blue_b');
        const tile = this.add.image(px, py, tex).setDepth(0);
        this.lit(tile);
      }
    }

    if (hasMapBg) {
      this.arenaBackdrop = this.add.image(GAME_W / 2, GAME_H / 2, 'arena_map_bg').setDepth(1);
      this.lit(this.arenaBackdrop);
    }

    if (this.useLights) {
      this.hearthRed = this.lights.addLight(2.7 * TILE, 1.3 * TILE, 145, 0xff8533, 1.35);
      this.hearthBlue = this.lights.addLight(16.3 * TILE, 1.3 * TILE, 145, 0xff944d, 1.15);
      this.passLight = this.lights.addLight(9.5 * TILE, 2.2 * TILE, 165, 0xffe4b5, 0.85);
    }

    this.iceOverlays = {
      red: this.add.rectangle(4.5 * TILE, 5.5 * TILE, 8 * TILE, 9 * TILE, 0x38bdf8, 0).setDepth(2),
      blue: this.add.rectangle(14.5 * TILE, 5.5 * TILE, 8 * TILE, 9 * TILE, 0x38bdf8, 0).setDepth(2)
    };

    const buildTeamStations = (team, mirrorFn) => {
      const addSt = (lx, ly, type, tex, initialItem = null) => {
        const gx = mirrorFn(lx);
        const gy = ly;
        const x = gx * TILE + TILE / 2;
        const y = gy * TILE + TILE / 2;
        const sprite = this.wallGroup.create(x, y, tex).setDepth(3);
        this.lit(sprite);

        const st = {
          id: `${team}_${lx}_${ly}`,
          team,
          gx,
          gy,
          x,
          y,
          type,
          sprite,
          item: initialItem ? JSON.parse(JSON.stringify(initialItem)) : null,
          progress: 0,
          burnProgress: 0,
          onFire: false,
          light: null,
          itemContainer: this.add.container(x, y - 4).setDepth(6),
          uiGraphics: this.add.graphics().setDepth(20)
        };

        if (type === 'stove' && this.useLights) {
          st.light = this.lights.addLight(x, y + 4, 115, 0xff7b29, 1.45);
        }

        this.stations.push(st);
        this.renderStationItem(st);
      };

      addSt(0, 0, 'counter', 'st_counter');
      addSt(1, 0, 'crate_bun', 'crate_bun');
      addSt(2, 0, 'crate_meat', 'crate_meat');
      addSt(3, 0, 'stove', 'st_stove', { kind: 'pan', content: null, cook: 0, burn: 0 });
      addSt(4, 0, 'stove', 'st_stove', { kind: 'pan', content: null, cook: 0, burn: 0 });
      addSt(5, 0, 'counter', 'st_counter', { kind: 'extinguisher' });
      addSt(6, 0, 'sink', 'st_sink');
      addSt(7, 0, 'plates', 'st_plates', { kind: 'plate_stack', count: 3 });
      addSt(8, 0, 'counter', 'st_counter');

      addSt(0, 10, 'trash', 'st_trash');
      addSt(1, 10, 'crate_tomato', 'crate_tomato');
      addSt(2, 10, 'crate_lettuce', 'crate_lettuce');
      addSt(3, 10, 'chop', 'st_chop');
      addSt(4, 10, 'chop', 'st_chop');
      addSt(5, 10, 'counter', 'st_counter', { kind: 'plate', ings: [] });
      addSt(6, 10, 'serve', 'st_serve');
      addSt(7, 10, 'return', 'st_return', null);
      addSt(8, 10, 'counter', 'st_counter');

      for (let y = 1; y <= 9; y++) {
        addSt(0, y, 'counter', 'st_counter');
      }

      addSt(4, 4, 'counter', 'st_counter');
      addSt(4, 5, 'counter', 'st_counter');
    };

    buildTeamStations('red', (lx) => lx);
    buildTeamStations('blue', (lx) => 18 - lx);
  }

  setupParticles() {
    this.fxSmoke = this.add.particles(0, 0, 'p_smoke', {
      speed: { min: 10, max: 28 },
      angle: { min: 245, max: 295 },
      scale: { start: 1, end: 0.2 },
      alpha: { start: 0.78, end: 0 },
      lifespan: 680,
      emitting: false
    }).setDepth(18);

    this.fxCrumbs = this.add.particles(0, 0, 'p_crumb', {
      speed: { min: 25, max: 65 },
      angle: { min: 190, max: 350 },
      scale: { start: 1, end: 0.3 },
      lifespan: 340,
      emitting: false
    }).setDepth(18);

    this.fxStars = this.add.particles(0, 0, 'p_star', {
      speed: { min: 45, max: 125 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.5, end: 0 },
      lifespan: 750,
      emitting: false
    }).setDepth(25);

    this.fxFlame = this.add.particles(0, 0, 'p_flame', {
      speed: { min: 18, max: 48 },
      angle: { min: 240, max: 300 },
      scale: { start: 1.3, end: 0.2 },
      lifespan: 420,
      emitting: false
    }).setDepth(19);

    this.fxFrost = this.add.particles(0, 0, 'p_frost', {
      speed: { min: 12, max: 35 },
      scale: { start: 1, end: 0 },
      lifespan: 600,
      emitting: false
    }).setDepth(17);

    this.fxEmber = this.add.particles(0, 0, 'p_ember', {
      speed: { min: 8, max: 22 },
      angle: { min: 250, max: 290 },
      alpha: { start: 0.9, end: 0 },
      lifespan: 900,
      emitting: false
    }).setDepth(17);
  }

  createChefEntity(id, team, x, y, label) {
    const shadow = this.add.image(x, y + 13, 'shadow_oval').setDepth(4);
    const teamRing = this.add.image(x, y + 13, team === 'red' ? 'ring_red' : 'ring_blue').setDepth(5);
    const body = this.physics.add.sprite(x, y, 'chef_down_idle_0').setDepth(8);
    body.setCollideWorldBounds(true);
    body.body.setSize(18, 16);
    body.body.setOffset(8, 18);
    if (team === 'blue') body.setTint(0xdbeafe);
    this.lit(body);

    const auraLight = this.useLights
      ? this.lights.addLight(x, y, 78, team === 'red' ? 0xffb38a : 0xa5d8ff, 0.55)
      : null;

    const heldContainer = this.add.container(x, y - 18).setDepth(11);
    const nameTag = this.add.text(x, y - 28, label, {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: team === 'red' ? '#fecaca' : '#bfdbfe',
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(15);

    this.physics.add.collider(body, this.wallGroup);

    return {
      id,
      team,
      sprite: body,
      shadow,
      teamRing,
      auraLight,
      heldContainer,
      nameTag,
      held: null,
      dirX: 0,
      dirY: 1,
      moving: false,
      animClock: 0,
      dashTime: 0,
      dashCooldown: 0,
      pushVx: 0,
      pushVy: 0,
      interacting: false,
      aiTimer: 0
    };
  }

  setupChefs() {
    this.chefRed = this.createChefEntity('local_red', 'red', 2.5 * TILE, 5.5 * TILE, 'P1 紅廚');
    this.chefBlue = this.createChefEntity('local_blue', 'blue', 16.5 * TILE, 5.5 * TILE, 'P2 藍廚');
    this.chefs = [this.chefRed, this.chefBlue];

    this.physics.add.collider(this.chefRed.sprite, this.chefBlue.sprite, () => {
      this.handleChefBump(this.chefRed, this.chefBlue);
    });
  }

  handleChefBump(a, b) {
    const dx = b.sprite.x - a.sprite.x;
    const dy = b.sprite.y - a.sprite.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = dx / len;
    const ny = dy / len;
    const force = (a.dashTime > 0 || b.dashTime > 0) ? 260 : 95;
    a.pushVx = -nx * force;
    a.pushVy = -ny * force;
    b.pushVx = nx * force;
    b.pushVy = ny * force;
    if (a.dashTime > 0 || b.dashTime > 0) {
      this.cameras.main.shake(110, 0.007);
      window.SFX.dash();
    }
  }

  setupInputs() {
    this.keys = this.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      shiftL: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
      period: Phaser.Input.Keyboard.KeyCodes.PERIOD,
      comma: Phaser.Input.Keyboard.KeyCodes.COMMA,
      slash: Phaser.Input.Keyboard.KeyCodes.FORWARD_SLASH
    });
    this.rightShiftJust = false;
    this.input.keyboard.on('keydown', (ev) => {
      if (ev.code === 'ShiftRight') this.rightShiftJust = true;
    });
    this.prevPadBtn = {};
  }

  setupAmbientTimers() {
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (!this.matchActive) return;
        if (window.NET.mode === 'local' || window.NET.isHost) {
          this.timeLeft = Math.max(0, this.timeLeft - 1);
          if (this.orders.length < 4 && Math.random() < 0.42) {
            this.spawnSharedOrder();
          }
          if (this.timeLeft <= 0) {
            this.finishMatch();
          }
        }
        updateHUDClockAndScores(this);
      }
    });
  }

  spawnFloatingScore(x, y, text, color = '#fde047') {
    const txt = this.add.text(x, y - 10, text, {
      fontFamily: 'monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color,
      stroke: '#000000',
      strokeThickness: 3
    }).setOrigin(0.5).setDepth(28);
    this.tweens.add({
      targets: txt,
      y: y - 36,
      alpha: 0,
      scale: 1.15,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy()
    });
  }

  playMicroSquash(chef) {
    this.tweens.add({
      targets: chef.sprite,
      scaleX: 1.14,
      scaleY: 0.88,
      duration: 65,
      yoyo: true,
      ease: 'Quad.easeOut'
    });
  }

  resetMatch() {
    this.scores = { red: 0, blue: 0 };
    this.combos = { red: 1, blue: 1 };
    this.streaks = { red: 0, blue: 0 };
    this.completedCount = { red: 0, blue: 0 };
    this.sabotageState = {
      red: { iceTimer: 0, beltBoost: 0 },
      blue: { iceTimer: 0, beltBoost: 0 }
    };
    this.timeLeft = 150;
    this.orders = [];
    this.thrownItems.forEach((t) => { t.sprite.destroy(); t.shadow.destroy(); });
    this.thrownItems = [];

    this.stations.forEach((st) => {
      st.onFire = false;
      st.progress = 0;
      st.burnProgress = 0;
      if (st.type === 'stove') {
        st.item = { kind: 'pan', content: null, cook: 0, burn: 0 };
      } else if (st.type === 'plates') {
        st.item = { kind: 'plate_stack', count: 3 };
      } else if (st.gx === 5 || st.gx === 13) {
        if (st.gy === 0) st.item = { kind: 'extinguisher' };
        else if (st.gy === 10) st.item = { kind: 'plate', ings: [] };
        else st.item = null;
      } else {
        st.item = null;
      }
      this.renderStationItem(st);
      st.uiGraphics.clear();
    });

    this.chefRed.sprite.setPosition(2.5 * TILE, 5.5 * TILE);
    this.chefRed.held = null;
    this.renderChefHeld(this.chefRed);

    this.chefBlue.sprite.setPosition(16.5 * TILE, 5.5 * TILE);
    this.chefBlue.held = null;
    this.renderChefHeld(this.chefBlue);

    if (window.NET.mode === 'online') {
      const myChef = window.NET.team === 'red' ? this.chefRed : this.chefBlue;
      myChef.nameTag.setText(window.NET.nickname);
    } else {
      this.chefRed.nameTag.setText(window.NET.nickname || 'P1 紅廚');
      this.chefBlue.nameTag.setText(this.blueBotEnabled ? '🤖 AI 藍廚' : 'P2 藍廚');
    }

    if (window.NET.mode === 'local' || window.NET.isHost) {
      this.spawnSharedOrder(0);
      this.spawnSharedOrder(1);
      this.spawnSharedOrder(2);
    }

    this.matchActive = true;
    updateHUDClockAndScores(this);
    renderOrderQueueDOM(this.orders);
  }

  spawnSharedOrder(forceIdx = null) {
    if (this.orders.length >= 5) return;
    const rec = forceIdx !== null
      ? RECIPES[forceIdx % RECIPES.length]
      : RECIPES[Math.floor(Math.random() * RECIPES.length)];
    this.orders.push({
      uid: 'ord_' + Math.random().toString(36).slice(2, 7),
      recipeId: rec.id,
      name: rec.name,
      points: rec.points,
      badges: rec.badges,
      ingredients: rec.ingredients,
      remaining: rec.duration,
      maxTime: rec.duration
    });
    renderOrderQueueDOM(this.orders);
  }

  finishMatch() {
    this.matchActive = false;
    showResultModal(this);
  }

  getItemTextureKey(item) {
    if (!item) return null;
    switch (item.kind) {
      case 'tomato': return 'item_tomato';
      case 'tomato_chopped': return 'item_tomato_chopped';
      case 'lettuce': return 'item_lettuce';
      case 'lettuce_chopped': return 'item_lettuce_chopped';
      case 'meat_raw': return 'item_meat_raw';
      case 'meat_cooked': return 'item_meat_cooked';
      case 'meat_burnt': return 'item_meat_burnt';
      case 'bun': return 'item_bun';
      case 'plate_dirty': return 'item_plate_dirty';
      case 'extinguisher': return 'item_extinguisher';
      case 'plate':
        return (item.ings && item.ings.includes('bun') && item.ings.length >= 3)
          ? 'item_burger_done'
          : 'item_plate';
      case 'pan': return 'item_pan';
      default: return 'item_plate';
    }
  }

  populateItemVisual(container, item) {
    container.removeAll(true);
    if (!item) return;

    if (item.kind === 'plate_stack') {
      for (let i = 0; i < item.count; i++) {
        container.add(this.add.image(0, -i * 3, 'item_plate'));
      }
      return;
    }

    if (item.kind === 'pan') {
      container.add(this.add.image(0, 0, 'item_pan'));
      if (item.content) {
        container.add(this.add.image(0, -2, this.getItemTextureKey({ kind: item.content })));
      }
      return;
    }

    if (item.kind === 'plate') {
      if (item.ings && item.ings.includes('bun') && item.ings.length >= 3) {
        container.add(this.add.image(0, -1, 'item_burger_done'));
      } else {
        container.add(this.add.image(0, 0, 'item_plate'));
        (item.ings || []).forEach((ing, idx) => {
          container.add(this.add.image(0, -2 - idx * 3, this.getItemTextureKey({ kind: ing })).setScale(0.84));
        });
      }
      return;
    }

    const key = this.getItemTextureKey(item);
    if (key) container.add(this.add.image(0, 0, key));
  }

  renderStationItem(st) {
    this.populateItemVisual(st.itemContainer, st.item);
  }

  getChefDirName(chef) {
    if (Math.abs(chef.dirX) > Math.abs(chef.dirY)) {
      return chef.dirX < 0 ? 'left' : 'right';
    }
    return chef.dirY < 0 ? 'up' : 'down';
  }

  updateChefAnimation(chef, dt) {
    chef.animClock += dt * (chef.dashTime > 0 ? 15 : chef.moving ? 9 : 2.2);
    const frameIdx = Math.floor(chef.animClock) % 2;

    const frontSt = chef.interacting ? this.getFrontStation(chef) : null;
    if (chef.interacting && frontSt && frontSt.type === 'chop' && frontSt.item) {
      const chopKey = `chef_chop_${frameIdx}`;
      if (this.textures.exists(chopKey) && chef.sprite.texture.key !== chopKey) {
        chef.sprite.setTexture(chopKey);
      }
      return;
    }

    const d = this.getChefDirName(chef);
    let action = 'idle';
    if (chef.held) action = 'carry';
    else if (chef.moving) action = 'walk';

    const key = `chef_${d}_${action}_${frameIdx}`;
    if (this.textures.exists(key) && chef.sprite.texture.key !== key) {
      chef.sprite.setTexture(key);
    }
  }

  renderChefHeld(chef) {
    this.populateItemVisual(chef.heldContainer, chef.held);
    this.updateChefAnimation(chef, 0);
  }

  getFrontStation(chef) {
    const reachX = chef.sprite.x + chef.dirX * 22;
    const reachY = chef.sprite.y + chef.dirY * 22;
    let best = null;
    let bestDist = 30;
    for (const st of this.stations) {
      const d = Phaser.Math.Distance.Between(reachX, reachY, st.x, st.y);
      if (d < bestDist) {
        bestDist = d;
        best = st;
      }
    }
    return best;
  }

  tryPickupOrPlace(chef) {
    if (!this.matchActive) return;

    if (window.NET.mode === 'online' && !window.NET.isHost) {
      const st = this.getFrontStation(chef);
      if (st) {
        window.NET.broadcast('station_req', {
          playerId: window.NET.playerId,
          team: chef.team,
          stationId: st.id,
          action: 'pick_place',
          held: chef.held
        });
      }
      return;
    }

    const st = this.getFrontStation(chef);
    if (!st) return;
    this.executePickPlace(chef, st);
  }

  canPlateAccept(plateItem, ingKind) {
    const allowed = ['bun', 'meat_cooked', 'lettuce_chopped', 'tomato_chopped'];
    return allowed.includes(ingKind) && !plateItem.ings.includes(ingKind);
  }

  executePickPlace(chef, st) {
    if (st.onFire) return;

    if (!chef.held) {
      if (st.type === 'crate_tomato') chef.held = { kind: 'tomato' };
      else if (st.type === 'crate_meat') chef.held = { kind: 'meat_raw' };
      else if (st.type === 'crate_lettuce') chef.held = { kind: 'lettuce' };
      else if (st.type === 'crate_bun') chef.held = { kind: 'bun' };
      else if (st.item) {
        if (st.item.kind === 'plate_stack' && st.item.count > 0) {
          st.item.count--;
          if (st.item.count <= 0) st.item = null;
          chef.held = { kind: 'plate', ings: [] };
        } else {
          chef.held = st.item;
          st.item = null;
          st.progress = 0;
        }
      }
      if (chef.held) {
        window.SFX.pickup();
        this.playMicroSquash(chef);
        this.renderStationItem(st);
        this.renderChefHeld(chef);
      }
      return;
    }

    const held = chef.held;

    if (st.type === 'trash') {
      if (held.kind === 'plate') held.ings = [];
      else if (held.kind === 'pan') { held.content = null; held.cook = 0; held.burn = 0; }
      else if (held.kind !== 'extinguisher' && held.kind !== 'plate_dirty') chef.held = null;
      window.SFX.pickup();
      this.playMicroSquash(chef);
      this.renderChefHeld(chef);
      return;
    }

    if (st.type === 'serve' && held.kind === 'plate' && held.ings.length > 0) {
      this.evaluateServePlate(st.team, held);
      chef.held = null;
      this.playMicroSquash(chef);
      this.renderChefHeld(chef);
      this.time.delayedCall(4000, () => {
        const ret = this.stations.find((s) => s.team === st.team && s.type === 'return');
        if (ret && !ret.item) {
          ret.item = { kind: 'plate_dirty' };
          this.renderStationItem(ret);
        }
      });
      return;
    }

    if (st.type === 'sink' && held.kind === 'plate_dirty' && !st.item) {
      st.item = held;
      st.progress = 0;
      chef.held = null;
      window.SFX.pickup();
      this.playMicroSquash(chef);
      this.renderStationItem(st);
      this.renderChefHeld(chef);
      return;
    }

    if (held.kind === 'plate' && st.item && st.item.kind === 'pan' && st.item.content) {
      if (this.canPlateAccept(held, st.item.content)) {
        held.ings.push(st.item.content);
        st.item.content = null;
        st.item.cook = 0;
        st.item.burn = 0;
        window.SFX.pickup();
        this.playMicroSquash(chef);
        this.renderStationItem(st);
        this.renderChefHeld(chef);
      }
      return;
    }

    if (held.kind === 'plate' && st.item && this.canPlateAccept(held, st.item.kind)) {
      held.ings.push(st.item.kind);
      st.item = null;
      st.progress = 0;
      window.SFX.pickup();
      this.playMicroSquash(chef);
      this.renderStationItem(st);
      this.renderChefHeld(chef);
      return;
    }

    if (held.kind === 'pan' && held.content && st.item && st.item.kind === 'plate') {
      if (this.canPlateAccept(st.item, held.content)) {
        st.item.ings.push(held.content);
        held.content = null;
        held.cook = 0;
        held.burn = 0;
        window.SFX.pickup();
        this.playMicroSquash(chef);
        this.renderStationItem(st);
        this.renderChefHeld(chef);
      }
      return;
    }

    if (held.kind === 'meat_raw' && st.item && st.item.kind === 'pan' && !st.item.content) {
      st.item.content = 'meat_raw';
      st.item.cook = 0;
      st.item.burn = 0;
      chef.held = null;
      window.SFX.sizzle();
      this.playMicroSquash(chef);
      this.renderStationItem(st);
      this.renderChefHeld(chef);
      return;
    }

    if (st.item && st.item.kind === 'plate' && this.canPlateAccept(st.item, held.kind)) {
      st.item.ings.push(held.kind);
      chef.held = null;
      window.SFX.pickup();
      this.playMicroSquash(chef);
      this.renderStationItem(st);
      this.renderChefHeld(chef);
      return;
    }

    if (!st.item && ['counter', 'chop', 'stove'].includes(st.type)) {
      if (st.type === 'stove' && held.kind !== 'pan') return;
      st.item = held;
      st.progress = 0;
      chef.held = null;
      window.SFX.pickup();
      this.playMicroSquash(chef);
      this.renderStationItem(st);
      this.renderChefHeld(chef);
    }
  }

  tryThrowOrExtinguish(chef) {
    if (!this.matchActive || !chef.held) return false;

    if (chef.held.kind === 'extinguisher') {
      const st = this.getFrontStation(chef);
      this.fxSmoke.explode(8, chef.sprite.x + chef.dirX * 22, chef.sprite.y + chef.dirY * 22);
      if (st && st.onFire) {
        st.onFire = false;
        st.burnProgress = 0;
        if (st.item && st.item.kind === 'pan') st.item.burn = 0;
        window.SFX.dash();
      }
      return true;
    }

    const throwable = ['tomato', 'tomato_chopped', 'lettuce', 'lettuce_chopped', 'meat_raw', 'meat_cooked', 'bun'];
    if (!throwable.includes(chef.held.kind)) return false;

    const item = chef.held;
    chef.held = null;
    this.renderChefHeld(chef);
    window.SFX.throwItem();

    const spr = this.add.image(chef.sprite.x, chef.sprite.y - 10, this.getItemTextureKey(item)).setDepth(16);
    const shd = this.add.image(chef.sprite.x, chef.sprite.y + 8, 'shadow_oval').setScale(0.65).setDepth(4);
    this.thrownItems.push({
      item,
      owner: chef,
      sprite: spr,
      shadow: shd,
      x: chef.sprite.x,
      y: chef.sprite.y,
      vx: (chef.dirX || 0) * 260,
      vy: (chef.dirY || 0) * 260,
      life: 0.48
    });
    return true;
  }

  evaluateServePlate(team, plate) {
    const key = canonicalKey(plate.ings);
    const idx = this.orders.findIndex((o) => canonicalKey(o.ingredients) === key);

    const serveSt = this.stations.find((s) => s.team === team && s.type === 'serve');
    if (idx !== -1) {
      const ord = this.orders.splice(idx, 1)[0];
      const speedRatio = ord.remaining / ord.maxTime;
      const tip = Math.round(speedRatio * 35);
      const pts = (ord.points + tip) * this.combos[team];

      this.scores[team] += pts;
      this.completedCount[team]++;
      this.streaks[team]++;
      this.combos[team] = Math.min(4, 1 + Math.floor(this.streaks[team] / 2));

      window.SFX.ding(this.combos[team]);
      if (serveSt) {
        this.fxStars.explode(24, serveSt.x, serveSt.y);
        this.spawnFloatingScore(serveSt.x, serveSt.y, `+${pts} (x${this.combos[team]})`, '#fde047');
      }

      const boxEl = document.getElementById(team === 'red' ? 'hud-red-box' : 'hud-blue-box');
      if (boxEl) {
        boxEl.animate([
          { transform: 'scale(1)' },
          { transform: 'scale(1.18)' },
          { transform: 'scale(1)' }
        ], { duration: 240 });
      }
      if (this.timeLeft <= 15 || speedRatio > 0.65) {
        this.cameras.main.shake(120, 0.006);
      }

      if (this.streaks[team] >= 2 && speedRatio >= 0.35) {
        const opp = team === 'red' ? 'blue' : 'red';
        const sabKind = this.streaks[team] % 2 === 0 ? 'ice' : 'belt';
        this.applySabotage(opp, sabKind, true);
      }

      if (window.NET.mode === 'local' || window.NET.isHost) {
        this.spawnSharedOrder();
      }
    } else {
      this.streaks[team] = 0;
      this.combos[team] = 1;
      window.SFX.alarm();
      if (serveSt) this.spawnFloatingScore(serveSt.x, serveSt.y, '配方不符!', '#f87171');
    }

    renderOrderQueueDOM(this.orders);
    updateHUDClockAndScores(this);
  }

  applySabotage(targetTeam, kind = 'ice', shouldBroadcast = false) {
    if (kind === 'belt') this.sabotageState[targetTeam].beltBoost = 8.0;
    else this.sabotageState[targetTeam].iceTimer = 8.0;

    window.SFX.sabotage();
    this.cameras.main.shake(160, 0.008);

    const banner = document.getElementById('sabotage-banner');
    if (banner) {
      const teamName = targetTeam === 'red' ? '紅隊' : '藍隊';
      banner.textContent = kind === 'belt'
        ? `⚡ 連擊干擾觸發！${teamName}廚房輸送帶暴走加速 8 秒！`
        : `❄️ 連擊干擾觸發！${teamName}廚房地板結冰打滑 8 秒！`;
      banner.classList.add('active');
      clearTimeout(this._sabBannerTimer);
      this._sabBannerTimer = setTimeout(() => banner.classList.remove('active'), 3200);
    }

    if (shouldBroadcast && window.NET.mode === 'online') {
      window.NET.broadcast('sabotage', { targetTeam, kind });
    }
  }

  handleHostStationRequest(req) {
    const st = this.stations.find((s) => s.id === req.stationId);
    if (!st) return;
    const dummyChef = req.team === 'red' ? this.chefRed : this.chefBlue;
    this.executePickPlace(dummyChef, st);
  }

  onRemotePlayerPos(data) {
    let rc = this.remoteChefs.get(data.id);
    if (!rc) {
      const targetChef = (window.NET.mode === 'online' && data.team !== window.NET.team)
        ? (data.team === 'red' ? this.chefRed : this.chefBlue)
        : this.createChefEntity(data.id, data.team, data.x, data.y, data.nickname || 'Chef');
      rc = { chef: targetChef, tx: data.x, ty: data.y };
      this.remoteChefs.set(data.id, rc);
    }
    const dx = data.x - rc.chef.sprite.x;
    const dy = data.y - rc.chef.sprite.y;
    rc.chef.moving = Math.hypot(dx, dy) > 1.5;
    if (rc.chef.moving) {
      rc.chef.dirX = dx;
      rc.chef.dirY = dy;
    }
    rc.tx = data.x;
    rc.ty = data.y;
    rc.chef.nameTag.setText(data.nickname || 'Remote');
    if (JSON.stringify(rc.chef.held) !== JSON.stringify(data.held)) {
      rc.chef.held = data.held;
      this.renderChefHeld(rc.chef);
    }
  }

  applyHostWorldSync(snap) {
    if (!snap) return;
    this.timeLeft = snap.timeLeft;
    this.scores = snap.scores;
    this.combos = snap.combos;
    if (snap.orders) {
      this.orders = snap.orders;
      renderOrderQueueDOM(this.orders);
    }
    updateHUDClockAndScores(this);
  }

  update(time, delta) {
    const dt = delta / 1000;

    if (this.useLights && this.hearthRed && this.hearthBlue) {
      const flick = Math.sin(time * 0.012) * 0.18 + Math.cos(time * 0.027) * 0.1;
      this.hearthRed.setIntensity(1.35 + flick);
      this.hearthBlue.setIntensity(1.15 - flick * 0.8);
      if (Math.random() < 0.05) {
        this.fxEmber.explode(1, 2.7 * TILE + (Math.random() - 0.5) * 14, 1.3 * TILE);
        this.fxEmber.explode(1, 16.3 * TILE + (Math.random() - 0.5) * 14, 1.3 * TILE);
      }
    }

    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    const padBadge = document.getElementById('gamepad-indicator');
    if (padBadge) {
      padBadge.textContent = pads.length > 0 ? `🎮 已連接 ${pads.length} 支手把` : '🎮 鍵盤 / 手把 / 觸控就緒';
    }

    if (this.matchActive) {
      this.updateLocalControls(dt, pads);
      this.updateStationsAndLights(dt);
      this.updateThrownItems(dt);
      this.updateOrdersTimer(dt);
      if (window.NET.mode === 'local' && this.blueBotEnabled && pads.length < 2) {
        this.updateBlueBotAI(dt);
      }
      this.updateNetworking(dt);
    }

    this.remoteChefs.forEach((rc) => {
      rc.chef.sprite.x = Phaser.Math.Linear(rc.chef.sprite.x, rc.tx, 0.28);
      rc.chef.sprite.y = Phaser.Math.Linear(rc.chef.sprite.y, rc.ty, 0.28);
    });

    const allChefs = [...this.chefs, ...Array.from(this.remoteChefs.values()).map((r) => r.chef)];
    allChefs.forEach((c) => {
      this.updateChefAnimation(c, dt);
      const bob = c.moving ? Math.abs(Math.sin(c.animClock * Math.PI)) * 1.4 : 0;
      c.shadow.setPosition(c.sprite.x, c.sprite.y + 14);
      c.teamRing.setPosition(c.sprite.x, c.sprite.y + 14);
      c.heldContainer.setPosition(c.sprite.x, c.sprite.y - 17 - bob);
      c.nameTag.setPosition(c.sprite.x, c.sprite.y - 29 - bob);
      if (c.auraLight) c.auraLight.setPosition(c.sprite.x, c.sprite.y);
    });
  }

  readPadEdge(padIdx, btnIdx) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads[padIdx];
    const key = `${padIdx}_${btnIdx}`;
    const pressed = !!(p && p.buttons[btnIdx] && p.buttons[btnIdx].pressed);
    const just = pressed && !this.prevPadBtn[key];
    this.prevPadBtn[key] = pressed;
    return { pressed, just };
  }

  driveChef(chef, input, dt) {
    if (chef.dashCooldown > 0) chef.dashCooldown -= dt;
    if (chef.dashTime > 0) chef.dashTime -= dt;

    let mx = input.mx;
    let my = input.my;
    const len = Math.hypot(mx, my);
    if (len > 0.15) {
      mx /= len;
      my /= len;
      chef.dirX = mx;
      chef.dirY = my;
      chef.moving = true;
    } else {
      mx = 0;
      my = 0;
      chef.moving = false;
    }

    if (input.dashJust && chef.dashCooldown <= 0 && (mx !== 0 || my !== 0)) {
      chef.dashTime = 0.15;
      chef.dashCooldown = 0.75;
      window.SFX.dash();
      this.fxSmoke.explode(5, chef.sprite.x, chef.sprite.y + 10);
    }

    const baseSpeed = chef.dashTime > 0 ? 275 : 128;
    const onIce = this.sabotageState[chef.team].iceTimer > 0;
    const beltPush = (this.sabotageState[chef.team].beltBoost > 0 && chef.sprite.y > 7.5 * TILE)
      ? (chef.team === 'red' ? 72 : -72)
      : 0;

    if (onIce) {
      const curVx = chef.sprite.body.velocity.x;
      const curVy = chef.sprite.body.velocity.y;
      chef.sprite.setVelocity(
        Phaser.Math.Linear(curVx, mx * baseSpeed * 1.18 + chef.pushVx + beltPush, 0.06),
        Phaser.Math.Linear(curVy, my * baseSpeed * 1.18 + chef.pushVy, 0.06)
      );
    } else {
      chef.sprite.setVelocity(mx * baseSpeed + chef.pushVx + beltPush, my * baseSpeed + chef.pushVy);
    }

    chef.pushVx *= 0.85;
    chef.pushVy *= 0.85;

    if (input.pickJust) this.tryPickupOrPlace(chef);
    if (input.interactJust && chef.held) this.tryThrowOrExtinguish(chef);
    chef.interacting = input.interactHeld && !chef.held;
  }

  updateLocalControls(dt, pads) {
    const p0 = pads[0];
    const touchMx = (TouchState.left ? -1 : 0) + (TouchState.right ? 1 : 0);
    const touchMy = (TouchState.up ? -1 : 0) + (TouchState.down ? 1 : 0);

    const p1Mx = (this.keys.a.isDown ? -1 : 0) + (this.keys.d.isDown ? 1 : 0) + touchMx + (p0 ? (Math.abs(p0.axes[0]) > 0.2 ? p0.axes[0] : 0) : 0);
    const p1My = (this.keys.w.isDown ? -1 : 0) + (this.keys.s.isDown ? 1 : 0) + touchMy + (p0 ? (Math.abs(p0.axes[1]) > 0.2 ? p0.axes[1] : 0) : 0);
    const g0A = this.readPadEdge(0, 0);
    const g0X = this.readPadEdge(0, 2);
    const g0B = this.readPadEdge(0, 1);

    const tPick = TouchState.pickJust;
    const tInteract = TouchState.interactJust;
    const tDash = TouchState.dashJust;
    TouchState.pickJust = false;
    TouchState.interactJust = false;
    TouchState.dashJust = false;

    const activePrimaryChef = (window.NET.mode === 'online' && window.NET.team === 'blue') ? this.chefBlue : this.chefRed;
    this.driveChef(activePrimaryChef, {
      mx: p1Mx,
      my: p1My,
      pickJust: Phaser.Input.Keyboard.JustDown(this.keys.space) || g0A.just || tPick,
      interactJust: Phaser.Input.Keyboard.JustDown(this.keys.e) || g0X.just || tInteract,
      interactHeld: this.keys.e.isDown || g0X.pressed || TouchState.interactHeld,
      dashJust: Phaser.Input.Keyboard.JustDown(this.keys.shiftL) || g0B.just || tDash
    }, dt);

    if (window.NET.mode === 'local') {
      const p1 = pads[1];
      const arrowUsed = this.keys.left.isDown || this.keys.right.isDown || this.keys.up.isDown || this.keys.down.isDown;
      if (!this.blueBotEnabled || arrowUsed || p1) {
        if (arrowUsed) this.blueBotEnabled = false;
        const p2Mx = (this.keys.left.isDown ? -1 : 0) + (this.keys.right.isDown ? 1 : 0) + (p1 ? (Math.abs(p1.axes[0]) > 0.2 ? p1.axes[0] : 0) : 0);
        const p2My = (this.keys.up.isDown ? -1 : 0) + (this.keys.down.isDown ? 1 : 0) + (p1 ? (Math.abs(p1.axes[1]) > 0.2 ? p1.axes[1] : 0) : 0);
        const g1A = this.readPadEdge(1, 0);
        const g1X = this.readPadEdge(1, 2);
        const g1B = this.readPadEdge(1, 1);
        const rShift = this.rightShiftJust;
        this.rightShiftJust = false;

        this.driveChef(this.chefBlue, {
          mx: p2Mx,
          my: p2My,
          pickJust: Phaser.Input.Keyboard.JustDown(this.keys.enter) || g1A.just,
          interactJust: Phaser.Input.Keyboard.JustDown(this.keys.period) || g1X.just,
          interactHeld: this.keys.period.isDown || g1X.pressed,
          dashJust: rShift || Phaser.Input.Keyboard.JustDown(this.keys.comma) || Phaser.Input.Keyboard.JustDown(this.keys.slash) || g1B.just
        }, dt);
      }
    }
  }

  updateBlueBotAI(dt) {
    const bot = this.chefBlue;
    const findSt = (fn) => this.stations.find((s) => s.team === 'blue' && fn(s));
    const targetOrder = this.orders[0] || RECIPES[0];
    const plateSt = findSt((s) => s.item && s.item.kind === 'plate');
    const stoveCooking = findSt((s) => s.type === 'stove' && s.item && s.item.kind === 'pan' && s.item.content === 'meat_cooked');
    const fireSt = findSt((s) => s.onFire);

    let goalSt = null;
    let mode = 'pick_place';

    if (fireSt) {
      if (!bot.held || bot.held.kind !== 'extinguisher') goalSt = findSt((s) => s.item && s.item.kind === 'extinguisher');
      else { goalSt = fireSt; mode = 'extinguish'; }
    } else if (bot.held && bot.held.kind === 'extinguisher') {
      goalSt = findSt((s) => s.type === 'counter' && !s.item);
    } else if (!plateSt && (!bot.held || bot.held.kind !== 'plate')) {
      const dirtyInSink = findSt((s) => s.type === 'sink' && s.item);
      const dirtyRet = findSt((s) => s.type === 'return' && s.item);
      const stackSt = findSt((s) => s.type === 'plates' && s.item);
      if (stackSt) goalSt = stackSt;
      else if (dirtyInSink) { goalSt = dirtyInSink; mode = 'hold_work'; }
      else if (dirtyRet && !bot.held) goalSt = dirtyRet;
    } else if (bot.held && bot.held.kind === 'plate_dirty') {
      goalSt = findSt((s) => s.type === 'sink' && !s.item);
    } else if (bot.held && bot.held.kind === 'plate') {
      if (canonicalKey(bot.held.ings) === canonicalKey(targetOrder.ingredients)) goalSt = findSt((s) => s.type === 'serve');
      else goalSt = findSt((s) => s.type === 'counter' && !s.item);
    } else if (plateSt) {
      const missing = targetOrder.ingredients.find((req) => !plateSt.item.ings.includes(req));
      if (!missing) goalSt = plateSt;
      else if (bot.held) {
        if (bot.held.kind === missing) goalSt = plateSt;
        else if (bot.held.kind === 'tomato' || bot.held.kind === 'lettuce') goalSt = findSt((s) => s.type === 'chop' && !s.item);
        else if (bot.held.kind === 'meat_raw') goalSt = findSt((s) => s.type === 'stove' && s.item && s.item.kind === 'pan' && !s.item.content);
        else goalSt = findSt((s) => s.type === 'trash');
      } else {
        const readyOnBoard = findSt((s) => s.type === 'chop' && s.item && s.item.kind === missing);
        const rawOnBoard = findSt((s) => s.type === 'chop' && s.item && (s.item.kind === 'tomato' || s.item.kind === 'lettuce'));
        if (readyOnBoard) goalSt = readyOnBoard;
        else if (rawOnBoard) { goalSt = rawOnBoard; mode = 'hold_work'; }
        else if (missing === 'meat_cooked' && stoveCooking) goalSt = plateSt;
        else if (missing === 'bun') goalSt = findSt((s) => s.type === 'crate_bun');
        else if (missing === 'tomato_chopped') goalSt = findSt((s) => s.type === 'crate_tomato');
        else if (missing === 'lettuce_chopped') goalSt = findSt((s) => s.type === 'crate_lettuce');
        else if (missing === 'meat_cooked') {
          const panBusy = findSt((s) => s.type === 'stove' && s.item && s.item.content === 'meat_raw');
          if (!panBusy) goalSt = findSt((s) => s.type === 'crate_meat');
        }
      }
    }

    if (!goalSt) {
      bot.moving = false;
      bot.sprite.setVelocity(0, 0);
      return;
    }

    let standX = goalSt.x;
    let standY = goalSt.y;
    if (goalSt.gy === 0) standY = goalSt.y + TILE;
    else if (goalSt.gy === 10) standY = goalSt.y - TILE;
    else if (goalSt.gx === 18) standX = goalSt.x - TILE;
    else standX = goalSt.x + TILE;

    const dx = standX - bot.sprite.x;
    const dy = standY - bot.sprite.y;
    const dist = Math.hypot(dx, dy);

    bot.aiTimer -= dt;
    if (dist > 8) {
      bot.dirX = dx / dist;
      bot.dirY = dy / dist;
      bot.moving = true;
      bot.sprite.setVelocity(bot.dirX * 102, bot.dirY * 102);
      bot.interacting = false;
    } else {
      bot.moving = false;
      bot.sprite.setVelocity(0, 0);
      bot.dirX = Math.sign(goalSt.x - bot.sprite.x);
      bot.dirY = Math.sign(goalSt.y - bot.sprite.y);
      if (mode === 'hold_work') bot.interacting = true;
      else if (mode === 'extinguish' && bot.aiTimer <= 0) { this.tryThrowOrExtinguish(bot); bot.aiTimer = 0.35; }
      else if (bot.aiTimer <= 0) { this.executePickPlace(bot, goalSt); bot.aiTimer = 0.28; }
    }
  }

  updateStationsAndLights(dt) {
    ['red', 'blue'].forEach((tm) => {
      if (this.sabotageState[tm].beltBoost > 0) {
        this.sabotageState[tm].beltBoost = Math.max(0, this.sabotageState[tm].beltBoost - dt);
      }
      if (this.sabotageState[tm].iceTimer > 0) {
        this.sabotageState[tm].iceTimer = Math.max(0, this.sabotageState[tm].iceTimer - dt);
        this.iceOverlays[tm].setAlpha(0.24);
        if (Math.random() < 0.25) {
          const rx = (tm === 'red' ? 1.5 + Math.random() * 6 : 11.5 + Math.random() * 6) * TILE;
          const ry = (1.5 + Math.random() * 8) * TILE;
          this.fxFrost.explode(1, rx, ry);
        }
      } else {
        this.iceOverlays[tm].setAlpha(0);
      }
    });

    for (const st of this.stations) {
      st.uiGraphics.clear();

      if (st.light) {
        if (st.onFire) {
          st.light.setColor(0xff2200).setIntensity(2.3 + Math.sin(performance.now() * 0.025) * 0.6);
        } else if (st.item && st.item.kind === 'pan' && st.item.content) {
          st.light.setColor(0xff8c2b).setIntensity(1.75 + Math.random() * 0.35);
        } else {
          st.light.setColor(0xff9d4d).setIntensity(0.85);
        }
      }

      if (st.onFire) {
        if (Math.random() < 0.35) {
          this.fxFlame.explode(2, st.x, st.y - 6);
          this.fxSmoke.explode(1, st.x, st.y - 12);
        }
        this.drawPixelBar(st.uiGraphics, st.x, st.y - 22, 1.0, 0xef4444);
        continue;
      }

      if (st.type === 'chop' && st.item && (st.item.kind === 'tomato' || st.item.kind === 'lettuce')) {
        const activeChef = this.chefs.find((c) => c.interacting && this.getFrontStation(c) === st);
        if (activeChef) {
          st.progress += dt / 1.6;
          if (Math.random() < 0.3) {
            window.SFX.chop();
            this.fxCrumbs.explode(2, st.x, st.y - 6);
          }
          if (st.progress >= 1) {
            st.item.kind = st.item.kind === 'tomato' ? 'tomato_chopped' : 'lettuce_chopped';
            st.progress = 0;
            this.renderStationItem(st);
          }
        }
        if (st.progress > 0) this.drawPixelBar(st.uiGraphics, st.x, st.y - 20, st.progress, 0x22c55e);
      }

      if (st.type === 'sink' && st.item && st.item.kind === 'plate_dirty') {
        const activeChef = this.chefs.find((c) => c.interacting && this.getFrontStation(c) === st);
        if (activeChef) {
          st.progress += dt / 1.5;
          if (st.progress >= 1) {
            st.item = { kind: 'plate', ings: [] };
            st.progress = 0;
            window.SFX.ding(1);
            this.renderStationItem(st);
          }
        }
        if (st.progress > 0) this.drawPixelBar(st.uiGraphics, st.x, st.y - 20, st.progress, 0x38bdf8);
      }

      if (st.type === 'stove' && st.item && st.item.kind === 'pan' && st.item.content) {
        const pan = st.item;
        if (pan.content === 'meat_raw') {
          pan.cook += dt / 4.2;
          window.SFX.sizzle();
          if (Math.random() < 0.18) this.fxSmoke.explode(1, st.x, st.y - 8);
          this.drawPixelBar(st.uiGraphics, st.x, st.y - 20, pan.cook, 0x22c55e);
          if (pan.cook >= 1) {
            pan.content = 'meat_cooked';
            pan.burn = 0;
            window.SFX.pickup();
            this.renderStationItem(st);
          }
        } else if (pan.content === 'meat_cooked') {
          pan.burn += dt / 6.5;
          if (Math.random() < 0.22) this.fxSmoke.explode(1, st.x, st.y - 10);
          const warnCol = (Math.floor(performance.now() / 160) % 2 === 0) ? 0xef4444 : 0xfbbf24;
          this.drawPixelBar(st.uiGraphics, st.x, st.y - 20, pan.burn, warnCol);
          if (pan.burn > 0.5 && Math.random() < 0.06) window.SFX.alarm();
          if (pan.burn >= 1) {
            pan.content = 'meat_burnt';
            st.onFire = true;
            window.SFX.alarm();
            this.cameras.main.shake(220, 0.01);
            this.renderStationItem(st);
          }
        }
      }
    }
  }

  drawPixelBar(g, cx, cy, ratio, colorHex) {
    const w = 24;
    const h = 5;
    const x = Math.round(cx - w / 2);
    const y = Math.round(cy);
    g.fillStyle(0x09060d, 0.92);
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(colorHex, 1);
    g.fillRect(x, y, Math.max(1, Math.round(w * Phaser.Math.Clamp(ratio, 0, 1))), h);
  }

  updateThrownItems(dt) {
    for (let i = this.thrownItems.length - 1; i >= 0; i--) {
      const t = this.thrownItems[i];
      t.life -= dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      const arc = Math.sin((t.life / 0.48) * Math.PI) * 14;
      t.sprite.setPosition(t.x, t.y - 8 - arc);
      t.shadow.setPosition(t.x, t.y + 8);

      let landed = false;
      for (const c of this.chefs) {
        if (c !== t.owner && !c.held && Phaser.Math.Distance.Between(t.x, t.y, c.sprite.x, c.sprite.y) < 18) {
          c.held = t.item;
          this.renderChefHeld(c);
          window.SFX.pickup();
          landed = true;
          break;
        }
      }

      if (!landed) {
        const hitSt = this.stations.find((s) => Phaser.Math.Distance.Between(t.x, t.y, s.x, s.y) < 15);
        if (hitSt || t.life <= 0) {
          if (hitSt && !hitSt.onFire) {
            if (!hitSt.item && ['counter', 'chop'].includes(hitSt.type)) {
              hitSt.item = t.item;
              this.renderStationItem(hitSt);
            } else if (hitSt.item && hitSt.item.kind === 'pan' && !hitSt.item.content && t.item.kind === 'meat_raw') {
              hitSt.item.content = 'meat_raw';
              hitSt.item.cook = 0;
              this.renderStationItem(hitSt);
            } else if (hitSt.item && hitSt.item.kind === 'plate' && this.canPlateAccept(hitSt.item, t.item.kind)) {
              hitSt.item.ings.push(t.item.kind);
              this.renderStationItem(hitSt);
            }
          }
          landed = true;
        }
      }

      if (landed) {
        t.sprite.destroy();
        t.shadow.destroy();
        this.thrownItems.splice(i, 1);
      }
    }
  }

  updateOrdersTimer(dt) {
    if (window.NET.mode === 'online' && !window.NET.isHost) return;
    let changed = false;
    for (let i = this.orders.length - 1; i >= 0; i--) {
      this.orders[i].remaining -= dt;
      if (this.orders[i].remaining <= 0) {
        this.orders.splice(i, 1);
        changed = true;
        window.SFX.alarm();
        this.spawnSharedOrder();
      }
    }
    this.orders.forEach((o) => {
      const bar = document.getElementById(`bar_${o.uid}`);
      const card = document.getElementById(`card_${o.uid}`);
      if (bar) {
        const pct = Math.max(0, (o.remaining / o.maxTime) * 100);
        bar.style.width = `${pct}%`;
        bar.style.backgroundColor = pct < 28 ? '#ef4444' : pct < 55 ? '#f59e0b' : '#22c55e';
      }
      if (card) card.classList.toggle('urgent', o.remaining < 10);
    });
    if (changed) renderOrderQueueDOM(this.orders);
  }

  updateNetworking(dt) {
    if (window.NET.mode !== 'online') return;
    const myChef = window.NET.team === 'blue' ? this.chefBlue : this.chefRed;
    window.NET.sendPosSync({
      nickname: window.NET.nickname,
      team: window.NET.team,
      x: Math.round(myChef.sprite.x),
      y: Math.round(myChef.sprite.y),
      held: myChef.held
    });

    if (window.NET.isHost) {
      this.hostSyncAccum += dt;
      if (this.hostSyncAccum >= 0.5) {
        this.hostSyncAccum = 0;
        window.NET.broadcast('world_sync', {
          timeLeft: this.timeLeft,
          scores: this.scores,
          combos: this.combos,
          orders: this.orders
        });
      }
    }
  }
}

let phaserGame = null;

function renderOrderQueueDOM(orders) {
  const wrap = document.getElementById('order-queue');
  if (!wrap) return;
  wrap.innerHTML = orders.map((o) => {
    const pct = Math.max(0, Math.round((o.remaining / o.maxTime) * 100));
    const badgesHtml = o.badges.map((b) => `<span class="ing-badge">${b}</span>`).join('');
    return `
      <div class="order-card ${o.remaining < 10 ? 'urgent' : ''}" id="card_${o.uid}">
        <div class="order-timer-bar">
          <div class="order-timer-fill" id="bar_${o.uid}" style="width:${pct}%"></div>
        </div>
        <div class="order-title">
          <span>🍔 ${o.name}</span>
          <span class="order-pts">+${o.points}</span>
        </div>
        <div class="order-ings">${badgesHtml}</div>
      </div>
    `;
  }).join('');
}

function updateHUDClockAndScores(scene) {
  const mins = String(Math.floor(scene.timeLeft / 60)).padStart(2, '0');
  const secs = String(scene.timeLeft % 60).padStart(2, '0');
  const clockEl = document.getElementById('match-clock');
  if (clockEl) {
    clockEl.textContent = `${mins}:${secs}`;
    clockEl.classList.toggle('danger', scene.timeLeft <= 20);
  }
  document.getElementById('score-red').textContent = scene.scores.red;
  document.getElementById('score-blue').textContent = scene.scores.blue;
  document.getElementById('combo-red').textContent = `x${scene.combos.red} 連擊`;
  document.getElementById('combo-blue').textContent = `x${scene.combos.blue} 連擊`;
}

function showResultModal(scene) {
  const modal = document.getElementById('result-modal');
  const winnerEl = document.getElementById('result-winner-text');
  document.getElementById('final-red').textContent = scene.scores.red;
  document.getElementById('final-blue').textContent = scene.scores.blue;
  document.getElementById('final-red-orders').textContent = `完成 ${scene.completedCount.red} 單`;
  document.getElementById('final-blue-orders').textContent = `完成 ${scene.completedCount.blue} 單`;

  if (scene.scores.red > scene.scores.blue) {
    winnerEl.textContent = '🔥 紅隊廚房獲勝！RED WINS!';
    winnerEl.style.color = '#f87171';
  } else if (scene.scores.blue > scene.scores.red) {
    winnerEl.textContent = '❄️ 藍隊廚房獲勝！BLUE WINS!';
    winnerEl.style.color = '#60a5fa';
  } else {
    winnerEl.textContent = '🤝 勢均力敵！平手 DRAW!';
    winnerEl.style.color = '#fde047';
  }
  modal.classList.remove('hidden');
}

function updateLobbyRosterUI() {
  const list = document.getElementById('roster-list');
  if (!list) return;
  if (window.NET.mode !== 'online') {
    const botOn = document.getElementById('chk-blue-bot').checked;
    const nick = document.getElementById('inp-nickname').value || 'Chef_Master';
    list.innerHTML = `
      <li class="roster-item">
        <span>👨‍🍳 ${nick} (${window.NET.team === 'red' ? '紅隊' : '藍隊'} P1)</span>
        <span class="badge host">LOCAL HOST</span>
      </li>
      <li class="roster-item">
        <span>${botOn ? '🤖 AI 主廚陪練 (藍隊)' : '👨‍🍳 單機 P2 鍵盤/手把 (藍隊)'}</span>
        <span class="badge ready">READY</span>
      </li>
    `;
    return;
  }

  const entries = Object.values(window.NET.roster);
  list.innerHTML = entries.map((p) => {
    const isHost = window.NET.isHost && p.id === window.NET.playerId;
    const teamIcon = p.team === 'red' ? '🔥紅隊' : '❄️藍隊';
    return `
      <li class="roster-item">
        <span>👨‍🍳 ${p.nickname} (${teamIcon})</span>
        <span>
          ${isHost ? '<span class="badge host">HOST</span>' : ''}
          <span class="badge ${p.ready ? 'ready' : 'wait'}">${p.ready ? 'READY' : 'WAITING'}</span>
        </span>
      </li>
    `;
  }).join('');
}

function startMatchFromLobby() {
  window.SFX.ensure();
  document.getElementById('lobby-modal').classList.add('hidden');
  document.getElementById('result-modal').classList.add('hidden');
  document.getElementById('hud-layer').classList.remove('hidden');

  const netLabel = document.getElementById('net-mode-label');
  netLabel.textContent = window.NET.mode === 'online'
    ? `ROOM #${window.NET.roomCode} (${window.NET.isHost ? 'HOST' : 'SYNC'})`
    : '單機對戰 LOCAL';

  const scene = phaserGame.scene.getScene('KitchenArenaScene');
  if (scene) {
    scene.blueBotEnabled = document.getElementById('chk-blue-bot').checked;
    document.getElementById('btn-ai-toggle').textContent = `藍隊 AI: ${scene.blueBotEnabled ? '開啟' : '關閉'}`;
    scene.resetMatch();
  }
}

function applyIntegerCanvasScale() {
  if (!phaserGame || !phaserGame.canvas) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rawRatio = Math.min(vw / GAME_W, vh / GAME_H);
  const scaleFactor = rawRatio >= 1 ? Math.floor(rawRatio) : rawRatio;
  phaserGame.canvas.style.width = `${Math.round(GAME_W * scaleFactor)}px`;
  phaserGame.canvas.style.height = `${Math.round(GAME_H * scaleFactor)}px`;
}

function bindTouchControls() {
  const btns = document.querySelectorAll('#touch-controls [data-touch]');
  btns.forEach((btn) => {
    const code = btn.getAttribute('data-touch');
    const press = (ev) => {
      ev.preventDefault();
      btn.classList.add('pressed');
      if (code === 'pick') TouchState.pickJust = true;
      else if (code === 'dash') TouchState.dashJust = true;
      else if (code === 'interact') {
        TouchState.interactJust = true;
        TouchState.interactHeld = true;
      } else {
        TouchState[code] = true;
      }
    };
    const release = (ev) => {
      ev.preventDefault();
      btn.classList.remove('pressed');
      if (code === 'interact') TouchState.interactHeld = false;
      else if (['up', 'down', 'left', 'right'].includes(code)) TouchState[code] = false;
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  });
}

window.addEventListener('DOMContentLoaded', async () => {
  await window.loadCachedSheetsFromStorage();

  window.NET.onRosterChanged = updateLobbyRosterUI;
  window.NET.onStartMatch = startMatchFromLobby;
  updateLobbyRosterUI();
  bindTouchControls();

  phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-viewport',
    width: GAME_W,
    height: GAME_H,
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    backgroundColor: '#0d0912',
    scale: { mode: Phaser.Scale.NONE },
    callbacks: { postBoot: () => applyIntegerCanvasScale() },
    physics: {
      default: 'arcade',
      arcade: { gravity: { y: 0 }, debug: false }
    },
    scene: [KitchenArenaScene]
  });

  window.addEventListener('resize', applyIntegerCanvasScale);

  const btnRed = document.getElementById('btn-team-red');
  const btnBlue = document.getElementById('btn-team-blue');
  btnRed.addEventListener('click', () => {
    window.NET.team = 'red';
    btnRed.classList.add('selected');
    btnBlue.classList.remove('selected');
    window.NET.trackPresence();
    updateLobbyRosterUI();
  });
  btnBlue.addEventListener('click', () => {
    window.NET.team = 'blue';
    btnBlue.classList.add('selected');
    btnRed.classList.remove('selected');
    window.NET.trackPresence();
    updateLobbyRosterUI();
  });

  document.getElementById('btn-rand-room').addEventListener('click', () => {
    document.getElementById('inp-room').value = String(Math.floor(1000 + Math.random() * 9000));
  });

  document.getElementById('chk-blue-bot').addEventListener('change', updateLobbyRosterUI);
  document.getElementById('inp-nickname').addEventListener('input', (e) => {
    window.NET.nickname = e.target.value.trim() || 'Chef';
    updateLobbyRosterUI();
  });

  document.getElementById('btn-connect-room').addEventListener('click', async () => {
    const statusEl = document.getElementById('lobby-status');
    const url = document.getElementById('inp-sb-url').value;
    const key = document.getElementById('inp-sb-key').value;
    const nick = document.getElementById('inp-nickname').value;
    const room = document.getElementById('inp-room').value;

    statusEl.textContent = '正在連線至 Supabase Realtime 頻道...';
    const res = await window.NET.connect(url, key, nick, room, window.NET.team);
    if (res.ok) {
      statusEl.textContent = `✅ 已連線至房間 #${room}（Broadcast + Presence 已啟用）`;
      document.getElementById('btn-ready-toggle').disabled = false;
    } else {
      statusEl.textContent = `ℹ️ ${res.reason}`;
      document.getElementById('btn-ready-toggle').disabled = true;
      updateLobbyRosterUI();
    }
  });

  document.getElementById('btn-ready-toggle').addEventListener('click', async (e) => {
    window.NET.ready = !window.NET.ready;
    e.currentTarget.textContent = window.NET.ready ? '✅ 已準備 (取消)' : '準備就緒 (Ready)';
    await window.NET.trackPresence();
  });

  document.getElementById('btn-start-match').addEventListener('click', () => {
    window.NET.nickname = document.getElementById('inp-nickname').value.trim() || 'Chef_Master';
    if (window.NET.mode === 'online' && window.NET.isHost) {
      window.NET.broadcast('start_game', { room: window.NET.roomCode });
    }
    startMatchFromLobby();
  });

  document.getElementById('btn-open-lobby').addEventListener('click', () => {
    document.getElementById('lobby-modal').classList.remove('hidden');
  });

  document.getElementById('btn-hd2d-toggle').addEventListener('click', (e) => {
    const postfx = document.getElementById('hd2d-postfx');
    const vp = document.getElementById('game-viewport');
    const isOff = postfx.classList.toggle('off');
    vp.classList.toggle('hd2d-ultra', !isOff);
    e.currentTarget.textContent = `畫質: ${isOff ? '標準像素' : '極致 HD-2D'}`;
  });

  document.getElementById('btn-mute').addEventListener('click', (e) => {
    window.SFX.muted = !window.SFX.muted;
    e.currentTarget.textContent = `音效: ${window.SFX.muted ? '靜音' : '開啟'}`;
  });

  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.getElementById('btn-ai-toggle').addEventListener('click', (e) => {
    const scene = phaserGame.scene.getScene('KitchenArenaScene');
    if (scene) {
      scene.blueBotEnabled = !scene.blueBotEnabled;
      document.getElementById('chk-blue-bot').checked = scene.blueBotEnabled;
      e.currentTarget.textContent = `藍隊 AI: ${scene.blueBotEnabled ? '開啟' : '關閉'}`;
      scene.chefBlue.nameTag.setText(scene.blueBotEnabled ? '🤖 AI 藍廚' : 'P2 藍廚');
    }
  });

  const inpSprites = document.getElementById('inp-sprite-files');
  document.getElementById('btn-import-sprites').addEventListener('click', () => inpSprites.click());
  inpSprites.addEventListener('change', async (e) => {
    await window.importLocalSpriteFiles(e.target.files);
    const scene = phaserGame.scene.getScene('KitchenArenaScene');
    if (scene) scene.rebuildVisualAssetsLive();
    inpSprites.value = '';
  });

  document.getElementById('btn-clear-sprites').addEventListener('click', () => {
    window.clearCachedSpriteFiles();
    const scene = phaserGame.scene.getScene('KitchenArenaScene');
    if (scene) scene.rebuildVisualAssetsLive();
  });

  document.getElementById('btn-rematch').addEventListener('click', startMatchFromLobby);
  document.getElementById('btn-back-lobby').addEventListener('click', () => {
    document.getElementById('result-modal').classList.add('hidden');
    document.getElementById('lobby-modal').classList.remove('hidden');
  });
});
