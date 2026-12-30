import type { Level, System } from './practical';

export interface Lesson {
  id: string;
  system: System;
  level: Level;
  title: string;
  objective: string;
  targets: [string, string, string];
  relationship: string;
  // The final question asks for the third target among the three just studied.
  transfer: string;
}

type Script = [title: string, objective: string, targets: Lesson['targets'], relationship: string, transfer: string];
const scripts: Record<System, [Script, Script, Script]> = {
  cardiovascular: [
    ['Into the right heart', 'Trace venous return from the upper body to the chamber that pumps blood toward the lungs.',
      ['b_superior_vena_cava', 'b_right_atrium', 'b_right_ventricle'],
      'Blood enters the right atrium through the venae cavae. It crosses the tricuspid valve into the right ventricle before leaving through the pulmonary valve.',
      'After blood crosses the tricuspid valve, which chamber receives it?'],
    ['Across the pulmonary circuit', 'Connect right ventricular outflow to the return of oxygenated blood.',
      ['b_right_ventricle', 'b_pulmonary_trunk', 'b_left_atrium'],
      'The pulmonary trunk divides into arteries to the lungs. After gas exchange, pulmonary veins return blood to the left atrium. The lung capillaries and veins are not shown on this plate.',
      'Which chamber is immediately upstream of the mitral valve?'],
    ['Two pumps in series', 'Compare ventricular pressure demands and relate them to systemic outflow.',
      ['b_right_ventricle', 'b_left_atrium', 'b_left_ventricle'],
      'The right ventricle drives the low-pressure pulmonary circuit. The left atrium receives its return and fills the thicker-walled left ventricle, which works against higher systemic resistance.',
      'With equal stroke volumes, which chamber normally generates the highest systolic pressure?'],
  ],
  skeletal: [
    ['Contours of the face', 'Identify the forehead, cheek and mobile lower jaw.',
      ['b_frontal_bone', 'b_zygomatic_bone_l', 'b_mandible'],
      'The frontal and zygomatic bones meet at the outer orbital rim. Below them, the lower jaw moves against the temporal bones rather than the cheekbones.',
      'Which bone moves at the temporomandibular joints when the mouth opens?'],
    ['The cranial vault', 'Follow the roof of the skull from the coronal to the lambdoid suture.',
      ['b_frontal_bone', 'b_parietal_bone_l', 'b_occipital_bone'],
      'The coronal suture separates the frontal and parietal bones. Follow the parietal bone posteriorly to the lambdoid suture and the bone forming the back of the skull.',
      'Which bone is immediately posterior to the lambdoid suture?'],
    ['Arch and articulation', 'Distinguish the two parts of the zygomatic arch from the mobile part of the jaw joint.',
      ['b_zygomatic_bone_l', 'b_mandible', 'b_temporal_bone_l'],
      'The posterior part of the arch and the mandibular fossa belong to the same bone. The condyle of the mandible articulates with this fossa through a disc.',
      'Which bone contributes to both the zygomatic arch and the socket of the jaw joint?'],
  ],
  muscular: [
    ['The knee extensors', 'Distinguish three superficial members of the quadriceps on the left thigh.',
      ['b_rectus_femoris_l', 'b_vastus_lateralis_l', 'b_vastus_medialis_l'],
      'The central rectus femoris and the lateral and medial vasti converge on the patella. A fourth, deeper member, vastus intermedius, is not displayed.',
      'Which of these knee extensors lies closest to the opposite knee?'],
    ['Medial thigh routes', 'Compare a short adductor with two longer muscles reaching the medial tibia.',
      ['b_adductor_longus_l', 'b_gracilis_l', 'b_sartorius_l'],
      'Gracilis and sartorius both reach the pes anserinus on the medial tibia. Gracilis descends medially; sartorius approaches it diagonally from the lateral hip.',
      'Which muscle reaches the pes anserinus from the anterior superior iliac spine?'],
    ['One joint or two?', 'Infer joint actions from which joints a muscle crosses.',
      ['b_vastus_lateralis_l', 'b_sartorius_l', 'b_rectus_femoris_l'],
      'Vastus lateralis crosses the knee only. Sartorius and rectus femoris both flex the hip but pass on different sides of the knee axis, producing opposite actions there.',
      'Which of these muscles can raise the thigh while straightening the knee?'],
  ],
  nervous: [
    ['Along the brainstem', 'Trace the three divisions from superior to inferior.',
      ['b_midbrain','b_pons','b_medulla_oblongata'],
      'Below the midbrain, the pons bulges forward. The narrower medulla continues toward the spinal cord.',
      'Which part is continuous with the spinal cord?'],
    ['Coordinating movement', 'Relate the cerebellum to neighbouring brainstem regions.',
      ['b_medulla_oblongata','b_pons','b_cerebellum'],
      'The cerebellum lies posterior to the pons and medulla. Signals arriving through the pons contribute to movement coordination.',
      'Which posterior structure helps correct errors in movement?'],
    ['Relay and connection', 'Distinguish a sensory relay from an interhemispheric pathway.',
      ['b_midbrain','b_thalamus_l','b_corpus_callosum'],
      'The thalamus lies above the midbrain. The callosum arches over deeper structures and connects the hemispheres rather than relaying sensory signals to cortex.',
      'Which white matter structure links both hemispheres?'],
  ],
  respiratory: [
    ['Where the airway divides', 'Follow the trachea to the two main bronchi.',
      ['b_trachea','b_main_bronchus_l','b_main_bronchus_proper_r'],
      'The carina separates the two main bronchi. The right bronchus typically descends more steeply than the left.',
      'Which main bronchus is generally more vertical?'],
    ['From larynx to lung', 'Identify the laryngeal boundary and follow the airway toward the left hilum.',
      ['b_cricoid_cartilage','b_trachea','b_main_bronchus_l'],
      'The cricoid marks the lower larynx. The trachea descends into the chest, then the left main bronchus travels below the aortic arch.',
      'Which primary bronchus travels under the aortic arch?'],
    ['Segmental destinations', 'Relate two selected bronchial trees to upper-lobe territories.',
      ['b_main_bronchus_proper_r','b_apical_segmental_bronchial_tree_r','b_superior_lingular_bronchial_tree'],
      'The right apical branches supply the apex. Across the chest the superior lingular branches supply a part of the left upper lobe. Intervening branches are omitted.',
      'Which selected tree supplies part of the lingula?'],
  ],
  digestive: [
    ['From stomach to colon', 'Distinguish the gastric reservoir, first small-intestinal segment and right colon.',
      ['b_stomach', 'b_duodenum', 'b_ascending_colon'],
      'Chyme leaves the stomach for the duodenum. It must still traverse jejunum, ileum and caecum before the ascending colon. These intervening segments are omitted here.',
      'Which displayed segment is downstream of the ileocaecal junction?'],
    ['The route of bile', 'Separate the sites of bile synthesis, storage and delivery.',
      ['b_liver', 'b_gallbladder', 'b_duodenum'],
      'The liver makes bile. Between meals some bile enters the gallbladder; after a meal it can travel through the cystic and common bile ducts into the small intestine.',
      'Where does bile first mix with chyme after it leaves the stomach?'],
    ['Behind the stomach', 'Relate the posterior gastric surface and the duodenal curve to the pancreas.',
      ['b_stomach', 'b_duodenum', 'b_pancreas'],
      'The pancreas lies behind the stomach. Its head sits within the duodenal curve, close to the entry of the pancreatic duct and common bile duct.',
      'Which organ lies behind the gastric body and supplies bicarbonate to neutralize acidic chyme?'],
  ],
};

export const references: Record<System, string> = {
  skeletal: '7-2-the-skull', muscular: '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  cardiovascular: '19-1-heart-anatomy', nervous: '13-2-the-central-nervous-system',
  respiratory: '22-1-organs-and-structures-of-the-respiratory-system', digestive: '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder',
};
export const levels: Level[] = ['Beginner', 'Intermediate', 'Advanced'];
export const lessons: Lesson[] = (Object.keys(scripts) as System[]).flatMap(system =>
  scripts[system].map(([title, objective, targets, relationship, transfer], i) => ({
    id: system + '-' + levels[i].toLowerCase(), system, level: levels[i], title, objective, targets, relationship, transfer,
  })));
export const findLesson = (id?: string) => lessons.find(l => l.id === id);
