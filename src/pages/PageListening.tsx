/**
 * PageListening - Listening Drill Page
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Headphones, X, Play, Settings 
} from 'lucide-react';
import BottomNav, { NavTab } from '../components/shared/BottomNav';

import { APP_CONFIG } from '../config/appConfig';
import { STORAGE } from '../utils/storage';
import { audioManager, play } from '../utils/audioManager';

interface PageListeningProps {
  onNavigate: (tab: string) => void;
  vocabUnits: any[];
  chatUnits: any[];
  navTab: string;
}

const PageListening: React.FC<PageListeningProps> = ({ onNavigate, vocabUnits = [], chatUnits = [], navTab = 'listening' }) => {
  const [activeTab, setActiveTab] = useState('vocab');
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const playAllCancelRef = useRef(false);
  const playUnitCancelRef = useRef(false);
  const [playChatUnitId, setPlayChatUnitId] = useState<string | null>(null);
  const [playChatPhase, setPlayChatPhase] = useState<string | null>(null); // 'ask' or 'reply'

  // Setting: level filter
  const ALL_LEVELS = [0, 1, 2, 3, 4, 5, 6];
  const [selectedLevels, setSelectedLevels] = useState<Set<number>>(new Set(ALL_LEVELS));
  const [showSettings, setShowSettings] = useState(false);

  const toggleLevel = (lv: number) => {
    setSelectedLevels(prev => {
      const next = new Set(prev);
      if (next.has(lv)) { next.delete(lv); } else { next.add(lv); }
      // 至少保留一个等级
      if (next.size === 0) next.add(lv);
      return next;
    });
  };


  const handlePlayAll = async () => {
    if (isPlayingAll) {
      playAllCancelRef.current = true;
      audioManager.stop();
      setIsPlayingAll(false);
      return;
    }

    if (activeTab === 'vocab') {
      playAllCancelRef.current = false;
      setIsPlayingAll(true);
      for (const u of filteredVocab) {
        if (playAllCancelRef.current) break;
        // play main then subCore if available
        if (u?.main?.audio) await play('vocab', u.main.audio);
        if (playAllCancelRef.current) break;
        if (u?.subCore?.audio) await play('vocab', u.subCore.audio);
      }
      setIsPlayingAll(false);
    } else if (activeTab === 'chat') {
      playAllCancelRef.current = false;
      setIsPlayingAll(true);
      for (const u of filteredChat) {
        if (playAllCancelRef.current) break;
        setPlayChatUnitId(u.id);
        
        // ask
        setPlayChatPhase('ask');
        await play('chat', u.id, 'ask');
        
        if (playAllCancelRef.current) break;
        await new Promise(r => setTimeout(r, 400)); // gap
        
        // reply
        if (playAllCancelRef.current) break;
        setPlayChatPhase('reply');
        await play('chat', u.id, 'reply');

        if (playAllCancelRef.current) break;
        await new Promise(r => setTimeout(r, 600)); // gap between units
      }
      setPlayChatUnitId(null);
      setPlayChatPhase(null);
      setIsPlayingAll(false);
    }
  };

  const playVocabUnit = async (u: any) => {
    playUnitCancelRef.current = false;
    try {
      if (u?.main?.audio) {
        await play('vocab', u.main.audio);
        if (playUnitCancelRef.current) return;
      }
      if (u?.subCore?.audio) {
        await play('vocab', u.subCore.audio);
      }
    } catch (e) { console.warn('playVocabUnit error', e); }
  };

  const handlePlayChat = async (unit: any) => {
    // play ask then reply sequentially and reveal texts during playback
    if (!unit) return;
    playUnitCancelRef.current = false;
    setPlayChatUnitId(unit.id);
    try {
      // ask phase
      setPlayChatPhase('ask');
      await play('chat', unit.id, 'ask');
      if (playUnitCancelRef.current) return;
      // short pause
      await new Promise(r => setTimeout(r, 300));
      if (playUnitCancelRef.current) return;
      // reply phase
      setPlayChatPhase('reply');
      await play('chat', unit.id, 'reply');
      if (playUnitCancelRef.current) return;
    } catch (e) { console.warn('handlePlayChat error', e); }
    setTimeout(() => { setPlayChatPhase(null); setPlayChatUnitId(null); }, 400);
  };

  // progressMap holds merged vocab+chat progress loaded async
  const [progressMap, setProgressMap] = useState<Record<string, any>>({});
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [vLog, cLog] = await Promise.all([
          STORAGE.read(APP_CONFIG.srs.storageKeys.vocab),
          STORAGE.read(APP_CONFIG.srs.storageKeys.chat)
        ]);
        const arr: any[] = [];
        if (Array.isArray(vLog)) arr.push(...vLog);
        if (Array.isArray(cLog)) arr.push(...cLog);
        const map: Record<string, any> = {};
        arr.forEach(r => { if (r && r.id) map[String(r.id)] = r; });
        if (mounted) setProgressMap(map);
      } catch (e) {
          try {
            const [rawV, rawC] = [await STORAGE.read(APP_CONFIG.srs.storageKeys.vocab).catch(() => null), await STORAGE.read(APP_CONFIG.srs.storageKeys.chat).catch(() => null)];
            const arr: any[] = [];
            if (Array.isArray(rawV)) arr.push(...rawV);
            if (Array.isArray(rawC)) arr.push(...rawC);
            const map: Record<string, any> = {};
            arr.forEach(r => { if (r && r.id) map[String(r.id)] = r; });
            if (mounted) setProgressMap(map);
          } catch (er) { if (mounted) setProgressMap({}); }
      }
    })();
    return () => { mounted = false; };
  }, []);

  // Filtered ListenSession based on selected levels
  const filteredVocab = useMemo(() => {
    return vocabUnits.filter(u => {
      const rec = progressMap[String(u.id)] || {};
      const level = rec.level ?? 0;
      return selectedLevels.has(level);
    });
  }, [vocabUnits, progressMap, selectedLevels]);

  const filteredChat = useMemo(() => {
    return chatUnits.filter(u => {
      const rec = progressMap[String(u.id)] || {};
      const level = rec.level ?? 0;
      return selectedLevels.has(level);
    });
  }, [chatUnits, progressMap, selectedLevels]);

  const currentCount = activeTab === 'vocab' ? filteredVocab.length : filteredChat.length;

  return (
    <div className="h-full flex flex-col bg-gray-50">
        <div className="bg-white px-4 py-4 shadow-sm sticky top-0 z-10">
            <div className="flex justify-between items-center mb-3">
                 <h1 className="text-xl font-extrabold text-gray-800 flex items-center gap-2"><Headphones className="text-indigo-600" /> Listening Drill</h1>
                 <div className="flex items-center gap-2">
                   <button onClick={() => setShowSettings(s => !s)} className={`p-2 rounded-full transition-all ${showSettings ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                     <Settings size={16} />
                   </button>
                   <button onClick={handlePlayAll} className={`${isPlayingAll ? 'bg-red-500 text-white' : 'bg-indigo-100 text-indigo-700'} px-3 py-1 rounded-full text-xs font-bold flex items-center gap-2`}>
                     {isPlayingAll ? (<><X size={12} /> Stop</>) : (<><Play size={12} fill="currentColor" /> Play All</>)}
                   </button>
                 </div>
            </div>
            {/* Level filter chips */}
            {showSettings && (
              <div className="mb-3 p-3 bg-gray-50 rounded-xl">
                <div className="text-xs font-semibold text-gray-500 mb-2">Filter by Level</div>
                <div className="flex flex-wrap gap-2">
                  {ALL_LEVELS.map(lv => (
                    <button
                      key={lv}
                      onClick={() => toggleLevel(lv)}
                      className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${
                        selectedLevels.has(lv)
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-gray-200 text-gray-400'
                      }`}
                    >
                      L{lv}{lv === 6 ? ' ✓' : ''}
                    </button>
                  ))}
                </div>
                <div className="text-xs text-gray-400 mt-2">{currentCount} items</div>
              </div>
            )}
            <div className="flex p-1 bg-gray-100 rounded-xl">
                <button onClick={() => setActiveTab('vocab')} className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'vocab' ? 'bg-white shadow text-gray-800' : 'text-gray-400'}`}>Vocab Units</button>
                <button onClick={() => setActiveTab('chat')} className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'chat' ? 'bg-white shadow text-gray-800' : 'text-gray-400'}`}>Context Chat</button>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'vocab' ? (
            <div key="vocab-list" className="space-y-3">
              {filteredVocab.map((unit) => {
                const rec = progressMap[String(unit.id)] || {};
                return (
                <div key={unit.id} className={`p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between ${rec.level === 6 ? 'bg-green-50' : 'bg-white'}`}>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <div>
                        <div className="text-lg font-bold text-black">{unit.main?.pt}</div>
                        {unit.subCore?.pt && <div className="text-sm text-gray-600">{unit.subCore.pt}</div>}
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded text-white font-bold" style={{backgroundColor: rec.level === 6 ? '#bbf7d0' : '#e5e7eb'}}>{rec.level ? `L${rec.level}` : 'L0'}</span>
                    </div>
                    <div className="text-sm text-gray-400 mb-2">{unit.main?.en} {unit.subCore?.en ? `· ${unit.subCore.en}` : ''}</div>
                  </div>
                  <div>
                    <button onClick={() => playVocabUnit(unit)} className="p-3 bg-indigo-100 rounded-full"><Play size={18} className="text-indigo-600" /></button>
                  </div>
                </div>
                );
              })}
            </div>
            ) : (
              <div key="chat-list" className="space-y-4">
                  {filteredChat.map((unit) => {
                    const rec = progressMap[String(unit.id)] || {};
                    const askMsg = unit.messages && unit.messages.find((m: any) => m.role === 'ask') || {};
                    const replyMsg = unit.messages && unit.messages.find((m: any) => m.role === 'reply') || {};
                    // Logic to display snippet based on playback
                    // Note: In the original code there's a snippet variable used for deciding what to show if we wanted to show text only.
                    // But the loop below renders Ask and Reply explicitly. 
                    // The snippet logic in original code (lines 486-488) seemed unused or redundant in the return block 
                    // because valid Ask/Reply fields are accessed directly in JSX lines 497-498.
                    // I will keep the render logic as is.
                    
                    return (
                      <div key={unit.id} className={`p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between ${rec.level === 6 ? 'bg-green-50' : 'bg-white'}`}>
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-1">
                            <span className="text-lg font-bold text-black">{unit.title || unit.id}</span>
                            <span className="text-xs px-2 py-0.5 rounded text-white font-bold" style={{backgroundColor: rec.level === 6 ? '#bbf7d0' : '#e5e7eb'}}>{rec.level ? `L${rec.level}` : 'L0'}</span>
                          </div>
                          <div className="text-sm text-gray-400 mb-2">
                            <div className={`${playChatUnitId === unit.id && playChatPhase === 'ask' ? 'text-indigo-600 font-medium' : ''}`}>Ask: {askMsg.text || ''}</div>
                            <div className={`mt-1 ${playChatUnitId === unit.id && playChatPhase === 'reply' ? 'text-indigo-600 font-medium' : 'text-gray-500'}`}>Reply: {replyMsg.full_text || replyMsg.text || ''}</div>
                          </div>
                        </div>
                              <div>
                                <button onClick={() => handlePlayChat(unit)} className="p-3 bg-indigo-100 rounded-full"><Play size={18} className="text-indigo-600" /></button>
                              </div>
                      </div>
                    );
                  })}
              </div>
            )}
        </div>
        
        <BottomNav activeTab={navTab as NavTab} onNavigate={onNavigate} />
    </div>
  );
};

export default PageListening;
