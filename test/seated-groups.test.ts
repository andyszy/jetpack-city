import { expect, test, vi } from 'vitest';
import type { Crowd } from '../src/scene/people';
import { Sitting } from '../src/scene/sitting';
import type { Streets } from '../src/scene/streets';

vi.mock('../src/scene/people', async original => ({
  ...await original<typeof import('../src/scene/people')>(), dress: () => ({ kit: 0 }),
}));

function seats(step = false) {
  const world: Partial<Streets['world']> = {
    push: () => 0, rise: () => 0,
    land: (x: number, z: number) => step ? (z < -.2 ? -1 / 6 : 0) : .2 * x,
  };
  return new Sitting({ world } as Streets, { cast: [{}] } as Crowd, 0, 0);
}

const site = { x: 0, y: 0, z: 0, yaw: 0, bank: 0, distance: 0, room: 3.5 };
test.each(['step', 'ledge', 'grass'] as const)('%s neighbours have distinct poses, including around the circle', kind => {
  const s = seats(kind === 'step'), poses = new Set<string>();
  for (let seed = 1; seed <= 60; seed++) {
    const p = { ...site, seed, kind };
    const guests = (kind === 'grass' ? s['lawn'](p) : s['edge'](p))!.guests;
    guests.forEach(({ act, support }, i) => {
      poses.add(act.doing);
      if (guests.length > 1) expect(act.doing).not.toBe(guests[(i + 1) % guests.length].act.doing);
      if (kind === 'grass') expect(!!support).toBe(act.doing !== 'lieBack');
    });
  }
  expect(poses.size).toBeGreaterThanOrEqual(3);
});

test('a fading group still reserves room for a reclining guest', () => {
  const s = seats(), pos = { ...site, pitch: 0 };
  const guest = s['guest'](pos, 1, 0, 'lieBack');
  s['groups'].set(1, { guests: [guest], fade: .5, stay: false });
  const near = (z: number) => s['crowded']([s['guest']({ ...pos, z }, 2, 0, 'crossLegged')]);
  expect(near(.9)).toBe(true);
  expect(near(1.6)).toBe(true);
  expect(near(-1.6)).toBe(true);
  expect(near(3)).toBe(false);
});
