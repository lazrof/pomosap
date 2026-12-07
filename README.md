# Pomosapiens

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
- `src/components/` — dial circular SVG (`PomodoroDial.jsx`) y selector rápido de duración del descanso (`BreakCustomizer.jsx`).
- `src/styles/` — `_theme.scss` (paleta y variables Bootstrap editables) y `main.scss` (importación modular de Bootstrap 5 sin JS de Bootstrap).
