/**
 * ChatFinishScreen - Displayed when chat session is complete
 * Extracted from App.jsx for modular architecture
 */

import React from 'react';
import { Check } from 'lucide-react';

interface ChatFinishScreenProps {
  results: any[];
  onBack: () => void;
}

const ChatFinishScreen: React.FC<ChatFinishScreenProps> = ({ results, onBack }) => {
  return (
    <div className="h-full flex flex-col bg-white animate-in slide-in-from-bottom-10 duration-500">
      <div className="p-8 text-center bg-blue-50 rounded-b-[3rem] shadow-sm mb-4">
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 text-green-500 shadow-md animate-bounce">
          <Check size={40} strokeWidth={4} />
        </div>
        <h2 className="text-3xl font-extrabold text-blue-900 mb-1">Chat Complete!</h2>
        <p className="text-blue-400 font-medium text-sm">You practiced {results?.length || 0} dialogues.</p>
      </div>
      <div className="flex-1 overflow-y-auto px-6 pb-4 space-y-3">
        {Array.isArray(results) && results.map((unit, idx) => (
          <div key={idx} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div className="overflow-hidden mr-2">
              <p className="font-bold text-gray-800 text-sm leading-tight truncate">{unit.title}</p>
              <p className="text-xs text-gray-400 font-medium mt-1 truncate">{unit.messages?.[0]?.text || unit.ask}</p>
            </div>
            <div className="flex flex-col items-end gap-1 flex-shrink-0">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${unit.level >= 6 ? 'text-green-500' : 'text-blue-300'}`}>
                {unit.level >= 6 ? 'Mastered' : `Level ${unit.level}`}
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5, 6].map(lvl => (
                  <div key={lvl} className={`w-1.5 h-4 rounded-full transition-all duration-500 ${lvl <= unit.level ? (unit.level >= 6 ? 'bg-green-400' : 'bg-blue-500') : 'bg-gray-100'}`}></div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="p-6 bg-white border-t border-gray-50">
        <button onClick={onBack} className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-blue-200 active:scale-[0.98] transition-all">Continue</button>
      </div>
    </div>
  );
};

export default ChatFinishScreen;
