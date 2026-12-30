import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { zParts } from '../bodyAnatomy';
import { grade } from '../practical';
import { context } from '../../components/learning/GuidedLesson';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const records: {path:string;nodes:string[];sha256:string;source:string}[] = read('public/model-sources.json');

describe('Public anatomy boundary', () => {
  it('has an object crosswalk for every detailed mesh and no unreviewed model origin', () => {
    const origins: Record<string,string[][]> = read('public/body-sources.json');
    expect(Object.keys(origins).sort()).toEqual(Object.keys(zParts).sort());
    expect(Object.values(origins).flat()).toHaveLength(2214);
    for (const [key, rows] of Object.entries(origins)) {
      expect(key).toMatch(/^b_/);
      expect(rows.length).toBeGreaterThan(0);
      for (const [element,hash,concept,rep,name] of rows) {
        expect(element).toMatch(/^FJ\d+M?$/);
        expect(concept).toMatch(/^FMA\d+$/);
        expect(rep).toMatch(/^BP\d+$/);
        expect(name).toBeTruthy();
        expect(hash).toMatch(/^[0-9a-f]{64}$/);
      }
    }
  });
  it('matches all 19 distributions and contains no external GLB resources', () => {
    expect(records).toHaveLength(19);
    for (const record of records) {
      expect(['cdn.humanatlas.io','dbarchive.biosciencedbc.jp','registry.npmjs.org']).toContain(new URL(record.source).hostname);
      expect(record.path).not.toMatch(/\/z-|hra-brain/);
      const b=readFileSync(record.path);
      expect(createHash('sha256').update(b).digest('hex')).toBe(record.sha256);
      const glb=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
      expect([...(glb.images??[]),...glb.buffers].some(r=>r.uri)).toBe(false);
      expect(glb.nodes.filter((n:{mesh?:number})=>n.mesh!=null)).toHaveLength(record.nodes.length);
    }
  });
  it('ships each ID exactly once in its own layer, including all context landmarks', () => {
    const ids=records.filter(r=>r.path.includes('bp-overview')).flatMap(r=>r.nodes.map(k=>{
      expect(r.path).toBe('public/models/bp-overview/'+zParts[k][1]+'.glb');
      return k;
    }));
    expect(ids.sort()).toEqual(Object.keys(zParts).sort());
    for(const group of Object.values(context)){
      expect(group.length).toBeGreaterThan(0);
      for(const id of group) expect(ids).toContain(id);
    }
  });
  it('recognises cardiac cavities and distinguishes left from right main bronchus', () => {
    const check=(target:string,answer:string)=>grade({target,format:'name',options:[]},answer).correct;
    expect(check('b_main_bronchus_l','main bronchus')).toBe(false);
    expect(check('b_main_bronchus_l','right main bronchus')).toBe(false);
    expect(check('b_main_bronchus_proper_r','right main bronchus')).toBe(true);
    expect(check('b_left_atrium','left atrium')).toBe(true);
    expect(check('b_left_atrium','right atrium')).toBe(false);
  });
});
