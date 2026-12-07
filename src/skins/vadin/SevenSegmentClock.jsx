import React from 'react';

// Classic beveled 7-segment polygons on a 28x48 digit grid:
// a = top, b = top-right, c = bottom-right, d = bottom,
// e = bottom-left, f = top-left, g = middle
const SEGMENTS = {
  a: '4,2 24,2 20,7 8,7',
  b: '25,4 25,22 21,19 21,8',
  c: '25,26 25,44 21,40 21,29',
  d: '4,46 24,46 20,41 8,41',
  e: '3,26 3,44 7,40 7,29',
  f: '3,4 3,22 7,19 7,8',
  g: '5,24 8,21 20,21 23,24 20,27 8,27',
};

const DIGIT_MAP = {
  0: ['a', 'b', 'c', 'd', 'e', 'f'],
  1: ['b', 'c'],
  2: ['a', 'b', 'g', 'e', 'd'],
  3: ['a', 'b', 'g', 'c', 'd'],
  4: ['f', 'g', 'b', 'c'],
  5: ['a', 'f', 'g', 'c', 'd'],
  6: ['a', 'f', 'g', 'e', 'c', 'd'],
  7: ['a', 'b', 'c'],
  8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  9: ['a', 'b', 'c', 'd', 'f', 'g'],
};

const ALL_KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

function Digit({ char, x }) {
  const active = DIGIT_MAP[char] || [];
  return (
    <g transform={`translate(${x}, 0)`}>
      {ALL_KEYS.map((key) => (
        <polygon
          key={key}
          points={SEGMENTS[key]}
          fill="#2e1b13"
          opacity={active.includes(key) ? 1 : 0.06}
        />
      ))}
    </g>
  );
}

/**
 * Pure SVG 7-segment LCD clock (0 KB font download, crisp offline & on Retina).
 * Supports both MM:SS (e.g. 25:00) and MMM:SS (e.g. 120:00).
 */
export function SevenSegmentClock({ value }) {
  const [mins, secs] = value.split(':');
  const minChars = (mins || '00').split('');
  const secChars = (secs || '00').split('');

  const digitW = 28;
  const gap = 6;
  const colonW = 14;

  const totalW =
    minChars.length * digitW +
    (minChars.length - 1) * gap +
    colonW +
    gap * 2 +
    secChars.length * digitW +
    (secChars.length - 1) * gap;

  let cursorX = 0;
  const minNodes = minChars.map((ch, idx) => {
    const node = <Digit key={`m-${idx}`} char={ch} x={cursorX} />;
    cursorX += digitW + gap;
    return node;
  });

  const colonX = cursorX + colonW / 2;
  cursorX += colonW + gap;

  const secNodes = secChars.map((ch, idx) => {
    const node = <Digit key={`s-${idx}`} char={ch} x={cursorX} />;
    cursorX += digitW + gap;
    return node;
  });

  return (
    <svg
      className="vadin-lcd-svg"
      viewBox={`0 0 ${totalW} 48`}
      role="img"
      aria-label={value}
    >
      {minNodes}
      <rect x={colonX - 3} y="13" width="6" height="6" fill="#2e1b13" />
      <rect x={colonX - 3} y="29" width="6" height="6" fill="#2e1b13" />
      {secNodes}
    </svg>
  );
}
