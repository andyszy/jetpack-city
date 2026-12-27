import * as THREE from 'three';
import { SCOOT } from '../manner';
import { Bench, both, skin, spin, tube } from './bicycle';
import { LEATHER, METAL, PAINTED, RUBBER } from './materials';
import { bar, box } from './models';

// The electric kick scooter that is seen from behind, in the way of those for hire in many cities: a low white deck, a wedge that holds the
// battery, a green neck and a dark bar that sweeps back. An original shape without any name on it. x to the right, y up from the street, z to the back.

type V = [number, number, number];
const RED = 10, WHITE = 11, SHINE = 12;
/** Where everything is that the rider touches or that turns. */
export const KICK = {
  ...SCOOT,
  /** Radius of each wheel. The front one is larger. */ back: 0.127, fore: 0.15,
  /** Top of the mat. */ deck: 0.152, /** The rear light on the mudguard: height, and how far back. */ tail: [0.262, 0.6] as [number, number],
  steer: new THREE.Vector3(0, 0.5, -0.425), axis: new THREE.Vector3(0, 0.98, 0.199).normalize(),
  /** The middle of a grip and the way along it to its end, for the right hand. */ grip: new THREE.Vector3(0.262, 1.098, -0.262), along: new THREE.Vector3(0.88, -0.05, 0.47).normalize(),
};
const { rear: ZR, front: ZF, back: RB, fore: RF, steer: S, axis: U } = KICK;
const PAINT = 0xe9ebe8, GREEN = 0x1fc23a, BLACK = 0x121315, DARK = 0x24272a, STEEL = 0x8d9296;
const axisAt = (y: number, ahead = 0): V => { const t = (y - S.y) / U.y; return [0, y + ahead * U.z, S.z + U.z * t - ahead * U.y]; };

/** A flat outline seen from the side, as thick as it is wide, with soft edges. Points: how far back, how high. */
function slab(points: [number, number][], wide: number, soft: number): THREE.BufferGeometry {
  const s = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  // The outline lies in x and y and grows along z. Turned about the y axis, its x runs to the back.
  return new THREE.ExtrudeGeometry(s, { depth: wide - 2 * soft, bevelThickness: soft, bevelSize: soft, bevelOffset: -soft, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, soft - wide / 2).rotateY(-Math.PI / 2);
}
/** A strip around the rear wheel, as wide as the wheel is, closed at the sides. Angles start at the front and go up and over to the back. */
function hood(): THREE.BufferGeometry {
  const p: number[] = [], idx: number[] = [], n = 26, prof: [number, number][] = [[-1, -0.05], [-1, -0.006], [-0.72, 0.007], [0, 0.011], [0.72, 0.007], [1, -0.006], [1, -0.05]], m = prof.length;
  for (let i = 0; i <= n; i++) { const a = 0.25 + (2.75 * i) / n; for (const [x, up] of prof) { const q = RB + 0.024 + up; p.push(x * 0.046, RB + Math.sin(a) * q, ZR - Math.cos(a) * q); } }
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  // Both sides are drawn with the same points, so the way out is worked out here.
  const out = new Float32Array(p.length), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { const a = 0.25 + (2.75 * i) / n; prof.forEach(([x], j) => { const side = Math.abs(x) === 1 ? Math.sign(x) * (j === 0 || j === m - 1 ? 1 : 0.6) : x * 0.2, up = Math.sqrt(1 - side * side); v.set(side, Math.sin(a) * up, -Math.cos(a) * up).toArray(out, (i * m + j) * 3); }); }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return g;
}

function frame(): THREE.BufferGeometry {
  const b = new Bench();
  // The deck: a low tray with a rough mat, and a wedge with the battery that carries the neck.
  b.add(slab([[-0.27, 0.088], [-0.2, 0.074], [0.34, 0.074], [0.4, 0.1], [0.4, 0.142], [-0.24, 0.142]], 0.172, 0.012), PAINTED, PAINT);
  b.add(slab([[-0.2, 0.138], [0.335, 0.138], [0.335, KICK.deck], [-0.2, KICK.deck]], 0.146, 0.004), RUBBER, BLACK);
  for (let i = 0; i < 17; i++) b.add(box(0.124, 0.0016, 0.007, 0, KICK.deck, -0.165 + i * 0.03), RUBBER, 0x2b2d30);
  b.add(slab([[-0.17, 0.13], [-0.375, 0.5], [-0.465, 0.5], [-0.462, 0.4], [-0.405, 0.31], [-0.32, 0.105], [-0.27, 0.078], [-0.18, 0.08]], 0.084, 0.014), PAINTED, PAINT);
  // The lid of the battery on the slope towards the rider, and a grey seam along both sides.
  b.add(box(0.05, 0.25, 0.014).rotateX(-0.506).translate(0, 0.318, -0.268), RUBBER, 0x9aa09f); b.add(box(0.026, 0.03, 0.016).rotateX(-0.506).translate(0, 0.4, -0.309), RUBBER, DARK);
  both((s) => { b.add(bar([0.0425 * s, 0.17, -0.245], [0.0425 * s, 0.44, -0.4], 0.0035, 0.0035, 6), RUBBER, 0xaab0ae); b.add(box(0.003, 0.016, 0.22, 0.0866 * s, 0.108, 0.08), SHINE, 0xc9cfca); b.add(new THREE.SphereGeometry(0.014, 12, 8).scale(0.5, 1.25, 1).translate(0.043 * s, 0.468, -0.425), SHINE, 0xe07a12); });
  // The arms to the rear axle, the mudguard, its stay, the lamp and a reflector.
  both((s) => { b.add(slab([[0.33, 0.082], [0.385, 0.076], [0.5, 0.108], [0.5, 0.146], [0.38, 0.14]], 0.014, 0.003).translate(0.056 * s, 0, 0), PAINTED, PAINT); b.add(bar([0.047 * s, RB, ZR], [0.068 * s, RB, ZR], 0.013, 0.013, 12), METAL, STEEL); });
  b.add(hood(), RUBBER, BLACK);
  b.add(box(0.05, 0.022, 0.016).rotateX(-0.75).translate(0, KICK.tail[0] - 0.02, KICK.tail[1] - 0.012), RUBBER, BLACK); b.add(box(0.042, 0.015, 0.006).rotateX(-0.6).translate(0, KICK.tail[0] - 0.02, KICK.tail[1]), RED, 0xff2a18);
  b.add(box(0.04, 0.024, 0.005).rotateX(0.12).translate(0, 0.165, ZR + RB + 0.034), SHINE, 0x9c1712);
  // The stand with two legs, folded up under the deck.
  both((s) => b.add(bar([0.045 * s, 0.07, -0.13], [0.066 * s, 0.066, 0.07], 0.008, 0.007, 8), METAL, DARK)); b.add(bar([-0.05, 0.072, -0.13], [0.05, 0.072, -0.13], 0.009, 0.009, 8), METAL, DARK);
  return b.done();
}

function steering(): THREE.BufferGeometry {
  const b = new Bench(), at = (y: number, x: number, ahead = 0): V => { const q = axisAt(y, ahead); return [x, q[1], q[2]]; };
  // The fork with its springs: a white crown over the tyre, dark legs, bright tubes that slide in them.
  b.add(bar(axisAt(0.36), axisAt(0.41), 0.03, 0.034, 16), PAINTED, PAINT); b.add(new THREE.CapsuleGeometry(0.021, 0.094, 5, 14).rotateZ(Math.PI / 2).translate(...axisAt(0.357, 0.012)), PAINTED, PAINT);
  both((s) => { b.add(bar(at(0.35, 0.055 * s, 0.014), [0.055 * s, 0.25, ZF + 0.03], 0.0125, 0.0125, 14), METAL, 0xb9bdc0); b.add(bar([0.055 * s, 0.285, ZF + 0.042], [0.055 * s, RF - 0.012, ZF - 0.002], 0.018, 0.0165, 14), PAINTED, BLACK); b.add(bar([0.046 * s, RF, ZF], [0.074 * s, RF, ZF], 0.014, 0.012, 12), METAL, DARK); });
  // A short mudguard between the legs.
  { const g = new THREE.CylinderGeometry(RF + 0.02, RF + 0.02, 0.058, 22, 1, true, -0.95, 1.9).rotateZ(Math.PI / 2); b.add(g.rotateX(-Math.PI / 2 + 0.45).translate(0, RF, ZF), RUBBER, BLACK); }
  // The neck: sleeve, tube, the box with the electronics in front of it, and a dark strip down the side of the rider.
  b.add(bar(axisAt(0.485), axisAt(0.56), 0.0375, 0.0345, 22), PAINTED, GREEN); b.add(bar(axisAt(0.55), axisAt(1.035), 0.0245, 0.0245, 22), PAINTED, GREEN); b.add(bar(axisAt(1.005), axisAt(1.05), 0.031, 0.029, 22), PAINTED, GREEN);
  { const g = slab([[-0.052, -0.06], [-0.03, -0.115], [0.012, -0.12], [0.03, -0.09], [0.03, 0.1], [0.012, 0.125], [-0.03, 0.12], [-0.05, 0.085]], 0.074, 0.014), mid = axisAt(0.83, 0.022); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), U)).translate(...mid); b.add(g, PAINTED, GREEN); }
  // A light grey plate on each side of it, that shines in a headlight.
  both((s) => { const mid = axisAt(0.835, 0.03); b.add(box(0.002, 0.13, 0.03).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), U)).translate(0.0375 * s, mid[1], mid[2]), SHINE, 0xb9beba); });
  b.add(bar(axisAt(0.74, -0.0215), axisAt(0.98, -0.0215), 0.0085, 0.0085, 10), RUBBER, DARK);
  const lamp = axisAt(0.545, 0.05); b.add(bar(axisAt(0.545, 0.02), axisAt(0.545, 0.052), 0.021, 0.0235, 18), RUBBER, BLACK); b.add(new THREE.CircleGeometry(0.0205, 20).rotateY(Math.PI).translate(lamp[0], lamp[1], lamp[2] - 0.0045), WHITE, 0xfff2d8);
  // The head with the screen, and the bar that sweeps back to the grips.
  const { grip: G, along: A } = KICK, on = (s: number, t: number, dy = 0, dz = 0): V => [s * (G.x + A.x * t), G.y + A.y * t + dy, G.z + A.z * t + dz];
  b.add(bar(axisAt(1.04), axisAt(1.095), 0.032, 0.036, 20), RUBBER, BLACK); b.add(new THREE.CapsuleGeometry(0.03, 0.07, 5, 14).scale(1.25, 1, 0.62).rotateX(Math.PI / 2 - 0.42).translate(0, 1.115, -0.312), RUBBER, BLACK);
  b.add(box(0.044, 0.003, 0.066).rotateX(0.42).translate(0, 1.1355, -0.3015), PAINTED, 0x0b1512); b.add(box(0.018, 0.0035, 0.02).rotateX(0.42).translate(0, 1.137, -0.3), WHITE, 0x3ddc6a);
  b.add(tube([on(-1, 0.07), on(-1, -0.02), on(-1, -0.08), [-0.12, 1.112, -0.345], [-0.05, 1.108, -0.345], [0, 1.106, -0.342], [0.05, 1.108, -0.345], [0.12, 1.112, -0.345], on(1, -0.08), on(1, -0.02), on(1, 0.07)], 0.0165, 70, 14), RUBBER, BLACK);
  both((s) => {
    for (let i = 0; i < 9; i++) b.add(bar(on(s, -0.058 + i * 0.0138), on(s, -0.0465 + i * 0.0138), 0.0182, 0.0176, 14), LEATHER, i % 2 ? 0x1d1f21 : 0x26292b);
    b.add(bar(on(s, 0.066), on(s, 0.076), 0.0195, 0.0175, 14), RUBBER, BLACK); b.add(bar(on(s, -0.088), on(s, -0.072), 0.0215, 0.0215, 14), RUBBER, DARK);
    // One lever for each brake, and its cable down to the neck.
    b.add(tube([on(s, -0.08, -0.006, -0.016), on(s, -0.055, -0.014, -0.044), on(s, -0.005, -0.02, -0.052), on(s, 0.055, -0.022, -0.05)], 0.0058, 18, 8), METAL, DARK);
    b.add(tube([on(s, -0.084, -0.004, -0.014), [0.13 * s, 1.09, -0.4], [0.05 * s, 1.03, -0.4], [0.02 * s, 0.93, axisAt(0.93, 0.03)[2]]], 0.003, 26, 6), RUBBER, BLACK);
  });
  // The throttle under the right thumb, the bell on the left.
  b.add(box(0.012, 0.02, 0.03).rotateX(0.5).translate(...on(1, -0.068, -0.012, 0.026)), PAINTED, 0x63b7e6); b.add(new THREE.SphereGeometry(0.0175, 18, 9, 0, 6.2832, 0, 1.55).translate(...on(-1, -0.1, 0.014, 0)), METAL, STEEL);
  return b.done();
}

/** Tyre, rim and hub of one wheel, around its own axle. The tyres are solid, with holes in the rubber along both sides. */
function wheel(r: number): THREE.BufferGeometry {
  const b = new Bench(), T = 0.025, C = r - T, tyre: [number, number][] = [];
  for (let i = 0; i <= 14; i++) { const a = -2.2 + (4.4 * i) / 14; tyre.push([C + Math.cos(a) * T, Math.sin(a) * T]); }
  b.add(spin(tyre, 48), RUBBER, 0x17181a);
  for (let i = 0; i < 26; i++) both((s) => b.add(box(0.0015, 0.011, 0.007).translate(0.0232 * s, C + 0.004, 0).rotateX((i / 26) * Math.PI * 2), RUBBER, 0x050505));
  b.add(spin([[C - 0.012, -0.022], [C - 0.03, -0.019], [C - 0.034, 0], [C - 0.03, 0.019], [C - 0.012, 0.022]], 40), PAINTED, BLACK);
  for (let i = 0; i < 6; i++) b.add(box(0.026, C - 0.058, 0.019).translate(0, (C + 0.012) / 2, 0).rotateX((i / 6) * Math.PI * 2), PAINTED, 0x3a3e42);
  b.add(spin([[0.004, -0.036], [0.04, -0.034], [0.046, -0.024], [0.046, 0.024], [0.04, 0.034], [0.004, 0.036]], 26), METAL, 0x6d7276);
  return b.done();
}

export interface Scooter { group: THREE.Group; front: THREE.Group; wheels: THREE.Object3D[]; brake: { value: number }; show: { value: number } }

/** Puts the scooter together. give: called between the parts, so that the picture does not stand still while they are made. */
export async function scooter(give: () => Promise<void>): Promise<Scooter> {
  const still = () => ({ value: 0 }), brake = still(), show = { value: 1 }, look = skin({ uChain: still(), uBlur: still(), uBrake: brake, uShow: show });
  const mesh = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, look); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; };
  const group = new THREE.Group(), body = mesh(frame()); await give();
  const front = new THREE.Group(), turn = new THREE.Group(); front.position.copy(S); turn.position.copy(S).negate(); turn.add(mesh(steering())); front.add(turn); await give();
  const wheels = [RB, RF].map((r, i) => { const w = mesh(wheel(r)); w.position.set(0, r, i ? ZF : ZR); w.userData.r = r; return w; });
  turn.add(wheels[1]); group.add(body, front, wheels[0]);
  return { group, front, wheels, brake, show };
}
