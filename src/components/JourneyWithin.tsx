import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { TopModuleNav } from './TopModuleNav';
import { JOURNEY_STORIES } from '../data/experiencesData';
import { useAtlasStore } from '../store/useAtlasStore';

export const JourneyWithin: React.FC = () => {
  const enterAtlas = useAtlasStore((s) => s.enterAtlas);
  const setRoute = useAtlasStore((s) => s.setRoute);

  const [storyIdx, setStoryIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const story = JOURNEY_STORIES[storyIdx];
  const step = story.steps[stepIdx];
  const progress = Math.round(((stepIdx + 1) / story.steps.length) * 100);

  // Stop speech when leaving page or switching steps
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [storyIdx, stepIdx]);

  // Optional auto-advance timer
  useEffect(() => {
    if (!autoPlaying) return;
    const t = window.setTimeout(() => {
      if (stepIdx < story.steps.length - 1) {
        setStepIdx((i) => i + 1);
        setChoice(null);
      } else {
        setAutoPlaying(false);
      }
    }, 6000);
    return () => window.clearTimeout(t);
  }, [autoPlaying, stepIdx, story.steps.length]);

  const toggleSpeech = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(`${step.title}. ${step.description}`);
    utter.rate = 0.96;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  };

  const switchStory = (i: number) => {
    setStoryIdx(i);
    setStepIdx(0);
    setChoice(null);
  };

  return (
    <div className="min-h-screen bg-[#F2EFE8] text-[#101010] flex flex-col">
      <TopModuleNav tone="light" activeRoute="journeys" />

      <div className="mx-auto w-full max-w-[1480px] flex-1 px-5 md:px-10 py-10 md:py-14 space-y-10">
        <div className="border-b border-[#101010]/16 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="font-mono-sci text-[10px] tracking-[0.2em] uppercase text-[#a52c2c] mb-2">
              Signature Experience · Interactive Stories
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-medium tracking-[-0.04em] uppercase">
              Journey Within
            </h1>
          </div>
          <p className="text-sm text-[#4E4942] max-w-md">
            Guided physiological narratives combining curated anatomy references, step-by-step
            progression, and active recall checkpoints.
          </p>
        </div>

        {/* Story Index */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {JOURNEY_STORIES.map((st, i) => (
            <button
              key={st.id}
              type="button"
              onClick={() => switchStory(i)}
              className={`text-left border-t-2 pt-3 pb-2 transition-colors cursor-pointer ${
                i === storyIdx
                  ? 'border-[#B83232] text-[#101010]'
                  : 'border-[#101010]/14 text-[#5E5951] hover:text-[#101010]'
              }`}
            >
              <p className="font-mono-sci text-[9.5px] tracking-[0.14em] uppercase text-[#a52c2c]">
                {st.index} · {st.durationLabel}
              </p>
              <p className="font-display text-base font-medium mt-1 leading-snug">{st.title}</p>
            </button>
          ))}
        </div>

        {/* Active Narrative Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 border-t border-[#101010]/14 pt-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between font-mono-sci text-[10px] tracking-[0.16em] uppercase text-[#5E5951]">
              <span>
                Step {stepIdx + 1} of {story.steps.length} · {step.location}
              </span>
              <span className="tabular-nums text-[#a52c2c]">{progress}%</span>
            </div>
            <div className="h-px w-full bg-[#101010]/14 relative">
              <div
                className="absolute inset-y-0 left-0 bg-[#B83232] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            <h2 className="font-display text-3xl md:text-4xl font-medium tracking-[-0.03em]">
              {step.title}
            </h2>
            <p className="font-serif-editorial italic text-xl text-[#5E5951]">{story.subtitle}</p>
            <p className="text-[15px] leading-relaxed text-[#38342F] max-w-2xl">
              {step.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-4">
              <button
                type="button"
                disabled={stepIdx === 0}
                onClick={() => {
                  setStepIdx((i) => Math.max(0, i - 1));
                  setChoice(null);
                }}
                className="inline-flex items-center gap-2 border border-[#101010]/30 px-4 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] disabled:opacity-35 hover:border-[#101010] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Previous
              </button>

              {stepIdx < story.steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx((i) => i + 1);
                    setChoice(null);
                  }}
                  className="inline-flex items-center gap-2 bg-[#101010] text-[#F2EFE8] px-5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] hover:bg-[#B83232] transition-colors cursor-pointer"
                >
                  Next Stage <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx(0);
                    setChoice(null);
                  }}
                  className="inline-flex items-center gap-2 bg-[#101010] text-[#F2EFE8] px-5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] hover:bg-[#B83232] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Replay Story
                </button>
              )}

              <button
                type="button"
                onClick={() => setAutoPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 border border-[#101010]/25 px-3.5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] hover:border-[#B83232] cursor-pointer"
              >
                {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {autoPlaying ? 'Pause' : 'Auto'}
              </button>

              <button
                type="button"
                onClick={toggleSpeech}
                className="inline-flex items-center gap-1.5 border border-[#101010]/25 px-3.5 py-2.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] hover:border-[#B83232] cursor-pointer"
              >
                {speaking ? <VolumeX className="w-3.5 h-3.5 text-[#a52c2c]" /> : <Volume2 className="w-3.5 h-3.5" />}
                {speaking ? 'Stop' : 'Narrate'}
              </button>

              {story.simulationTarget && (
                <button type="button" onClick={() => setRoute('learn', story.simulationTarget + '-beginner')}
                  className="border-b border-[#B83232] text-sm cursor-pointer">Guided 3D lesson ↗</button>
              )}
              {step.focusKey && (
                <button
                  type="button"
                  onClick={() => enterAtlas({ selectedKey: step.focusKey })}
                  className="inline-flex items-center gap-1.5 border-b border-[#101010]/35 pb-0.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] hover:text-[#a52c2c] hover:border-[#B83232] cursor-pointer"
                >
                  Inspect {step.focusKey} <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setRoute('lab', story.simulationTarget)}
                className="inline-flex items-center gap-1.5 border-b border-[#101010]/20 pb-0.5 font-mono-sci text-[10px] uppercase tracking-[0.14em] text-[#5E5951] hover:text-[#101010] cursor-pointer"
              >
                Open Sim Lab
              </button>
            </div>
          </div>

          {/* Interactive Checkpoint */}
          <div className="lg:col-span-5 bg-[#E6DFD2] border border-[#101010]/14 p-6 space-y-4">
            <p className="font-mono-sci text-[9.5px] tracking-[0.18em] uppercase text-[#a52c2c]">
              Active Checkpoint
            </p>
            <h3 className="font-display text-lg font-medium leading-snug">{step.checkpointQ}</h3>

            <div className="space-y-2">
              {step.options.map((opt, idx) => {
                const picked = choice === idx;
                const isCorrect = idx === step.answerIdx;
                let cls = 'border-[#101010]/20 text-[#101010] hover:border-[#101010]';
                if (choice !== null) {
                  if (isCorrect) cls = 'border-[#2d6a4f] bg-[#2d6a4f]/12 text-[#101010] font-medium';
                  else if (picked) cls = 'border-[#B83232] bg-[#B83232]/12 text-[#101010]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setChoice(idx)}
                    className={`w-full text-left border px-4 py-3 text-sm transition-colors cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {choice !== null && (
              <div className="pt-3 border-t border-[#101010]/14 text-xs leading-relaxed text-[#38342F]">
                <span className="font-mono-sci text-[9.5px] uppercase tracking-[0.14em] text-[#a52c2c] mr-2">
                  {choice === step.answerIdx ? 'Correct —' : 'Review —'}
                </span>
                {step.explanation}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
