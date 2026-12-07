import {
  MODES,
  STATUS,
  clampBreakMinutes,
  clampFocusMinutes,
  createInitialState,
  getDurationMs,
  getTodayKey,
  syncDailyStats,
} from '../core/timer.js';

const STORAGE_KEY = 'pomosapiens:v1:state';

/**
 * Load persisted timer state safely from localStorage.
 * If a timer was running and already expired while closed, gracefully settles it.
 */
export function loadTimerState(now = Date.now()) {
  const fallback = createInitialState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const settings = {
      focusMinutes: clampFocusMinutes(parsed.settings?.focusMinutes ?? 25),
      breakMinutes: clampBreakMinutes(parsed.settings?.breakMinutes ?? 5),
      soundEnabled: parsed.settings?.soundEnabled !== false,
    };

    const mode = parsed.mode === MODES.BREAK ? MODES.BREAK : MODES.FOCUS;
    const totalMs = getDurationMs(mode, settings);

    let status = Object.values(STATUS).includes(parsed.status)
      ? parsed.status
      : STATUS.IDLE;
    let endsAt = typeof parsed.endsAt === 'number' ? parsed.endsAt : null;
    let remainingMs =
      typeof parsed.remainingMs === 'number'
        ? Math.min(totalMs, Math.max(0, parsed.remainingMs))
        : totalMs;

    if (status === STATUS.RUNNING && endsAt) {
      const left = endsAt - now;
      if (left <= 0) {
        status = STATUS.IDLE;
        endsAt = null;
        remainingMs = totalMs;
      } else {
        remainingMs = left;
      }
    } else if (status === STATUS.RUNNING) {
      status = STATUS.IDLE;
      endsAt = null;
      remainingMs = totalMs;
    }

    const hydrated = {
      mode,
      status,
      totalMs,
      remainingMs,
      endsAt,
      settings,
      stats: {
        dateKey:
          typeof parsed.stats?.dateKey === 'string'
            ? parsed.stats.dateKey
            : getTodayKey(),
        completedFocusToday: Number(parsed.stats?.completedFocusToday) || 0,
      },
    };

    return syncDailyStats(hydrated);
  } catch {
    return fallback;
  }
}

/**
 * Persist timer state to localStorage.
 * @param {ReturnType<typeof createInitialState>} state
 */
export function saveTimerState(state) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode errors
  }
}
