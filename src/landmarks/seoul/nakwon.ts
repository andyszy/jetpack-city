import * as THREE from 'three';
import { hash, mix } from '../../shared/geo';
import { inRing } from '../../worker/rings';
import type { Landmark } from '../index';
import { box, dye, Facade, group, join, lights, made, type P2, type Parts, plate, prism, rect, rod, shine } from '../kit';
import { Faces } from '../locks/works-geometry';

// Keep the survey coordinates for the roads, columns and plans. Shift them all together at the end.
const cx = -6, cz = -14;
const local = (p: P2[]) => p.map(([x, z]): P2 => [x - cx, z - cz]);
const podium: P2[] = [
  [-10.2, 53.7], [-21.5, 53.2], [-27.5, 52.3], [-40.9, 50.5], [-36, 5.6], [-29.3, -53.5], [-27.7, -67.9],
  [-42.9, -102.3], [-20.9, -112.5], [-13.9, -115.6], [5.2, -73.8], [20.9, -52.7], [45.9, -22.8], [43.7, -7],
  [13.8, -8.7], [10, -6.5], [9.7, -3.8], [2.9, -2.4], [2.4, 0.4], [-2.5, 0.2], [-9.6, 50],
];
const flats: P2[] = [[-26.5, -55.6], [-30.9, -27.5], [-14.1, -24.9], [14.6, -21.5], [17.7, -50.1], [-12.4, -53.3]];
const south: P2[] = [[-29.8, -105.5], [-14.2, -65.3], [-12.3, -53.4], [-12.3, -42.5], [-14.2, -25], [-27.4, 52.1]];
const north: P2[] = [[-20.8, -112.6], [-3.8, -63.8], [-2.3, -47.7], [-21.7, 53.1]];
const crossing: P2[] = [[-37.8, -9.9], [-16.5, -8.9], [45.9, -5.2]];
const roads = [south, north, crossing].flatMap(line => line.slice(1).map(([x, z], i) => ({
  half: line === crossing ? 4.2 : 4.6,
  axis: new THREE.Line3(new THREE.Vector3(line[i][0], 0, line[i][1]), new THREE.Vector3(x, 0, z)),
})));

export function clearOfRoad(x: number, z: number, r: number) {
  const p = new THREE.Vector3(x, 0, z), foot = new THREE.Vector3();
  return roads.every(({ axis, half }) => axis.closestPointToPoint(p, true, foot).distanceTo(p) >= half + r);
}

function atZ(line: P2[], z: number) {
  const i = line.findIndex((p, j) => j > 0 && (line[j - 1][1] - z) * (p[1] - z) <= 0);
  const [x, a] = line[i - 1], [u, b] = line[i];
  return mix(x, u, (z - a) / (b - a));
}
const rows = Array.from({ length: 21 }, (_, i) => {
  const z = -103.5 + 7.5 * i, a = atZ(south, z), b = atZ(north, z), edge = z < -64 ? 8.4 : 8;
  return { z, west: a - edge, mid: (a + b) / 2, east: b + edge };
});
const across = crossing.map(([x, z]): P2 => [z, x]);
const crossZ = (x: number) => atZ(across, x);
const wing = Array.from({ length: 6 }, (_, i) => 4 + 7.5 * i);
const outline = podium.flat(), free: [number, number, number][] = [];
export const columns: P2[] = [];
function column(x: number, z: number, pavement: number) {
  if (clearOfRoad(x, z, 0.7 + pavement) && rect(0.9, 0.9, x, z).every(([u, v]) => inRing(outline, u, v))) columns.push([x, z]);
}
for (const { west, mid, east, z } of rows) {
  column(west, z, 2.5); column(mid, z, 0); column(east, z, 2.5);
  free.push([mid - cx, z - cz, (east - west) / 2]);
}
for (const x of wing) column(x, crossZ(x) - 7.6, 2.5);
for (let x = -35; x <= 45; x += 10) free.push([x - cx, crossZ(x) - cz, 8.5]);

// The shops taper to shallow kiosks where the cinema narrows towards the south portal.
const shops: P2[][] = [
  [[-40.4, -100], [-37.6, -100], [-23.6, -64.5], [-21.6, -52.8], [-21.6, -42.8], [-24, -22.8], [-31.7, -22.8], [-28.1, -53.5], [-26.6, -68]],
  [[2.4, -74], [4, -74], [19.9, -52], [44.6, -22.4], [43.2, -14.2], [1.2, -16.8], [6.9, -47.7], [5.5, -64]],
  [[-34, -1.6], [-27.6, -1.6], [-36.2, 48.6], [-39.5, 48.1]],
  [[-6.55, 20], [-5.7, 20], [-10.3, 51.5], [-12.55, 51.3]],
];
const stairs = rect(7.2, 5.7, -28.8, -19.9);
const cream = 0xe4e1d6, white = 0xf9f9f5, iron = 0x41494d, concrete = 0xb8b6ad;
const cube = box(1, 1, 1).toNonIndexed();
const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: number) => dye(cube.clone().scale(w, h, d).translate(x, y, z), c);
function rim(p: P2[], y: number, h: number, d: number, c: number) {
  const band = new Faces(12 * p.length);
  p.forEach(([x, z], i) => {
    const [u, v] = p[(i + 1) % p.length];
    band.beam([x, y, z], [u, y, v], d, h, c);
  });
  return band.geometry('ledge');
}

function passage(walls: Facade, stone: Parts, paint: Parts, lamps: Faces) {
  const frame = new Faces(3200), metal = new Faces(850);
  shops.forEach((p, i) => {
    walls.ring(p, -0.2, 4.4, { style: 'plaster', shop: true, colour: cream, bay: 2.15, floor: 4.6, seed: 0.21 * i });
    stone.push(prism(p, -1.6, -0.2, 0x656865), prism(p, 4.4, 6.22, concrete), rim(p, 4.4, 0.13, 0.52, cream));
  });
  for (const [x, z] of columns) {
    frame.box(x, -0.4, z, 0.9, 2.4, 0.9, 0x676965);
    frame.box(x, 0.885, z, 0.9, 0.17, 0.9, 0xe3ad46);
    frame.box(x, 3.595, z, 0.9, 5.25, 0.9, 0xcecbc0);
  }

  // The beams span even the bays where there is no room for a pier.
  function lamp(x: number, z: number, turn: number) {
    const u = Math.sin(turn), v = Math.cos(turn);
    metal.beam([x - 1.07 * u, 6.04, z - 1.07 * v], [x + 1.07 * u, 6.04, z + 1.07 * v], 0.54, 0.37, iron);
    lamps.beam([x - u, 5.78, z - v], [x + u, 5.78, z + v], 0.4, 0.18, 0xfff9e7);
  }
  rows.forEach((row, i) => {
    const { west, east, z } = row, next = rows[i + 1];
    frame.box((east + west) / 2, 5.92, z, east - west + 2, 0.64, 0.66, concrete);
    if (!next) return;
    for (const key of ['west', 'mid', 'east'] as const) frame.beam([row[key], 5.99, z], [next[key], 5.99, next.z], 0.58, 0.51, 0xaaa99f);
    for (const road of [south, north]) lamp(atZ(road, z + 3.75), z + 3.75, Math.atan2(atZ(road, next.z) - atZ(road, z), 7.5));
  });
  for (const x of wing) {
    frame.box(x, 5.92, crossZ(x) - 5.15, 0.62, 0.64, 6.8, concrete);
    lamp(x - 3.75, crossZ(x - 3.75) - 4, 1.51);
  }
  frame.beam([4, 5.99, crossZ(4) - 7.6], [41.5, 5.99, crossZ(41.5) - 7.6], 0.58, 0.51, concrete);

  // The stair rises beside the lift, then turns back inside the shop block.
  frame.box(-30.425, 2.3, -19.9, 3.95, 7.8, 5.7, cream);
  frame.box(-26.825, 2.3, -22.53, 3.25, 7.8, 0.44, iron);
  frame.box(-26.825, 5.88, -19.9, 3.25, 0.66, 5.7, cream);
  metal.box(-30.4, 0.75, -17.02, 2.36, 4.15, 0.14, iron);
  metal.box(-30.4, 3.06, -17, 0.55, 0.19, 0.1, iron);
  for (const x of [-30.91, -29.89]) metal.box(x, 0.68, -16.93, 0.99, 3.9, 0.12, 0x939d9c);
  for (let i = 0; i < 18; i++) frame.box(-26.825, -0.71 + i * 0.09, -17.195 - i * 0.29, 3.25, 1.78 + i * 0.18, 0.29, concrete);
  for (const x of [-28.32, -25.35]) {
    metal.beam([x, 1.08, -17.2], [x, 4.14, -22.13], 0.09, 0.09, iron);
    for (const i of [0, 6, 12, 17]) metal.box(x, 0.61 + i * 0.18, -17.2 - i * 0.29, 0.07, 0.94, 0.07, iron);
  }
  stone.push(frame.geometry('arcade')); paint.push(metal.geometry('fixtures'));
}

function apartments(walls: Facade, stone: Parts, paint: Parts) {
  const floor = (54.8 - 26) / 9;
  const ac = join([block(0.88, 0.56, 0.39, 0, 0, 0.18, cream), block(0.95, 0.07, 0.47, 0, -0.31, 0.21, iron),
    dye(rod(0.21, 0.21, 0.04, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(-0.11, 0, 0.37), 0x798081)]);
  flats.forEach(([x, z], i) => {
    const [u, v] = flats[(i + 1) % flats.length], len = Math.hypot(u - x, v - z), count = Math.round(len / 9);
    const along = (k: number): P2 => [mix(x, u, k / count), mix(z, v, k / count)];
    for (let j = 0; j < count; j++) {
      const bays = (i + j) % 3 ? 3 : 2;
      walls.ring([along(j), along(j + 1)], 26, 54.8, { style: 'plaster', colour: white, bay: len / count / bays,
        floor, above: true, skip: [1], seed: [0.17, 0.51, 0.85, 0.89][(i + j) % 4] });
      for (let k = 0; k < 9; k++) {
        if (hash(i, j, k) > 0.34 || (i === 2 && k === 7)) continue;
        const [a, b] = along(j + (Math.floor(hash(j, k, i) * bays) + 0.5) / bays);
        paint.push(ac.clone().rotateY(Math.atan2(z - v, u - x)).translate(a, 26.34 + k * floor, b));
      }
    }
  });

  // Cut the deck itself so the seven storeys of windows are visible from above.
  const shape = (p: P2[]) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, z)));
  const deck = shape(flats);
  for (const [x, z, w, d] of [[-11.6, -40.7, 9, 4], [3.8, -39, 7, 6]]) {
    const well = rect(w, d).map(([a, b]): P2 => [x + a - 0.12 * b, z + b + 0.12 * a]);
    deck.holes.push(shape(well));
    walls.ring(well, 26 + 2 * floor, 54.8, { style: 'plaster', colour: 0x777c7b, bay: 2.5, above: true, floor });
    stone.push(prism(well, 32.2, 32.4, 0x25292a), rim(well, 55.19, 0.4, 0.21, concrete));
  }
  stone.push(plate(deck, 0.2, -55, white).rotateX(Math.PI / 2), rim(flats, 55.33, 0.7, 0.28, white));
}

function roofs(stone: Parts, paint: Parts) {
  const cut = (i: number, z: number): P2 => [atZ(podium.slice(i, i + 2), z), z];
  const tip = [cut(5, -56), ...podium.slice(6, 11), cut(10, -56)];
  const cinema = [...podium.slice(0, 5), cut(4, 5), cut(19, 5), podium[20]];
  stone.push(prism(podium, 25.7, 26, 0x578678), rim(podium, 26.39, 0.82, 0.26, cream),
    prism(tip, 26, 27.2, 0xdadbd3), prism(cinema, 26, 28.1, white), rim(cinema, 28.2, 0.28, 0.25, white));
  function hut(x: number, z: number, y: number, w: number, d: number, h: number, roof = 0xd7d8cf) {
    const part = join([block(w, h, d, 0, h / 2, 0, cream), block(w + 0.48, 0.22, d + 0.48, 0, h, 0, roof),
      block(1.12, 2.16, 0.1, -w * 0.21, 1.08, d / 2, iron), block(1.24, 0.52, 0.12, w * 0.23, h - 0.78, d / 2, 0x697574)]);
    stone.push(part.rotateY(-0.12).translate(x, y, z));
  }
  hut(-26, -10, 26, 5.8, 9, 3.1); hut(-7, -16, 26, 6.8, 4.3, 3.4); hut(39.6, -12.8, 26, 6, 5.8, 2.7, 0x3677b9);
  hut(-21.8, -48.8, 55, 6.2, 5.2, 3.2); hut(4.2, -28.8, 55, 9.4, 5.1, 4.5);
  stone.push(block(1.46, 6.7, 1.8, 8.9, 58.35, -29.4, white));
  for (const x of [-23, -19.6]) {
    stone.push(block(3, 0.5, 3, x, 55.25, -35, concrete));
    paint.push(dye(rod(1.29, 1.29, 2.25, x, 55.5, -35, 12), 0x9bafae), dye(rod(1.34, 0.42, 0.38, x, 57.75, -35, 12), 0x778886));
    for (const y of [55.72, 57.36]) paint.push(dye(rod(1.33, 1.33, 0.1, x, y, -35, 12), iron));
  }
  for (const [x, z, h] of [[-20, -48, 7.4], [-17, -30, 4.6], [10, -45, 5.7]]) {
    paint.push(dye(rod(0.09, 0.04, h, x, 55, z, 6), iron));
    for (const a of [0.35, 0.82]) paint.push(block(1.9 - a, 0.055, 0.055, x, 55 + h - a, z, iron));
  }
}

// Draw the old block letters by hand so they also work on phones without a Korean font.
const a = 'M71 8V55M71 30H90', foot = 'M17 66H71V92', oval = 'M67 77A22 14 0 1 0 23 77A22 14 0 1 0 67 77Z';
const ga = 'M9 17H49V25Q49 59 10 80', tall = 'M71 8V92M71 46H91';
const strokes: Record<string, string> = {
  낙: 'M11 11V49H52' + a + foot,
  원: 'M46 20A17 12 0 1 0 12 20A17 12 0 1 0 46 20ZM6 42H54M30 42V58M53 52H75M75 7V66M19 67V90H77',
  악: 'M51 30A20 20 0 1 0 11 30A20 20 0 1 0 51 30Z' + a + foot,
  기: ga + 'M78 8V92',
  상: 'M31 9V15Q31 35 9 49M30 23Q36 38 52 45' + a + oval,
  가: ga + tall,
  삘: 'M8 11V49H26V11M8 30H26M40 11V49H58V11M79 7V53M18 61H78V76H18V91H81',
  딍: 'M54 11H12V37H54M6 50H61M78 7V55' + oval,
  아: 'M52 47A21 30 0 1 0 10 47A21 30 0 1 0 52 47Z' + tall,
  파: 'M7 18H54M7 76H54M16 19V75M45 19V75' + tall,
  트: 'M78 14H20V63H80M20 39H76M8 85H92',
};
function lettering(words: string, w: number, h: number, x: number, y: number, z: number, turn: number, lit = true) {
  const canvas = document.createElement('canvas');
  canvas.width = words.length * 224; canvas.height = 144;
  const ctx = canvas.getContext('2d')!;
  ctx.lineWidth = 8; ctx.lineCap = 'square';
  [...words].forEach((ch, i) => {
    const path = new Path2D(strokes[ch]);
    for (const offset of [5, 3, 0]) {
      ctx.setTransform(1.18, 0, 0, 1.18, 53 + i * 224 + offset, 13 + offset);
      ctx.strokeStyle = offset ? '#525650' : '#fff9e9';
      ctx.stroke(path);
    }
  });
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.PlaneGeometry(w, h).rotateY(turn).translate(x, y, z);
  if (!lit) return new THREE.Mesh(face, new THREE.MeshStandardMaterial({ color: 0x493934, map, alphaTest: 0.35 }));
  const letters = lights([face], 0xffe5ae);
  Object.assign(letters.material, { vertexColors: false, map, emissiveMap: map, alphaTest: 0.35 });
  return letters;
}

function nakwon() {
  const walls = new Facade(), stone: Parts = [], paint: Parts = [], lamps = new Faces(600);
  passage(walls, stone, paint, lamps);
  stone.push(prism(podium, 6.2, 6.5, 0x96958e), rim(podium, 6.05, 0.9, 0.52, 0x85857e));
  walls.ring(podium, 6.5, 25.7, { style: 'bands', colour: cream, bay: 4.1, floor: 3.84, above: true });
  const sill = rim(podium, 0, 0.16, 0.48, cream);
  for (let i = 1; i <= 5; i++) stone.push(sill.clone().translate(0, 6.5 + i * 3.84, 0));
  apartments(walls, stone, paint);
  roofs(stone, paint);

  const signs: THREE.Mesh[] = [];
  function board(text: string, w: number, h: number, x: number, y: number, z: number, turn: number) {
    paint.push(block(w, h, 1, 0, 0, 0, 0x254746).rotateY(turn).translate(x, y, z));
    for (const s of [-1, 1]) paint.push(block(w, 0.08, 0.13, 0, s * (h / 2 - 0.09), 0.5, 0xd3c69e).rotateY(turn).translate(x, y, z));
    signs.push(lettering(text, w - 1, h - 0.26, x + 0.61 * Math.sin(turn), y, z + 0.61 * Math.cos(turn), turn));
  }
  board('낙원악기상가', 22.8, 2.02, -24.5, 6.73, 53.15, -0.1);
  board('낙원삘딍', 9.8, 1.54, -33.5, 10.43, -17.6, -1.68);
  signs.push(lettering('낙원아파트', 14, 1.18, -6, 48.4, -23.76, -0.118, false));
  const meshes = [walls.mesh(), made(stone, 'concrete'), made(paint, 'paint'), lights([lamps.geometry('lamps')], 0xffefcd), ...signs];
  for (const m of meshes) m.position.set(-cx, 0, -cz);
  return group(...meshes);
}

export const NAKWON: Landmark[] = [{
  name: 'Nakwon Arcade', lat: 37.5725 - cz / 111320, lon: 126.988 + cx / 88235, look: 0,
  spots: [[7.4, -17, 5], [-0.6, -24.5, 5]], frontage: { width: 0, noParking: 12, free },
  body: [...shops, stairs, ...columns.map(([x, z]) => rect(0.9, 0.9, x, z))].map(local), under: [local(podium).map(([x, z]): P2 => [x * 1.12, z * 1.12])],
  build: nakwon, move: (o, _time, night) => shine(o, night),
}];
