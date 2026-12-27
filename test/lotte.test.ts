import * as THREE from 'three';
import { expect, it } from 'vitest';
import { LOTTE } from '../src/landmarks/lotte';

const tower = LOTTE[0], model = tower.build();
model.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(model), ray = new THREE.Raycaster();
/** Whether anything stands in the way at a height, seen along the seam and `across` metres beside its middle. */
const blocked = (y: number, across: number) => {
  const a = -158.3 * Math.PI / 180, along = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), beside = new THREE.Vector3(-along.z, 0, along.x);
  ray.set(along.clone().multiplyScalar(300).addScaledVector(beside, across).setY(y), along.clone().negate());
  return ray.intersectObject(model, true).length > 0;
};

it('is as tall as the tower, and slender at the top', () => {
  expect(box.max.y).toBeGreaterThan(554.5);
  expect(box.max.y).toBeLessThan(556.5);
  expect(box.max.x - box.min.x).toBeLessThan(97);
});

it('parts in two at the top and nowhere below', () => {
  expect(blocked(540, 0)).toBe(false);
  for (const side of [-8, 8]) expect(blocked(540, side)).toBe(true);
  for (const y of [5, 100, 250, 400, 500]) expect(blocked(y, 0), `${y}`).toBe(true);
});

it('shows its glass to the outside', () => {
  const g = (model.children[0] as THREE.Mesh).geometry, p = g.attributes.position, n = g.attributes.normal;
  let out = 0, all = 0;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < 500) { all++; if (p.getX(i) * n.getX(i) + p.getZ(i) * n.getZ(i) > 0) out++; }
  expect(out / all).toBeGreaterThan(0.99);
});

it('keeps its outline a single ring around the middle', () => {
  const [ring] = tower.body!;
  let turn = 0;
  ring.forEach(([x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; turn += Math.atan2(x * v - z * u, x * u + z * v); });
  expect(Math.abs(turn)).toBeCloseTo(Math.PI * 2, 5);
});
