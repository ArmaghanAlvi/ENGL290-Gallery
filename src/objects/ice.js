// STUB from T0. T4 replaces this with the real 'ice' object.
// Draws a labeled placeholder so rooms can place it now.
import { placeholder } from './_placeholder.js';

export default {
  type: 'ice',
  create(scene, def, ctx) {
    return placeholder(scene, def, ctx, { h: 1, label: 'ice' });
  },
};
