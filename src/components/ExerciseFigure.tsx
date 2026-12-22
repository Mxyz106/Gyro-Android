import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { EquipmentKind, FigureType } from '../types/gyro';

type Pt = [number, number];

interface Pose {
  head: Pt;
  shoulder: Pt;
  hip: Pt;
  elbow: Pt;
  hand: Pt;
  knee: Pt;
  foot: Pt;
  elbow2?: Pt;
  hand2?: Pt;
  knee2?: Pt;
  foot2?: Pt;
}

interface MotionSpec {
  a: Pose;
  b: Pose;
  bench?:
    | 'flat'
    | 'incline'
    | 'low_box'
    | 'leg_press'
    | 'leg_ext'
    | 'leg_curl'
    | 'pullup_bar'
    | 'cable_high'
    | 'cable_mid'
    | 'cable_low'
    | 'floor';
  accentSegment:
    | 'chest'
    | 'back'
    | 'shoulders'
    | 'quads'
    | 'hamstrings'
    | 'glutes'
    | 'arms_upper'
    | 'arms_lower'
    | 'calves'
    | 'core';
  guideLine?: [Pt, Pt];
}

const MOTIONS: Record<FigureType, MotionSpec> = {
  bench_press: {
    bench: 'flat',
    accentSegment: 'chest',
    guideLine: [[112, 58], [112, 130]],
    a: { head: [66, 118], shoulder: [92, 120], hip: [148, 124], elbow: [108, 138], hand: [112, 110], knee: [184, 122], foot: [192, 166] },
    b: { head: [66, 118], shoulder: [92, 120], hip: [148, 124], elbow: [100, 92], hand: [104, 62], knee: [184, 122], foot: [192, 166] },
  },
  incline_press: {
    bench: 'incline',
    accentSegment: 'chest',
    guideLine: [[104, 48], [104, 114]],
    a: { head: [70, 92], shoulder: [92, 108], hip: [142, 134], elbow: [108, 126], hand: [108, 96], knee: [176, 132], foot: [190, 166] },
    b: { head: [70, 92], shoulder: [92, 108], hip: [142, 134], elbow: [98, 82], hand: [100, 52], knee: [176, 132], foot: [190, 166] },
  },
  chest_fly: {
    bench: 'flat',
    accentSegment: 'chest',
    a: { head: [66, 118], shoulder: [94, 120], hip: [148, 124], elbow: [78, 138], hand: [60, 134], knee: [184, 122], foot: [192, 166] },
    b: { head: [66, 118], shoulder: [94, 120], hip: [148, 124], elbow: [96, 86], hand: [100, 62], knee: [184, 122], foot: [192, 166] },
  },
  pushup: {
    bench: 'floor',
    accentSegment: 'chest',
    guideLine: [[64, 122], [182, 162]],
    a: { head: [62, 132], shoulder: [84, 140], hip: [134, 152], elbow: [106, 138], hand: [88, 166], knee: [164, 158], foot: [190, 166] },
    b: { head: [58, 96], shoulder: [80, 106], hip: [134, 130], elbow: [86, 136], hand: [88, 166], knee: [164, 148], foot: [190, 166] },
  },
  dip: {
    bench: 'low_box',
    accentSegment: 'arms_lower',
    a: { head: [96, 86], shoulder: [98, 104], hip: [108, 144], elbow: [76, 124], hand: [78, 126], knee: [142, 148], foot: [176, 166] },
    b: { head: [96, 68], shoulder: [98, 86], hip: [110, 128], elbow: [82, 108], hand: [78, 126], knee: [144, 140], foot: [176, 166] },
  },
  row: {
    bench: 'floor',
    accentSegment: 'back',
    guideLine: [[88, 84], [138, 108]],
    a: { head: [80, 74], shoulder: [98, 88], hip: [146, 106], elbow: [98, 118], hand: [98, 144], knee: [132, 138], foot: [138, 166] },
    b: { head: [80, 74], shoulder: [98, 88], hip: [146, 106], elbow: [120, 82], hand: [114, 108], knee: [132, 138], foot: [138, 166] },
  },
  cable_row: {
    bench: 'cable_mid',
    accentSegment: 'back',
    a: { head: [146, 66], shoulder: [140, 84], hip: [136, 130], elbow: [110, 96], hand: [86, 104], knee: [102, 136], foot: [72, 152] },
    b: { head: [152, 66], shoulder: [148, 84], hip: [140, 130], elbow: [164, 106], hand: [136, 114], knee: [102, 136], foot: [72, 152] },
  },
  pulldown: {
    bench: 'cable_high',
    accentSegment: 'back',
    guideLine: [[118, 28], [118, 102]],
    a: { head: [126, 76], shoulder: [124, 94], hip: [120, 134], elbow: [118, 66], hand: [116, 40], knee: [94, 138], foot: [96, 166] },
    b: { head: [130, 78], shoulder: [128, 96], hip: [120, 134], elbow: [132, 114], hand: [114, 94], knee: [94, 138], foot: [96, 166] },
  },
  pullup: {
    bench: 'pullup_bar',
    accentSegment: 'back',
    a: { head: [120, 72], shoulder: [120, 90], hip: [120, 128], elbow: [120, 62], hand: [120, 34], knee: [124, 150], foot: [130, 168] },
    b: { head: [120, 26], shoulder: [120, 44], hip: [120, 86], elbow: [104, 62], hand: [120, 34], knee: [126, 112], foot: [134, 136] },
  },
  face_pull: {
    bench: 'cable_mid',
    accentSegment: 'shoulders',
    a: { head: [148, 54], shoulder: [146, 72], hip: [144, 114], elbow: [114, 72], hand: [88, 70], knee: [136, 140], foot: [136, 166] },
    b: { head: [152, 54], shoulder: [150, 72], hip: [146, 114], elbow: [162, 60], hand: [142, 52], knee: [136, 140], foot: [136, 166] },
  },
  overhead_press: {
    bench: 'floor',
    accentSegment: 'shoulders',
    guideLine: [[118, 24], [118, 166]],
    a: { head: [118, 54], shoulder: [118, 72], hip: [118, 112], elbow: [112, 92], hand: [112, 68], knee: [122, 138], foot: [120, 166] },
    b: { head: [118, 54], shoulder: [118, 72], hip: [118, 112], elbow: [118, 46], hand: [118, 24], knee: [122, 138], foot: [120, 166] },
  },
  lateral_raise: {
    bench: 'floor',
    accentSegment: 'shoulders',
    a: { head: [120, 48], shoulder: [120, 68], hip: [120, 108], elbow: [116, 94], hand: [114, 118], knee: [114, 138], foot: [112, 166], elbow2: [124, 94], hand2: [126, 118], knee2: [126, 138], foot2: [128, 166] },
    b: { head: [120, 48], shoulder: [120, 68], hip: [120, 108], elbow: [92, 68], hand: [68, 66], knee: [114, 138], foot: [112, 166], elbow2: [148, 68], hand2: [172, 66], knee2: [126, 138], foot2: [128, 166] },
  },
  rear_delt_fly: {
    bench: 'floor',
    accentSegment: 'shoulders',
    a: { head: [80, 74], shoulder: [98, 88], hip: [146, 106], elbow: [98, 114], hand: [98, 138], knee: [134, 138], foot: [138, 166] },
    b: { head: [80, 74], shoulder: [98, 88], hip: [146, 106], elbow: [96, 70], hand: [92, 54], knee: [134, 138], foot: [138, 166] },
  },
  squat: {
    bench: 'floor',
    accentSegment: 'quads',
    guideLine: [[116, 42], [116, 166]],
    a: { head: [118, 44], shoulder: [118, 62], hip: [120, 102], elbow: [126, 80], hand: [118, 62], knee: [120, 136], foot: [118, 166] },
    b: { head: [104, 72], shoulder: [110, 90], hip: [138, 128], elbow: [118, 106], hand: [110, 88], knee: [100, 132], foot: [118, 166] },
  },
  goblet_squat: {
    bench: 'floor',
    accentSegment: 'quads',
    a: { head: [120, 44], shoulder: [120, 62], hip: [120, 102], elbow: [104, 82], hand: [102, 68], knee: [120, 136], foot: [118, 166] },
    b: { head: [110, 74], shoulder: [112, 92], hip: [138, 132], elbow: [96, 112], hand: [96, 94], knee: [98, 134], foot: [118, 166] },
  },
  leg_press: {
    bench: 'leg_press',
    accentSegment: 'quads',
    a: { head: [76, 102], shoulder: [84, 118], hip: [114, 138], elbow: [96, 136], hand: [112, 138], knee: [128, 104], foot: [158, 92] },
    b: { head: [76, 102], shoulder: [84, 118], hip: [114, 138], elbow: [96, 136], hand: [112, 138], knee: [150, 108], foot: [182, 82] },
  },
  leg_extension: {
    bench: 'leg_ext',
    accentSegment: 'quads',
    a: { head: [98, 66], shoulder: [98, 84], hip: [102, 124], elbow: [104, 110], hand: [118, 122], knee: [140, 124], foot: [142, 162] },
    b: { head: [98, 66], shoulder: [98, 84], hip: [102, 124], elbow: [104, 110], hand: [118, 122], knee: [140, 124], foot: [178, 122] },
  },
  rdl: {
    bench: 'floor',
    accentSegment: 'hamstrings',
    guideLine: [[110, 72], [110, 166]],
    a: { head: [118, 44], shoulder: [118, 62], hip: [120, 102], elbow: [116, 86], hand: [112, 112], knee: [120, 136], foot: [120, 166] },
    b: { head: [80, 78], shoulder: [98, 92], hip: [144, 106], elbow: [102, 118], hand: [104, 144], knee: [130, 136], foot: [122, 166] },
  },
  leg_curl: {
    bench: 'leg_curl',
    accentSegment: 'hamstrings',
    a: { head: [76, 114], shoulder: [94, 122], hip: [132, 126], elbow: [86, 134], hand: [76, 128], knee: [164, 126], foot: [196, 126] },
    b: { head: [76, 114], shoulder: [94, 122], hip: [132, 126], elbow: [86, 134], hand: [76, 128], knee: [164, 126], foot: [172, 92] },
  },
  hip_thrust: {
    bench: 'floor',
    accentSegment: 'glutes',
    a: { head: [66, 150], shoulder: [84, 158], hip: [120, 162], elbow: [92, 164], hand: [116, 162], knee: [148, 128], foot: [168, 166] },
    b: { head: [66, 150], shoulder: [84, 158], hip: [124, 130], elbow: [92, 164], hand: [120, 136], knee: [152, 126], foot: [168, 166] },
  },
  lunge: {
    bench: 'floor',
    accentSegment: 'quads',
    a: { head: [120, 44], shoulder: [120, 62], hip: [120, 102], elbow: [118, 86], hand: [118, 110], knee: [104, 134], foot: [100, 166], knee2: [140, 134], foot2: [148, 166] },
    b: { head: [116, 68], shoulder: [116, 86], hip: [120, 124], elbow: [116, 110], hand: [116, 134], knee: [94, 132], foot: [96, 166], knee2: [142, 156], foot2: [168, 164] },
  },
  calf_raise: {
    bench: 'floor',
    accentSegment: 'calves',
    a: { head: [120, 48], shoulder: [120, 66], hip: [120, 106], elbow: [116, 92], hand: [116, 114], knee: [122, 136], foot: [120, 166] },
    b: { head: [120, 38], shoulder: [120, 56], hip: [120, 96], elbow: [116, 82], hand: [116, 104], knee: [122, 126], foot: [120, 158] },
  },
  curl: {
    bench: 'floor',
    accentSegment: 'arms_upper',
    a: { head: [120, 46], shoulder: [120, 64], hip: [120, 106], elbow: [118, 92], hand: [114, 118], knee: [120, 136], foot: [120, 166] },
    b: { head: [120, 46], shoulder: [120, 64], hip: [120, 106], elbow: [116, 92], hand: [100, 68], knee: [120, 136], foot: [120, 166] },
  },
  hammer_curl: {
    bench: 'floor',
    accentSegment: 'arms_upper',
    a: { head: [120, 46], shoulder: [120, 64], hip: [120, 106], elbow: [118, 92], hand: [114, 118], knee: [120, 136], foot: [120, 166] },
    b: { head: [120, 46], shoulder: [120, 64], hip: [120, 106], elbow: [114, 92], hand: [98, 70], knee: [120, 136], foot: [120, 166] },
  },
  triceps_pushdown: {
    bench: 'cable_high',
    accentSegment: 'arms_lower',
    a: { head: [144, 52], shoulder: [140, 70], hip: [142, 112], elbow: [130, 94], hand: [112, 82], knee: [138, 138], foot: [138, 166] },
    b: { head: [144, 52], shoulder: [140, 70], hip: [142, 112], elbow: [132, 94], hand: [122, 118], knee: [138, 138], foot: [138, 166] },
  },
  overhead_triceps: {
    bench: 'floor',
    accentSegment: 'arms_lower',
    a: { head: [120, 50], shoulder: [120, 68], hip: [120, 110], elbow: [118, 44], hand: [134, 54], knee: [120, 138], foot: [120, 166] },
    b: { head: [120, 50], shoulder: [120, 68], hip: [120, 110], elbow: [118, 44], hand: [118, 22], knee: [120, 138], foot: [120, 166] },
  },
  plank: {
    bench: 'floor',
    accentSegment: 'core',
    guideLine: [[78, 132], [182, 158]],
    a: { head: [58, 128], shoulder: [80, 136], hip: [130, 148], elbow: [78, 162], hand: [60, 162], knee: [160, 156], foot: [188, 164] },
    b: { head: [58, 126], shoulder: [80, 134], hip: [130, 144], elbow: [78, 162], hand: [60, 162], knee: [160, 154], foot: [188, 164] },
  },
  leg_raise: {
    bench: 'pullup_bar',
    accentSegment: 'core',
    a: { head: [120, 66], shoulder: [120, 84], hip: [120, 122], elbow: [120, 58], hand: [120, 34], knee: [120, 148], foot: [120, 168] },
    b: { head: [120, 66], shoulder: [120, 84], hip: [120, 122], elbow: [120, 58], hand: [120, 34], knee: [94, 108], foot: [86, 128] },
  },
  crunch: {
    bench: 'floor',
    accentSegment: 'core',
    a: { head: [70, 156], shoulder: [88, 160], hip: [128, 162], elbow: [80, 142], hand: [68, 148], knee: [158, 132], foot: [180, 164] },
    b: { head: [88, 128], shoulder: [98, 142], hip: [128, 162], elbow: [106, 122], hand: [92, 124], knee: [158, 132], foot: [180, 164] },
  },
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpPt(a: Pt, b: Pt, t: number): Pt {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
}

function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    head: lerpPt(a.head, b.head, t),
    shoulder: lerpPt(a.shoulder, b.shoulder, t),
    hip: lerpPt(a.hip, b.hip, t),
    elbow: lerpPt(a.elbow, b.elbow, t),
    hand: lerpPt(a.hand, b.hand, t),
    knee: lerpPt(a.knee, b.knee, t),
    foot: lerpPt(a.foot, b.foot, t),
    elbow2: a.elbow2 && b.elbow2 ? lerpPt(a.elbow2, b.elbow2, t) : undefined,
    hand2: a.hand2 && b.hand2 ? lerpPt(a.hand2, b.hand2, t) : undefined,
    knee2: a.knee2 && b.knee2 ? lerpPt(a.knee2, b.knee2, t) : undefined,
    foot2: a.foot2 && b.foot2 ? lerpPt(a.foot2, b.foot2, t) : undefined,
  };
}

interface ExerciseFigureProps {
  exerciseId?: string;
  figureType: FigureType;
  equipment: EquipmentKind;
  compact?: boolean;
  showControls?: boolean;
  className?: string;
}

export const ExerciseFigure: React.FC<ExerciseFigureProps> = ({
  exerciseId,
  figureType,
  equipment,
  compact = false,
  showControls = false,
  className = '',
}) => {
  // Animated WebP (converted from the original GIFs) is ~70-80% smaller.
  const gifSrc = exerciseId ? `/assets/exercises/${exerciseId}.webp` : null;
  const [imgError, setImgError] = useState(false);
  const [viewMode, setViewMode] = useState<'gif' | 'guide'>(gifSrc ? 'gif' : 'guide');
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setImgError(false);
    setViewMode(exerciseId ? 'gif' : 'guide');
  }, [exerciseId, figureType]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', listener);
    return () => mq.removeEventListener?.('change', listener);
  }, []);

  const showGif = Boolean(gifSrc) && !imgError && viewMode === 'gif';

  useEffect(() => {
    if (showGif || !playing || reducedMotion) return;
    let raf = 0;
    const start = performance.now();
    const cycleMs = 3400;

    const tick = (now: number) => {
      const elapsed = (now - start) % cycleMs;
      const u = elapsed / cycleMs;
      const raw = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
      const eased = raw * raw * (3 - 2 * raw);
      setPhase(eased);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [showGif, playing, reducedMotion]);

  const spec = MOTIONS[figureType] ?? MOTIONS.squat;
  const p = lerpPose(spec.a, spec.b, phase);

  const isAccentTorso = spec.accentSegment === 'chest' || spec.accentSegment === 'back' || spec.accentSegment === 'core';
  const isAccentShoulder = spec.accentSegment === 'shoulders';
  const isAccentUpperArm = spec.accentSegment === 'arms_upper';
  const isAccentLowerArm = spec.accentSegment === 'arms_lower';
  const isAccentThigh = spec.accentSegment === 'quads' || spec.accentSegment === 'hamstrings';
  const isAccentGlute = spec.accentSegment === 'glutes';
  const isAccentCalf = spec.accentSegment === 'calves';

  const bodyStroke = 'var(--figure-body)';
  const equipStroke = 'var(--figure-equip)';
  const accent = 'var(--accent)';

  const renderEquipmentProp = (handPt: Pt) => {
    if (equipment === 'barbell') {
      return (
        <g>
          <circle cx={handPt[0]} cy={handPt[1]} r={compact ? 11 : 13} fill="none" stroke={equipStroke} strokeWidth={3.5} opacity={0.85} />
          <circle cx={handPt[0]} cy={handPt[1]} r={4} fill={equipStroke} />
        </g>
      );
    }
    if (equipment === 'dumbbell') {
      return (
        <g>
          <rect x={handPt[0] - 8} y={handPt[1] - 4.5} width={16} height={9} rx={2.5} fill={equipStroke} />
          <rect x={handPt[0] - 10} y={handPt[1] - 6} width={4} height={12} rx={1} fill="var(--text-muted)" />
          <rect x={handPt[0] + 6} y={handPt[1] - 6} width={4} height={12} rx={1} fill="var(--text-muted)" />
        </g>
      );
    }
    if (equipment === 'cable') {
      const anchor: Pt =
        spec.bench === 'cable_high'
          ? [68, 22]
          : spec.bench === 'cable_low'
          ? [68, 160]
          : [68, 102];
      return (
        <g>
          <line x1={anchor[0]} y1={anchor[1]} x2={handPt[0]} y2={handPt[1]} stroke={equipStroke} strokeWidth={1.6} strokeDasharray="3 2" />
          <circle cx={handPt[0]} cy={handPt[1]} r={3.5} fill={accent} />
        </g>
      );
    }
    return null;
  };

  return (
    <div className={`relative flex flex-col ${className}`}>
      {showGif && gifSrc ? (
        <div
          className={`gyro-gif-stage relative overflow-hidden rounded-2xl border border-[var(--border)] ${
            compact ? 'aspect-square' : 'aspect-square sm:aspect-[16/11]'
          } flex items-center justify-center`}
        >
          <img
            src={gifSrc}
            alt={`Animated exercise demonstration for ${exerciseId?.replace(/_/g, ' ') ?? figureType.replace(/_/g, ' ')}`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`gyro-gif-img h-full w-full select-none object-contain ${
              compact ? 'p-1' : 'p-2 sm:p-3'
            }`}
            draggable={false}
          />
        </div>
      ) : (
        <div
          className={`relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/70 ${
            compact ? 'aspect-square' : 'aspect-square sm:aspect-[16/11]'
          } flex items-center justify-center`}
        >
          <svg
            viewBox="0 0 240 185"
            className="h-full w-full"
            role="img"
            aria-label={`Animated posture illustration for ${figureType.replace(/_/g, ' ')}`}
          >
            <line x1="20" y1="168" x2="220" y2="168" stroke="var(--border-strong)" strokeWidth="1.5" strokeLinecap="round" />

            {spec.guideLine && (
              <line
                x1={spec.guideLine[0][0]}
                y1={spec.guideLine[0][1]}
                x2={spec.guideLine[1][0]}
                y2={spec.guideLine[1][1]}
                stroke="var(--figure-guide)"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
            )}

            {spec.bench === 'flat' && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="60" y1="128" x2="156" y2="128" strokeWidth="6" />
                <line x1="78" y1="128" x2="78" y2="168" strokeWidth="3" />
                <line x1="142" y1="128" x2="142" y2="168" strokeWidth="3" />
              </g>
            )}
            {spec.bench === 'incline' && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="68" y1="98" x2="126" y2="138" strokeWidth="6" />
                <line x1="126" y1="138" x2="162" y2="138" strokeWidth="6" />
                <line x1="88" y1="116" x2="88" y2="168" strokeWidth="3" />
                <line x1="148" y1="138" x2="148" y2="168" strokeWidth="3" />
              </g>
            )}
            {spec.bench === 'low_box' && (
              <g stroke={equipStroke}>
                <rect x="48" y="126" width="38" height="42" rx="3" fill="var(--surface-3)" strokeWidth="1.5" />
              </g>
            )}
            {spec.bench === 'leg_press' && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="68" y1="96" x2="108" y2="142" strokeWidth="6" />
                <line x1="108" y1="142" x2="130" y2="142" strokeWidth="5" />
                <line x1={p.foot[0] + 6} y1={p.foot[1] - 26} x2={p.foot[0] + 18} y2={p.foot[1] + 20} strokeWidth="6" stroke="var(--text-muted)" />
              </g>
            )}
            {spec.bench === 'leg_ext' && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="86" y1="78" x2="86" y2="128" strokeWidth="5" />
                <line x1="86" y1="128" x2="142" y2="128" strokeWidth="5" />
                <line x1="106" y1="128" x2="106" y2="168" strokeWidth="3" />
                <circle cx={p.foot[0]} cy={p.foot[1] - 4} r="5" fill={equipStroke} />
              </g>
            )}
            {spec.bench === 'leg_curl' && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="66" y1="130" x2="168" y2="130" strokeWidth="5" />
                <line x1="82" y1="130" x2="82" y2="168" strokeWidth="3" />
                <line x1="154" y1="130" x2="154" y2="168" strokeWidth="3" />
                <circle cx={p.foot[0]} cy={p.foot[1]} r="5" fill={equipStroke} />
              </g>
            )}
            {spec.bench === 'pullup_bar' && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="72" y1="30" x2="168" y2="30" strokeWidth="4.5" />
                <line x1="72" y1="30" x2="72" y2="168" strokeWidth="2" opacity="0.35" />
                <line x1="168" y1="30" x2="168" y2="168" strokeWidth="2" opacity="0.35" />
              </g>
            )}
            {(spec.bench === 'cable_high' || spec.bench === 'cable_mid' || spec.bench === 'cable_low') && (
              <g stroke={equipStroke} strokeLinecap="round">
                <line x1="68" y1="18" x2="68" y2="168" strokeWidth="4" opacity="0.7" />
                <rect x="44" y="128" width="24" height="40" rx="2" fill="var(--surface-3)" strokeWidth="1.5" opacity="0.7" />
                {spec.bench === 'cable_high' && <line x1="68" y1="22" x2="122" y2="22" strokeWidth="3" />}
                {spec.bench === 'cable_mid' && <line x1="68" y1="102" x2="76" y2="102" strokeWidth="4" />}
              </g>
            )}

            {p.knee2 && p.foot2 && (
              <g stroke={bodyStroke} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.75">
                <polyline points={`${p.hip[0]},${p.hip[1]} ${p.knee2[0]},${p.knee2[1]} ${p.foot2[0]},${p.foot2[1]}`} />
              </g>
            )}
            {p.elbow2 && p.hand2 && (
              <g stroke={bodyStroke} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.75">
                <polyline points={`${p.shoulder[0]},${p.shoulder[1]} ${p.elbow2[0]},${p.elbow2[1]} ${p.hand2[0]},${p.hand2[1]}`} />
              </g>
            )}

            <line x1={p.hip[0]} y1={p.hip[1]} x2={p.knee[0]} y2={p.knee[1]} stroke={isAccentThigh ? accent : bodyStroke} strokeWidth="8.5" strokeLinecap="round" />
            <line x1={p.knee[0]} y1={p.knee[1]} x2={p.foot[0]} y2={p.foot[1]} stroke={isAccentCalf ? accent : bodyStroke} strokeWidth="7" strokeLinecap="round" />
            <line x1={p.foot[0] - 4} y1={p.foot[1]} x2={p.foot[0] + 10} y2={p.foot[1]} stroke={bodyStroke} strokeWidth="5" strokeLinecap="round" />
            <line x1={p.shoulder[0]} y1={p.shoulder[1]} x2={p.hip[0]} y2={p.hip[1]} stroke={isAccentTorso ? accent : bodyStroke} strokeWidth="12" strokeLinecap="round" />

            {isAccentGlute && <circle cx={p.hip[0]} cy={p.hip[1]} r="9" fill={accent} opacity="0.88" />}
            <circle cx={p.shoulder[0]} cy={p.shoulder[1]} r={isAccentShoulder ? 8.5 : 5} fill={isAccentShoulder ? accent : bodyStroke} />
            <circle cx={p.head[0]} cy={p.head[1]} r="10.5" fill={bodyStroke} />

            <line x1={p.shoulder[0]} y1={p.shoulder[1]} x2={p.elbow[0]} y2={p.elbow[1]} stroke={isAccentUpperArm || isAccentLowerArm ? accent : bodyStroke} strokeWidth="6.5" strokeLinecap="round" />
            <line x1={p.elbow[0]} y1={p.elbow[1]} x2={p.hand[0]} y2={p.hand[1]} stroke={bodyStroke} strokeWidth="5.5" strokeLinecap="round" />

            <circle cx={p.hip[0]} cy={p.hip[1]} r="2.2" fill="var(--bg)" opacity="0.7" />
            <circle cx={p.knee[0]} cy={p.knee[1]} r="2.2" fill="var(--bg)" opacity="0.7" />
            <circle cx={p.elbow[0]} cy={p.elbow[1]} r="1.9" fill="var(--bg)" opacity="0.7" />

            {renderEquipmentProp(p.hand)}
            {p.hand2 && equipment === 'dumbbell' && renderEquipmentProp(p.hand2)}
          </svg>

          {!compact && (
            <div className="pointer-events-none absolute bottom-3 left-3.5 text-[11px] font-medium text-[var(--text-subtle)] tabular-nums">
              {phase < 0.35 ? 'Start position' : phase > 0.65 ? 'Peak contraction' : 'Controlled transition'}
            </div>
          )}
        </div>
      )}

      {showControls && (
        <div className="mt-2.5 flex items-center justify-between gap-3">
          {gifSrc && !imgError ? (
            <div className="flex items-center gap-1 rounded-lg bg-[var(--surface-2)] p-1">
              <button
                type="button"
                onClick={() => setViewMode('gif')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'gif'
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Animation
              </button>
              <button
                type="button"
                onClick={() => setViewMode('guide')}
                className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'guide'
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Joint Guide
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 rounded-lg bg-[var(--surface-2)] p-1">
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPhase(0);
                }}
                className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !playing && phase < 0.5
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Start
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPhase(1);
                }}
                className={`min-h-[36px] rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  !playing && phase >= 0.5
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Peak
              </button>
            </div>
          )}

          {!showGif && (
            <button
              type="button"
              onClick={() => setPlaying((prev) => !prev)}
              disabled={reducedMotion}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-2)] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {playing && !reducedMotion ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Animate
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
