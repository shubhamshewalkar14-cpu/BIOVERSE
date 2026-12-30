import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { zParts } from '../data/bodyAnatomy';
import type { AnatomyCloneBundle } from './loadAnatomyModel';

// The packed specimen uses a shared quantization grid. Never bake transforms
// into its unsigned integer positions. Only batch equal local-to-root matrices.
export function makeAtlasBatches(bundle: AnatomyCloneBundle) {
  const groups = new Map<string,THREE.Mesh[]>();
  const batches: {draw:THREE.Mesh; members:THREE.Mesh[]}[] = [];
  for (const mesh of bundle.meshes) {
    const info = zParts[mesh.userData.structureKey];
    if (!info || !(mesh.material instanceof THREE.MeshStandardMaterial)) continue;
    const signature = [info[1], info[3], mesh.material.color.getHex(), ...mesh.matrixWorld.elements,
      ...Object.keys(mesh.geometry.attributes)].join(':');
    const list = groups.get(signature) ?? [];
    list.push(mesh);
    groups.set(signature,list);
  }
  for (const list of groups.values()) {
    for (let i=0; i<list.length; i+=64) {
      const members = list.slice(i,i+64);
      if (members.length < 3) continue;
      const geometry = mergeGeometries(members.map(m=>m.geometry));
      if (!geometry) continue;
      const draw = new THREE.Mesh(geometry,members[0].material);
      draw.applyMatrix4(members[0].matrixWorld);
      draw.raycast = () => {};
      draw.visible = false;

      batches.push({draw,members});
    }
  }
  return batches;
}

// Keep original meshes as precise ray targets. Restore individual draws for
// mixed visibility, highlights, transparency and independent exploded offsets.
export function updateAtlasBatches(batches: ReturnType<typeof makeAtlasBatches>, exploded: boolean) {
  for (const {draw,members} of batches) {
    draw.visible = !exploded && members.every(m =>
      m.visible && m.material instanceof THREE.MeshStandardMaterial &&
      !m.material.transparent && !m.material.emissiveIntensity);
    for (const m of members) {
      m.userData.batched = draw.visible;
      if (draw.visible) m.visible = false;
    }
  }
}
