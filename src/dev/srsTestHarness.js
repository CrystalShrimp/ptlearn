import { generateSession as srsGenerateSession, calculateProgress as srsCalculateProgress } from '../../src/core/SRSAlgorithm';
import { APP_CONFIG } from '../../src/config/appConfig';

const isoDate = (d) => d.toISOString().split('T')[0];
const daysAgoDate = (base, days) => {
  const d = new Date(base);
  d.setDate(d.getDate() - (days || 0));
  return isoDate(d);
};

export const makeLogFromTestData = (testItems, baseDateStr) => {
  return testItems.map(it => ({ id: it.id, level: Number(it.level) || 0, lastDate: it.daysAgo == null ? (it.lastDate || null) : daysAgoDate(baseDateStr, it.daysAgo) }));
};

export const makeFullVocabFromTestData = (testItems) => {
  return testItems.map(it => ({ id: it.id, main: it.main || { pt: it.id, en: '' } }));
};

export const loadTestDataUrl = async (url) => {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch (e) { console.error('SRS_TEST load error', e); return null; }
};

export const runScenario = ({ testItems = [], baseDate = null, dailyGoal = 10, responses = {} } = {}) => {
  const base = baseDate ? new Date(baseDate) : new Date();
  const baseStr = isoDate(base);
  const testLog = makeLogFromTestData(testItems, baseStr);
  const fullVocab = makeFullVocabFromTestData(testItems);

  const initialLog = JSON.parse(JSON.stringify(testLog));

  const session = srsGenerateSession(fullVocab.map(u => ({ ...u })), testLog.map(r => ({ ...r })), dailyGoal, base);

  const finalLogMap = new Map(testLog.map(r => [String(r.id), { ...r }]));
  const actions = [];
  for (const unit of session) {
    const id = String(unit.id);
    const success = (id in responses) ? !!responses[id] : true;
    const before = { ...finalLogMap.get(id) };
    const currentLevel = (before && before.level) || unit.level || 0;
    const lastDate = (before && before.lastDate) || unit.lastDate || null;
    const grade = success ? 4 : 2;
    const calc = srsCalculateProgress({ currentLevel, lastDate, grade, today: base, intervals: APP_CONFIG.srs.intervals, maxLevel: 6 });
    const todayStr = base.toISOString().split('T')[0];
    const processed = { ...unit, id, level: Math.min(calc.newLevel || 1, 6), lastDate: todayStr };
    finalLogMap.set(id, { id: processed.id || id, level: processed.level, lastDate: processed.lastDate });
    actions.push({ id, success, before, after: processed });
  }

  const finalLog = Array.from(finalLogMap.values());

  return { baseDate: baseStr, initialLog, session: session.map(s => ({ id: s.id, level: s.level })), actions, finalLog };
};

export function installSrsTest() {
  if (typeof window === 'undefined') return;
  window.SRS_TEST = {
    loadTestDataUrl,
    runScenario,
    makeLogFromTestData,
    makeFullVocabFromTestData,
    info: () => ({ intervals: APP_CONFIG.srs.intervals, defaults: APP_CONFIG.srs.dailyGoals })
  };
}

export default installSrsTest;
