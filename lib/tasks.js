let seq = 0;
export const newId = () => `${Date.now().toString(36)}${(seq++).toString(36)}`;

export function addTask(tasks, title) {
  const t = title.trim().slice(0, 80);
  if (!t) return tasks;
  return [...tasks, { id: newId(), title: t, done: false, pomodoros: 0 }];
}
export const toggleTask = (tasks, id) => tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
export const removeTask = (tasks, id) => tasks.filter((t) => t.id !== id);
export const addPomodoroTo = (tasks, id) => tasks.map((t) => (t.id === id ? { ...t, pomodoros: t.pomodoros + 1 } : t));
export const clearDone = (tasks) => tasks.filter((t) => !t.done);
export const firstOpen = (tasks) => tasks.find((t) => !t.done)?.id ?? null;
