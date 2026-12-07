const TASKS_STORAGE_KEY = 'pomosap:v1:tasks';

/**
 * Load simple to-do list tasks from localStorage.
 * @returns {Array<{ id: string, text: string, done: boolean }>}
 */
export function loadTasks() {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === 'string' &&
          typeof item.text === 'string'
      )
      .map((item) => ({
        id: item.id,
        text: item.text,
        done: Boolean(item.done),
      }));
  } catch {
    return [];
  }
}

/**
 * Persist simple to-do list tasks to localStorage.
 * @param {Array<{ id: string, text: string, done: boolean }>} tasks
 */
export function saveTasks(tasks) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function createTask(text) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, text: trimmed, done: false };
}
