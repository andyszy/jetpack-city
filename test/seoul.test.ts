import { expect, it } from 'vitest';
import { clearingsOf } from '../src/landmarks';
import book from '../src/landmarks/seoul/book.json';
import { NAKWON, ORAKAI, TAPGOL } from '../src/landmarks/seoul';
import { originAt, toLocal } from '../src/shared/geo';
// @ts-expect-error plain JavaScript
import { entry } from '../tools/book-rules.mjs';

const origin = originAt(37.5725, 126.988), list = [ORAKAI, NAKWON, TAPGOL].flat().map(mark => {
  const [x, z] = toLocal(origin, mark.lat, mark.lon);
  return { mark, x, z };
});

it('uses only the words a book of fronts knows, and leaves the modelled buildings alone', () => {
  const clear = clearingsOf(list);
  for (const e of book) {
    entry(e, (at: number[]) => at.length === 2, (ok: unknown, why: string) => expect(ok, why).toBeTruthy());
    const [x, z] = toLocal(origin, e.at[0], e.at[1]);
    expect(clear.every(([u, v, r]) => Math.hypot(x - u, z - v) > r), `${e.at}`).toBe(true);
  }
});

it('clears the arcade, which the map draws down to the road', () => {
  const clear = clearingsOf(list);
  // The middles of the podium and of the apartments, as the map gives them.
  for (const [x, z] of [[1.4, -31], [-6.6, -38.5]]) expect(clear.some(([u, v, r]) => Math.hypot(x - u, z - v) < r)).toBe(true);
});
