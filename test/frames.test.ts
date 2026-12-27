import { expect, it } from 'vitest';
import { mercX, mercY, TILES } from '../src/shared/geo';
import { buildFrames } from '../src/worker/frames';
import { Surf } from '../src/worker/geom';
import { EXT } from '../src/worker/ways';

/** Everything that is built of the Ship Canal Bridge in one large tile, over land or over water. */
const bridge = (water: boolean) => {
  const lat = 47.65358, lon = -122.32252, size = 1200, k = 40075016.7 * Math.cos(lat * Math.PI / 180) / TILES / EXT, deck = new Surf(), half = size / 2 / k / EXT;
  const posts = buildFrames({ tx: mercX(lon) * TILES - half, ty: mercY(lat) * TILES - half, k, size, near: false, deck, below: () => 0, wet: () => water, decks: () => [40, 48] });
  return { posts, corners: deck.count };
};

it('joins the two shafts of a pier with a wall in the water and leaves the way open on land', () => {
  const land = bridge(false), water = bridge(true);
  expect(land.posts.length).toBe(6 * 2 * 4);
  expect(water.posts).toEqual(land.posts);
  // Five faces of four corners at each of the six piers.
  expect(water.corners - land.corners).toBe(6 * 5 * 4);
});
