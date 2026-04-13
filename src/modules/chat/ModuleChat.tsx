/**
 * ModuleChat - The chat-based learning interface
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, MessageSquare, Volume2, Lightbulb, RefreshCw, Play, RotateCcw, ArrowRight, Trash2
} from 'lucide-react';

import { useSRS } from '../../context/SRSContext';
import { APP_CONFIG } from '../../config/appConfig';
import { play } from '../../utils/audioManager';
import ChatFinishScreen from './ChatFinishScreen';

// Local debug constant
const DEBUG_MODE = true;

interface ModuleChatProps {
  onBack: () => void;
  fullChat: any[];
}

const ModuleChat: React.FC<ModuleChatProps> = ({ onBack, fullChat = [] }) => {
  // Use SRS context for chat queue
  const { chatQueue = [], loadQueue, processResult, refreshSession, timeOffset, getVirtualNow, dailyGoals } = useSRS();

  // STATE: We must copy chatQueue to local state to prevent UI jumping when processResult modifies the context queue
  const [sessionQueue, setSessionQueue] = useState<any[]>([]); 
  const [queueIndex, setQueueIndex] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [steps] = useState([0, 1]); 

  const [isTransitioning, setIsTransitioning] = useState(false);
  const transitionTimerRef = useRef<any>(null);

  // Initialize Session: Copy Context Queue to Local State ONCE
  useEffect(() => {
    // Only initialize if sessionQueue is empty and we have data
    if (sessionQueue.length === 0) {
        if (Array.isArray(chatQueue) && chatQueue.length > 0) {
            console.log('[ModuleChat] Initializing session from chatQueue', chatQueue.length);
            // Deep copy to be safe
            setSessionQueue(JSON.parse(JSON.stringify(chatQueue))); 
            return;
        }
        
        // Fallback: Hydrate from fullChat if chatQueue is empty (e.g. direct load)
        if (Array.isArray(fullChat) && fullChat.length > 0) {
             console.log('[ModuleChat] Initializing fallback session from fullChat');
             const fallback = fullChat.slice(0, Number(dailyGoals.chat) || 6).map(u => ({ ...u, level: u.level || 0 }));
             setSessionQueue(fallback);
        } else {
             // Maybe try to load queue if really empty
             loadQueue('chat').catch(() => {});
        }
    }
  }, [chatQueue, fullChat, dailyGoals.chat]);

  const [inputVal, setInputVal] = useState('');
  const [scramblePool, setScramblePool] = useState<string[]>([]);
  const [builtSentence, setBuiltSentence] = useState<string[]>([]);
  // Status: idle = answering, correct/wrong = feedback shown (waiting for Next)
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle'); 
  const [revealedAnswer, setRevealedAnswer] = useState<string | null>(null); 
  const [isFinished, setIsFinished] = useState(false);
  
  // Toast & level-change UI for chat
  const [levelChange, setLevelChange] = useState<{from: number, to: number} | null>(null);
  const [userMessage, setUserMessage] = useState<{text: string, type: 'info'|'success'|'warn'} | null>(null);

  // Refresh queue when time changes in debug mode
  useEffect(() => {
    if (DEBUG_MODE && timeOffset !== 0) {
      console.log('[DEBUG] Time offset changed, refreshing chat session...', timeOffset);
      refreshSession(fullChat, Number(dailyGoals.chat) || 6, 'chat', new Date(getVirtualNow())).catch(() => {});
    }
  }, [timeOffset, dailyGoals.chat]);

  // --- HYDRATION FIX ---
  // Ensure we have 'messages' content even if storage snapshot is stale
  const rawUnit = sessionQueue[queueIndex];
  const activeUnit = React.useMemo(() => {
    if (!rawUnit) return null;
    if (rawUnit.messages && Array.isArray(rawUnit.messages)) return rawUnit;
    
    // Try to hydrate from fullChat if messages are missing
    if (fullChat && fullChat.length > 0) {
        const full = fullChat.find(u => String(u.id) === String(rawUnit.id));
        if (full) {
            console.log(`[ModuleChat] Hydrated unit ${rawUnit.id} from fullChat`);
            return { ...full, ...rawUnit, messages: full.messages, title: full.title || rawUnit.title };
        }
    }
    return rawUnit;
  }, [rawUnit, fullChat]);

  const currentUnit = activeUnit;
  
  const getChatMode = (level: number) => {
    if (level === undefined || level === null) return { type: 'scramble', focus: 'reply', description: 'Structure recognition' };
    if (level <= 1) return { type: 'scramble', focus: 'reply', description: 'Structure recognition' };
    if (level === 2) return { type: 'fill_reply', focus: 'reply', description: 'Grammar reinforcement' };
    if (level === 3) return { type: 'blind_scramble', focus: 'reply', description: 'Listening reassembly' };
    if (level >= 4) return { type: 'dictation', focus: 'reply', description: 'Full output' };
    return { type: 'review', focus: 'none', description: 'Review' };
  };

  const mode = currentUnit ? (currentUnit.mode || getChatMode(currentUnit.level)) : { type: 'review', focus: 'none', description: 'Review' };

  // Helper to get message data safely
  const getMsgData = (unit: any, phase: string) => {
      if (!unit || !unit.messages) return {};
      let m = unit.messages.find((m: any) => m.role === phase);
      if (!m && phase === 'ask') m = unit.messages[0];
      if (!m && phase === 'reply') m = unit.messages[1];
      return m || {};
  };

  const joinSentence = (arr: string[]) => arr.join(' ').replace(/\s+([.,!?;:])/g, '$1');

  // 4. Setup Exercise State
  const currentPhase = stepIndex === 0 ? 'ask' : 'reply';
  const isInteractive = (currentPhase === 'reply');

  useEffect(() => {
    if (!currentUnit) return;
    
    if (currentPhase === 'ask') {
        setInputVal('');
        setBuiltSentence([]);
        setStatus('idle');
        setRevealedAnswer(null);
    }

    const msgData = getMsgData(currentUnit, currentPhase);
    const rawText = msgData.text || msgData.full_text || '';

    // Initialize Scramble Pool
    if (currentPhase === 'reply' && (mode.type.includes('scramble') || mode.type === 'blind_scramble')) {
       if (builtSentence.length === 0) {
          if (Array.isArray(msgData.scramble) && msgData.scramble.length > 0) {
            setScramblePool([...msgData.scramble].sort(() => 0.5 - Math.random()));
          } else {
            const pool = rawText.replace(/[?.!]/g, '').split(' ').filter(Boolean);
            setScramblePool(pool.sort(() => 0.5 - Math.random()));
          }
       }
    }

    // Auto-Play
    if (currentPhase === 'ask') {
        if (!isTransitioning) {
          setTimeout(() => play('chat', currentUnit.id, 'ask').catch(()=>{}), 120);
        }
    }

    // Auto-Advance from Listen to Reply
    if (currentPhase === 'ask') {
        const timer = setTimeout(() => {
            // console.log('[ModuleChat] Auto-transition ask -> reply');
            setStepIndex(1);
        }, 2200); 
        return () => clearTimeout(timer);
    }
  }, [currentUnit?.id, stepIndex]); 

  const handleUndo = () => {
      if (builtSentence.length === 0) return;
      const lastWord = builtSentence[builtSentence.length - 1];
      setBuiltSentence(prev => prev.slice(0, -1));
      setScramblePool(prev => [...prev, lastWord]);
  };

  // 6. Check Logic
  const handleCheck = async () => {
    if (status !== 'idle') return; // Already checked

    const msgData = getMsgData(currentUnit, currentPhase);
    const rawText = msgData.text || msgData.full_text || '';
    const replyMsg = getMsgData(currentUnit, 'reply');
    const correctAnswer = replyMsg.correct_verb || msgData.correct_verb || '';
    
    let isCorrect = false;
    const normalizeForCheck = (text: string) => text ? text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim() : '';
    const normInput = normalizeForCheck(mode.type.includes('scramble') ? joinSentence(builtSentence) : inputVal);
    const normFullText = normalizeForCheck(rawText);
    const normGapAnswer = normalizeForCheck(correctAnswer);

    if (mode.type.includes('scramble')) {
      if (normInput.replace(/[.,!]/g, '') === normFullText.replace(/[.,!]/g, '')) isCorrect = true;
    } else if (mode.type === 'fill_reply' && currentPhase === 'reply') {
      if (normInput === normGapAnswer) isCorrect = true;
    } else {
      if (normInput.replace(/[.,!]/g,'') === normFullText.replace(/[.,!]/g,'')) isCorrect = true;
    }

    // Update Status
    setStatus(isCorrect ? 'correct' : 'wrong');
    // Always show correct answer
    const revealed = (mode.type === 'fill_reply' && currentPhase === 'reply') ? (correctAnswer || rawText) : rawText;
    setRevealedAnswer(revealed);
    
    // Play Audio (Feedback)
    play('chat', currentUnit.id, 'reply').catch(() => {});

    // Save Result
    const oldLevel = currentUnit.level || 0;
    try {
        const grade = isCorrect ? 5 : 2;
        const processed = await processResult(String(currentUnit.id), grade, 'chat');
        if (isCorrect && processed && processed.level !== oldLevel) {
            setLevelChange({ from: oldLevel, to: processed.level });
            setTimeout(() => setLevelChange(null), 1500);
        } else if (!isCorrect) {
            // Optional: User message for wrong
        }
    } catch (e) {
        console.warn('Process Result Error', e);
    }
  };

  // 7. Next Logic (User clicks Continue)
  const handleNext = () => {
      // Clear visual states
      setStatus('idle');
      setRevealedAnswer(null);
      setInputVal('');
      setBuiltSentence([]);
      setIsTransitioning(false);

      if (stepIndex >= steps.length - 1) {
          // Finish Unit, go to next in queue
          setQueueIndex(prev => {
              const next = prev + 1;
              if (next < sessionQueue.length) return next;
              setIsFinished(true); // End of session
              return prev;
          });
      } else {
          // Next Phase (e.g. if we had more phases, but currently we jump ask->reply auto)
          setStepIndex(s => s + 1);
      }
  };

  const handleRetryInput = () => {
      setStatus('idle');
      setRevealedAnswer(null);
      setInputVal('');
      setBuiltSentence([]);
      // Reset Pool
      const msgData = getMsgData(currentUnit, currentPhase);
      const rawText = msgData.text || msgData.full_text || '';
      if (mode.type.includes('scramble')) {
        if (Array.isArray(msgData.scramble) && msgData.scramble.length > 0) {
            setScramblePool([...msgData.scramble].sort(() => 0.5 - Math.random()));
        } else {
            const pool = rawText.replace(/[?.!]/g, '').split(' ').filter(Boolean);
            setScramblePool(pool.sort(() => 0.5 - Math.random()));
        }
      }
  };

  const handleNukeData = () => {
    if (confirm('Clear ALL local data and restart?')) {
        localStorage.clear();
        window.location.reload();
    }
  };

  if (isFinished) return <ChatFinishScreen results={sessionQueue} onBack={onBack} />;
  if (!currentUnit) return <div className="p-10 text-center text-gray-500">Loading Chat...</div>;

  // --- RENDER HELPERS ---
  const askMsg = getMsgData(currentUnit, 'ask');
  const replyMsg = getMsgData(currentUnit, 'reply');
  const activeMsg = getMsgData(currentUnit, currentPhase);
  const activeFeedback = activeMsg?.feedback || currentUnit.feedback || {};
  const msgExplanation = replyMsg?.explanation || askMsg?.explanation;

  const askText = askMsg.text || currentUnit.ask || currentUnit.messages?.[0]?.text || '';
  const askEn = askMsg.en || currentUnit.ask_en || '';
  const replyEn = replyMsg.en || currentUnit.reply_en || '';
  const replyGapTemplate = replyMsg.gap_text || '';
  const replyParts = replyGapTemplate.split(/_{2,}/); 
  if (replyParts.length < 2) replyParts.push(''); 

  const debugInfo = (
    <div className="fixed top-0 right-0 p-2 z-50 flex flex-col items-end pointer-events-none">
        <div className="bg-black/80 text-green-400 p-2 text-xs opacity-50 mb-1 rounded">
            <div>Unit: {currentUnit?.id} (L{currentUnit?.level})</div>
            <div>Phase: {stepIndex} / Mode: {mode?.type}</div>
            <div>Pool: {scramblePool.length}</div>
        </div>
        <button className="pointer-events-auto bg-red-600 text-white text-[10px] px-2 py-1 rounded shadow" onClick={handleNukeData}>Reset Data</button>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-gray-100 relative">
      {/* {DEBUG_MODE && debugInfo} */}
      {(levelChange || userMessage) && (
        <div className="absolute left-1/2 top-8 -translate-x-1/2 z-50 pointer-events-none">
          <div className={`px-4 py-2 rounded-full font-bold shadow-lg transition-transform ${levelChange ? 'bg-yellow-200 text-yellow-900' : userMessage?.type === 'success' ? 'bg-green-200 text-green-800' : 'bg-blue-50 text-blue-800'}`}>
            {levelChange ? `Level ${levelChange.from} → ${levelChange.to}` : userMessage?.text}
          </div>
        </div>
      )}
      {/* Header */}
      <div className="bg-white pt-4 px-4 pb-4 flex justify-between items-center shadow-sm z-10 shrink-0">
         <button onClick={onBack}><X className="text-gray-600"/></button>
         <div className="text-center"><h2 className="font-bold text-gray-800 text-sm">{currentUnit.title}</h2><span className="text-[10px] text-gray-400 uppercase tracking-wider">L{currentUnit.level} • {mode.type.replace('_', ' ')}</span></div>
         <span className="text-xs font-bold text-gray-400">{queueIndex + 1}/{sessionQueue.length}</span>
      </div>
      
      {/* Content */}
      <div className="flex-1 flex flex-col justify-start overflow-y-auto p-4 space-y-6 w-full">
         
         {/* BOT BUBBLE */}
         <div className="flex justify-start transition-all duration-500 opacity-100 translate-x-0">
             <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center mr-2 text-indigo-600 shrink-0"><MessageSquare size={16}/></div>
             <div className="max-w-[85%]">
                <div className={`p-3 bg-white rounded-2xl rounded-tl-none border text-gray-800 shadow-sm transition-all duration-500`}>
                  {(!(mode && mode.type === 'blind_scramble' && currentPhase === 'ask')) ? (askText || <span className="text-gray-300 italic">No text</span>) : <span className="italic text-gray-400">Listen...</span>}
                  <button onClick={() => play('chat', currentUnit.id, 'ask')} className="ml-2 align-middle inline-block"><Volume2 size={14} className="text-gray-400"/></button>
                </div>
                {askEn && <div className="text-xs text-gray-400 ml-3 mt-1">{askEn}</div>}
             </div>
         </div>

         {/* USER BUBBLE */}
         {(currentPhase === 'reply' || status !== 'idle') && (
             <div className="flex justify-end transition-all duration-500 opacity-100 translate-x-0">
                 <div className="max-w-[85%] text-right flex flex-col items-end">
                     <div className={`p-3 rounded-2xl rounded-tr-none shadow-sm text-left transition-all min-w-[60px] ${status === 'correct' ? 'bg-green-500 text-white' : status === 'wrong' ? 'bg-red-50 text-gray-800 border border-red-200' : 'bg-white border border-gray-200 text-gray-800'}`}>
                        {mode.type === 'fill_reply' ? 
                          <span>{replyParts[0]}<span className="underline font-bold mx-1">{inputVal||'___'}</span>{replyParts[1]}</span> 
                          : 
                          <span>{mode.type.includes('dictation') ? (inputVal||'...') : (joinSentence(builtSentence)||(isInteractive && status === 'idle' ? 'Tap words...' : '...'))}</span>
                        }
                     </div>
                     <div className="text-xs text-gray-400 mr-1 mt-1">{replyEn}</div>
                 </div>
             </div>
         )}
         <div className="h-4 w-full"></div>
      </div>

      {/* Bottom Controls */}
      <div className="bg-white border-t p-4 pb-6 shadow-lg z-20 shrink-0 w-full min-h-[200px] flex flex-col justify-end">
          
          {/* FEEDBACK & NEXT AREA (Shown when Checked) */}
          {status !== 'idle' ? (
              <div className="text-center transition-all duration-500 opacity-100 w-full">
                  <div className={`mb-4 p-4 rounded-xl border ${status === 'correct' ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-100'}`}>
                      {status === 'correct' ? (
                          <div className="flex items-center justify-center gap-2 text-green-700 font-bold mb-1"><span className="text-xl">🎉</span> Correct!</div>
                      ) : <p className="text-red-500 text-xs font-bold uppercase mb-1">Correct Answer</p>}
                      
                      <p className="text-gray-800 font-medium text-lg flex items-center justify-center gap-2">
                          {revealedAnswer}
                          <button onClick={() => play('chat', currentUnit.id, 'reply')} className="p-1 rounded-full bg-black/5 hover:bg-black/10"><Volume2 size={16}/></button>
                      </p>
                  </div>
                  
                  {(msgExplanation) && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-xl border border-blue-100 text-left text-sm text-blue-800">
                        <span className="font-bold mr-1">Note:</span> {msgExplanation}
                    </div>
                  )}

                  <div className="flex gap-2">
                     {status === 'wrong' && <button onClick={handleRetryInput} className="p-3 bg-gray-100 text-gray-600 rounded-xl font-bold"><RefreshCw size={20}/></button>}
                     <button onClick={handleNext} className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 shadow-md active:scale-95 transition">
                        Continue <ArrowRight size={18} />
                     </button>
                  </div>
              </div>
          ) : (
              // INPUT AREA (Shown when answering)
              <div className="w-full">
                <div className="mb-3 flex justify-between items-center">
                    <span className="text-xs font-bold uppercase text-gray-400">Task: {currentPhase === 'ask' ? 'Listen' : 'Construct Reply'}</span>
                    <button onClick={() => play('chat', currentUnit.id, currentPhase)} className="flex items-center gap-1 text-xs text-blue-600 font-bold bg-blue-50 px-2 py-1 rounded"><Play size={12}/> Audio</button>
                </div>
                
                {mode.type.includes('scramble') && isInteractive && (
                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-2 justify-center min-h-[60px] bg-gray-50 p-2 rounded-lg border border-dashed border-gray-200">
                            {scramblePool.length > 0 ? scramblePool.map((word, i) => (
                              <button key={i} onClick={() => { 
                                  // Play word passing stripping punctuation
                                  play('vocab', word.replace(/[.,!?;:]/g, '')).catch(()=>{}); 
                                  setBuiltSentence([...builtSentence, word]); 
                                  setScramblePool(scramblePool.filter((_, idx) => idx !== i)); 
                              }} className="px-3 py-2 bg-white shadow-sm rounded-lg border-b-2 border-gray-200 active:scale-95 text-gray-700 font-medium text-lg">{word}</button>
                            )) : <div className="text-xs text-gray-400 flex items-center justify-center w-full h-full italic">Select all words...</div>}
                        </div>
                        
                        <div className="flex gap-2">
                            <button onClick={handleRetryInput} className="p-3 bg-gray-100 rounded-xl text-gray-500"><RefreshCw size={20}/></button>
                            <button onClick={handleUndo} disabled={builtSentence.length === 0} className="p-3 bg-gray-100 rounded-xl text-gray-500 disabled:opacity-50 active:scale-95 transition"><RotateCcw size={20}/></button>
                            <button onClick={handleCheck} disabled={builtSentence.length === 0} className="flex-1 bg-green-600 text-white font-bold rounded-xl py-3 shadow-md active:translate-y-1 transition-all border-b-4 border-green-700 active:border-b-0 disabled:opacity-50 disabled:border-b-0">Check</button>
                        </div>
                    </div>
                )}
                
                {(!mode.type.includes('scramble') && isInteractive) && (
                    <div>
                        <input type="text" value={inputVal} onChange={(e) => setInputVal(e.target.value)} placeholder="Type here..." className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl p-3 mb-3 focus:border-blue-500 focus:outline-none transition" autoFocus/>
                        <button onClick={handleCheck} className="w-full bg-green-600 text-white font-bold rounded-xl py-3 shadow-md active:translate-y-1 transition-all border-b-4 border-green-700 active:border-b-0">Check</button>
                    </div>
                )}
                
                {!isInteractive && <div className="text-center text-gray-400 italic text-sm py-8 animate-pulse text-opacity-50">Listening...</div>}
              </div>
          )}
      </div>
    </div>
  );
};

export default ModuleChat;
