/**
 * PageStats - Learning Statistics Page
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useEffect } from 'react';
import { BarChart2, Activity, BookOpen } from 'lucide-react';

import { APP_CONFIG } from '../config/appConfig';
import { STORAGE } from '../utils/storage';
import BottomNav, { NavTab } from '../components/shared/BottomNav';
import { useSRS } from '../context/SRSContext';

// Theme ID to display name mapping
const THEME_NAMES: Record<string, string> = {
  'th01_social': '👥 Social & People',
  'th02_food': '🍽️ Food & Dining',
  'th03_routine': '⏰ Daily Routine',
  'th04_transport': '🚗 Transportation',
  'th05_home': '🏠 Home & Living',
  'th06_health': '💊 Health & Body',
  'th07_work': '💼 Work & Study',
  'th08_leisure': '🎉 Leisure & Hobbies',
};

interface PageStatsProps {
  fullVocab: any[];
  onNavigate: (tab: string) => void;
  navTab: string;
}

const PageStats: React.FC<PageStatsProps> = ({ fullVocab = [], onNavigate, navTab = 'stats' }) => {
  const { getVirtualNow } = useSRS();
  
  // Use virtual time for Today calculation
  const today = new Date(getVirtualNow()).toISOString().split('T')[0];

  // Load vocab log asynchronously from STORAGE (preferred) and fall back to empty array
  const [vocabLog, setVocabLog] = useState<any[]>([]);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const log = await STORAGE.read(APP_CONFIG.srs.storageKeys.vocab);
        if (!mounted) return;
        setVocabLog(Array.isArray(log) ? log : []);
      } catch (e) {
          try {
            const raw = await STORAGE.read(APP_CONFIG.srs.storageKeys.vocab).catch(() => null);
            setVocabLog(Array.isArray(raw) ? raw : []);
          } catch (er) { setVocabLog([]); }
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Map log entries to vocab units for display when possible
  const todayIds = vocabLog.filter(e => e && e.lastDate === today && e.level > 0).map(e => String(e.id));
  const todayWords = todayIds.map(id => {
    const u = fullVocab.find(x => String(x.id) === id);
    const rec = vocabLog.find(x => String(x.id) === id) || {};
    return u ? { ...u, level: rec.level || u.level || 0 } : { id, main: { pt: id, en: '' }, level: rec.level || 0 };
  });

  // Calculate theme progress
  const themeProgress = React.useMemo(() => {
    // Build a map of vocab id -> current SRS level from log
    const levelMap: Record<string, number> = {};
    vocabLog.forEach(e => {
      if (e && e.id) levelMap[String(e.id)] = e.level || 0;
    });

    // Group vocab by theme
    const themeStats: Record<string, { total: number; mastered: number; inProgress: number }> = {};
    
    fullVocab.forEach(unit => {
      const theme = unit.theme || 'unknown';
      if (!themeStats[theme]) {
        themeStats[theme] = { total: 0, mastered: 0, inProgress: 0 };
      }
      themeStats[theme].total++;
      
      const level = levelMap[String(unit.id)] || 0;
      if (level >= 5) {
        themeStats[theme].mastered++;
      } else if (level >= 1) {
        themeStats[theme].inProgress++;
      }
    });

    // Convert to sorted array
    return Object.entries(themeStats)
      .map(([themeId, stats]) => ({
        themeId,
        name: THEME_NAMES[themeId] || themeId,
        ...stats,
        percent: stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0
      }))
      .sort((a, b) => a.themeId.localeCompare(b.themeId));
  }, [fullVocab, vocabLog]);

  // Chart Data: Use virtual time to calculate the 7-day window
  const chartData = Array.from({length: 7}, (_, i) => {
    const d = new Date(getVirtualNow());
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toISOString().split('T')[0];
    const count = vocabLog.filter(e => e && e.lastDate === dateStr && e.level > 0).length;
    return { date: dateStr, day: d.toLocaleDateString('en-US', {weekday:'short'}), count };
  });
  const maxCount = Math.max(...chartData.map(d => d.count), 5);

  // Build numeric points with inner padding to avoid edge-clipping
  const padX = 6; // percent
  const padTop = 8; // percent
  const padBottom = 12; // percent
  const pointsArr = chartData.map((d, i) => {
    const x = padX + (i / (chartData.length - 1)) * (100 - padX * 2);
    const y = padTop + (1 - (d.count / maxCount)) * (100 - padTop - padBottom);
    return { x, y, rawCount: d.count };
  });

  // Convert Catmull-Rom to Bezier path for smooth curve
  const catmullRom2bezier = (pts: any[]) => {
    if (!pts || pts.length < 2) return '';
    let d = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = i === 0 ? pts[0] : pts[i - 1];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = i + 2 < pts.length ? pts[i + 2] : p2;
      const bp1x = p1.x + (p2.x - p0.x) / 6;
      const bp1y = p1.y + (p2.y - p0.y) / 6;
      const bp2x = p2.x - (p3.x - p1.x) / 6;
      const bp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${bp1x},${bp1y} ${bp2x},${bp2y} ${p2.x},${p2.y}`;
    }
    return d;
  };

  const linePath = catmullRom2bezier(pointsArr);
  const areaPath = linePath ? `${linePath} L ${100 - padX},100 L ${padX},100 Z` : '';

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="pt-12 px-6 pb-2">
        <h2 className="text-2xl font-extrabold text-gray-800 mb-1">Learning Stats</h2>
        <p className="text-gray-400 text-sm">Your consistency is key.</p>
      </div>
      
      {/* 7-Day Chart */}
      <div className="mx-6 mt-4 p-4 bg-indigo-600 rounded-2xl shadow-lg text-white">
        <div className="flex justify-between items-end mb-4">
          <div>
            <p className="text-indigo-200 text-xs uppercase font-bold">Last 7 Days</p>
            {/* Show today's count based strictly on level > 0 for current virtual date */}
            <h3 className="text-2xl font-bold">{todayWords.length} <span className="text-sm font-normal opacity-70">words today</span></h3>
          </div>
          <BarChart2 className="text-indigo-300 opacity-50"/>
        </div>
        <div className="h-32 w-full relative">
          <div className="absolute inset-0 flex flex-col justify-between opacity-20">
            <div className="border-t border-white w-full"/>
            <div className="border-t border-white w-full"/>
            <div className="border-t border-white w-full"/>
          </div>
          <svg className="w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <linearGradient id="gradientArea" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="white" stopOpacity="0.3"/>
                <stop offset="100%" stopColor="white" stopOpacity="0"/>
              </linearGradient>
            </defs>
            <path d={areaPath} fill="url(#gradientArea)" />
            <path d={linePath} fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            {pointsArr.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="white" />)}
          </svg>
          <div className="absolute bottom-0 w-full flex justify-between px-2 text-[10px] text-indigo-200 uppercase font-bold transform translate-y-4">
            {chartData.map((d, i) => <span key={i}>{d.day}</span>)}
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
        {/* Theme Progress Section */}
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <BookOpen size={18} className="text-emerald-600"/> Theme Progress
        </h3>
        <div className="space-y-3 mb-6">
          {themeProgress.map((theme) => (
            <div key={theme.themeId} className="bg-gray-50 p-3 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium text-gray-700 text-sm">{theme.name}</span>
                <span className="text-xs text-gray-500">{theme.mastered}/{theme.total} mastered</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${theme.percent}%`,
                    background: theme.percent >= 80 ? 'linear-gradient(90deg, #10b981, #34d399)' 
                              : theme.percent >= 40 ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                              : 'linear-gradient(90deg, #6366f1, #818cf8)'
                  }}
                />
              </div>
              <div className="flex justify-between mt-1 text-xs text-gray-400">
                <span>{theme.inProgress} in progress</span>
                <span className="font-bold">{theme.percent}%</span>
              </div>
            </div>
          ))}
        </div>

        {/* Today's Review Section */}
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Activity size={18} className="text-indigo-600"/> Today's Review
        </h3>
        <div className="space-y-3 pb-24">
          {todayWords.length > 0 ? todayWords.map((word) => (
            <div key={word.id} className="bg-gray-50 p-4 rounded-xl flex items-center justify-between">
              <div>
                <h4 className="font-bold text-gray-800">{word.main?.pt || word.id}</h4>
                <p className="text-xs text-gray-400">{word.main?.en || 'Word'}</p>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-bold ${word.level > 3 ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>
                L{word.level}
              </span>
            </div>
          )) : (
            <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
              No words reviewed yet today. <br/>Start a session to see progress!
            </div>
          )}
        </div>
      </div>

      <BottomNav activeTab={navTab as NavTab} onNavigate={onNavigate} />
    </div>
  );
};

export default PageStats;
