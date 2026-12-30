import { ATLAS_SYSTEMS } from './anatomyData';
import { zIndex, zParts } from './bodyAnatomy';

// Each discriminator must have exactly one answer among the six structures on its plate.
// Reading: OpenStax Anatomy & Physiology 2e, chapters 7, 11, 13, 19, 22 and 23.
const facts: Record<string, [clue: string, explanation: string, ...aliases: string[]]> = {
  b_mandible: ['Bears the lower teeth', 'The mandibular condyles meet the temporal bones at the jaw joints. The tooth-bearing part moves with the jaw.', 'lower jaw'],
  b_frontal_bone: ['Forms the forehead', 'The frontal bone also forms much of the roof of each orbit. Its posterior edge meets the parietal bones at the coronal suture.'],
  b_temporal_bone_l: ['Contains the external acoustic meatus', 'Look below the parietal bone, around the ear canal. The mandibular fossa here receives the head of the mandible.'],
  b_zygomatic_bone_l: ['Forms the prominence of the cheek', 'Its temporal process joins the temporal bone to form the zygomatic arch. It also contributes to the lateral orbital wall.', 'cheekbone'],
  b_parietal_bone_l: ['Meets its opposite partner at the sagittal suture', 'The paired parietal bones form much of the cranial roof. Each lies between the frontal and occipital bones.'],
  b_occipital_bone: ['Surrounds the foramen magnum', 'Turn to the back and base of the skull. The brainstem continues into the spinal cord through this large opening.'],

  b_left_atrium: ['Receives the pulmonary veins', 'This posterior chamber collects oxygenated blood from the lungs and empties through the mitral valve.'],
  b_right_atrium: ['Receives both venae cavae', 'Systemic venous blood enters this chamber before passing through the tricuspid valve.'],
  b_left_ventricle: ['Pumps blood into the aorta', 'This thick-walled chamber forms the apex of the heart and generates pressure for systemic circulation.'],
  b_right_ventricle: ['Pumps blood through the pulmonary valve', 'This chamber forms much of the anterior heart surface. Its outflow leads toward the lungs.'],
  b_pulmonary_trunk: ['Divides into the right and left pulmonary arteries', 'It leaves the right ventricle and carries oxygen-poor blood toward both lungs. An artery is defined by flow away from the heart.'],
  b_superior_vena_cava: ['Returns blood from the head and upper limbs to the heart', 'The brachiocephalic veins unite to form this large vessel, which enters the right atrium from above.', 'SVC'],

  b_trachea: ['Branches into the two main bronchi', 'C-shaped cartilage supports this airway. Its bifurcation lies between the lungs, above the heart.', 'windpipe'],
  b_main_bronchus_l: ['The primary airway directed toward the left hilum', 'This bronchus passes below the aortic arch on its way to the left lung.', 'left primary bronchus'],
  b_main_bronchus_proper_r: ['The more vertical primary airway in the adult', 'The right main bronchus is typically shorter and wider than the left. Its upper lobar branch arises early.', 'right main bronchus','right primary bronchus'],
  b_cricoid_cartilage: ['Forms a complete cartilage ring below the thyroid cartilage', 'The cricoid is the lowest laryngeal cartilage. Its inferior border marks the transition to the trachea.', 'cricoid'],
  b_apical_segmental_bronchial_tree_r: ['Branches toward the apex of the right upper lobe', 'The right apical segmental bronchus carries air into the superior part of the upper lobe.', 'right apical segmental bronchus'],
  b_superior_lingular_bronchial_tree: ['Supplies the superior portion of the lingula', 'The lingula belongs to the left upper lobe. Its superior segment receives this branching airway.', 'superior lingular bronchus'],

  b_liver: ['Produces bile', 'This large gland sits chiefly beneath the right dome of the diaphragm. Bile made by hepatocytes helps disperse dietary fats.'],
  b_gallbladder: ['Stores and concentrates bile', 'Look beneath the liver for this small sac. Its cystic duct joins the common hepatic duct to form the common bile duct.', 'gall bladder'],
  b_stomach: ['Churns food and secretes hydrochloric acid', 'This curved reservoir lies between the oesophagus and duodenum. Its muscular wall mixes food with gastric secretions.'],
  b_pancreas: ['Supplies digestive enzymes and bicarbonate-rich fluid', 'Its head sits within the C-shaped duodenum and its body extends behind the stomach. Its ducts drain into the duodenum.'],
  b_duodenum: ['Receives chyme directly from the pylorus', 'This first segment of the small intestine curves around the head of the pancreas and receives bile and pancreatic secretions.'],
  b_ascending_colon: ['Carries contents from the caecum toward the right colic flexure', 'This part of the large intestine ascends on the anatomical right before turning beneath the liver.'],

  b_rectus_femoris_l: ['Extends the knee and also flexes the hip', 'Unlike the vasti, this central quadriceps muscle crosses both the hip and knee joints.'],
  b_vastus_lateralis_l: ['Forms the lateral bulk of the quadriceps', 'This outer thigh muscle extends the knee through the quadriceps tendon, patella and patellar ligament.'],
  b_vastus_medialis_l: ['Forms the medial quadriceps bulge just above the patella', 'Its distal fibres help stabilize the patella medially during knee extension.'],
  b_sartorius_l: ['Crosses the anterior thigh diagonally from the anterior superior iliac spine', 'This long strap runs to the medial tibia. It flexes, abducts and laterally rotates the thigh and flexes the knee.'],
  b_gracilis_l: ['Adducts the thigh and crosses the knee to the medial tibia', 'This slender medial muscle spans two joints. It helps flex the knee as well as drawing the thigh inward.'],
  b_adductor_longus_l: ['Adducts the thigh from the pubis to the linea aspera without crossing the knee', 'This triangular muscle inserts on the femur. Contrast it with gracilis, which continues to the tibia.'],

  b_midbrain: ['Uppermost brainstem division', 'The midbrain sits above the pons and includes structures involved in orienting the eyes toward stimuli.'],
  b_pons: ['Bulging brainstem division between midbrain and medulla', 'The pons lies anterior to the cerebellum and carries information between cerebral and cerebellar circuits.'],
  b_medulla_oblongata: ['Continues into the spinal cord', 'The medulla is the lowest brainstem division. It contains important circuits for breathing and cardiovascular control.', 'medulla'],
  b_cerebellum: ['Coordinates movement behind the brainstem', 'The cerebellum compares sensory feedback with motor commands to refine timing, posture and balance.'],
  b_thalamus_l: ['Paired relay station shown on the anatomical left', 'The left thalamus relays multiple streams of information to cerebral cortex. The right counterpart is omitted.', 'left thalamus'],
  b_corpus_callosum: ['Large commissural bridge between cerebral hemispheres', 'This arch of white matter carries fibres between corresponding and related regions of the cerebral hemispheres.'],
};

export const plates = {
  skeletal: 'Skull', muscular: 'Left thigh', cardiovascular: 'Heart & great vessels',
  respiratory: 'Conducting airways', digestive: 'Abdominal viscera', nervous: 'Brain & brainstem',
};
export type System = keyof typeof plates;
export const systems = ATLAS_SYSTEMS.filter(s => s.id in plates);
export const formats = { locate: 'Locate in 3D', name: 'Name the highlight', choice: 'Multiple choice' };
export const seconds = { Beginner: 45, Intermediate: 30, Advanced: 20 };
export type Level = keyof typeof seconds;
export type Format = keyof typeof formats;
export interface Settings {
  strategy?: 'adaptive'|'missed'|'review'|'revision';
  system: System | 'all';
  mode: 'Practice' | 'Exam';
  level: Level;
  format: Format | 'mixed';
  count: number;
}
export interface Question { target: string; format: Format; options: string[] }
export interface Result extends Question {
  confidence?: import('../store/profile').Confidence;
  response: string | null;
  correct: boolean;
}
export interface Attempt {
  settings: Settings;
  date: string;
  score: number;
  items: Result[];
}
export const systemOf = (id: string) => zParts[id][2] as System;
export const candidates = (system: System) => Object.keys(facts).filter(id => systemOf(id) === system);
export const label = (id: string) => zIndex[id].label.trim();
export const clue = (id: string) => facts[id][0];
export const explanation = (id: string) => facts[id][1];

export function shuffle<T>(items: T[]): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

export function makeDeck(settings: Settings, revision?: Question[]): Question[] {
  const { system, count, level, format } = settings;
  // Balance mixed rounds across systems before taking a second target from any plate.
  const groups = shuffle(system === 'all' ? Object.keys(plates) as System[] : [system]).map(s => shuffle(candidates(s)));
  const targets = groups[0].flatMap((_, i) => groups.map(group => group[i])).slice(0, count);
  const types = shuffle(Object.keys(formats) as Format[]);
  const questions = revision ? shuffle(revision) : targets.map((target, i) => ({
    target, format: format === 'mixed' ? types[i % types.length] : format,
  }));
  return questions.map(({ target, format }) => {
    const others = shuffle(candidates(systemOf(target)).filter(id => id !== target));
    const size = format === 'choice' ? { Beginner: 3, Intermediate: 4, Advanced: 6 }[level] : 6;
    return { target, format, options: shuffle([target, ...others.slice(0, size - 1)]) };
  });
}

function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/ muscle(?= (?:l|left)$|$)/, '');
}

export function grade(q: Question, response: string | null): Result {
  let correct = response === q.target;
  if (q.format === 'name') {
    const side = q.target.endsWith('_r') ? 'right' : 'left';
    const name = label(q.target).replace(' (cavity)', '').replace(/ \([LR]\)$/, '');
    const aliases = [name, label(q.target), ...facts[q.target].slice(2)].map(normalize);
    const answer = normalize(response ?? '');
    const paired = /_main_bronchus/.test(q.target);
    correct = aliases.some(term => (answer === term && (!paired || term !== normalize(name))) ||
      (/_[lr]$/.test(q.target) && [`${side} ${term}`, `${term} ${side[0]}`, `${term} ${side}`].includes(answer)));
  }
  return { ...q, correct, response };
}
