import type { VectorTile } from '@mapbox/vector-tile';
import { expect, it, vi } from 'vitest';
import { clearingsOf, type Landmark, planOf, underOf } from '../src/landmarks';
import { originAt, tileAt, tileCorner, tileSize } from '../src/shared/geo';
import { regionFor } from '../src/shared/region';
import { buildTile, type Site } from '../src/worker/build';
import { SLABS } from '../src/worker/geom';
import { planBridges } from '../src/worker/levels';
import type { Elevation, MapTiles } from '../src/worker/sources';
import { EXT, type Passages, type Way, waysOf } from '../src/worker/ways';

const feature = (properties: object, p: number[], type = 2) => ({
  type, properties, loadGeometry: () => [Array.from({ length: p.length / 2 }, (_, i) => ({ x: p[2 * i], y: p[2 * i + 1] }))],
});
const layer = (list: ReturnType<typeof feature>[]) => ({ extent: EXT, length: list.length, feature: (i: number) => list[i] });
const tile = (...lines: ReturnType<typeof feature>[]) => ({ layers: { transportation: layer(lines) } }) as unknown as VectorTile;
const tunnel = (kind: string, p: number[], extra = {}) => feature({ class: kind, brunnel: 'tunnel', layer: -1, ...extra }, p);
const flat = { floor: 0, need: async () => true, at: () => 0, patch: () => ({ at: () => 0 }), tops: () => 0 };

it('opens only street tunnels in one outline, allowing three metres at the portals only', () => {
  const under = { rings: [[100, 100, 200, 100, 200, 180, 100, 180], [260, 100, 300, 100, 300, 180, 260, 180]], unit: .5 };
  const p = [94, 140, 150, 140, 206, 140], outside = [120, 250, 180, 250];
  const t = tile(tunnel('primary', p, { oneway: -1 }), tunnel('secondary', p), tunnel('tertiary', p), tunnel('minor', p),
    tunnel('service', p, { oneway: 1, service: 'driveway' }), tunnel('tertiary', outside),
    tunnel('service', [93, 140, 150, 140]), tunnel('service', [110, 140, 150, 181, 190, 140]),
    tunnel('service', [120, 140, 280, 140]), tunnel('primary', p, { layer: -2 }), tunnel('transit', p, { subclass: 'subway' }),
    ...['rail', 'track', 'path', 'busway', 'trunk', 'motorway'].map(kind => tunnel(kind, p)));
  expect(waysOf(t, 0, 0, false)).toEqual([]);
  const tunnels: Way[] = [], streets = waysOf(t, 0, 0, false, 0, false, tunnels, under);
  expect(streets.map(w => w.rank)).toEqual([5, 4, 3, 2, 1]);
  expect(streets[0]).toMatchObject({ p: [206, 140, 150, 140, 94, 140], oneway: 1, half: 5.6 });
  expect(streets[4]).toMatchObject({ p, oneway: 1, service: 'driveway' });
  expect(streets.every(w => !w.bridge && !w.tunnel && w.layer === undefined)).toBe(true);
  expect(tunnels.map(w => w.p)).toEqual([outside, p]); // The existing two-way underpass candidates, including the busway.
});

it('replans both halves of a bridge when a neighbouring tile gains a street under a landmark', async () => {
  const bridge = { class: 'secondary', brunnel: 'bridge', layer: 1 };
  const west = tile(feature(bridge, [EXT - 120, 1000, EXT, 1000]));
  const east = tile(feature(bridge, [0, 1000, 120, 1000]), tunnel('primary', [10, 920, 10, 1080], { oneway: 1 }));
  const under = { rings: [[EXT, 910, EXT + 30, 910, EXT + 30, 1090, EXT, 1090]], unit: .5 };
  async function height(x: number, passages?: Passages) {
    const area = Array.from({ length: 9 }, (_, i) => i === 4 - x ? west : i === 5 - x ? east : null);
    const plan = await planBridges(x, 0, .5, {} as MapTiles, flat as unknown as Elevation, area, [], () => {}, false, undefined, false, passages);
    const span = plan.finish(flat.at, flat.at, () => false)[0];
    return span.y!.at(x ? 0 : -1)!;
  }
  const before = await height(0), raised = await height(0, under);
  expect(raised).toBeGreaterThan(before + 1);
  expect(await height(1, under)).toBeCloseTo(raised);
  expect(await height(1)).toBeCloseTo(before);
});

it('paves a turned landmark plan without narrowing the road to fit the old building', async ({ onTestFinished }) => {
  const origin = originAt(37.5725, 126.988), [tx, ty] = tileAt(origin, 0, 0), [x, z] = tileCorner(origin, tx, ty), k = tileSize(origin) / EXT;
  const mark: Landmark = { name: 'Arcade', lat: origin.lat, lon: origin.lon, look: 90, clear: 5,
    under: [[[-25, -55], [25, -55], [25, 55], [-25, 55]]], build() { throw Error('Only the plan is needed'); } };
  const plans = [{ mark: { ...planOf(mark), build: mark.build }, x: x + 1000 * k, z: z + 1000 * k }];
  const t = tile(tunnel('primary', [900, 1000, 1100, 1000], { oneway: 1 }));
  const building = layer([feature({ render_height: 24 }, [900, 960, 1100, 960, 1100, 1040, 900, 1040, 900, 960], 3)]);
  const tiles = { get: async (_z: number, i: number, j: number) => i === tx && j === ty ? { layers: { ...t.layers, building } } : null };
  const none = { get: async () => null, has: async () => false };
  const site = { origin, region: regionFor(origin.lat, origin.lon, 'kr'), tiles, elev: flat, facts: none, land: none, aerial: none, survey: none,
    clear: clearingsOf(plans), under: underOf(plans), known: [], rails: [] } as unknown as Site;
  vi.stubGlobal('OffscreenCanvas', class { getContext() { return new Proxy({}, { get: () => () => {} }); } transferToImageBitmap() {} });
  onTestFinished(() => { vi.unstubAllGlobals(); });
  for (const lod of [0, 1]) {
    const d = await buildTile(site, tx, ty, lod);
    expect(d.roads).toMatchObject([{ rank: 5, oneway: 1, bridge: false, half: 5.6 }]);
    expect(d.meshes.road).toBeDefined();
    expect(d.meshes.green?.col[3]).toBe(SLABS * 16);
    for (const key of ['cars', 'lamps', 'trees', 'posts'] as const) expect(d[key]).toHaveLength(0);
  }
});
