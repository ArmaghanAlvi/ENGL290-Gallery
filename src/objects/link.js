// STUB from T0. T5 replaces this with the real 'link' object.
// Draws a labeled placeholder so rooms can place it now.
import { placeholder } from './_placeholder.js';

export default {
  type: 'link',
  create(scene, def, ctx) {
    return placeholder(scene, def, ctx, { h: 1, label: 'link' });
  },
};
