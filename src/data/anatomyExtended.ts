import type { AnatomyStructure } from './anatomyData';
import { zIndex, zSearch, zDescription, zParts } from './bodyAnatomy';
import {
  ANATOMY_BY_KEY,
  STRUCTURE_NOTES,
  type AnatomySex,
  structuresFor,
} from './anatomyData';

/**
 * Common clinical and everyday aliases mapped strictly to verified catalog keys.
 */
export const ANATOMY_ALIASES: Record<string, string[]> = {
  heart: ['cor', 'cardiac', 'myocardium', 'pump'],
  coronary_arteries: ['coronary', 'heart arteries'],
  aorta: ['main artery', 'aortic arch'],
  pulmonary_vessels: ['pulmonary artery', 'pulmonary vein'],
  vena_cava_superior: ['svc', 'superior vena cava'],
  vena_cava_inferior: ['ivc', 'inferior vena cava'],
  lung_l: ['left lung', 'pulmo'],
  lung_r: ['right lung', 'pulmo'],
  trachea: ['windpipe'],
  larynx: ['voice box', 'adam apple'],
  bronchi: ['airway', 'bronchus'],
  diaphragm: ['breathing muscle'],
  brain: ['cerebrum', 'encephalon', 'mind'],
  cerebellum: ['little brain'],
  brainstem: ['pons', 'medulla', 'midbrain'],
  spinal_cord: ['cord', 'cns'],
  cranial_nerves: ['cn', 'optic nerve', 'vagus'],
  liver: ['hepar', 'hepatic'],
  stomach: ['gaster', 'gastric', 'belly'],
  gallbladder: ['bile', 'cholecyst'],
  pancreas: ['islets', 'insulin gland'],
  esophagus: ['food pipe', 'gullet', 'oesophagus'],
  small_intestine: ['duodenum', 'jejunum', 'ileum', 'small bowel'],
  colon: ['large intestine', 'large bowel', 'rectum'],
  appendix: ['vermiform appendix'],
  kidney_l: ['left kidney', 'renal'],
  kidney_r: ['right kidney', 'renal'],
  bladder: ['urinary bladder'],
  spleen: ['splen'],
  thymus: ['t-cell gland'],
  skull: ['cranium', 'head bone'],
  mandible: ['jaw', 'lower jaw', 'jawbone'],
  clavicle_l: ['left collarbone'],
  clavicle_r: ['right collarbone'],
  sternum: ['breastbone'],
  ribs_l: ['left ribcage', 'rib'],
  ribs_r: ['right ribcage', 'rib'],
  scapula_l: ['left shoulder blade'],
  scapula_r: ['right shoulder blade'],
  spine_cervical: ['neck spine', 'c-spine', 'cervical vertebrae'],
  spine_thoracic: ['mid back', 't-spine', 'thoracic vertebrae'],
  spine_lumbar: ['lower back', 'l-spine', 'lumbar vertebrae'],
  pelvis: ['hip bone', 'sacrum', 'ilium'],
  humerus_l: ['left upper arm bone'],
  humerus_r: ['right upper arm bone'],
  femur_l: ['left thigh bone'],
  femur_r: ['right thigh bone'],
  patella_l: ['left kneecap'],
  patella_r: ['right kneecap'],
  eye_l: ['left eye', 'oculus', 'globe'],
  eye_r: ['right eye', 'oculus', 'globe'],
  skin: ['integument', 'cutis', 'epidermis'],
  abdominal_muscles: ['abs', 'rectus abdominis', 'core'],
  chest_muscles_l: ['left pec', 'pectoralis'],
  chest_muscles_r: ['right pec', 'pectoralis'],
  deltoid_l: ['left deltoid', 'shoulder cap'],
  deltoid_r: ['right deltoid', 'shoulder cap'],
  upper_arm_muscles_l: ['left biceps', 'left triceps', 'arm muscle'],
  upper_arm_muscles_r: ['right biceps', 'right triceps', 'arm muscle'],
  quadriceps_l: ['left quad', 'thigh'],
  quadriceps_r: ['right quad', 'thigh'],
  calf_l: ['left gastrocnemius', 'soleus'],
  calf_r: ['right gastrocnemius', 'soleus'],
  gluteal_l: ['left glute', 'gluteus'],
  gluteal_r: ['right glute', 'gluteus'],
};

/** Extended verified educational notes for major bones, organs, and vessels. */
export const EXTENDED_NOTES: Record<
  string,
  { latin: string; region: string; function: string; related: string[]; reference: string }
> = {
  trachea: {
    latin: 'Trachea',
    region: 'Anterior neck & superior mediastinum',
    function:
      'Cartilage-reinforced tubular airway conveying inspired and expired air between the larynx and primary bronchi.',
    related: ['larynx', 'bronchi', 'esophagus', 'lung_l', 'lung_r'],
    reference: 'Terminologia Anatomica (TA2); Gray’s Anatomy for Students',
  },
  bronchi: {
    latin: 'Bronchi principales',
    region: 'Thoracic hilum',
    function:
      'Paired primary airway branches splitting at the carina to carry air into the right and left lung parenchyma.',
    related: ['trachea', 'lung_l', 'lung_r'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  esophagus: {
    latin: 'Oesophagus',
    region: 'Posterior mediastinum',
    function:
      'Muscular conduit propelling swallowed boluses from the pharynx to the stomach via coordinated peristalsis.',
    related: ['pharynx', 'stomach', 'trachea', 'diaphragm'],
    reference: 'Gray’s Anatomy for Students',
  },
  pancreas: {
    latin: 'Pancreas',
    region: 'Retroperitoneal epigastrium',
    function:
      'Dual exocrine-endocrine organ secreting digestive enzymes into the duodenum and releasing insulin and glucagon to regulate blood glucose.',
    related: ['stomach', 'liver', 'gallbladder', 'small_intestine', 'spleen'],
    reference: 'Guyton & Hall Textbook of Medical Physiology',
  },
  gallbladder: {
    latin: 'Vesica biliaris',
    region: 'Inferior surface of liver',
    function:
      'Small pear-shaped sac concentrating and storing hepatic bile until dietary fats trigger its release into the duodenum.',
    related: ['liver', 'small_intestine', 'pancreas'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  small_intestine: {
    latin: 'Intestinum tenue',
    region: 'Central abdominal cavity',
    function:
      'Primary site of enzymatic digestion and nutrient absorption, lined with mucosal villi and microvilli to maximize surface area.',
    related: ['stomach', 'colon', 'pancreas', 'liver'],
    reference: 'Gray’s Anatomy for Students',
  },
  colon: {
    latin: 'Intestinum crassum (Colon)',
    region: 'Abdominal periphery',
    function:
      'Absorbs water and electrolytes from indigestible chyme, hosts commensal flora, and compacts waste prior to elimination.',
    related: ['small_intestine', 'appendix', 'bladder'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  bladder: {
    latin: 'Vesica urinaria',
    region: 'Anterior lesser pelvis',
    function:
      'Distensible smooth-muscle reservoir storing filtered urine delivered via paired ureters prior to voluntary micturition.',
    related: ['ureter_l', 'ureter_r', 'kidney_l', 'kidney_r', 'pelvis'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  sternum: {
    latin: 'Sternum',
    region: 'Anterior thoracic midline',
    function:
      'Flat dagger-shaped bone anchoring the clavicles and anterior ribs to protect the heart and great vessels.',
    related: ['ribs_l', 'ribs_r', 'clavicle_l', 'clavicle_r', 'heart'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  pelvis: {
    latin: 'Pelvis ossea',
    region: 'Distal trunk',
    function:
      'Rigid osseous basin transferring upper-body load into the femora while shielding pelvic viscera.',
    related: ['spine_lumbar', 'femur_l', 'femur_r', 'bladder'],
    reference: 'Gray’s Anatomy for Students',
  },
  femur_l: {
    latin: 'Femur sinister',
    region: 'Left thigh',
    function:
      'Longest and strongest bone in the human skeleton, articulating with the acetabulum proximally and tibia/patella distally.',
    related: ['pelvis', 'patella_l', 'lower_leg_l', 'quadriceps_l'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  femur_r: {
    latin: 'Femur dexter',
    region: 'Right thigh',
    function:
      'Longest and strongest bone in the human skeleton, bearing high compressive and bending loads during standing and locomotion.',
    related: ['pelvis', 'patella_r', 'lower_leg_r', 'quadriceps_r'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  spine_cervical: {
    latin: 'Columna vertebralis (pars cervicalis)',
    region: 'Neck (C1–C7)',
    function:
      'Seven superior vertebrae supporting the skull, enabling multi-planar head rotation, and shielding the cervical spinal cord.',
    related: ['skull', 'spine_thoracic', 'spinal_cord'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  spine_thoracic: {
    latin: 'Columna vertebralis (pars thoracica)',
    region: 'Posterior thorax (T1–T12)',
    function:
      'Twelve vertebrae articulating with paired ribs to form the posterior frame of the thoracic cage.',
    related: ['spine_cervical', 'spine_lumbar', 'ribs_l', 'ribs_r', 'spinal_cord'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  spine_lumbar: {
    latin: 'Columna vertebralis (pars lumbalis)',
    region: 'Lower back (L1–L5)',
    function:
      'Five robust load-bearing vertebrae transmitting axial weight to the sacrum and pelvis.',
    related: ['spine_thoracic', 'pelvis', 'spinal_cord'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  vena_cava_superior: {
    latin: 'Vena cava superior',
    region: 'Superior right mediastinum',
    function:
      'Large venous trunk returning deoxygenated blood from the head, neck, upper limbs, and thorax into the right atrium.',
    related: ['heart', 'vena_cava_inferior', 'aorta'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  vena_cava_inferior: {
    latin: 'Vena cava inferior',
    region: 'Posterior abdomen & inferior thorax',
    function:
      'Primary retroperitoneal vein returning deoxygenated blood from the lower limbs and abdominal viscera to the right atrium.',
    related: ['heart', 'vena_cava_superior', 'liver', 'kidney_l', 'kidney_r'],
    reference: 'Terminologia Anatomica (TA2)',
  },
  uterus: {
    latin: 'Uterus',
    region: 'Female lesser pelvis',
    function:
      'Thick-walled muscular organ lined by endometrium, supporting implantation and fetal development.',
    related: ['ovary_l', 'ovary_r', 'fallopian_tubes', 'bladder'],
    reference: 'HuBMAP Human Reference Atlas v1.10; Terminologia Anatomica',
  },
};

const normalizeAnatomy = (value: string) => value.toLowerCase().replace(/oesoph/g, 'esoph')
  .replace(/[^a-z0-9]+/g, ' ').trim();
const detailedRows = Object.values(zIndex);
const branches = new Map<string, AnatomyStructure[]>();
for (const row of detailedRows) {
  const system = zParts[row.key][2];
  const bucket = branches.get(system) ?? [];
  bucket.push(row);
  branches.set(system, bucket);
}
const normalizedLabels = new Map(detailedRows.map(row => [row.key, normalizeAnatomy(row.label)]));

// Bounded one-edit match for misspelled tokens, not medical synonym inference.
function nearToken(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i] && i < a.length) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && b[i] === a[i + 1] && a.slice(i + 2) === b.slice(i + 2));
  }
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

export function searchStructuresWithAliases(query: string, sex: AnatomySex, detailed = false, branch = '') {
  const structures = (detailed ? branch ? (branches.get(branch) ?? []) : zSearch : structuresFor(sex)).filter((s) => s.system !== 'joints');
  const q = normalizeAnatomy(query);
  const tokens = q.split(' ');
  if (!q) return branch ? structures : structures.slice(0, 32);

  const scored: { structure: (typeof structures)[number]; score: number }[] = [];
  for (const s of structures) {
    const label = normalizedLabels.get(s.key) ?? normalizeAnatomy(s.label);
    const key = s.key.toLowerCase();
    const cat = s.category.toLowerCase();
    const aliases = ANATOMY_ALIASES[s.key] ?? ANATOMY_ALIASES[s.key.slice(2)] ?? [];
    const extLatin = EXTENDED_NOTES[s.key]?.latin.toLowerCase() ?? STRUCTURE_NOTES[s.key]?.latin.toLowerCase() ?? '';

    let score = 0;
    if (key === q || label === q) score = 100;
    else if (label.startsWith(q) || key.startsWith(q)) score = 80;
    else if (aliases.some((a) => a.startsWith(q))) score = 70;
    else if (label.includes(q) || key.includes(q)) score = 55;
    else if (aliases.some((a) => a.includes(q)) || extLatin.includes(q)) score = 45;
    else if (cat.includes(q) || s.system.toLowerCase().includes(q)) score = 25;

    else if (q.length >= 4 && tokens.every(token => label.split(' ').some(word => nearToken(token, word)))) score = 15;

    if (score > 0) scored.push({ structure: s, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.structure.label.localeCompare(b.structure.label))
    .slice(0, 36)
    .map((x) => x.structure);
}

export function getRichStructureDetails(key: string) {
  const structure = zIndex[key] ?? ANATOMY_BY_KEY[key];
  if (zIndex[key]) {
    const [name,,system,tissue] = zParts[key];
    const base = STRUCTURE_NOTES[key.slice(2)];
    return {structure, latin:base?.latin ?? null, region:(zParts[key][4] || structure.category) + ' · ' + tissue +
      (name.endsWith('.l') ? ' · Left' : name.endsWith('.r') ? ' · Right' : ''),
      function:base?.function ?? zDescription(key), reference:'BodyParts3D · ' + name + ' · CC BY 4.0',
      aliases:ANATOMY_ALIASES[key.slice(2)] ?? [], related: key.endsWith('_l') && zIndex[key.slice(0,-2)+'_r'] ? [key.slice(0,-2)+'_r'] : key.endsWith('_r') && zIndex[key.slice(0,-2)+'_l'] ? [key.slice(0,-2)+'_l'] : [], system};
  }
  if (!structure) return null;
  const base = STRUCTURE_NOTES[key];
  const ext = EXTENDED_NOTES[key];

  return {
    structure,
    latin: ext?.latin ?? base?.latin ?? null,
    region: ext?.region ?? base?.region ?? `${structure.category} · ${structure.system} layer`,
    function:
      ext?.function ??
      base?.function ??
      `Anatomical component of the ${structure.category.toLowerCase()} system (${structure.system} layer) verified in open-anatomy-3d v0.1.0.`,
    related: (ext?.related ?? base?.related ?? []).filter((r) => Boolean(ANATOMY_BY_KEY[r])),
    reference: ext?.reference ?? 'open-anatomy-3d v0.1.0 (BodyParts3D / HuBMAP HRA)',
    aliases: ANATOMY_ALIASES[key] ?? [],
  };
}

/** Landmark pin keys used for collision-aware 3D labels in the Atlas workspace. */
export const LANDMARK_PIN_KEYS = [
  'skull',
  'brain',
  'eye_l',
  'trachea',
  'clavicle_r',
  'heart',
  'lung_l',
  'lung_r',
  'liver',
  'stomach',
  'kidney_r',
  'pelvis',
  'femur_l',
  'patella_r',
];

/** Local educational BioGuide responder used seamlessly when backend/Gemini is offline. */
export function buildLocalBioGuideReply(
  question: string,
  structureKey: string | null,
  level: 'beginner' | 'advanced'
): { answer: string; source: 'local-curated'; reference: string } {
  const details = structureKey ? getRichStructureDetails(structureKey) : null;
  const q = question.toLowerCase();

  if (!details) {
    return {
      answer:
        'Select any structure on the 3D specimen to inspect it with BioGuide. I can explain its location, biological function, neighboring relationships, or generate a quick study check. (Educational use only — not medical advice.)',
      source: 'local-curated',
      reference: 'BioVerse Curated Reference Index',
    };
  }

  const name = details.structure.label;
  const latinPart = details.latin ? ` (*${details.latin}*)` : '';

  if (q.includes('quiz') || q.includes('test')) {
    return {
      answer: `Quick Check — **${name}**: Which anatomical region houses this structure?\n\n**Answer:** ${details.region}.\n\nFunction summary: ${details.function}`,
      source: 'local-curated',
      reference: details.reference,
    };
  }

  if (q.includes('where') || q.includes('locat')) {
    return {
      answer: `**${name}**${latinPart} is located in the **${details.region}**. It belongs to the **${details.structure.category}** system on the **${details.structure.system}** layer.`,
      source: 'local-curated',
      reference: details.reference,
    };
  }

  if (q.includes('relat') || q.includes('neighbor') || q.includes('connect')) {
    const relNames = details.related
      .map((k) => ANATOMY_BY_KEY[k]?.label)
      .filter(Boolean)
      .join(', ');
    return {
      answer: relNames
        ? `**${name}**${latinPart} works closely alongside: ${relNames}. Select any linked chip below to shift the camera directly to it.`
        : `**${name}**${latinPart} sits within the ${details.structure.category.toLowerCase()} system in the ${details.region}.`,
      source: 'local-curated',
      reference: details.reference,
    };
  }

  const depthPrefix =
    level === 'advanced'
      ? `Advanced Anatomical Brief — **${name}**${latinPart} [${details.structure.key}]: `
      : `**${name}**${latinPart} — `;

  return {
    answer: `${depthPrefix}${details.function} Region: ${details.region}.${
      level === 'advanced'
        ? ` Layer classification: \`${details.structure.system}\` · Category: \`${details.structure.category}\`. Always cross-reference primary histology texts for microscopic architecture.`
        : ' Toggle X-Ray or Isolate above to inspect its exact boundaries.'
    }`,
    source: 'local-curated',
    reference: details.reference,
  };
}
