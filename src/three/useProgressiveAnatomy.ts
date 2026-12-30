import { useEffect, useMemo, useState } from 'react';
import { Group } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useAtlasStore } from '../store/useAtlasStore';
import { zGroups, zParts } from '../data/bodyAnatomy';
import type { LayerKey } from '../data/anatomyData';
import { createLoader, type AnatomyLoadState } from './loadAnatomyModel';

const priority: LayerKey[] = ['muscles', 'skeleton', 'organs', 'vessels', 'nerves', 'skin'];
const cache = new Map<LayerKey, GLTF>();

export async function loadLayer(layer: LayerKey, signal: AbortSignal) {
  const cached = cache.get(layer);
  if (cached) return cached;
  const url = '/models/bp-overview/' + layer + '.glb';
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Could not load ' + layer + ' (' + response.status + ').');
  const data = await response.arrayBuffer();
  signal.throwIfAborted();
  const gltf = await createLoader().parseAsync(data, '/models/bp-overview/');
  signal.throwIfAborted();
  cache.set(layer, gltf);
  return gltf;
}

export function useProgressiveAnatomy(enabled: boolean): AnatomyLoadState {
  const layers = useAtlasStore(s => s.layers);
  const isolated = useAtlasStore(s => s.isolatedKey);
  const selected = useAtlasStore(s => s.multiSelectedKeys);
  const system = useAtlasStore(s => s.activeSystemId);
  const wanted = useMemo(() => {
    const keys = new Set<LayerKey>();
    for (const key of isolated ? [...selected, isolated] : selected) {
      for (const part of zGroups[key] ?? [key]) {
        const layer = zParts[part]?.[1] as LayerKey | undefined;
        if (layer) keys.add(layer);
      }
    }
    if (!isolated) {
      for (const layer of priority) {
        if (layers[layer] && (!system || systemLayers.get(system)?.has(layer) ||
          (system === 'muscular' && layer === 'skeleton'))) keys.add(layer);
      }
    }
    return priority.filter(layer => keys.has(layer)).join(',');
  }, [layers, isolated, selected, system]);
  const [parts, setParts] = useState<GLTF[]>([]);
  const [status, setStatus] = useState({ loading: enabled, progress: 0, error: null as string | null });

  useEffect(() => {
    if (!enabled) {
      setParts([]);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    const requested = wanted ? wanted.split(',') as LayerKey[] : [];
    const ready = requested.flatMap(layer => cache.get(layer) ?? []);
    const pending = requested.filter(layer => !cache.has(layer));
    const publish = (parts: GLTF[], error: string | null = null) => {
      setParts(previous => previous.length === parts.length && previous.every((part, i) => part === parts[i]) ? previous : parts);
      setStatus({
        progress: requested.length ? Math.round(parts.filter(part => requested.some(layer => cache.get(layer) === part)).length / requested.length * 100) : 100,
        loading: !error && requested.some(layer => !parts.includes(cache.get(layer)!)),
        error,
      });
    };
    // Keep the canvas alive when all layers are toggled off.
    publish(ready.length ? ready : [...cache.values()].slice(0, 1));
    if (!requested.length) setStatus({ progress: 100, loading: false, error: null });

    const load = async () => {
      let loaded = ready;
      try {
        if (!loaded.length && pending.length) {
          const first = pending.splice(0, 2);
          loaded = await Promise.all(first.map(layer => loadLayer(layer, signal)));
          if (signal.aborted) return;
          publish(loaded);
          // Yield a paint before decoding the remaining enabled systems.
          await new Promise<void>(resolve => setTimeout(resolve, 120));
        }
        if (!signal.aborted && pending.length) {
          const remaining = await Promise.all(pending.map(layer => loadLayer(layer, signal)));
          if (!signal.aborted) publish([...loaded, ...remaining]);
        }
      } catch (error) {
        if (!signal.aborted) publish(loaded, error instanceof Error ? error.message : 'Specimen data unavailable.');
      }
    };
    void load();
    return () => {
      controller.abort();

    };
  }, [enabled, wanted]);

  const gltf = useMemo(() => {
    if (!parts.length) return null;
    const scene = new Group();
    scene.userData.bodyOverview = true;
    for (const part of parts) scene.add(...part.scene.children.map(child => child.clone()));
    return { ...parts[0], scene };
  }, [parts]);

  return { ...status, gltf };
}

const systemLayers = new Map<string, Set<LayerKey>>();
for (const [, layer, system] of Object.values(zParts)) {
  const set = systemLayers.get(system) ?? new Set();
  set.add(layer as LayerKey);
  systemLayers.set(system, set);
}
