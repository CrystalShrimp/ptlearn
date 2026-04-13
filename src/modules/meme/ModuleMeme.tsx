/**
 * ModuleMeme - Meme Stories for context-based learning
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useEffect } from 'react';
import { X, MessageSquare, ChevronDown } from 'lucide-react';

import { APP_CONFIG } from '../../config/appConfig';
import { play, sanitizeAudioKey } from '../../utils/audioManager';

interface ModuleMemeProps {
  onBack: () => void;
}

const ModuleMeme: React.FC<ModuleMemeProps> = ({ onBack }) => {
  const [currentStoryId, setCurrentStoryId] = useState<string | null>(null);
  // filledGaps: { [gapIndex]: { word: string, sourceId: string } }
  const [filledGaps, setFilledGaps] = useState<Record<string, { word: string; sourceId: string }>>({}); 
  const [selectedWord, setSelectedWord] = useState<{ word: string; id: string } | null>(null); 
  const [isComplete, setIsComplete] = useState(false);
  const [wordBank, setWordBank] = useState<any[]>([]);
  const [memeStories, setMemeStories] = useState<any[]>([]);
  const [memeLoaded, setMemeLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch(APP_CONFIG.paths.data.meme)
      .then(res => res.ok ? res.json() : [])
      .then(data => { if (mounted) { setMemeStories(data); setMemeLoaded(true); } })
      .catch(() => { if (mounted) setMemeLoaded(true); });
    return () => { mounted = false; };
  }, []);

  const activeStory = memeStories.find(s => s.id === currentStoryId);

  useEffect(() => {
    if (!activeStory) return;
    setFilledGaps({});
    setSelectedWord(null);
    setIsComplete(false);
    const words = activeStory.content
      .map((item: any, idx: number) => (typeof item === 'object' ? { word: item.fr, originalIndex: idx, id: `w_${idx}` } : null))
      .filter(Boolean);
    setWordBank(words.sort(() => 0.5 - Math.random()));
  }, [currentStoryId]);

  const handleBankWordClick = (wordObj: { word: string; id: string }) => {
    // play meme audio files which are named like `audio_{sanitized}.mp3`
    const safe = sanitizeAudioKey(wordObj.word);
    if (safe) play('meme', `audio_${safe}`);
    // determine used source IDs from filledGaps
    const usedIds = Object.values(filledGaps).map(v => (v && v.sourceId) ? v.sourceId : null).filter(Boolean);
    if (usedIds.includes(wordObj.id)) return;
    setSelectedWord(prev => (prev && prev.id === wordObj.id) ? null : wordObj);
  };

  const handleGapClick = (storyIndex: number, correctWord: string) => {
    const current = filledGaps[String(storyIndex)];
    if (current) {
        const safe = sanitizeAudioKey(current.word);
        if (safe) play('meme', `audio_${safe}`);
        const newFilled = { ...filledGaps };
        delete newFilled[String(storyIndex)];
        setFilledGaps(newFilled);
        return;
    }
    if (selectedWord) {
      if (selectedWord.word === correctWord) {
        // store both the displayed word and the source id so duplicates are tracked
        setFilledGaps(prev => ({ ...prev, [storyIndex]: { word: selectedWord.word, sourceId: selectedWord.id } }));
        setSelectedWord(null);
      } else {
        alert("Não! Try a different word.");
      }
    }
  };

  useEffect(() => {
    if (!activeStory) return;
    const totalGaps = activeStory.content.filter((i: any) => typeof i === 'object').length;
    if (Object.keys(filledGaps).length === totalGaps && totalGaps > 0) setIsComplete(true);
  }, [filledGaps, activeStory]);

  if (!currentStoryId) {
      return (
        <div className="flex flex-col h-full bg-amber-50">
            <div className="bg-white pt-12 px-4 pb-4 shadow-sm flex items-center justify-between sticky top-0 z-10">
                <button onClick={onBack}><X className="text-gray-600"/></button>
                <h2 className="font-bold text-gray-800 flex items-center gap-2"><MessageSquare size={18}/> Meme Stories</h2>
                <div className="w-6"></div>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto">
              {!memeLoaded ? <div className="text-center text-gray-400 py-8">Loading...</div> : 
                memeStories.map(story => (
                <button key={story.id} onClick={() => setCurrentStoryId(story.id)} className="w-full bg-white p-6 rounded-2xl shadow-sm border border-amber-100 text-left hover:shadow-md transition flex justify-between items-center group">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg group-hover:text-amber-600 transition-colors">{story.title}</h3>
                    <p className="text-xs text-gray-400 mt-1">{(story.content || []).filter((i: any) => typeof i === 'object').length} Gaps</p>
                  </div>
                  <ChevronDown className="-rotate-90 text-gray-300 group-hover:text-amber-500 transition-transform" />
                </button>
              ))}
            </div>
        </div>
      );
  }

  return (
    <div className="flex flex-col h-full bg-amber-50">
      <div className="bg-amber-100 pt-12 px-4 pb-4 shadow-sm flex justify-between items-center border-b border-amber-200 sticky top-0 z-20">
         <button onClick={() => setCurrentStoryId(null)} className="flex items-center gap-1 text-amber-900 text-xs font-bold"><ChevronDown className="rotate-90" size={16}/> Stories</button>
         <h2 className="font-bold text-amber-900 text-sm truncate max-w-[150px]">{activeStory.title}</h2>
         <div className="text-xs font-bold text-amber-700 bg-amber-200 px-2 py-1 rounded-full">{Object.keys(filledGaps).length} / {activeStory.content.filter((i: any) => typeof i === 'object').length}</div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 pb-56">
        <div className="text-xl leading-relaxed text-gray-800 font-serif text-justify whitespace-pre-line">
            {activeStory.content.map((segment: any, idx: number) => {
              if (typeof segment === 'string') return <span key={idx}>{segment}</span>;
              const isFilled = filledGaps[String(idx)];
              return (
                <span key={idx} onClick={() => handleGapClick(idx, segment.fr)} className={`mx-1 px-2 py-1 rounded-lg border-b-2 cursor-pointer transition-all inline-block min-w-[3rem] text-center select-none align-baseline ${isFilled ? 'bg-amber-600 text-white border-amber-800 font-bold shadow-sm' : 'bg-white border-amber-300 text-amber-900/50 border-dashed hover:bg-amber-100'} ${selectedWord && !isFilled ? 'animate-pulse bg-amber-100' : ''}`}>
                  {isFilled ? <span className="font-bold">{isFilled.word}</span> : <span className="text-xs scale-90 inline-block">{segment.cn}</span>}
                </span>
              );
            })}
        </div>
        <div className="h-64 md:h-48" aria-hidden="true"></div>
      </div>

      <div className="fixed left-0 right-0 bottom-0 mx-auto max-w-md px-4 p-4 bg-white/80 backdrop-blur-sm border-t border-amber-200 shadow-[0_-5px_20px_rgba(0,0,0,0.1)] z-40" style={{ maxHeight: '52vh', overflow: 'auto' }}>
          {isComplete ? (
               <div className="text-center py-4">
                   <h3 className="text-2xl font-bold text-green-600 mb-2">Parabéns!</h3>
                   <button onClick={() => setCurrentStoryId(null)} className="bg-amber-600 text-white px-6 py-2 rounded-xl font-bold">Choose Another Story</button>
               </div>
          ) : (
                <div className="pt-4 pb-3 overflow-x-auto">
                  <div className="grid grid-flow-col grid-rows-3 gap-4 hide-scrollbar overflow-auto max-h-[40vh]">
                  {wordBank.map((item) => {
                    // hide items whose sourceId is already used in filledGaps
                    const usedIds = Object.values(filledGaps).map(v => (v && v.sourceId) ? v.sourceId : null).filter(Boolean);
                    if (usedIds.includes(item.id)) return null; 
                    return (
                        <button key={item.id} onClick={() => handleBankWordClick(item)} className={`relative min-w-[4.5rem] px-3 py-2 rounded-lg text-sm font-bold border-2 transition-all flex items-center justify-center text-center gap-2 ${selectedWord && selectedWord.id === item.id ? 'z-50 bg-amber-600 text-white border-amber-700 shadow-lg scale-105 transform -translate-y-1' : 'bg-amber-50 text-amber-900 border-amber-100 hover:border-amber-300'}`}>
                        {item.word}
                      </button>
                    );
                  })}
                </div>
                </div>
          )}
      </div>
    </div>
  );
};

export default ModuleMeme;
