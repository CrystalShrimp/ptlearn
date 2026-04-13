/**
 * VocabFinishScreen - Displayed when vocab session is complete
 * Extracted from App.jsx for modular architecture
 */

import React from 'react';
import { Check } from 'lucide-react';

interface VocabUnit {
  id?: string;
  main?: {
    pt?: string;
    en?: string;
  };
  title?: string;
  level?: number;
}

interface VocabFinishScreenProps {
  results: VocabUnit[];
  onBack: () => void;
}

const VocabFinishScreen: React.FC<VocabFinishScreenProps> = ({ results, onBack }) => {
  const masteredCount = Array.isArray(results) ? results.filter(u => u.level >= 6).length : 0;

  return (
    <div className="h-full flex flex-col bg-white animate-in slide-in-from-bottom-10 duration-500">
      <div className="p-8 text-center bg-indigo-50 rounded-b-[3rem] shadow-sm mb-4">
        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 text-green-500 shadow-md animate-bounce">
          <Check size={40} strokeWidth={4} />
        </div>
        <h2 className="text-3xl font-extrabold text-indigo-900 mb-1">Goal Met!</h2>
        <p className="text-indigo-400 font-medium text-sm">You reviewed {results?.length || 0} words.</p>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-4 space-y-3">
        {Array.isArray(results) && results.map((unit, idx) => (
          <div key={unit?.id || idx} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-800">{unit?.main?.pt || unit?.title || '—'}</div>
                  <div className="text-xs text-gray-400">{unit?.main?.en || ''}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-bold uppercase text-gray-500">{unit?.level >= 6 ? 'Mastered' : `L${unit?.level || 0}`}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 bg-white border-t border-gray-50">
        <button onClick={onBack} className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-200 active:scale-[0.98] transition-all">Continue</button>
      </div>
    </div>
  );
};

export default VocabFinishScreen;
