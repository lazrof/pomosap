import React, { useId } from 'react';
import { FOCUS_COMPLETION_THRESHOLD } from '../../core/timer.js';

const CX = 150;
const CY = 152;
const R = 122;
const STROKE_W = 17;

// Open-bottom horseshoe gauge (~288° sweep, faithful to skin-retro-ref.jpg)
// Starts bottom-left (126° in SVG coords, where 0° = 3 o'clock, 90° = 6 o'clock)
// and sweeps 288° clockwise to bottom-right (54°).
const START_DEG = 126;
const SWEEP_DEG = 288;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startDeg, sweepDeg) {
  const safeSweep = Math.min(359.5, Math.max(0.01, sweepDeg));
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, startDeg + safeSweep);
  const largeArc = safeSweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * Retro open-bottom circular progress gauge with bubbly/dotted SVG texture
 * matching .devtool/assets/skin-retro-ref.jpg.
 */
export function VadinGauge({
  remainingFraction,
  mode,
  isEarned,
  children,
}) {
  const uid = useId().replace(/:/g, '');
  const patternId = `vadin-dots-${uid}`;
  const isBreak = mode === 'break';

  const clampedRem = Math.min(1, Math.max(0, remainingFraction));
  const elapsedFraction = 1 - clampedRem;

  // Full background track
  const trackPath = describeArc(CX, CY, R, START_DEG, SWEEP_DEG);

  // Active textured arc shows remaining time shrinking cleanly clockwise
  // (starts full dotted ring at 100%, leaving soft track behind as you progress)
  const activeStartDeg = START_DEG + elapsedFraction * SWEEP_DEG;
  const activeSweepDeg = clampedRem * SWEEP_DEG;
  const showActive = activeSweepDeg > 0.5;
  const activePath = showActive
    ? describeArc(CX, CY, R, activeStartDeg, activeSweepDeg)
    : null;

  // Milestone marker at 80% elapsed (Focus mode)
  const milestoneDeg = START_DEG + FOCUS_COMPLETION_THRESHOLD * SWEEP_DEG;
  const mInner = polarToCartesian(CX, CY, R - STROKE_W / 2 - 4, milestoneDeg);
  const mOuter = polarToCartesian(CX, CY, R + STROKE_W / 2 + 4, milestoneDeg);

  const colors = isBreak
    ? {
        border: '#6ea8c9',
        track: '#cce8f6',
        base: '#7bc0e6',
        dotLight: '#c4e8fb',
        dotDark: '#529cc7',
      }
    : {
        border: '#79be36',
        track: '#d1f0a3',
        base: '#9be33f',
        dotLight: '#dffb97',
        dotDark: '#6dc41f',
      };

  return (
    <div className="vadin-gauge">
      <svg
        className="vadin-gauge-svg"
        viewBox="0 0 300 290"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={patternId}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <rect width="14" height="14" fill={colors.base} />
            <circle cx="3.5" cy="4" r="2.2" fill={colors.dotLight} />
            <circle cx="10.5" cy="3" r="1.5" fill={colors.dotDark} />
            <circle cx="9.5" cy="10" r="2.4" fill={colors.dotLight} />
            <circle cx="3" cy="11" r="1.4" fill={colors.dotDark} />
          </pattern>
        </defs>

        {/* Contorno sutil del arco */}
        <path
          d={trackPath}
          fill="none"
          stroke={colors.border}
          strokeWidth={STROKE_W + 3}
          strokeLinecap="round"
        />

        {/* Pista pastel (tiempo transcurrido) */}
        <path
          d={trackPath}
          fill="none"
          stroke={colors.track}
          strokeWidth={STROKE_W}
          strokeLinecap="round"
        />

        {/* Arco activo con textura de puntitos orgánicos (tiempo restante) */}
        {activePath && (
          <path
            d={activePath}
            fill="none"
            stroke={`url(#${patternId})`}
            strokeWidth={STROKE_W - 1}
            strokeLinecap="round"
          />
        )}

        {/* Marca discreta del umbral 80% en Focus */}
        {!isBreak && (
          <line
            x1={mInner.x.toFixed(2)}
            y1={mInner.y.toFixed(2)}
            x2={mOuter.x.toFixed(2)}
            y2={mOuter.y.toFixed(2)}
            stroke={isEarned ? '#e59a24' : '#2e1b13'}
            strokeWidth={isEarned ? '3.5' : '2.2'}
            strokeLinecap="round"
            opacity={isEarned ? 1 : 0.45}
          />
        )}
      </svg>

      <div className="vadin-gauge-inner">{children}</div>
    </div>
  );
}
