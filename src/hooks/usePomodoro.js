import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MODES,
  STATUS,
  completeSession,
  creditFocusIfEligible,
  formatTime,
  getRemainingMs,
  hasReachedFocusThreshold,
  pauseTimer,
  resetTimer,
  setBreakMinutes,
  setFocusMinutes,
  startTimer,
  switchMode,
  syncDailyStats,
} from '../core/timer.js';
import { STRINGS } from '../core/strings.js';
import { playCompletionChime, unlockAudio } from '../core/sound.js';
import {
  getNotificationPermission,
  isNotificationsSupported,
  requestNotificationPermission,
  sendBrowserNotification,
} from '../core/notifications.js';
import { loadTimerState, saveTimerState } from '../storage/timerStorage.js';

/**
 * Shared Pomodoro timer hook used by both the default fast view (/)
 * and any lazy-loaded skin (/skin, /skin/<id>).
 */
export function usePomodoro() {
  const [state, setState] = useState(() => loadTimerState());
  const [now, setNow] = useState(() => Date.now());
  const [celebrateTick, setCelebrateTick] = useState(0);
  const [notifPermission, setNotifPermission] = useState(() =>
    getNotificationPermission()
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  // Persistir estado solo en transiciones reales (no en cada frame)
  useEffect(() => {
    saveTimerState(state);
  }, [state]);

  const finishCurrentSession = useCallback(() => {
    const current = stateRef.current;
    const completedMode = current.mode;

    if (current.settings.soundEnabled) {
      playCompletionChime(completedMode);
    }

    if (completedMode === MODES.FOCUS) {
      sendBrowserNotification(
        STRINGS.notifications.focusCompleteTitle,
        STRINGS.notifications.focusCompleteBody(current.settings.breakMinutes)
      );
    } else {
      sendBrowserNotification(
        STRINGS.notifications.breakCompleteTitle,
        STRINGS.notifications.breakCompleteBody
      );
    }

    if (completedMode === MODES.FOCUS && !current.focusCounted) {
      setCelebrateTick((c) => c + 1);
    }

    setState((prev) => completeSession(prev));
    setNow(Date.now());
  }, []);

  // Tick fluido cuando el timer está corriendo + sincronización al volver a la pestaña
  useEffect(() => {
    if (state.status !== STATUS.RUNNING) return undefined;

    let rafId = null;
    let intervalId = null;

    const checkTick = () => {
      const currentNow = Date.now();
      const current = stateRef.current;
      const left = getRemainingMs(current, currentNow);
      if (left <= 0) {
        finishCurrentSession();
        return false;
      }

      if (!current.focusCounted && hasReachedFocusThreshold(current, currentNow)) {
        setState((prev) => creditFocusIfEligible(prev, currentNow));
        setCelebrateTick((c) => c + 1);
      }

      setNow(currentNow);
      return true;
    };

    const loop = () => {
      if (document.visibilityState === 'visible') {
        if (checkTick()) {
          rafId = window.requestAnimationFrame(loop);
        }
      }
    };

    rafId = window.requestAnimationFrame(loop);
    // Respaldo para pestañas en segundo plano (actualiza título y dispara alerta al terminar)
    intervalId = window.setInterval(checkTick, 500);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setState((prev) => syncDailyStats(prev));
        if (checkTick()) {
          window.cancelAnimationFrame(rafId);
          rafId = window.requestAnimationFrame(loop);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [state.status, finishCurrentSession]);

  const remainingMs = getRemainingMs(state, now);
  const formattedTime = formatTime(remainingMs);
  const safeTotal = Math.max(1, state.totalMs);
  const elapsedFraction = Math.min(1, Math.max(0, 1 - remainingMs / safeTotal));
  const isRunning = state.status === STATUS.RUNNING;
  const isPaused = state.status === STATUS.PAUSED;
  const isIdle = state.status === STATUS.IDLE;
  const isEarned = state.mode === MODES.FOCUS && state.focusCounted;

  // Título dinámico de la pestaña
  useEffect(() => {
    if (state.status === STATUS.IDLE) {
      document.title = STRINGS.appName;
    } else {
      const modeLabel =
        state.mode === MODES.FOCUS ? STRINGS.modes.focus : STRINGS.modes.break;
      document.title = `${formattedTime} · ${modeLabel} — ${STRINGS.appName}`;
    }
  }, [formattedTime, state.status, state.mode]);

  const toggleStartPause = useCallback(() => {
    unlockAudio();
    const currentNow = Date.now();
    setNow(currentNow);
    setState((prev) =>
      prev.status === STATUS.RUNNING
        ? pauseTimer(prev, currentNow)
        : startTimer(prev, currentNow)
    );
  }, []);

  const reset = useCallback(() => {
    setState((prev) => resetTimer(prev));
  }, []);

  const skip = useCallback(() => {
    setState((prev) =>
      switchMode(
        prev,
        prev.mode === MODES.FOCUS ? MODES.BREAK : MODES.FOCUS
      )
    );
  }, []);

  const selectMode = useCallback((mode) => {
    setState((prev) => (prev.mode === mode ? prev : switchMode(prev, mode)));
  }, []);

  const updateFocusMinutes = useCallback((minutes) => {
    setState((prev) => setFocusMinutes(prev, minutes));
  }, []);

  const updateBreakMinutes = useCallback((minutes) => {
    setState((prev) => setBreakMinutes(prev, minutes));
  }, []);

  const toggleSound = useCallback(() => {
    unlockAudio();
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  }, []);

  const requestNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setNotifPermission(result);
  }, []);

  // Atajos de teclado: Space (iniciar/pausar), R (reiniciar)
  useEffect(() => {
    function handleKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      ) {
        return;
      }

      if (e.code === 'Space' && tag !== 'button') {
        e.preventDefault();
        toggleStartPause();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        reset();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleStartPause, reset]);

  return {
    state,
    remainingMs,
    formattedTime,
    elapsedFraction,
    isIdle,
    isRunning,
    isPaused,
    isEarned,
    celebrateTick,
    notifPermission,
    notificationsSupported: isNotificationsSupported(),
    toggleStartPause,
    reset,
    skip,
    selectMode,
    updateFocusMinutes,
    updateBreakMinutes,
    toggleSound,
    requestNotifications,
  };
}
