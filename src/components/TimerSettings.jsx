import React, { useEffect, useState } from 'react';
import {
  MAX_BREAK_MINUTES,
  MAX_FOCUS_MINUTES,
  MIN_BREAK_MINUTES,
  MIN_FOCUS_MINUTES,
  clampBreakMinutes,
  clampFocusMinutes,
} from '../core/timer.js';
import { STRINGS } from '../core/strings.js';

export function TimerSettings({
  focusMinutes,
  breakMinutes,
  onFocusChange,
  onBreakChange,
  onClose,
  panelRef,
}) {
  const [focusDraft, setFocusDraft] = useState(String(focusMinutes));
  const [breakDraft, setBreakDraft] = useState(String(breakMinutes));

  useEffect(() => {
    setFocusDraft(String(focusMinutes));
  }, [focusMinutes]);

  useEffect(() => {
    setBreakDraft(String(breakMinutes));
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

  function handleFocusInput(e) {
    const raw = e.target.value;
    setFocusDraft(raw);
    const num = Number(raw);
    if (
      raw !== '' &&
      Number.isFinite(num) &&
      num >= MIN_FOCUS_MINUTES &&
      num <= MAX_FOCUS_MINUTES
    ) {
      onFocusChange(Math.round(num));
    }
  }

  function handleFocusBlur() {
    const clamped = clampFocusMinutes(focusDraft);
    setFocusDraft(String(clamped));
    onFocusChange(clamped);
  }

  function handleBreakInput(e) {
    const raw = e.target.value;
    setBreakDraft(raw);
    const num = Number(raw);
    if (
      raw !== '' &&
      Number.isFinite(num) &&
      num >= MIN_BREAK_MINUTES &&
      num <= MAX_BREAK_MINUTES
    ) {
      onBreakChange(Math.round(num));
    }
  }

  function handleBreakBlur() {
    const clamped = clampBreakMinutes(breakDraft);
    setBreakDraft(String(clamped));
    onBreakChange(clamped);
  }

  return (
    <div
      ref={panelRef}
      className="pomo-customizer"
      role="region"
      aria-label={STRINGS.settings.title}
    >
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="pomo-customizer-title mb-0">
          {STRINGS.settings.title} ({STRINGS.settings.minutesUnit})
        </span>
        <button
          type="button"
          className="btn btn-sm btn-pomo-secondary py-1 px-2"
          onClick={onClose}
        >
          {STRINGS.actions.done}
        </button>
      </div>

      <div className="row g-2">
        <div className="col-6">
          <label
            htmlFor="pomo-focus-minutes"
            className="form-label pomo-customizer-label mb-1"
          >
            {STRINGS.settings.pomoLabel}
          </label>
          <input
            id="pomo-focus-minutes"
            type="number"
            className="form-control pomo-customizer-input"
            min={MIN_FOCUS_MINUTES}
            max={MAX_FOCUS_MINUTES}
            value={focusDraft}
            onChange={handleFocusInput}
            onBlur={handleFocusBlur}
          />
        </div>

        <div className="col-6">
          <label
            htmlFor="pomo-break-minutes"
            className="form-label pomo-customizer-label mb-1"
          >
            {STRINGS.settings.breakLabel}
          </label>
          <input
            id="pomo-break-minutes"
            type="number"
            className="form-control pomo-customizer-input"
            min={MIN_BREAK_MINUTES}
            max={MAX_BREAK_MINUTES}
            value={breakDraft}
            onChange={handleBreakInput}
            onBlur={handleBreakBlur}
          />
        </div>
      </div>
    </div>
  );
}
