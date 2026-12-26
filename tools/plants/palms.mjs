// A second page of cards, so none of the first has to be encoded again.
import { bleed, Card, Sheet } from './draw.mjs';

const page = new Sheet(1024, 1344), grey = { c: { w: 1, h: 1, d: [149, 149, 149] } };
let seed = 137;
const roll = (a, b) => a + (b - a) * ((seed = seed * 16807 % 2147483647) / 2147483647);

/** A blade folded down its centre. The points give the spine and the half widths from root to tip. */
function blade(card, points, rgb, fold) {
  for (const side of [-1, 1]) {
    const at = [], nor = [], uv = [], idx = [];
    for (const [i, [x, y, w]] of points.entries()) {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(i + 1, points.length - 1)], turn = Math.atan2(b[1] - a[1], b[0] - a[0]), dx = -Math.sin(turn) * side, dy = Math.cos(turn) * side;
      at.push([x, y, 0], [x + dx * w, y + dy * w, -1]);
      for (let j = 0; j < 2; j++) { nor.push(dx * fold, dy * fold, 1); uv.push(i, j); }
      const k = i * 2;
      if (k) idx.push(k - 2, k - 1, k, k - 1, k, k + 1);
    }
    card.put({ nor, uv, idx }, grey, (i) => at[i], (x, y, z) => [x, y, z], { rgb: rgb.map((v) => v * (1 + side * 0.18)) });
  }
}

for (const stiff of [false, true]) {
  const card = new Card(1024, 256, [0, -128, 1024, 128]), n = stiff ? 92 : 82;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const t = (i + roll(0, 0.65)) / n, x = 92 + 885 * t, l = Math.min(1, 0.38 + 4 * t) * (1 - t ** 3.4) * roll(89, 122);
    const y = l * s, reach = Math.min(1016 - x, l * (roll(0.29, 0.62) + 0.7 * t) + 21), w = roll(3.7, 6.5) * (1 - t * 0.42), b = roll(0.65, 1.32);
    const bend = stiff ? 0.45 : roll(0.19, 0.44);
    blade(card, [[x, 0, w * 0.5], [x + reach * bend, y * 0.52, w], [x + reach * 0.74, y * 0.87, w * 0.62], [x + reach, y, 0]], [b * roll(0.89, 1.16), b, b * roll(0.73, 1.03)], roll(0.2, 0.75));
  }
  blade(card, [[1, 0, 9], [470, 0, 4.5], [930, 0, 2], [1020, 0, 0]], [1.65, 1.28, 0.68], 0.45);
  page.lay(bleed(card.done()), 0, stiff ? 256 : 0);
}

for (const dry of [false, true]) {
  const card = new Card(512, 512, [0, -256, 512, 256]);
  blade(card, [[1, 0, 6], [211, 0, 4], [301, 0, 0]], [1.8, 1.28, 0.7], 0.32);
  for (let i = -20; i <= 20; i++) {
    const a = i * 0.099, l = (222 + 78 * Math.cos(a) ** 4) * roll(dry ? 0.6 : 0.86, 1.02), b = roll(0.76, 1.22);
    const point = (r, w, twist = 0) => [196 + l * r * Math.cos(a + twist), l * r * Math.sin(a + twist), w];
    blade(card, [point(0, 1), point(0.49, 10), point(0.78, roll(5, 9)), point(1, 0, roll(-0.044, 0.044))], dry ? [b * 2.8, b, b * 1.65] : [b, b, b], 0.7);
  }
  page.lay(bleed(card.done()), dry ? 512 : 0, 512);
}

// Monkeypod. Paired pinnae, each with a row of small leaflets on either side.
const spray = new Card(320, 320, [-6, -165, 330, 165]);
function twig(x, y, a, length, width, rgb) {
  const at = (t, w) => [x + length * t * Math.cos(a), y + length * t * Math.sin(a), w];
  blade(spray, [at(0, width * 0.3), at(0.48, width), at(0.84, width * 0.74), at(1, 0)], rgb, 0.48);
}
const stem = [0.86, 0.72, 0.48];
twig(1, 0, 0, 296, 2.8, stem);
for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
  const x = 34 + i * 40 + roll(-6, 6), a = side * (1.35 - i * 0.14 + roll(-0.12, 0.12)), length = Math.min(roll(100, 135), (295 - x) / Math.cos(a));
  twig(x, 0, a, length, 1.6, stem);
  for (let j = 0; j < 5; j++) for (const s of [-1, 1]) {
    const d = length * (0.16 + j * 0.17), u = x + d * Math.cos(a), v = d * Math.sin(a), b = a + s * roll(0.81, 1.38);
    const l = roll(23, 35), bright = roll(0.56, 1.29);
    twig(u, v, b, l, 0.9, stem);
    for (let k = 0; k < 4; k++) for (const sign of [-1, 1]) {
      const t = l * (0.18 + k * 0.23), c = bright * roll(0.78, 1.19);
      twig(u + t * Math.cos(b), v + t * Math.sin(b), b + sign * (1.32 - 0.2 * k), roll(8, 12), roll(2, 3.1), [c * 1.04, c, c * 0.92]);
    }
  }
}
page.lay(bleed(spray.done()), 0, 1024);

// Mango leaves hang in rosettes. A pale rib divides the glossy faces.
function rosette(card, x, y, size, young) {
  for (let j = 0; j < 9; j++) {
    const a = (j - 4) * 0.42 + roll(-0.19, 0.19), l = size * roll(0.66, 1), w = l * roll(0.065, 0.092), light = roll(0.61, 1.36);
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    const at = (t, width) => [x + dx * t + 0.46 * t * t * (l - dx), y + dy * t * (1.27 - 0.52 * t), width];
    const rgb = young ? [2.05, 0.51, 0.54] : [roll(0.8, 1.12), 1, roll(0.9, 1.22)];
    blade(card, [at(0, 0.5), at(0.32, w * 0.87), at(0.6, w), at(0.84, w * 0.46), at(1, 0)], rgb.map((v) => v * light), roll(0.25, 0.85));
    blade(card, [at(0, 0.55), at(0.46, 0.6), at(0.89, 0)], [1.8, young ? 0.74 : 1.47, 0.87], 0.2);
  }
}
for (const young of [false, true]) {
  const side = young ? 224 : 320, card = new Card(side, side, [0, -160, 320, 160]);
  blade(card, [[1, 0, 3], [109, 6, 2], [226, 0, 0]], stem, 0.35);
  for (let i = 0; i < 17; i++) {
    const x = 57 + i * 12 + roll(-9, 9), y = (i % 2 ? 1 : -1) * (i === 16 ? 2 : i % 4 < 2 ? roll(67, 96) : roll(17, 44));
    blade(card, [[x * 0.6, 3, 1.8], [x - 18, y * 0.68, 1.2], [x, y, 0.6]], stem, 0.28);
    rosette(card, x, y, Math.min(71, 310 - x), young);
  }
  page.lay(bleed(card.done()), young ? 672 : 336, 1024);
}
const inside = new Card(80, 96, [0, 0, 80, 96]);
for (let i = 0; i < 260; i++) rosette(inside, roll(-26, 80), roll(-20, 116), 22, false);
page.lay(inside.done(), 936, 1024);
page.save(`${process.argv[2]}/palms`);
