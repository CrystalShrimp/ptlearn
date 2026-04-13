/**
 * PageSRSTester - SRS Algorithm Test Lab
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useEffect } from 'react';
import { APP_CONFIG } from '../config/appConfig';
import { generateSession, calculateProgress } from '../core/SRSAlgorithm';

interface PageSRSTesterProps {
  onBack: () => void;
}

const PageSRSTester: React.FC<PageSRSTesterProps> = ({ onBack }) => {
  const isoToday = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
  
  const sampleItems = [
    { id: 't1', main: { pt: 'casa', en: 'house' }, level: 1, lastDate: isoToday(new Date()) },
    { id: 't2', main: { pt: 'comer', en: 'to eat' }, level: 2, lastDate: (new Date(new Date().setDate(new Date().getDate() - 3))).toISOString().split('T')[0] }
  ];

  const [baseDate, setBaseDate] = useState(''); // simulated today
  const [items, setItems] = useState(sampleItems.map(it => ({ ...it })));
  const [dailyGoal, setDailyGoal] = useState(6);

  // build in-memory log from items
  const makeLog = (itms: typeof sampleItems) => itms.map(i => ({ id: i.id, level: Number(i.level) || 0, lastDate: i.lastDate || null }));
  const [log, setLog] = useState(makeLog(items));

  useEffect(() => setLog(makeLog(items)), [items]);

  const computeSession = () => {
    const fullVocab = items.map(u => ({ id: u.id, main: u.main }));
    const dateOverride = baseDate || null;
    // @ts-ignore - pure JS algorithm compatibility
    return generateSession(fullVocab, log, Number(dailyGoal) || 6, dateOverride ? new Date(dateOverride) : undefined);
  };

  const session = computeSession();

  const applyResponse = (id: string, success: boolean) => {
    const dateOverride = baseDate || null;
    const beforeRec = log.find(r => String(r.id) === String(id)) || { id, level: 0, lastDate: null };
    const unit = items.find(u => String(u.id) === String(id)) || { id, main: { pt: id, en: '' }, level: beforeRec.level || 0, lastDate: beforeRec.lastDate };
    const currentLevel = beforeRec.level || unit.level || 0;
    const lastDate = beforeRec.lastDate || unit.lastDate || null;
    const grade = success ? 4 : 2;
    // @ts-ignore
    const calc = calculateProgress({ currentLevel, lastDate, grade, today: dateOverride ? new Date(dateOverride) : new Date(), intervals: APP_CONFIG.srs.intervals, maxLevel: 6 });
    const todayStr = (dateOverride ? (new Date(dateOverride)).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
    const processed = { ...unit, id, level: Math.min(calc.newLevel || 1, 6), lastDate: todayStr };
    // update log and items (in-memory only)
    setLog(l => l.filter(x => String(x.id) !== String(id)).concat([{ id: processed.id || id, level: processed.level, lastDate: processed.lastDate }]));
    setItems(it => it.map(x => x.id === id ? { ...x, level: processed.level, lastDate: processed.lastDate } : x));
  };

  const nextReviewFor = (rec: any) => {
    if (!rec || rec.level == null) return '-';
    const lvl = Number(rec.level) || 0;
    if (lvl === 0) return 'New';
    if (lvl >= 6) return 'Mastered';
    const last = rec.lastDate ? new Date(rec.lastDate) : new Date();
    const addDays = APP_CONFIG.srs.intervals[lvl] || 1;
    const n = new Date(last);
    n.setDate(n.getDate() + addDays);
    return n.toISOString().split('T')[0];
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="pt-12 px-6 pb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">SRS Tester</h2>
          <div className="text-xs text-gray-400">Time-travel lab: simulate dates and apply pass/fail</div>
        </div>
        <div className="flex gap-2">
          <button onClick={onBack} className="px-3 py-2 rounded bg-gray-100">Back</button>
        </div>
      </div>

      <div className="px-6 pb-4">
        <div className="grid grid-cols-3 gap-2 items-center mb-3">
          <label className="text-xs text-gray-600">Simulated Today</label>
          <input type="date" value={baseDate} onChange={(e) => setBaseDate(e.target.value)} className="col-span-2 p-2 border rounded" />
          <label className="text-xs text-gray-600">Daily Goal</label>
          <input type="number" min={3} value={dailyGoal} onChange={(e) => setDailyGoal(Math.max(3, Number(e.target.value) || 3))} className="p-2 border rounded col-span-2" />
        </div>

        <div className="mb-4">
          <div className="text-xs font-bold text-gray-500 mb-2">In-memory Items (editable in code)</div>
          <div className="space-y-2">
            {items.map(it => (
              <div key={it.id} className="flex items-center justify-between p-3 bg-gray-50 rounded border">
                <div>
                  <div className="font-bold">{it.id} — {it.main?.pt}</div>
                  <div className="text-xs text-gray-400">{it.main?.en}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm">L{it.level || 0}</div>
                  <div className="text-xs text-gray-400">last: {it.lastDate || '-'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <div className="text-xs font-bold text-gray-500 mb-2">Today's Session (computed)</div>
          <div className="space-y-2">
            {session.length === 0 && <div className="text-xs text-gray-400">No items selected for today.</div>}
            {session.map((u: any) => {
              const rec = log.find(r => String(r.id) === String(u.id)) || { id: u.id, level: u.level || 0, lastDate: u.lastDate || null };
              return (
                <div key={u.id} className="flex items-center justify-between p-3 bg-white rounded border">
                  <div>
                    <div className="font-bold">{u.id}</div>
                    <div className="text-xs text-gray-500">L{rec.level || 0} • last: {rec.lastDate || '-'}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs text-gray-500">next: {nextReviewFor(rec)}</div>
                    <button onClick={() => applyResponse(u.id, true)} className="px-3 py-1 bg-green-500 text-white rounded">Pass</button>
                    <button onClick={() => applyResponse(u.id, false)} className="px-3 py-1 bg-red-100 text-red-600 rounded">Fail</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="text-xs font-bold text-gray-500 mb-2">In-memory Log (preview)</div>
          <pre className="text-[11px] bg-gray-50 p-3 rounded border max-h-56 overflow-auto">{JSON.stringify(log, null, 2)}</pre>
        </div>
      </div>
    </div>
  );
};

export default PageSRSTester;
