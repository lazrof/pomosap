import React, { useEffect, useRef, useState } from 'react';
import {
  MAX_BREAK_MINUTES,
  MAX_FOCUS_MINUTES,
  MIN_BREAK_MINUTES,
  MIN_FOCUS_MINUTES,
  MODES,
  clampBreakMinutes,
  clampFocusMinutes,
} from '../../core/timer.js';
import { SevenSegmentClock } from './SevenSegmentClock.jsx';
import { VadinGauge } from './VadinGauge.jsx';
import { VadinTasks } from './VadinTasks.jsx';
import vadinIdle from './assets/vadin-idle.png';
import vadinFocus from './assets/vadin-focus.png';
import vadinHappy from './assets/vadin-happy.png';
import vadinSleep from './assets/vadin-sleep.png';
import './vadin-skin.scss';

const PIXEL_FONT_ID = 'pomosap-vadin-pixel-font';
const PIXEL_FONT_HREF =
  'https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&display=swap';
const BASE_SESSION_GOAL = 4;
const LOADING_SEGMENTS = 10;

function PixelHeart({ filled }) {
  return (
    <svg
      className="vadin-heart-svg"
      viewBox="0 0 11 10"
      aria-hidden="true"
    >
      <path
        d="M2 0h2v1h1v1h1V1h1V0h2v1h1v1h1v3h-1v1H9v1H8v1H7v1H6v1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1V0z"
        fill="#2e1b13"
      />
      <path
        d="M2 1h2v1h1v1h1V2h1V1h2v1h1v3H9v1H8v1H7v1H6v1H5V8H4V7H3V6H2V5H1V2h1V1z"
        fill={filled ? '#eb5b56' : '#53352b'}
      />
      {filled && <rect x="2" y="2" width="1" height="1" fill="#ffc4c1" />}
    </svg>
  );
}

function PixelStar({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 11 11" aria-hidden="true">
      <path
        d="M5 0h1v2h1v1h1v1h1v1h2v1H9v1H8v1H7v1H6v2H5V9H4V8H3V7H2V6H0V5h2V4h1V3h1V2h1V0z"
        fill="#2e1b13"
      />
      <path
        d="M5 2h1v2h1v1h2v1H7v1H6v2H5V7H4V6H2V5h2V4h1V2z"
        fill="#f0c14b"
      />
      <rect x="5" y="4" width="1" height="2" fill="#fff0a6" />
    </svg>
  );
}

function PixelNote({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M4 1h7v7h-1v2H8v1H7v-1H6V8h1V7h2V4H5v5H4v2H2v1H1v-1H0V9h1V8h2V1h1z"
        fill="#2e1b13"
      />
      <rect x="4" y="2" width="6" height="1" fill="#f0cfa7" />
    </svg>
  );
}

function PixelCursor({ size = 30 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 16" aria-hidden="true">
      <path
        d="M0 0h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2H7v2h1v2H6v1H5v-2H4v-2H3v1H2v1H0V0z"
        fill="#2e1b13"
      />
      <path
        d="M1 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1H6v2h1v2H6v-2H5v-2H3v1H2v1H1V2z"
        fill="#f6e0c5"
      />
    </svg>
  );
}

export default function VadinSkinView({ pomodoro, onNavigate }) {
  const {
    state,
    formattedTime,
    elapsedFraction,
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

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [focusDraft, setFocusDraft] = useState(
    String(state.settings.focusMinutes)
  );
  const [breakDraft, setBreakDraft] = useState(
    String(state.settings.breakMinutes)
  );
  const settingsRef = useRef(null);
  const settingsBtnRef = useRef(null);

  // Cargar fuente pixel SOLO al entrar a /skin (0 impacto en /)
  useEffect(() => {
    if (!document.getElementById(PIXEL_FONT_ID)) {
      const link = document.createElement('link');
      link.id = PIXEL_FONT_ID;
      link.rel = 'stylesheet';
      link.href = PIXEL_FONT_HREF;
      document.head.appendChild(link);
    }
  }, []);

  // Color de barra móvil acorde al grid pastel
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', '#c6dcfd');
    }
  }, []);

  useEffect(() => {
    setFocusDraft(String(state.settings.focusMinutes));
  }, [state.settings.focusMinutes]);

  useEffect(() => {
    setBreakDraft(String(state.settings.breakMinutes));
  }, [state.settings.breakMinutes]);

  // Cerrar config al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!isSettingsOpen) return undefined;

    function handlePointerDown(e) {
      if (
        settingsRef.current?.contains(e.target) ||
        settingsBtnRef.current?.contains(e.target)
      ) {
        return;
      }
      setIsSettingsOpen(false);
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') setIsSettingsOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSettingsOpen]);

  function handleBackToClassic(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate('/');
  }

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
      updateFocusMinutes(Math.round(num));
    }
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
      updateBreakMinutes(Math.round(num));
    }
  }

  const isBreak = state.mode === MODES.BREAK;
  const remainingFraction = 1 - elapsedFraction;
  const completedCount = state.stats.completedFocusToday;
  const totalHearts = Math.max(BASE_SESSION_GOAL, completedCount);
  const filledSegments = Math.round(elapsedFraction * LOADING_SEGMENTS);

  // Estado visual de Vadín
  let mascotSrc = vadinIdle;
  let mascotAlt = 'Vadín descansando atento';
  let mascotClass = '';
  let statusMessage = '¡Vadín está listo para enfocarse contigo!';

  if (isBreak) {
    mascotSrc = vadinSleep;
    mascotAlt = 'Vadín durmiendo';
    mascotClass = isRunning ? 'is-sleeping' : '';
    statusMessage = isRunning
      ? 'Vadín está tomando una siesta... zZz'
      : 'Hora de un descanso con Vadín';
  } else if (isEarned) {
    mascotSrc = vadinHappy;
    mascotAlt = 'Vadín feliz por completar el 80% del pomodoro';
    mascotClass = 'is-happy';
    statusMessage = '¡Vadín está orgulloso de ti! Pomodoro ganado ✓';
  } else if (isRunning) {
    mascotSrc = vadinFocus;
    mascotAlt = 'Vadín concentrado';
    mascotClass = 'is-running';
    statusMessage = '¡Vadín está concentrado contigo!';
  } else if (isPaused) {
    mascotSrc = vadinIdle;
    mascotAlt = 'Vadín esperando';
    statusMessage = 'Vadín te espera para continuar...';
  }

  const loadingLabel = isBreak
    ? 'Descansando...'
    : isEarned
      ? '¡80% logrado!'
      : isRunning
        ? 'Cargando...'
        : isPaused
          ? 'En pausa...'
          : 'Listo...';

  const primaryLabel = isRunning
    ? 'Pausar'
    : isPaused
      ? 'Continuar'
      : 'Iniciar';

  return (
    <div className="vadin-shell">
      {/* Decoraciones pixel sutiles en desktop */}
      <div className="vadin-decor vadin-decor--star-tl">
        <PixelStar size={36} />
      </div>
      <div className="vadin-decor vadin-decor--star-tr">
        <PixelStar size={32} />
      </div>
      <div className="vadin-decor vadin-decor--note-tr">
        <PixelNote size={34} />
      </div>
      <div className="vadin-decor vadin-decor--cursor-ml">
        <PixelCursor size={28} />
      </div>
      <div className="vadin-decor vadin-decor--cursor-mr">
        <PixelCursor size={30} />
      </div>
      <div className="vadin-decor vadin-decor--note-bl">
        <PixelNote size={32} />
      </div>

      <div className="vadin-frame">
        <main className="vadin-window">
          <header className="vadin-titlebar">
            <span className="vadin-titlebar-label">POMOSAP</span>
            <div className="vadin-titlebar-controls">
              <button
                type="button"
                className={`vadin-win-btn ${
                  !state.settings.soundEnabled ? 'is-muted' : ''
                }`}
                onClick={toggleSound}
                title={
                  state.settings.soundEnabled
                    ? 'Silenciar sonido'
                    : 'Activar sonido'
                }
                aria-label={
                  state.settings.soundEnabled
                    ? 'Sonido activado'
                    : 'Sonido silenciado'
                }
              >
                ♪
              </button>
              <button
                ref={settingsBtnRef}
                type="button"
                className={`vadin-win-btn ${isSettingsOpen ? 'is-active' : ''}`}
                onClick={() => setIsSettingsOpen((o) => !o)}
                aria-expanded={isSettingsOpen}
                title="Configurar Pomo y Descanso"
                aria-label="Configuración"
              >
                ···
              </button>
              <a
                href="/"
                className="vadin-win-btn"
                onClick={handleBackToClassic}
                title="Volver a la vista clásica rápida"
                aria-label="Cerrar skin y volver a la vista clásica"
              >
                ×
              </a>
            </div>
          </header>

          <div className="vadin-window-body">
            {isSettingsOpen && (
              <div
                ref={settingsRef}
                className="vadin-settings"
                role="region"
                aria-label="Configuración"
              >
                <div className="vadin-settings-head">
                  <span>CONFIG (MIN)</span>
                  <button
                    type="button"
                    className="vadin-mini-btn"
                    onClick={() => setIsSettingsOpen(false)}
                  >
                    OK
                  </button>
                </div>

                <div className="vadin-settings-grid">
                  <div className="vadin-settings-field">
                    <label htmlFor="vadin-focus-min">Pomo</label>
                    <input
                      id="vadin-focus-min"
                      type="number"
                      min={MIN_FOCUS_MINUTES}
                      max={MAX_FOCUS_MINUTES}
                      value={focusDraft}
                      onChange={handleFocusInput}
                      onBlur={() => {
                        const c = clampFocusMinutes(focusDraft);
                        setFocusDraft(String(c));
                        updateFocusMinutes(c);
                      }}
                    />
                  </div>
                  <div className="vadin-settings-field">
                    <label htmlFor="vadin-break-min">Descanso</label>
                    <input
                      id="vadin-break-min"
                      type="number"
                      min={MIN_BREAK_MINUTES}
                      max={MAX_BREAK_MINUTES}
                      value={breakDraft}
                      onChange={handleBreakInput}
                      onBlur={() => {
                        const c = clampBreakMinutes(breakDraft);
                        setBreakDraft(String(c));
                        updateBreakMinutes(c);
                      }}
                    />
                  </div>
                </div>

                <div className="vadin-settings-toggles">
                  <button
                    type="button"
                    className={`vadin-mini-btn ${
                      state.settings.soundEnabled ? 'is-on' : ''
                    }`}
                    onClick={toggleSound}
                  >
                    Sonido: {state.settings.soundEnabled ? 'ON' : 'OFF'}
                  </button>
                  {notificationsSupported && (
                    <button
                      type="button"
                      className={`vadin-mini-btn ${
                        notifPermission === 'granted' ? 'is-on' : ''
                      }`}
                      disabled={notifPermission === 'denied'}
                      onClick={requestNotifications}
                    >
                      Alertas:{' '}
                      {notifPermission === 'granted'
                        ? 'ON'
                        : notifPermission === 'denied'
                          ? 'BLOQ'
                          : 'OFF'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <h1 className="vadin-heading">
              {isBreak ? 'DESCANSO' : "VADÍN'S FOCUS"}
            </h1>

            <div
              className="vadin-mode-tabs"
              role="tablist"
              aria-label="Modo del temporizador"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isBreak}
                className={`vadin-mode-tab ${!isBreak ? 'is-active' : ''}`}
                onClick={() => selectMode(MODES.FOCUS)}
              >
                Focus
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isBreak}
                className={`vadin-mode-tab ${isBreak ? 'is-active' : ''}`}
                onClick={() => selectMode(MODES.BREAK)}
              >
                Descanso
              </button>
            </div>

            <VadinGauge
              remainingFraction={remainingFraction}
              mode={state.mode}
              isEarned={isEarned}
            >
              <SevenSegmentClock value={formattedTime} />
              <img
                src={mascotSrc}
                alt={mascotAlt}
                width="95"
                height="89"
                className={`vadin-mascot ${mascotClass}`}
                draggable="false"
              />
            </VadinGauge>

            <div className="vadin-actions">
              <button
                type="button"
                className="vadin-btn-primary"
                onClick={toggleStartPause}
              >
                {primaryLabel}
              </button>

              <div className="vadin-secondary-row">
                {isRunning || isPaused ? (
                  <>
                    <button
                      type="button"
                      className="vadin-btn-secondary"
                      onClick={reset}
                    >
                      Reiniciar
                    </button>
                    <button
                      type="button"
                      className={`vadin-btn-secondary ${
                        isEarned ? 'is-earned' : ''
                      }`}
                      onClick={skip}
                    >
                      {isEarned ? 'Terminar ✓' : 'Saltar'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="vadin-btn-secondary"
                    onClick={() =>
                      selectMode(isBreak ? MODES.FOCUS : MODES.BREAK)
                    }
                  >
                    {isBreak ? 'Ir a Focus' : 'Descanso'}
                  </button>
                )}
              </div>
            </div>

            <div className="vadin-meta-row">
              <div className="vadin-loading-box">
                <div className="vadin-loading-label">{loadingLabel}</div>
                <div
                  className="vadin-loading-track"
                  role="progressbar"
                  aria-valuenow={Math.round(elapsedFraction * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progreso de la sesión"
                >
                  {Array.from({ length: LOADING_SEGMENTS }, (_, i) => {
                    const filled = i < filledSegments;
                    return (
                      <span
                        key={i}
                        className={`vadin-loading-seg ${
                          filled ? (isEarned ? 'is-earned' : 'is-filled') : ''
                        }`}
                      />
                    );
                  })}
                  {!isBreak && <span className="vadin-loading-mark80" />}
                </div>
              </div>

              <div className="vadin-sessions-box">
                <span className="vadin-sessions-label">
                  {completedCount}/{totalHearts} SESSIONS
                </span>
                <div
                  key={celebrateTick}
                  className={`vadin-hearts ${
                    celebrateTick > 0 ? 'is-celebrating' : ''
                  }`}
                  aria-label={`${completedCount} sesiones completadas hoy`}
                >
                  {Array.from({ length: totalHearts }, (_, i) => (
                    <PixelHeart key={i} filled={i < completedCount} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>

        <VadinTasks />

        <div className="vadin-status-pill" role="status" aria-live="polite">
          {statusMessage}
        </div>

        <a
          href="/"
          className="vadin-back-link"
          onClick={handleBackToClassic}
        >
          ← Volver a Pomosap clásico
        </a>
      </div>
    </div>
  );
}
