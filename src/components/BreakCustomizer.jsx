import React, { useEffect, useState } from 'react';
import {
  BREAK_PRESETS,
  MAX_BREAK_MINUTES,
  MIN_BREAK_MINUTES,
  clampBreakMinutes,
} from '../core/timer.js';
import { STRINGS } from '../core/strings.js';

export function BreakCustomizer({ breakMinutes, onChange, onClose }) {
  const [draft, setDraft] = useState(String(breakMinutes));

  useEffect(() => {
    setDraft(String(breakMinutes));
  }, [breakMinutes]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  function applyMinutes(next) {
    const clamped = clampBreakMinutes(next);
    setDraft(String(clamped));
    onChange(clamped);
  }

  function handleInputChange(e) {
    const raw = e.target.value;
    setDraft(raw);
    const num = Number(raw);
    if (Number.isFinite(num) && num >= MIN_BREAK_MINUTES && num <= MAX_BREAK_MINUTES) {
      onChange(Math.round(num));
    }
  }

  function handleBlur() {
    applyMinutes(draft);
  }

  return (
    <div
      className="pomo-customizer"
      role="region"
      aria-label={STRINGS.customizer.title}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="pomo-customizer-title mb-0">
          {STRINGS.customizer.title}
        </span>
        <button
          type="button"
          className="btn btn-sm btn-pomo-secondary py-1 px-2"
          onClick={onClose}
        >
          {STRINGS.actions.done}
        </button>
      </div>

      <div className="d-flex gap-2 mb-3">
        {BREAK_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            className={`btn btn-pomo-secondary flex-fill ${
              breakMinutes === preset ? 'is-selected' : ''
            }`}
            onClick={() => applyMinutes(preset)}
          >
            {preset} {STRINGS.customizer.minutesUnit}
          </button>
        ))}
      </div>

      <div className="d-flex align-items-center justify-content-center gap-2">
        <button
          type="button"
          className="btn btn-pomo-secondary px-3"
          aria-label={STRINGS.customizer.decrease}
          disabled={breakMinutes <= MIN_BREAK_MINUTES}
          onClick={() => applyMinutes(breakMinutes - 1)}
        >
          −
        </button>

        <input
          type="number"
          className="form-control pomo-customizer-input"
          min={MIN_BREAK_MINUTES}
          max={MAX_BREAK_MINUTES}
          value={draft}
          onChange={handleInputChange}
          onBlur={handleBlur}
          aria-label={STRINGS.customizer.title}
        />

        <span className="small fw-semibold">
          {STRINGS.customizer.minutesUnit}
        </span>

        <button
          type="button"
          className="btn btn-pomo-secondary px-3"
          aria-label={STRINGS.customizer.increase}
          disabled={breakMinutes >= MAX_BREAK_MINUTES}
          onClick={() => applyMinutes(breakMinutes + 1)}
        >
          +
        </button>
      </div>
    </div>
  );
}
