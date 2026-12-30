export interface ScaleLevel {
  id: string;
  index: string;
  power: string;
  unitLabel: string;
  name: string;
  latin: string;
  sourceType: 'verified-3d' | 'illustrative-schematic';
  sourceNote: string;
  description: string;
  organKey?: string;
  highlights: string[];
}

export const BEYOND_SCALES: ScaleLevel[] = [
  {
    id: 'macro',
    index: '01',
    power: '10⁰ m',
    unitLabel: '~1.74 meters',
    name: 'Whole Human Body',
    latin: 'Homo sapiens',
    sourceType: 'verified-3d',
    sourceNote: 'Verified BodyParts3D / MakeHuman surface & internal mesh assembly',
    description:
      'At macroscopic scale, integrated organ systems operate inside a single bipedal architecture balanced around gravity, pressure gradients, and thermal equilibrium.',
    highlights: ['128 male / 133 female verified meshes', 'Bilateral symmetry & axial spine', 'Six anatomical layers'],
  },
  {
    id: 'system',
    index: '02',
    power: '10⁻¹ m',
    unitLabel: '~0.45 meters',
    name: 'Cardiovascular System',
    latin: 'Systema cardiovasculare',
    sourceType: 'verified-3d',
    sourceNote: 'Verified open-anatomy-3d vascular tree + heart meshes',
    description:
      'A continuous closed hydraulic network branching from the elastic aortic arch through systemic arteries, capillary beds, and venous return trunks.',
    organKey: 'heart',
    highlights: ['22 vascular mesh groups', 'High-pressure arterial outflow', 'Low-pressure venous return'],
  },
  {
    id: 'organ',
    index: '03',
    power: '10⁻² m',
    unitLabel: '~0.12 meters',
    name: 'The Human Heart',
    latin: 'Cor',
    sourceType: 'verified-3d',
    sourceNote: 'Verified exterior heart & coronary_arteries GLB meshes',
    description:
      'A dense muscular pump lined externally by epicardial coronary vessels, sustaining pulsatile circulation at rest and under metabolic load.',
    organKey: 'heart',
    highlights: ['Four internal chambers', 'Coronary arterial supply', 'Intrinsic SA node pacemaker'],
  },
  {
    id: 'tissue',
    index: '04',
    power: '10⁻⁴ m',
    unitLabel: '~200 micrometers',
    name: 'Alveolar & Myocardial Tissue',
    latin: 'Textus alveolaris',
    sourceType: 'illustrative-schematic',
    sourceNote: 'Illustrative scientific schematic — not electron microscopy',
    description:
      'At tissue scale, specialized cell sheets coordinate collective work: thin type I pneumocytes form gas-exchange sacs, while intercalated discs synchronize cardiac muscle contraction.',
    highlights: ['Capillary-alveolar barrier (~0.5 µm)', 'Striated myofibril sheets', 'Passive diffusion geometry'],
  },
  {
    id: 'cell',
    index: '05',
    power: '10⁻⁵ m',
    unitLabel: '~10–100 micrometers',
    name: 'Neuron & Erythrocyte',
    latin: 'Neuron · Erythrocytus',
    sourceType: 'illustrative-schematic',
    sourceNote: 'Illustrative scientific schematic — cellular level model',
    description:
      'Single cells carry specialized silhouettes: biconcave red blood cells squeeze through narrow capillaries while multipolar neurons stretch axons across remarkable distances.',
    highlights: ['Saltatory impulse conduction', 'Hemoglobin oxygen binding', 'Selective plasma membrane'],
  },
  {
    id: 'organelle',
    index: '06',
    power: '10⁻⁶ m',
    unitLabel: '~0.5–5 micrometers',
    name: 'Mitochondria & Organelles',
    latin: 'Mitochondria · Nucleus',
    sourceType: 'illustrative-schematic',
    sourceNote: 'Illustrative scientific schematic — subcellular architecture',
    description:
      'Within the cytoplasm, folded mitochondrial cristae power ATP synthesis, ribosomes translate messenger RNA, and the nucleus archives the diploid genome.',
    highlights: ['Oxidative phosphorylation (ATP)', 'Double-membrane cristae', 'Chromatin nuclear envelope'],
  },
];

export interface JourneyStep {
  title: string;
  location: string;
  description: string;
  checkpointQ: string;
  options: string[];
  answerIdx: number;
  explanation: string;
  focusKey?: string;
}

export interface JourneyStory {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  accent: string;
  simulationTarget?: 'cardiovascular' | 'respiratory' | 'nervous' | 'digestive' | 'muscular';
  steps: JourneyStep[];
}

export const JOURNEY_STORIES: JourneyStory[] = [
  {
    id: 'rbc',
    index: '01',
    title: 'Journey of a Red Blood Cell',
    subtitle: 'Tracing a single circuit from right atrium to systemic capillary and back.',
    durationLabel: '5 Stages',
    accent: '#B83232',
    simulationTarget: 'cardiovascular',
    steps: [
      {
        title: 'Right Atrial Entry',
        location: 'Superior & Inferior Venae Cavae',
        description:
          'Deoxygenated venous blood returns from systemic tissues into the right atrium under low pressure before passing the tricuspid valve into the right ventricle.',
        checkpointQ: 'Which side of the heart receives deoxygenated systemic venous return?',
        options: ['Right atrium', 'Left atrium', 'Left ventricle'],
        answerIdx: 0,
        explanation: 'Both venae cavae empty deoxygenated blood directly into the right atrium.',
        focusKey: 'vena_cava_superior',
      },
      {
        title: 'Pulmonary Transit',
        location: 'Pulmonary Artery → Lung Capillaries',
        description:
          'Right ventricular systole drives blood through the pulmonary valve into paired lung capillaries, where hemoglobin releases CO₂ and binds inspired oxygen.',
        checkpointQ: 'What drives blood into the pulmonary circulation?',
        options: ['Left ventricle', 'Right ventricle', 'Aortic arch'],
        answerIdx: 1,
        explanation: 'The right ventricle pumps into the low-pressure pulmonary circuit.',
        focusKey: 'pulmonary_vessels',
      },
      {
        title: 'Left Heart Launch',
        location: 'Left Atrium → Left Ventricle → Aorta',
        description:
          'Freshly oxygenated blood enters the left atrium, fills the muscular left ventricle, and erupts through the aortic valve into the systemic aorta.',
        checkpointQ: 'Why is the left ventricular wall thicker than the right?',
        options: ['It pumps to higher systemic pressure', 'It holds twice the volume', 'It lacks valves'],
        answerIdx: 0,
        explanation: 'Systemic vascular resistance is far higher than pulmonary resistance.',
        focusKey: 'heart',
      },
      {
        title: 'Capillary Unloading',
        location: 'Systemic Arterioles & Tissue Beds',
        description:
          'Squeezing single-file through microscopic capillaries, oxygen diffuses down its concentration gradient to fuel cellular ATP production.',
        checkpointQ: 'Gas exchange with tissues occurs primarily across which vessel wall?',
        options: ['Elastic artery', 'Capillary endothelium', 'Vena cava'],
        answerIdx: 1,
        explanation: 'Capillaries are one-cell thick, permitting rapid passive diffusion.',
        focusKey: 'aorta',
      },
      {
        title: 'Venous Return',
        location: 'Systemic Veins → Heart',
        description:
          'Skeletal muscle contraction and one-way venous valves assist low-pressure return upward toward the thorax to restart the loop.',
        checkpointQ: 'Which mechanism helps return leg venous blood against gravity?',
        options: ['Skeletal muscle pump & venous valves', 'Aortic recoil alone', 'Bronchial cilia'],
        answerIdx: 0,
        explanation: 'Contracting calf muscles compress veins while valves prevent backflow.',
        focusKey: 'vena_cava_inferior',
      },
    ],
  },
  {
    id: 'oxygen',
    index: '02',
    title: 'Journey of Oxygen',
    subtitle: 'From atmospheric inhalation across the alveolar barrier to cellular respiration.',
    durationLabel: '4 Stages',
    accent: '#4F6B8A',
    simulationTarget: 'respiratory',
    steps: [
      {
        title: 'Negative-Pressure Inspiration',
        location: 'Diaphragm & Thoracic Cage',
        description:
          'Diaphragmatic contraction flattens the thoracoabdominal dome, expanding chest volume and drawing air through the upper airways.',
        checkpointQ: 'During quiet inhalation, the diaphragm moves:',
        options: ['Upward (relaxing)', 'Downward (contracting)', 'Remains stationary'],
        answerIdx: 1,
        explanation: 'Downward movement increases thoracic volume and lowers intrathoracic pressure.',
        focusKey: 'diaphragm',
      },
      {
        title: 'Conducting Airways',
        location: 'Larynx → Trachea → Bronchi',
        description:
          'Warmed, humidified, and filtered air descends along cartilaginous rings that prevent airway collapse.',
        checkpointQ: 'Which structure bifurcates into primary left and right bronchi?',
        options: ['Esophagus', 'Trachea', 'Aorta'],
        answerIdx: 1,
        explanation: 'The trachea splits at the carina into paired primary bronchi.',
        focusKey: 'trachea',
      },
      {
        title: 'Alveolar Diffusion',
        location: 'Alveoli ↔ Pulmonary Capillaries',
        description:
          'Oxygen crosses the ultra-thin respiratory membrane into hemoglobin while CO₂ moves outward into the alveolar space.',
        checkpointQ: 'Oxygen crosses the alveolar membrane via:',
        options: ['Active ATP pumping', 'Passive diffusion', 'Lymphatic drainage'],
        answerIdx: 1,
        explanation: 'Partial-pressure gradients drive rapid passive gas diffusion.',
        focusKey: 'lung_r',
      },
      {
        title: 'Mitochondrial Delivery',
        location: 'Systemic Tissues',
        description:
          'Dissociated oxygen serves as the final electron acceptor inside mitochondria, sustaining aerobic energy generation.',
        checkpointQ: 'Inside cells, oxygen is primarily consumed by:',
        options: ['Ribosomes', 'Mitochondria', 'Lysosomes'],
        answerIdx: 1,
        explanation: 'Mitochondrial electron transport relies on oxygen to synthesize ATP.',
        focusKey: 'lung_l',
      },
    ],
  },
  {
    id: 'food',
    index: '03',
    title: 'Journey of Food',
    subtitle: 'Mechanical breakdown, acid digestion, enzymatic hydrolysis, and absorption.',
    durationLabel: '4 Stages',
    accent: '#9C5C4E',
    simulationTarget: 'digestive',
    steps: [
      {
        title: 'Swallowing & Peristalsis',
        location: 'Pharynx → Esophagus',
        description:
          'Coordinated smooth-muscle contractions propel the chewed bolus downward through the posterior mediastinum past the diaphragm.',
        checkpointQ: 'Wave-like smooth muscle propulsion is called:',
        options: ['Peristalsis', 'Diffusion', 'Filtration'],
        answerIdx: 0,
        explanation: 'Peristaltic rings move swallowed food reliably into the stomach.',
        focusKey: 'esophagus',
      },
      {
        title: 'Gastric Churning',
        location: 'Stomach',
        description:
          'Acidic gastric juice denatures proteins while pepsin cleaves peptide bonds inside three overlapping muscular layers.',
        checkpointQ: 'The semifluid mixture leaving the stomach is termed:',
        options: ['Bile', 'Chyme', 'Plasma'],
        answerIdx: 1,
        explanation: 'Chyme passes through the pyloric sphincter into the duodenum.',
        focusKey: 'stomach',
      },
      {
        title: 'Enzymatic Absorption',
        location: 'Small Intestine + Liver/Pancreas',
        description:
          'Bile emulsifies fats while pancreatic enzymes hydrolyze carbohydrates and proteins for absorption across mucosal villi.',
        checkpointQ: 'Most nutrient absorption occurs within the:',
        options: ['Esophagus', 'Small intestine', 'Urinary bladder'],
        answerIdx: 1,
        explanation: 'Villi and microvilli give the small intestine immense absorptive surface area.',
        focusKey: 'small_intestine',
      },
      {
        title: 'Water Recovery',
        location: 'Colon',
        description:
          'Water and electrolytes are reclaimed along the large intestine before compacting residual material for elimination.',
        checkpointQ: 'A principal function of the colon is:',
        options: ['Water absorption', 'Gas exchange', 'Insulin secretion'],
        answerIdx: 0,
        explanation: 'The colon absorbs water/electrolytes and hosts commensal gut flora.',
        focusKey: 'colon',
      },
    ],
  },
  {
    id: 'impulse',
    index: '04',
    title: 'Journey of a Nerve Impulse',
    subtitle: 'Rapid electrochemical signaling from stimulus to synaptic release.',
    durationLabel: '4 Stages',
    accent: '#C4A862',
    simulationTarget: 'nervous',
    steps: [
      {
        title: 'Dendritic Integration',
        location: 'Dendrites & Soma',
        description:
          'Excitatory and inhibitory synaptic inputs sum at the axon hillock. Crossing threshold fires an all-or-none action potential.',
        checkpointQ: 'Action potentials are triggered once membrane potential crosses threshold at the:',
        options: ['Axon hillock', 'Myelin sheath', 'Synaptic cleft'],
        answerIdx: 0,
        explanation: 'The axon hillock contains a high density of voltage-gated sodium channels.',
        focusKey: 'brain',
      },
      {
        title: 'Saltatory Propagation',
        location: 'Myelinated Axon',
        description:
          'Insulating myelin forces ionic current to jump between Nodes of Ranvier, dramatically accelerating conduction speed.',
        checkpointQ: 'Myelin accelerates neural conduction by:',
        options: ['Allowing saltatory jumping between nodes', 'Blocking sodium entirely', 'Increasing axon mass'],
        answerIdx: 0,
        explanation: 'Voltage-gated channels regenerate the signal at each Node of Ranvier.',
        focusKey: 'spinal_cord',
      },
      {
        title: 'Synaptic Transmission',
        location: 'Axon Terminal',
        description:
          'Calcium influx triggers vesicles to release neurotransmitters across the microscopic cleft, opening postsynaptic receptors.',
        checkpointQ: 'Which ion triggers neurotransmitter vesicle fusion?',
        options: ['Calcium (Ca²⁺)', 'Iron (Fe²⁺)', 'Iodine (I⁻)'],
        answerIdx: 0,
        explanation: 'Presynaptic Ca²⁺ influx activates SNARE proteins for exocytosis.',
        focusKey: 'brainstem',
      },
      {
        title: 'Reflexive Output',
        location: 'Spinal Arc',
        description:
          'Protective spinal reflex arcs route sensory input through interneurons directly to motor neurons before conscious awareness completes.',
        checkpointQ: 'Spinal reflexes react quickly because they bypass:',
        options: ['Immediate conscious cortical routing', 'All motor neurons', 'Skeletal muscles'],
        answerIdx: 0,
        explanation: 'Synapsing inside the spinal cord shortens protective reaction latency.',
        focusKey: 'spinal_cord',
      },
    ],
  },
  {
    id: 'muscle',
    index: '05',
    title: 'Journey of Muscle Movement',
    subtitle: 'How neural intent translates into coordinated joint torque.',
    durationLabel: '4 Stages',
    accent: '#8E3B36',
    simulationTarget: 'muscular',
    steps: [
      {
        title: 'Motor Command',
        location: 'Motor Cortex → Spinal Cord',
        description:
          'Voluntary movement plans descend via corticospinal tracts to activate lower motor neurons innervating target muscle fibers.',
        checkpointQ: 'Voluntary skeletal muscle activation originates primarily in the:',
        options: ['Primary motor cortex', 'Gallbladder', 'Adrenal medulla'],
        answerIdx: 0,
        explanation: 'Upper motor neurons project downward to spinal motor pools.',
        focusKey: 'brain',
      },
      {
        title: 'Neuromuscular Trigger',
        location: 'Motor End Plate',
        description:
          'Acetylcholine triggers depolarization along the sarcolemma and releases calcium from the sarcoplasmic reticulum.',
        checkpointQ: 'Which intracellular ion exposes actin binding sites?',
        options: ['Calcium (Ca²⁺)', 'Potassium (K⁺)', 'Nitrogen'],
        answerIdx: 0,
        explanation: 'Ca²⁺ binds troponin, shifting tropomyosin away from actin binding sites.',
        focusKey: 'upper_arm_muscles_r',
      },
      {
        title: 'Sliding Filament Power',
        location: 'Sarcomeres',
        description:
          'ATP-energized myosin heads pull actin filaments toward the M-line, shortening the sarcomere and generating tension.',
        checkpointQ: 'Muscle contraction occurs by:',
        options: ['Actin & myosin filaments sliding past each other', 'Bone shortening', 'Nerve compression'],
        answerIdx: 0,
        explanation: 'Filament lengths stay constant while overlap increases.',
        focusKey: 'upper_arm_muscles_l',
      },
      {
        title: 'Antagonistic Coordination',
        location: 'Biceps vs. Triceps',
        description:
          'As the agonist (biceps) shortens to flex the elbow, reciprocal inhibition relaxes the antagonist (triceps) for fluid joint motion.',
        checkpointQ: 'During elbow flexion, the triceps acts as the:',
        options: ['Antagonist (relaxing)', 'Bone anchor', 'Primary flexor'],
        answerIdx: 0,
        explanation: 'Antagonistic pairs modulate speed, smoothness, and joint stability.',
        focusKey: 'humerus_r',
      },
    ],
  },
];

export interface DiseaseComparison {
  id: string;
  index: string;
  title: string;
  healthyLabel: string;
  affectedLabel: string;
  mechanism: string;
  visualDifferences: string[];
  disclaimer: string;
  reference: string;
}

export const DISEASE_COMPARISONS: DiseaseComparison[] = [
  {
    id: 'atherosclerosis',
    index: '01',
    title: 'Artery vs. Atherosclerosis',
    healthyLabel: 'Normal Elastic Artery',
    affectedLabel: 'Atherosclerotic Plaque',
    mechanism:
      'Chronic endothelial injury promotes lipid accumulation, macrophage foam cells, and fibrous plaque formation inside the intima, progressively narrowing the arterial lumen.',
    visualDifferences: [
      'Unobstructed wide circular lumen vs. eccentric crescent narrowing',
      'Smooth endothelial lining vs. lipid-core fibrous cap',
      'Elastic wall compliance vs. calcified arterial stiffening',
    ],
    disclaimer: 'Illustrative cross-section schematic for educational comparison only — not diagnostic.',
    reference: 'Robbins & Cotran Pathologic Basis of Disease',
  },
  {
    id: 'arthritis',
    index: '02',
    title: 'Joint vs. Osteoarthritis',
    healthyLabel: 'Healthy Synovial Joint',
    affectedLabel: 'Degenerative Cartilage Wear',
    mechanism:
      'Progressive breakdown of smooth hyaline articular cartilage exposes subchondral bone, narrows joint space, and promotes reactive bone spurs (osteophytes).',
    visualDifferences: [
      'Thick glassy cartilage buffer vs. thinned fissured surface',
      'Even joint space interval vs. asymmetric space narrowing',
      'Smooth cortical margins vs. marginal osteophyte lipping',
    ],
    disclaimer: 'Illustrative educational diagram — consult a qualified clinician for any medical concern.',
    reference: 'Gray’s Anatomy; Robbins & Cotran',
  },
  {
    id: 'osteoporosis',
    index: '03',
    title: 'Bone vs. Osteoporosis',
    healthyLabel: 'Healthy Trabecular Lattice',
    affectedLabel: 'Low-Density Osteoporotic Matrix',
    mechanism:
      'Imbalance favoring osteoclastic bone resorption over osteoblastic formation thins cortical shells and disconnects trabecular struts, lowering mechanical resilience.',
    visualDifferences: [
      'Dense interconnected bony trabeculae vs. widened porous voids',
      'Thick peripheral cortex vs. attenuated fragile shell',
      'High compressive tolerance vs. elevated fracture susceptibility',
    ],
    disclaimer: 'Illustrative structural density schematic — not clinical imaging or bone densitometry.',
    reference: 'NIH Osteoporosis Education Resources; Robbins & Cotran',
  },
  {
    id: 'steatosis',
    index: '04',
    title: 'Liver vs. Hepatic Steatosis',
    healthyLabel: 'Normal Hepatic Parenchyma',
    affectedLabel: 'Lipid-Infiltrated Fatty Liver',
    mechanism:
      'Excess triglyceride accumulation inside hepatocyte vacuoles enlarges individual cells and shifts gross parenchymal appearance from deep reddish-brown toward paler yellow-tan.',
    visualDifferences: [
      'Rich reddish-brown vascular tone vs. pale yellow-ochre hue',
      'Compact hexagonal hepatocyte plates vs. swollen lipid-vacuolated cells',
      'Sharp inferior border vs. slightly rounded enlarged contour',
    ],
    disclaimer: 'Illustrative educational comparison only — not a medical diagnostic tool.',
    reference: 'Robbins & Cotran Pathologic Basis of Disease',
  },
];
