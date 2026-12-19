// Title-screen intro for the entrance (T2): the figure drops in, lands, waves and
// says the welcome text, then the control sketches fade in.
import { WIDTH } from '../../config.js';

/** Once per visit. Reset when the visitor leaves through the exit door. */
export const visit = { introPlayed: false };

export function wait(scene, ms) {
  return new Promise((resolve) => scene.time.delayedCall(ms, resolve));
}

/** Resolves on the first frame `test()` is true. Never resolves if the scene shuts down first. */
export function waitUntil(scene, test) {
  return new Promise((resolve) => {
    const check = () => {
      if (!test()) return;
      scene.events.off('update', check);
      resolve();
    };
    scene.events.on('update', check);
    scene.events.once('shutdown', () => scene.events.off('update', check));
  });
}

/**
 * @param {Phaser.Scene} scene
 * @param {object} api room api
 * @param {object} st entrance state (from room00-entrance.js)
 */
export async function playIntro(scene, api, st) {
  const player = api.player;
  st.mode = 'intro';

  // The "press any button" line fades away.
  if (st.startPulse) st.startPulse.stop();
  scene.tweens.add({ targets: st.startText, alpha: 0, duration: 300 });
  await wait(scene, 320);
  if (st.dead) return;

  // Appear halfway between the title and the ground, float, then fall.
  const midY = Math.round((st.titleBottom + st.floorY) / 2);
  player.teleport(WIDTH / 2, midY);
  player.body.setAllowGravity(false);
  player.body.setVelocity(0, -22);
  player.facing = 1;
  player.figure.setAlpha(0);
  player.setVisible(true);
  scene.tweens.add({ targets: player.figure.container, alpha: 1, duration: 220 });
  scene.time.delayedCall(300, () => { if (!st.dead) player.body.setVelocityY(22); });
  await wait(scene, 600);
  if (st.dead) return;
  player.body.setVelocityY(0);
  player.body.setAllowGravity(true);

  await waitUntil(scene, () => player.onGround);
  await wait(scene, 180);
  if (st.dead) return;

  // Wave, then the welcome bubble. Wave again every ~3 s while it's open.
  player.figure.wave();
  await wait(scene, 450);
  if (st.dead) return;
  const rewave = scene.time.addEvent({ delay: 3000, loop: true, callback: () => player.figure.wave() });
  await api.say(api.content.meta.welcome || '', { hint: 'hit any button to continue' });
  rewave.remove();
  if (st.dead) return;

  st.controls.show(true);
  visit.introPlayed = true;
  player.unfreeze();
  api.setEdgesEnabled(true);
  st.mode = 'play';
}
