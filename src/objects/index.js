// Object type -> module registry. Each module: { type, create(scene, def, ctx), update?(obj, scene, ctx, time, delta) }
//
// ctx = {
//   tile, toPx(x, y) -> {x, y} pixel bottom-left of tile cell (x, y),
//   player, api, physicsGroups: { solids, oneWay, ice },
//   addInteractable({ getBounds(), onInteract(), setHighlight?(on), label?, enabled?() }) -> handle,
//   addSolid(gameObject) -> adds a static or moving body to the player's colliders,
// }
import sign from './sign.js';
import exhibit from './exhibit.js';
import prop from './prop.js';
import bounce from './bounce.js';
import fan from './fan.js';
import ice from './ice.js';
import button from './button.js';
import door from './door.js';
import key from './key.js';
import lock from './lock.js';
import link from './link.js';
import flip from './flip.js';
import mover from './mover.js';
import block from './block.js';
import pickup from './pickup.js';
import crumble from './crumble.js';
import portal from './portal.js';

export const OBJECT_TYPES = {
  sign, exhibit, prop, bounce, fan, ice, button, door, key, lock, link,
  flip, mover, block, pickup, crumble, portal,
};

export default OBJECT_TYPES;
