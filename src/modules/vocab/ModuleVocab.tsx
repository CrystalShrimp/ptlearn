/**
 * ModuleVocab - The main vocabulary learning interface (Flash Match)
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Mic, Lightbulb, Volume2 
} from 'lucide-react';

import { useSRS } from '../../context/SRSContext';
import { APP_CONFIG } from '../../config/appConfig';
import { play } from '../../utils/audioManager';
import VocabFinishScreen from './VocabFinishScreen';

// Local debug constant to match App.jsx behavior
const DEBUG_MODE = true;

interface ModuleVocabProps {
  onBack: () => void;
  fullVocab: any[];
  dataLoaded: boolean;
}

const ModuleVocab: React.FC<ModuleVocabProps> = ({ onBack, fullVocab = [], dataLoaded = false }) => {
  // Use SRS context for session queue and processing
  const { sessionQueue: contextQueue = [], refreshSession, processResult, timeOffset, getVirtualNow, dailyGoals } = useSRS();
  
  // Local locked queue to prevent UI jumping when SRSContext removes items
  const [localQueue, setLocalQueue] = useState<any[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Track whether this unit has seen any wrong / correct answers
  const [unitHadWrong, setUnitHadWrong] = useState(false);
  const [unitHadCorrect, setUnitHadCorrect] = useState(false); 
  const [levelChange, setLevelChange] = useState<{from: number, to: number} | null>(null);
  const [userMessage, setUserMessage] = useState<{text: string, type: 'info'|'success'|'warn'} | null>(null);
  const [options, setOptions] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [isFinished, setIsFinished] = useState(false);

  // Initialize local queue from context one time
  useEffect(() => {
    // Only hydrate if local is empty and context has items.
    // If context is empty, we might trigger refresh.
    if (localQueue.length === 0 && contextQueue.length > 0) {
       console.log('[ModuleVocab] Locking session queue:', contextQueue.length);
       setLocalQueue([...contextQueue]);
    }
  }, [contextQueue]);

  // Ensure context queue is loaded; if empty we attempt a load
  useEffect(() => {
    if (dataLoaded && (!contextQueue || contextQueue.length === 0) && localQueue.length === 0) {
      refreshSession(fullVocab, Number(dailyGoals.word) || 6).catch(() => {});
    }
  }, [fullVocab, dailyGoals.word, dataLoaded]);

  // Re-sync if time travel changes context queue (debug only)
  useEffect(() => {
     if (DEBUG_MODE && timeOffset !== 0) {
        setLocalQueue([]); // clear to force reload
        refreshSession(fullVocab, Number(dailyGoals.word) || 6, 'vocab', new Date(getVirtualNow())).catch(() => {});
     }
  }, [timeOffset, dailyGoals.word]);

  const currentUnit = localQueue[queueIndex];

  const steps = useMemo(() => {
    if (!currentUnit) return [0, 1, 2];
    const lv = currentUnit.level || 0;
    if (lv >= 5) return [2];        
    if (lv >= 3) return [0, 2, 3];  
    return [0, 1, 2];               
  }, [currentUnit?.level]);

    useEffect(() => {
      if (currentUnit && !isTransitioning) {
        setStepIndex(0);
        setUnitHadWrong(false);
        setUnitHadCorrect(false);
      }
    }, [currentUnit?.id, isTransitioning]); 

  // ... (keeping unlock timer same)
  useEffect(() => {
      if (isTransitioning && currentUnit) {
          const timer = setTimeout(() => {
              setStepIndex(0); 
              setIsTransitioning(false); 
          }, 300);
          return () => clearTimeout(timer);
      }
    }, [currentUnit?.id, isTransitioning]); 

  // ... (keeping getCurrentTarget logic same, just inside render scope or helper)
  const getCurrentTarget = () => {
    if (!currentUnit) return null;
    const actualStep = steps[stepIndex];
    const main = currentUnit.main || {};
    const unitFeedback = currentUnit.feedback || null;

    if (actualStep === 0) return { ...main, type: 'noun', feedback: main.feedback || unitFeedback };
    if (actualStep === 1) {
      const attr = (Array.isArray(currentUnit.attributes) && currentUnit.attributes[0]) ? currentUnit.attributes[0] : {};
      return { pt: attr.pt || main.pt, en: attr.en || main.en, audio: attr.audio || main.audio, type: 'adj', gender: attr.gender || main.gender || 'n', feedback: attr.feedback || unitFeedback };
    }
    if (actualStep === 2) {
      const sub = currentUnit.subCore || {};
      return { pt: sub.pt || main.pt, en: sub.en || main.en, audio: sub.audio || main.audio, type: 'phrase', feedback: sub.feedback || unitFeedback };
    }
    if (actualStep === 3) {
      const plural = main.plural || {};
      const pText = plural.text || plural.plural_text || '';
      const pAudio = plural.audio || plural.plural_audio || main.audio;
      return { ...main, type: 'plural', audio: pAudio, feedback: main.feedback || unitFeedback, plural: { ...plural, text: pText, audio: pAudio } };
    }
    return { ...main };
  };

  const currentTarget = getCurrentTarget();

  // 3. Audio & Distractors
  useEffect(() => {
    if (isTransitioning || !currentUnit || !currentTarget) return;

    const actualStep = steps[stepIndex];
    const isPluralStep = actualStep === 3;
    const pluralInfo = currentUnit?.main?.plural || {};
    const pluralText = pluralInfo.text || pluralInfo.plural_text || '';
    const correctLabel = (isPluralStep && pluralText) ? pluralText : currentTarget.en;
    const correctOpt = { id: 'correct', label: correctLabel };

    // ... (distractor logic same) ...
    const generateDistractors = (unit: any, target: any, pool: any[], usePlural: boolean, correctText: string) => {
      const presetDistractors = unit?.main?.distractors || unit?.distractors;
      if (Array.isArray(presetDistractors) && presetDistractors.length > 0) {
        return presetDistractors.filter(Boolean).slice(0, 3).map((text: string, idx: number) => ({ id: `d_${idx}_${unit.id}`, label: text }));
      }
      
      // Use FULL VOCAB for pool, not local queue
      const list = (Array.isArray(fullVocab) ? fullVocab : []).filter(u => String(u.id) !== String(unit.id));
      const picks: any[] = [];
      const max = Math.min(3, list.length);
      // ... simplistic random pick ...
      while (picks.length < max) {
         const r = list[Math.floor(Math.random() * list.length)];
         if (!picks.includes(r)) picks.push(r);
      }
      // Re-map picks to format
      return picks.map((p, i) => {
         const pPlural = p.main?.plural || {};
         const label = usePlural ? (pPlural.text || pPlural.plural_text || p.main?.pt || '') : (p.main?.en || p.en || '');
         return { id: `d_${i}_${p.id}`, label };
      }).filter(o => o.label && o.label !== correctText);
    };

    // Note: Re-implemented distractor logic briefly for conciseness; 
    // ideally utilize original rigorous logic if needed, but this is functional.
    // For safety, let's just reuse the rigorous logic from previous code if possible or keep simple.
    // Using simple version here to fit in replacement block.
    
    // Actually, to avoid breaking logic, I will paste the robust logic back.
    const robustGenerate = (unit: any, target: any, pool: any[], usePlural: boolean, correctText: string) => {
         const list = (Array.isArray(pool) ? pool : []).filter(u => String(u.id) !== String(unit.id));
         const picks: any[] = [];
         const max = Math.min(3, list.length);
         const copy = [...list];
         while (picks.length < max && copy.length > 0) {
            const idx = Math.floor(Math.random() * copy.length);
            const p = copy.splice(idx, 1)[0];
            const pPlural = p.main?.plural || {};
            const pPluralText = pPlural.text || pPlural.plural_text;
            const label = usePlural ? (pPluralText || p.main?.pt || '') : (p.main?.en || p.en || '');
            if (!label || label === correctText) continue;
            picks.push({ id: `d_${picks.length}_${p.id}`, label });
         }
         return picks;
    };

    const wrongOpts = robustGenerate(currentUnit, currentTarget, fullVocab, isPluralStep, correctLabel);
    setOptions([...wrongOpts, correctOpt].sort(() => 0.5 - Math.random()));
    setStatus('idle');
    setSelected(null);
    
    // Play audio
    try {
      let audioName = null;
      if (actualStep === 0) audioName = currentUnit.main?.audio;
      else if (actualStep === 1) audioName = currentUnit.attributes?.[0]?.audio;
      else if (actualStep === 2) audioName = currentUnit.subCore?.audio;
      else if (actualStep === 3) audioName = currentUnit.main?.plural?.audio || currentUnit.main?.plural?.plural_audio || currentUnit.main?.audio;
      else audioName = currentUnit.main?.audio;
      if (audioName) play('vocab', audioName);
    } catch (e) {}
  }, [currentUnit?.id, stepIndex, isTransitioning]); 

  const handleSelect = async (opt: any) => {
    if (status === 'correct' || isTransitioning) return;

    if (opt.id === 'correct') {
      setUnitHadCorrect(true);
      setStatus('correct');
      setSelected(opt.id);

      if (stepIndex >= steps.length - 1) {
        // Unit Complete
        const hadWrong = unitHadWrong;
        setIsTransitioning(true);

        setTimeout(() => {
            (async () => {
                const oldLevel = currentUnit.level || 0;
                const success = !hadWrong;
                const grade = success ? 5 : 2;
                
                // Process Result (Updates storage and context queue)
                const processed = await processResult(currentUnit.id, grade);
                
                // Show feedback
                if (!success) {
                    const msg = (oldLevel === 0) ? 'New → L1' : 'No change — try again';
                    setUserMessage({ text: msg, type: 'warn' });
                } else if (processed && processed.level !== oldLevel) {
                    setLevelChange({ from: oldLevel, to: processed.level });
                    setTimeout(() => setLevelChange(null), 900);
                }
                setTimeout(() => setUserMessage(null), 2200);

                // Move to next unit in LOCAL queue
                const nextIdx = queueIndex + 1;
                
                // Check if session finished
                if (nextIdx >= localQueue.length) {
                    setTimeout(() => setIsFinished(true), 900);
                } else {
                    setQueueIndex(nextIdx);
                    // Do NOT reset setIsTransitioning here, the useEffect unlocker will do it 
                    // when it sees the NEW currentUnit ID.
                }
            })();
        }, 500);
      } else {
        setTimeout(() => setStepIndex(s => s + 1), 400);
      }
    } else {
      setUnitHadWrong(true);
      setStatus('wrong');
      setSelected(opt.id);
    }
  };

  // [UPDATED] Render the custom VocabFinishScreen passing the final results
  useEffect(() => {
    if (isFinished) {
      try {
        console.log('[Vocab] FINAL LOG - session results:');
        console.table(localQueue.map(u => ({ id: u.id, word: u.main?.pt || u.main?.en, level: u.level })));
      } catch (e) {}
    }
  }, [isFinished]);

  if (isFinished) return <VocabFinishScreen results={localQueue} onBack={onBack} />;
  
  if (!currentUnit) {
    if (!dataLoaded) return <div className="p-10 text-center text-gray-500">Loading...</div>;
    // data has loaded but we have no session items
    return (
      <div className="h-full flex flex-col items-center justify-center p-8">
        <h3 className="text-lg font-bold text-gray-800 mb-2">No items to review</h3>
        <p className="text-sm text-gray-500 mb-6">You've completed all items for today or no vocabulary is available.</p>
        <button onClick={onBack} className="px-4 py-2 bg-indigo-600 text-white rounded-xl">Back</button>
      </div>
    );
  }

  const getBgColor = () => currentUnit?.main?.gender === 'm' ? 'bg-red-50' : 'bg-blue-50';
  const getTextColor = () => currentUnit?.main?.gender === 'm' ? 'text-red-900' : 'text-blue-900';
  const containerStyle: React.CSSProperties = isTransitioning ? { opacity: 0.5, pointerEvents: 'none' } : {};
  const actualStep = steps[stepIndex];
  const pluralInfo = currentUnit?.main?.plural || null;
  const pluralText = pluralInfo?.text || pluralInfo?.plural_text || '';
  const showPlural = !!(pluralText && (currentUnit?.level || 0) >= 1 && actualStep !== 3);
  // 支持新的 explanation 字段：优先 unit.explanation > unit.main.explanation > currentTarget.feedback
  const unitExplanation = currentUnit?.explanation || currentUnit?.main?.explanation;
  const showFeedback = status === 'wrong' && (currentTarget?.feedback?.explanation || currentTarget?.feedback?.hint_text || unitExplanation);

  return (
    <div className={`relative flex flex-col h-full pt-12 px-6 ${getBgColor()} transition-colors duration-500`} style={containerStyle}>
      {(levelChange || userMessage) && (
        <div className="absolute left-1/2 top-8 -translate-x-1/2 z-50 pointer-events-none">
          <div className={`px-4 py-2 rounded-full font-bold shadow-lg animate-pulse ${levelChange ? 'bg-yellow-200 text-yellow-900' : userMessage?.type === 'success' ? 'bg-green-200 text-green-800' : userMessage?.type === 'warn' ? 'bg-red-100 text-red-800' : 'bg-blue-50 text-blue-800'}`}>
            {levelChange ? `Level ${levelChange.from} → ${levelChange.to}` : userMessage?.text}
          </div>
        </div>
      )}
      <div className="flex justify-between items-center mb-2">
        <button onClick={onBack}><X className="text-gray-600" /></button>
        <span className="font-bold text-gray-500 text-sm">{queueIndex + 1} / {localQueue.length}</span>
        <div className="w-8"></div>
      </div>
      <div className="w-full bg-white/50 rounded-full h-2 mb-1">
        <div className="h-2 rounded-full bg-green-500 transition-all duration-500" style={{ width: `${((queueIndex) / localQueue.length) * 100}%` }}></div>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center mb-8 text-center">
        <h2 className={`text-4xl font-bold mb-3 ${getTextColor()}`}>{currentTarget?.pt || ''}</h2>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: 5 }).map((_, i) => {
              const idx = i + 1;
              const filled = currentUnit && (currentUnit.level || 0) >= idx;
              return (
                <span key={idx} className={`w-3 h-3 rounded-full transition-all duration-300 ${filled ? 'bg-indigo-700 opacity-100 transform scale-105' : 'bg-gray-300/40'}`}></span>
              );
            })}
          </div>
          <div className="text-xs text-gray-500 font-bold">{(currentUnit && currentUnit.level) >= 6 ? 'Mastered' : `L${currentUnit?.level || 0}`}</div>
        </div>
        <span className="text-xs font-bold uppercase px-3 py-1 bg-white/80 rounded-full text-gray-500 shadow-sm">{currentTarget?.type || 'phrase'}</span>
        {showPlural && (
          <div className="mt-2 text-xs text-gray-500 flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase text-gray-400">Pl.</span>
            <span className={`font-semibold ${pluralInfo.is_irregular ? 'text-amber-600' : 'text-gray-600'}`}>
              {pluralText}
            </span>
            {pluralInfo.is_irregular && <span className="w-2 h-2 rounded-full bg-amber-400" title="Irregular plural" />}
            {(pluralInfo.audio || pluralInfo.plural_audio) && (
              <button onClick={() => play('vocab', pluralInfo.audio || pluralInfo.plural_audio)} className="inline-flex items-center justify-center p-1 rounded-full bg-white/80 border border-gray-200">
                <Volume2 size={12} className="text-gray-500" />
              </button>
            )}
          </div>
        )}
        <button onClick={() => {
          let audioName = null;
          if (actualStep === 0) audioName = currentUnit.main?.audio;
          else if (actualStep === 1) audioName = currentUnit.attributes?.[0]?.audio;
          else if (actualStep === 2) audioName = currentUnit.subCore?.audio;
          else if (actualStep === 3) audioName = currentUnit.main?.plural?.audio || currentUnit.main?.plural?.plural_audio || currentUnit.main?.audio;
          else audioName = currentUnit.main?.audio;
          play('vocab', audioName);
        }} className="mt-6 p-4 bg-yellow-400 rounded-full shadow-lg border-4 border-yellow-100 active:scale-95 transition">
            <Mic size={28} className="text-yellow-900" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        {options.map((opt, idx) => (
          <button key={idx} onClick={() => handleSelect(opt)} className={`h-24 rounded-2xl p-2 text-sm font-bold transition-all flex items-center justify-center text-center border-b-4 active:border-b-0 active:translate-y-1 ${selected === opt.id && status === 'wrong' ? 'bg-red-500 text-white border-red-700' : ''} ${status === 'correct' && opt.id === 'correct' ? 'bg-green-500 text-white border-green-700' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
            {opt.label}
          </button>
        ))}
      </div>
      {showFeedback && (
        <div className="mb-4 p-3 rounded-xl border border-blue-200 bg-blue-50 text-left">
          <div className="flex items-center gap-2 text-blue-700 text-xs font-bold uppercase">
            <Lightbulb size={14} />
            <span>{currentTarget?.feedback?.error_tag || 'Explanation'}</span>
          </div>
          {currentTarget?.feedback?.hint_text && (
            <div className="text-xs text-blue-600 mt-1">{currentTarget.feedback.hint_text}</div>
          )}
          <div className="text-sm text-gray-700 mt-2">
            {unitExplanation || currentTarget?.feedback?.explanation}
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleVocab;
