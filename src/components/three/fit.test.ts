import { expect, it } from 'vitest';
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { fitView } from './fit';

it.each([0.43, 1, 2.13])('frames the projected corners for aspect %f', (aspect) => {
  const box = new Box3(new Vector3(-0.15, 0.4, -0.1), new Vector3(0.12, 0.69, 0.12));
  const { target, pos } = fitView(box, new Vector3(-1, 0.4, 1), 36, aspect);
  const camera = new PerspectiveCamera(36, aspect, 0.003, 40);
  camera.position.copy(pos);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  let fill = 0;
  for (const x of [-0.15, 0.12])
    for (const y of [0.4, 0.69])
      for (const z of [-0.1, 0.12]) {
        const p = new Vector3(x, y, z).project(camera);
        fill = Math.max(fill, Math.abs(p.x) / 0.88, Math.abs(p.y) / 0.81);
        expect(Math.abs(p.z)).toBeLessThan(1);
      }
  expect(fill).toBeCloseTo(1);
});
it('fits a small isolated part closer than the old zoom floor', () => {
  const box = new Box3(new Vector3(), new Vector3(0.03, 0.02, 0.01));
  const { target, pos } = fitView(box, new Vector3(), 36, 1);
  expect(pos.distanceTo(target)).toBeLessThan(0.1);
});
