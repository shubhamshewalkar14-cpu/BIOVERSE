import { useAtlasStore } from '../../store/useAtlasStore';
import { memo, useState } from 'react';
import { shuffle } from '../../data/practical';
import { concepts } from '../../store/profile';
import { useLearningStore } from '../../store/useLearningStore';
import type { Phase } from './engine';

export default memo(function ConceptCheck({
  id,
  phases,
  play,
}: {
  id: string;
  phases: Phase[];
  play: (running: boolean) => void;
}) {
  const [question, correct] = concepts[id];
  const [options, set] = useState<string[]>([]);
  const [answer, respond] = useState('');
  const start = () => {
    play(false);
    respond('');
    set(shuffle(phases.map((p) => p[1])));
  };
  return (
    <details
      className="phase-check"
      onToggle={(e) => {
        if (e.currentTarget.open) start();
        else set([]);
      }}
    >
      <summary>Check my understanding</summary>
      <p>{question}</p>
      {options.map((name) => (
        <button
          key={name}
          disabled={!!answer}
          onClick={() => {
            if (answer) return;
            respond(name);
            useLearningStore.getState().checkConcept(id, name === correct);
          }}
        >
          {name}
        </button>
      ))}
      {answer && (
        <>
          <p role="status">
            {answer === correct ? 'Correct' : 'Review'} · {correct}.{' '}
            {phases.find((p) => p[1] === correct)?.[2]}
          </p>
          <button onClick={start}>Try again</button>
          <button onClick={() => openProgress()}>My progress ↗</button>
        </>
      )}
    </details>
  );
});
function openProgress() {
  useAtlasStore.getState().setRoute('learn', 'progress');
}
