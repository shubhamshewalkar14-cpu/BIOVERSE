import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Check, RotateCcw } from 'lucide-react';
import { TopModuleNav } from './TopModuleNav';
import { FLASHCARDS, GUIDED_LESSONS, QUIZ_BANK } from '../data/learningData';
import { useAtlasStore } from '../store/useAtlasStore';
import { useLearningStore } from '../store/useLearningStore';
import { findLesson } from '../data/pathways';
import { Pathways } from './learning/Pathways';

const Progress = React.lazy(() => import('./learning/Progress'));
const GuidedLesson = React.lazy(() => import('./learning/GuidedLesson'));

type LearnTab = 'lessons' | 'quiz' | 'flashcards' | 'progress';

export const LearningHub: React.FC = () => {
  const enterAtlas = useAtlasStore((s) => s.enterAtlas);
  const setRoute = useAtlasStore((s) => s.setRoute);
  const slug = useAtlasStore(s => s.guideId);
  const lesson = findLesson(slug);
  const completedLessons = useLearningStore((s) => s.completedLessons);
  const masteredCards = useLearningStore((s) => s.masteredCards);
  const toggleLessonComplete = useLearningStore((s) => s.toggleLessonComplete);
  const markCard = useLearningStore((s) => s.markCard);
  const recordQuizAttempt = useLearningStore((s) => s.recordQuizAttempt);
  const tab: LearnTab = slug === 'progress' || slug === 'quiz' || slug === 'flashcards' ? slug : 'lessons';
  const [activeLessonId, setActiveLessonId] = useState(GUIDED_LESSONS[0].id);
  const [showLessonAnswer, setShowLessonAnswer] = useState(false);

  // Quiz state
  const [qIdx, setQIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrongKeys, setWrongKeys] = useState<string[]>([]);
  const [quizDone, setQuizDone] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Flashcards state
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (tab !== 'quiz' || quizDone) return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [tab, quizDone]);

  const activeLesson =
    GUIDED_LESSONS.find((l) => l.id === activeLessonId) ?? GUIDED_LESSONS[0];
  const currentQ = QUIZ_BANK[qIdx];
  const currentCard = FLASHCARDS[cardIdx];

  const handleAnswerQuiz = (optIdx: number) => {
    if (pickedOption !== null) return;
    setPickedOption(optIdx);
    if (optIdx === currentQ.answerIdx) {
      setScore((s) => s + 1);
    } else {
      setWrongKeys((prev) => [...prev, currentQ.targetKey]);
    }
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 < QUIZ_BANK.length) {
      setQIdx((i) => i + 1);
      setPickedOption(null);
    } else {
      setQuizDone(true);
      recordQuizAttempt(score, QUIZ_BANK.length, wrongKeys);
    }
  };

  const handleRestartQuiz = () => {
    setQIdx(0);
    setPickedOption(null);
    setScore(0);
    setWrongKeys([]);
    setQuizDone(false);
    setElapsedSec(0);
  };

  if (lesson) return <GuidedLesson key={lesson.id} lesson={lesson} />;

  return (
    <div className="min-h-screen bg-[#F2EFE8] text-[#101010] flex flex-col">
      <TopModuleNav tone="light" activeRoute="learn" />

      <div className="mx-auto w-full max-w-[1480px] flex-1 px-5 md:px-10 py-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#101010]/16 pb-6">
          <div>
            <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#a52c2c] mb-2">
              Learning Studio
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.04em] uppercase">
              Study &amp; Recall
            </h1>
          </div>

          <button type="button" onClick={() => setRoute('exam')} className="flex items-center gap-3 bg-[#b83232] text-white px-4 py-3 font-mono-sci text-xs uppercase tracking-widest cursor-pointer">
            3D Anatomy Practical <ArrowUpRight size={16} />
          </button>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Learning modules">
            {([
              ['lessons', 'Guided Lessons'],
              ['quiz', 'Interactive Quiz'],
              ['flashcards', 'Flashcards'],
              ['progress', 'My Progress'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setRoute('learn', id === 'lessons' ? undefined : id)}
                className={`border px-3.5 py-2 font-mono-sci text-[10px] tracking-[0.14em] uppercase cursor-pointer ${
                  tab === id
                    ? 'border-[#101010] bg-[#101010] text-[#F2EFE8]'
                    : 'border-[#101010]/18 text-[#5E5951] hover:text-[#101010]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* GUIDED LESSONS */}
        {tab === 'lessons' && <>
          <Pathways />
          <h2 className="font-display text-3xl tracking-tight">Companion readings</h2>
        </>}
        {tab === 'lessons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 divide-y divide-[#101010]/14 border-t border-b border-[#101010]/14">
              {GUIDED_LESSONS.map((l) => {
                const done = completedLessons.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setActiveLessonId(l.id);
                      setShowLessonAnswer(false);
                    }}
                    className={`w-full text-left py-4 px-3 transition-colors cursor-pointer ${
                      l.id === activeLesson.id ? 'bg-[#E6DFD2]' : 'hover:bg-[#E6DFD2]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono-sci text-[9px] uppercase tracking-[0.14em] text-[#5E5951]">
                      <span>
                        {l.index} · {l.level}
                      </span>
                      {done && <span className="text-[#2d6a4f] font-medium">Completed</span>}
                    </div>
                    <p className="font-display text-lg font-medium mt-1 leading-snug">{l.title}</p>
                  </button>
                );
              })}
            </div>

            <article className="lg:col-span-8 space-y-6">
              <div>
                <p className="font-mono-sci text-[10px] tracking-[0.18em] uppercase text-[#a52c2c]">
                  {activeLesson.level} · {activeLesson.systemId}
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-medium tracking-[-0.03em] mt-1">
                  {activeLesson.title}
                </h2>
                <p className="font-serif-editorial italic text-xl text-[#5E5951] mt-1">
                  {activeLesson.summary}
                </p>
              </div>

              <div className="border-l-2 border-[#B83232] pl-4 space-y-1">
                <p className="font-mono-sci text-[9px] uppercase tracking-[0.16em] text-[#5E5951]">
                  Learning Objectives
                </p>
                {activeLesson.objectives.map((o) => (
                  <p key={o} className="text-sm text-[#2F2B26]">
                    — {o}
                  </p>
                ))}
              </div>

              <div className="space-y-4 text-[15px] leading-relaxed text-[#38342F] max-w-2xl">
                {activeLesson.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              <div className="bg-[#E6DFD2] border border-[#101010]/14 p-5 space-y-3 max-w-2xl">
                <p className="font-mono-sci text-[9.5px] uppercase tracking-[0.16em] text-[#a52c2c]">
                  Knowledge Checkpoint
                </p>
                <p className="font-display text-base font-medium">
                  {activeLesson.checkpointQuestion}
                </p>
                {showLessonAnswer ? (
                  <p className="text-sm text-[#2F2B26] border-t border-[#101010]/12 pt-3">
                    {activeLesson.checkpointAnswer}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowLessonAnswer(true)}
                    className="border-b border-[#101010]/40 pb-0.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] cursor-pointer"
                  >
                    Reveal Answer
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => toggleLessonComplete(activeLesson.id)}
                  className={`inline-flex items-center gap-2 px-5 py-3 font-mono-sci text-[10px] uppercase tracking-[0.15em] cursor-pointer ${
                    completedLessons.includes(activeLesson.id)
                      ? 'bg-[#2d6a4f] text-[#F2EFE8]'
                      : 'bg-[#101010] text-[#F2EFE8] hover:bg-[#B83232]'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  {completedLessons.includes(activeLesson.id) ? 'Lesson Completed' : 'Mark Complete'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    enterAtlas({
                      systemId: activeLesson.systemId,
                      selectedKey: activeLesson.inspectKey,
                    })
                  }
                  className="inline-flex items-center gap-2 border border-[#101010]/30 px-5 py-3 font-mono-sci text-[10px] uppercase tracking-[0.15em] hover:border-[#B83232] hover:text-[#a52c2c] cursor-pointer"
                >
                  Explore in 3D Atlas <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="font-mono-sci text-[9px] text-[#5E5951]">
                Reference: {activeLesson.reference}
              </p>
            </article>
          </div>
        )}

        {/* INTERACTIVE QUIZ */}
        {tab === 'quiz' && (
          <div className="max-w-2xl space-y-6">
            {quizDone ? (
              <div className="border border-[#101010]/16 bg-[#E6DFD2] p-8 space-y-5">
                <p className="font-mono-sci text-[10px] uppercase tracking-[0.2em] text-[#a52c2c]">
                  Assessment Complete
                </p>
                <h2 className="font-display text-5xl font-medium tracking-[-0.04em]">
                  {score} / {QUIZ_BANK.length}
                </h2>
                <p className="font-mono-sci text-xs text-[#5E5951]">
                  Elapsed time: {elapsedSec}s · Saved locally to your progress log.
                </p>
                {wrongKeys.length > 0 && (
                  <div className="border-t border-[#101010]/14 pt-4">
                    <p className="font-mono-sci text-[9.5px] uppercase tracking-[0.14em] text-[#a52c2c] mb-2">
                      Review These Structures in 3D
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {Array.from(new Set(wrongKeys)).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => enterAtlas({ selectedKey: k })}
                          className="border border-[#101010]/25 px-3 py-1 font-mono-sci text-[10px] hover:border-[#B83232] cursor-pointer"
                        >
                          {k} ↗
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleRestartQuiz}
                  className="inline-flex items-center gap-2 bg-[#101010] text-[#F2EFE8] px-6 py-3 font-mono-sci text-[10px] uppercase tracking-[0.16em] hover:bg-[#B83232] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between font-mono-sci text-[10px] uppercase tracking-[0.16em] text-[#5E5951]">
                  <span>
                    Question {qIdx + 1} of {QUIZ_BANK.length} · {currentQ.type}
                  </span>
                  <span className="tabular-nums">
                    Score {score} · {elapsedSec}s
                  </span>
                </div>

                <h2 className="font-display text-2xl md:text-3xl font-medium leading-snug">
                  {currentQ.prompt}
                </h2>

                <div className="space-y-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const isPicked = pickedOption === idx;
                    const isCorrect = idx === currentQ.answerIdx;
                    let cls = 'border-[#101010]/22 hover:border-[#101010]';
                    if (pickedOption !== null) {
                      if (isCorrect) cls = 'border-[#2d6a4f] bg-[#2d6a4f]/12 font-medium';
                      else if (isPicked) cls = 'border-[#B83232] bg-[#B83232]/12';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleAnswerQuiz(idx)}
                        className={`w-full text-left border px-5 py-3.5 text-sm transition-colors cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {pickedOption !== null && (
                  <div className="bg-[#E6DFD2] border border-[#101010]/14 p-5 space-y-4">
                    <p className="text-sm text-[#2F2B26]">
                      <span className="font-mono-sci text-[10px] uppercase tracking-[0.14em] text-[#a52c2c] mr-2">
                        {pickedOption === currentQ.answerIdx ? 'Correct —' : 'Incorrect —'}
                      </span>
                      {currentQ.explanation}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="bg-[#101010] text-[#F2EFE8] px-5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.15em] hover:bg-[#B83232] cursor-pointer"
                      >
                        {qIdx + 1 < QUIZ_BANK.length ? 'Next Question' : 'Finish Quiz'}
                      </button>
                      <button
                        type="button"
                        onClick={() => enterAtlas({ selectedKey: currentQ.targetKey })}
                        className="border-b border-[#101010]/35 pb-0.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] cursor-pointer"
                      >
                        View {currentQ.targetKey} in 3D
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* FLASHCARDS */}
        {tab === 'flashcards' && (
          <div className="max-w-xl space-y-6">
            <div className="flex items-center justify-between font-mono-sci text-[10px] uppercase tracking-[0.16em] text-[#5E5951]">
              <span>
                Card {cardIdx + 1} of {FLASHCARDS.length} · {currentCard.system}
              </span>
              <span>Mastered: {masteredCards.length} / {FLASHCARDS.length}</span>
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="w-full min-h-[260px] border border-[#101010]/20 bg-[#E6DFD2] p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-colors hover:border-[#B83232]"
            >
              {!flipped ? (
                <>
                  <p className="font-mono-sci text-[9.5px] uppercase tracking-[0.2em] text-[#a52c2c] mb-3">
                    Tap to reveal function
                  </p>
                  <p className="font-display text-4xl font-medium">{currentCard.term}</p>
                  <p className="font-serif-editorial italic text-xl text-[#5E5951] mt-1">
                    {currentCard.latin}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-mono-sci text-[9.5px] uppercase tracking-[0.2em] text-[#5E5951] mb-3">
                    {currentCard.term} · {currentCard.latin}
                  </p>
                  <p className="text-lg leading-relaxed text-[#101010] max-w-md">
                    {currentCard.definition}
                  </p>
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  markCard(currentCard.id, false);
                  setFlipped(false);
                  setCardIdx((i) => (i + 1) % FLASHCARDS.length);
                }}
                className="flex-1 border border-[#B83232]/40 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] text-[#a52c2c] hover:bg-[#B83232] hover:text-[#F2EFE8] cursor-pointer"
              >
                Needs Review
              </button>
              <button
                type="button"
                onClick={() => {
                  markCard(currentCard.id, true);
                  setFlipped(false);
                  setCardIdx((i) => (i + 1) % FLASHCARDS.length);
                }}
                className="flex-1 bg-[#101010] text-[#F2EFE8] py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] hover:bg-[#2d6a4f] cursor-pointer"
              >
                Mark Mastered
              </button>
            </div>
          </div>
        )}

        {tab==='progress' && <React.Suspense fallback="Opening your study record…"><Progress/></React.Suspense>}
      </div>
    </div>
  );
};
