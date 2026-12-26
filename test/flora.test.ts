import { Color } from 'three';
import { expect, it, vi } from 'vitest';
import { Flora } from '../src/scene/flora';
import { LOOKS, NAMES } from '../src/scene/flora/grow';
import { dress } from '../src/scene/flora/kinds';
import { type Region, regionFor } from '../src/shared/region';
import { TREE } from '../src/shared/types';

const honolulu = regionFor(21.31, -157.85, 'us'), singapore = regionFor(1.29, 103.85, 'sg'), miami = regionFor(25.8, -80.2, 'us'), dubai = regionFor(25.2, 55.27, 'ae');
const seattle = regionFor(47.61, -122.33, 'us'), paris = regionFor(48.86, 2.35, 'fr');
function tree(region: Region, turn = 0, size = 1.8, y = 0, kind = TREE.leaf, species?: string, high = 0, wide = 0, room?: () => boolean) {
  const d = { look: -1, high: 0, wide: 0, tint: new Color(), moss: 0 };
  expect(dress(d, region, kind, size, 0, 0, turn, species, high, wide, y, room)).toBe(true);
  return { ...d, name: NAMES[d.look] };
}

it('fades on both sides of the tropics', () => {
  for (const sign of [-1, 1]) {
    expect(regionFor(sign * 23.5, 105).tropic).toBe(1);
    expect(regionFor(sign * 25.25, 105).tropic).toBeCloseTo(0.5);
    expect(regionFor(sign * 27, 105).tropic).toBe(0);
  }
  for (const r of [honolulu, singapore, miami]) {
    expect(tree(r).name).toBe('monkeypod');
    expect(tree(r, 0, 1).name).toBe('ficus');
  }
  expect(tree(miami, 0.006).name).toBe('airy');
  expect(tree({ ...singapore, fall: 1 }, 0.004).tint).toEqual(tree(singapore, 0.004).tint);
});

it('mixes rain trees with other crowns even within one park grove', () => {
  const grove = Array.from({ length: 300 }, (_, i) => tree(honolulu, i * 2.39996 % 6.28).name);
  const rain = grove.filter((n) => n === 'monkeypod').length;
  expect(rain).toBeGreaterThan(85);
  expect(rain).toBeLessThan(115);
  expect(grove.filter((n) => n === 'ficus').length).toBeLessThan(rain);
  expect(new Set(grove).size).toBeGreaterThan(3);
});

it('keeps the rain tree canopy shallow and the low forks open at each distance', () => {
  for (const level of [0, 1, 2] as const) {
    const g = LOOKS.monkeypod.grow(level).done(), { position, leaf } = g.attributes;
    let low = Infinity, high = 0, wide = 0;
    for (let i = 0; i < position.count; i++) if (!leaf.getW(i)) {
      low = Math.min(low, position.getY(i)); high = Math.max(high, position.getY(i));
      wide = Math.max(wide, Math.hypot(position.getX(i), position.getZ(i)));
    }
    expect(low).toBeGreaterThan(7.5);
    expect((high - low) / (wide * 2)).toBeCloseTo(0.25, 1);
  }
});

it('keeps rain trees out of the mountains, desert and narrow gaps', () => {
  const bogota = regionFor(4.65, -74.08, 'co');
  expect(tree(bogota, 0, 1.8, 2640).name).toBe('maple');
  expect(tree(singapore, 0, 1.8, 1501).name).toBe('maple');
  expect(tree(dubai).name).toBe('ficus');
  expect(tree(honolulu, 0, 2, 0, TREE.leaf, 'broadleaf', 14, 3).name).toBe('ficus');
  expect(tree(honolulu, 0, 2, 0, TREE.leaf, 'plane', 14, 11).name).toBe('plane');
});

it('checks the pavement and walls in the next cell before spreading a crown', async ({ onTestFinished }) => {
  vi.stubGlobal('document', { createElement: () => ({}) }); vi.stubGlobal('matchMedia', () => ({ matches: false }));
  onTestFinished(() => { vi.unstubAllGlobals(); });
  const { World, Cells } = await import('../src/world');
  const walls = new Cells(24), solid = [30, 0, 30, 30];
  walls.add(0, 30, 0, 30, 30, 2);
  const world = Object.assign(Object.create(World.prototype), { surface: () => 'open', around: () => [{ walls, data: { firm: 4, solid } }], still: new Cells(24), bodies: [] });
  const at = (x: number) => tree(honolulu, 0, 2, 0, TREE.leaf, undefined, 0, 0, () => world.roomForTree(x, 15)).name;
  expect(at(20)).toBe('ficus');
  expect(at(15)).toBe('monkeypod');
  world.surface = () => 'walk';
  expect(at(15)).toBe('ficus');
});

it('replaces all three simple palms with local crowns', () => {
  for (const [r, kind, name] of [[honolulu, TREE.coco, 'coconut'], [singapore, TREE.palm, 'royal'], [miami, TREE.palm, 'royal'], [dubai, TREE.palm, 'date'], [regionFor(41.9, 12.5, 'it'), TREE.palm, 'date'], [regionFor(34.05, -118.3, 'us'), TREE.fan, 'fan']] as const) {
    expect(Flora.prototype.covers(kind)).toBe(true);
    expect(tree(r, 0, 1, 0, kind).name).toBe(name);
  }
});

it('keeps the same eight broadleaf choices in Seattle and Paris', () => {
  const row = (r: Region) => [0, 0.0015, 0.003, 0.004, 0.006, 0.1, 0.101, 0.102].map((t) => tree(r, t).name);
  expect(row(seattle)).toEqual(['bigleaf', 'airy', 'bigleaf', 'maple', 'round', 'bigleaf', 'airy', 'cherry']);
  expect(row(paris)).toEqual(['maple', 'round', 'round', 'upright', 'airy', 'plane', 'bigleaf', 'cherry']);
});
