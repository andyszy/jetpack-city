import * as THREE from 'three';
import { clamp, hash, toLocal } from '../shared/geo';
import type { World } from '../world';
import { Many } from './many';
import { world as weather } from './materials';
import { box, dye, join, rod } from './models';
import { once } from './pack';
import { Act, type Crowd, dress, type Dress, FADE } from './people';
import { type Doing, TURN } from './poses';
import { type Streets, yawTo } from './streets';
import type { Me } from './walkers';
import { bit } from './wear';

type Row = [lat: number, lon: number, radius: number, on: string, when: string, many: string];
const places = once(async () => (await import('../sitting.json')).default as Row[]);
interface Place { x: number; z: number; radius: number; on: string; when: string; many: string }
type Kind = 'grass' | 'step' | 'ledge' | 'bench';
interface Site { x: number; y: number; z: number; yaw: number; bank: number; pitch: number }
interface Patch extends Omit<Site, 'pitch'> { seed: number; kind: Exclude<Kind, 'bench'>; room: number; distance: number }
interface Guest extends Site { act: Act; dress: Dress; more: number; pace: number; support?: 'both' | 'left' | 'none' }
interface Group { guests: Guest[]; rug?: Site; fade: number; stay: boolean; posts?: Float32Array }
const edgePoses = { step: ['step', 'stepTalk', 'stepBrace'], ledge: ['ledge', 'ledgeTalk', 'ledgeBrace'] } as const;

/** Every night in the game is a wet one. Nobody wants a wet lawn, but stone by the water stays popular where people go in the evening. */
export function chance(kind: Kind, place: Pick<Place, 'when' | 'many'> | undefined, night: boolean, wet: boolean, snow: boolean) {
  if (snow) return kind === 'bench' ? .015 : 0;
  const density = place ? place.many === 'crowd' ? .8 : place.many === 'some' ? .32 : .15 : kind === 'grass' ? .052 : .16;
  const time = night ? place?.when === 'evening' ? 1 : place?.when === 'both' ? .52 : .14 : place?.when === 'evening' ? .45 : 1;
  return density * time * (!wet ? 1 : place && kind !== 'grass' ? .75 : .12);
}

/** Fit the resting plane at the hips. The second rotation is about the already pitched axis. */
export function fit(land: World['land'], x: number, z: number, yaw: number): Site | undefined {
  const y = land(x, z), a = Math.sin(yaw), b = -Math.cos(yaw);
  const front = land(x + a, z + b) - y, back = y - land(x - a, z - b);
  const right = land(x - b, z + a) - y, left = y - land(x + b, z - a);
  const f = (front + back) / 2, r = (right + left) / 2;
  if (f * f + r * r > .364 ** 2 || Math.abs(front - back) > .05 || Math.abs(left - right) > .05) return;
  const pitch = Math.atan(f);
  return { x, y: y + .02, z, yaw, pitch, bank: Math.atan(r * Math.cos(pitch)) };
}

/** The reclining body extends about as far behind the hips as in front. */
export function keepClear(p: { x: number; z: number }, r: number, s: Pick<Site, 'x' | 'z' | 'yaw'>, doing: Doing) {
  const a = Math.sin(s.yaw), b = -Math.cos(s.yaw), dx = p.x - s.x, dz = p.z - s.z;
  const long = doing === 'lieBack' || doing === 'leanBack';
  const along = clamp(dx * a + dz * b, long ? doing === 'lieBack' ? -.64 : -.36 : 0, long ? .8 : .32);
  const x = dx - along * a, z = dz - along * b, d = Math.hypot(x, z), overlap = .34 + .7 * r - d;
  if (overlap <= 0) return 0;
  p.x += (d > .0001 ? x / d : -b) * overlap;
  p.z += (d > .0001 ? z / d : a) * overlap;
  return overlap;
}

/** Allow for the head and feet even when two reclining guests face opposite ways. */
function extent(s: Guest) {
  return s.act.doing === 'lieBack' || s.act.doing === 'leanBack' ? 1 : .4;
}

const cloth = [0xffeddf, 0xa4c5e7, 0xffbf94].map(c => new THREE.Color(c));
function picnic() {
  const parts = [dye(box(1.76, .013, 1.54), 0xe6ccb0)];
  for (const s of [-1, 1]) for (const x of [.69, .77]) parts.push(dye(box(.045, .014, 1.54, s * x), 0x9c4435));
  parts.push(dye(box(.32, .24, .16, -.23, .13, .04), 0x845335),
    dye(new THREE.TorusGeometry(.085, .014, 5, 12, Math.PI).translate(-.23, .25, .04), 0x462e23),
    dye(rod(.036, .044, .115, .18, .008, -.08), 0xf8e8cb), dye(rod(.046, .046, .013, .18, .123, -.08), 0x503930));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true });
  mat.onBeforeCompile = s => {
    s.vertexShader = `attribute vec3 fade; flat varying float vFade;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade.x;');
    s.fragmentShader = `flat varying float vFade;\n${s.fragmentShader}`.replace('#include <map_fragment>', FADE);
  };
  return new Many(join(parts), mat, 64, true, true, 'fade');
}

/** The map supplies clear places, never people. Only the few groups around the rider need clothes and animation. */
export class Sitting {
  private nearby: Place[] = [];
  private cancel?: () => void;
  private groups = new Map<number, Group>();
  private rugs?: Many;
  private previous?: { x: number; z: number; version: number; wet: number; night: number };
  count = 0;
  constructor(private streets: Streets, private crowd: Crowd, private chill: number, private most: number) {
    const w = streets.world;
    if (most && !w.region.snow) this.cancel = places(rows => {
      this.previous = undefined;
      for (const [lat, lon, radius, on, when, many] of rows) {
        const [x, z] = toLocal(w.origin, lat, lon);
        if (Math.hypot(x, z) < 31000) this.nearby.push({ x, z, radius, on, when, many });
      }
    });
  }
  close() { this.cancel?.(); }
  private place(x: number, z: number, kind: Kind) {
    return this.nearby.find(p => (x - p.x) ** 2 + (z - p.z) ** 2 < p.radius ** 2 &&
      (kind === 'bench' || (kind === 'grass' ? p.on === 'grass' : ['steps', 'edge', 'wall'].includes(p.on))));
  }
  share(x: number, z: number, kind: Kind, ordinary = 0) {
    const p = this.place(x, z, kind), night = weather.night.value > .5, wet = weather.wet.value > .8, snow = !!this.streets.world.region.snow;
    return Math.max(chance(kind, p, night, wet, snow), ordinary * (snow ? .03 : wet ? .07 : night ? .32 : 1));
  }
  private lawn(p: Patch) {
    const { x, z, seed } = p, w = this.streets.world, land = (x: number, z: number) => w.land(x, z);
    const h = (n: number) => hash(seed, n), roll = h(5), n = roll < .28 ? 1 : roll < .64 ? 2 : 3 + Math.floor(h(6) * 4);
    const dx = land(x - 2, z) - land(x + 2, z), dz = land(x, z - 2) - land(x, z + 2);
    const face = Math.hypot(dx, dz) > .12 ? yawTo(dx, dz) + (h(7) - .5) * .8 : h(8) * TURN;
    const rug = n > 1 && h(9) < .35 && !w.push({ x, z }, .9) ? fit(land, x, z, face) : undefined;
    const guests: Guest[] = [];
    for (let i = 0; i < n; i++) {
      const side = i ? 1 : -1, angle = face + i * TURN / n + .2 * (h(10 + i) - .5);
      const r = (n > 4 ? 1.31 : 1.12) + h(16 + i) * .15;
      const u = x + (n === 1 ? 0 : n === 2 ? side * .62 * Math.cos(face) : r * Math.sin(angle));
      const v = z + (n === 1 ? 0 : n === 2 ? side * .62 * Math.sin(face) : -r * Math.cos(angle));
      const f = h(24 + i);
      const yaw = n === 1 ? face : n === 2 ? face - side * (f < .3 && !rug ? .1 : .25 + h(22) * .6) : angle + Math.PI;
      const pos = fit(land, u, v, yaw);
      if (!pos || w.rise(u, v) || w.push({ x: u, z: v }, .8)) return;
      let doing: Doing = n <= 2 && !rug && f < .14 ? 'lieBack' : n <= 2 && !rug && f < .3 ? 'leanBack'
        : n > 1 && i === 0 ? 'lawnTalk' : f < .37 ? 'crossLegged' : f < .68 ? 'kneesUp' : f < .88 ? 'lawnCup' : 'lawnPhone';
      // In a circle the first guest alone talks, so the last also differs from the first.
      if (i && guests[i - 1].act.doing === doing) doing = doing === 'kneesUp' ? 'crossLegged' : 'kneesUp';
      guests.push(this.guest(pos, seed, i, doing));
    }
    return { guests, rug };
  }
  private edge(p: Patch) {
    const w = this.streets.world, guests: Guest[] = [], { x, z, yaw, bank, seed, kind } = p;
    const n = Math.min(Math.floor(p.room - .4), 1 + Math.floor(hash(seed, 7) * 3));
    const poses = edgePoses[kind === 'step' ? 'step' : 'ledge'], first = Math.floor(hash(seed, 9) * poses.length);
    const stride = hash(seed, 10) < .5 ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const d = (i - (n - 1) / 2) * (.91 + hash(seed, 8) * .12), u = x + Math.cos(yaw) * d, v = z + Math.sin(yaw) * d;
      const y = kind === 'step' ? w.land(u, v) : p.y + d * Math.tan(bank);
      if (kind === 'step') {
        const below = w.land(u + .46 * Math.sin(yaw), v - .46 * Math.cos(yaw));
        if (Math.abs(p.y - y) > .05 || Math.abs(y - below - 1 / 6) > .025) return;
      } else if (w.rise(u, v) || w.push({ x: u, z: v }, .36)) return;
      guests.push(this.guest({ x: u, y, z: v, yaw: yaw - .13 * Math.sign(d), pitch: 0, bank }, seed, i, poses[(first + i * stride) % poses.length]));
    }
    return { guests };
  }
  private guest(pos: Site, seed: number, i: number, doing: Doing): Guest {
    const h = (j: number) => hash(seed, 40 + i, j), cast = this.crowd.cast;
    const who = (Math.floor(hash(seed, 32) * cast.length) + i * 5) % cast.length;
    const clothes = dress(h(1), cast[who], who, this.chill);
    clothes.kit &= ~(bit('pack') | bit('purse'));
    if (doing.startsWith('step')) clothes.size = 1;
    const more = doing === 'lawnCup' ? bit('cup') : doing === 'lawnPhone' ? bit('phone') : 0;
    const support = !(pos.pitch || pos.bank) || doing === 'lieBack' ? undefined
      : doing === 'lawnTalk' || doing === 'stepTalk' || doing === 'ledgeTalk' ? 'none' : more ? 'left' : 'both';
    return { ...pos, act: new Act(h(2), doing), dress: clothes, more, support, pace: .85 + h(3) * .3 };
  }
  private crowded(guests: Guest[], replacing?: Group) {
    // Include groups still fading out. Only new or rebuilt sites need this check.
    for (const g of this.groups.values()) if (g !== replacing) {
      for (const a of guests) for (const b of g.guests) {
        if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 < (1 + extent(a) + extent(b)) ** 2) return true;
      }
    }
    return false;
  }
  /** Called with the street census, not per frame. A little hysteresis keeps neighbours together at the limit. */
  find(x: number, z: number) {
    const w = this.streets.world, last = this.previous, wet = weather.wet.value, night = weather.night.value;
    if (!this.most || !this.crowd.cast.length || w.region.snow) return;
    if (last && last.version === w.version && last.night === night && last.wet === wet && Math.hypot(x - last.x, z - last.z) < 3) return;
    this.previous = { x, z, version: w.version, wet, night };
    const list: Patch[] = [], reach = this.most < 100 ? 66 : 115;
    const add = (kind: Patch['kind'], seed: number, u: number, v: number, y = 0, yaw = 0, room = 0, bank = 0) => {
      const d = (x - u) ** 2 + (z - v) ** 2;
      if (d > reach ** 2) return;
      const chance = this.share(u, v, kind), roll = hash(seed, 4);
      if (roll > chance) {
        // Some prefer the shade. Reuse the collision grid, including trees delivered late.
        if (kind !== 'grass' || roll > chance * 1.6) return;
        const tile = w.tile(u, v), a = tile?.data.posts;
        if (!a || !tile?.posts.get(u, v).some(i => a[i + 3] >= 5 && (a[i] - u) ** 2 + (a[i + 1] - v) ** 2 < 16)) return;
      }
      const distance = Math.sqrt(d) - (this.groups.has(seed) ? 5 : 0);
      list.push({ x: u, z: v, y, yaw, room, bank, kind, distance, seed });
    };
    for (const { data: t } of this.streets.world.around(x, z, reach)) {
      const a = t.lawns, b = t.ledges;
      if (a) for (let i = 0; i < a.length; i += 3) add('grass', a[i + 2], t.x + a[i], t.z + a[i + 1]);
      if (b) for (let i = 0; i < b.length; i += 6) add('ledge', -1 - Math.floor(1e8 * hash(t.tx, t.ty, i)), t.x + b[i], t.z + b[i + 2], b[i + 1], b[i + 3], b[i + 4], b[i + 5]);
    }
    for (const p of this.streets.banks) {
      const a = p.road.pts, b = p.bank!;
      for (let i = 2, next = 3; i + 2 < p.s.length; i++) {
        if (p.s[i] < next) continue;
        const k = 4 * i, tread = b[k + 3];
        if (!tread || !b[k - 5] || !b[k + 11]) continue;
        const seed = 1e7 + Math.floor(1e8 * hash(p.seed ?? 0, i));
        next = p.s[i] + 3.6 + 2 * hash(seed, 3);
        if (Math.abs(x - a[3 * i]) > reach + 6 || Math.abs(z - a[3 * i + 2]) > reach + 6) continue;
        const q = this.streets.at(p, p.s[i], tread / 2 - .2, true);
        add('step', seed, q.x, q.z, q.y, yawTo(b[k], b[k + 1]), 3.5);
      }
    }
    list.sort((a, b) => a.distance - b.distance);
    for (const g of this.groups.values()) g.stay = false;
    const limit = Math.floor(this.most * .58);
    let room = limit;
    for (const p of list) {
      if (!room) break;
      let group = this.groups.get(p.seed);
      if (group && group.guests.length > room) continue;
      // A rebuilt tile or a late tree survey replaces the post array. Fit again without restarting the pose.
      const posts = w.tile(p.x, p.z)?.data.posts;
      if (!group || group.posts !== posts) {
        const made = p.kind === 'grass' ? this.lawn(p) : this.edge(p);
        if (!made?.guests.length || made.guests.length > room || (!group && made.guests.some(s => Math.hypot(s.x - x, s.z - z) < 1.25))) continue;
        if (this.crowded(made.guests, group)) continue;
        if (group) for (const [i, s] of made.guests.entries()) s.act.t = group.guests[i]?.act.t ?? s.act.t;
        group = { ...made, posts, fade: group?.fade ?? 1, stay: true };
        this.groups.set(p.seed, group);
      }
      group.stay = true;
      room = Math.max(0, room - group.guests.length);
    }
    this.count = limit - room;
  }
  show(dt: number, me: Me) {
    if (this.rugs) this.rugs.n = 0;
    for (const [seed, g] of this.groups) {
      g.fade = clamp(g.fade + (g.stay ? -dt : dt) * 1.5, 0, 1);
      if (!g.stay && g.fade === 1) { this.groups.delete(seed); continue; }
      for (const s of g.guests) {
        s.act.step(dt * s.pace, 0);
        this.crowd.put(s.dress, s.act, s.x, s.y, s.z, s.yaw, Math.hypot(s.x - me.x, s.z - me.z), 0, s.more, s.pitch, s.bank, undefined, 0, g.fade, s.support);
      }
      const r = g.rug;
      if (r && this.crowd.sees(r.x, r.y, r.z, 2)) {
        if (!this.rugs) {
          this.rugs = picnic(); this.crowd.props.set('picnic', this.rugs); this.crowd.group.add(this.rugs.mesh);
        }
        const i = this.rugs.add(r.x, r.y + .01, r.z, r.yaw, r.pitch, 1, r.bank);
        if (i >= 0) { this.rugs.tint(i, cloth[seed % cloth.length]); this.rugs.own!.setX(i, g.fade); }
      }
    }
    this.rugs?.done();
  }
  push(p: { x: number; z: number }, r: number, y: number) {
    let hit = 0;
    for (const g of this.groups.values()) if (g.fade < .5) for (const s of g.guests) {
      if (Math.abs(s.x - p.x) < 2 && Math.abs(s.z - p.z) < 2 && Math.abs(s.y - y) < 1.1) hit = Math.max(hit, keepClear(p, r, s, s.act.doing));
    }
    return hit;
  }
}
