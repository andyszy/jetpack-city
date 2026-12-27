import * as THREE from 'three';
import type { Landmark } from '../index';
import { Facade, flood, group, lights, ngon, rect, shine, type Made, type P2, type P3 } from '../kit';
import { Faces } from '../locks/works-geometry';
import { sign } from '../outdoors';
import { CLUMP, clumps, leafless, leafPicture } from '../../scene/trees';
import { hash } from '../../shared/geo';
import type { Floor } from '../../shared/floor';
import { SLABS } from '../../worker/geom';

const pi = Math.PI, both = [-1, 1], granite = 0xc6c2b9, pale = 0xdedbd0, ink = 0x353942, tile = 0x535861;
const red = 0x883b32, cinnabar = 0xbc4935, jade = 0x236759, mint = 0x62a486, ochre = 0xe0b471, bronze = 0x52645a;

// Survey metres, then a turn about y. The long side of each building runs along its own x.
type Site = [x: number, z: number, turn: number, run?: number];
const gate: Site = [51.7, 223, .126], hall: Site = [27.5, 130.8, -.13], tower: Site = [16.45, 103.55, .38];
const stele: Site = [54, 164.3, .273], statue: Site = [45, 182, 0], memorial: Site = [56, 192, -pi / 2];
const offices: [Site, number, number][] = [[[30.25, 218.15, -1.445], 11.1, 7.15], [[-2, 215, .04], 22, 7]];
const local = (x: number, z: number): P2 => [x - 26, z - 144];
function at([x, z, a]: Site, u = 0, v = 0): P2 {
  return local(x + u * Math.cos(a) + v * Math.sin(a), z + v * Math.cos(a) - u * Math.sin(a));
}
const outline = (s: Site, p: P2[]) => p.map(([u, v]) => at(s, u, v));
const span = (s: Site, w: number, d: number, x = 0, z = 0) => outline(s, rect(w, d, x, z));
const columns = [-5.6, -2.05, 2.05, 5.6], rows = [-1.75, 1.75];
// The side leaves show some lattice from the street. The middle pair fold right back.
const doors = columns.slice(1).flatMap((end, i) => both.map(side => {
  const x = (side < 0 ? columns[i] : end) - side * .28, d = (end - columns[i]) / 2 - .28, swing = i === 1 ? 0 : -.36 * side;
  const point = (t: number): P2 => [x + Math.sin(swing) * t, 1.68 - Math.cos(swing) * t];
  return { d, point };
}));
const reliefs: Site[] = Array.from({ length: 10 }, (_, i) => [i < 4 ? 60.8 + i * .96 : 64.6, 107 + 4 * i, -pi / 2 + (i < 4 ? .24 : 0)]);

// The openings interrupt the surveyed wall, not just its tiled cap.
const runs: [number, number, number, number][] = [];
function wall(p: P2[]) {
  for (let i = 1; i < p.length; i++) {
    const [x, z] = p[i - 1], [u, v] = p[i], n = Math.ceil(Math.hypot(u - x, v - z) / 12);
    const dx = (u - x) / n, dz = (v - z) / n;
    for (let j = .5; j < n; j++) runs.push([x + dx * j, z + dz * j, Math.atan2(-dz, dx), Math.hypot(dx, dz)]);
  }
}
wall([[46.36, 225.44], [45.1, 226.7], [22.8, 227.5], [18.6, 227.8], [-10.5, 228.9], [-14.2, 222.6], [-16.6, 168.9], [-16.7, 167.6]]);
wall([[-17.1, 162.4], [-20.3, 117.7], [-19.3, 99.3], [-14.5, 86.6], [-8.1, 79.2], [-.7, 74], [6.3, 71.8], [14.3, 70.2],
  [23.6, 70.7], [34.5, 73.2], [41.5, 76.7], [45.2, 79.5], [52.3, 86], [62.3, 102], [67.7, 124.3], [68.2, 137.6], [67.85, 147.4]]);
wall([[67.67, 152.6], [66.1, 196.8], [65.7, 224.4], [59, 225], [57.48, 224.04]]);
const fenced = ([x, z, , length = 0]: Site) => length > 4 && (x < -12 && z > 99 || z > 225);
const body = [
  ...runs.map(s => span(s, s[3], fenced(s) ? 1.42 : .62, 0, fenced(s) ? -.4 : 0)),
  ...columns.flatMap(x => rows.map(z => span(gate, .8, .8, x, z))),
  ...doors.map(({ d, point }) => outline(gate, [point(0), point(d)])),
  outline(hall, ngon(7.55, 8)), span(tower, 11.6, 11.6), span(stele, 7.6, 8.8),
  span(statue, 2.55, 2.55), span(memorial, 14.8, 3.5, 0, .8), ...reliefs.map(s => span(s, 3.25, .86)),
  ...offices.map(([s, w, d]) => span(s, w, d)),
];

// Only the stone square and its throat need paving. Keep the paths and the earthen court on the map.
function plaza(): Floor {
  const pieces: P2[][] = [
    [[32.2, 161.3], [38.1, 158.6], [46.2, 173.3], [36.9, 177.2]],
    [[6, 189.2], [36.9, 177.2], [33.7, 211.4], [13.6, 206.3]],
    [[36.9, 177.2], [46.2, 173.3], [55.7, 184.7], [60.1, 212.2], [33.7, 211.4]],
    [[13.6, 206.3], [33.7, 211.4], [14.1, 213.8]],
    [[33.7, 211.4], [60.1, 212.2], [60.6, 225], [35.5, 227]],
    [[44.8, 226], [59.6, 224.4], [60.5, 232.9], [45.6, 233.4]],
  ];
  const own = pieces.map(p => p.flatMap(([x, z]) => local(x, z))), f = { x: 26, z: 79, dx: Math.cos(gate[2]), dz: -Math.sin(gate[2]) };
  return { x: 0, z: 0, own, slabs: own.map(p => ({ p, rgb: 0xaaa9a5, kind: SLABS, up: .08, f, clear: true })), kerbs: [] };
}

type Ground = (x: number, z: number) => number;
// Keep a footing for each run of vertices, so a whole material can share one draw on sloping land.
class Batch extends Faces {
  private feet: { site: Site; end: number; height: number; slope: number }[] = [];
  stand(site: Site) {
    this.feet.push({ site, end: this.used, height: 0, slope: 0 });
  }
  finish(kind: Made | 'lamp') {
    const mesh = kind === 'lamp' ? lights([this.geometry('lanterns')], 0xffd295) : this.mesh(kind, 'Tapgol ' + kind);
    const { position, normal } = mesh.geometry.attributes, p = position.array, n = normal.array;
    const y = new Float32Array(position.count), along = new Float32Array(position.count);
    let i = 0;
    for (const { site, end } of this.feet) {
      const [x, z] = at(site), c = Math.cos(site[2]), s = Math.sin(site[2]);
      for (; i < end; i++) {
        const k = 3 * i, u = p[k], v = p[k + 2], a = n[k], b = n[k + 2];
        y[i] = p[k + 1];
        if (site[3]) along[i] = u / site[3] + .5;
        p[k] = x + c * u + s * v; p[k + 2] = z + c * v - s * u;
        n[k] = c * a + s * b; n[k + 2] = c * b - s * a;
      }
    }
    const feet = this.feet;
    mesh.userData.fit = (land: Ground) => {
      let j = 0, changed = false;
      for (const foot of feet) {
        const { site, end } = foot;
        const half = (site[3] ?? 0) / 2, a = land(...at(site, -half)), slope = half ? land(...at(site, half)) - a : 0;
        if (a === foot.height && slope === foot.slope) { j = end; continue; }
        foot.height = a; foot.slope = slope; changed = true;
        for (; j < end; j++) p[3 * j + 1] = y[j] + a + along[j] * slope;
      }
      if (!changed) return;
      position.needsUpdate = true;
      mesh.geometry.boundingBox = mesh.geometry.boundingSphere = null;
    };
    return mesh;
  }
}

function standing(site: Site, o: THREE.Object3D) {
  const [x, z] = at(site);
  o.position.set(x, 0, z); o.rotation.y = site[2];
  o.userData.fit = (land: Ground) => { o.position.y = land(x, z); };
  return o;
}

const mix = ([x, z]: P2, [u, v]: P2, t: number): P2 => [x + (u - x) * t, z + (v - z) * t];
const up = ([x, z]: P2, y: number): P3 => [x, y, z];
function belt(f: Faces, p: P2[], y: number, d: number, h: number, c: number) {
  p.forEach((a, i) => f.beam(up(a, y), up(p[(i + 1) % p.length], y), d, h, c));
}
function cap(f: Faces, p: P2[], y: number, c: number) {
  const mid: P3 = [0, y, 0];
  for (const [x, z] of p) { mid[0] += x / p.length; mid[2] += z / p.length; }
  p.forEach((a, i) => f.quad(up(p[(i + 1) % p.length], y), up(a, y), mid, mid, c));
}
function block(f: Faces, p: P2[], low: number, high: number, c: number, q = p) {
  p.forEach((a, i) => {
    const j = (i + 1) % p.length;
    f.quad(up(p[j], low), up(a, low), up(q[i], high), up(q[j], high), c);
  });
  cap(f, q, high, c);
}

function perimeter(stone: Batch, roof: Batch) {
  for (const [k, s] of runs.entries()) {
    const w = s[3];
    stone.box(0, .13, 0, w + .08, 3.36, .6, 0xaaa69e);
    stone.box(0, .51, 0, w + .1, .09, .65, granite);
    stone.box(0, 1.77, 0, w + .1, .14, .69, 0xbfbcb3);
    roof.box(0, 1.87, 0, w + .12, .11, .98, ink);
    for (const d of both) roof.quad([-w / 2 - .06, 1.92, .49 * d], [w / 2 + .06, 1.92, .49 * d],
      [w / 2 + .06, 2.13, 0], [-w / 2 - .06, 2.13, 0], tile);
    roof.box(0, 2.14, 0, w + .15, .13, .19, ink);
    if (fenced(s)) {
      const n = Math.ceil(w / 2.6);
      const last = k + 1 === runs.length || !fenced(runs[k + 1]);
      for (let i = 0; i < n + (last ? 1 : 0); i++) {
        const x = (w - .28) * (i / n - .5);
        stone.box(x, .27, -.95, .22, 1.68, .22, granite);
        stone.box(x, 1.11, -.95, .29, .11, .29, pale);
      }
      for (const y of [.32, .91]) stone.box(0, y, -.95, w, .13, .15, granite);
    }
    stone.stand(s); roof.stand(s);
  }
}

// The tile rolls fan out from the ridge. At the corners the eaves turn back up.
function hip(roof: Faces, paint: Faces, rim: P2[], y: number, h: number, ridge: number, lift: number) {
  const fourth = (x: number) => x * x * x * x;
  const crest = (x: number) => y + h + (ridge ? .16 * fourth(x / ridge) : 0);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length], count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .34);
    const start = ridge * Math.sign(a[0]), end = ridge * Math.sign(b[0]);
    const point = (u: number, t: number, dy = 0): P3 => {
      const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, peak = start + (end - start) * u, k = 1 - t;
      const rise = (crest(peak) - y) * t * (.18 + .82 * t) + lift * fourth(2 * u - 1) * k * k * k;
      return [x * k + peak * t, y + rise + dy, z * k];
    };
    for (let j = 0; j < count; j++) {
      const u = j / count, v = (j + 1) / count, m = (u + v) / 2;
      let left = point(u, 0), roll = point(m, 0, .055), right = point(v, 0);
      roof.quad(point(u, 0, -.14), point(v, 0, -.14), right, left, ink, 0x82848a);
      for (let k = 1; k <= 3; k++) {
        const t = k / 3, p = point(u, t), q = k === 3 && start === end ? p : point(m, t, .055), r = q === p ? p : point(v, t);
        roof.quad(left, roll, q, p, 0x666b73);
        roof.quad(roll, right, r, q, tile);
        left = p; roll = q; right = r;
      }
      paint.quad(point(u, 0, -.31), point(v, 0, -.31), point(v, 0, -.14), point(u, 0, -.14), jade, mint);
      paint.quad(point(u, 0, -.31), point(v, 0, -.31), point(v, .46, -.3), point(u, .46, -.3), j % 2 ? jade : 0x23554b);
      paint.quad(point(u, 0, -.34), point(v, 0, -.34), point(v, 0, -.3), point(u, 0, -.3), cinnabar);
      const l = m - .21 / count, r = m + .21 / count;
      paint.quad(point(l, -.004, -.28), point(r, -.004, -.28), point(r, -.004, -.18), point(l, -.004, -.18), j % 2 ? ochre : cinnabar);
    }
    for (let k = 0; k < 6; k++) roof.beam(point(0, k / 6, .11), point(0, (k + 1) / 6, .11), .29, .24, k ? 0x808187 : pale);
  });
  if (ridge) for (let k = -5; k < 5; k++) {
    const a = k * ridge / 5, b = (k + 1) * ridge / 5;
    roof.beam([a, crest(a) + .14, 0], [b, crest(b) + .14, 0], .36, .32, Math.abs(k + .5) > 4 ? pale : 0x74757a);
  }
}

function post(paint: Faces, stone: Faces, x: number, z: number, low: number, high: number, r: number) {
  stone.box(x, low - .04, z, r * 3.1, .42, r * 3.1, granite);
  paint.post(x, z, low + .15, high, r, red, 12, r * .87);
  paint.post(x, z, high - .34, high - .24, r * .96, ochre, 12);
  for (const [h, w, c] of [[-.18, .62, jade], [0, .84, mint], [.16, 1.08, cinnabar], [.33, 1.36, jade]]) {
    paint.box(x, high + h, z, w, .17, .46, c); paint.box(x, high + h, z, .46, .17, w, c);
  }
}

function beams(paint: Faces, p: P2[], y: number) {
  for (const [dy, d, h, c] of [[-.34, .32, .09, cinnabar], [-.18, .36, .24, jade], [-.09, .38, .045, ochre], [.21, .42, .24, jade], [.33, .46, .06, mint]]) {
    belt(paint, p, y + dy, d, h, c);
  }
}

function samilmun(stone: Batch, paint: Batch, roof: Batch) {
  for (const x of columns) for (const z of rows) {
    stone.box(x, -.7, z, .79, 1.63, .79, granite);
    post(paint, stone, x, z, .08, 3.87, .26);
  }
  beams(paint, rect(11.2, 3.5), 3.87);
  for (const x of columns) paint.box(x, 3.74, 0, .27, .29, 4.5, jade);
  paint.box(0, 4.28, 0, 11.9, .22, 4.2, 0x203f37);
  for (const { d, point } of doors) {
    for (const [x, z] of [point(0), point(d)]) paint.box(x, 1.79, z, .14, 3.19, .14, red);
    for (const y of [.45, 3.12]) paint.beam(up(point(0), y), up(point(d), y), .14, .51, red);
    for (let k = 0; k <= 4; k++) {
      const [x, z] = point(d * k / 4);
      paint.box(x, 1.78, z, .075, 2.2, .055, jade);
    }
    for (let j = 0; j < 5; j++) for (let k = 0; k < 4; k++) {
      const a = d * k / 4, b = a + d / 4, y = .69 + j * .44;
      for (const [u, v] of [[a, b], [b, a]]) paint.quad(up(point(u - .03), y), up(point(u + .03), y),
        up(point(v + .03), y + .44), up(point(v - .03), y + .44), mint);
    }
  }
  hip(roof, paint, rect(14.7, 6.5), 4.65, 1.63, 4.96, .6);
  paint.box(0, 3.95, 2.23, 2.02, .82, .31, red);
  const board = sign('삼일문', 1.91, .71, 2.395, 3.95, 0x2d201b);
  board.rotation.y = pi;
  stone.stand(gate); paint.stand(gate); roof.stand(gate);
  return standing(gate, group(board));
}

function palgakjeong() {
  const stone = new Faces(400), paint = new Faces(6300), roof = new Faces(3600);
  for (let i = 0; i < 5; i++) block(stone, ngon(7.55 - i * .32, 8), i ? i * .19 : -1.45, (i + 1) * .19, i % 2 ? 0xbab7b2 : granite);
  const outer = ngon(5.86, 8), inner = ngon(3.36, 8);
  for (const p of [outer, inner]) {
    for (const [x, z] of p) post(paint, stone, x, z, .95, 4.29, .19);
    beams(paint, p, 4.29);
    if (p === inner) continue;
    p.forEach((a, i) => {
      const b = p[(i + 1) % 8];
      paint.beam(up(a, 4.56), up(inner[i], 4.56), .29, .34, jade);
      if (i === 1 || i === 5) return;
      for (const y of [1.16, 1.52, 1.73]) paint.beam(up(a, y), up(b, y), .1, .085, red);
      for (let j = 1; j < 19; j++) {
        const [x, z] = mix(a, b, j / 19);
        paint.box(x, 1.43, z, .05, .55, .05, red);
      }
    });
  }
  block(paint, ngon(6.06, 8), 4.59, 4.95, 0x204d43);
  hip(roof, paint, ngon(7.75, 8), 5.04, 2.75, 0, .83);
  for (const [y, h, r, end] of [[7.83, .24, .46, .28], [8.07, .24, .23, .31], [8.31, .2, .31, .14], [8.51, .19, .21, .12], [8.7, .64, .12, .02]]) {
    roof.post(0, 0, y, y + h, r, ink, 10, end, true);
  }
  return standing(hall, group(stone.mesh('stone', 'Steps'), paint.mesh('paint', 'Palgakjeong'), roof.mesh('slate', 'Eight hips')));
}

function cross(r: number): P2[] {
  const t = r * .48;
  return [[-t, -r], [t, -r], [t, -t], [r, -t], [r, t], [t, t], [t, r], [-t, r], [-t, t], [-r, t], [-r, -t], [-t, -t]];
}

function wongaksa(frame: Batch) {
  const stone = new Faces(4100);
  const marble = 0xbab4a4, shade = 0x908d80, edge = 0xd2cbbb, steel = 0xcbd2d0;
  stone.box(0, -.65, 0, 11.6, 1.68, 11.6, granite);
  stone.box(0, .29, 0, 9.1, .22, 9.1, shade);
  for (const [low, high, r, c] of [[.4, .58, 2.22, granite], [.58, .93, 2.04, marble], [.93, 1.06, 2.16, edge],
    [1.06, 1.48, 1.92, marble], [1.48, 1.67, 2.03, edge], [1.67, 1.8, 1.81, shade]]) block(stone, cross(r), low, high, c);
  let y = 1.8;
  for (let i = 0; i < 10; i++) {
    const wide = i < 3, r = wide ? 1.63 - .15 * i : .82 - .055 * (i - 3), h = wide ? 1.38 : .84;
    const plan = (size: number) => wide ? cross(size) : rect(size * 2, size * 2);
    const p = plan(r), eave = plan(r * 1.34), neck = plan(r * .86), spring = y + h * .66;
    block(stone, plan(r * 1.08), y, y + h * .11, edge);
    block(stone, p, y + h * .11, spring, marble);
    block(stone, plan(r * 1.09), spring - .055, spring + .045, shade);
    // Little pilasters and a line of light along the upturned lip of each marble roof.
    p.forEach(([x, z], k) => {
      stone.post(x, z, y + h * .11, spring, .052, edge, 5);
      const next = (k + 1) % p.length, n = wide ? 4 : 8;
      const lip = (t: number, dy: number) => up(mix(eave[k], eave[next], t), y + h * (.76 + .09 * (2 * t - 1) ** 4 + dy));
      for (let j = 0; j < n; j++) {
        const a = j / n, b = (j + 1) / n, end = (t: number) => up(mix(neck[k], neck[next], t), y + h);
        stone.quad(lip(a, -.08), lip(b, -.08), lip(b, 0), lip(a, 0), shade, edge);
        stone.quad(lip(a, 0), lip(b, 0), end(b), end(a), j % 2 ? marble : 0xa8a295);
        stone.quad(up(mix(p[k], p[next], a), spring), up(mix(p[k], p[next], b), spring), lip(b, -.08), lip(a, -.08), shade);
      }
    });
    cap(stone, neck, y + h, marble);
    y += h;
  }
  block(stone, rect(.82, .82), y, 12, edge, rect(.45, .45));

  for (const [x, z] of rect(9, 9)) frame.box(x, 7.1, z, .26, 13.86, .26, steel);
  for (const h of [.48, 12.85, 13.62]) belt(frame, rect(9, 9), h, .27, .24, steel);
  for (let i = 0; i < 5; i++) belt(frame, rect(9, 9), 13.01 + i * .11, .18, .046, 0x889599);
  for (let i = 1; i < 5; i++) belt(frame, rect(9, 9), .6 + i * 2.45, .036, .035, 0x8c9c9f);
  frame.box(0, 13.86, 0, 9.32, .28, 9.32, steel);
  for (const s of both) for (const u of [-2.25, 0, 2.25]) {
    frame.box(u, 6.6, s * 4.5, .04, 12.4, .04, steel);
    frame.box(s * 4.5, 6.6, u, .04, 12.4, .04, steel);
  }
  const rail = rect(10.85, 10.85);
  for (const h of [.53, .92]) belt(frame, rail, h, .065, .066, 0x737771);
  rail.forEach((a, i) => {
    for (let j = 0; j < 6; j++) {
      const [x, z] = mix(a, rail[(i + 1) % 4], j / 6);
      stone.box(x, .58, z, .16, .78, .16, granite);
    }
  });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(9, 12.25, 9).translate(0, 6.67, 0),
    new THREE.MeshStandardMaterial({ color: 0xaccfd4, roughness: .16, transparent: true, opacity: .16, depthWrite: false }));
  frame.stand(tower);
  return standing(tower, group(stone.mesh('stone', 'Wongaksa'), glass));
}

// Short horizontal sections keep the shell, the drape of a coat and the figures' heads simple.
function oval(f: Faces, x: number, y: number, z: number, w: number, h: number, d: number, c: number, n = 8) {
  const ring = (a: number) => ngon(Math.cos(a), n).map(([u, v]): P3 => [x + w * u, y + h * Math.sin(a), z + d * v]);
  let p = ring(-pi / 2);
  for (let i = 1; i <= 4; i++) {
    const q = ring(i * pi / 4 - pi / 2);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      if (i === 1) f.quad(p[k], q[k], q[j], q[j], c);
      else if (i === 4) f.quad(p[j], p[k], q[k], q[k], c);
      else f.quad(p[j], p[k], q[k], q[j], c);
    }
    p = q;
  }
}

function turtle(stone: Batch, paint: Batch, roof: Batch) {
  const shell = 0x9f9787, slab = 0xbab09c;
  stone.box(0, -.6, 0, 7.6, 1.8, 8.8, granite);
  stone.box(0, .4, 0, 7.26, .2, 8.46, pale);
  for (const [x, z] of rect(6.45, 7.65)) {
    post(paint, stone, x, z, .5, 5.51, .21);
    oval(stone, Math.sign(x) * .83, .67, Math.sign(z) * .82, .31, .19, .44, slab);
  }
  oval(stone, 0, .89, 0, 1.13, .48, 1.47, shell, 12);
  oval(stone, 0, 1.08, 0, 1.17, .15, 1.51, slab, 12);
  oval(stone, 0, 1.08, 0, 1.1, .63, 1.43, slab, 12);
  oval(stone, 0, 1.03, 1.51, .34, .29, .55, slab);
  for (const s of both) oval(stone, s * .24, 1.14, 1.78, .06, .058, .08, 0x655f55);
  stone.box(0, 1.65, 0, 1.84, .29, .87, shell);
  stone.box(0, 3.23, 0, 1.59, 2.94, .58, slab);
  stone.box(0, 4.69, 0, 1.92, .22, .84, shell);
  for (let i = -2; i <= 2; i++) oval(stone, i * .34, 4.9 - .05 * i * i, 0, .33, .5, .41, i % 2 ? slab : shell);
  beams(paint, rect(6.45, 7.65), 5.51);
  for (const y of [.72, 1.25]) belt(paint, rect(6.45, 7.65), y, .13, .11, red);
  paint.box(0, 5.94, 0, 7.25, .23, 8.48, jade);
  hip(roof, paint, rect(9.6, 11.2), 6.22, 2.12, 1.64, .52);
  stone.stand(stele); paint.stand(stele); roof.stand(stele);
}

function figure(f: Faces, x: number, y: number, z: number, hand = 0) {
  for (const s of both) {
    f.box(x + s * .13, y + .07, z + .055, .17, .14, .33, bronze);
    f.post(x + s * .13, z, y + .11, y + .71, .095, bronze, 7, .13);
    const raised = hand === s;
    f.beam([x + s * .23, y + 1.54, z], [x + s * .36, y + (raised ? 1.88 : 1.21), z + .08], .18, .22, bronze);
    f.beam([x + s * .36, y + (raised ? 1.88 : 1.21), z + .08],
      [x + s * (raised ? .48 : .12), y + (raised ? 2.2 : 1.13), z + .24], .15, .17, bronze);
  }
  const coat = (w: number) => ngon(w, 8).map(([u, v]): P2 => [x + u, z + .67 * v]);
  block(f, coat(.38), y + .42, y + 1.23, bronze, coat(.24));
  block(f, coat(.24), y + 1.23, y + 1.59, bronze, coat(.32));
  oval(f, x, y + 1.57, z, .31, .13, .21, bronze);
  oval(f, x, y + 1.81, z + .025, .145, .207, .161, bronze);
}

function monuments(stone: Batch, metal: Batch) {
  for (const [w, low, high] of [[2.55, -1.3, .24], [2.18, .24, .43], [1.49, .43, 1.8], [1.67, 1.8, 2]]) {
    stone.box(0, (low + high) / 2, 0, w, high - low, w, granite);
  }
  metal.box(0, 1.12, .755, .25, 1.03, .035, bronze);
  figure(metal, 0, 2, 0);
  stone.stand(statue); metal.stand(statue);

  for (let i = 0; i < 4; i++) stone.box(0, -.5 + .15 * i, .85 - i * .2, 14.8 - .3 * i, 1.4, 3.5 - .4 * i, granite);
  stone.box(0, 2.34, 0, 5.65, 3.44, .62, pale);
  metal.box(0, 2.62, .33, 4.72, 1.84, .07, 0x565b58);
  for (const s of both) {
    stone.box(s * 2.8, 2.47, 0, .66, 3.65, .9, granite);
    const wing = (i: number, y: number): P3 => [s * (3 + i * 1.04), y, i * i * .078];
    for (let i = 0; i < 4; i++) stone.beam(wing(i, 2.08), wing(i + 1, 2.08), .56, 3.03, pale);
    metal.beam([s * 3.62, 2.14, .36], [s * 5.26, 2.14, .71], .085, 1.91, 0x555d5a);
    stone.box(s * 6.55, .98, 1.61, 1.25, 1.42, 1.28, granite);
    figure(metal, s * 6.55, 1.69, 1.61, s);
  }
  stone.stand(memorial); metal.stand(memorial);

  for (const [i, site] of reliefs.entries()) {
    stone.box(0, .53, 0, 3.25, 3.54, .68, granite);
    stone.box(0, 2.31, 0, 3.34, .13, .86, pale);
    metal.box(0, 1.37, .36, 2.83, 1.52, .085, 0x425950);
    for (let k = 0; k < 7; k++) {
      const x = k * .37 - 1.11, h = 1.48 + hash(i, k) * .38, c = k % 2 ? 0x788878 : 0x698477;
      metal.post(x, .4, .73, h - .09, .18, c, 5, .13);
      metal.post(x, .42, h - .08, h + .11, .092, c, 6, .08, true);
      metal.beam([x, h - .25, .45], [x + .22, h + (k % 3 ? -.08 : .18), .45], .076, .09, c);
    }
    stone.stand(site); metal.stand(site);
  }
}

function buildings(stone: Batch, paint: Batch, roof: Batch) {
  const walls = new THREE.Group();
  for (const [site, w, d] of offices) {
    const skin = new Facade().ring(rect(w, d), .22, 3.12, { style: 'plaster', colour: 0xddd7c8, bay: 2.05, floor: 2.9 });
    walls.add(standing(site, skin.mesh()));
    stone.box(0, -.59, 0, w + .12, 1.65, d + .12, 0x979590);
    paint.box(0, 1.29, d / 2 + .05, 1.54, 2.19, .11, 0x654b3b);
    for (const s of both) paint.box(s * .36, 1.62, d / 2 + .12, .59, 1.31, .05, 0x42595a);
    paint.box(0, 3.1, 0, w + 1.26, .2, d + 1.26, 0x67473b);
    block(roof, rect(w + 1.36, d + 1.36), 3.2, 4.67, tile, rect(w - d + 1.8, .28));
    roof.box(0, 4.72, 0, w - d + 2.08, .2, .36, ink);
    stone.stand(site); paint.stand(site); roof.stand(site);
  }
  return walls;
}

// The proportions in the flag's construction sheet, in units of the circle: the marks lie across the diagonals.
function taegukgi(f: Faces, x: number, y: number, z: number) {
  const d = .96, r = d / 2, n = 24;
  for (const s of both) {
    // u runs along a diagonal and v across it. Both faces are seen from outside.
    const at = (turn: number, u: number, v: number): P3 => [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn), z * s];
    const sheet = (turn: number, u0: number, u1: number, low: P2, high: P2, c: number) => {
      const q = [at(turn, u0, low[0]), at(turn, u1, low[1]), at(turn, u1, high[1]), at(turn, u0, high[0])] as const;
      if (s > 0) f.quad(q[0], q[1], q[2], q[3], c); else f.quad(q[3], q[2], q[1], q[0], c);
    };
    // Red lies above, with its round head beside the pole.
    const tilt = -Math.atan(2 / 3), rim = (u: number) => Math.sqrt(Math.max(0, r * r - u * u));
    const wave = (u: number) => Math.sign(u) * Math.sqrt(Math.max(0, r * r / 4 - (Math.abs(u) - r / 2) ** 2));
    for (let i = 0; i < n; i++) {
      const u0 = -r * Math.cos(i * pi / n), u1 = -r * Math.cos((i + 1) * pi / n);
      sheet(tilt, u0, u1, [wave(u0), wave(u1)], [rim(u0), rim(u1)], 0xc13243);
      sheet(tilt, u0, u1, [-rim(u0), -rim(u1)], [wave(u0), wave(u1)], 0x315993);
    }
    // Heaven, water, fire and earth. A 0 is a bar cut in two.
    for (const [side, rise, bars] of [[-1, 1, [1, 1, 1]], [1, 1, [0, 1, 0]], [-1, -1, [1, 0, 1]], [1, -1, [0, 0, 0]]] as const) {
      const turn = Math.atan2(2 * rise, 3 * side);
      bars.forEach((whole, i) => {
        const u = d * (.75 + i / 8), half = d / 4, gap = d / 48;
        for (const [a, b] of whole ? [[-half, half]] : [[-half, -gap], [gap, half]]) sheet(turn, u, u + d / 12, [a, a], [b, b], ink);
      });
    }
  }
}

function furniture(paint: Batch, lamps: Batch) {
  const benches: Site[] = [[11, 183, .38], [17, 180.6, .38], [23, 178.2, .38], [34, 206, pi], [2, 136, 1.47],
    [1.7, 127, 1.66], [44, 140, -1.9], [45, 124, -1.2], [33, 107, -.67], [3, 113, .72], [-8, 181, 1.85], [59, 156, -1.3]];
  for (const s of benches) {
    for (const x of both) {
      paint.box(x * .76, .06, 0, .11, .86, .48, ink);
      paint.box(x * .76, .63, -.21, .08, .61, .07, ink);
    }
    for (const z of [-.18, 0, .18]) paint.box(0, .51, z, 2.12, .076, .16, 0x955f39);
    for (const y of [.74, .92]) paint.box(0, y, -.18, 2.12, .14, .079, 0x935a37);
    paint.stand(s);
  }
  const posts: P2[] = [[42, 220], [61, 217], [38, 197], [15, 186], [42, 172], [56, 148], [64, 144],
    [42, 115], [5, 105], [1, 143], [-12, 169], [-4, 194], [13, 210]];
  for (const [x, z] of posts) {
    const s: Site = [x, z, 0];
    paint.post(0, 0, -.6, 3.47, .095, 0x384744, 7, .061);
    paint.post(0, 0, -.3, .51, .18, ink, 7, .13, true);
    paint.post(0, 0, 3.35, 3.5, .11, ink, 6, .24, true);
    lamps.post(0, 0, 3.49, 4, .22, 0xffecc7, 6, .295);
    paint.post(0, 0, 4, 4.22, .39, ink, 6, .046, true);
    paint.stand(s); lamps.stand(s);
  }
  paint.post(0, 0, -.8, 12, .104, pale, 8, .055, true);
  paint.box(1.44, 10.84, 0, 2.88, 1.92, .025, 0xf9f8ed);
  taegukgi(paint, 1.44, 10.84, .02);
  paint.stand([39, 180, .3]);
}

const deciduous: P2[] = [
  [-10, 222], [-10, 205], [-13, 195], [-11, 186], [-12, 175], [-13, 156], [-14, 146], [-16, 134], [-14, 121], [-16, 109],
  [-13, 98], [-8, 88], [1, 80], [12, 76], [22, 76], [34, 80], [44, 86], [51, 94], [56, 103], [60, 119], [60, 133],
  [61, 143], [62, 158], [61, 175], [62, 185], [61, 198], [62, 211], [40, 222], [19, 220], [13, 216],
  [-6, 108], [-4, 97], [5, 91], [26, 88], [38, 95], [-6, 122], [-8, 135], [-5, 145], [3, 168], [6, 177], [12, 171], [1, 197], [9, 201],
];
const pines: P2[] = [[7, 119], [6, 141], [11, 150], [17, 145], [24, 147], [28, 153], [35, 146],
  [43, 134], [42, 119], [35, 111], [47, 156], [20, 164], [28, 169], [35, 186]];

function trees(timber: Batch) {
  const trunks = new THREE.InstancedMesh(leafless(), new THREE.MeshLambertMaterial({ vertexColors: true }), deciduous.length);
  const crowns = new THREE.InstancedMesh(clumps(false), new THREE.MeshLambertMaterial({
    map: leafPicture(CLUMP), alphaTest: .38, side: THREE.DoubleSide,
  }), deciduous.length * 2 + pines.length * 6 + 18);
  crowns.userData.ownMap = true;
  const matrix = new THREE.Matrix4(), colour = new THREE.Color();
  let count = 0;
  function leaves(x: number, y: number, z: number, w: number, h: number, c: number) {
    matrix.makeRotationY(count * 2.4).scale(new THREE.Vector3(w, h, w)).setPosition(...up(local(x, z), y - h * 4.9));
    crowns.setMatrixAt(count, matrix); crowns.setColorAt(count++, colour.setHex(c));
  }
  deciduous.forEach(([x, z], i) => {
    const s = 1.15 + .84 * hash(i, 53), c = [0xb4723b, 0xdba444, 0xb55738, 0xb4a44e, 0x8e743e][i % 5];
    matrix.makeRotationY(i * 2.4).scale(new THREE.Vector3(s, s, s)).setPosition(...up(local(x, z), 0));
    trunks.setMatrixAt(i, matrix);
    if (i % 4) leaves(x, s * 5.1, z, s * .91, s * .77, c);
    if (i % 4 > 1) leaves(x, s * 4.8, z, s * .81, s * .78, c);
  });
  // The leaning pines carry a few separate, almost flat clouds of needles.
  pines.forEach(([x, z], i) => {
    const a = i * 2.4, h = 6.4 + 3 * hash(i, 58), lean = 1.1 + .85 * hash(i, 59);
    block(timber, ngon(.235, 7), -.62, h * .55, 0x705043, ngon(.16, 7, 0, lean, 0));
    block(timber, ngon(.16, 7, 0, lean, 0), h * .55, h * .96, 0x785446, ngon(.076, 7, 0, lean * .75, 0));
    for (let j = 0; j < 6; j++) {
      const r = j ? 1.65 + .66 * hash(i, j) : 0, u = lean * .75 + r * Math.cos(j * 2.51), v = r * Math.sin(j * 2.51);
      const y = h - (j ? .74 + hash(i, j) * .87 : 0);
      if (j) timber.beam([lean, h * .55, 0], [u, y, v], .135, .22, 0x715043);
      leaves(x + Math.cos(a) * u + Math.sin(a) * v, y, z - Math.sin(a) * u + Math.cos(a) * v, .83, .43, j % 2 ? 0x416347 : 0x375f49);
    }
    timber.stand([x, z, a]);
  });
  for (const [x, z, h] of [[17, 192, 17], [20, 199, 19], [23, 205, 16]]) {
    timber.post(0, 0, -.6, h - 1, .32, 0x744f3e, 8, .066);
    timber.stand([x, z, 0]);
    for (let i = 0; i < 6; i++) leaves(x, h * (.33 + i * .122), z, 1.16 - i * .15, .83, i % 2 ? 0xab5632 : 0x984a2c);
  }
  crowns.count = count;
  for (const mesh of [trunks, crowns]) {
    mesh.castShadow = mesh.receiveShadow = true;
    const base = mesh.instanceMatrix.array.slice();
    mesh.userData.fit = (land: Ground) => {
      for (let i = 12; i < mesh.count * 16; i += 16) mesh.instanceMatrix.array[i + 1] = base[i + 1] + land(base[i], base[i + 2]);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = mesh.boundingSphere = null;
    };
  }
  return group(trunks, crowns);
}

function park() {
  const stone = new Batch(1800), paint = new Batch(9200), slate = new Batch(5800), wall = new Batch(4500);
  const copper = new Batch(3900), lamps = new Batch(200), wood = new Batch(1600);
  perimeter(wall, slate);
  const board = samilmun(stone, paint, slate);
  turtle(stone, paint, slate);
  const lit = group(palgakjeong(), wongaksa(paint));
  monuments(stone, copper);
  const offices = buildings(stone, paint, slate), grove = trees(wood);
  furniture(paint, lamps);
  return group(lit, board, stone.finish('stone'), paint.finish('paint'), slate.finish('slate'), wall.finish('ashlar'),
    copper.finish('copper'), wood.finish('wood'), lamps.finish('lamp'), offices, grove);
}

const spot = (s: Site, r: number): P3 => [...at(s), r];
export const TAPGOL: Landmark[] = [{
  name: 'Tapgol Park', lat: 37.5725 - 144 / 111320, lon: 126.988 + 26 / 88235, look: 0, body,
  spots: [spot(gate, 7.5), spot(hall, 8), spot(tower, 9), spot(stele, 7), ...offices.map(([s]) => spot(s, 8)),
    [-6, -34, 37], [-1, 4, 40], [-1, 42, 39], [-23, 67, 16], [26, 63, 13]],
  frontage: { width: 0, noParking: 0, free: [spot(gate, 9), [27, 87, 8], [23, 70, 7], [-44, 21, 4], [42, 6, 4]] },
  floor: plaza, build: park,
  fit(o, land) {
    const { x, y, z } = o.position, ground = (u: number, v: number) => (land(x + u, z + v) ?? y) - y;
    o.traverse(m => m.userData.fit?.(ground));
  },
  move(o, _time, night) { shine(o, night); flood(o.children[0], night, 0xffe1ae, .67, 13); },
}];
