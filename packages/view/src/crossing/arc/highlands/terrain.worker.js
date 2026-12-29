/* global self */
import { Landscape } from '../../landscape';
import { meadow } from './meadow';

// Only immutable map data crosses into this worker. Transfer the ground IDs
// and cached ink buffers, never game state, animation clocks or a canvas.
self.onmessage = ({ data: { map, density } }) => {
  const land = meadow(new Landscape(map, false), density);
  const { world: { ground, words }, falls, ripples, spray, obscured } = land;
  const cells = land.cells.map((indexes) => Uint32Array.from(indexes));
  self.postMessage(
    { ground, words, falls, ripples, spray, obscured, cells },
    [ground.buffer, words.buffer, ...cells.map((array) => array.buffer)],
  );
};
