import catalog from './bodyCatalog.json';
import { ANATOMY_BY_KEY, type AnatomyStructure, type LayerKey } from './anatomyData';

// BodyParts3D source records are mapped in body-sources.json. Keys are stable ASCII
// identifiers, independent of GLTFLoader's punctuation and uniqueness rules.
export const zParts: Record<string, string[]> = catalog;
const colors: Record<string, string> = {
  Fibrous:'#d5c3ab', Skin:'#c4a28a', Muscle:'#a53c32', Bone:'#e5d5bc', Ligament:'#c1aa8f', Cartilage:'#b4c4ca', Tendon:'#e3d4bc',
  Fascia:'#b2a493', Bursa:'#afbfc5', 'Articular capsule':'#c7b6a0',
  Artery:'#aa2929', Vein:'#365787', Heart:'#9f3636', Viscera:'#aa6050',
  Eye:'#e6ded2', Neural:'#d3ae99', Nerve:'#d4b65f', Lymph:'#7f996d',
};
export const zIndex: Record<string, AnatomyStructure> = {};
export const zGroups: Record<string, string[]> = {};
export const zCoverage: Record<string, number> = {};

const aggregates: Record<string, RegExp> = {
  heart:/^b_((left|right)_(ventricle|atrium)$|wall_of_.*(ventricle|atrium)|.*(papillary_muscle|valve))/,

  eye_l:/^b_(iris|cornea|sclera|retina|lens|vitreous_body)_l$/,
  eye_r:/^b_(iris|cornea|sclera|retina|lens|vitreous_body)_r$/,
  skull:/^b_(frontal|parietal|occipital|temporal|zygomatic|sphenoid|ethmoid|nasal)_bone/,
  spine_cervical:/^b_(atlas$|axis$|.*cervical_vertebra$)/,
  spine_thoracic:/thoracic_vertebra$/, spine_lumbar:/lumbar_vertebra$/,
  pelvis:/^b_(hip_bone_[lr]|sacrum|coccyx)$/,
  aorta:/^b_(ascending_aorta|arch_of_aorta|abdominal_aorta|thoracic_aorta)$/,
  bladder:/^b_urinary_bladder$/,
};
for (const [key,[name, layer, system, tissue]] of Object.entries(zParts)) {
  zIndex[key] = {
    key, label:name.replace(/\.l$/, ' (L)').replace(/\.r$/, ' (R)'),
    system:layer as LayerKey, category:system[0].toUpperCase()+system.slice(1),
    color:colors[tissue] ?? '#922e29', sex:'male',
  };
  zCoverage[system] = (zCoverage[system] ?? 0) + 1;
  if (tissue === 'Neural' && !/ciliary|canal_of_spinal/.test(key)) (zGroups.brain ??= []).push(key);
  const canonical = key.slice(2);
  if (ANATOMY_BY_KEY[canonical]) zGroups[canonical] = [key];
  for (const [group, pattern] of Object.entries(aggregates)) {
    if (pattern.test(key) && group !== canonical) (zGroups[group] ??= []).push(key);
  }
}
export const zSearch = [
  ...Object.values(zIndex).filter(s => !zGroups[s.key.slice(2)]),
  ...Object.keys(zGroups).map(key => ANATOMY_BY_KEY[key]).filter(Boolean),
];

export function zDescription(key: string) {
  if (/^b_(right|left)_(ventricle|atrium)$/.test(key)) return 'Chamber cavity cast: the space occupied by blood, not the muscular wall. See Heart for chamber anatomy.';
  if (/bronchial_tree/.test(key)) return 'Branching airways conduct air to a territory within a lung. Lung surfaces are not part of this detailed specimen.';
  if (/biceps_brachii/.test(key)) return 'Flexes the elbow and supinates the forearm.';

  const [,,system,tissue] = zParts[key];
  const notes: Record<string,string> = {
    Fibrous:'Dense connective tissue helps distribute tension or hold deeper structures in position.',
    Muscle:'Muscle fibers shorten to generate force across their attachments.',
    Tendon:'Dense connective tissue transmits force from muscle to its attachment.',
    Ligament:'Dense connective tissue restrains excessive movement between attached structures.',
    Fascia:'A connective tissue sheet separates or encloses neighboring structures.',
    Bone:'Part of the skeletal framework supporting and protecting adjacent tissues.',
    Artery:'Arterial branches distribute blood away from the heart.',
    Vein:'Venous channels return blood toward the heart.',
    Nerve:'Nerve fibers transmit signals between neural centers and peripheral tissues.',
    Lymph:'Lymphoid tissues support immune surveillance and lymphatic drainage.',
    Bursa:'A fluid-filled sac reduces friction between adjacent moving tissues.',
  };
  return notes[tissue] ?? 'Segment of the ' + system + ' system. Isolate to inspect its contour and orientation.';
}
