import { lazy } from 'react';

export const DEFAULT_SKIN_ID = 'vadin';

/**
 * Extensible skin registry.
 * Each skin is loaded lazily via Vite code-splitting so the default route (/)
 * never downloads skin CSS, fonts, or pixel-art assets.
 */
export const SKINS = [
  {
    id: 'vadin',
    name: 'Vadín Retro',
    path: '/skin/vadin',
    Component: lazy(() => import('./vadin/VadinSkinView.jsx')),
  },
];

/**
 * Resolve a skin entry from the current pathname.
 * Returns null for the default classic view (/).
 * @param {string} pathname
 */
export function resolveSkinFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/skin') {
    return SKINS.find((s) => s.id === DEFAULT_SKIN_ID) || SKINS[0];
  }
  if (clean.startsWith('/skin/')) {
    const id = clean.slice('/skin/'.length).toLowerCase();
    return (
      SKINS.find((s) => s.id === id) ||
      SKINS.find((s) => s.id === DEFAULT_SKIN_ID) ||
      SKINS[0]
    );
  }
  return null;
}
