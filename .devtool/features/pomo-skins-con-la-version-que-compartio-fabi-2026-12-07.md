---
id: "pomo-skins-con-la-version-que-compartio-fabi-2026-12-07"
status: "in-progress"
priority: "medium"
assignee: null
epic: null
dueDate: null
created: "2026-12-07T19:14:40.334Z"
modified: "2026-12-07T20:06:00.000Z"
completedAt: null
labels: ["skin", "ui", "retro"]
order: "a1"
---
# Pomo Skins, con la version que compartio fabi

Idea base: crear otra vista en `/skin` donde replanteemos la UI con un skin adicional estilo retro pixel-art / ventana clásica (referencia guardada en `.devtool/assets/skin-retro-ref.jpg`). En vez de la bolita verde, la mascota será un perrito **Schnauzer gris/negro llamado Vadin** (**Skin #1**). Si la idea pega, haremos muchas más skins. La versión clásica sin skin (`/`) debe seguir siendo absurdamente rápida.

---

## Plan Técnico — Sistema de Skins (Skin #1: Vadin Retro Cozy)

### Objetivo y Valor B2C
- Crear una **base extensible de skins** (`src/skins/registry.js`) estrenando la **Skin #1: Vadin** (estética retro *cozy* pixel-art) en `/skin` (y preparada para `/skin/<id>` cuando haya más skins).
- Mantener **0 bytes de impacto** en la carga inicial de `/` (la versión clásica y rápida).
- Abrir una vía natural de **diferenciación viral y futura monetización** (Pomosap clásico gratis y ultra rápido; skins y mascotas coleccionables con costo marginal ~$0).

---

## Arquitectura (Cero impacto en `/` y lista para muchas skins)

1. **Hook compartido de lógica (`src/hooks/usePomodoro.js`)**
   - Extraer de `src/App.jsx` todo el estado y efectos del timer (timestamps, regla dinámica del 80%, `localStorage`, audio Web Audio API, notificaciones, `document.title`, atajos de teclado).
   - Tanto `/` como cualquier skin consumen exactamente el mismo hook: cero lógica duplicada y puedes cambiar de skin en mitad de un Pomodoro sin perder ni un segundo.
2. **Registro extensible de skins (`src/skins/registry.js`)**
   - Cada skin vive aislada en `src/skins/<id>/` (ej. `src/skins/vadin/`) y se registra con `React.lazy`. Agregar Skin #2, #3, etc. no toca el motor ni engorda `/`.
3. **Routing mínimo sin librerías (~20 líneas, 0 KB extra)**
   - Usar `window.location.pathname` + evento `popstate` (sin instalar `react-router-dom`).
   - `/` → carga directa de la vista clásica actual.
   - `/skin` (y `/skin/vadin`) → carga diferida con `React.lazy(() => import('./skins/vadin/VadinSkinView.jsx'))`.
   - Agregar fallback SPA para deploys (`public/_redirects` o `vercel.json`) para que recargar `/skin` funcione directo en producción.
4. **Aislamiento de CSS, fuentes y PWA**
   - `src/skins/vadin/vadin-skin.scss` y fuentes pixel se importan **exclusivamente** dentro de `VadinSkinView.jsx` (Vite genera chunks separados que `/` nunca descarga).
   - Configurar `vite-plugin-pwa` para **no precachear** los assets de skins al entrar por primera vez a `/` (usar `runtimeCaching` bajo demanda al visitar `/skin`).

---

## Desglose Visual de `.devtool/assets/skin-retro-ref.jpg`

| Elemento | Diseño / Comportamiento | Técnica y peso estimado |
| :--- | :--- | :--- |
| **Fondo cuadrícula pastel** | Azul lavanda suave con grid blanco + adornos pixel flotantes en desktop (estrellas, notas, cursor). | CSS `linear-gradient` (0 KB) + mini SVGs (< 2 KB). |
| **Ventana retro OS** | Marco crema cálido (`#fff3e2`), borde café oscuro (`#2e1b13`, no negro puro), barra `POMOSAP` con `_ □ ×` (`×` puede volver a `/`, ícono para config Pomo/Descanso). | CSS puro con bordes/pasos pixel (0 KB imágenes). |
| **Encabezado interno** | Título `VADIN'S FOCUS` (cambia a `DESCANSO DE VADIN` en modo Break). | Fuente pixel WOFF2 subset con `font-display: swap`. |
| **Arco de progreso circular** | Arco abierto abajo (~290°) en verde lima con textura punteada (escala 100% de la sesión; tono alterno en Descanso). | SVG puro con `<pattern>` (~2 KB, 60fps). |
| **Reloj `25:00` 7-segmentos** | Números digitales estilo LCD centrados sobre la mascota, `tabular-nums`. | SVG 7-segmentos (0 KB fuente) o mini WOFF2 (~10 KB). |
| **Mascota: Vadin (Schnauzer gris/negro)** | Pixel art 48×48 / 64×64 con 3–4 estados: `idle` (sentado/parpadeo), `focus` (atento), `earned` (≥ 80% feliz/estrellitas), `break` (durmiendo `zZz`). | Sprite sheet PNG/WebP con `image-rendering: pixelated` + CSS `steps()` (~5–15 KB). |
| **Botones táctiles retro** | Estilo beige/durazno biselado (`COMENZAR` / `PAUSAR` / `CONTINUAR` + secundario `REINICIAR` / `SALTAR` / `TERMINAR ✓`). | CSS puro, efecto presionado `translateY(2px)`. |
| **Barra `Cargando...`** | Barra segmentada estilo retro que muestra el avance del Pomodoro actual (posible marca sutil en el 80%). | CSS puro. |
| **Contador `X/4 SESSIONS` + corazones** | Conectado directo a `completedFocusToday`; cada corazón se llena y hace pop al cruzar el 80%. | Mini SVG pixel (~0.5 KB). |
| **Carpetitas `Tareas`** | Simple to-do list (agregar, chulear, eliminar) guardado en `localStorage` (`pomosap:v1:tasks`), presentado con tarjetas estilo carpeta. Conectable luego al futuro diario/swipe. | HTML + CSS puro. |
| **Barra inferior de mensaje** | Frase *cozy* según estado (ej. *"¡Vadin está concentrado contigo!"*, *"¡Vadin está orgulloso de ti!"* al 80%, *"Vadin está descansando... zZz"*). Conectable al ticket de frases aleatorias. | Texto dinámico ligero. |
| **Ventana `"Your music"`** | **Fuera de v1** (dejar para fase posterior: sonido ambiente / enlace a playlist). | — |

### Presupuesto de rendimiento estimado
- **Ruta `/` (clásica):** **+0 KB** (sin cambios en tiempo de carga).
- **Ruta `/skin` (retro):** **~22–43 KB extra** en total (CSS + JS + fuente pixel + sprites del Schnauzer), cargando bajo demanda en < 400 ms.

---

## Decisiones confirmadas y pendientes
- [x] **Nombre de la mascota:** **Vadin** (Schnauzer gris/negro) — **Skin #1** dentro de una arquitectura preparada para muchas skins.
- [x] **Paleta de Skin #1:** crema cálido (`#fff3e2`), café oscuro (`#2e1b13`), azul lavanda pastel y verde lima (fiel a la referencia).
- [x] **Carpetitas de `Tareas`:** simple to-do list en `localStorage` (agregar, chulear y borrar).
- [x] **Acceso desde `/`:** mini chip discreto `✦ Skins` en esquina superior con opacidad baja que se ilumina en hover (hoy lleva directo a `/skin`; mañana abrirá la galería de skins).
- [x] **Arte de Vadín (elegida: v2 — 4 sprites optimizados a `7.74 KB` total):**
  - **v2 (ELEGIDA — Schnauzer clásico + collar/huesito azul):** `.devtool/assets/vadin-pixel-sprites-v2.jpg` → recortado a `src/skins/vadin/assets/vadin-{idle,focus,happy,sleep}.png` (`95×89 px`, fondo transparente, `7.74 KB` en total).
  - **v3 (alternativa guardada — Schnauzer clásico + pañoleta roja):** `.devtool/assets/vadin-pixel-sprites-v3.jpg`.
  - **v1 (alternativa guardada — Chibi + pañoleta roja):** `.devtool/assets/vadin-pixel-sprites.jpg`.

---

## Plan de Implementación (cuando se apruebe)
- [x] **Paso 1 — Extraer `usePomodoro`:** mover estado/efectos de `src/App.jsx` a `src/hooks/usePomodoro.js` sin alterar el comportamiento de `/`.
- [x] **Paso 2 — Registro de skins + router ligero:** creado `src/skins/registry.js` y enrutado `/` y `/skin` (`/skin/vadin`) con `React.lazy` (sin `react-router-dom`).
- [x] **Paso 3 — Configurar assets de Vadín y tipografía pixel:** 4 sprites v2 transparentes (`7.74 KB` total) con `image-rendering: pixelated` + fuente `Silkscreen` cargada solo al montar `/skin` + reloj 7-segmentos en SVG puro.
- [x] **Paso 4 — Construir `VadinSkinView` (Skin #1):** ventana retro OS, grid pastel, decoraciones pixel en desktop, arco SVG punteado con marca de 80%, reloj 7-segmentos, botones biselados, barra `Cargando...`, corazones de sesiones, to-do list tipo carpeta (`localStorage`) y pill de estado de Vadín.
- [x] **Paso 5 — Panel de configuración Pomo & Descanso + cambio de modo + chip `✦ Skins`:** panel retro desplegable (`···`), tabs Focus/Descanso, botón `×` / enlace para volver a `/` y mini chip `✦ Skins` en esquina superior derecha de `/`.
- [x] **Paso 6 — Ajuste PWA y verificación:** SPA fallback nativo en Cloudflare Pages + `public/_headers` + `globIgnores` y `runtimeCaching` en `vite.config.js`, tests unitarios y verificación de bundle (`VadinSkinView`: `2.96 kB` CSS + `13.54 kB` JS gzip con los 4 sprites embebidos, 100% lazy).

---

## Criterios de Aceptación (Done)
- [ ] `/` mantiene prácticamente el mismo tamaño de bundle y velocidad de carga que antes del ticket.
- [ ] `/skin` carga en chunk independiente y comparte exactamente el mismo estado de Pomodoro, regla del 80% y contador diario que `/`.
- [ ] El Schnauzer pixel art se ve nítido (`image-rendering: pixelated`) y reacciona a los estados (`idle`, `focus`, `≥ 80%`, `break`).
- [ ] Responsive cuidado en móvil (ventana protagonista limpia) y desktop (cuadrícula pastel con detalles pixel sutiles).
- [ ] Recargar la página directamente en `/skin` funciona correctamente.