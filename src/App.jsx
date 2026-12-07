import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { usePomodoro } from './hooks/usePomodoro.js';
import { ClassicView } from './components/ClassicView.jsx';
import { resolveSkinFromPath } from './skins/registry.js';

function SkinLoadingFallback() {
  return (
    <div className="pomo-skin-loading" role="status" aria-live="polite">
      Cargando skin...
    </div>
  );
}

export function App() {
  const pomodoro = usePomodoro();
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    function handlePopState() {
      setPathname(window.location.pathname);
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath) => {
    if (window.location.pathname === nextPath) return;
    window.history.pushState({}, '', nextPath);
    setPathname(nextPath);
  }, []);

  const activeSkin = resolveSkinFromPath(pathname);

  if (activeSkin) {
    const SkinComponent = activeSkin.Component;
    return (
      <Suspense fallback={<SkinLoadingFallback />}>
        <SkinComponent pomodoro={pomodoro} onNavigate={navigate} />
      </Suspense>
    );
  }

  return <ClassicView pomodoro={pomodoro} onNavigate={navigate} />;
}

export default App;
