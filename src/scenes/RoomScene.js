// Builds and runs one room from a room module. Shared and frozen after T0.
// Changing rooms restarts this scene with { index, side }.
import Phaser from 'phaser';
import { TILE, WIDTH, HEIGHT, PLAYER } from '../config.js';
import { HEX, COLORS, makeText } from '../theme.js';
import { ROOMS } from '../rooms/index.js';
import { OBJECT_TYPES } from '../objects/index.js';
import { parseTiles, toPx } from '../core/roomLoader.js';
import { Input } from '../core/input.js';
import { progress } from '../core/progress.js';
import { Player } from '../player/Player.js';
import { DialogBox } from '../ui/DialogBox.js';
import { ScrollPanel } from '../ui/ScrollPanel.js';
import { SpeechBubble } from '../ui/SpeechBubble.js';
import { Prompt } from '../ui/Prompt.js';

const DEV = import.meta.env.DEV;
const FADE_MS = 140;

export class RoomScene extends Phaser.Scene {
  constructor() {
    super('RoomScene');
  }

  init(data) {
    const n = ROOMS.length;
    this.roomIndex = (((data && data.index) || 0) % n + n) % n;
    this.side = (data && data.side) || 'left';
    this.room = ROOMS[this.roomIndex];
    this.transitioning = false;
    this.modal = null;
    // The scene instance is reused between rooms, so clear room-specific flags.
    this.edgesDisabled = false;
  }

  create() {
    this.content = this.registry.get('content');
    this.cameras.main.setBackgroundColor(COLORS.background);
    this.inputs = new Input(this);
    this.emitter = new Phaser.Events.EventEmitter();
    this.events.once('shutdown', () => this.emitter.removeAllListeners());

    this.physics.world.setBounds(0, 0, WIDTH, HEIGHT + 200);
    this.physics.world.setBoundsCollision(false, false, true, false);

    this.buildTiles();

    const spawn = this.getSpawn(this.side);
    this.spawnPoint = spawn;
    this.player = new Player(this, spawn.x, spawn.y, this.inputs);
    this.player.facing = this.side === 'right' ? -1 : 1;

    this.physics.add.collider(this.player.sprite, this.groups.solids);
    this.physics.add.collider(this.player.sprite, this.groups.oneWay);
    this.physics.add.collider(this.player.sprite, this.groups.ice, () => {
      this.player.setOnIce();
    });

    this.api = this.makeApi();
    this.interactables = [];
    this.prompt = new Prompt(this);
    this.objects = [];
    this.objectsById = {};
    const ctx = this.makeCtx();
    this.ctx = ctx;
    for (const def of this.room.objects || []) {
      const mod = OBJECT_TYPES[def.type];
      if (!mod) {
        console.error(`[room ${this.room.id}] Unknown object type "${def.type}".`);
        continue;
      }
      const obj = mod.create(this, def, ctx);
      const entry = { def, mod, obj };
      this.objects.push(entry);
      if (def.id) this.objectsById[def.id] = obj;
    }

    this.drawRoomLabel();

    if (this.room.onCreate) this.room.onCreate(this, this.api);

    this.cameras.main.fadeIn(FADE_MS, 0x2b, 0x1b, 0x0e);
    if (DEV) this.setupDebug();
  }

  // ---------- building ----------

  buildTiles() {
    const { runs } = parseTiles(this.room);
    const solids = this.physics.add.staticGroup();
    const oneWay = this.physics.add.staticGroup();
    const ice = this.physics.add.staticGroup();
    const g = this.add.graphics().setDepth(10);
    for (const r of runs) {
      if (r.kind === 'oneway') {
        const h = 10;
        const rect = this.add.rectangle(r.x + r.w / 2, r.y + h / 2, r.w, h).setVisible(false);
        oneWay.add(rect);
        const b = rect.body;
        b.checkCollision.down = false;
        b.checkCollision.left = false;
        b.checkCollision.right = false;
        g.fillStyle(HEX.platform, 1).fillRect(r.x, r.y, r.w, h);
        g.lineStyle(2, HEX.ground, 1).strokeRect(r.x + 1, r.y + 1, r.w - 2, h - 2);
        continue;
      }
      const rect = this.add.rectangle(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setVisible(false);
      (r.kind === 'ice' ? ice : solids).add(rect);
      if (r.kind === 'ground') {
        g.fillStyle(HEX.ground, 1).fillRect(r.x, r.y, r.w, r.h);
      } else if (r.kind === 'platform') {
        g.fillStyle(HEX.platform, 1).fillRect(r.x, r.y, r.w, r.h);
        g.lineStyle(2, HEX.ground, 1).strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      } else if (r.kind === 'ice') {
        g.fillStyle(HEX.ice, 1).fillRect(r.x, r.y, r.w, r.h);
        g.lineStyle(2, 0xffffff, 0.8).lineBetween(r.x + 2, r.y + 3, r.x + r.w - 2, r.y + 3);
      }
    }
    // A thin lighter line on top of exposed ground, for a hand-drawn edge.
    this.tileGraphics = g;
    this.groups = { solids, oneWay, ice };
  }

  getSpawn(side) {
    const s = this.room.spawn || {};
    const p = (side === 'right' ? s.fromRight : s.fromLeft) || s.fromLeft || { x: side === 'right' ? 30 : 1, y: 16 };
    const px = toPx(p.x, p.y);
    return { x: px.x + TILE / 2, y: px.y };
  }

  drawRoomLabel() {
    const info = this.content.roomById[this.room.id];
    if (!info || !info.number) return;
    makeText(this, 12, 8, `Room ${info.number}: ${info.title}`, { fontSize: '18px', color: COLORS.ground })
      .setAlpha(0.75).setDepth(700);
  }

  makeCtx() {
    const scene = this;
    return {
      tile: TILE,
      toPx,
      player: this.player,
      api: this.api,
      physicsGroups: this.groups,
      addInteractable(spec) {
        scene.interactables.push(spec);
        return spec;
      },
      removeInteractable(spec) {
        scene.interactables = scene.interactables.filter((s) => s !== spec);
      },
      addSolid(gameObject, callback) {
        return scene.physics.add.collider(scene.player.sprite, gameObject, callback);
      },
    };
  }

  makeApi() {
    const scene = this;
    return {
      scene,
      player: this.player,
      content: this.content,
      progress,
      input: this.inputs,
      room: this.room,
      roomIndex: this.roomIndex,
      getObject: (id) => scene.objectsById[id],
      openSign: (signId, opts) => scene.openSign(signId, opts),
      openText: (title, text) => DialogBox.open(scene, { title, sections: [text] }),
      /** Whole text in one big window that scrolls if needed; Esc closes. */
      openScrollText: (title, text) => ScrollPanel.open(scene, { title, text }),
      say: (text, opts = {}) => SpeechBubble.open(scene, scene.player, { sections: Array.isArray(text) ? text : [text], ...opts }),
      emit: (event, data) => scene.emitter.emit(event, data),
      on: (event, fn) => {
        scene.emitter.on(event, fn);
        return () => scene.emitter.off(event, fn);
      },
      goToRoom: (index, side = 'left') => scene.goToRoom(index, side),
      isBusy: () => !!scene.modal || scene.transitioning,
      /** Turn edge transitions off/on (for example during the title intro). */
      setEdgesEnabled: (on) => { scene.edgesDisabled = !on; },
    };
  }

  // ---------- signs ----------

  async openSign(signId, opts = {}) {
    const sign = this.content.signs[signId];
    let res;
    if (!sign) {
      console.warn(`[sign] No sign with id "${signId}" in the content file.`);
      res = await DialogBox.open(this, { title: 'Missing sign', sections: [`No sign with id "${signId}" yet.`] });
    } else if (sign.kind === 'exhibit') {
      const title = `Room ${sign.number}: ${sign.title}${sign.artTitle ? ` · ${sign.artTitle}` : ''}`;
      res = await DialogBox.open(this, { title, sections: [sign.text] });
      if (res.finished) {
        progress.markSeen(signId);
        this.emitter.emit('exhibit:seen', { signId });
      }
    } else if (sign.kind === 'quote') {
      const q = String(sign.text || '').trim();
      const quoted = /^["“]/.test(q) ? q : `“${q}”`;
      // Signs fit on one page (the box grows to fit); exhibits page through.
      const body = [quoted, `— ${sign.citation || ''}`].join('\n');
      const sections = [[body, sign.connection].filter((p) => p && String(p).trim()).join('\n\n')];
      const choices = sign.url
        ? [{ label: 'Open source', value: 'open' }, { label: 'Close', value: 'close' }]
        : undefined;
      // "Close" is preselected so paging through with Enter doesn't open a new tab by accident.
      res = await DialogBox.open(this, { title: 'Quote', sections, choices, defaultChoice: choices ? 1 : 0, fit: true });
      if (res.choice === 'open') window.open(sign.url, '_blank', 'noopener');
    } else {
      const text = opts.alt && sign.altText ? sign.altText : sign.text;
      res = await DialogBox.open(this, { sections: [text], fit: true });
    }
    this.emitter.emit('sign:closed', { signId, finished: res.finished });
    return res;
  }

  // ---------- loop ----------

  goToRoom(index, side = 'left') {
    if (this.transitioning) return;
    this.transitioning = true;
    if (this.modal) this.modal.close(false);
    this.cameras.main.fadeOut(FADE_MS, 0x2b, 0x1b, 0x0e);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.restart({ index, side });
    });
  }

  update(time, delta) {
    if (this.transitioning) return;
    const player = this.player;
    // Treat the frame a text box closed as busy, so the closing key doesn't also jump or reopen.
    const busy = !!this.modal || this.lastModalCloseFrame === this.game.loop.frame;
    if (busy && !player.modalLock) player.body.setVelocityX(0);
    player.modalLock = busy;
    player.update(time, delta);

    for (const { mod, obj } of this.objects) {
      if (mod.update) mod.update(obj, this, this.ctx, time, delta);
    }
    if (this.room.onUpdate) this.room.onUpdate(this, this.api, time, delta);
    if (this.transitioning) return;

    this.updateInteractables();

    // Edges loop around: right of room 8 -> room 0, left of room 0 -> room 8.
    if (!this.edgesDisabled) {
      if (player.x > WIDTH + PLAYER.bodyWidth / 2) this.goToRoom(this.roomIndex + 1, 'left');
      else if (player.x < -PLAYER.bodyWidth / 2) this.goToRoom(this.roomIndex - 1, 'right');
    } else {
      // Keep the player on screen.
      if (player.x > WIDTH - 8 || player.x < 8) player.teleport(Phaser.Math.Clamp(player.x, 8, WIDTH - 8), player.bottom);
    }
    if (player.y > HEIGHT + 80 || player.y < -80) player.teleport(this.spawnPoint.x, this.spawnPoint.y);

    if (DEV) this.updateDebug();
  }

  updateInteractables() {
    const player = this.player;
    let best = null;
    if (!player.modalLock && !player.frozen && player.figure.container.visible) {
      const pb = player.body;
      const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
      let bestD = Infinity;
      for (const it of this.interactables) {
        if (it.enabled && !it.enabled()) continue;
        const b = it.getBounds();
        if (!Phaser.Geom.Intersects.RectangleToRectangle(pr, b)) continue;
        const d = Math.abs(b.centerX - player.x);
        if (d < bestD) { bestD = d; best = it; }
      }
    }
    if (best !== this.activeInteractable) {
      if (this.activeInteractable && this.activeInteractable.setHighlight) this.activeInteractable.setHighlight(false);
      if (best && best.setHighlight) best.setHighlight(true);
      this.activeInteractable = best;
    }
    if (best) {
      const b = best.getBounds();
      const px = best.promptX ? best.promptX() : b.centerX;
      const py = best.promptY ? best.promptY() : b.top;
      this.prompt.show(px, py, best.label || 'Enter/Space');
      if (this.inputs.pressed('interact')) best.onInteract();
    } else {
      this.prompt.hide();
    }
  }

  // ---------- debug (dev only) ----------

  setupDebug() {
    const world = this.physics.world;
    const on = !!this.registry.get('debugDraw');
    if (!world.debugGraphic) world.createDebugGraphic();
    world.drawDebug = on;
    world.debugGraphic.setVisible(on).setDepth(2000);
  }

  updateDebug() {
    const input = this.inputs;
    for (let i = 0; i <= 8; i++) {
      if (input.pressedCode(`Digit${i}`) || input.pressedCode(`Numpad${i}`)) {
        if (i < ROOMS.length) this.goToRoom(i, 'left');
        return;
      }
    }
    if (input.pressedCode('KeyG')) {
      const on = !this.registry.get('debugDraw');
      this.registry.set('debugDraw', on);
      const world = this.physics.world;
      world.drawDebug = on;
      world.debugGraphic.clear();
      world.debugGraphic.setVisible(on);
    }
    if (input.pressedCode('KeyP')) {
      console.log(`[progress] ${progress.toString()}`);
    }
  }
}

export default RoomScene;
