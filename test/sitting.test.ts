import { expect, it } from 'vitest';
import file from '../src/assets/folk/people.bin?url&inline';
import { type Piece, unpack } from '../src/scene/pack';
import { place } from '../src/scene/many';
import { Body, CLIPS, HEAD, LIMB, type V } from '../src/scene/poses';
import { chance, fit, keepClear } from '../src/scene/sitting';
import { Ground, HOUSE, LAWN, Mask, ROAD, WATER } from '../src/worker/geom';
import { lawns } from '../src/worker/park';

it('keeps weight on the hips and support points still through the breathing cycle', async () => {
  const { head, view } = await unpack<{ people: { joints: Piece }[] }>(file);
  for (const p of head.people) {
    const b = new Body(Float32Array.from(view(Int16Array, p.joints), v => v / 8192)), l = LIMB[0];
    const m = { k: b.at(l.thigh)[1] / .93, ankle: b.at(l.foot)[1], foot: [b.at(l.foot), b.at(LIMB[1].foot)] as [V, V], walk: () => b, stand: () => b };
    for (const name of ['crossLegged', 'lawnTalk', 'lawnPhone', 'lawnCup', 'kneesUp', 'leanBack', 'lieBack', 'step', 'ledge'] as const) {
      const clip = CLIPS[name];
      clip.make(b, 0, m);
      const foot = b.at(l.foot);
      for (const t of [.25, .5, .75]) {
        clip.make(b, t, m);
        expect(b.at(l.thigh)[1]).toBeLessThan(.16);
        if (name === 'ledge') expect(b.at(l.foot)[1]).toBeLessThan(-.2);
        else expect(b.at(l.foot)).toEqual(foot);
        if (name === 'step' || name === 'kneesUp') expect(foot[1]).toBeCloseTo(m.ankle - (name === 'step' ? 1 / 6 : 0));
        if (name === 'leanBack') expect(b.at(l.hand)[1]).toBeLessThan(.08);
        if (name === 'lieBack') expect(b.at(HEAD)[1]).toBeLessThan(.23);
      }
    }
  }
});

it('puts the entire resting plane on the hillside in every direction, but not on a steep bank or a crest', () => {
  const land = (x: number, z: number) => .21 * x - .22 * z;
  for (const yaw of [0, 1, 2, 3, 4]) {
    const { x, y, z, pitch, bank } = fit(land, -2, 3, yaw)!;
    const m = new Float32Array(16);
    place(m, 0, x, y, z, yaw, pitch, 1, bank);
    for (const [u, v] of [[.3, .48], [0, 0], [-.12, -.9]]) {
      expect(y + u * m[1] + v * m[9]).toBeCloseTo(.02 + land(x + u * m[0] + v * m[8], z + u * m[2] + v * m[10]), 5);
    }
  }
  expect(fit(x => .37 * x, 0, 0, 0)).toBeUndefined();
  expect(fit(x => Math.abs(.1 * x), 0, 0, 0)).toBeUndefined();
});

it('keeps repeating lawn circles clear of paths, fields, houses, water and excluded park ground', () => {
  const size = 100, g = new Ground(10, size, new Float32Array(121)), mask = new Mask(size, 256);
  const band = (a: number, b: number) => [[a, 0, a, size, b, size, b, 0]];
  mask.fill(band(0, 100), LAWN);
  mask.fill(band(0, 10), HOUSE); mask.fill(band(20, 30), WATER); mask.fill(band(70, 80), ROAD);
  const path = { rank: 0, p: [0, 50, 100, 50], half: 1 };
  const find = () => lawns([band(0, 100), band(35, 80)], [band(40, 60)], [path], mask, g, 435, (_, z) => z < 15)!;
  const a = find(), keys = new Set<number>();
  expect(a.length).toBeGreaterThan(30);
  expect(find()).toEqual(a);
  for (let i = 0; i < a.length; i += 3) {
    const x = a[i], z = a[i + 1];
    expect(x > 10 && (x < 20 || x > 30) && (x < 40 || x > 60) && (x < 70 || x > 80)).toBe(true);
    expect(z).toBeGreaterThan(17);
    expect(Math.abs(z - 50)).toBeGreaterThan(3.2);
    keys.add(a[i + 2]);
  }
  expect(keys.size).toBe(a.length / 3);
});

it('favours documented crowds and evening spots but clears wet and winter grass', () => {
  const day = { many: 'crowd', when: 'afternoon' }, evening = { ...day, when: 'evening' };
  const dry = chance('grass', day, false, false, false);
  expect(dry).toBeGreaterThan(5 * chance('grass', undefined, false, false, false));
  expect(chance('grass', evening, true, false, false)).toBeGreaterThan(chance('grass', day, true, false, false));
  expect(chance('grass', evening, true, true, false)).toBeLessThan(.1);
  expect(chance('step', evening, true, true, false)).toBeGreaterThan(.3);
  expect(chance('step', undefined, true, true, false)).toBeLessThan(.01);
  expect(chance('grass', day, false, false, true)).toBe(0);
});

it('pushes a wheel away from the head and feet of a reclining person, even dead centre', () => {
  const s = { x: 1, z: 2, yaw: Math.PI / 2 };
  for (const x of [.3, 1, 1.9]) {
    const p = { x, z: 2 };
    expect(keepClear(p, .35, s, 'lieBack')).toBeGreaterThan(0);
    expect(keepClear(p, .35, s, 'lieBack')).toBeCloseTo(0);
  }
  expect(keepClear({ x: 1, z: 3 }, .35, s, 'kneesUp')).toBe(0);
});
