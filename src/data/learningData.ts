export interface GuidedLesson {
  id: string;
  index: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  systemId: string;
  title: string;
  objectives: string[];
  summary: string;
  body: string[];
  checkpointQuestion: string;
  checkpointAnswer: string;
  inspectKey: string;
  reference: string;
}

export const GUIDED_LESSONS: GuidedLesson[] = [
  {
    id: 'lesson-cardio-01',
    index: '01',
    level: 'Beginner',
    systemId: 'cardiovascular',
    title: 'Architecture of the Human Circulation',
    objectives: [
      'Distinguish pulmonary from systemic vascular circuits.',
      'Locate the heart, aorta, and venae cavae on the 3D specimen.',
    ],
    summary: 'How a single four-chambered pump drives two synchronized circuits in series.',
    body: [
      'Blood flows continuously around two linked loops. The right side of the heart pumps low-oxygen blood through the pulmonary vessels to the lungs.',
      'Freshly oxygenated blood returns to the left side of the heart, where the thick-walled left ventricle drives flow through the aorta to every systemic organ.',
    ],
    checkpointQuestion: 'Which vessel carries oxygenated blood out of the left ventricle?',
    checkpointAnswer: 'The Aorta — the body’s largest elastic artery.',
    inspectKey: 'heart',
    reference: 'Gray’s Anatomy for Students',
  },
  {
    id: 'lesson-resp-02',
    index: '02',
    level: 'Beginner',
    systemId: 'respiratory',
    title: 'Mechanics of Breathing & Gas Exchange',
    objectives: [
      'Trace air from larynx and trachea to both lungs.',
      'Explain how diaphragmatic contraction draws air inward.',
    ],
    summary: 'Negative thoracic pressure paired with passive alveolar diffusion.',
    body: [
      'Quiet inhalation is an active muscular process driven largely by the dome-shaped diaphragm flattening downward to increase thoracic volume.',
      'Quiet exhalation is largely passive as elastic recoil in lung tissue pushes air back through the bronchi and trachea.',
    ],
    checkpointQuestion: 'Why does the left lung have only two lobes while the right has three?',
    checkpointAnswer: 'To accommodate the cardiac notch where the heart projects leftward.',
    inspectKey: 'lung_l',
    reference: 'West’s Respiratory Physiology',
  },
  {
    id: 'lesson-skel-03',
    index: '03',
    level: 'Intermediate',
    systemId: 'skeletal',
    title: 'Axial Protection & Appendicular Leverage',
    objectives: [
      'Differentiate the axial skeleton from appendicular limb bones.',
      'Identify cervical, thoracic, and lumbar spinal assemblies.',
    ],
    summary: 'How mineralized bones shield soft viscera and transmit muscular torque.',
    body: [
      'The skull, sternum, ribs, and vertebral column comprise the axial core shielding the brain, spinal cord, heart, and lungs.',
      'The pelvis, clavicles, scapulae, humeri, and femora form lever arms enabling locomotion and manipulation.',
    ],
    checkpointQuestion: 'Which bone forms the anterior midline shield of the thoracic cage?',
    checkpointAnswer: 'The Sternum.',
    inspectKey: 'sternum',
    reference: 'Terminologia Anatomica (TA2)',
  },
  {
    id: 'lesson-neuro-04',
    index: '04',
    level: 'Intermediate',
    systemId: 'nervous',
    title: 'Central Neural Axis & Integration',
    objectives: [
      'Locate cerebrum, cerebellum, brainstem, and spinal cord.',
      'Relate gross regions to autonomic, motor, and cognitive functions.',
    ],
    summary: 'From cortical perception to brainstem life-support rhythms and spinal tracts.',
    body: [
      'Inside our verified CNS dataset, the cerebrum directs perception and voluntary planning while the cerebellum refines timing and balance.',
      'The brainstem links the brain to the spinal cord and houses vital nuclei controlling heart rate and breathing.',
    ],
    checkpointQuestion: 'Which posterior cranial structure fine-tunes balance and coordinated motion?',
    checkpointAnswer: 'The Cerebellum.',
    inspectKey: 'cerebellum',
    reference: 'Principles of Neural Science',
  },
  {
    id: 'lesson-digest-05',
    index: '05',
    level: 'Advanced',
    systemId: 'digestive',
    title: 'Hepatobiliary & Enteric Integration',
    objectives: [
      'Relate liver, gallbladder, pancreas, and small intestine.',
      'Explain the dual vascular inflow to the liver.',
    ],
    summary: 'Coordination between mechanical motility, acid proteolysis, and portal metabolism.',
    body: [
      'Unlike most organs, the liver receives both oxygenated hepatic arterial blood and nutrient-laden venous blood from the gastrointestinal tract via the portal system.',
      'Bile synthesized by hepatocytes concentrates inside the gallbladder before emulsifying lipids in the duodenum.',
    ],
    checkpointQuestion: 'Which accessory organ stores and concentrates bile produced by the liver?',
    checkpointAnswer: 'The Gallbladder.',
    inspectKey: 'liver',
    reference: 'Guyton & Hall Textbook of Medical Physiology',
  },
];

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'tf' | 'identify';
  prompt: string;
  options: string[];
  answerIdx: number;
  targetKey: string; // Guaranteed verified in open-anatomy-3d!
  explanation: string;
}

export const QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'q-heart-1',
    type: 'identify',
    prompt: 'Which verified structure pumps oxygenated blood directly into the systemic aorta?',
    options: ['Heart (left ventricle)', 'Liver', 'Spleen', 'Thymus'],
    answerIdx: 0,
    targetKey: 'heart',
    explanation: 'The left ventricle generates high systolic pressure to propel blood through the aortic valve.',
  },
  {
    id: 'q-bone-1',
    type: 'identify',
    prompt: 'Which long bone of the thigh is the longest and strongest bone in the human body?',
    options: ['Humerus (R)', 'Femur (L)', 'Clavicle (L)', 'Sternum'],
    answerIdx: 1,
    targetKey: 'femur_l',
    explanation: 'The femur transmits upper-body load from the pelvis to the knee joint.',
  },
  {
    id: 'q-lung-tf',
    type: 'tf',
    prompt: 'True or False: The left lung normally contains three lobes while the right contains two.',
    options: ['True', 'False'],
    answerIdx: 1,
    targetKey: 'lung_l',
    explanation: 'False — the right lung has three lobes; the left lung has two to make room for the heart.',
  },
  {
    id: 'q-diaphragm',
    type: 'mcq',
    prompt: 'What is the primary muscular partition whose downward contraction initiates quiet inhalation?',
    options: ['Intercostals (L)', 'Diaphragm', 'Abdominal Wall Muscles', 'Pelvic Floor'],
    answerIdx: 1,
    targetKey: 'diaphragm',
    explanation: 'Contraction flattens the diaphragm, lowering intrathoracic pressure and drawing air inward.',
  },
  {
    id: 'q-cerebellum',
    type: 'mcq',
    prompt: 'Which CNS structure sits in the posterior cranial fossa and coordinates balance and motor timing?',
    options: ['Brainstem', 'Cerebellum', 'Pituitary', 'Cranial Nerves'],
    answerIdx: 1,
    targetKey: 'cerebellum',
    explanation: 'The cerebellum compares motor intent with proprioceptive feedback for smooth coordination.',
  },
  {
    id: 'q-gallbladder',
    type: 'mcq',
    prompt: 'Which organ stores and concentrates bile synthesized by the liver?',
    options: ['Pancreas', 'Spleen', 'Gallbladder', 'Appendix'],
    answerIdx: 2,
    targetKey: 'gallbladder',
    explanation: 'The gallbladder releases stored bile into the duodenum to emulsify dietary lipids.',
  },
  {
    id: 'q-bone-2',
    type: 'identify',
    prompt: 'Which osseous assembly protects the brain and forms the bony orbits?',
    options: ['Mandible', 'Skull', 'Scapula (L)', 'Pelvis'],
    answerIdx: 1,
    targetKey: 'skull',
    explanation: 'The skull (cranium) encases the encephalon, meninges, and orbital cavities.',
  },
  {
    id: 'q-kidney-tf',
    type: 'tf',
    prompt: 'True or False: Kidneys lie inside the anterior peritoneal cavity right behind the umbilicus.',
    options: ['True', 'False'],
    answerIdx: 1,
    targetKey: 'kidney_r',
    explanation: 'False — the kidneys are retroperitoneal organs positioned along the posterior abdominal wall.',
  },
  {
    id: 'q-trachea',
    type: 'mcq',
    prompt: 'Which cartilage-reinforced airway descends anteriorly to the esophagus before splitting into bronchi?',
    options: ['Trachea', 'Aorta', 'Vena Cava Superior', 'Sternum'],
    answerIdx: 0,
    targetKey: 'trachea',
    explanation: 'C-shaped hyaline cartilage rings keep the trachea patent during pressure swings.',
  },
  {
    id: 'q-thymus',
    type: 'mcq',
    prompt: 'Which mediastinal lymphoid organ is the primary site of T-lymphocyte maturation?',
    options: ['Spleen', 'Thymus', 'Adrenal (L)', 'Pancreas'],
    answerIdx: 1,
    targetKey: 'thymus',
    explanation: 'Bone-marrow precursors migrate to the thymus to mature into immunocompetent T cells.',
  },
];

export interface Flashcard {
  id: string;
  term: string;
  latin: string;
  system: string;
  definition: string;
  targetKey: string;
}

export const FLASHCARDS: Flashcard[] = [
  {
    id: 'fc-heart',
    term: 'Heart',
    latin: 'Cor',
    system: 'Cardiovascular',
    definition: 'Four-chambered muscular pump sustaining pulmonary and systemic pressure loops.',
    targetKey: 'heart',
  },
  {
    id: 'fc-aorta',
    term: 'Aorta',
    latin: 'Aorta',
    system: 'Cardiovascular',
    definition: 'Largest elastic artery emerging from the left ventricle to supply systemic beds.',
    targetKey: 'aorta',
  },
  {
    id: 'fc-diaphragm',
    term: 'Diaphragm',
    latin: 'Diaphragma',
    system: 'Respiratory',
    definition: 'Dome-shaped musculotendinous septum driving negative-pressure inhalation.',
    targetKey: 'diaphragm',
  },
  {
    id: 'fc-cerebellum',
    term: 'Cerebellum',
    latin: 'Cerebellum',
    system: 'Nervous',
    definition: 'Posterior cranial structure calibrating posture, equilibrium, and motor precision.',
    targetKey: 'cerebellum',
  },
  {
    id: 'fc-liver',
    term: 'Liver',
    latin: 'Hepar',
    system: 'Digestive',
    definition: 'Largest internal gland performing detoxification, glycogen buffering, and bile synthesis.',
    targetKey: 'liver',
  },
  {
    id: 'fc-kidney',
    term: 'Kidney',
    latin: 'Ren',
    system: 'Urinary',
    definition: 'Retroperitoneal filtration organ housing roughly one million nephrons regulating fluid balance.',
    targetKey: 'kidney_l',
  },
  {
    id: 'fc-sternum',
    term: 'Sternum',
    latin: 'Sternum',
    system: 'Skeletal',
    definition: 'Flat anterior thoracic bone anchoring ribs and clavicles to shield the mediastinum.',
    targetKey: 'sternum',
  },
  {
    id: 'fc-femur',
    term: 'Femur',
    latin: 'Femur',
    system: 'Skeletal',
    definition: 'Longest, strongest skeletal bone linking the pelvic acetabulum to the knee.',
    targetKey: 'femur_l',
  },
  {
    id: 'fc-spleen',
    term: 'Spleen',
    latin: 'Splen',
    system: 'Lymphatic',
    definition: 'Secondary lymphoid organ filtering senescent red blood cells and mounting immune responses.',
    targetKey: 'spleen',
  },
  {
    id: 'fc-pancreas',
    term: 'Pancreas',
    latin: 'Pancreas',
    system: 'Endocrine',
    definition: 'Mixed gland secreting duodenal digestive enzymes plus blood-glucose hormones insulin & glucagon.',
    targetKey: 'pancreas',
  },
];
