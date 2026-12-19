// STUB from T0. T5 replaces this with the real 'door' object.
// Draws a labeled placeholder so rooms can place it now.
import { placeholder } from './_placeholder.js';

export default {
  type: 'door',
  create(scene, def, ctx) {
    return placeholder(scene, def, ctx, { h: 3, label: 'door' });
  },
};
