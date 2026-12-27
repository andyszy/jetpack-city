import { describe, expect, it } from 'vitest';
import { mercX, mercY, TILES } from '../src/shared/geo';
import { regionFor } from '../src/shared/region';
import { gap } from '../src/shared/geo';
import { buildHouses, readHouses } from '../src/worker/buildings';
import { box, fromOverture, fromStreets, type Raw } from '../src/worker/facts';
import { ASHLAR, EAVE, GIWA, Ground, HOUSE, LATTICE, Mask, PLANKS, ROAD, Surf } from '../src/worker/geom';
import { isHanok, type Manner } from '../src/worker/hanok';
import { inRing } from '../src/worker/rings';

const kr = regionFor(37.58, 126.98, 'kr'), lane = { manner: 'lane', seed: .91 } as const;
const rect = (x: number, z: number, w: number, d: number) => [x, z, x + w, z, x + w, z + d, x, z + d];
const raw = (more: Partial<Raw> = {}, rings = [rect(30, 30, 12, 6)]): Raw => ({
  rings, ...box(rings[0]), hi: 0, lo: 0, floors: 0, mat: '', given: '', shape: '', tile: '', use: '', hidden: false, faith: '', ...more,
});

describe('ordinary Korean houses', () => {
  it('reads tile evidence, even away from the historic blocks', () => {
    const properties = [{ roof_material: 'roof_tiles' }, { roof_shape: 'hipped-and-gabled' }, { roof_shape: 'half_hipped' },
      { roof_shape: 'gabled', roof_color: '#504e48' }, { roof_shape: 'hipped', roof_color: 'darkgrey' }, { name: '한옥' }, { name: 'Small Hanok' }];
    const building = { extent: 100, length: properties.length, feature: (i: number) => ({ type: 3, properties: properties[i],
      loadGeometry: () => [[{ x: 30, y: 30 }, { x: 42, y: 30 }, { x: 42, y: 36 }, { x: 30, y: 36 }]] }) };
    const list = fromOverture({ layers: { building } } as never, 100);
    expect(list).toHaveLength(properties.length);
    for (const o of list) expect(isHanok(o, 72, kr)).toBe(true);
    const streets = { ...building, feature: (i: number) => ({ ...building.feature(i), properties: { building: 'yes', ...properties[i] } }) };
    for (const o of fromStreets(streets as never, 100, true)) expect(isHanok(o, 72, kr)).toBe(true);
    expect(isHanok(raw({ name: 'hanok' }), 72, regionFor(39, 125, 'kp'))).toBe(true);
    expect(isHanok(raw({ shape: 'gabled', tile: '#923e39' }), 72, kr)).toBe(false);
    expect(isHanok(raw(), 72, kr)).toBe(false);
  });

  it('finds the same houses when only the street map has answered', () => {
    const read = (properties: object) => fromStreets({ extent: 100, length: 1, feature: () => ({ type: 3, properties,
      loadGeometry: () => [[{ x: 30, y: 30 }, { x: 42, y: 30 }, { x: 42, y: 36 }, { x: 30, y: 36 }]] }) } as never, 100, true)[0];
    expect(isHanok(read({ render_height: 5 }), 72, kr, lane)).toBe(true);
    expect(isHanok(read({ render_height: 5, layer: 1 }), 72, kr, lane)).toBe(false);
    expect(isHanok(read({ render_height: 5, building: 'bridge' }), 72, kr, lane)).toBe(false);
  });

  it('keeps contrary tags, surveyed fronts, towers and Japanese houses out', () => {
    const o = raw({ roofMaterial: 'roof_tiles' });
    const contrary: Partial<Raw>[] = [{ floors: 3 }, { hi: 7.6 }, { lo: 1 }, { hidden: true }, { span: true }, { faith: 'christian' },
      { use: 'flats' }, { use: 'office' }, { use: 'parking' }, { use: 'works' }, { use: 'cover' }, { use: 'bridge' }, { use: 'stand' },
      { shape: 'flat' }, { mat: 'glass' }, { mat: 'concrete' }, { mat: 'brick' }, { mat: 'metal' },
      { book: { outline: o, front: { top: 'flat' }, built: [], high: 5, signs: [] } }];
    for (const q of contrary) expect(isHanok({ ...o, ...q }, 72, kr, lane)).toBe(false);
    expect(isHanok(raw({ use: 'shop' }, [rect(0, 0, 30, 5)]), 150, kr, lane)).toBe(false);
    expect(isHanok(o, 72, regionFor(35, 139, 'jp'), lane)).toBe(false);
    for (const a of [13, 421]) expect(isHanok(o, a, kr, lane)).toBe(false);
    expect(isHanok({ ...o, faith: 'buddhist', floors: 2, hi: 7.5 }, 420, kr)).toBe(true);
  });

  it('uses a stable share for large or roadside Bukchon houses, never for a recorded tile roof', () => {
    const q = { manner: 'gate', seed: .8 } as const;
    expect(isHanok(raw(), 130, kr, q)).toBe(true);
    expect(isHanok(raw(), 130, kr, { ...q, main: true })).toBe(false);
    expect(isHanok(raw(), 140, kr, q)).toBe(false);
    expect(isHanok(raw(), 140, kr, { ...q, seed: .61 })).toBe(true);
    expect(isHanok(raw({ roofMaterial: 'roof_tiles' }), 300, kr, q)).toBe(true);
    expect(isHanok(raw(), 261, kr, lane)).toBe(false);
  });

  it('locates the three quarters in tile coordinates without changing the next neighbourhood', () => {
    const at = (lat: number, lon: number, near: boolean) => {
      const u = mercX(lon) * TILES, v = mercY(lat) * TILES, tx = Math.floor(u), ty = Math.floor(v);
      const o = raw({}, [rect(1900 * (u - tx) - 5, 1900 * (v - ty) - 3, 10, 6)]);
      return readHouses([o], 1900, kr, 19, () => false, near, [], () => 42, [], undefined, [tx, ty])[0]?.hanok;
    };
    for (const near of [true, false]) {
      expect(at(37.5736, 126.9899, near)).toBe('lane');
      expect(at(37.5829, 126.9835, near)).toBe('gate');
      expect(at(35.815, 127.1525, near)).toBe('open');
      expect(at(37.5743, 126.992, near)).toBeUndefined();
    }
  });
});

const lots = {
  rectangle: [rect(30, 30, 12, 6)],
  L: [[30, 30, 45, 30, 45, 35, 34, 35, 34, 42, 30, 42]],
  U: [[30, 30, 46, 30, 46, 43, 41, 43, 41, 35, 34, 35, 34, 43, 30, 43]],
  ring: [rect(30, 30, 16, 14), rect(35, 34, 6, 6)],
  filled: [rect(30, 30, 13, 13)],
  triangle: [[30, 30, 44, 30, 33, 36]],
  crooked: [[30, 30, 42, 32, 44, 38, 34, 39, 29, 35]],
  sliver: [rect(30, 30, 28, .65)],
};

function draw(rings: number[][], near: boolean, manner: Manner = 'gate', neighbour?: number, shop = manner === 'lane', slope = 0) {
  const [b] = readHouses([raw({ roofMaterial: 'roof_tiles' }, rings)], 100, kr, 7, () => false, near);
  expect(b.hanok).toBe('gate');
  b.hanok = manner; b.shop = shop;
  const g = new Ground(1, 100, new Float32Array([0, slope, 0, slope])), mask = new Mask(100, 500), wall = new Surf(true), roof = new Surf();
  mask.fill(rings, HOUSE);
  mask.fill([rect(20, 24, 40, 4)], ROAD);
  if (neighbour !== undefined) mask.fill([rect(42 + neighbour, 20, 10, 30)], HOUSE);
  const { solid, bits, walls } = buildHouses([b], g, mask, wall, roof, kr, near);
  return { wall, roof, solid, walls, b, triangles: (wall.idx.n + roof.idx.n) / 3 + bits.length / 9 * 12 };
}

const kind = (s: Surf, i: number) => s.col.a[i * 4 + 3] / 16;
const cross = (x: number, z: number, a: number, b: number) => x * b - z * a;
function check(s: Surf, outline: number[]) {
  const pos = s.pos.a, idx = s.idx.a, triangles: number[][] = [];
  for (const attr of [s.pos, s.uv, s.info]) if (attr) expect(attr.a.subarray(0, attr.n).every(Number.isFinite)).toBe(true);
  let least = Infinity, shortest = Infinity, beyond = 0;
  for (let i = 0; i < s.idx.n; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2];
    const u = pos[c] - pos[a], v = pos[c + 1] - pos[a + 1], w = pos[c + 2] - pos[a + 2];
    least = Math.min(least, Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u));
    const tri = [pos[a], pos[a + 2], pos[b], pos[b + 2], pos[c], pos[c + 2]];
    if (kind(s, idx[i]) === GIWA) triangles.push(tri);
    for (const [px, pz] of [[pos[a] + (x + u) / 3, pos[a + 2] + (z + w) / 3], ...[a, b, c].map(j => [pos[j], pos[j + 2]])]) {
      if (inRing(outline, px, pz)) continue;
      let dist = Infinity;
      for (let j = 0, k = outline.length - 2; j < outline.length; k = j, j += 2)
        dist = Math.min(dist, gap(px, pz, outline[k], outline[k + 1], outline[j], outline[j + 1]));
      beyond = Math.max(beyond, dist);
    }
  }
  for (let i = 0; i < s.nor.n; i += 4) shortest = Math.min(shortest, Math.hypot(s.nor.a[i], s.nor.a[i + 1], s.nor.a[i + 2]));
  expect(shortest).toBeGreaterThan(124);
  expect(least).toBeGreaterThan(1e-7);
  expect(beyond).toBeLessThan(1);
  return (x: number, z: number) => triangles.some(([a, b, c, d, e, f]) => {
    const u = cross(c - a, d - b, x - a, z - b), v = cross(e - c, f - d, x - c, z - d), w = cross(a - e, b - f, x - e, z - f);
    return Math.max(u, v, w) < .0001 || Math.min(u, v, w) > -.0001;
  });
}

describe('the roofs and their walls', () => {
  for (const [name, rings] of Object.entries(lots)) it(`covers the wings of a ${name} at both distances`, () => {
    const outer = rings[0], yard = name === 'filled' ? rect(34.64, 34.64, 3.72, 3.72) : rings[1];
    for (const near of [true, false]) {
      const { roof, wall, triangles, solid } = draw(rings, near);
      expect(triangles).toBeLessThan(near ? 900 : 60);
      expect(solid.length).toBe(near ? outer.length * 2 : 0);
      expect(wall.info?.n).toBe(wall.count * 4);
      check(wall, outer);
      const covers = check(roof, outer), { x0, z0, x1, z1 } = box(outer);
      let missed = 0;
      for (let z = z0 + .07; z < z1; z += .19) for (let x = x0 + .09; x < x1; x += .19)
        if (inRing(outer, x, z) && !(yard && inRing(yard, x, z)) && !covers(x, z)) missed++;
      expect(missed).toBe(0);
      if (yard) expect(covers(36.5, 36.5)).toBe(false);
      const ridges = { L: 2, U: 3, ring: 4, filled: 4, rectangle: 1 }[name];
      if (ridges) {
        const peaks = new Set<string>();
        for (let i = 0; i < roof.count; i++) if (kind(roof, i) === GIWA && roof.pos.a[i * 3 + 1] > 4.25)
          peaks.add(`${roof.pos.a[i * 3]}/${roof.pos.a[i * 3 + 2]}`);
        expect(peaks.size).toBe(yard ? ridges : ridges + 1);
      }
    }
  });

  it('keeps a rotated courtyard open even when a straight wall has an extra map point', () => {
    const lot = [0, 0, 6, 0, 12, 0, 12, 12, 0, 12], r: number[] = [];
    for (let i = 0; i < lot.length; i += 2) r.push(40 + .8 * lot[i] - .6 * lot[i + 1], 30 + .6 * lot[i] + .8 * lot[i + 1]);
    const { roof } = draw([r], true, 'open'), covers = check(roof, r);
    expect(covers(41.2, 38.4)).toBe(false);
    expect(covers(38, 36)).toBe(true);
  });

  it('fills every gable with plaster or brick, never bare wood', () => {
    for (const lot of [lots.rectangle, lots.crooked, lots.triangle]) for (const near of [true, false]) {
      const { roof } = draw(lot, near, 'open'), { a } = roof.idx, at = (i: number) => roof.pos.a.subarray(i * 3, i * 3 + 3);
      let filled = 0, bare = 0;
      for (let i = 0; i < roof.idx.n; i += 3) {
        const [p, q, r] = [at(a[i]), at(a[i + 1]), at(a[i + 2])], n = a[i] * 4;
        if (Math.abs(roof.nor.a[n + 1]) > 6 || Math.max(p[1], q[1], r[1]) - Math.min(p[1], q[1], r[1]) < .45) continue;
        const size = Math.hypot((q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])) / 2;
        const long = Math.max(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]), Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]));
        // Beams and bargeboards are narrow strips of wood.
        if (Math.min(p[1], q[1], r[1]) < 2.6 || size * 2 / long < .45) continue;
        if (roof.col.a[n] === 0x50 && roof.col.a[n + 1] === 0x33) bare += size; else filled += size;
      }
      expect(filled).toBeGreaterThan(1);
      expect(bare).toBe(0);
    }
  });

  it('leaves party walls bare and trims the eaves over an alley', () => {
    for (const [gap, limit] of [[0, 42], [1.6, 42.35], [4, 42.62]]) {
      const { roof } = draw(lots.rectangle, true, 'open', gap);
      const xs = Array.from({ length: roof.count }, (_, i) => kind(roof, i) === GIWA ? roof.pos.a[i * 3] : 0);
      expect(Math.max(...xs)).toBeCloseTo(limit);
    }
  });

  it('brings the gate down to a sloping street', () => {
    const { roof } = draw(lots.filled, true, 'gate', undefined, false, 12);
    const at = Array.from({ length: roof.count }, (_, i) => i).filter(i => kind(roof, i) === PLANKS);
    expect(at).toHaveLength(4);
    const p = roof.pos.a, foot = Math.min(...at.map(i => p[i * 3 + 1])), left = Math.min(...at.map(i => p[i * 3]));
    expect(foot).toBeLessThanOrEqual(left * .12 + .001);
  });

  it('faces a single studded gate or shop windows to the lane, not the yard', () => {
    const { roof, b } = draw(lots.filled, true);
    const kinds = Array.from({ length: roof.count }, (_, i) => kind(roof, i));
    expect(kinds.filter(k => k === PLANKS)).toHaveLength(4);
    for (const k of [EAVE, ASHLAR, LATTICE]) expect(kinds).toContain(k);
    expect(b.front).toMatchObject({ nz: -1, z: 30 });
    const shop = draw(lots.filled, true, 'gate', undefined, true);
    expect(shop.walls.some(w => w.street && w.units?.some(Boolean))).toBe(true);
    expect(Array.from({ length: shop.roof.count }, (_, i) => kind(shop.roof, i))).not.toContain(PLANKS);
    const { walls } = draw(lots.filled, true, 'lane');
    expect(walls.some(w => w.street && w.units?.some(Boolean))).toBe(true);
  });
});
