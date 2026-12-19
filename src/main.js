// Game entry point. Shared and frozen after T0.
import Phaser from 'phaser';
import { WIDTH, HEIGHT, PHYS } from './config.js';
import { COLORS } from './theme.js';
import { BootScene } from './scenes/BootScene.js';
import { RoomScene } from './scenes/RoomScene.js';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: COLORS.background,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: { antialias: true, roundPixels: false },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: PHYS.gravity },
      // Debug drawing exists only in dev; toggle it with G.
      debug: import.meta.env.DEV,
    },
  },
  scene: [BootScene, RoomScene],
});

// Dev only: lets automated playtests reach the running game.
if (import.meta.env.DEV) window.__game = game;

export default game;
