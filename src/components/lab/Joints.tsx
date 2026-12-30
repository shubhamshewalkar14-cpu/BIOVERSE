import { useState } from 'react';
import { useClock } from './useClock';
import { JointMovementLab } from './Movement';

export default function Joints() {
  const [speed, setSpeed] = useState(1);
  const { t: phase, seek: setPhase, playing, play } = useClock(5, speed, 0);
  return (
    <section className="scope">
      <div style={{ height: 440 }}>
        <JointMovementLab phase={phase} />
      </div>
      <div className="transport">
        <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
        <button
          onClick={() => {
            play(false);
            setPhase(0);
          }}
        >
          Restart
        </button>
        <input
          aria-label="Simulation timeline scrubber"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={phase}
          onChange={(e) => {
            play(false);
            setPhase(+e.target.value);
          }}
        />
        <select aria-label="Playback speed" value={speed} onChange={(e) => setSpeed(+e.target.value)}>
          {[0.5, 1, 1.5, 2].map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </div>
      <p className="lab-key">Illustrative joint angles · select Auto to follow the timeline</p>
    </section>
  );
}
