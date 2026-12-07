export const STRINGS = {
  appName: 'Pomosapiens',
  modes: {
    focus: 'Focus',
    break: 'Descanso',
  },
  actions: {
    start: 'Comenzar',
    pause: 'Pausar',
    resume: 'Continuar',
    reset: 'Reiniciar',
    skip: 'Saltar',
    finishEarned: 'Terminar ✓',
    openSettings: 'Configuración',
    done: 'Listo',
  },
  settings: {
    title: 'Configuración',
    pomoLabel: 'Pomo',
    breakLabel: 'Descanso',
    minutesUnit: 'min',
  },
  status: {
    todayCount: (count) =>
      count === 1 ? '1 pomodoro hoy' : `${count} pomodoros hoy`,
    soundOn: 'Sonido activado',
    soundOff: 'Sonido silenciado',
    notificationsOn: 'Notificaciones activadas',
    notificationsOff: 'Activar notificaciones',
    notificationsBlocked: 'Notificaciones bloqueadas en el navegador',
  },
  notifications: {
    focusCompleteTitle: '¡Sesión de Focus terminada!',
    focusCompleteBody: (breakMin) =>
      `Buen trabajo. Tómate un descanso de ${breakMin} min.`,
    breakCompleteTitle: '¡Descanso terminado!',
    breakCompleteBody: 'Listo para volver al enfoque.',
  },
  shortcutsHint: 'Espacio: iniciar/pausar · R: reiniciar',
};
