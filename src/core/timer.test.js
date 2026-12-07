import { describe, expect, it } from 'vitest';
import {
  MODES,
  STATUS,
  completeSession,
  createInitialState,
  formatTime,
  getRemainingMs,
  pauseTimer,
  resetTimer,
  setBreakMinutes,
  setFocusMinutes,
  startTimer,
  switchMode,
  syncDailyStats,
} from './timer.js';

describe('Pomodoro core timer', () => {
  it('initializes in Focus 25m idle state', () => {
    const state = createInitialState({}, '2026-11-27');
    expect(state.mode).toBe(MODES.FOCUS);
    expect(state.status).toBe(STATUS.IDLE);
    expect(state.remainingMs).toBe(25 * 60 * 1000);
    expect(state.settings.breakMinutes).toBe(5);
  });

  it('tracks accurate remaining time from timestamps across background delays', () => {
    const base = createInitialState({}, '2026-11-27');
    const started = startTimer(base, 1_000);
    expect(started.status).toBe(STATUS.RUNNING);
    expect(getRemainingMs(started, 1_000 + 90_000)).toBe(23.5 * 60 * 1000);

    const paused = pauseTimer(started, 1_000 + 90_000);
    expect(paused.status).toBe(STATUS.PAUSED);
    expect(paused.endsAt).toBeNull();
    expect(paused.remainingMs).toBe(23.5 * 60 * 1000);
  });

  it('allows customizing focus and break durations and updates idle dial immediately', () => {
    let state = createInitialState({}, '2026-11-27');
    state = setFocusMinutes(state, 40);
    expect(state.settings.focusMinutes).toBe(40);
    expect(state.remainingMs).toBe(40 * 60 * 1000);

    state = setFocusMinutes(state, 500);
    expect(state.settings.focusMinutes).toBe(120);

    state = switchMode(state, MODES.BREAK);
    expect(state.remainingMs).toBe(5 * 60 * 1000);

    state = setBreakMinutes(state, 12);
    expect(state.settings.breakMinutes).toBe(12);
    expect(state.remainingMs).toBe(12 * 60 * 1000);
    expect(state.totalMs).toBe(12 * 60 * 1000);

    // Clamps out-of-range values
    state = setBreakMinutes(state, 120);
    expect(state.settings.breakMinutes).toBe(60);
    state = setBreakMinutes(state, 0);
    expect(state.settings.breakMinutes).toBe(1);
  });

  it('increments daily focus count on Focus completion and transitions to Break', () => {
    const initial = createInitialState({ breakMinutes: 8 }, '2026-11-27');
    const afterFocus = completeSession(initial, '2026-11-27');
    expect(afterFocus.mode).toBe(MODES.BREAK);
    expect(afterFocus.remainingMs).toBe(8 * 60 * 1000);
    expect(afterFocus.stats.completedFocusToday).toBe(1);

    const afterBreak = completeSession(afterFocus, '2026-11-27');
    expect(afterBreak.mode).toBe(MODES.FOCUS);
    expect(afterBreak.stats.completedFocusToday).toBe(1);
  });

  it('resets daily counter when date changes and formats MM:SS cleanly', () => {
    let state = createInitialState({}, '2026-11-27');
    state = completeSession(state, '2026-11-27');
    expect(state.stats.completedFocusToday).toBe(1);

    const nextDay = syncDailyStats(state, '2026-11-28');
    expect(nextDay.stats.completedFocusToday).toBe(0);
    expect(nextDay.stats.dateKey).toBe('2026-11-28');

    expect(formatTime(25 * 60 * 1000)).toBe('25:00');
    expect(formatTime(61_001)).toBe('01:02');
    expect(formatTime(0)).toBe('00:00');
    expect(resetTimer(switchMode(state, MODES.FOCUS)).remainingMs).toBe(
      25 * 60 * 1000
    );
  });
});
