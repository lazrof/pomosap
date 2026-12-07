import React from 'react';

const CX = 140;
const CY = 156;
const OUTER_R = 122;
const INNER_R = 114;

/**
 * Generates an SVG pie wedge path starting at 12 o'clock and sweeping clockwise
 * by `fraction` (0..1) of the full circle.
 */
function buildClockwiseWedgePath(fraction) {
  const clamped = Math.min(0.9999, Math.max(0.0001, fraction));
  const angleDeg = clamped * 360;
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;

  const endX = CX + INNER_R * Math.cos(angleRad);
  const endY = CY + INNER_R * Math.sin(angleRad);
  const largeArc = clamped > 0.5 ? 1 : 0;

  return {
    path: `M ${CX} ${CY} L ${CX} ${CY - INNER_R} A ${INNER_R} ${INNER_R} 0 ${largeArc} 1 ${endX.toFixed(
      2
    )} ${endY.toFixed(2)} Z`,
    endX,
    endY,
  };
}

const TICKS = Array.from({ length: 12 }, (_, idx) => {
  const angleRad = ((idx * 30 - 90) * Math.PI) / 180;
  const isCardinal = idx % 3 === 0;
  const rStart = isCardinal ? OUTER_R - 10 : OUTER_R - 6;
  const rEnd = OUTER_R - 2;

  return {
    idx,
    isCardinal,
    x1: CX + rStart * Math.cos(angleRad),
    y1: CY + rStart * Math.sin(angleRad),
    x2: CX + rEnd * Math.cos(angleRad),
    y2: CY + rEnd * Math.sin(angleRad),
  };
});

/**
 * Visual analog Pomodoro dial (100% session scale) inspired by .devtool/assets/idea-base1.jpeg.
 * As time elapses, a crisp clockwise wedge opens from 12 o'clock across the full circle.
 */
export function PomodoroDial({ remainingMs, totalMs, label }) {
  const safeTotal = Math.max(1, totalMs);
  const remainingFraction = Math.min(1, Math.max(0, remainingMs / safeTotal));
  const elapsedFraction = 1 - remainingFraction;

  const showElapsedWedge = elapsedFraction > 0.0008 && elapsedFraction < 0.9992;
  const isFinished = elapsedFraction >= 0.9992;
  const wedge = showElapsedWedge
    ? buildClockwiseWedgePath(elapsedFraction)
    : null;

  return (
    <div className="pomo-dial-wrap">
      <svg
        className="pomo-dial-svg"
        viewBox="0 0 280 296"
        role="img"
        aria-label={label}
      >
        {/* Marca superior de las 12 (fiel al boceto inicial) */}
        <line
          x1={CX}
          y1="8"
          x2={CX}
          y2="22"
          stroke="var(--pomo-dial-stroke)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Fondo del dial (tiempo restante o completado) */}
        <circle
          cx={CX}
          cy={CY}
          r={OUTER_R}
          fill="var(--pomo-dial-elapsed)"
          stroke="var(--pomo-dial-stroke)"
          strokeWidth="3"
        />

        {/* Área activa del tiempo restante */}
        {!isFinished && (
          <circle
            cx={CX}
            cy={CY}
            r={INNER_R}
            fill="var(--pomo-dial-remaining)"
          />
        )}

        {/* Rebanada horaria del tiempo transcurrido (escala 100% de la sesión) */}
        {wedge && (
          <path d={wedge.path} fill="var(--pomo-dial-elapsed)" />
        )}

        {/* Marcas sutiles de cuadrante */}
        {TICKS.map((t) => (
          <line
            key={t.idx}
            x1={t.x1.toFixed(2)}
            y1={t.y1.toFixed(2)}
            x2={t.x2.toFixed(2)}
            y2={t.y2.toFixed(2)}
            stroke="var(--pomo-dial-tick)"
            strokeWidth={t.isCardinal ? '2.4' : '1.4'}
            strokeLinecap="round"
          />
        ))}

        {/* Línea fija a las 12 */}
        <line
          x1={CX}
          y1={CY}
          x2={CX}
          y2={CY - INNER_R}
          stroke="var(--pomo-dial-stroke)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Manecilla móvil del sector */}
        {wedge && (
          <line
            x1={CX}
            y1={CY}
            x2={wedge.endX.toFixed(2)}
            y2={wedge.endY.toFixed(2)}
            stroke="var(--pomo-dial-stroke)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* Eje central */}
        <circle
          cx={CX}
          cy={CY}
          r="5"
          fill="var(--pomo-dial-stroke)"
        />
      </svg>
    </div>
  );
}
