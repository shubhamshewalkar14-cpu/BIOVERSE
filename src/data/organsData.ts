export interface OrganMonographData {
  slug: string;
  index: string;
  title: string;
  latin: string;
  systemId: string;
  primaryKeys: string[];
  accent: string;
  subtitle: string;
  overview: string;
  architecture: string;
  physiology: string;
  facts: { label: string; value: string }[];
  relatedKeys: string[];
  simulationId?: 'cardiovascular' | 'respiratory' | 'nervous' | 'digestive' | 'muscular' | 'renal';
  reference: string;
}

export const ORGAN_MONOGRAPHS: OrganMonographData[] = [
  {
    slug: 'heart',
    index: '01',
    title: 'Heart',
    latin: 'Cor',
    systemId: 'cardiovascular',
    primaryKeys: ['heart', 'coronary_arteries', 'aorta', 'pulmonary_vessels', 'vena_cava_superior', 'vena_cava_inferior'],
    accent: '#B83232',
    subtitle: 'The central hydraulic engine of both pulmonary and systemic circulation.',
    overview:
      'Located obliquely within the middle mediastinum posterior to the sternum, the human heart weighs roughly 250–350 grams in adults and contracts rhythmically without conscious input.',
    architecture:
      'Four distinct chambers (right/left atria and ventricles) separated by interatrial and interventricular septa direct blood through four fibrous one-way valves. Coronary arteries arborize over the epicardium to nourish the myocardium directly.',
    physiology:
      'Intrinsic pacemaker cells in the sinoatrial (SA) node initiate electrical depolarization that sweeps across the atria, pauses briefly at the AV node, and triggers coordinated ventricular systole via the His-Purkinje network.',
    facts: [
      { label: 'Catalog Keys', value: 'heart + 5 vessels' },
      { label: 'Resting Rate', value: '60–100 BPM (typical adult)' },
      { label: 'Chambers', value: '4 (2 atria, 2 ventricles)' },
      { label: 'Dataset Note', value: 'Exterior mesh verified' },
    ],
    relatedKeys: ['lung_l', 'lung_r', 'aorta', 'coronary_arteries'],
    simulationId: 'cardiovascular',
    reference: 'Gray’s Anatomy for Students; Terminologia Anatomica (TA2)',
  },
  {
    slug: 'brain',
    index: '02',
    title: 'Brain',
    latin: 'Encephalon',
    systemId: 'nervous',
    primaryKeys: ['brain', 'cerebellum', 'brainstem', 'cranial_nerves'],
    accent: '#B88D7F',
    subtitle: 'Conscious perception, memory consolidation, and autonomic command.',
    overview:
      'Encased inside the rigid cranial vault and suspended in cerebrospinal fluid, the brain integrates sensory streams, orchestrates skilled motion, and maintains homeostasis.',
    architecture:
      'The paired cerebral hemispheres carry folded gyri and sulci maximizing cortical surface area. Beneath lie the cerebellum (coordination and posture) and brainstem (respiratory and cardiac rhythm nuclei).',
    physiology:
      'Billions of neurons communicate through rapid electrochemical action potentials and chemical synaptic transmission, forming dynamic networks reinforced by experience.',
    facts: [
      { label: 'Catalog Keys', value: 'brain, cerebellum, brainstem' },
      { label: 'Adult Mass', value: '~1.3–1.4 kg' },
      { label: 'Energy Demand', value: '~20% of resting O₂' },
      { label: 'Cranial Protection', value: 'skull + meninges' },
    ],
    relatedKeys: ['skull', 'spinal_cord', 'eye_l', 'eye_r'],
    simulationId: 'nervous',
    reference: 'Principles of Neural Science (Kandel et al.)',
  },
  {
    slug: 'lungs',
    index: '03',
    title: 'Lungs',
    latin: 'Pulmones',
    systemId: 'respiratory',
    primaryKeys: ['lung_l', 'lung_r', 'trachea', 'bronchi', 'larynx'],
    accent: '#B07C79',
    subtitle: 'Branching gas-exchange trees suspended inside pleural cavities.',
    overview:
      'The paired spongy lungs occupy the lateral thoracic cavities flanking the heart. The right lung contains three lobes; the left has two to accommodate the cardiac notch.',
    architecture:
      'Inspired air traverses the larynx, cartilaginous trachea, and dichotomous bronchi branching repeatedly into terminal bronchioles and thin-walled alveolar sacs.',
    physiology:
      'Downward contraction of the diaphragm expands thoracic volume, dropping alveolar pressure below atmospheric pressure so air flows inward. Oxygen and carbon dioxide diffuse passively across the alveolar-capillary membrane.',
    facts: [
      { label: 'Catalog Keys', value: 'lung_l, lung_r, bronchi, trachea' },
      { label: 'Right / Left Lobes', value: '3 right · 2 left' },
      { label: 'Primary Driver', value: 'Diaphragm contraction (inspiration)' },
      { label: 'Gas Exchange', value: 'Passive O₂ / CO₂ diffusion' },
    ],
    relatedKeys: ['diaphragm', 'heart', 'ribs_l', 'ribs_r'],
    simulationId: 'respiratory',
    reference: 'West’s Respiratory Physiology',
  },
  {
    slug: 'liver',
    index: '04',
    title: 'Liver',
    latin: 'Hepar',
    systemId: 'digestive',
    primaryKeys: ['liver', 'gallbladder'],
    accent: '#7A3D30',
    subtitle: 'The body’s principal metabolic, detoxifying, and synthetic gland.',
    overview:
      'Positioned tucked beneath the right dome of the diaphragm, the liver receives dual blood supply from both the nutrient-rich hepatic portal vein and the oxygen-rich hepatic artery.',
    architecture:
      'Internally organized into repeating hexagonal lobules centered on terminal hepatic venules, hepatocytes process solutes along radial sinusoids lined with phagocytic Kupffer cells.',
    physiology:
      'Synthesizes albumin and clotting factors, buffers blood glucose via glycogenolysis and gluconeogenesis, metabolizes pharmaceuticals, and secretes bile into the gallbladder.',
    facts: [
      { label: 'Catalog Keys', value: 'liver, gallbladder' },
      { label: 'Adult Mass', value: '~1.4–1.6 kg' },
      { label: 'Blood Supply', value: 'Portal vein + hepatic artery' },
      { label: 'Quadrant', value: 'Right upper abdomen' },
    ],
    relatedKeys: ['gallbladder', 'stomach', 'diaphragm', 'vena_cava_inferior'],
    simulationId: 'digestive',
    reference: 'Guyton & Hall Textbook of Medical Physiology',
  },
  {
    slug: 'kidneys',
    simulationId: 'renal',
    index: '05',
    title: 'Kidneys',
    latin: 'Renes',
    systemId: 'urinary',
    primaryKeys: ['kidney_l', 'kidney_r', 'ureter_l', 'ureter_r', 'adrenal_l', 'adrenal_r'],
    accent: '#873D3F',
    subtitle: 'Paired retroperitoneal filtration chambers regulating fluid equilibrium.',
    overview:
      'Resting against the posterior abdominal wall beside the lower thoracic and upper lumbar spine, the right kidney sits slightly lower than the left beneath the liver.',
    architecture:
      'Each kidney contains an outer cortex and inner medulla housing approximately one million nephrons converging into renal pyramids, calyces, and the descending ureter.',
    physiology:
      'Filters blood plasma across glomerular membranes, selectively reabsorbing glucose, amino acids, water, and electrolytes while excreting urea and excess acid.',
    facts: [
      { label: 'Catalog Keys', value: 'kidney_l/r, ureter_l/r, adrenal_l/r' },
      { label: 'Blood Flow', value: '~20–25% of cardiac output' },
      { label: 'Functional Unit', value: 'Nephron' },
      { label: 'Hormones', value: 'Renin & erythropoietin' },
    ],
    relatedKeys: ['bladder', 'aorta', 'vena_cava_inferior', 'adrenal_l'],
    reference: 'Brenner & Rector’s The Kidney; TA2',
  },
  {
    slug: 'stomach',
    index: '06',
    title: 'Stomach',
    latin: 'Gaster',
    systemId: 'digestive',
    primaryKeys: ['stomach', 'esophagus', 'pancreas'],
    accent: '#B56D5E',
    subtitle: 'Muscular enzymatic reservoir bridging swallowing and absorption.',
    overview:
      'Occupying the left upper abdominal quadrant, the J-shaped stomach temporarily holds ingested food while initiating chemical and mechanical breakdown into semifluid chyme.',
    architecture:
      'Four anatomical zones (cardia, fundus, body, pylorus) carry three smooth-muscle layers — oblique, circular, and longitudinal — enabling multidirectional churning.',
    physiology:
      'Parietal cells secrete hydrochloric acid and intrinsic factor; chief cells release pepsinogen. Controlled peristaltic jets pass chyme through the pyloric sphincter into the duodenum.',
    facts: [
      { label: 'Catalog Keys', value: 'stomach, esophagus' },
      { label: 'Luminal pH', value: '1.5–3.0 (fasting typical)' },
      { label: 'Muscle Layers', value: '3 smooth-muscle coats' },
      { label: 'Outlet Valve', value: 'Pyloric sphincter' },
    ],
    relatedKeys: ['esophagus', 'small_intestine', 'liver', 'pancreas', 'spleen'],
    simulationId: 'digestive',
    reference: 'Gray’s Anatomy for Students',
  },
  {
    slug: 'eyes',
    index: '07',
    title: 'Eyes',
    latin: 'Oculi',
    systemId: 'nervous',
    primaryKeys: ['eye_l', 'eye_r'],
    accent: '#54738C',
    subtitle: 'Paired optical transducers converting photons into cortical vision.',
    overview:
      'Suspended inside protective bony orbits cushioned by adipose tissue, the eyes focus electromagnetic wavelengths onto neural photoreceptors with rapid saccadic tracking.',
    architecture:
      'Three concentric tunics — fibrous sclera/cornea, vascular choroid/iris, and neural retina — frame the crystalline lens, aqueous humor, and vitreous chamber.',
    physiology:
      'Rods mediate scotopic low-light sensitivity while foveal cones resolve fine spatial detail and color opponency, relaying impulses via the optic nerve to the visual cortex.',
    facts: [
      { label: 'Catalog Keys', value: 'eye_l, eye_r' },
      { label: 'Photoreceptors', value: 'Rods & cones (retina)' },
      { label: 'Optic Relay', value: 'Cranial Nerve II' },
      { label: 'Depth Sense', value: 'Stereoscopic binocular vision' },
    ],
    relatedKeys: ['skull', 'brain', 'cranial_nerves'],
    reference: 'Adler’s Physiology of the Eye',
  },
  {
    slug: 'spine',
    index: '08',
    title: 'Spine',
    latin: 'Columna vertebralis',
    systemId: 'skeletal',
    primaryKeys: ['spine_cervical', 'spine_thoracic', 'spine_lumbar', 'spinal_cord'],
    accent: '#CFC4AF',
    subtitle: 'Flexible segmented pillar shielding the spinal cord.',
    overview:
      'Running along the posterior midline from cranial base to pelvis, the vertebral column combines axial load-bearing strength with controlled flexion, extension, and rotation.',
    architecture:
      'Divided in our verified dataset into cervical (C1–C7), thoracic (T1–T12), and lumbar (L1–L5) osseous assemblies cradling the cylindrical spinal cord within the vertebral canal.',
    physiology:
      'Alternating physiological curvatures (lordosis and kyphosis) distribute compressive forces like an elastic spring while intervertebral discs absorb dynamic shock.',
    facts: [
      { label: 'Catalog Keys', value: 'cervical, thoracic, lumbar + cord' },
      { label: 'Movable Segments', value: '24 presacral vertebrae' },
      { label: 'Primary Role', value: 'Axial load & CNS housing' },
      { label: 'Curves', value: 'Cervical, thoracic, lumbar, sacral' },
    ],
    relatedKeys: ['skull', 'ribs_l', 'ribs_r', 'pelvis', 'spinal_cord'],
    simulationId: 'muscular',
    reference: 'Terminologia Anatomica (TA2); Gray’s Anatomy',
  },
];
