import { PALMS, TREE } from '../../shared/types';
import { BARK, Body, CARD, dice, V } from './body';
import type { Level, Look } from './grow';

type Kind = 'coconut' | 'royal' | 'date' | 'fan';

function grow(kind: Kind, level: Level, h: number, lean: number) {
  const b = new Body(), coco = kind === 'coconut', royal = kind === 'royal', date = kind === 'date', fan = kind === 'fan';
  const top = royal ? h - 1.65 : h, mid = (y: number) => V(lean * Math.max(0, y / h) ** 1.7, y);
  const sides = [12, 7, 4][level], stem = [mid(-0.25), mid(0.14)], scars = new Set<number>();
  // A lip and a narrow shadow where each old coconut leaf came away.
  if (coco && !level) {
    const r = dice(61);
    for (let y = 0.32; y < h - 0.2; y += r(0.14, 0.24)) {
      stem.push(mid(y - 0.025), mid(y), mid(y + 0.018));
      scars.add(y);
    }
  } else {
    const n = coco ? (level === 1 ? 8 : 4) : 2;
    for (let i = 0; i < n; i++) stem.push(mid(1 + (top - 1.65) * i / (n - 1)));
  }
  stem.push(mid(top));
  const radius = (y: number) => {
    const t = Math.max(0, y / top), foot = 0.13 * Math.max(0, 1 - Math.max(y, 0) / 0.9) ** 2;
    if (coco) return 0.151 - t * 0.041 + foot + (scars.has(y) ? 0.009 : 0);
    if (royal) return 0.19 + 0.04 * Math.sin(t * Math.PI) + foot;
    return (fan ? 0.175 - 0.045 * t : 0.29 + 0.07 * t ** 8) + foot;
  };
  b.tube(stem, (t) => radius(stem[Math.round(t * (stem.length - 1))].y), sides, date ? BARK.rough : BARK.smooth,
    { around: date ? 2 : 1, up: date ? 1.1 : 0.7, light: (y) => scars.has(y) ? 0.18 : royal ? 1 : 0.8 });
  if (royal) b.tube([mid(top - 0.04), mid(h - 0.6), mid(h + 0.12)], (t) => 0.198 - 0.076 * t * t, sides, BARK.green);
  if (coco && !level) for (let i = 0; i < 7; i++) {
    const a = i * 2.4, nut = mid(h - 0.24 - (i % 3) * 0.11).add(V(Math.cos(a) * 0.235, 0, Math.sin(a) * 0.235));
    b.tube([-0.16, -0.09, 0.01, 0.1, 0.17].map((y) => nut.clone().add(V(y * -0.28, y))), (t) => Math.sin(t * Math.PI) ** 0.66 * 0.128, 7, i % 3 ? BARK.green : BARK.rough, { up: 2 });
  }

  const r = dice(coco ? 71 : royal ? 72 : date ? 73 : 74), n = fan ? 60 : date ? 56 : royal ? 32 : 24;
  for (let i = 0; i < n; i++) {
    const dry = fan && i < 18, t = fan ? (dry ? i / 18 : (i - 18) / (n - 19)) : i / (n - 1), a = i * 2.39996 + r(-0.2, 0.2);
    const out = V(Math.cos(a), 0, Math.sin(a)), across = V(-out.z, 0, out.x), beat = r(), roll = r(-0.42, 0.42) * (fan ? 2.3 : 1), curl = r(-0.1, 0.1);
    const start = (dry ? -1.35 + t * 0.53 : fan ? -0.76 + t * 2.3 : date ? -0.38 + t * 1.94 : -0.15 + t * 1.73) + r(-0.11, 0.11);
    const bow = (dry ? 0.44 : fan ? 0.38 : date ? 0.75 : 1.68 - 0.6 * t) * r(0.81, 1.13);
    const length = (fan ? (dry ? 1.95 : i % 4 ? 2.16 : 1.36) : (coco ? 4.6 : royal ? 4.1 : 3.65) * (1 - 0.23 * t ** 4)) * r(0.87, 1.05);
    const base = mid(h - (dry ? 0.95 - t * 0.62 : (1 - t) * 0.28)), card = dry ? CARD.dry : fan ? CARD.fan : date ? CARD.stiff : CARD.feather;
    if (level === 2 && n > 24 && i % 3 === 1) continue;
    const half = length * (dry ? 0.29 : fan ? 0.4 : date ? 0.148 : 0.165) * (level === 2 && n > 24 ? 1.3 : 1);
    const steps = (fan ? [4, 2, 1] : [8, 4, coco ? 3 : 2])[level], bands = [4, 2, fan ? 1 : 2][level];
    // Sample the same arc at every level. The two sides of a feather hang from its rib and twist towards the tip.
    for (let j = 0; j <= steps; j++) {
      const u = j / steps, slope = start - bow * u, d = length * (Math.sin(start) - Math.sin(slope)) / bow, y = length * (Math.cos(slope) - Math.cos(start)) / bow;
      const p = base.clone().addScaledVector(out, d).addScaledVector(across, curl * length * u * u); p.y += y;
      const up = out.clone().multiplyScalar(-Math.sin(slope)).setY(Math.cos(slope)), tilt = roll + curl * 4 * u;
      for (let k = 0; k <= bands; k++) {
        const v = k / bands, s = 1 - 2 * v, sag = (fan ? 0.17 : date ? 0.31 : 0.74) * (bands === 1 ? 0 : s * s);
        const q = p.clone().addScaledVector(across, half * s * (fan ? 1 : 0.84)).addScaledVector(up, half * (tilt * s - sag));
        const normal = out.clone().multiplyScalar(0.6 - 0.36 * Math.sin(slope)).setY(0.4 + 0.58 * t).addScaledVector(across, 0.57 * s - tilt);
        const light = (dry ? 0.42 : 0.31 + t * 0.43) + u * (0.45 - t * 0.2);
        const z = b.vert(q, normal, card[0] + u * (card[2] - card[0]), card[1] + v * (card[3] - card[1]), light, u * u * (date ? 0.35 : 0.95), beat);
        if (k && j) { b.tri(z - bands - 2, z - bands - 1, z); b.tri(z, z - 1, z - bands - 2); }
      }
    }
  }
  return b;
}

export function palm(kind: Kind, wide: number, tint: number[], wood: Look['wood']): Look {
  const { h, lean } = PALMS[kind === 'fan' ? TREE.fan : kind === 'coconut' ? TREE.coco : TREE.palm];
  return { palm: true, high: h + (kind === 'fan' ? 2.2 : kind === 'coconut' ? 3.4 : 3.1), wide, tint, wood, moss: 0, grow: (l) => grow(kind, l, h, lean) };
}
