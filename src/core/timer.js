/**
 * Pure Pomodoro timer engine (no DOM dependencies).
 * Designed to stay accurate even when browser tabs are throttled or reloaded.
 */

export const MODES = {
  FOCUS: 'focus',
  BREAK: 'break',
};

export const STATUS = {
  IDLE: 'idle',
  RUNNING: 'running',
  PAUSED: 'paused',
};

export const DEFAULT_SETTINGS = {
  focusMinutes: 25,
  breakMinutes: 5,
  soundEnabled: true,
};

export const MIN_FOCUS_MINUTES = 1;
export const MAX_FOCUS_MINUTES = 120;
export const MIN_BREAK_MINUTES = 1;
export const MAX_BREAK_MINUTES = 60;
export const FOCUS_COMPLETION_THRESHOLD = 0.8;

/**
 * Clamp focus duration to a safe integer range.
 * @param {number} minutes
 * @returns {number}
 */
export function clampFocusMinutes(minutes) {
  const parsed = Math.round(Number(minutes));
  if (!Number.isFinite(parsed)) return DEFAULT_SETTINGS.focusMinutes;
  return Math.min(MAX_FOCUS_MINUTES, Math.max(MIN_FOCUS_MINUTES, parsed));
}

/**
 * Clamp break duration to a safe integer range.
 * @param {number} minutes
 * @returns {number}
 */
export function clampBreakMinutes(minutes) {
  const parsed = Math.round(Number(minutes));
  if (!Number.isFinite(parsed)) return DEFAULT_SETTINGS.breakMinutes;
  return Math.min(MAX_BREAK_MINUTES, Math.max(MIN_BREAK_MINUTES, parsed));
}

/**
 * Duration in milliseconds for a given mode and settings.
 * @param {'focus'|'break'} mode
 * @param {{ focusMinutes: number, breakMinutes: number }} settings
 * @returns {number}
 */
export function getDurationMs(mode, settings = DEFAULT_SETTINGS) {
  const mins =
    mode === MODES.BREAK ? settings.breakMinutes : settings.focusMinutes;
  return mins * 60 * 1000;
}

/**
 * Local calendar date key (YYYY-MM-DD) for daily session counting.
 * @param {Date} [date]
 * @returns {string}
 */
export function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Create a clean initial application state.
 * @param {Partial<typeof DEFAULT_SETTINGS>} [overrides]
 * @param {string} [todayKey]
 */
export function createInitialState(overrides = {}, todayKey = getTodayKey()) {
  const settings = {
    ...DEFAULT_SETTINGS,
    ...overrides,
    focusMinutes: clampFocusMinutes(
      overrides.focusMinutes ?? DEFAULT_SETTINGS.focusMinutes
    ),
    breakMinutes: clampBreakMinutes(
      overrides.breakMinutes ?? DEFAULT_SETTINGS.breakMinutes
    ),
  };
  const totalMs = getDurationMs(MODES.FOCUS, settings);

  return {
    mode: MODES.FOCUS,
    status: STATUS.IDLE,
    totalMs,
    remainingMs: totalMs,
    endsAt: null,
    focusCounted: false,
    settings,
    stats: {
      dateKey: todayKey,
      completedFocusToday: 0,
    },
  };
}

/**
 * Compute remaining milliseconds accurately from timestamps.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} [now]
 * @returns {number}
 */
export function getRemainingMs(state, now = Date.now()) {
  if (state.status === STATUS.RUNNING && typeof state.endsAt === 'number') {
    return Math.max(0, state.endsAt - now);
  }
  return Math.max(0, state.remainingMs);
}

/**
 * Start or resume the timer.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} [now]
 */
export function startTimer(state, now = Date.now()) {
  if (state.status === STATUS.RUNNING) return state;
  const remainingMs =
    state.remainingMs > 0
      ? state.remainingMs
      : getDurationMs(state.mode, state.settings);

  return {
    ...state,
    status: STATUS.RUNNING,
    remainingMs,
    endsAt: now + remainingMs,
  };
}

/**
 * Pause the timer while preserving exact remaining ms.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} [now]
 */
export function pauseTimer(state, now = Date.now()) {
  if (state.status !== STATUS.RUNNING) return state;
  const remainingMs = getRemainingMs(state, now);

  return {
    ...state,
    status: STATUS.PAUSED,
    remainingMs,
    endsAt: null,
  };
}

/**
 * Reset the current mode back to its full duration.
 * @param {ReturnType<typeof createInitialState>} state
 */
export function resetTimer(state) {
  const totalMs = getDurationMs(state.mode, state.settings);
  return {
    ...state,
    status: STATUS.IDLE,
    totalMs,
    remainingMs: totalMs,
    endsAt: null,
    focusCounted: false,
  };
}

/**
 * Switch between Focus and Break modes.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {'focus'|'break'} nextMode
 */
export function switchMode(state, nextMode) {
  const mode = nextMode === MODES.BREAK ? MODES.BREAK : MODES.FOCUS;
  const totalMs = getDurationMs(mode, state.settings);

  return {
    ...state,
    mode,
    status: STATUS.IDLE,
    totalMs,
    remainingMs: totalMs,
    endsAt: null,
    focusCounted: false,
  };
}

/**
 * Update custom focus duration (in minutes).
 * If currently in Focus mode and not running, immediately refreshes the dial duration.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} minutes
 */
export function setFocusMinutes(state, minutes) {
  const focusMinutes = clampFocusMinutes(minutes);
  const settings = { ...state.settings, focusMinutes };

  if (state.mode === MODES.FOCUS && state.status !== STATUS.RUNNING) {
    const totalMs = getDurationMs(MODES.FOCUS, settings);
    return {
      ...state,
      settings,
      status: STATUS.IDLE,
      totalMs,
      remainingMs: totalMs,
      endsAt: null,
      focusCounted: false,
    };
  }

  return {
    ...state,
    settings,
  };
}

/**
 * Update custom break duration (in minutes).
 * If currently in Break mode and not running, immediately refreshes the dial duration.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} minutes
 */
export function setBreakMinutes(state, minutes) {
  const breakMinutes = clampBreakMinutes(minutes);
  const settings = { ...state.settings, breakMinutes };

  if (state.mode === MODES.BREAK && state.status !== STATUS.RUNNING) {
    const totalMs = getDurationMs(MODES.BREAK, settings);
    return {
      ...state,
      settings,
      status: STATUS.IDLE,
      totalMs,
      remainingMs: totalMs,
      endsAt: null,
    };
  }

  return {
    ...state,
    settings,
  };
}

/**
 * Check whether the active Focus session has reached the dynamic 80% threshold.
 * Works for any session duration (e.g. 48s of 1m, 20m of 25m).
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} [now]
 * @returns {boolean}
 */
export function hasReachedFocusThreshold(state, now = Date.now()) {
  if (state.mode !== MODES.FOCUS || state.totalMs <= 0) return false;
  const remainingMs = getRemainingMs(state, now);
  const elapsedMs = state.totalMs - remainingMs;
  return elapsedMs >= state.totalMs * FOCUS_COMPLETION_THRESHOLD;
}

/**
 * Credit the daily Focus counter once the session reaches 80% elapsed.
 * Safe to call repeatedly — returns the exact same state if already counted or below threshold.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {number} [now]
 * @param {string} [todayKey]
 */
export function creditFocusIfEligible(
  state,
  now = Date.now(),
  todayKey = getTodayKey()
) {
  if (state.focusCounted || !hasReachedFocusThreshold(state, now)) {
    return state;
  }

  const sameDay = state.stats?.dateKey === todayKey;
  const prevCount = sameDay ? state.stats.completedFocusToday : 0;

  return {
    ...state,
    focusCounted: true,
    stats: {
      dateKey: todayKey,
      completedFocusToday: prevCount + 1,
    },
  };
}

/**
 * Complete the current session, increment daily focus counter if Focus wasn't already credited,
 * and prepare the next mode (Focus -> Break, Break -> Focus) in idle state.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {string} [todayKey]
 */
export function completeSession(state, todayKey = getTodayKey()) {
  const wasFocus = state.mode === MODES.FOCUS;
  const nextMode = wasFocus ? MODES.BREAK : MODES.FOCUS;
  const nextTotalMs = getDurationMs(nextMode, state.settings);

  const sameDay = state.stats?.dateKey === todayKey;
  const prevCount = sameDay ? state.stats.completedFocusToday : 0;
  const shouldIncrement = wasFocus && !state.focusCounted;

  return {
    ...state,
    mode: nextMode,
    status: STATUS.IDLE,
    totalMs: nextTotalMs,
    remainingMs: nextTotalMs,
    endsAt: null,
    focusCounted: false,
    stats: {
      dateKey: todayKey,
      completedFocusToday: shouldIncrement ? prevCount + 1 : prevCount,
    },
  };
}

/**
 * Ensure daily stats roll over cleanly when a new day starts.
 * @param {ReturnType<typeof createInitialState>} state
 * @param {string} [todayKey]
 */
export function syncDailyStats(state, todayKey = getTodayKey()) {
  if (state.stats?.dateKey === todayKey) return state;
  return {
    ...state,
    stats: {
      dateKey: todayKey,
      completedFocusToday: 0,
    },
  };
}

/**
 * Format milliseconds into MM:SS (rounding up so 24:59.2 displays as 25:00 -> 24:59 cleanly).
 * @param {number} ms
 * @returns {string}
 */
export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
