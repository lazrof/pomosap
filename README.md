# Pomosap

> **Origen de la marca:** *Pomosap* nace de **PomoSapiens** — un Pomodoro hecho para humanos.

Temporizador Pomodoro visual, táctil e instantáneo construido con **Vite + React (JS)** y **Bootstrap 5 (Sass modular)** bajo una arquitectura **local-first / PWA**.

## Desarrollo local

```bash
npm install
npm run dev
```

## Comandos

- `npm run dev` — servidor de desarrollo con recarga instantánea
- `npm run build` — build de producción + generación del Service Worker (PWA)
- `npm run preview` — vista previa local del build de producción
- `npm test` — pruebas unitarias del motor del temporizador

## Estructura del proyecto

- `src/core/` — lógica pura del temporizador basada en timestamps (`timer.js`), textos (`strings.js`), audio Web Audio API (`sound.js`) y notificaciones (`notifications.js`). Sin dependencias del DOM en el motor para facilitar reutilización futura.
- `src/storage/` — persistencia local (`localStorage`) de sesión activa, preferencias de descanso y contador diario.
- `src/hooks/` — hook compartido `usePomodoro.js` consumido por la vista clásica (`/`) y por todas las skins.
- `src/components/` — vista clásica (`ClassicView.jsx`), dial circular SVG (`PomodoroDial.jsx`) y configuración de tiempos (`TimerSettings.jsx`).
- `src/skins/` — registro extensible (`registry.js`) y skins cargadas con `React.lazy` (ej. `vadin/` en `/skin` y `/skin/vadin`) para mantener `/` instantáneo.
- `src/styles/` — `_theme.scss` (paleta y variables Bootstrap editables) y `main.scss` (importación modular de Bootstrap 5 sin JS de Bootstrap).
