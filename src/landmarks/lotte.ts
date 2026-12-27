import * as THREE from 'three';
import type { Landmark } from './index';
import { bar, box, dye, group, lights, made, type P2, type P3, type Parts, shine } from './kit';

// Lotte World Tower, Jamsil. Two curved shells of pale glass lean together around a dark seam, and part again at the top.
// Outlines: the floors of © OpenStreetMap. Height: Council on Vertical Urbanism. The seam, its width and the louvres are read off a photograph.
const TOP = 554.5, NOTCH = 513, FOOT = -3, STOREY = 4.07;
/** Where the seam looks to: a little north of west, and straight across. */
const SEAM = -158.3 * Math.PI / 180;
/** Height, reach of the rounded corners, reach at the seam as a share of that, and half the width of the seam. */
const RISE: [number, number, number, number][] = [
  [FOOT, 41.6, 1.13, 0.7], [60, 41.5, 1.08, 0.8], [110, 41.3, 1.03, 0.9], [171, 40.8, 1, 1.1], [203, 39.8, 0.99, 1.25], [260, 36.7, 0.98, 1.6],
  [321, 32.5, 0.97, 2.1], [346, 30.7, 0.96, 2.4], [390, 26.9, 0.96, 2.8], [435, 22.8, 0.96, 3.2], [480, 19, 0.96, 3.5], [NOTCH, 16.2, 0.97, 3.6], [TOP, 12.9, 0.98, 3.6],
];
/** The same for every storey: reach every 15 degrees from one end of the seam to the other. */
const ROUND = [1, 0.96, 0.88, 0.855, 0.88, 0.955, 1, 0.96, 0.885, 0.855, 0.88, 0.955, 1];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function at(y: number) {
  let i = 1;
  while (i < RISE.length - 1 && RISE[i][0] < y) i++;
  const a = RISE[i - 1], b = RISE[i], t = (y - a[0]) / (b[0] - a[0]);
  return { reach: mix(a[1], b[1], t), end: mix(a[2], b[2], t), gap: mix(a[3], b[3], t) };
}
/** A point on a shell. side: 1 or -1, u: 0..1 from one lip to the other, out: metres in front of the glass. */
function skin(side: number, u: number, y: number, out = 0): P3 {
  const { reach, end, gap } = at(y), lip = Math.asin(gap / (reach * end)), t = lip + u * (Math.PI - 2 * lip), k = t / Math.PI * 12, i = Math.min(11, Math.floor(k));
  // The pointed ends belong to the seam alone.
  const near = Math.max(0, 1 - Math.min(k, 12 - k)), r = reach * mix(ROUND[i], ROUND[i + 1], k - i) * mix(1, end, near) + out;
  const a = SEAM + side * t;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
}
/** Along the seam and across it. */
const beside = (along: number, across: number, y: number): P3 => [Math.cos(SEAM) * along - Math.sin(SEAM) * across, y, Math.sin(SEAM) * along + Math.cos(SEAM) * across];

/** A smooth sheet through rows of points, or a flat one of two rows. */
function sheet(rows: P3[][], colour: number): THREE.BufferGeometry {
  const n = rows[0].length, index: number[] = [], g = new THREE.BufferGeometry();
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + 1 < n; i++) { const a = j * n + i; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rows.flat(2), 3)); g.setIndex(index); g.computeVertexNormals();
  return dye(g, colour);
}
/** Sheets have no thickness, so one side has to be told which way it faces. */
const facing = (side: number, rows: P3[][]) => (side > 0 ? rows : rows.map((r) => [...r].reverse()));
const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n));

const GLASS = 0xc3d2de, DEEP = 0x4d6274, METAL = 0xe9edf0, LOUVRE = 0x6b7680, ICE = 0xe4eeff;
/** Floors full of machines, from the table of its storeys. */
const LOUVRES: [number, number][] = [[21, 23], [39, 41], [59, 59.6], [72, 75], [84, 84.6], [103, 106], [115, 116]];

/** At night single floors are lit, in long strips, and the lantern glows a little. The usual glass lights a room here and there. */
function glazed(parts: Parts) {
  const mesh = made(parts, 'glass'), m = mesh.material as THREE.MeshStandardMaterial, compile = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'lotte-glass';
  m.onBeforeCompile = (shader, renderer) => {
    compile.call(m, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('step(.62, h21(c)) * uNight', `(
      .05 + .75 * step(.7, h21(floor(vec2(atan(vAt.z, vAt.x) * 5., vAt.y / 4.07)))) * step(.5, fract(vAt.y / 4.07)) * (1. - step(431., vAt.y))
      + .1 * step(435., vAt.y)
    ) * uNight`);
  };
  return mesh;
}

function tower(): THREE.Object3D {
  const glass: Parts = [], frame: Parts = [], dark: Parts = [], lines: Parts = [], red: Parts = [];
  const levels = [...steps(FOOT, 171, 5), ...steps(171, NOTCH, 18).slice(1), ...steps(NOTCH, TOP, 3).slice(1)], across = steps(0, 1, 24);
  for (const side of [1, -1]) {
    glass.push(sheet(facing(side, levels.map((y) => across.map((u) => skin(side, u, y)))), GLASS));
    for (const u of [0, 1]) {
      // The lips turn in towards the core, and a bright edge runs all the way up.
      const end = u ? -1 : 1, lip = levels.map((y): P3[] => { const { reach, end: e, gap } = at(y), r = reach * e; return [skin(side, u, y), beside(end * (Math.sqrt(r * r - gap * gap) - 5), side * gap, y)]; });
      dark.push(sheet(facing(side * end, lip), DEEP));
      for (let j = 0; j + 1 < levels.length; j++) {
        frame.push(dye(bar(skin(side, u, levels[j], 0.1), skin(side, u, levels[j + 1], 0.1), 0.38, 0.38, 5), METAL));
        lines.push(dye(bar(skin(side, u, levels[j], 0.4), skin(side, u, levels[j + 1], 0.4), 0.32, 0.32, 4), ICE));
      }
    }
    // White metal between the panes, drawn together as the tower grows slender.
    for (let i = 1; i < 30; i++) {
      const u = i / 30, w = 0.0016;
      frame.push(sheet(facing(side, levels.map((y) => [skin(side, u - w, y, 0.14), skin(side, u + w, y, 0.14)])), METAL));
    }
    for (const mid of [0.25, 0.75]) for (const [from, to] of LOUVRES) for (let f = from; f <= to; f++) {
      const y = f * STOREY, us = steps(mid - 0.1, mid + 0.1, 6);
      dark.push(sheet(facing(side, [0.5, 2.9].map((h) => us.map((u) => skin(side, u, y + h, 0.2)))), LOUVRE));
    }
    // Above the notch each shell stands alone, closed by a wall along the gap.
    const high = levels.filter((y) => y >= NOTCH - 1);
    glass.push(sheet(facing(-side, high.map((y) => [skin(side, 0, y), skin(side, 1, y)])), GLASS));
    const middle = beside(0, side * 3.6, TOP);
    glass.push(sheet([across.map((u) => skin(side, u, TOP)), across.map(() => middle)], METAL));
    // The lattice of the lantern, laid over the curve in short pieces.
    const ys = steps(107 * STOREY, TOP - 0.3, 7), n = 6;
    const rib = (u0: number, y0: number, u1: number, y1: number) => { for (let k = 0; k < 4; k++) lines.push(dye(bar(skin(side, mix(u0, u1, k / 4), mix(y0, y1, k / 4), 0.3), skin(side, mix(u0, u1, (k + 1) / 4), mix(y0, y1, (k + 1) / 4), 0.3), 0.2, 0.2, 4), ICE)); };
    ys.forEach((y, j) => {
      const next = ys[j + 1];
      for (let i = 0; i < n; i++) {
        const odd = (i + j) % 2;
        if (next) rib((i + odd) / n, y, (i + 1 - odd) / n, next);
        if (j > 4) rib(i / n, y, (i + 1) / n, y);
      }
    });
    red.push(box(0.9, 1.2, 0.9, ...beside(0, side * 8, TOP + 0.6)));
  }
  // The core shows only at the back of the seam. It ends below the prongs.
  const core = levels.filter((y) => y <= NOTCH), back = (y: number) => { const { reach, end } = at(y); return reach * end - mix(1.2, 3.4, y / NOTCH); };
  for (const end of [1, -1]) dark.push(sheet(facing(end, core.map((y) => { const { gap } = at(y); return [beside(end * back(y), gap, y), beside(end * back(y), -gap, y)]; })), DEEP));
  const { gap } = at(NOTCH), b = back(NOTCH);
  dark.push(sheet([[beside(-b, gap, NOTCH), beside(b, gap, NOTCH)], [beside(-b, -gap, NOTCH), beside(b, -gap, NOTCH)]], LOUVRE));
  return group(glazed(glass), made(frame, 'paint'), glazed(dark), lights(lines, 0xdfeaff), lights(red.map((g) => dye(g, 0x8c2018)), 0xff2a12));
}

const outline = (): P2[] => [1, -1].flatMap((side) => steps(0, 1, 12).map((u): P2 => { const [x, , z] = skin(side, side > 0 ? u : 1 - u, 0); return [x, z]; }));

export const LOTTE: Landmark[] = [
  { name: 'Lotte World Tower', lat: 37.51254136, lon: 127.10265848, high: true, clear: 45, look: 0, body: [outline()], build: tower, move: (o, _t, night) => shine(o, night, 8) },
];
