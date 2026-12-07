import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MODES,
  STATUS,
  completeSession,
  formatTime,
  getRemainingMs,
  pauseTimer,
  resetTimer,
  setBreakMinutes,
  startTimer,
  switchMode,
  syncDailyStats,
} from './core/timer.js';
import { STRINGS } from './core/strings.js';
import { playCompletionChime, unlockAudio } from './core/sound.js';
import {
  getNotificationPermission,
  isNotificationsSupported,
  requestNotificationPermission,
  sendBrowserNotification,
} from './core/notifications.js';
import { loadTimerState, saveTimerState } from './storage/timerStorage.js';
import { PomodoroDial } from './components/PomodoroDial.jsx';
import { BreakCustomizer } from './components/BreakCustomizer.jsx';

const THEME_COLORS = {
  [MODES.FOCUS]: '#98243a',
  [MODES.BREAK]: '#3d8a74',
};

export function App() {
  const [state, setState] = useState(() => loadTimerState());
  const [now, setNow] = useState(() => Date.now());
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [notifPermission, setNotifPermission] = useState(() =>
    getNotificationPermission()
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  // Persistir estado solo en transiciones reales (no en cada frame)
  useEffect(() => {
    saveTimerState(state);
  }, [state]);

  // Actualizar color de la barra del navegador / PWA según modo inmersivo
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[state.mode]);
    }
  }, [state.mode]);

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
      const left = getRemainingMs(stateRef.current, currentNow);
      if (left <= 0) {
        finishCurrentSession();
        return false;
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
  const isRunning = state.status === STATUS.RUNNING;
  const isPaused = state.status === STATUS.PAUSED;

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

  const handleToggleStartPause = useCallback(() => {
    unlockAudio();
    const currentNow = Date.now();
    setNow(currentNow);
    setState((prev) =>
      prev.status === STATUS.RUNNING
        ? pauseTimer(prev, currentNow)
        : startTimer(prev, currentNow)
    );
  }, []);

  const handleReset = useCallback(() => {
    setState((prev) => resetTimer(prev));
  }, []);

  const handleSkip = useCallback(() => {
    setState((prev) =>
      switchMode(
        prev,
        prev.mode === MODES.FOCUS ? MODES.BREAK : MODES.FOCUS
      )
    );
  }, []);

  const handleSelectMode = useCallback((mode) => {
    setState((prev) => (prev.mode === mode ? prev : switchMode(prev, mode)));
  }, []);

  const handleBreakMinutesChange = useCallback((minutes) => {
    setState((prev) => setBreakMinutes(prev, minutes));
  }, []);

  const handleToggleSound = useCallback(() => {
    unlockAudio();
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  }, []);

  const handleRequestNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setNotifPermission(result);
  }, []);

  // Atajos de teclado: Space (iniciar/pausar), R (reiniciar)
  useEffect(() => {
    function handleKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      if (e.code === 'Space' && tag !== 'button') {
        e.preventDefault();
        handleToggleStartPause();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReset();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleToggleStartPause, handleReset]);

  const primaryButtonLabel = isRunning
    ? STRINGS.actions.pause
    : isPaused
      ? STRINGS.actions.resume
      : STRINGS.actions.start;

  const modeName =
    state.mode === MODES.FOCUS ? STRINGS.modes.focus : STRINGS.modes.break;

  return (
    <div className="pomo-shell" data-mode={state.mode}>
      <header className="pomo-header">
        <p className="pomo-brand">{STRINGS.appName}</p>

        <div className="d-flex align-items-center gap-2 flex-wrap justify-content-center">
          <div
            className="pomo-mode-switch"
            role="tablist"
            aria-label="Modo del temporizador"
          >
            <button
              type="button"
              role="tab"
              aria-selected={state.mode === MODES.FOCUS}
              className={`btn-pomo-mode ${
                state.mode === MODES.FOCUS ? 'is-active' : ''
              }`}
              onClick={() => handleSelectMode(MODES.FOCUS)}
            >
              {STRINGS.modes.focus}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.mode === MODES.BREAK}
              className={`btn-pomo-mode ${
                state.mode === MODES.BREAK ? 'is-active' : ''
              }`}
              onClick={() => handleSelectMode(MODES.BREAK)}
            >
              {STRINGS.modes.break} · {state.settings.breakMinutes}m
            </button>
          </div>

          <button
            type="button"
            className={`btn-pomo-customize ${isCustomizerOpen ? 'is-open' : ''}`}
            onClick={() => setIsCustomizerOpen((open) => !open)}
            aria-expanded={isCustomizerOpen}
            aria-label={STRINGS.actions.customizeBreak}
            title={STRINGS.actions.customizeBreak}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="1" y1="14" x2="7" y2="14" />
              <line x1="9" y1="8" x2="15" y2="8" />
              <line x1="17" y1="16" x2="23" y2="16" />
            </svg>
            <span className="d-none d-sm-inline">
              {STRINGS.modes.break}
            </span>
          </button>
        </div>

        {isCustomizerOpen && (
          <BreakCustomizer
            breakMinutes={state.settings.breakMinutes}
            onChange={handleBreakMinutesChange}
            onClose={() => setIsCustomizerOpen(false)}
          />
        )}
      </header>

      <main className="pomo-stage">
        <PomodoroDial
          remainingMs={remainingMs}
          totalMs={state.totalMs}
          label={`${modeName}: ${formattedTime}`}
        />

        <div className="pomo-time-display" aria-live="off">
          {formattedTime}
        </div>

        <button
          type="button"
          className="btn btn-lg btn-pomo-primary"
          onClick={handleToggleStartPause}
        >
          {primaryButtonLabel}
        </button>

        <div className="pomo-secondary-actions">
          {(isRunning || isPaused) && (
            <>
              <button
                type="button"
                className="btn btn-pomo-secondary"
                onClick={handleReset}
              >
                {STRINGS.actions.reset}
              </button>
              <button
                type="button"
                className="btn btn-pomo-secondary"
                onClick={handleSkip}
              >
                {STRINGS.actions.skip}
              </button>
            </>
          )}
        </div>
      </main>

      <footer className="pomo-footer">
        <div className="pomo-footer-row">
          <span className="pomo-today-badge">
            <span className="pomo-today-dot" aria-hidden="true" />
            {STRINGS.status.todayCount(state.stats.completedFocusToday)}
          </span>

          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              className={`btn-pomo-icon ${
                state.settings.soundEnabled ? 'is-on' : ''
              }`}
              onClick={handleToggleSound}
              aria-label={
                state.settings.soundEnabled
                  ? STRINGS.status.soundOn
                  : STRINGS.status.soundOff
              }
              title={
                state.settings.soundEnabled
                  ? STRINGS.status.soundOn
                  : STRINGS.status.soundOff
              }
            >
              {state.settings.soundEnabled ? (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>

            {isNotificationsSupported() && (
              <button
                type="button"
                className={`btn-pomo-icon ${
                  notifPermission === 'granted' ? 'is-on' : ''
                }`}
                onClick={handleRequestNotifications}
                disabled={notifPermission === 'denied'}
                aria-label={
                  notifPermission === 'granted'
                    ? STRINGS.status.notificationsOn
                    : notifPermission === 'denied'
                      ? STRINGS.status.notificationsBlocked
                      : STRINGS.status.notificationsOff
                }
                title={
                  notifPermission === 'granted'
                    ? STRINGS.status.notificationsOn
                    : notifPermission === 'denied'
                      ? STRINGS.status.notificationsBlocked
                      : STRINGS.status.notificationsOff
                }
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <span className="pomo-shortcuts">{STRINGS.shortcutsHint}</span>
      </footer>
    </div>
  );
}

export default App;
