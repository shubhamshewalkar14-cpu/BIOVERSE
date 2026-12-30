import React, { useState } from 'react';
const JOINT_PRESETS = [
  {
    id: 'elbow',
    label: 'Elbow Flexion',
    min: 0,
    max: 140,
    unit: '°',
    agonist: 'Biceps brachii & Brachialis',
    antagonist: 'Triceps brachii',
    bones: 'Humerus · Ulna · Radius',
  },
  {
    id: 'knee',
    label: 'Knee Flexion',
    min: 0,
    max: 135,
    unit: '°',
    agonist: 'Hamstrings (posterior thigh)',
    antagonist: 'Quadriceps femoris',
    bones: 'Femur · Tibia · Patella',
  },
  {
    id: 'shoulder',
    label: 'Shoulder Abduction',
    min: 0,
    max: 150,
    unit: '°',
    agonist: 'Supraspinatus & Deltoid',
    antagonist: 'Latissimus dorsi & Pectoralis major',
    bones: 'Scapula · Humerus · Clavicle',
  },
  {
    id: 'forearm',
    label: 'Forearm Rotation',
    min: -80,
    max: 80,
    unit: '°',
    agonist: 'Supinator / Biceps brachii',
    antagonist: 'Pronator teres & quadratus',
    bones: 'Radius · Ulna',
  },
  {
    id: 'ankle',
    label: 'Ankle Movement',
    min: -20,
    max: 45,
    unit: '°',
    agonist: 'Gastrocnemius & Soleus',
    antagonist: 'Tibialis anterior',
    bones: 'Tibia · Fibula · Talus',
  },
] as const;

export const JointMovementLab: React.FC<{ phase: number }> = ({ phase }) => {
  const [jointIdx, setJointIdx] = useState(0);
  const [manualAngle, setManualAngle] = useState<number | null>(null);
  const j = JOINT_PRESETS[jointIdx];
  const autoAngle = Math.round(j.min + (j.max - j.min) * (0.5 - 0.5 * Math.cos(phase * Math.PI * 2)));
  const angle = manualAngle !== null ? manualAngle : autoAngle;
  const norm = (angle - j.min) / Math.max(j.max - j.min, 1);
  const drawRad = (norm * 135 * Math.PI) / 180;

  return (
    <div className="flex h-full w-full flex-col justify-between p-5 gap-4">
      <div className="flex flex-wrap gap-1.5 z-10 mt-6">
        {JOINT_PRESETS.map((jp, i) => (
          <button
            key={jp.id}
            type="button"
            onClick={() => {
              setJointIdx(i);
              setManualAngle(null);
            }}
            className={`px-2.5 py-1 border font-mono-sci text-[8.5px] uppercase cursor-pointer ${
              i === jointIdx
                ? 'border-[#B83232] bg-[#B83232] text-[#F2EFE8]'
                : 'border-[#E8E5DE]/18 text-[#9A968E] hover:text-[#E8E5DE]'
            }`}
          >
            {jp.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex items-center justify-center">
        <svg
          viewBox="0 0 560 260"
          className="w-full max-w-xl"
          role="img"
          aria-label={`${j.label} biomechanical schematic`}
        >
          <line x1="140" y1="36" x2="140" y2="145" stroke="#dfd5c3" strokeWidth="14" strokeLinecap="round" />
          <line
            x1="140"
            y1="145"
            x2={140 + Math.sin(drawRad) * 106}
            y2={145 + Math.cos(drawRad) * 106}
            stroke="#dfd5c3"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <circle cx="140" cy="145" r="11" fill="#080909" stroke="#b83232" strokeWidth="2.5" />
          <path
            d={`M 140 185 A 40 40 0 0 0 ${140 + Math.sin(drawRad) * 40} ${145 + Math.cos(drawRad) * 40}`}
            fill="none"
            stroke="#b83232"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <text x="275" y="96" fill="#e8e5de" fontSize="26" fontFamily="Space Grotesk" fontWeight="600">
            {angle}
            {j.unit}
          </text>
          <text x="275" y="120" fill="#9a968e" fontSize="10" fontFamily="IBM Plex Mono">
            {j.bones}
          </text>
          <text x="275" y="152" fill="#b83232" fontSize="9.5" fontFamily="IBM Plex Mono">
            AGONIST: {j.agonist}
          </text>
          <text x="275" y="172" fill="#6a8eb5" fontSize="9.5" fontFamily="IBM Plex Mono">
            ANTAGONIST: {j.antagonist}
          </text>
        </svg>
      </div>

      <div className="flex items-center gap-3 border-t border-[#E8E5DE]/12 pt-3">
        <span className="font-mono-sci text-[9px] uppercase text-[#9A968E] whitespace-nowrap">
          Manual Angle
        </span>
        <input
          aria-label="Manual angle"
          type="range"
          min={j.min}
          max={j.max}
          value={angle}
          onChange={(e) => setManualAngle(Number(e.target.value))}
          className="bio-slider flex-1"
        />
        <button
          type="button"
          onClick={() => setManualAngle(null)}
          className="font-mono-sci text-[8.5px] uppercase text-[#9A968E] hover:text-[#E8E5DE] border border-[#E8E5DE]/18 px-2 py-1 cursor-pointer"
        >
          Auto
        </button>
      </div>
    </div>
  );
};

export const MuscleLeverSchematic: React.FC<{ phase: number }> = ({ phase }) => {
  // 0..1 oscillates elbow angle between 0° (extended) and 135° (flexed)
  const flexion = phase;
  const angleDeg = Math.round(flexion * 135);
  const rad = (angleDeg * Math.PI) / 180;

  const shoulder = { x: 260, y: 80 };
  const elbow = { x: 260, y: 240 };
  const wrist = {
    x: elbow.x + Math.sin(rad) * 160,
    y: elbow.y + Math.cos(rad) * 160,
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-6">
      <svg
        viewBox="0 0 600 420"
        className="w-full max-w-xl"
        role="img"
        aria-label="Biceps and triceps antagonistic muscle lever schematic"
      >
        {/* Humerus bone */}
        <line
          x1={shoulder.x}
          y1={shoulder.y}
          x2={elbow.x}
          y2={elbow.y}
          stroke="#dfd5c3"
          strokeWidth="18"
          strokeLinecap="round"
        />

        {/* Biceps (Anterior agonist — thickens as flexed) */}
        <path
          d={`M ${shoulder.x + 18} ${shoulder.y + 18} Q ${shoulder.x + 42 + flexion * 22} ${shoulder.y + 85} ${elbow.x + 18 + Math.sin(rad) * 32} ${elbow.y + Math.cos(rad) * 32}`}
          stroke="#b83232"
          strokeWidth={14 + flexion * 14}
          fill="none"
          strokeLinecap="round"
        />

        {/* Triceps (Posterior antagonist — thins as flexed) */}
        <path
          d={`M ${shoulder.x - 18} ${shoulder.y + 20} Q ${shoulder.x - 36 - (1 - flexion) * 14} ${shoulder.y + 88} ${elbow.x - 12} ${elbow.y - 4}`}
          stroke="#4f6b8a"
          strokeWidth={12 + (1 - flexion) * 10}
          fill="none"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Radius/Ulna forearm */}
        <line
          x1={elbow.x}
          y1={elbow.y}
          x2={wrist.x}
          y2={wrist.y}
          stroke="#dfd5c3"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <circle cx={elbow.x} cy={elbow.y} r="10" fill="#080909" stroke="#e8e5de" strokeWidth="2" />
        <circle cx={wrist.x} cy={wrist.y} r="11" fill="#c9b8a4" />

        {/* Labels */}
        <text x={shoulder.x + 76} y={165} fill="#e8e5de" fontSize="11" fontFamily="IBM Plex Mono">
          BICEPS ({Math.round(flexion * 100)}% flexion)
        </text>
        <text x={shoulder.x - 175} y={165} fill="#9a968e" fontSize="11" fontFamily="IBM Plex Mono">
          TRICEPS ({Math.round((1 - flexion) * 100)}% extension)
        </text>
        <text
          x={elbow.x - 65}
          y={elbow.y + 42}
          fill="#b83232"
          fontSize="14"
          fontFamily="Space Grotesk"
          fontWeight="600"
        >
          {angleDeg}°
        </text>
      </svg>
    </div>
  );
};
