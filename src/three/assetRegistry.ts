import type { AnatomySex } from '../data/anatomyData';

export type GraphicsQuality = 'low' | 'balanced' | 'high' | 'ultra';
export type RenderMode = 'museum' | 'clinical' | 'xray' | 'illustration' | 'high-contrast';

export interface AnatomyAssetEntry {
  id: string;
  label: string;
  kind: 'whole-body' | 'high-detail-organ';
  url: string;
  compressed: 'meshopt' | 'none';
  sizeMB: number;
  triangles: number;
  meshes: number;
  license: string;
  attribution: string;
  selfHosted: boolean;
  internalDetail: string;
}

/**
 * Modular BIOVERSE 2.0 Asset Registry supporting standard whole-body models
 * and verified high-detail organ reference variants from HuBMAP HRA (CC BY 4.0).
 */
export const ASSET_REGISTRY: Record<string, AnatomyAssetEntry> = {
  'body-male-z': {
    id:'body-male-z', label:'BodyParts3D · male', kind:'whole-body', url:'/models/bp-male.glb',
    compressed:'meshopt', sizeMB:16.14, triangles:3056938, meshes:1648,
    license:'CC BY 4.0', attribution:'BodyParts3D © The Database Center for Life Science · adapted by BIOVERSE',
    selfHosted:true, internalDetail:'Partial systems · airway trees; no rig',
  },
  'body-male-standard': {
    id: 'body-male-standard',
    label: 'Whole Body — Male (Standard)',
    kind: 'whole-body',
    url: '/models/anatomy-male.glb',
    compressed: 'meshopt',
    sizeMB: 7.26,
    triangles: 1_026_032,
    meshes: 128,
    license: 'CC BY 4.0 (BodyParts3D / open-anatomy-3d)',
    attribution: 'BodyParts3D © DBCLS (CC BY 4.0), modified by open-anatomy-3d',
    selfHosted: true,
    internalDetail: '128 named meshes + 12 joint center hotspots',
  },
  'body-female-standard': {
    id: 'body-female-standard',
    label: 'Whole Body — Female (Standard)',
    kind: 'whole-body',
    url: '/models/anatomy-female.glb',
    compressed: 'meshopt',
    sizeMB: 7.76,
    triangles: 1_168_999,
    meshes: 133,
    license: 'CC BY 4.0 (BodyParts3D / HuBMAP HRA / MakeHuman CC0)',
    attribution: 'BodyParts3D © DBCLS, HuBMAP HRA united-female v1.10, MakeHuman (CC0)',
    selfHosted: true,
    internalDetail: '133 named meshes + 12 joint center hotspots',
  },
  'organ-heart-hra': {
    id: 'organ-heart-hra',
    label: 'Heart — Internal Chambers & Valves (HRA v1.3)',
    kind: 'high-detail-organ',
    url: '/models/hra-heart-male.glb',
    compressed: 'none',
    sizeMB: 3.88,
    triangles: 164_119,
    meshes: 14,
    license: 'CC BY 4.0 (HuBMAP Human Reference Atlas)',
    attribution: 'HuBMAP / CNS Indiana University — HRA 3D Reference Organ heart-male v1.3 (CC BY 4.0)',
    selfHosted: true,
    internalDetail: '4 chambers, interventricular septum, 4 valves & 5 papillary muscles',
  },
  'organ-liver-hra': {
    id: 'organ-liver-hra',
    label: 'Liver — Couinaud Segments & Ligaments (HRA v1.2)',
    kind: 'high-detail-organ',
    url: '/models/hra-liver-male.glb',
    compressed: 'none',
    sizeMB: 1.08,
    triangles: 60_369,
    meshes: 26,
    license: 'CC BY 4.0 (HuBMAP Human Reference Atlas)',
    attribution: 'HuBMAP / CNS Indiana University — HRA 3D Reference Organ liver-male v1.2 (CC BY 4.0)',
    selfHosted: true,
    internalDetail: '26 meshes: Couinaud segments, lobes, porta hepatis & ligaments',
  },
  ...Object.fromEntries([
    zDetail('stomach','Stomach & neighbouring organs · outer surfaces',4,9138,0.044),
    zDetail('spine','Spine · vertebrae, discs, sacrum & vertebral arteries',50,125820,0.711),
    zDetail('brain','Brain · regional anatomy',97,489134,2.29),
    detail('lung', 'Lungs · segments, hila and bronchi', 58, 224749, 1.80),
    detail('kidney', 'Kidney · cortex and pyramids; papilla labels disputed', 22, 83692, 0.38, 'left'),
    detail('kidney', 'Kidney · cortex and pyramids; papilla labels disputed', 24, 84088, 0.38, 'right'),
    detail('eye', 'Eye · ocular layers and optics', 23, 346625, 4.10, 'left'),
    detail('eye', 'Eye · ocular layers and optics', 23, 346625, 4.07, 'right'),
  ].map(asset => [asset.id, asset])),
};

function zDetail(name:string, label:string, meshes:number, triangles:number, sizeMB:number): AnatomyAssetEntry {
  return {id:'organ-' + name + '-z',label,meshes,triangles,sizeMB,url:'/models/bp-' + name + '.glb',
    kind:'high-detail-organ',compressed:'meshopt',license:'CC BY 4.0',selfHosted:true,
    attribution:'BodyParts3D © The Database Center for Life Science · adapted by BIOVERSE',internalDetail:label};
}

function detail(name: string, label: string, meshes: number, triangles: number, sizeMB: number, side = ''): AnatomyAssetEntry {
  const suffix = side ? '-' + side : '';
  const version = side ? '1.3' : '1.4';
  return {
    id: 'organ-' + name + '-hra' + suffix,
    label: label + ' · ' + (side ? side + ' ' : '') + 'male v' + version,
    url: '/models/hra-' + name + '-male' + suffix + '.glb',
    kind: 'high-detail-organ', compressed: 'meshopt', meshes, triangles, sizeMB,
    license: 'CC BY 4.0', attribution: 'Browne & Schlehlein (2024), HuBMAP HRA',
    selfHosted: true, internalDetail: label,
  };
}

export function getWholeBodyAsset(sex: AnatomySex, detailed = false): AnatomyAssetEntry {
  if (sex === 'male' && detailed) return ASSET_REGISTRY['body-male-z'];
  return sex === 'female'
    ? ASSET_REGISTRY['body-female-standard']
    : ASSET_REGISTRY['body-male-standard'];
}

export function getHighDetailOrganAsset(slug: string, side = 'left'): AnatomyAssetEntry | null {
  if (slug === 'brain' || slug === 'spine' || slug === 'stomach') return ASSET_REGISTRY['organ-' + slug + '-z'];
  const paired = slug === 'eyes' || slug === 'kidneys';
  const name = paired || slug === 'lungs' ? slug.slice(0, -1) : slug;
  return ASSET_REGISTRY['organ-' + name + '-hra' + (paired ? '-' + side : '')] ?? null;
}
