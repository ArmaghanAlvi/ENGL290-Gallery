// Leaving through the entrance's exit door (T2).
// Not all exhibits seen: ask Leave/Stay. All seen: say thanks for a moment.
// Leave: walk into the doorway, vanish, door shuts, back to the title screen.
import { visit, wait } from './intro.js';

const WALK_SPEED = 150; // px/s, a calm stroll into the doorway
const THANKS_MS = 2000;

function fill(template, values) {
  return String(template || '').replace(/\{(\w+)\}/g, (m, k) => (k in values ? String(values[k]) : m));
}

export async function tryExit(scene, api, st) {
  if (st.mode !== 'play' || api.isBusy()) return;
  st.mode = 'asking';
  const { progress } = api;
  const meta = api.content.meta;

  if (!progress.allSeen) {
    const text = fill(meta.exitPrompt, { seen: progress.seen, total: progress.total });
    const res = await api.say(text, {
      choices: [{ label: 'Leave', value: 'leave' }, { label: 'Stay', value: 'stay' }],
      defaultChoice: 1, // "Stay" is preselected, so a stray Enter doesn't end the visit.
    });
    if (st.dead) return;
    if (res.choice !== 'leave') {
      st.mode = 'play';
      return;
    }
  } else {
    const shown = api.say(meta.exitThanks || '', { hint: ' ', lastHint: ' ' });
    const bubble = scene.modal;
    const timer = scene.time.delayedCall(THANKS_MS, () => bubble && bubble.close(true));
    await shown;
    timer.remove();
    if (st.dead) return;
  }
  await leave(scene, api, st);
}

async function leave(scene, api, st) {
  const player = api.player;
  st.mode = 'leaving';
  api.setEdgesEnabled(false);
  player.freeze();
  st.door.setOpen(true);

  // Walk to the middle of the doorway. room00's onUpdate moves the figure along st.walk.
  const targetX = st.door.centerX;
  const dist = Math.abs(targetX - player.x);
  if (dist > 2) {
    st.walk = { x: player.x, dir: Math.sign(targetX - player.x) };
    await new Promise((resolve) => {
      scene.tweens.add({ targets: st.walk, x: targetX, duration: (dist / WALK_SPEED) * 1000, onComplete: resolve });
    });
    if (st.dead) return;
  }
  st.walk = null;

  await player.figure.enterDoor();
  if (st.dead) return;
  player.setVisible(false);
  await st.door.setOpen(false, 240);
  await wait(scene, 350);
  if (st.dead) return;

  api.progress.reset();
  visit.introPlayed = false;
  api.goToRoom(0, 'left');
}
