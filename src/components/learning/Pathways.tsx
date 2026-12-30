import { useState } from 'react';
import { ArrowUpRight, Bookmark, Check } from 'lucide-react';
import { ATLAS_SYSTEMS } from '../../data/anatomyData';
import { findLesson, lessons, type Lesson } from '../../data/pathways';
import { useLearningStore } from '../../store/useLearningStore';
import { useAtlasStore } from '../../store/useAtlasStore';
import './pathways.css';

export function SaveLesson({ lesson }: { lesson: Lesson }) {
  const saved = useLearningStore(s => s.savedGuides.includes(lesson.id));
  const toggle = useLearningStore(s => s.bookmarkGuide);
  return <button type="button" className="save-lesson" aria-label={'Bookmark ' + lesson.title}
    title={saved ? 'Remove bookmark' : 'Bookmark lesson'} aria-pressed={saved} onClick={() => toggle(lesson.id)}>
    <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
  </button>;
}

export function Pathways() {
  const open = useAtlasStore(s => s.setRoute);
  const { guides, guideHistory } = useLearningStore();
  const recent = findLesson(Object.keys(guides).sort((a,b) => guides[b].updated.localeCompare(guides[a].updated))[0]);
  const [system, select] = useState(recent?.system ?? 'cardiovascular');
  const done = new Set(guideHistory.map(h => h.id));
  const pathway = lessons.filter(l => l.system === system);
  return <section className="paths" aria-label="3D learning pathways">
    <div className="paths-title">
      <h2>Guided <em>anatomy</em></h2>
      {recent ? <button onClick={() => open('learn', recent.id)}>Resume: {recent.title} ↗</button>
        : <span>{done.size} of {lessons.length} lessons completed</span>}
    </div>
    <div className="paths-body">
      <div role="group" aria-label="Choose a pathway" className="path-index">
        {ATLAS_SYSTEMS.map(s => {
          const track = lessons.filter(l => l.system === s.id);
          return track.length > 0 && <button key={s.id} aria-pressed={s.id === system} onClick={() => select(track[0].system)}>
            <small>{s.index}</small>{s.name}<small>{track.filter(l => done.has(l.id)).length} of {track.length}</small>
          </button>;
        })}
      </div>
      <div className="path-lessons">
        {pathway.map(l => <div key={l.id}>
          <button onClick={() => open('learn', l.id)}>
            <small>{l.level} {done.has(l.id) && <><Check size={14} /> Completed</>}</small>
            <strong>{l.title}</strong>
            <span>{l.objective}</span>
            <b>{guides[l.id] ? 'Resume' : done.has(l.id) ? 'Review' : 'Start'} <ArrowUpRight size={17} /></b>
          </button>
          <SaveLesson lesson={l} />
        </div>)}
      </div>
    </div>
  </section>;
}

export function GuideHistory() {
  const { guides, savedGuides, guideHistory, resetGuides } = useLearningStore();
  const open = useAtlasStore(s => s.setRoute);
  return <section className="guide-history">
    <h2>Guided anatomy · {new Set(guideHistory.map(h => h.id)).size} of {lessons.length} completed</h2>
    {lessons.filter(l => guides[l.id] || savedGuides.includes(l.id)).map(l => <div key={l.id}>
      <button onClick={() => open('learn', l.id)}>{l.title} · {guides[l.id] ? 'Resume step ' + (guides[l.id].step + 1) : 'Saved'} ↗</button>
      <SaveLesson lesson={l} />
    </div>)}
    <h3>Lesson history</h3>
    {!guideHistory.length && <p>No 3D lessons completed yet.</p>}
    {guideHistory.map(h => <div key={h.date}>
      <button onClick={() => open('learn', h.id)}>{findLesson(h.id)?.title} ↗</button>
      <span>{new Date(h.date).toLocaleDateString()} · {3 - h.missed.length}/3</span>
    </div>)}
    <button className="underline" onClick={() => {
      if (window.confirm('Remove guided lesson positions, bookmarks and history? Readings and practicals will stay.')) resetGuides();
    }}>Reset guided learning</button>
  </section>;
}
