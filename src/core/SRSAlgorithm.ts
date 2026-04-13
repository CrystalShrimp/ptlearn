// Pure SRS algorithm helpers - no React, no side effects
// Exports:
// - isDue(item, today?, intervals?) => boolean
// - calculateProgress(params) => { newLevel, nextIntervalDays, promoted, reset }

export type SrsItem = {
  id?: string;
  level: number; // integer level, 0..maxLevel
  lastDate?: string; // ISO date like '2025-11-24' (date-only string) or full ISO
};

export type CalculateResult = {
  newLevel: number;
  nextIntervalDays: number;
  promoted: boolean;
  reset: boolean;
};

// Default interval map (days) per level. These are configurable when calling functions.
export const DEFAULT_INTERVALS = [0, 1, 3, 7, 14, 30, 90];

// Debug switch: when true, allow full review cap = dailyGoal
const DEBUG_MODE = true;

function toDateAtUTC(dateLike?: string | Date): Date | null {
  if (!dateLike) return null;
  if (dateLike instanceof Date) return new Date(Date.UTC(dateLike.getFullYear(), dateLike.getMonth(), dateLike.getDate()));
  // If string is full ISO with time, Date works; if it's date-only like 'YYYY-MM-DD', treat as UTC midnight
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateLike)) {
    return new Date(dateLike + 'T00:00:00Z');
  }
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

// Return true if item is due at `today` (default: now)
export function isDue(item: SrsItem | null | undefined, today?: string | Date, intervals: number[] = DEFAULT_INTERVALS): boolean {
  if (!item) return true;
  const { level = 0, lastDate } = item;
  const last = toDateAtUTC(lastDate);
  if (!last) return true; // no record => due

  const t = toDateAtUTC(today) || toDateAtUTC(new Date());
  const lvl = Math.max(0, Math.min(level, intervals.length - 1));
  const intervalDays = intervals[lvl] || 0;

  // Next review date is last + intervalDays
  const next = new Date(last);
  next.setUTCDate(next.getUTCDate() + Math.max(0, Math.round(intervalDays)));

  // Due if today >= next (compare by date only)
  return t.getTime() >= next.getTime();
}

// calculateProgress applies SRS promotion rules given a grade.
// grade: numeric 0..5 (common pattern). We treat grade < 3 as failure.
// Behavior (config aligned with user's requested rules):
// - failure (grade < 3): reset to level 1 (L1). promoted=false, reset=true
// - success (grade >= 3): compute daysElapsed since lastDate, compare to current targetInterval + 7
//    - if daysElapsed <= targetInterval + 7 => promote by 1 (cap at maxLevel) [黄金窗口]
//    - else => reset to level 1 [遗忘]
// Returns new level and nextIntervalDays for that level.

export function calculateProgress(params: {
  currentLevel: number;
  lastDate?: string | Date;
  grade: number; // 0..5
  today?: string | Date;
  intervals?: number[]; // days per level
  maxLevel?: number;
}): CalculateResult {
  const { currentLevel, lastDate, grade, today, intervals = DEFAULT_INTERVALS, maxLevel = intervals.length - 1 } = params;

  const lvl = Math.max(0, Math.min(Math.floor(currentLevel), maxLevel));
  const todayDate = toDateAtUTC(today) || toDateAtUTC(new Date());
  const last = toDateAtUTC(lastDate) || todayDate; // if no last date assume today => daysElapsed=0

  if (grade < 3) {
    // Wrong answer: keep level unchanged, except L0 (new word) -> L1
    const newLevel = lvl === 0 ? 1 : lvl;
    const nextIntervalDays = intervals[Math.min(newLevel, intervals.length - 1)] || 0;
    return { newLevel, nextIntervalDays, promoted: lvl === 0, reset: false };
  }

  // success path
  const daysElapsed = Math.floor((todayDate.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  const targetInterval = intervals[lvl] || 0;

  // promotion condition per user: if daysElapsed <= targetInterval + 7 => promote; else reset
  if (daysElapsed <= targetInterval + 7) {
    const newLevel = Math.min(lvl + 1, maxLevel);
    const nextIntervalDays = intervals[Math.min(newLevel, intervals.length - 1)] || 0;
    return { newLevel, nextIntervalDays, promoted: newLevel > lvl, reset: false };
  }

  // elapsed too long => reset to L1
  const newLevel = Math.max(1, Math.min(1, maxLevel));
  const nextIntervalDays = intervals[Math.min(newLevel, intervals.length - 1)] || 0;
  return { newLevel, nextIntervalDays, promoted: false, reset: true };
}

export default {
  isDue,
  calculateProgress,
  generateSession,
};

// generateSession: pure function to build a study session from a pool and a stored log
// Parameters:
// - pool: array of items (must include `id`)
// - log: array of records [{id, level, lastDate}, ...]
// - dailyGoal: number
// - dateOverride: optional Date or ISO string to treat as "today"
// - intervals: optional intervals array
// Behavior: select up to maxReviews due reviews (based on DEBUG_MODE)
// - Normal: maxReviews = Math.ceil(dailyGoal/2) (复习占目标的一半)
// - Debug: maxReviews = dailyGoal (复习无上限，用于测试)
// Then fill remaining slots with new (level 0) items. Returns array of session items
export function generateSession(
  pool: Array<any>,
  log: Array<{ id: any; level?: number; lastDate?: string | null }> = [],
  dailyGoal: number = 6,
  dateOverride?: string | Date,
  intervals: number[] = DEFAULT_INTERVALS,
  maxLevel: number = intervals.length - 1
): Array<any> {
  const merged = pool.map(u => {
    const rec = (Array.isArray(log) ? log.find(r => String(r.id) === String(u.id)) : undefined) || {};
    return { ...u, level: rec.level || 0, lastDate: rec.lastDate || null };
  });

  const goal = Number(dailyGoal) || 0;
  const maxReviews = DEBUG_MODE ? goal : Math.ceil(goal / 2);

  const due = merged
    .filter(u => (u.level || 0) > 0 && (u.level || 0) < maxLevel && isDue(u, dateOverride, intervals))
    .sort((a, b) => (new Date(a.lastDate || 0)).getTime() - (new Date(b.lastDate || 0)).getTime());

  const newItems = merged.filter(u => !u.level || Number(u.level) === 0);
  const selectedReviews = due.slice(0, maxReviews);
  const remaining = Math.max(0, (Number(dailyGoal) || 0) - selectedReviews.length);

  const selectedNew = newItems.slice(0, remaining);

  const session = [...selectedReviews, ...selectedNew].slice(0, Number(dailyGoal) || 0);
  return session;
}
