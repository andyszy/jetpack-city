import earcut from 'earcut';
import { gap, hash, mercX, mercY, mix, TILES } from '../shared/geo';
import type { Region } from '../shared/region';
import type { House, Unit } from './buildings';
import { box, type Raw } from './facts';
import { ASHLAR, BRICKS, cut, EAVE, GIWA, GRAVEL, HOUSE, LATTICE, type Mask, PLAIN, PLANKS, ROAD, SKYLIGHT, type Surf } from './geom';
import type { Plan } from './grand';
import { areaOf, inRing } from './rings';
import { Trim } from './trim';
import { EXT, Pieces, RAIL, type Way } from './ways';

export type Manner = 'lane' | 'gate' | 'open';
interface Quarter { manner: Manner; seed: number; main?: boolean }

// Approximate blocks, not administrative boundaries. Keep the big streets outside.
export const HANOK_QUARTERS: { manner: Manner; ring: [number, number][] }[] = [
  // Ikseon-dong, as OpenStreetMap draws the hanok quarter (way 980200451).
  { manner: 'lane', ring: [
    [37.57407, 126.99022], [37.57397, 126.9903], [37.57372, 126.99047], [37.57314, 126.99087], [37.5731, 126.9908],
    [37.57294, 126.99086], [37.57289, 126.99069], [37.57283, 126.99053], [37.57275, 126.99034], [37.57293, 126.99013],
    [37.57288, 126.98986], [37.57282, 126.98951], [37.57283, 126.98934], [37.5731, 126.98935], [37.57312, 126.98939],
    [37.57328, 126.98937], [37.57327, 126.98935], [37.57338, 126.98932], [37.57335, 126.98911], [37.57363, 126.98905],
    [37.5737, 126.98917], [37.57372, 126.98942], [37.57396, 126.98937], [37.57424, 126.9894], [37.57426, 126.98957],
    [37.57431, 126.99005],
  ] },
  // Bukchon: Gahoe-dong and the lanes down through Gye-dong.
  { manner: 'gate', ring: [
    [37.58101, 126.98158], [37.58358, 126.98179], [37.58494, 126.98324], [37.58455, 126.98493],
    [37.58464, 126.98627], [37.58337, 126.98743], [37.5801, 126.98702], [37.57956, 126.98547],
    [37.58043, 126.98457], [37.58029, 126.9826],
  ] },
  // Jeonju, east of Gyeonggijeon.
  { manner: 'open', ring: [
    [35.81256, 127.1509], [35.81293, 127.14916], [35.81458, 127.14905], [35.81517, 127.15079],
    [35.81835, 127.15022], [35.81847, 127.15488], [35.81639, 127.15645], [35.81336, 127.1553],
  ] },
];

function charcoal(s: string) {
  if (/^(dark[ _-]?gr[ae]y|black|charcoal)$/i.test(s)) return true;
  if (!/^#[0-9a-f]{6}$/i.test(s)) return false;
  const c = parseInt(s.slice(1), 16), r = c >> 16, g = c >> 8 & 255, b = c & 255, high = Math.max(r, g, b);
  return high <= 116 && high - Math.min(r, g, b) <= 23;
}

export function isHanok(o: Raw, area: number, region: Region, quarter?: Quarter) {
  if (region.cc !== 'kr' && region.cc !== 'kp') return false;
  if (o.hints) o = { ...o, ...o.hints };
  if (area < 14 || area > 420 || o.lo || o.first || o.hidden || o.span || o.hi > 7.5 || o.floors > 2 ||
    (o.measured ?? 0) > 7.5 || o.deck || o.profile || o.podium || o.hotel || o.book?.front ||
    (o.faith && o.faith !== 'none' && o.faith !== 'buddhist') ||
    ['flats', 'office', 'works', 'parking', 'stand', 'cover', 'bridge'].includes(o.use)) return false;
  const shape = o.shape.toLowerCase().replace(/[ _-]/g, '');
  if (shape === 'flat' || /brick|glass|concrete|metal|steel/i.test(o.mat) || /metal|glass|concrete/i.test(o.roofMaterial ?? '') ||
    o.given === '#5a81a0' || o.given === '#bd8161') return false;
  if (o.use === 'shop' && area > 70) {
    const r = o.rings[0];
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
      if (Math.hypot(r[i] - r[j], r[i + 1] - r[j + 1]) > Math.max(17, Math.sqrt(area * 2.8))) return false;
  }
  if (/^roof[ _-]?tiles$/i.test(o.roofMaterial ?? '') || /^(hipped(and)?gabled|halfhipped|gabled(and)?hipped|hipandgable)$/.test(shape) ||
    ((shape === 'gabled' || shape === 'hipped') && charcoal(o.tile)) || /한옥|hanok/i.test(o.name ?? '')) return true;
  if (!quarter || area > 260 || (shape && shape !== 'gabled' && shape !== 'hipped')) return false;
  return quarter.manner !== 'gate' || (area <= 130 && !quarter.main) || quarter.seed < .65;
}

// Read the survey before neighbours and settle can discard a height or a clearance.
export function hanokHomes(raw: Raw[], region: Region, size: number, seed: number, ways: Way[], tile?: [number, number]) {
  if (region.cc !== 'kr' && region.cc !== 'kp') return;
  const out = new Map<Raw, Manner>(), grid = 8192 / size, k = size / EXT;
  const blocks = tile ? HANOK_QUARTERS.map(({ manner, ring }) => {
    const r = ring.flatMap(([lat, lon]) => [(mercX(lon) * TILES - tile[0]) * size, (mercY(lat) * TILES - tile[1]) * size]);
    return { manner, r, ...box(r) };
  }).filter(b => b.x1 > 0 && b.x0 < size && b.z1 > 0 && b.z0 < size) : [];
  const roads = blocks.some(b => b.manner === 'gate') ? ways.filter(w => w.rank >= 3 && w.rank < RAIL && !w.layer && !w.tunnel && !w.bridge) : [];
  const pieces = roads.length && new Pieces(roads, 22 / k);
  function main(x: number, z: number) {
    if (!pieces) return false;
    const near = pieces.at(x / k, z / k);
    for (let j = 0; j < near.length; j += 2) {
      const { p, half } = roads[near[j]], i = near[j + 1];
      if (gap(x, z, p[i] * k, p[i + 1] * k, p[i + 2] * k, p[i + 3] * k) < half + 9) return true;
    }
    return false;
  }
  for (const o of raw) {
    if (!blocks.length && !o.shape && !o.hints?.shape && !o.roofMaterial && !o.name) continue;
    const x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2;
    const block = blocks.find(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && inRing(b.r, x, z));
    const quarter = block && { manner: block.manner, main: main(x, z), seed: hash(seed, Math.round(x * grid), Math.round(z * grid)) };
    if (isHanok(o, Math.abs(areaOf(o.rings[0])), region, quarter)) out.set(o, block?.manner ?? 'gate');
  }
  return out;
}

const TILES_GREY = [0x3f4246, 0x494c51, 0x505357, 0x504e48, 0x5a5c5d, 0x474949, 0x44474a];
export function setHanok(b: House, manner: Manner) {
  b.hanok = manner;
  // A small public hall in a hanok keeps the house's own front and door.
  b.civic = b.paths = undefined;
  b.h = 2.7 + .4 * b.seed + hanokRise(b.seed);
  b.rgb = 0xeee6d6;
  b.roof = TILES_GREY[Math.floor(b.seed * 73) % TILES_GREY.length];
  b.shop = manner === 'lane' || b.use === 'shop';
  b.crest = b.attic = false;
}
export const hanokRise = (seed: number) => 1.6 + .75 * (seed * 19 % 1);

interface Side { ax: number; az: number; bx: number; bz: number; ga: number; gb: number; nx: number; nz: number; len: number; outer: boolean; street: boolean; bays: number }
function overhang(mask: Mask, x: number, z: number, nx: number, nz: number) {
  const house = (d: number) => mask.at(x + nx * d, z + nz * d) & HOUSE;
  return house(.68) ? 0 : house(1.7) || house(2.5) ? .35 : .62;
}

/** A lane may be too narrow even for the street mask. */
export function hanokFront<T extends Side>(parts: T[], mask: Mask) {
  let front: T | undefined, best = Infinity;
  for (const p of parts) {
    if (!p.outer || p.len < 1.8) continue;
    const x = (p.ax + p.bx) / 2, z = (p.az + p.bz) / 2;
    if (!overhang(mask, x, z, p.nx, p.nz)) continue;
    let cost = 24;
    for (let d = .75; d < 18; d += .75) {
      const m = mask.at(x + p.nx * d, z + p.nz * d);
      if (m & ROAD) { p.street = true; cost = d; break; }
      if (m & HOUSE) break;
    }
    cost -= Math.min(12, p.len) * .04;
    if (cost < best) { front = p; best = cost; }
  }
  if (front) front.street = true;
  return front;
}

type V = [number, number, number];
const between = (a: V, b: V, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const up = (a: V, h: number): V => [a[0], a[1] + h, a[2]];
const WOOD = 0x503324, LIME = 0xe5dcc7, CAP = 0x323538;

/** The first texture coordinate follows the eave even on the diagonal cuts in a valley. */
function face(s: Surf, points: V[], n: V, rgb: number, kind = PLAIN, tx = 1, tz = 0) {
  const [a, b, c] = points, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2];
  const nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u, len = Math.hypot(nx, ny, nz);
  if (len < 1e-6) return;
  const flip = nx * n[0] + ny * n[1] + nz * n[2] < 0, k = (flip ? -1 : 1) / len, first = s.count;
  for (const [x, h, z] of points) s.vert(x, h, z, nx * k, ny * k, nz * k, x * tx + z * tz, (z * tx - x * tz) * 1.15, rgb, kind);
  for (let i = 1; i + 1 < points.length; i++) if (flip) s.tri(first, first + i + 1, first + i); else s.tri(first, first + i, first + i + 1);
}

function ridge(trim: Trim, a: V, b: V, start: boolean, end: boolean) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz);
  if (l < .2) return;
  const nx = dz / l, nz = -dx / l, at = (p: V, s: number, y: number): V => [p[0] + nx * s, p[1] + y, p[2] + nz * s];
  const reach = Math.min(.95 / l, .3), line = [a];
  if (start) line.push(between(a, b, reach));
  if (end) line.push(between(a, b, 1 - reach));
  line.push(b);
  if (start) line[0] = up(a, .125);
  if (end) line[line.length - 1] = up(b, .125);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    for (const sign of [-1, 1]) {
      const r = sign * .115;
      trim.face(at(a, r, -.25), at(b, r, -.25), at(b, r, .07), at(a, r, .07), [sign * nx, 0, sign * nz], LIME);
      trim.face(at(a, r, .07), at(b, r, .07), at(b, 0, .215), at(a, 0, .215), [nx * sign * .78, .625, nz * sign * .78], CAP);
    }
  }
  for (const sign of [-1, 1]) if (sign < 0 ? start : end) {
    const p = sign < 0 ? line[0] : line[line.length - 1];
    trim.face(at(p, -.115, -.1), at(p, .115, -.1), at(p, .115, .16), at(p, -.115, .16), [-nz * sign, 0, nx * sign], LIME);
  }
}

/** The sloping edge of a gable: a wooden board under a row of dark tiles. */
function verge(trim: Trim, a: V, b: V, out: V) {
  if (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < .25) return;
  const at = (p: V, o: number, h: number): V => [p[0] + out[0] * o, p[1] + h, p[2] + out[2] * o];
  trim.face(at(a, .05, -.24), at(b, .05, -.24), at(b, .05, -.02), at(a, .05, -.02), out, WOOD);
  trim.bar(at(a, .04, .02), at(b, .04, .02), .06, CAP);
}
/** An upright face with three or four corners, its bricks level. */
function upright(s: Surf, points: V[], out: V, rgb: number, kind: number) {
  const first = s.count, [a, b, c] = points, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2];
  const turn = (y * w - z * v) * out[0] + (z * u - x * w) * out[1] + (x * v - y * u) * out[2];
  if (Math.abs(turn) < 1e-6) return;
  for (const p of points) s.vert(p[0], p[1], p[2], out[0], out[1], out[2], p[2] * out[0] - p[0] * out[2], p[1], rgb, kind);
  for (let i = 1; i + 1 < points.length; i++) if (turn < 0) s.tri(first, first + i + 1, first + i); else s.tri(first, first + i, first + i + 1);
}
/** What fills a gable: plaster, or brick on some of the walled houses. */
function infill(b: House): [number, number] {
  return b.hanok === 'gate' && b.seed * 83 % 1 < .45 ? [b.seed < .57 ? 0xa35a43 : 0x59595a, BRICKS] : [LIME, PLAIN];
}

interface Edge {
  a: V; b: V; nx: number; nz: number; len: number; axis: number; at: number; rim: boolean; over: number;
  line?: number; hip: number;
}

// Pair the two walls of each wing. An L or U is a courtyard with one or two sides missing.
function wings(rings: number[][], p: Plan, y: number, mask: Mask, near: boolean) {
  const loops: Edge[][] = [], all: Edge[] = [];
  for (const r of rings) {
    const hole = r !== rings[0], turn = Math.sign(areaOf(r)) * (hole ? -1 : 1), loop: Edge[] = [];
    for (let i = 0; i < r.length; i += 2) {
      const j = (i + 2) % r.length, dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], len = Math.hypot(dx, dz);
      if (len < 1.2) return;
      const nx = turn * dz / len, nz = -turn * dx / len, x = r[i] + dx / 2, z = r[i + 1] + dz / 2;
      const along = nx * p.ux + nz * p.uz, across = nz * p.ux - nx * p.uz;
      if (Math.min(Math.abs(along), Math.abs(across)) > .2) return;
      const axis = Math.abs(along) > .7 ? 0 : 1;
      const at = axis ? (z - p.z) * p.ux - (x - p.x) * p.uz : (x - p.x) * p.ux + (z - p.z) * p.uz;
      const rim = !hole && Math.abs(at - (axis ? p.w : p.l) * Math.sign(axis ? across : along)) < .55;
      const over = !near ? 0 : hole ? .35 : Math.min(...[.2, .5, .8].map(t => overhang(mask, r[i] + dx * t, r[i + 1] + dz * t, nx, nz)));
      loop.push({ a: [r[i], y, r[i + 1]], b: [r[j], y, r[j + 1]], nx, nz, len, axis, at, rim, over, hip: 0 });
    }
    if (loop.some((e, i) => e.axis === loop[(i + 1) % loop.length].axis)) return;
    loops.push(loop); all.push(...loop);
  }
  const inside = all.filter(e => !e.rim);
  if (all.length === 4 && !inside.length) {
    for (const e of all) if (e.axis) e.line = 0;
  } else {
    if ((all.length !== 8 && all.length !== 6) || inside.length !== (loops.length > 1 ? 4 : all.length / 2 - 1)) return;
    for (const e of inside) {
      const other = all.find(q => q.rim && q.axis === e.axis && q.nx * e.nx + q.nz * e.nz < -.9);
      if (!other || other.line !== undefined || Math.abs(e.at - other.at) < 1.4) return;
      e.line = other.line = (e.at + other.at) / 2;
    }
  }
  const slopes = all.filter(e => e.line !== undefined), main = slopes.reduce((a, b) => a.len >= b.len ? a : b);
  for (const loop of loops) for (let i = 0; i < loop.length; i++) {
    const a = loop[(i + loop.length - 1) % loop.length], e = loop[i], b = loop[(i + 1) % loop.length];
    if (e.line === undefined) {
      if (a.line === undefined || a.line !== b.line) return;
      if (e.over && (a === main || b === main) && e.len > 3 && main.len > 5)
        e.hip = Math.min(1.35, e.len * .21, a.len * .27, b.len * .27);
    }
    if (!e.rim && e.len <= a.over + b.over + .6) return;
  }
  return loops;
}

function wingRoof(b: House, loops: Edge[][], p: Plan, y: number, rise: number, rgb: number, roof: Surf, trim: Trim, near: boolean) {
  const above: V = [0, 1, 0], [fill, kind] = infill(b);
  for (const loop of loops) {
    const next = (i: number) => (i + 1) % loop.length, prev = (i: number) => (i + loop.length - 1) % loop.length;
    const eaves = loop.map((b, i): V => {
      const a = loop[prev(i)], det = a.nx * b.nz - a.nz * b.nx;
      const dx = (a.over * b.nz - b.over * a.nz) / det, dz = (a.nx * b.over - b.nx * a.over) / det;
      const k = .89 / Math.max(.89, Math.hypot(dx, dz)), lift = a.over && b.over && a.rim && b.rim ? .23 : 0;
      return [b.a[0] + dx * k, y + lift, b.a[2] + dz * k];
    });
    // The two outside slopes share a hip; the two inside ones share a valley.
    // Both seams finish at the very same intersection of the ridge lines.
    const peaks = loop.map((b, i): V => {
      const a = loop[prev(i)];
      if (a.line !== undefined && b.line !== undefined) {
        const x = a.axis ? b.line : a.line, z = a.axis ? a.line : b.line;
        return [p.x + x * p.ux - z * p.uz, y + rise, p.z + x * p.uz + z * p.ux];
      }
      const j = a.line === undefined ? prev(i) : i, e = loop[j], c = between(eaves[j], eaves[next(j)], .5);
      return [c[0] - e.nx * e.hip, y + rise, c[2] - e.nz * e.hip];
    });
    const waist = loop.map((b, i): V => {
      const a = loop[prev(i)], e = a.line === undefined ? a : b.line === undefined ? b : null;
      const q = between(eaves[i], peaks[i], .5);
      if (e) { q[0] -= e.nx * e.hip / 2; q[2] -= e.nz * e.hip / 2; }
      q[1] = y + rise * .36 + (eaves[i][1] - y) * .42;
      return q;
    });
    loop.forEach((e, i) => {
      const j = next(i), a = eaves[i], b = eaves[j], c = peaks[i], d = peaks[j], m = waist[i], n = waist[j];
      const out: V = [e.nx, 0, e.nz], tx = (e.b[0] - e.a[0]) / e.len, tz = (e.b[2] - e.a[2]) / e.len;
      if (!near) {
        if (e.line === undefined) face(roof, [a, b, c], out, fill);
        else face(roof, [a, b, d, c], above, rgb, GIWA, tx, tz);
        return;
      }
      const skirt = e.line === undefined, reach = Math.min(.42, 1.7 / e.len);
      if (!skirt && a[1] > y && loop[prev(i)].line !== undefined) {
        trim.bar(up(between(a, m, .08), .04), up(m, .04), .075, CAP);
        trim.bar(up(m, .04), up(c, .04), .075, CAP);
      }
      const stops = [0, ...(a[1] > y ? [reach / 2, reach] : []), ...(b[1] > y ? [1 - reach, 1 - reach / 2] : []), 1];
      const at = (t: number) => {
        const q = between(a, b, t), h = (a[1] - y) * Math.max(0, 1 - t / reach) ** 2 + (b[1] - y) * Math.max(0, 1 - (1 - t) / reach) ** 2;
        q[1] = y + h;
        return q;
      };
      for (let k = 1; k < stops.length; k++) {
        const u = stops[k - 1], v = stops[k], l = at(u), r = at(v), l1 = between(m, n, u), r1 = between(m, n, v);
        const band = [l, r, r1, l1];
        if (!skirt || e.hip) face(roof, band, above, rgb, GIWA, tx, tz); else upright(roof, band, out, fill, kind);
        if (e.over) {
          trim.face(l, r, up(r, -.26), up(l, -.26), out, 0x574539, EAVE, l[0] * tx + l[2] * tz);
          trim.face(up(l, -.26), up(r, -.26), up(between(e.a, e.b, v), -.18), up(between(e.a, e.b, u), -.18), [0, -1, 0], WOOD);
        }
      }
      if (skirt) {
        upright(roof, [m, n, c], out, fill, kind);
        for (const q of [m, n]) verge(trim, q, c, out);
        if (!e.hip) { verge(trim, a, m, out); verge(trim, b, n, out); }
      } else {
        face(roof, [m, n, d, c], above, rgb, GIWA, tx, tz);
        if (e.rim && (loop.length > 4 || loops.length > 1 || e.at > 0))
          ridge(trim, c, d, loop[prev(i)].line === undefined && !!loop[prev(i)].over, loop[j].line === undefined && !!loop[j].over);
      }
    });
  }
}

/** On a crooked plot cut the two pitches to the actual triangles, not the bounding box. */
function clipped(house: House, rings: number[][], p: Plan, y: number, rise: number, rgb: number, roof: Surf, trim: Trim, near: boolean) {
  const [fill, kind] = infill(house), points: number[] = [], holes: number[] = [], ends: number[] = [];
  const at = (u: number, v: number, h = y + rise * (1 - Math.abs(v) / p.w)): V => [p.x + u * p.ux - v * p.uz, h, p.z + u * p.uz + v * p.ux];
  for (const r of rings) {
    const first = points.length;
    if (first) holes.push(first / 2);
    for (let i = 0; i < r.length; i += 2) {
      const x = r[i] - p.x, z = r[i + 1] - p.z, v = z * p.ux - x * p.uz;
      points.push(x * p.ux + z * p.uz, Math.abs(v) < .0001 ? 0 : v);
    }
    const turn = Math.sign(areaOf(r)) * (first ? -1 : 1);
    for (let i = first, j = points.length - 2; i < points.length; j = i, i += 2) {
      const a = points[j], b = points[j + 1], c = points[i], d = points[i + 1], l = at(a, b), r = at(c, d);
      const normal: V = [(r[2] - l[2]) * turn, 0, (l[0] - r[0]) * turn];
      const close = (a: V, b: V) => {
        const left = a[1] > y + .0001, right = b[1] > y + .0001;
        if (!left && !right) return;
        const low = (p: V): V => [p[0], y, p[2]];
        const len = Math.hypot(normal[0], normal[2]) || 1, out: V = [normal[0] / len, 0, normal[2] / len];
        upright(roof, [low(a), low(b), ...(right ? [b] : []), ...(left ? [a] : [])], out, fill, kind);
        if (near) verge(trim, a, b, out);
      };
      if ((b > 0) !== (d > 0)) ends.push(mix(a, c, b / (b - d)));
      if (b * d < 0) {
        const peak = at(mix(a, c, b / (b - d)), 0);
        close(l, peak); close(peak, r);
      } else close(l, r);
    }
  }
  const indices = earcut(points, holes);
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.slice(i, i + 3).flatMap(j => [points[j * 2], points[j * 2 + 1]]);
    for (const s of [-1, 1]) {
      const q = cut(tri, 0, s, 0), side: V[] = [];
      for (let j = 0; j < q.length; j += 2) side.push(at(q[j], q[j + 1]));
      if (side.length >= 3) face(roof, side, [0, 1, 0], rgb, GIWA, p.ux, p.uz);
    }
  }
  ends.sort((a, b) => a - b);
  if (near) for (let i = 1; i < ends.length; i += 2) ridge(trim, at(ends[i - 1], 0), at(ends[i], 0), true, true);
}

/** Only the walls see a yard cut from a filled lot. Traffic still sees the original house. */
export function hanokRoof(b: House, rings: number[][], plan: Plan | null, y: number, mask: Mask, roof: Surf, trim: Trim, near: boolean) {
  const { x0, x1, z0, z1 } = box(rings[0]), rise = hanokRise(b.seed);
  const p = plan ?? { x: (x0 + x1) / 2, z: (z0 + z1) / 2, ux: 1, uz: 0, l: (x1 - x0) / 2, w: (z1 - z0) / 2, fill: 0 };
  if (rings.length === 1 && rings[0].length === 8 && p.fill > .94 && p.w > 4.5 && b.area > 80) {
    const depth = Math.min(5.2, p.w - 1.86), l = p.l - depth, w = p.w - depth;
    const yard = [[-l, -w], [-l, w], [l, w], [l, -w]].flatMap(([u, v]) => [p.x + u * p.ux - v * p.uz, p.z + u * p.uz + v * p.ux]);
    rings = [rings[0], yard];
  }
  const loops = p.w > .8 && wings(rings, p, y, mask, near);
  if (loops) wingRoof(b, loops, p, y, rise, b.roof, roof, trim, near);
  else clipped(b, rings, p, y, rise, b.roof, roof, trim, near);
  for (const r of rings.slice(1)) {
    const glass = b.hanok === 'lane' && b.seed * 47 % 1 < .28, h = glass ? y - .17 : b.ref + .2;
    const t = earcut(r);
    for (let i = 0; i < t.length; i += 3) {
      const q = t.slice(i, i + 3).map((j): V => [r[j * 2], h, r[j * 2 + 1]]);
      face(roof, q, [0, 1, 0], glass ? 0x98b6bd : 0xd7bf99, glass ? SKYLIGHT : GRAVEL, p.ux, p.uz);
    }
  }
  return rings;
}

const PAINT = [0x4b9d99, 0x293750, 0xede1bd, 0xce8686];
export function hanokWall(b: House, p: Side, top: number, door: number, shops: (Unit | null)[] | undefined, mask: Mask, roof: Surf, trim: Trim) {
  const { ax, az, nx, nz, len, bays } = p, ref = b.ref, h = top - ref, w = len / bays;
  const along = (t: number, y: number, o: number): V => [ax - nz * t + nx * o, ref + y, az + nx * t + nz * o];
  const over = p.outer ? overhang(mask, ax - nz * len / 2, az + nx * len / 2, nx, nz) : .35;
  if (!over || len < .5) return;
  const out: V = [nx, 0, nz], panel = (a: number, c: number, low: number, high: number, o: number, tone: number, kind = PLAIN) =>
    trim.face(along(a, low, o), along(c, low, o), along(c, high, o), along(a, high, o), out, tone, kind);
  const gate = b.hanok === 'gate' && p.street && p.outer, open = b.hanok === 'open';
  // On a slope the street can lie well below the floor. Walls and gates go down to it.
  const ground = (t: number) => p.ga + (p.gb - p.ga) * t / len - ref, base = Math.min(-.65, ground(0) - .3, ground(len) - .3);
  const wood = open ? 0x71442a : b.seed < .5 ? WOOD : 0x412b21, paint = PAINT[Math.floor(b.seed * 57) % PAINT.length];
  const stone = gate ? 1.32 + .42 * (b.seed * 31 % 1) : open ? .31 : .43;
  if (!shops) panel(0, len, base, stone, .024, gate ? 0xaaa69e : 0x978f82, gate ? ASHLAR : PLAIN);
  if (gate && !shops) panel(0, len, stone, h - .87, .026, b.seed < .57 ? 0xa35a43 : 0x59595a, BRICKS);
  panel(0, len, h - .39, h, .095, wood);
  for (let i = 0; i <= bays; i++) {
    const t = i * w, a = Math.max(0, t - .085), c = Math.min(len, t + .085), foot = shops ? Math.min(0, ...shops.flatMap(u => u ? [u.floor - ref] : [])) : stone;
    panel(a, c, foot, h - .33, .11, wood);
    if (p.street || !p.outer) for (const j of [-1, 1]) {
      const x = j < 0 ? a : c;
      trim.face(along(x, foot, 0), along(x, foot, .11), along(x, h - .33, .11), along(x, h - .33, 0), [-nz * j, 0, nx * j], wood);
    }
  }
  if (shops) {
    for (const u of shops) if (u) {
      const a = u.mid - u.wide / 2, c = a + u.wide, floor = u.floor - ref;
      for (const t of [a, c - .21]) panel(t, t + .21, floor + .12, h - .4, .045, b.seed < .5 ? 0x984e3d : 0xe0dacc, BRICKS);
      for (const t of [a + .21, c - .29]) panel(t, t + .08, floor + .12, h - .4, .075, paint);
      panel(a, c, h - .48, h - .39, .074, paint);
      for (const [l, r] of [[a + .2, u.door - .65], [u.door + .65, c - .2]]) if (r > l) panel(l, r, floor + .07, floor + .57, .07, paint);
    }
    const t = Math.min(.54, len / 2), at = (d: number, y: number) => along(t, y, d);
    trim.face(at(.09, h - .69), at(over, h - .69), at(over, h - .31), at(.09, h - .31), [-nz, 0, nx], paint);
    trim.bar(at(.09, h - .3), at(over, h - .3), .028, wood);
    return;
  }
  if (w < 1.1) return;
  for (let i = 0; i < bays; i++) {
    const t = (i + .5) * w, half = Math.min(w * .5 - .13, 1.08);
    if (i === door && gate) {
      const foot = Math.min(.1, ground(t - half), ground(t + half));
      panel(t - half, t + half, foot, h - .27, .14, 0xb8783b, PLANKS);
      panel(t - .022, t + .022, foot, h - .27, .16, 0x3c2b22);
      for (const y of [.54, 1.36, h - .56]) for (let j = 0; j < 8; j++) {
        const x = t + (j - 3.5) * half / 4;
        panel(x - .022, x + .022, y - .024, y + .024, .17, 0x231f1c);
      }
      const cap = Math.min(w / 2, half + .18), reach = over < .4 ? over : over + .12, peak = along(t, h + .69, reach);
      panel(t - cap, t + cap, h - .32, h + .1, .18, wood);
      for (const s of [-1, 1]) {
        const x = t + cap * s, a = along(x, h + .06, reach);
        face(roof, [a, along(x, h + .06, -.55), along(t, h + .69, -.55), peak], [0, 1, 0], b.roof, GIWA, nx, nz);
        face(roof, [up(a, -.13), along(t, h - .07, reach), up(peak, -.13)], out, wood);
        trim.face(a, peak, up(peak, -.13), up(a, -.13), out, CAP);
      }
      continue;
    }
    const low = gate ? h - .87 : !p.outer || i === door || open ? stone : .88, high = h - .41;
    panel(t - half, t + half, low, high, .046, wood);
    panel(t - half + .075, t + half - .075, low + .07, high - .07, .061, gate ? 0x837968 : 0xc7bb9e, LATTICE);
    panel(t - .037, t + .037, low, high, .077, wood);
    if (!gate) panel(t - half, t + half, low + .32, low + .39, .081, wood);
  }
}
