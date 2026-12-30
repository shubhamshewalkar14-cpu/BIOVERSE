import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { explainPart } from '../organParts';
import { zIndex, zGroups, zCoverage } from '../bodyAnatomy';
import { ATLAS_SYSTEMS } from '../anatomyData';
import { searchStructuresWithAliases } from '../anatomyExtended';
import { getHighDetailOrganAsset } from '../../three/assetRegistry';

interface Node {name?:string; mesh?:number; children?:number[]}
function inspect(url:string) {
  const bytes = readFileSync('public'+url);
  expect(bytes.readUInt32LE(8)).toBe(bytes.length);
  const glb = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
  const nodes:Node[]=glb.nodes;
  const names = nodes.flatMap((n,i) => n.mesh == null ? [] :
    [n.name ?? nodes.find(parent=>parent.children?.includes(i))?.name ?? '']);
  expect(names).not.toContain('');
  expect(new Set(names).size).toEqual(names.length);
  return names;
}

describe('BIOVERSE 3 · exported assets match their interactive catalogs',()=>{
  it('addresses every DBCLS mesh and maps all eleven systems',()=>{
    expect(inspect('/models/bp-male.glb').sort()).toEqual(Object.keys(zIndex).sort());
    for (const s of ATLAS_SYSTEMS) expect(zCoverage[s.id]).toBeGreaterThan(0);
    expect(zGroups.heart).toContain('b_left_ventricle');
    expect(searchStructuresWithAliases('windpipe','male',true)[0].key).toBe('trachea');
    expect(searchStructuresWithAliases('optic nerve','male',true,'nervous').length).toBeGreaterThan(1);
  });
  for(const slug of ['heart','liver','brain','lungs','eyes','kidneys','stomach','spine']) {
    it('explains every selectable part: '+slug,()=>{
      for(const side of ['eyes','kidneys'].includes(slug)?['left','right']:['left']) {
        const asset=getHighDetailOrganAsset(slug,side)!;
        const names=inspect(asset.url);
        expect(names.length).toBe(asset.meshes);
        expect(names.filter(n=>!explainPart(slug,n))).toEqual([]);
      }
    });
  }
});
