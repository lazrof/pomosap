import {
  MODES,
  STATUS,
  clampBreakMinutes,
  clampFocusMinutes,
  createInitialState,
  creditFocusIfEligible,
  getDurationMs,
  getTodayKey,
  syncDailyStats,
} from '../core/timer.js';

const STORAGE_KEY = 'pomosap:v1:state';
const LEGACY_STORAGE_KEY = 'pomosapiens:v1:state';

/**
 * Load persisted timer state safely from localStorage.
 * If a timer was running and already expired while closed, gracefully settles it.
 */
export function loadTimerState(now = Date.now()) {
  const fallback = createInitialState();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;

  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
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

    let focusCounted = Boolean(parsed.focusCounted);
    let completedFocusToday = Number(parsed.stats?.completedFocusToday) || 0;
    const todayKey = getTodayKey();
    const dateKey =
      typeof parsed.stats?.dateKey === 'string'
        ? parsed.stats.dateKey
        : todayKey;

    if (status === STATUS.RUNNING && endsAt) {
      const left = endsAt - now;
      if (left <= 0) {
        if (mode === MODES.FOCUS && !focusCounted) {
          completedFocusToday =
            (dateKey === todayKey ? completedFocusToday : 0) + 1;
        }
        status = STATUS.IDLE;
        endsAt = null;
        remainingMs = totalMs;
        focusCounted = false;
      } else {
        remainingMs = left;
      }
    } else if (status === STATUS.RUNNING) {
      status = STATUS.IDLE;
      endsAt = null;
      remainingMs = totalMs;
      focusCounted = false;
    }

    const hydrated = {
      mode,
      status,
      totalMs,
      remainingMs,
      endsAt,
      focusCounted,
      settings,
      stats: {
        dateKey,
        completedFocusToday,
      },
    };

    return creditFocusIfEligible(syncDailyStats(hydrated, todayKey), now, todayKey);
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
