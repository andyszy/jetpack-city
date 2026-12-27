import { PerspectiveCamera } from 'three';
import { afterAll, expect, it, vi } from 'vitest';
import { Rider } from '../src/rider';
import { type Manner, SCOOT } from '../src/manner';
import type { World } from '../src/world';

vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
vi.stubGlobal('matchMedia', () => ({ matches: false }));
afterAll(() => { vi.unstubAllGlobals(); });

/** An empty plane that rises towards -z. */
const plane = (grade = 0) => {
  const y = (z: number) => -z * grade, floor = (_: number, z: number) => ({ y: y(z), deck: false, rise: 0 });
  return { region: { left: false }, floor, under: floor, land: (_: number, z: number) => y(z), wet: () => false, surface: () => 'road', gather() {}, push: () => 0, shove: () => 0, confine: () => 0, walkway: () => undefined, pathRise: () => 0, bed: () => 0, between: () => 0, reach: () => 1, screens: [] } as unknown as World;
};
const idle = { go: 0, brake: 0, steer: 0, turn: 0, sprint: false, hop: false };
const start = (scooter: boolean, w: World) => { const r = new Rider(new PerspectiveCamera()); r.scooter = scooter; r.put(0, 0, 0, w); return r; };
const ride = (r: Rider, w: World, s: number, i: Partial<typeof idle>) => { for (let k = 0; k < s * 60; k++) r.update(1 / 60, { ...idle, ...i }, w); return r; };

it('keeps the scooter to 15 mph on the level and downhill, and a sprint takes the limit off', () => {
  for (const grade of [0, -0.06]) {
    const w = plane(grade), r = ride(start(true, w), w, 15, { go: 1 });
    expect(r.v).toBeGreaterThan(6.3); expect(r.v).toBeLessThan(7.1);
  }
  const w = plane(), r = ride(start(true, w), w, 12, { go: 1, sprint: true });
  expect(r.v).toBeGreaterThan(11); expect(r.v).toBeLessThan(13.7);
  ride(r, w, 10, { go: 1 });
  expect(r.v).toBeLessThan(7.1);
});

it('climbs a steep street on its motor and stops within a few metres', () => {
  const up = plane(0.15), r = ride(start(true, up), up, 15, { go: 1 });
  expect(r.v).toBeGreaterThan(4);
  const w = plane(), q = ride(start(true, w), w, 12, { go: 1 }), from = q.z;
  for (let k = 0; k < 180 && q.v > 0.1; k++) ride(q, w, 1 / 60, { brake: 1 });
  expect(q.v).toBeLessThan(0.11); expect(from - q.z).toBeGreaterThan(3); expect(from - q.z).toBeLessThan(6);
});

it('stands on both of its small wheels on a hill', () => {
  const r: Rider = Object.create(Rider.prototype), at = { y: 0, pitch: 0 };
  r.scooter = true; r['touch'](plane(0.2), { x: 0, y: 0, z: 0, yaw: 0 }, at);
  expect(at.pitch).toBeCloseTo(Math.atan(0.2), 4);
  expect(SCOOT.wheel).toBeLessThan(SCOOT.rear - SCOOT.front);
});

it('pushes off with a foot, then stands on the deck while the motor pulls', () => {
  const w = plane(), r = start(true, w); let kicks = 0, was: number | undefined = 0;
  const m = r['manner'] as Manner, feet: number[] = [];
  for (let k = 0; k < 360; k++) { r.update(1 / 60, { ...idle, go: 1 }, w); if (m.ride.kick && !was) kicks++; was = m.ride.kick; feet.push(m.ride.foot); expect(m.ride.stand).toBe(0); }
  expect(kicks).toBeGreaterThan(0);
  expect(was).toBe(0); expect(feet.at(-1)).toBeLessThan(0.01);
});
