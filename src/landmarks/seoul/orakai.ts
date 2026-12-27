import * as THREE from 'three';
import type { Landmark } from '../index';
import { bar, box, dye, Facade, flood, group, grown, lights, made, type P2, type P3, prism, rect, rod, shine } from '../kit';

const pink = 0xd9bfae, pale = 0xe6dace, white = 0xf3f2eb, mint = 0x94c8bc, blue = 0x7ec1db, bronze = 0x514b43;
const podium: P2[] = [[-12.1,-18.5],[-10.8,-20.2],[15.6,-31],[20.6,-17.8],[21.9,1.1],[20.9,23.6],[-12.1,22],[-17.1,21.8],[-17.2,-18.5]];
const gallery: P2[] = [[-21.3,-17.2],[-6.9,-24],[-4.7,-19.3],[1.9,-22.4],[12.8,0.6],[12,0.9],[13.3,3.6],[11.5,4.4],[12.6,6.9],
  [11.1,7.6],[12.2,10],[8.4,11.8],[10.7,16.8],[-3.4,23.4],[-5.6,18.7],[-8.7,20.1],[-23.4,-11],[-19.3,-12.9]];
const corner: P2[] = [[11.4,-3.6],[11.1,9.8],[7.9,14.4],[-4.3,20],[-9.1,2.5],[-7.8,1.7],[-9.7,-5.5],[-6.6,-6.9],[-6.4,-6],[-3.3,-7.6],[-3.4,-8.3],[7.8,-12.9]];

const block = (w: number, h: number, d: number, x: number, y: number, z: number, c: number, dx = 1, dz = 0) => ({ w, h, d, x, y, z, c, dx, dz });
type Parts = (ReturnType<typeof block> | THREE.BufferGeometry)[];

// Write all the window frames at once rather than cloning and turning hundreds of boxes.
const cube = box(1, 1, 1).toNonIndexed().attributes;
function batch(parts: Parts) {
  const boxes: ReturnType<typeof block>[] = [], out: THREE.BufferGeometry[] = [], colour = new THREE.Color();
  for (const p of parts) {
    if ('w' in p) boxes.push(p);
    else out.push(p);
  }
  if (!boxes.length) return out;
  const v = cube.position.array, n = cube.normal.array, size = v.length * boxes.length;
  const pos = new Float32Array(size), nor = new Float32Array(size), rgb = new Float32Array(size);
  let k = 0;
  for (const { w, h, d, x, y, z, c, dx, dz } of boxes) {
    const { r, g, b } = colour.setHex(c);
    for (let i = 0; i < v.length; i += 3, k += 3) {
      const u = v[i] * w, t = v[i + 2] * d;
      pos[k] = x + u * dx - t * dz; pos[k + 1] = y + v[i + 1] * h; pos[k + 2] = z + u * dz + t * dx;
      nor[k] = n[i] * dx - n[i + 2] * dz; nor[k + 1] = n[i + 1]; nor[k + 2] = n[i] * dz + n[i + 2] * dx;
      rgb[k] = r; rgb[k + 1] = g; rgb[k + 2] = b;
    }
  }
  out.push(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3))
    .setAttribute('normal', new THREE.BufferAttribute(nor, 3)).setAttribute('color', new THREE.BufferAttribute(rgb, 3)));
  return out;
}

// Distances along an edge from its middle, and out towards the pavement.
function edge(a: P2, b: P2) {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  const at = (u: number, out = 0): P2 => [(a[0] + b[0]) / 2 + (u * dx + out * dz) / len, (a[1] + b[1]) / 2 + (u * dz - out * dx) / len];
  const rail = (w: number, h: number, d: number, u: number, y: number, c: number, out = 0) => {
    const [x, z] = at(u, out);
    return block(w, h, d, x, y, z, c, dx / len, dz / len);
  };
  const panel = (walls: Facade, lo: number, hi: number, o: Parameters<Facade['ring']>[3], out = 0) =>
    walls.ring([at(-len / 2, out), at(len / 2, out), at(0, out - 1)], lo, hi, { ...o, skip: [1, 2] });
  return { len, at, rail, panel };
}

class Building {
  walls = new Facade();
  stone: Parts = []; trim: Parts = []; glass: Parts = []; crown: Parts = []; lamps: Parts = [];

  entrance(a: P2, b: P2, width: number, depth: number, centre = 0) {
    const { rail } = edge(a, b), bay = width / 6;
    this.glass.push(rail(width, 4.1, 0.14, centre, 1.85, 0x587779, 0.1));
    for (let i = -3; i <= 3; i++) this.trim.push(rail(0.1, 4.1, 0.25, centre + i * bay, 1.85, bronze, 0.16));
    for (const y of [0.14, 2.65, 3.75]) this.trim.push(rail(width, 0.12, 0.21, centre, y, bronze, 0.19));
    for (const s of [-1, 1]) {
      this.trim.push(rail(0.055, 0.88, 0.14, centre + s * 0.17, 1.1, 0xd1b782, 0.23));
      this.stone.push(rail(0.64, 5.6, 0.86, centre + s * (width / 2 + 0.3), 1.3, pale, 0.22));
      this.lamps.push(rail(0.17, 1.15, 0.12, centre + s * (width / 2 + 0.3), 2.3, white, 0.68));
    }
    this.trim.push(rail(width + 1.8, 0.32, depth, centre, 4, bronze, depth / 2),
      rail(width + 1.9, 0.1, depth + 0.1, centre, 4.2, 0xbba687, depth / 2));
    this.lamps.push(rail(width, 0.07, 0.22, centre, 3.82, white, depth - 0.4));
  }

  build() {
    return group(made(batch(this.crown), 'stone'), this.walls.mesh(), made(batch(this.stone), 'ashlar'),
      made(batch(this.trim), 'paint'), made(batch(this.glass), 'glass'), lights(batch(this.lamps), 0xffcd86));
  }
}
const move: Landmark['move'] = (o, _, night) => { flood(o.children[0], night, 0xffecd2, 0.38, 100); shine(o, night, 1.8); };

// The glass stays behind the projecting piers and sills, so the rooms still light up.
function grid(house: Building, a: P2, b: P2, lo: number, floors: number, floor: number, kind: 'suites' | 'side' | 'corner') {
  const { len, rail, panel } = edge(a, b), front = kind === 'suites', grey = kind === 'corner', h = floors * floor;
  const n = front ? (len > 6.2 ? 3 : 2) : Math.max(1, Math.round(len / (grey ? 3.3 : 4.3))), bay = len / n;
  const stone = grey ? 0xd5d5d1 : pink, frame = grey ? 0x384247 : white, pier = grey ? 0.66 : front ? 0.43 : 0.54;
  panel(house.walls, lo, lo + h, { style: 'glass', bay: bay / (grey ? 2 : 3), floor, above: true,
    colour: grey ? 0x43555c : front ? 0x96babc : 0x699d96, seed: 0.28 + lo * 0.003 + a[0] * 0.01 + a[1] * 0.003 });
  for (let i = 0; i <= n; i++) {
    const u = (i - n / 2) * bay;
    if (front || grey) house.trim.push(rail(pier + 0.23, h, 0.19, u, lo + h / 2, frame));
    house.stone.push(rail(pier, h, 0.38, u, lo + h / 2, stone));
  }
  const band = grey ? 1.05 : front && lo > 30 ? 0.6 : 1.26;
  for (let i = 0; i < floors; i++) {
    const y = lo + floor * i + band / 2;
    if (front || grey) house.trim.push(rail(len, band + 0.24, 0.16, 0, y, frame));
    house.stone.push(rail(len, band, 0.31, 0, y, stone));
  }
}

// Way 635419173. The west wall is almost straight; the east has a shallow light court.
const west: P2[] = [[-17.1,21.8],[-17.2,8.8],[-17.2,-3.8],[-17.2,-18.5]];
const east: P2[] = [[18.1,-18.2],[18.1,-4.2],[17,-4.6],[16.7,7.6],[18.2,7.7],[17.5,19.7],[15,19.6],[15,22.8]];

function suites() {
  const house = new Building(), { walls, stone, trim, crown } = house, floor = 3.65;
  stone.push(prism(podium, -1.5, 13.2, pale), prism(grown(podium, 1.014), 13.2, 13.6, 0xcab7a5));
  // Leave the broad south-east corner blind. Shops stop short of the return.
  for (const i of [3, 4]) {
    const wall = edge(podium[i], podium[i + 1]), end = i === 4 ? 3 : wall.len / 2;
    const shop = edge(podium[i], wall.at(end));
    shop.panel(walls, 0, 4.6, { style: 'bands', colour: pale, shop: true, floor: 4.6, bay: shop.len / 9, seed: i * 0.18 }, 0.08);
    shop.panel(walls, 4.6, 12.9, { style: 'bands', colour: pale, above: true, floor: 4.15, bay: 2.3 }, 0.08);
    trim.push(shop.rail(shop.len, 0.22, 0.92, 0, 4.55, bronze, 0.4));
    for (let j = 0; j <= 3; j++) stone.push(shop.rail(0.48, 6.1, 0.55, shop.len * (j / 3 - 0.5), 1.55, pale));
  }
  walls.ring(grown(podium, 1.004), 4.6, 12.9, { style: 'bands', colour: pale, bay: 2.7, floor: 4.15, above: true, skip: [0, 2, 3, 4, 5, 6, 8] });
  house.entrance(podium[5], podium[6], 10.8, 4.2, 5.5);

  // The two shoulders recede on different floors, revealing more of the bowed ends.
  function tier(first: number, count: number, left: number, right: number, backL: number, backR: number) {
    const lo = 13.6 + first * floor, hi = lo + count * floor;
    const w = west.map(([x, z]): P2 => [x + left, z - Math.sign(z) * backL]);
    const e = east.map(([x, z]): P2 => [x - right, z - Math.sign(z) * backR]);
    for (const side of [w, e]) for (let i = 1; i < side.length; i++) {
      const a = side[i - 1], b = side[i], { len, rail } = edge(a, b);
      if (len < 4) stone.push(rail(len + 0.1, hi - lo, 0.44, 0, (lo + hi) / 2, pink));
      else grid(house, a, b, lo, count, floor, 'side');
    }
    function end(a: P2, b: P2, south: boolean) {
      const curve: P2[] = [[-7.7 - backL, 22.2 - backL], [-4.9, 23.1], [-2.2, 23.5], [0, 23.5], [3.2, 23.25], [6 + backR, 22.6 - backR]];
      if (south) curve.reverse();
      else for (const p of curve) p[1] = 3.8 - p[1];
      for (const s of [-1, 1]) {
        const { len, at, rail } = s < 0 ? edge(a, curve[0]) : edge(curve[5], b);
        const strip = first === 0 ? 1.25 : 0;
        grid(house, at(-len / 2 + (s < 0 ? strip : 0)), at(len / 2 - (s > 0 ? strip : 0)), lo, count, floor, 'suites');
        if (strip) {
          const mid = s * (len - strip) / 2;
          edge(at(mid - strip / 2), at(mid + strip / 2)).panel(walls, lo, hi, { style: 'glass', colour: mint, bay: strip, floor, above: true });
          for (let j = 1; j < count; j++) trim.push(rail(strip, 0.14, 0.2, mid, lo + j * floor, white));
        }
      }
      for (let i = 0; i < 5; i++) {
        const { len, panel, rail } = edge(curve[i], curve[i + 1]);
        if (i === 2 && first >= 5) {
          trim.push(rail(len, hi - lo, 0.22, 0, (lo + hi) / 2, 0x233b40, -0.32));
          for (const s of [-1, 1]) trim.push(rail(0.12, hi - lo, 0.65, s * len / 2, (lo + hi) / 2, 0x466164, -0.17));
        } else {
          panel(walls, lo, hi, { style: 'glass', colour: mint, bay: 1.52, floor, above: true, seed: 0.16 + i * 0.05 });
          for (let j = 1; j < count; j++) trim.push(rail(len + 0.04, 0.13, 0.16, 0, lo + j * floor, 0xc5dbd4));
        }
      }
      // Notch the terrace slabs too, so no stone lines cross the dark slot.
      if (first >= 5) {
        const { len, at } = edge(curve[2], curve[3]);
        curve.splice(3, 0, at(-len / 2, -0.7), at(len / 2, -0.7));
      }
      return curve;
    }
    const plan = [...w, ...end(w[3], e[0], false), ...e, ...end(e[7], w[0], true)];
    if (!first) stone.push(prism(plan, lo - 0.25, lo, pale));
    stone.push(prism(grown(plan, 1.012), hi - 0.27, hi, pink));
    return plan;
  }
  tier(0, 5, 0, 0, 0, 0);
  tier(5, 5, 0.7, 0.7, 0, 0);
  tier(10, 6, 0.7, 1.8, 0, 0.6);
  tier(16, 1, 1.7, 1.8, 1.4, 0.6);
  tier(17, 2, 1.7, 2.8, 1.4, 1.6);
  const top = grown(tier(19, 1, 2.6, 3.2, 2, 2), 0.94);
  walls.ring(top, 86.6, 90.5, { style: 'glass', colour: mint, bay: 1.65, floor: 4, above: true });
  for (const z of [-19.7, 23.5]) trim.push(block(2.07, 3.9, 0.45, -1.034, 88.55, z * 0.94, 0x233b40));
  crown.push(prism(grown(top, 1.025), 90.5, 91, pale));
  rooftop(house);
  return house.build();
}

function rooftop({ stone, glass, trim }: Building) {
  stone.push(block(10.6, 0.18, 11.2, -7.3, 91.09, 0, 0x788d79));
  trim.push(dye(new THREE.RingGeometry(4.12, 4.5, 40).rotateX(-Math.PI / 2).translate(-7.3, 91.21, 0), white),
    block(3.1, 0.04, 0.55, -7.3, 91.21, 0, white));
  for (const s of [-1, 1]) trim.push(block(0.6, 0.05, 4.7, -7.3 + s * 1.55, 91.21, 0, white));
  glass.push(prism(rect(11, 10, -1, 12), 91, 92.3, 0x408e9f, rect(9.6, 8.6, -1, 12)));
  trim.push(block(10, 0.14, 0.22, -1, 92.33, 12, white), block(0.22, 0.14, 9, -1, 92.33, 12, white));
  for (const x of [-7, 0, 7]) {
    stone.push(block(5.5, 1.6, 5, x, 91.8, -10, 0xbeb9ab));
    for (const s of [-1, 1]) trim.push(dye(rod(1, 1, 0.35, x + s * 1.3, 92.6, -10, 12), 0x697372));
  }
  // Two braced stages below the needle, just behind the curved parapet.
  const leg = (i: number, level: number): P3 => {
    const r = 1.7 - 0.25 * level;
    return [-1.1 + (i % 4 < 2 ? r : -r), 91 + 3 * level, 18.6 + (i % 4 === 1 || i % 4 === 2 ? r : -r)];
  };
  const beam = (a: P3, b: P3, r: number) => trim.push(dye(bar(a, b, r, r, 5), white));
  for (let i = 0; i < 4; i++) {
    beam(leg(i, 0), leg(i, 2), 0.12);
    for (let j = 1; j <= 2; j++) {
      beam(leg(i, j), leg(i + 1, j), 0.09);
      beam(leg(i, j - 1), leg(i + 1, j), 0.075);
    }
    beam(leg(i, 2), [-1.1, 100, 18.6], 0.07);
  }
  trim.push(dye(rod(0.22, 0.06, 14, -1.1, 91, 18.6), white));
}

function artGallery() {
  const house = new Building(), { walls, stone, crown } = house;
  stone.push(prism(gallery, -1.5, 4.5, pale), prism(grown(gallery, 1.015), 8.9, 9.5, white));
  walls.ring(gallery, 4.5, 8.9, { style: 'bands', colour: pale, bay: 2.4, floor: 4.4, above: true });
  house.entrance(gallery[3], gallery[4], 8.4, 2.8);
  // The blue stair window cuts across the little steps at the south-east corner.
  const shaft = [0, 1, 2, 3, 7, 11, 12, 13, 14, 15, 16, 17].map(i => gallery[i]);
  for (const [scale, lo, hi] of [[0.94, 9.5, 50.9], [0.88, 50.9, 55.5], [0.8, 55.5, 60.1]]) {
    const p = grown(shaft, scale), strip = edge(p[4], p[5]);
    walls.ring(p, lo, hi, { style: 'plaster', colour: white, bay: 2.85, floor: 4.6, above: true, seed: 0.573, skip: [4] });
    strip.panel(walls, lo, hi, { style: 'glass', colour: blue, bay: 1.3, floor: 4.6, above: true });
    for (const s of [-1, 1]) stone.push(strip.rail(0.65, hi - lo, 0.45, s * strip.len / 2, (lo + hi) / 2, white));
    crown.push(prism(grown(p, 1.012), hi - 0.32, hi, white));
  }
  const roof = grown(shaft, 0.74);
  walls.ring(roof, 60.1, 63.2, { style: 'glass', colour: blue, bay: 1.45, floor: 3.1, above: true });
  crown.push(prism(grown(roof, 1.02), 63.2, 63.5, white));
  stone.push(prism(roof, 63.5, 63.6, 0x497d64));
  roof.forEach((a, i) => {
    const { len, rail } = edge(a, roof[(i + 1) % roof.length]);
    crown.push(rail(len + 0.22, 0.52, 0.3, 0, 63.74, white));
  });
  return house.build();
}

function fiveGil() {
  const house = new Building(), { walls, stone, crown } = house;
  stone.push(prism(corner, -1.5, 0.15, 0x737777), prism(grown(corner, 1.02), 4.05, 4.4, 0xacaeaa));
  walls.ring(corner, 0.15, 4.05, { style: 'glass', colour: 0x657b80, bay: 1.6, floor: 3.9, above: true });
  house.entrance(corner[0], corner[1], 6.6, 2);
  corner.forEach((a, i) => {
    const b = corner[(i + 1) % corner.length], { len, rail } = edge(a, b);
    stone.push(rail(0.52, 5.55, 0.58, -len / 2, 1.275, 0xb9bbb7));
    if (len < 2) stone.push(rail(len + 0.2, 35.2, 0.35, 0, 22, 0xd5d5d1));
    else grid(house, a, b, 4.4, 11, 3.2, 'corner');
  });
  crown.push(prism(grown(corner, 1.02), 39.5, 40, 0xd6d7d2));
  return house.build();
}

export const ORAKAI: Landmark[] = [
  { name: 'Orakai Insadong Suites', lat: 37.57300305, lon: 126.98730866, look: 0, spots: [[0, -6, 8], [1, 6, 8]], body: [podium],
    frontage: { width: 0, noParking: 0, free: [[-4, 24.5, 4.8], [2, 24.8, 4.8]], wall: [20.6, -17.8, 21.3, 15.3] }, build: suites, move },
  { name: 'Seoul Art Gallery', lat: 37.57189813, lon: 126.98729733, look: 0, clear: 6, body: [gallery],
    frontage: { width: 0, noParking: 0, free: [[8.8, -11.6, 5.6]] }, build: artGallery, move },
  { name: 'Insadong 5-gil corner', lat: 37.57241017, lon: 126.987422, look: 0, clear: 6, body: [corner],
    frontage: { width: 0, noParking: 0, free: [[12.3, 3.1, 4.5]] }, build: fiveGil, move },
];
