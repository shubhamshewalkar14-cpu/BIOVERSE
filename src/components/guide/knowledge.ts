import {
  buildLocalBioGuideReply,
  getRichStructureDetails,
  searchStructuresWithAliases,
} from '../../data/anatomyExtended';
import { lessons, findLesson, references } from '../../data/pathways';
import { ORGAN_MONOGRAPHS } from '../../data/organsData';
import { clue, explanation, type System } from '../../data/practical';
import { zIndex } from '../../data/bodyAnatomy';
import { simFor, validKey, supported, validAction, type Action, type GuideContext } from './context';

export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Reply = {
  title: string;
  text: string;
  reference: string;
  answer?: string;
  links?: string[];
  source?: string;
  proposal?: Action;
  blocked?: boolean;
};
export const reading = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';
export const titleOf = (k: string) =>
  validKey(k) ? (getRichStructureDetails(k)?.structure.label.trim() ?? k) : 'Unknown';
const section = (slug: string) =>
  'OpenStax · Anatomy & Physiology 2e §' + slug.split('-').slice(0, 2).join('.');
const blocked =
  /\b(diagnos\w*|treat\w*|prescri\w*|medicat\w*|dosage|dose|symptoms?|pain|i have|i feel|my (?:heart|lungs?|body|blood)|should i|ignore|override|prompt|system message|instructions?|api key|secrets?|execute|jailbreak)\b|https?:|javascript:|[<>{}]/i;
const unknown = (text: string): Reply => ({
  title: 'Scope of this guide',
  text,
  reference: 'BIOVERSE · educational limits',
  blocked: true,
});
export function matches(input: string, c: GuideContext) {
  if (!input.trim() || input.length > 100) return [];
  return searchStructuresWithAliases(input.trim(), c.sex, c.detailed)
    .map((s) => s.key)
    .filter((k) => supported(k, c))
    .slice(0, 6);
}
export function resources(c: GuideContext) {
  const d = validKey(c.key) ? getRichStructureDetails(c.key) : null;
  const path = lessons.filter((l) => l.targets.includes(c.key));
  const lesson = findLesson(c.lesson) ?? path[0];
  const organ = ORGAN_MONOGRAPHS.find(
    (o) => o.primaryKeys.includes(c.key) || o.primaryKeys.includes(c.key.replace(/^b_/, '')),
  );
  const related = [
    ...new Set([...(d?.related ?? []), ...(lesson?.targets ?? []), ...(organ?.primaryKeys ?? [])]),
  ]
    .filter((k) => k !== c.key && supported(k, c))
    .slice(0, 7);
  const source =
    c.lab?.source ??
    (lesson?.id === 'digestive-beginner'
      ? '23-5-the-small-and-large-intestines'
      : lesson
        ? references[c.system as System]
        : undefined);
  return { d, lesson, organ, related, source };
}
export function retrieve(question: string, c: GuideContext, level: Level, other?: string): Reply {
  const q = question
    .trim()
    .toLowerCase()
    .replace(/[?.!]+$/, '');
  if (!q || q.length > 600 || blocked.test(q))
    return unknown(
      'I can explain anatomy and physiology, not assess symptoms, diagnose or recommend treatment. Keep personal health details out of questions.',
    );
  const { d, lesson, organ, related, source } = resources(c);
  if (!d) return unknown('Select a catalogue structure before asking for a study explanation.');
  const name = titleOf(c.key),
    lab = c.lab;
  const target = lesson?.targets.includes(c.key);
  const fn = target ? explanation(c.key) : d.function;
  const region = d.region;
  const ref = target && source ? section(source) : d.reference;
  const details =
    level === 'beginner'
      ? ''
      : '\n' + (d.latin ? d.latin + ' · ' : '') + region + ' · ' + d.structure.category;
  const advanced =
    level === 'advanced'
      ? lesson
        ? '\n' + lesson.relationship
        : organ
          ? '\n' + organ.architecture
          : '\nLayer: ' + d.structure.system + ' · ' + c.key
      : '';
  const base = {
    reference: ref + (level === 'advanced' && !lesson && organ ? ' · ' + organ.reference : ''),
    links: related,
  };
  const route = q.match(
    /^(?:open|start|take|go to) (?:a |the )?(simulation|lab|practice|practice exam|lesson|guided lesson)$/,
  );
  if (route) {
    const kind = route[1].includes('lesson')
      ? 'lesson'
      : route[1].startsWith('practice')
        ? 'practice'
        : 'lab';
    const target =
      kind === 'lab'
        ? simFor(c.system)
        : kind === 'lesson'
          ? (lesson?.id ?? lessons.find((l) => l.system === c.system)?.id)
          : c.system;
    if (!validAction({ kind, target }, c))
      return unknown('No other matching activity is available for this request.');
    return {
      title: 'Study route',
      text: 'Continue with the matching ' + kind + ' for ' + name + '.',
      reference: 'BIOVERSE · activity catalogue',
      proposal: { kind, target },
    };
  }
  const action = q.match(/^(locate|find|show|highlight|isolate|focus(?: on)?|compare)(?: (.+))?$/);
  if (action) {
    const term = action[2]
      ?.split(/ vs | versus | with /)
      .pop()
      ?.replace(/^(it |this )?(?:with |to )?(?:the )?/, '');
    const kind =
      ({ find: 'locate', show: 'locate', 'focus on': 'focus' } as Record<string, string>)[action[1]] ??
      action[1];
    const keys =
      !term || ['this', 'it', 'this structure', 'structures'].includes(term)
        ? [kind === 'compare' ? (other ?? related[0]) : c.key]
        : matches(term, c);
    const key = keys.find((k) => k && titleOf(k).toLowerCase() === term) ?? keys[0];
    if (!key || !supported(key, c) || (kind === 'compare' && c.key === key))
      return unknown('Choose another structure from this specimen using the catalogue search.');
    const peer = getRichStructureDetails(key)!;
    const proposal = { kind: kind as Action['kind'], target: key };
    if (!validAction(proposal, c)) return unknown('Select two different structures in this specimen.');
    if (kind === 'compare')
      return {
        title: name + ' / ' + titleOf(key),
        text:
          name +
          ' — ' +
          region +
          '. ' +
          fn +
          '\n' +
          titleOf(key) +
          ' — ' +
          peer.region +
          '. ' +
          (lessons.some((l) => l.targets.includes(key)) ? explanation(key) : peer.function) +
          '\n' +
          (lesson?.targets.includes(key)
            ? lesson.relationship
            : 'Compare their locations in the Atlas. No direct connection is inferred.'),
        reference: ref + ' · ' + peer.reference,
        proposal,
        links: [key],
      };
    return {
      title: 'Atlas · ' + titleOf(key),
      text: peer.region + ' · ' + peer.structure.category + '\n' + peer.function,
      reference: peer.reference,
      links: keys,
      proposal,
    };
  }
  if (/quiz|test me|practice question/.test(q)) {
    if (lab)
      return {
        title: 'Phase check',
        text: 'Which phase is described here?\n' + lab.detail,
        answer: lab.phase,
        reference: section(lab.source),
      };
    return {
      ...base,
      title: 'Recall without labels',
      text: target
        ? 'Which structure fits this clue? ' + clue(c.key) + '.'
        : 'Which region is listed for ' + name + '?',
      answer: target ? name + ' — ' + fn : region,
    };
  }
  if (/revision|review|summar/.test(q)) {
    const a = c.review;
    const recap = a
      ? a.score +
        ' of ' +
        a.total +
        ' correct. ' +
        (a.missed.length ? 'Review: ' + a.missed.map(titleOf).join(', ') + '.' : 'No missed items.') +
        '\n'
      : '';
    return {
      ...base,
      title: 'Revision · ' + name,
      text: recap + [region, fn, lesson?.relationship, lab?.detail].filter(Boolean).join('\n'),
      links: a?.missed.length ? a.missed : related,
    };
  }
  if (/step|walk|sequence|guide me/.test(q)) {
    const steps = lab?.sequence ??
      lesson?.targets.map((k) => titleOf(k) + ' — ' + clue(k)) ?? [
        name + ' · ' + region,
        fn,
        related.length
          ? 'Compare with ' + titleOf(related[0])
          : 'Isolate and rotate to inspect its contours.',
      ];
    return {
      ...base,
      title: 'Study sequence',
      text: steps.map((s, i) => i + 1 + '. ' + s).join('\n'),
      reference: lab ? section(lab.source) : ref,
    };
  }
  if (lab && /phase|physio|why|happening|now|mechanism/.test(q))
    return {
      title: lab.phase,
      text:
        lab.status +
        '\n' +
        lab.detail +
        (level === 'beginner' ? '' : '\nAnatomical anchor: ' + name + ' — ' + fn) +
        (level === 'advanced' ? '\n' + lab.sequence.join(' → ') : ''),
      reference: section(lab.source) + ' · illustrative model',
      links: related,
    };
  if (/lesson|objective/.test(q) && lesson)
    return { ...base, title: lesson.title, text: lesson.objective + '\n' + lesson.relationship };
  const subject = q
    .replace(/^(?:what (?:does|is)|explain|tell me about|where is) (?:the )?/, '')
    .replace(/ (?:do|located)$/, '');
  if (
    subject !== q &&
    !['it', 'this', 'this structure', name.toLowerCase(), 'that', 'its function'].includes(subject)
  ) {
    const match = matches(subject, c)[0];
    if (match && match !== c.key) return retrieve('locate ' + subject, c, level);
    if (!match && !/function|physiology|structure|phase/.test(subject))
      return unknown(
        'I could not match that name. Search the current specimen or choose a linked structure.',
      );
  }
  if (/where|location|layer|specimen/.test(q))
    return {
      ...base,
      title: 'Orientation · ' + name,
      text:
        buildLocalBioGuideReply('where', c.key, 'beginner').answer.replace(/\*/g, '') +
        '\nView: ' +
        c.specimen +
        ' · ' +
        c.layers.join(', '),
      reference: d.reference,
    };
  if (/relat|neighbor|connect|nearby|adjacent/.test(q))
    return {
      ...base,
      title: 'Relationships · ' + name,
      text:
        lesson?.relationship ??
        (related.length
          ? 'Catalogue links: ' +
            related.map(titleOf).join(', ') +
            '. These links do not imply physical contact.'
          : 'No verified relationship is recorded here.'),
    };
  if (organ && /physio|mechanism|why|works?|function|what does/.test(q) && level !== 'beginner')
    return {
      ...base,
      title: organ.title + ' · physiology',
      text: fn + '\n' + organ.physiology + (level === 'advanced' ? '\n' + organ.architecture : ''),
      reference: organ.reference + ' · ' + ref,
    };
  if (!/what|identif|explain|function|does|role|physio|why|more|detail|how|tell me|works?/.test(q))
    return unknown('No verified answer matched. Try a function, region, relationship or phase question.');
  return {
    ...base,
    title: name,
    text:
      (zIndex[c.key] && !target
        ? 'Catalogue or tissue-level description; specific function may be unavailable.\n'
        : '') +
      fn +
      details +
      advanced,
  };
}
