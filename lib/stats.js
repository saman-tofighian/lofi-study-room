const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const emptyStats = () => ({ days: {} });

export function addPomodoro(stats, key, minutes) {
  const cur = stats.days[key] || { pomodoros: 0, minutes: 0 };
  return { ...stats, days: { ...stats.days, [key]: { pomodoros: cur.pomodoros + 1, minutes: cur.minutes + minutes } } };
}

export const dayStats = (stats, key) => stats.days[key] || { pomodoros: 0, minutes: 0 };

// روزهای پیاپی با حداقل یک پومودورو؛ اگه امروز هنوز چیزی ثبت نشده از دیروز می‌شمره
export function streak(stats, today = new Date()) {
  let d = today;
  if (!stats.days[dayKey(d)]?.pomodoros) d = addDays(d, -1);
  let n = 0;
  while (stats.days[dayKey(d)]?.pomodoros > 0) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

// دقیقه‌های تمرکزِ ۷ روز اخیر (قدیمی → جدید)
export function weekSeries(stats, today = new Date()) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    return { key: dayKey(d), minutes: dayStats(stats, dayKey(d)).minutes, pomodoros: dayStats(stats, dayKey(d)).pomodoros };
  });
}
