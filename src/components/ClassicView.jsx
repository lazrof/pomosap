import React, { useEffect, useRef, useState } from 'react';
import { MODES } from '../core/timer.js';
import { STRINGS } from '../core/strings.js';
import { PomodoroDial } from './PomodoroDial.jsx';
import { TimerSettings } from './TimerSettings.jsx';

const THEME_COLORS = {
  [MODES.FOCUS]: '#f03a5b',
  [MODES.BREAK]: '#3d8a74',
};

export function ClassicView({ pomodoro, onNavigate }) {
  const {
    state,
    remainingMs,
    formattedTime,
    isRunning,
    isPaused,
    isEarned,
    celebrateTick,
    notifPermission,
    notificationsSupported,
    toggleStartPause,
    reset,
    skip,
    selectMode,
    updateFocusMinutes,
    updateBreakMinutes,
    toggleSound,
    requestNotifications,
  } = pomodoro;

  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const settingsPanelRef = useRef(null);
  const settingsButtonRef = useRef(null);

  // Actualizar color de la barra del navegador / PWA según modo inmersivo
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', THEME_COLORS[state.mode]);
    }
  }, [state.mode]);

  // Cerrar panel de configuración al hacer clic fuera
  useEffect(() => {
    if (!isCustomizerOpen) return undefined;

    function handlePointerDown(e) {
      const target = e.target;
      if (
        settingsPanelRef.current?.contains(target) ||
        settingsButtonRef.current?.contains(target)
      ) {
        return;
      }
      setIsCustomizerOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isCustomizerOpen]);

  const primaryButtonLabel = isRunning
    ? STRINGS.actions.pause
    : isPaused
      ? STRINGS.actions.resume
      : STRINGS.actions.start;

  const modeName =
    state.mode === MODES.FOCUS ? STRINGS.modes.focus : STRINGS.modes.break;

  function handleOpenSkins(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate('/skin');
  }

  return (
    <div className="pomo-shell" data-mode={state.mode}>
      <a
        href="/skin"
        className="btn-pomo-skins-chip"
        onClick={handleOpenSkins}
        title="Probar skin retro de Vadín"
      >
        <span aria-hidden="true">✦</span>
        <span>Skins</span>
      </a>

      <header className="pomo-header">
        <p className="pomo-brand">{STRINGS.appName}</p>

        <div className="pomo-mode-switch">
          <div
            className="d-inline-flex align-items-center gap-1"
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
              onClick={() => selectMode(MODES.FOCUS)}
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
              onClick={() => selectMode(MODES.BREAK)}
            >
              {STRINGS.modes.break}
            </button>
          </div>

          <button
            ref={settingsButtonRef}
            type="button"
            className={`btn-pomo-customize ${isCustomizerOpen ? 'is-open' : ''}`}
            onClick={() => setIsCustomizerOpen((open) => !open)}
            aria-expanded={isCustomizerOpen}
            aria-label={STRINGS.actions.openSettings}
            title={STRINGS.actions.openSettings}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
            </svg>
          </button>
        </div>

        {isCustomizerOpen && (
          <TimerSettings
            panelRef={settingsPanelRef}
            focusMinutes={state.settings.focusMinutes}
            breakMinutes={state.settings.breakMinutes}
            onFocusChange={updateFocusMinutes}
            onBreakChange={updateBreakMinutes}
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
          onClick={toggleStartPause}
        >
          {primaryButtonLabel}
        </button>

        <div className="pomo-secondary-actions">
          {(isRunning || isPaused) && (
            <>
              <button
                type="button"
                className="btn btn-pomo-secondary"
                onClick={reset}
              >
                {STRINGS.actions.reset}
              </button>
              <button
                type="button"
                className="btn btn-pomo-secondary"
                onClick={skip}
              >
                {isEarned ? STRINGS.actions.finishEarned : STRINGS.actions.skip}
              </button>
            </>
          )}
        </div>
      </main>

      <footer className="pomo-footer">
        <div className="pomo-footer-row">
          <span
            key={celebrateTick}
            className={`pomo-today-badge ${
              celebrateTick > 0 ? 'is-celebrating' : ''
            }`}
          >
            <span className="pomo-today-dot" aria-hidden="true" />
            {STRINGS.status.todayCount(state.stats.completedFocusToday)}
          </span>

          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              className={`btn-pomo-icon ${
                state.settings.soundEnabled ? 'is-on' : ''
              }`}
              onClick={toggleSound}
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

            {notificationsSupported && (
              <button
                type="button"
                className={`btn-pomo-icon ${
                  notifPermission === 'granted' ? 'is-on' : ''
                }`}
                onClick={requestNotifications}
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
