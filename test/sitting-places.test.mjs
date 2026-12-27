import { expect, it } from 'vitest';
import { locate, query } from '../tools/sitting.mjs';

const row = { center: [40, -75], country: 'us', osm: 'Main Park', place: 'Main Park', near: 'Rose Meadow',
  on: 'grass', when: 'both', many: 'crowd', source: 'https://example.org/parks' };
const park = { bounds: { minlat: 40, maxlat: 40.01, minlon: -75, maxlon: -74.99 }, tags: { name: row.osm, leisure: 'park' } };

it('anchors compact rows to a named lawn within the park or its described corner', () => {
  const meadow = { lat: 40.007, lon: -74.994, tags: { name: row.near } };
  expect(locate(row, [{ ...meadow, lat: 40.2 }, park, meadow])).toEqual([40.007, -74.994, 250, 'grass', 'both', 'crowd']);
  expect(locate({ ...row, near: 'south-west slope' }, [park]).slice(0, 2)).toEqual([40.002, -74.998]);
});

it('requires a matching parent within 30 km, not just a landmark or a namesake shop', () => {
  const point = { lat: 40, lon: -75, tags: { name: row.osm } };
  expect(locate(row, [{ ...point, lat: 40.28 }, { ...point, tags: { name: row.near } },
    { ...point, tags: { name: row.osm, shop: 'books' } }])).toBeUndefined();
});

it('quotes map names as Overpass strings and never sends sources', () => {
  const osm = 'A"];out;("B\\C';
  const { data } = query({ ...row, osm });
  expect(data).toContain(`["name"=${JSON.stringify(osm)}]`);
  expect(data).not.toContain(row.source);
});
