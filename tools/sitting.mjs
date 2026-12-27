// OpenStreetMap contributors, ODbL. Run one copy from the repository root.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { distance } from '../src/shared/geo.ts';

const cache = 'city-pictures/sitting-cache';
// This public Overpass instance serves a separate OSM extract per continent.
const regions = [
  ['', 'at ba be bg ch cz de dk ee es fi fr gb gr hr hu ie is it lt lu lv mc mt nl no pl pt ro rs ru se si sk ua'],
  ['-na', 'us ca mx'], ['-ca', 'cu cr pa pr'], ['-sa', 'pe co ec uy cl bo br ar'], ['-oc', 'au nz'],
  ['-af', 'ma tn eg et rw tz za na ke ng'], ['-as', 'ge am az tr lb jo qa ae sa ir uz kz pk in np bd lk vn kh th my id ph cn mo kr jp hk il sg tw'],
];
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const point = ([lat, lon]) => ({ lat, lon });
const request = data => `[out:json][timeout:25];(${data});out tags bb;`;
const labels = ['name', 'name:en'], other = ['alt_name', 'official_name', 'short_name', 'loc_name'];
export function query({ center: [lat, lon], country, osm, place, near, on, when, many, source }, alternate = false) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) throw Error('Invalid city centre');
  if (!['grass', 'edge', 'steps', 'sand', 'benches', 'paving', 'wall'].includes(on) ||
    !['afternoon', 'evening', 'both'].includes(when) || !['few', 'some', 'crowd'].includes(many) || !source) throw Error(`Check ${place}`);
  const [main, ...aliases] = osm.split(/ \/ | \(|\)/);
  const names = [main, ...aliases, place.split(',')[0]];
  const part = near.match(/\(([^)]+)\)/)?.[1] ?? near.split(/(?:near|by|below|beside) (?:the )?/).at(-1).split(/,| and | facing | along /)[0];
  const details = [near.includes('Gwangtong Bridge') ? '광통교' : '', /^\p{Lu}.*\s+\p{Lu}/u.test(part) ? part : '', ...aliases].filter(Boolean);
  const terms = [...new Set([...names, ...details].filter(Boolean))];
  const clauses = terms.flatMap(name => (alternate ? other : labels).map(key =>
    `nwr(around:30000,${lat},${lon})["${key}"=${JSON.stringify(name)}];`));
  const data = clauses.join('');
  const key = createHash('sha256').update(request(data)).digest('hex');
  const region = regions.find(([, codes]) => codes.split(' ').includes(country))?.[0] ?? 'world';
  return { main, names, details, terms, data, region, path: `${cache}/${key}.json` };
}
let next = 0;
async function search(batch) {
  const data = request(batch.map(q => q.data).join(''));
  const region = batch[0].region;
  const api = region === 'world' ? 'overpass-api.de/api' : `ovp.dresel.systems/api${region}`;
  for (let attempt = 0; ; attempt++) {
    await sleep(Math.max(0, next - Date.now()));
    next = Date.now() + 5000;
    try {
      const res = await fetch(`https://${api}/interpreter`, {
        method: 'POST', body: new URLSearchParams({ data }),
        headers: { 'User-Agent': 'JetpackCity-Sitting/1.0' }, signal: AbortSignal.timeout(55000),
      });
      if (!res.ok) {
        if (res.status === 403) throw new RangeError('Overpass refused request');
        if (res.status === 429) next = Date.now() + Math.max(60, Number(res.headers.get('retry-after')) || 0) * 1000;
        throw Error(`Overpass ${res.status}`);
      }
      const { elements, remark } = await res.json();
      if (remark) throw Error(remark);
      for (const q of batch) writeFileSync(q.path, JSON.stringify(elements.filter(h => named(h, q.terms))));
      return;
    } catch (e) {
      if (e instanceof RangeError || attempt === 6) throw e;
      console.warn(batch[0].main, e.message, e.cause?.code ?? '');
      await sleep(Math.min(90000, 5000 * 2 ** attempt));
    }
  }
}

function middle({ lat, lon, bounds: b }) {
  return b ? { lat: (b.minlat + b.maxlat) / 2, lon: (b.minlon + b.maxlon) / 2 } : { lat, lon };
}
const named = (h, names) => [...labels, ...other].some(k => names.includes(h.tags[k]));
export function locate(row, hits) {
  const { center, near, on, when, many } = row, town = point(center), { main, names, details } = query(row);
  hits = hits.filter(h => distance(town, middle(h)) <= 30000 && !h.tags.shop && !h.tags.office && !h.tags.railway &&
    h.tags.highway !== 'bus_stop' && !h.tags.public_transport && !h.tags.tunnel);
  const byTown = (a, b) => distance(town, middle(a)) - distance(town, middle(b));
  const places = hits.filter(h => named(h, names)).sort(byTown);
  const area = h => ['park', 'garden', 'nature_reserve'].includes(h.tags.leisure) || h.tags.landuse === 'grass';
  const parts = hits.filter(h => named(h, details));
  const beside = (h, p) => {
    const b = h.bounds, { lat, lon } = middle(p);
    return h !== p && b && lat >= b.minlat - .0006 && lat <= b.maxlat + .0006 && lon >= b.minlon - .0008 && lon <= b.maxlon + .0008;
  };
  const hit = places.find(h => named(h, [main]) && area(h))
    ?? places.find(h => named(h, [main]) && h.tags.waterway && parts.some(p => beside(h, p)))
    ?? places.find(h => named(h, [main]) && (h.tags.leisure || h.tags.waterway || h.tags.natural || h.tags.landuse))
    ?? places.find(h => named(h, [main])) ?? places[0];
  if (!hit) return;
  const b = hit.bounds, p = middle(hit);
  let radius = 95;
  if (b) {
    const { minlat: s, maxlat: n, minlon: w, maxlon: e } = b;
    radius = Math.round(Math.min(480, Math.max(85, distance(point([s, w]), point([n, e])) * .46)));
    const inner = parts.find(p => beside(hit, p));
    if (inner) { Object.assign(p, middle(inner)); radius = Math.min(250, radius); }
    else {
      // A corner or side, inset from the bounding streets.
      if (/^south/.test(near)) p.lat = s + .2 * (n - s);
      if (/^north/.test(near)) p.lat = n - .2 * (n - s);
      if (/^(?:south-|north-)?west/.test(near)) p.lon = w + .2 * (e - w);
      if (/^(?:south-|north-)?east/.test(near)) p.lon = e - .2 * (e - w);
    }
  }
  if (distance(town, p) <= 30000) return [+p.lat.toFixed(5), +p.lon.toFixed(5), radius, on, when, many];
}

if (import.meta.main) {
  mkdirSync(cache, { recursive: true });
  const rows = read('cities/sitting-places.json'), spots = [];
  const resolved = new Map();
  for (const alternate of [false, true]) {
    const missing = rows.filter(r => !resolved.has(r)).map(r => query(r, alternate)).filter(q => !existsSync(q.path));
    for (const batch of Object.values(Object.groupBy(missing, q => q.region))) {
      while (batch.length) {
        console.log(batch[0].region || 'Europe', batch.length, 'to look up');
        await search(batch.splice(0, alternate ? 2 : 5));
      }
    }
    for (const row of rows) if (!resolved.has(row)) {
      const hits = read(query(row).path);
      if (alternate) hits.push(...read(query(row, true).path));
      const found = locate(row, hits);
      if (found) resolved.set(row, found);
    }
  }
  for (const row of rows) {
    const found = resolved.get(row);
    if (found) spots.push(found);
    else console.log('Skipped', row.place);
  }
  writeFileSync('src/sitting.json', `[\n${spots.map(r => JSON.stringify(r)).join(',\n')}\n]\n`);
  console.log(`${spots.length}/${rows.length} places`);
}
