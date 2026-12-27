import * as THREE from 'three';
import { ORAKAI } from '/src/landmarks/seoul/orakai';
import { NAKWON } from '/src/landmarks/seoul/nakwon';
import { TAPGOL } from '/src/landmarks/seoul/tapgol';
const MADE = ['ashlar','stone','concrete','brick','roof tile','slate','paint','steel','copper','gold','glass','wood','grass'];
const lin = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
type Bag = Map<string, { p: number[]; n: number[]; c: number[]; uv?: number[]; png?: Uint8Array }>;
/** Lettering becomes an opaque picture of the board or wall behind it, so it needs no see-through edges. */
async function picture(m: any, back: string) {
  const from = m.map.image as HTMLCanvasElement, c = document.createElement('canvas'), k = Math.min(1, 1024 / from.width);
  c.width = Math.round(from.width * k); c.height = Math.round(from.height * k);
  const g = c.getContext('2d')!; g.drawImage(from, 0, 0, c.width, c.height);
  if (back === '#ece') return c;
  if (!m.emissiveMap && m.alphaTest) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#' + m.color.getHexString(); g.fillRect(0, 0, c.width, c.height); }
  g.globalCompositeOperation = 'destination-over'; g.fillStyle = back; g.fillRect(0, 0, c.width, c.height);
  return c;
}
export function kindOf(m: any): string {
  if (m.isShaderMaterial) return 'skip';
  if (m.emissiveIntensity !== undefined && m.emissive?.getHex() && m.vertexColors) return 'lamp';
  const s = { uniforms: {} as any, vertexShader: '', fragmentShader: '' };
  try { m.onBeforeCompile?.(s, null); } catch {}
  if (s.uniforms.uWhat) return MADE[s.uniforms.uWhat.value];
  return m.metalness > 0.6 ? 'metal' : m.transparent ? 'glass' : 'plain';
}
function put(b: Bag, k: string, q: THREE.Vector3[], n: THREE.Vector3[], c: number[][]) {
  if (!b.has(k)) b.set(k, { p: [], n: [], c: [] });
  const o = b.get(k)!; for (let i = 0; i < 3; i++) { o.p.push(...q[i].toArray()); o.n.push(...n[i].toArray()); o.c.push(...c[i], 1); }
}
export async function bagOf(root: THREE.Object3D) {
  root.updateMatrixWorld(true); const b: Bag = new Map(), skipped: string[] = [];
  const all: any[] = []; root.traverse(o => all.push(o));
  for (const o of all) {
    if (!o.isMesh || !o.geometry?.attributes.position) continue;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes, m = Array.isArray(o.material) ? o.material[0] : o.material;
    const kind = a.grid && a.info && a.tint ? 'facade' : kindOf(m); if (kind === 'skip') { skipped.push(o.name || m.type); continue; }
    // OpenCities plants its own trees, and its glass is not see-through: the case would hide the pagoda.
    if (o.isInstancedMesh || kind === 'wood' || (m.transparent && m.opacity < .5)) { skipped.push(kind); continue; }
    if (!a.normal) g.computeVertexNormals();
    const mats: THREE.Matrix4[] = [];
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const t = new THREE.Matrix4(); o.getMatrixAt(i, t); mats.push(t.premultiply(o.matrixWorld)); } else mats.push(o.matrixWorld);
    for (const M of mats) {
      const N = new THREE.Matrix3().getNormalMatrix(M), v = (i: number) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(M), nn = (i: number) => new THREE.Vector3().fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize();
      if (kind === 'facade') {
        // Six corners a wall: a b e, a e d. The game's shader draws the windows, so give them a shape here.
        for (let i = 0; i < a.position.count; i += 6) {
          const A = v(i), B = v(i + 1), E = v(i + 2), D = v(i + 5), n = nn(i), t = [0, 1, 2].map((k) => lin(a.tint.array[i * 4 + k])), style = Math.round(a.tint.array[i * 4 + 3] * 255 / 16);
          const bays = Math.round(a.grid.array[(i + 1) * 2]), v0 = a.grid.array[i * 2 + 1], floors = Math.round(a.grid.array[(i + 2) * 2 + 1] - v0);
          const mat = style === 1 || style === 10 ? 'brick' : style === 3 ? 'metal' : 'stone';
          put(b, mat, [A, B, E], [n, n, n], [t, t, t]); put(b, mat, [A, E, D], [n, n, n], [t, t, t]);
          const at = (u: number, w: number) => A.clone().lerp(B, u).lerp(D.clone().lerp(E, u), w).addScaledVector(n, 0.05);
          const shop = a.info.array[i * 4 + 2] >= 1;
          const [mx, y0, y1] = shop ? [0.05, 0.03, 0.82] : style === 3 ? [0.04, 0.12, 0.98] : style === 4 ? [0, 0.35, 0.85] : [0.26, 0.24, 0.84], g_ = [0.045, 0.06, 0.075];
          for (let x = 0; x < bays; x++) for (let y = 0; y < floors; y++) {
            const q = [at((x + mx) / bays, (y + y0) / floors), at((x + 1 - mx) / bays, (y + y0) / floors), at((x + 1 - mx) / bays, (y + y1) / floors), at((x + mx) / bays, (y + y1) / floors)];
            put(b, 'glass', [q[0], q[1], q[2]], [n, n, n], [g_, g_, g_]); put(b, 'glass', [q[0], q[2], q[3]], [n, n, n], [g_, g_, g_]);
          }
        }
        continue;
      }
      if (m.map) {
        const c = await picture(m, m.emissiveMap ? '#254746' : m.alphaTest ? '#d8d2c2' : '#2d201b'), key = `${m.emissiveMap ? 'lamp ' : ''}sign ${b.size}`;
        const png = new Uint8Array(await (await new Promise<Blob>(r => c.toBlob(x => r(x!), 'image/png'))).arrayBuffer());
        const w = [1, 1, 1], uv: number[] = [];
        for (let i = 0; i + 2 < a.position.count; i += 3) { put(b, key, [v(i), v(i + 1), v(i + 2)], [nn(i), nn(i + 1), nn(i + 2)], [w, w, w]); for (let k = i; k < i + 3; k++) uv.push(a.uv.getX(k), 1 - a.uv.getY(k)); }
        Object.assign(b.get(key)!, { uv, png }); continue;
      }
      const c = a.color, base = m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], col = (i: number) => c && m.vertexColors ? [0, 1, 2].map((k) => c.array[i * c.itemSize + k] * base[k]) : base;
      for (let i = 0; i + 2 < a.position.count; i += 3) put(b, kind, [v(i), v(i + 1), v(i + 2)], [nn(i), nn(i + 1), nn(i + 2)], [col(i), col(i + 1), col(i + 2)]);
    }
  }
  return { b, skipped };
}
export function glbOf(b: Bag) {
  const g: any = { asset: { version: '2.0', generator: 'Jetpack City landmark to glb', copyright: 'MIT License, Copyright (c) 2026 dannomayernotabot' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [] }], materials: [], accessors: [], bufferViews: [], buffers: [] };
  const bins: Uint8Array[] = []; let at = 0;
  const view = (u: Uint8Array) => { const pad = new Uint8Array(Math.ceil(u.length / 4) * 4); pad.set(u); g.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: u.length }); at += pad.length; bins.push(pad); return g.bufferViews.length - 1; };
  const add = (l: number[], n: number, box = false) => {
    const f = new Float32Array(l), e: any = { bufferView: view(new Uint8Array(f.buffer)), componentType: 5126, count: f.length / n, type: 'VEC' + n };
    if (box) { e.min = [Infinity, Infinity, Infinity]; e.max = [-Infinity, -Infinity, -Infinity]; f.forEach((x, i) => { e.min[i % 3] = Math.min(e.min[i % 3], x); e.max[i % 3] = Math.max(e.max[i % 3], x); }); }
    return g.accessors.push(e) - 1; };
  for (const [name, o] of b) {
    const pbr: any = { metallicFactor: 0, roughnessFactor: 0.8 }, mat: any = { name, doubleSided: true, pbrMetallicRoughness: pbr }, attributes: any = { POSITION: add(o.p, 3, true), NORMAL: add(o.n, 3), COLOR_0: add(o.c, 4) };
    if (name.includes('lamp')) mat.emissiveFactor = [1, .85, .6];
    if (o.png) {
      attributes.TEXCOORD_0 = add(o.uv!, 2);
      (g.images ??= []).push({ mimeType: 'image/png', bufferView: view(o.png) }); (g.textures ??= []).push({ source: g.images.length - 1 });
      pbr.baseColorTexture = { index: g.textures.length - 1 };
      if (mat.emissiveFactor) { mat.emissiveFactor = [1, 1, 1]; mat.emissiveTexture = { index: g.textures.length - 1 }; }
    }
    g.materials.push(mat); g.meshes[0].primitives.push({ attributes, material: g.materials.length - 1 });
  }
  g.buffers.push({ byteLength: at });
  const j = new TextEncoder().encode(JSON.stringify(g)), long = Math.ceil(j.length / 4) * 4, out = new Uint8Array(28 + long + at), d = new DataView(out.buffer);
  out.fill(32, 20, 20 + long); out.set(j, 20);
  [0x46546c67, 2, out.length, long, 0x4e4f534a].forEach((v, i) => d.setUint32(i * 4, v, true));
  d.setUint32(20 + long, at, true); d.setUint32(24 + long, 0x004e4942, true);
  let k = 28 + long; for (const u of bins) { out.set(u, k); k += u.length; }
  return out;
}
(window as any).run = async () => {
  const rows: any[] = [];
  for (const [slug, m] of [['orakai-insadong-suites', ORAKAI[0]], ['nakwon-arcade', NAKWON[0]], ['tapgol-park', TAPGOL[0]]] as const) {
    const { b, skipped } = await bagOf(m.build() as THREE.Object3D), file = glbOf(b);
    let low = Infinity, high = -Infinity; const ends = [Infinity, -Infinity, Infinity, -Infinity];
    for (const o of b.values()) for (let i = 0; i < o.p.length; i += 3) { low = Math.min(low, o.p[i + 1]); high = Math.max(high, o.p[i + 1]); ends[0] = Math.min(ends[0], o.p[i]); ends[1] = Math.max(ends[1], o.p[i]); ends[2] = Math.min(ends[2], o.p[i + 2]); ends[3] = Math.max(ends[3], o.p[i + 2]); }
    let text = ''; for (let i = 0; i < file.length; i += 32768) text += String.fromCharCode(...file.subarray(i, i + 32768));
    rows.push({ slug, name: m.name, lat: m.lat, lon: m.lon, look: m.look, low, high, ends, tris: [...b.values()].reduce((s, o) => s + o.p.length / 9, 0), kinds: [...b.keys()], skipped, data: btoa(text) });
  }
  return rows;
};
