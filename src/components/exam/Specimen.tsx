import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Minus, Plus, RotateCcw, RotateCw, Scan } from 'lucide-react';
import { Box3, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { OrbitControls as Controls } from 'three-stdlib';
import { candidates, plates, type System } from '../../data/practical';
import { zIndex, zParts } from '../../data/bodyAnatomy';
import type { LayerKey } from '../../data/anatomyData';
import { loadLayer } from '../../three/useProgressiveAnatomy';
import { buildSubsetClone } from '../../three/loadAnatomyModel';
import { WebGLErrorBoundary } from '../WebGLErrorBoundary';

const skull = Object.keys(zParts).filter(id => {
  const [, layer,,, region] = zParts[id];
  return layer === 'skeleton' && region === 'Head' && !/hyoid|sinus|cartilage|ligament|articular/.test(id);
});


async function prepare(system: System, signal: AbortSignal, context?: readonly string[]) {
  const ids = system === 'skeletal' ? [...skull] : candidates(system);
  if (context) ids.push(...context);
  const layers = [...new Set(ids.map(id => zParts[id][1] as LayerKey))];
  const sources = await Promise.all(layers.map(layer => loadLayer(layer, signal)));
  signal.throwIfAborted();
  const parts = sources.map(source => buildSubsetClone(source, new Set(ids)));
  const meshes = parts.flatMap(p => p.root.children as Mesh[]);
  // Contextual landmarks must not intercept target selection.
  for (const mesh of meshes) if (context?.includes(mesh.name)) mesh.raycast = () => {};
  const dispose = () => parts.forEach(p => p.materials.forEach(mat => mat.dispose()));
  if (ids.some(id => !meshes.some(m => m.name === id))) {
    dispose();
    throw new Error('Incomplete anatomy plate');
  }
  const bounds = new Box3();
  for (const mesh of meshes) if (!context?.includes(mesh.name)) bounds.expandByObject(mesh);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  return { meshes, center, size, dispose, system };
}

export type Plate = Awaited<ReturnType<typeof prepare>>;
export type OrbitRef = React.RefObject<Controls | null>;
interface Props {
  system: System;
  preview: boolean;
  highlight?: string;
  onPick?: (key: string) => void;
  onReady?: () => void;
  context?: readonly string[];
  visibleIds?: readonly string[];
  cameraGuide?: (plate: Plate, controls: OrbitRef) => React.ReactNode;
  onManual?: () => void;
  overlay?: React.ReactNode;
}

function Scene({ plate, preview, highlight, onPick, onReady, controls, context, visibleIds, cameraGuide, onManual }: Props & {
  plate: Plate; controls: OrbitRef;
}) {
  const { camera, size, invalidate } = useThree();
  const start = plate.system === 'skeletal' ? 0.87 : 0;
  useLayoutEffect(() => {
    const width = Math.hypot(plate.size.x, plate.size.z);
    const zoom = Math.min(size.width * 0.8 / width, size.height * 0.76 / plate.size.y);
    camera.zoom = zoom;
    camera.position.set(3 * Math.sin(start), 0.12, 3 * Math.cos(start));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    const orbit = controls.current!;
    orbit.target.set(0, 0, 0);
    orbit.minZoom = zoom * 0.55;
    orbit.maxZoom = zoom * 5;
    orbit.update();
    orbit.saveState();
    invalidate();
  }, [camera, controls, size, start, plate, invalidate]);

  useLayoutEffect(() => {
    for (const mesh of plate.meshes) {
      const mat = mesh.material as MeshStandardMaterial;
      const selected = mesh.name === highlight;
      const landmark = context?.includes(mesh.name);
      const ghost = landmark || (!!highlight && !selected && !preview);
      mat.color.set(selected ? '#ef5035' : plate.system === 'skeletal' ? '#e5d5ba'
        : landmark ? '#b6c3d2' : plate.system === 'nervous' ? '#f4c97a' : plate.system === 'respiratory' ? '#d49f8d'
        : zIndex[mesh.name].color);
      mat.emissive.set(selected ? '#69190e' : '#000000');
      mat.transparent = ghost;
      mat.opacity = landmark ? 0.13 : ghost ? 0.24 : 1;
      mat.depthWrite = !ghost;
      mat.needsUpdate = true;
    }
    invalidate();
  }, [plate, preview, highlight, invalidate, context]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => onReady?.());
    return () => cancelAnimationFrame(frame);
  }, [plate, onReady]);

  return <>
    <hemisphereLight args={['#fff8ef', '#655144', 1.1]} />
    <directionalLight position={[2, 4, 3]} intensity={2.2} />
    <directionalLight position={[-3, 1, -2]} intensity={2} color="#bcd6ff" />
    <group position={plate.center.clone().negate()} dispose={null}
      onClick={onPick && (e => {
        e.stopPropagation();
        if (e.delta <= 6) onPick(e.object.userData.structureKey);
      })}>
      {plate.meshes.map(mesh => !visibleIds || visibleIds.includes(mesh.name)
        ? <primitive key={mesh.uuid} object={mesh} /> : null)}
    </group>
    <OrbitControls ref={controls} enableDamping={false} onStart={onManual} />
    {cameraGuide?.(plate, controls)}
  </>;
}

export function Specimen(props: Props) {
  const { system, preview, onPick, context, onManual } = props;
  const controls = useRef<Controls>(null);
  const [plate, setPlate] = useState<Plate>();
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const camera = useMemo(() => ({ position: new Vector3(0, 0, 3), near: 0.01, far: 10 }), []);

  useEffect(() => {
    const controller = new AbortController();
    let current: Plate | undefined;
    setFailed(false);
    setPlate(undefined);
    // Let a superseding route or StrictMode cleanup cancel before starting a fetch.
    Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      return prepare(system, controller.signal, context);
    }).then(result => {
      if (controller.signal.aborted) return result.dispose();
      current = result;
      setPlate(result);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => { controller.abort(); current?.dispose(); };
  }, [system, retry, context]);

  const adjust = (turn: number, factor = 1) => {
    onManual?.();
    const orbit = controls.current;
    if (!orbit) return;
    const cam = orbit.object;
    cam.position.sub(orbit.target).applyAxisAngle(new Vector3(0, 1, 0), turn).add(orbit.target);
    cam.zoom = Math.min(orbit.maxZoom, Math.max(orbit.minZoom, cam.zoom * factor));
    cam.updateProjectionMatrix();
    orbit.update();
    orbit.dispatchEvent({ type: 'change', target: orbit });
  };

  return <section className="specimen" aria-label={plates[system] + ' interactive 3D specimen'}>
    <div className="plate-head micro"><span>Fig. 0{Object.keys(plates).indexOf(system) + 1} &nbsp; / &nbsp; {plates[system]}</span>
      <span>{system === 'cardiovascular' ? 'Chamber casts' : 'BodyParts3D'}</span></div>
    <div className="plate-stage" style={{ cursor: onPick ? 'crosshair' : 'grab' }}>
      <WebGLErrorBoundary>
        <Canvas orthographic camera={camera} frameloop="demand" dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
          {plate?.system === system && <Scene {...props} plate={plate} controls={controls} />}
        </Canvas>
      </WebGLErrorBoundary>
      {props.overlay}
      {failed ? <div className="absolute" role="alert">Specimen unavailable. <button onClick={() => setRetry(n => n + 1)}>Retry</button></div>
        : plate?.system !== system && <p role="status" className="micro absolute">Preparing specimen…</p>}
    </div>
    <div className="plate-foot">
      <span className="micro">{preview ? 'Drag to rotate' : onPick ? 'Tap to select' : 'Drag to inspect'}</span>
      <div role="group" aria-label="Camera controls">
        <button aria-label="Rotate left" onClick={() => adjust(-Math.PI / 6)}><RotateCcw /></button>
        <button aria-label="Rotate right" onClick={() => adjust(Math.PI / 6)}><RotateCw /></button>
        <button aria-label="Zoom out" onClick={() => adjust(0, 0.8)}><Minus /></button>
        <button aria-label="Zoom in" onClick={() => adjust(0, 1.25)}><Plus /></button>
        <button aria-label="Reset view" onClick={() => { onManual?.(); controls.current?.reset(); }}><Scan /></button>
      </div>
    </div>
  </section>;
}
