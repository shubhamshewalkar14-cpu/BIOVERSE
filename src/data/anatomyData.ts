import {
  ANATOMY_BY_KEY,
  ANATOMY_STRUCTURES,
  ATTRIBUTION,
  structuresFor,
  type AnatomySex,
  type AnatomyStructure,
  type AnatomySystem,
} from 'open-anatomy-3d';

export type { AnatomySex, AnatomyStructure, AnatomySystem };
export { ANATOMY_BY_KEY, ANATOMY_STRUCTURES, ATTRIBUTION, structuresFor };

export type LayerKey = 'skin' | 'muscles' | 'skeleton' | 'organs' | 'vessels' | 'nerves';

export const LAYER_ORDER: LayerKey[] = [
  'skin',
  'muscles',
  'skeleton',
  'organs',
  'vessels',
  'nerves',
];

export const LAYER_META: Record<
  LayerKey,
  { label: string; latin: string; index: string; description: string }
> = {
  skin: {
    label: 'Integument',
    latin: 'Cutis',
    index: '01',
    description: 'Continuous outer protective envelope defining human surface morphology.',
  },
  muscles: {
    label: 'Musculature',
    latin: 'Musculi',
    index: '02',
    description: 'Skeletal muscle groups powering posture, locomotion, and respiratory mechanics.',
  },
  skeleton: {
    label: 'Skeleton',
    latin: 'Ossa',
    index: '03',
    description: 'Structural osseous scaffold protecting vital cavities and anchoring movement.',
  },
  organs: {
    label: 'Viscera & Organs',
    latin: 'Viscera',
    index: '04',
    description: 'Thoracic, abdominal, pelvic, and cranial organs sustaining homeostasis.',
  },
  vessels: {
    label: 'Vascular Tree',
    latin: 'Vasa sanguinea',
    index: '05',
    description: 'Major arterial and venous conduits connecting the heart to every region.',
  },
  nerves: {
    label: 'Central Neural Axis',
    latin: 'Systema nervosum',
    index: '06',
    description: 'Spinal cord and cranial nerve roots extending from the encephalon.',
  },
};

export interface AtlasSystemInfo {
  id: string;
  index: string;
  name: string;
  latin: string;
  status: 'verified' | 'partial';
  statusNote: string;
  summary: string;
  categories: string[];
  defaultLayers: LayerKey[];
  focusKeys: string[];
  cameraHint: 'front' | 'back' | 'left' | 'right';
}

/**
 * The 11 canonical human anatomical systems mapped honestly against
 * verified meshes inside open-anatomy-3d@0.1.0.
 */
export const ATLAS_SYSTEMS: AtlasSystemInfo[] = [
  {
    id: 'skeletal',
    index: '01',
    name: 'Skeletal',
    latin: 'Systema skeletale',
    status: 'verified',
    statusNote: '28 osseous mesh groups + 12 joint hotspots',
    summary:
      'A mineralized framework of axial and appendicular bones that shields internal organs, stores calcium, and forms lever systems for movement.',
    categories: ['Musculoskeletal'],
    defaultLayers: ['skeleton'],
    focusKeys: [
      'skull',
      'mandible',
      'clavicle_l',
      'clavicle_r',
      'scapula_l',
      'scapula_r',
      'sternum',
      'ribs_l',
      'ribs_r',
      'spine_cervical',
      'spine_thoracic',
      'spine_lumbar',
      'pelvis',
      'humerus_l',
      'humerus_r',
      'forearm_l',
      'forearm_r',
      'hand_l',
      'hand_r',
      'femur_l',
      'femur_r',
      'patella_l',
      'patella_r',
      'lower_leg_l',
      'lower_leg_r',
      'foot_l',
      'foot_r',
    ],
    cameraHint: 'front',
  },
  {
    id: 'muscular',
    index: '02',
    name: 'Muscular',
    latin: 'Systema musculare',
    status: 'verified',
    statusNote: '38 skeletal muscle groups (excluding respiratory/pelvic floor)',
    summary:
      'Overlapping sheets and fusiform bundles of striated muscle fibers anchored to bone, generating force, stability, and heat.',
    categories: ['Musculoskeletal'],
    defaultLayers: ['muscles', 'skeleton'],
    focusKeys: [
      'abdominal_muscles',
      'chest_muscles_l',
      'chest_muscles_r',
      'deltoid_l',
      'deltoid_r',
      'quadriceps_l',
      'quadriceps_r',
      'hamstrings_l',
      'hamstrings_r',
      'trapezius_l',
      'trapezius_r',
      'back_muscles_l',
      'back_muscles_r',
      'gluteal_l',
      'gluteal_r',
      'calf_l',
      'calf_r',
      'upper_arm_muscles_l',
      'upper_arm_muscles_r',
    ],
    cameraHint: 'front',
  },
  {
    id: 'cardiovascular',
    index: '03',
    name: 'Cardiovascular',
    latin: 'Systema cardiovasculare',
    status: 'verified',
    statusNote: 'Heart, coronary arteries, aorta, venae cavae & systemic vessels',
    summary:
      'A continuous closed hydraulic circuit centered on the four-chambered heart, propelling oxygenated blood outward through arteries and returning venous blood to the thorax.',
    categories: ['Cardiovascular'],
    defaultLayers: ['vessels', 'organs'],
    focusKeys: [
      'heart',
      'coronary_arteries',
      'aorta',
      'pulmonary_vessels',
      'vena_cava_superior',
      'vena_cava_inferior',
      'carotid_l',
      'carotid_r',
      'arteries_thorax',
      'arteries_abdomen',
    ],
    cameraHint: 'front',
  },
  {
    id: 'respiratory',
    index: '04',
    name: 'Respiratory',
    latin: 'Systema respiratorium',
    status: 'verified',
    statusNote: 'Larynx, trachea, bronchi, lungs, diaphragm & intercostals',
    summary:
      'Conducting airways and paired spongy lungs suspended above the muscular diaphragm, exchanging atmospheric oxygen for metabolic carbon dioxide.',
    categories: ['Respiratory'],
    defaultLayers: ['organs', 'muscles'],
    focusKeys: [
      'larynx',
      'trachea',
      'bronchi',
      'lung_l',
      'lung_r',
      'diaphragm',
      'intercostals_l',
      'intercostals_r',
    ],
    cameraHint: 'front',
  },
  {
    id: 'digestive',
    index: '05',
    name: 'Digestive',
    latin: 'Systema digestorium',
    status: 'verified',
    statusNote: 'Esophagus, stomach, liver, gallbladder, intestines & appendix',
    summary:
      'A continuous muscular tract paired with hepatobiliary accessory glands that mechanically breaks down food, absorbs nutrients, and eliminates waste.',
    categories: ['Digestive'],
    defaultLayers: ['organs'],
    focusKeys: [
      'esophagus',
      'stomach',
      'liver',
      'gallbladder',
      'small_intestine',
      'colon',
      'appendix',
    ],
    cameraHint: 'front',
  },
  {
    id: 'nervous',
    index: '06',
    name: 'Nervous',
    latin: 'Systema nervosum',
    status: 'partial',
    statusNote: 'CNS complete (brain, cerebellum, brainstem, spinal cord, cranial nerves); peripheral trunks pending',
    summary:
      'The rapid electrochemical command network centered in the brain and spinal cord, integrating sensation, cognition, and motor output.',
    categories: ['Neurological'],
    defaultLayers: ['nerves', 'organs'],
    focusKeys: ['brain', 'cerebellum', 'brainstem', 'spinal_cord', 'cranial_nerves'],
    cameraHint: 'front',
  },
  {
    id: 'urinary',
    index: '07',
    name: 'Urinary',
    latin: 'Systema urinarium',
    status: 'verified',
    statusNote: 'Paired kidneys, ureters, urinary bladder & pelvic floor',
    summary:
      'Retroperitoneal filtration organs and outflow conduits regulating blood volume, electrolyte concentration, acid-base balance, and metabolic excretion.',
    categories: ['Renal / Urinary'],
    defaultLayers: ['organs'],
    focusKeys: ['kidney_l', 'kidney_r', 'ureter_l', 'ureter_r', 'bladder', 'pelvic_floor'],
    cameraHint: 'back',
  },
  {
    id: 'endocrine',
    index: '08',
    name: 'Endocrine',
    latin: 'Systema endocrinicum',
    status: 'partial',
    statusNote: 'Pituitary, paired adrenals & pancreas; thyroid/gonad hormones noted separately',
    summary:
      'Ductless glands releasing chemical messengers directly into the bloodstream to coordinate growth, metabolism, circadian rhythm, and stress responses.',
    categories: ['Endocrine'],
    defaultLayers: ['organs'],
    focusKeys: ['pituitary', 'adrenal_l', 'adrenal_r', 'pancreas'],
    cameraHint: 'front',
  },
  {
    id: 'lymphatic',
    index: '09',
    name: 'Lymphatic',
    latin: 'Systema lymphoideum',
    status: 'partial',
    statusNote: 'Spleen & thymus only; fine lymphatic vessel networks not in dataset',
    summary:
      'Primary and secondary immune organs responsible for T-lymphocyte maturation, erythrocyte filtration, and immune surveillance.',
    categories: ['Immune / Lymphatic'],
    defaultLayers: ['organs'],
    focusKeys: ['spleen', 'thymus'],
    cameraHint: 'front',
  },
  {
    id: 'integumentary',
    index: '10',
    name: 'Integumentary',
    latin: 'Integumentum commune',
    status: 'verified',
    statusNote: 'Full continuous outer surface shell (male & female)',
    summary:
      'The body’s largest organ interface — forming a thermal, mechanical, sensory, and immunological barrier against the external world.',
    categories: ['Skin'],
    defaultLayers: ['skin'],
    focusKeys: ['skin'],
    cameraHint: 'front',
  },
  {
    id: 'reproductive',
    index: '11',
    name: 'Reproductive',
    latin: 'Systema genitale',
    status: 'verified',
    statusNote: 'Sex-specific verified organs (male: BodyParts3D; female: HuBMAP HRA)',
    summary:
      'Specialized anatomical structures responsible for gametogenesis, endocrine signaling, and human reproduction — selectable across male and female specimens.',
    categories: ['Reproductive'],
    defaultLayers: ['organs'],
    focusKeys: [
      'reproductive',
      'prostate',
      'uterus',
      'ovary_l',
      'ovary_r',
      'fallopian_tubes',
      'vagina',
      'breast_l',
      'breast_r',
    ],
    cameraHint: 'front',
  },
];

export const STRUCTURE_NOTES: Record<
  string,
  { latin: string; region: string; function: string; related: string[] }
> = {
  heart: {
    latin: 'Cor',
    region: 'Middle mediastinum, thorax',
    function:
      'Four-chambered muscular pump maintaining continuous pressure across both the pulmonary and systemic vascular circuits.',
    related: ['coronary_arteries', 'aorta', 'pulmonary_vessels', 'vena_cava_superior', 'vena_cava_inferior'],
  },
  coronary_arteries: {
    latin: 'Arteriae coronariae',
    region: 'Epicardial surface of the heart',
    function:
      'Dedicated arterial branches arising from the aortic root that deliver oxygenated blood directly to the myocardium.',
    related: ['heart', 'aorta'],
  },
  aorta: {
    latin: 'Aorta',
    region: 'Thorax & retroperitoneal abdomen',
    function:
      'The largest elastic artery in the human body, distributing oxygenated blood from the left ventricle to every systemic vascular bed.',
    related: ['heart', 'carotid_l', 'carotid_r', 'arteries_abdomen'],
  },
  pulmonary_vessels: {
    latin: 'Vasa pulmonalia',
    region: 'Thoracic hilum',
    function:
      'Arteries and veins forming the low-pressure loop between the right ventricle, bilateral lung parenchyma, and left atrium.',
    related: ['heart', 'lung_l', 'lung_r'],
  },
  brain: {
    latin: 'Encephalon (Cerebrum)',
    region: 'Cranial cavity',
    function:
      'Primary center of conscious perception, language, voluntary motor planning, memory consolidation, and executive reasoning.',
    related: ['cerebellum', 'brainstem', 'cranial_nerves', 'skull', 'carotid_l'],
  },
  cerebellum: {
    latin: 'Cerebellum',
    region: 'Posterior cranial fossa',
    function:
      'Fine-tunes posture, balance, motor timing, and learned skilled movements by comparing intended and actual proprioceptive output.',
    related: ['brain', 'brainstem', 'spinal_cord'],
  },
  brainstem: {
    latin: 'Truncus encephali',
    region: 'Base of the cranial vault',
    function:
      'Integrates autonomic life-support reflexes — respiration, heart rate, blood pressure — and relays all ascending and descending tracts.',
    related: ['brain', 'cerebellum', 'spinal_cord', 'cranial_nerves'],
  },
  spinal_cord: {
    latin: 'Medulla spinalis',
    region: 'Vertebral canal',
    function:
      'Cylindrical neural conduit relaying motor commands from the brain and sensory feedback from the trunk and limbs, while coordinating segmental reflexes.',
    related: ['brainstem', 'spine_cervical', 'spine_thoracic', 'spine_lumbar'],
  },
  lung_l: {
    latin: 'Pulmo sinister',
    region: 'Left pleural cavity',
    function:
      'Two-lobed respiratory organ featuring the cardiac notch, housing branching bronchial trees for alveolar gas exchange.',
    related: ['lung_r', 'bronchi', 'trachea', 'diaphragm', 'heart'],
  },
  lung_r: {
    latin: 'Pulmo dexter',
    region: 'Right pleural cavity',
    function:
      'Three-lobed respiratory organ slightly wider and shorter than the left lung to accommodate the dome of the liver beneath.',
    related: ['lung_l', 'bronchi', 'trachea', 'diaphragm', 'liver'],
  },
  diaphragm: {
    latin: 'Diaphragma',
    region: 'Thoracoabdominal boundary',
    function:
      'Dome-shaped musculotendinous partition whose rhythmic downward contraction generates negative intrathoracic pressure for inhalation.',
    related: ['lung_l', 'lung_r', 'ribs_l', 'ribs_r', 'liver'],
  },
  liver: {
    latin: 'Hepar',
    region: 'Right upper abdominal quadrant',
    function:
      'Largest internal metabolic organ; detoxifies portal venous blood, synthesizes plasma proteins, stores glycogen, and secretes bile.',
    related: ['gallbladder', 'stomach', 'diaphragm', 'vena_cava_inferior'],
  },
  stomach: {
    latin: 'Gaster',
    region: 'Left upper abdominal quadrant',
    function:
      'J-shaped muscular reservoir that churns ingested food with gastric acid and proteolytic enzymes into semifluid chyme.',
    related: ['esophagus', 'small_intestine', 'liver', 'pancreas', 'spleen'],
  },
  kidney_l: {
    latin: 'Ren sinister',
    region: 'Left retroperitoneum',
    function:
      'Filters metabolic wastes from arterial blood, regulates extracellular fluid balance, and secretes renin and erythropoietin.',
    related: ['kidney_r', 'ureter_l', 'adrenal_l', 'aorta'],
  },
  kidney_r: {
    latin: 'Ren dexter',
    region: 'Right retroperitoneum',
    function:
      'Positioned slightly inferior to the left kidney beneath the liver; maintains osmotic homeostasis and urine formation.',
    related: ['kidney_l', 'ureter_r', 'adrenal_r', 'liver'],
  },
  skull: {
    latin: 'Cranium',
    region: 'Cephalic skeleton',
    function:
      'Interlocking osseous vault enclosing the brain, meninges, orbits, and inner ear apparatus.',
    related: ['mandible', 'brain', 'eye_l', 'eye_r', 'spine_cervical'],
  },
  spleen: {
    latin: 'Splen',
    region: 'Left hypochondrium',
    function:
      'Largest secondary lymphoid organ; filters aged erythrocytes and mounts rapid immune responses to blood-borne antigens.',
    related: ['stomach', 'pancreas', 'diaphragm', 'thymus'],
  },
  thymus: {
    latin: 'Thymus',
    region: 'Superior anterior mediastinum',
    function:
      'Primary lymphoid gland where bone-marrow-derived precursor cells mature into immunocompetent T-lymphocytes.',
    related: ['spleen', 'heart', 'sternum'],
  },
  eye_l: {
    latin: 'Oculus sinister',
    region: 'Left bony orbit',
    function:
      'Optical sensory globe focusing incident light onto retinal photoreceptors to initiate neural visual transduction.',
    related: ['eye_r', 'skull', 'brain', 'cranial_nerves'],
  },
  eye_r: {
    latin: 'Oculus dexter',
    region: 'Right bony orbit',
    function:
      'Paired optical receptor enabling stereoscopic depth perception in coordination with the visual cortex.',
    related: ['eye_l', 'skull', 'brain', 'cranial_nerves'],
  },
};

export const VERIFIED_COUNTS = {
  totalCatalog: ANATOMY_STRUCTURES.length,
  meshStructures: ANATOMY_STRUCTURES.filter((s) => s.system !== 'joints').length,
  jointHotspots: ANATOMY_STRUCTURES.filter((s) => s.system === 'joints').length,
  maleCount: structuresFor('male').length,
  femaleCount: structuresFor('female').length,
  systemCount: ATLAS_SYSTEMS.length,
};

export function getStructureDetails(key: string) {
  const structure = ANATOMY_BY_KEY[key];
  if (!structure) return null;
  const note = STRUCTURE_NOTES[key];
  return {
    structure,
    latin: note?.latin ?? null,
    region: note?.region ?? `${structure.category} · ${structure.system} layer`,
    function:
      note?.function ??
      `Part of the ${structure.category.toLowerCase()} system (${structure.system} anatomical layer). Detailed physiological essays are scheduled for Phase 4 organ monographs.`,
    related: note?.related.filter((r) => Boolean(ANATOMY_BY_KEY[r])) ?? [],
  };
}

/**
 * Filter verified structure keys that belong to a given AtlasSystemInfo.
 */
export function getSystemStructureKeys(systemId: string, sex: AnatomySex): string[] {
  const sys = ATLAS_SYSTEMS.find((s) => s.id === systemId);
  if (!sys) return [];
  const available = new Set(structuresFor(sex).map((s) => s.key));
  const explicit = sys.focusKeys.filter((k) => available.has(k));
  if (explicit.length > 0) return explicit;
  return structuresFor(sex)
    .filter((s) => sys.categories.includes(s.category))
    .map((s) => s.key);
}
