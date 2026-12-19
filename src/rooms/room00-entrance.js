// Room 0: title screen, entrance and exit (T2).
//
// Modes: 'title' (waiting for any button) -> 'intro' (figure drops in, welcome bubble)
// -> 'play'. At the EXIT door: 'asking' -> 'leaving' -> back to 'title'.
// The intro plays once per visit (see entrance/intro.js `visit`).
// Extra parts live in src/rooms/entrance/.
import Phaser from 'phaser';
import { WIDTH, HEIGHT, TILE } from '../config.js';
import { COLORS, makeText } from '../theme.js';
import { createControlsSketch } from './entrance/controlsSketch.js';
import { createExitDoor } from './entrance/exitDoor.js';
import { createCuratorButton } from './entrance/curatorButton.js';
import { playIntro, visit } from './entrance/intro.js';
import { tryExit } from './entrance/exitFlow.js';

const DEV = import.meta.env.DEV;
const READER_URL = 'reader.html';

// Keys that do something else here, so they don't also count as "press any button to start".
const NOT_START_KEYS = ['KeyC', 'KeyR'];
const DEV_KEYS = ['KeyG', 'KeyP', 'KeyM', ...Array.from({ length: 10 }, (_, i) => `Digit${i}`),
  ...Array.from({ length: 10 }, (_, i) => `Numpad${i}`)];

function settling(scene, api) {
  return api.isBusy() || scene.lastModalCloseFrame === scene.game.loop.frame;
}

function openCurator(scene, api) {
  const st = scene._entrance;
  if (!st || st.dead || settling(scene, api)) return;
  if (st.mode !== 'title' && st.mode !== 'play') return;
  st.pendingClick = false;
  api.openScrollText("Curator's Note", api.content.meta.curatorNote || '');
}

export default {
  id: 'entrance',
  tiles: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '################################',
  ],
  objects: [],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene, api) {
    const floorY = HEIGHT - TILE;
    const st = {
      mode: visit.introPlayed ? 'play' : 'title',
      dead: false,
      floorY,
      pendingClick: false,
      walk: null,
    };
    scene._entrance = st;

    // Title, "press any button", and the reader hint.
    const title = makeText(scene, WIDTH / 2, 118, api.content.meta.title || '', { fontSize: '76px' })
      .setOrigin(0.5).setDepth(20);
    st.titleBottom = title.y + title.height / 2;
    st.startText = makeText(scene, WIDTH / 2, 196, 'press any button to start', { fontSize: '28px', color: COLORS.ground })
      .setOrigin(0.5).setDepth(20);
    makeText(scene, WIDTH / 2, 234, 'Press R to read all text', { fontSize: '18px', color: COLORS.platform })
      .setOrigin(0.5).setDepth(20);

    st.door = createExitDoor(scene, floorY);
    st.controls = createControlsSketch(scene);
    createCuratorButton(scene, () => openCurator(scene, api));

    scene.ctx.addInteractable({
      getBounds: () => st.door.bounds,
      enabled: () => st.mode === 'play',
      setHighlight: (v) => st.door.setHighlight(v),
      onInteract: () => tryExit(scene, api, st),
    });

    // Clicks on empty space start the game (clicks on buttons like the curator tab don't).
    const onPointer = (pointer, over) => {
      if (st.mode === 'title' && (!over || over.length === 0)) st.pendingClick = true;
    };
    scene.input.on('pointerdown', onPointer);

    // R opens the reader from inside the key event, so pop-up blockers allow the new tab.
    const onKey = (e) => {
      if (e.code !== 'KeyR' || e.repeat || st.dead) return;
      if (st.mode !== 'title' && st.mode !== 'play') return;
      if (settling(scene, api)) return;
      window.open(READER_URL, '_blank', 'noopener');
    };
    window.addEventListener('keydown', onKey);

    scene.events.once('shutdown', () => {
      st.dead = true;
      scene.input.off('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
      if (scene._entrance === st) scene._entrance = null;
    });

    if (st.mode === 'title') {
      api.setEdgesEnabled(false);
      api.player.freeze();
      api.player.setVisible(false);
      st.startPulse = scene.tweens.add({
        targets: st.startText, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut',
      });
    } else {
      st.startText.setVisible(false);
      st.controls.show(false);
    }
  },

  onUpdate(scene, api) {
    const st = scene._entrance;
    if (!st || st.dead) return;
    const input = api.input;
    const player = api.player;

    if (DEV && input.pressedCode('KeyM')) {
      api.progress.markAllSeen();
      console.log(`[entrance] dev: marked all seen. ${api.progress.toString()}`);
    }

    if (input.pressedCode('KeyC')) {
      openCurator(scene, api);
      return;
    }

    if (st.mode === 'title') {
      if (settling(scene, api)) {
        st.pendingClick = false;
        return;
      }
      const ignored = NOT_START_KEYS.some((k) => input.pressedCode(k))
        || (DEV && DEV_KEYS.some((k) => input.pressedCode(k)));
      const keyStart = input.anyKeyPressed() && !ignored;
      if (keyStart || st.pendingClick) {
        st.pendingClick = false;
        playIntro(scene, api, st);
      }
      return;
    }

    if (st.mode === 'play') {
      const b = player.body;
      const overlap = player.figure.container.visible && Phaser.Geom.Intersects.RectangleToRectangle(
        new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height), st.door.bounds,
      );
      if (overlap !== st.door.isOpen) st.door.setOpen(overlap);
    }

    if (st.mode === 'leaving' && st.walk) {
      player.teleport(st.walk.x, player.bottom);
      player.facing = st.walk.dir;
      player.figure.setFacing(st.walk.dir);
      player.figure.play('walk');
    }
  },
};
