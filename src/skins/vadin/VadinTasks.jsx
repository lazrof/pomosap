import React, { useEffect, useState } from 'react';
import { createTask, loadTasks, saveTasks } from './tasksStorage.js';

/**
 * Simple cozy folder-tab To-Do list persisted in localStorage.
 * Styled after the twin folder cards in .devtool/assets/skin-retro-ref.jpg.
 */
export function VadinTasks() {
  const [tasks, setTasks] = useState(() => loadTasks());
  const [draft, setDraft] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  function handleSubmit(e) {
    e.preventDefault();
    const next = createTask(draft);
    if (!next) return;
    setTasks((prev) => [...prev, next]);
    setDraft('');
    setIsAdding(false);
  }

  function handleToggle(id) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function handleRemove(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <section className="vadin-tasks" aria-label="Tareas">
      <div className="vadin-tasks-grid">
        {tasks.map((task, idx) => (
          <div
            key={task.id}
            className={`vadin-folder ${task.done ? 'is-done' : ''}`}
          >
            <div className="vadin-folder-tab">
              <span>{idx === 0 ? 'Tareas' : `#${idx + 1}`}</span>
            </div>
            <div className="vadin-folder-body">
              <button
                type="button"
                className={`vadin-checkbox ${task.done ? 'is-checked' : ''}`}
                onClick={() => handleToggle(task.id)}
                aria-pressed={task.done}
                aria-label={
                  task.done
                    ? `Desmarcar tarea: ${task.text}`
                    : `Completar tarea: ${task.text}`
                }
              >
                {task.done && (
                  <svg
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    aria-hidden="true"
                  >
                    <path
                      d="M2.5 8.5 L6.2 12.2 L14 3.5"
                      fill="none"
                      stroke="#39b53b"
                      strokeWidth="3"
                      strokeLinecap="square"
                    />
                  </svg>
                )}
              </button>

              <span
                className="vadin-task-text"
                onClick={() => handleToggle(task.id)}
              >
                {task.text}
              </span>

              <button
                type="button"
                className="vadin-task-delete"
                onClick={() => handleRemove(task.id)}
                aria-label={`Eliminar tarea: ${task.text}`}
                title="Eliminar"
              >
                ×
              </button>
            </div>
          </div>
        ))}

        {/* Carpetita rápida para agregar tarea */}
        <div className="vadin-folder vadin-folder-add">
          <div className="vadin-folder-tab">
            <span>{tasks.length === 0 ? 'Tareas' : '+'}</span>
          </div>
          <div className="vadin-folder-body">
            {isAdding || tasks.length === 0 ? (
              <form className="vadin-task-form" onSubmit={handleSubmit}>
                <input
                  type="text"
                  className="vadin-task-input"
                  placeholder="Agregar tarea..."
                  maxLength={80}
                  value={draft}
                  autoFocus={isAdding}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setDraft('');
                      setIsAdding(false);
                    }
                  }}
                />
                <button
                  type="submit"
                  className="vadin-task-submit"
                  disabled={!draft.trim()}
                  aria-label="Guardar tarea"
                >
                  +
                </button>
              </form>
            ) : (
              <button
                type="button"
                className="vadin-task-add-trigger"
                onClick={() => setIsAdding(true)}
              >
                + Nueva tarea
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
