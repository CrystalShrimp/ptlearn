/**
 * ModuleDrill - Number and Phone Number Drill
 * Extracted from App.jsx for modular architecture
 */

import React, { useState, useEffect } from 'react';
import { X, Music, Delete } from 'lucide-react';

import { play } from '../../utils/audioManager';

interface ModuleDrillProps {
  onBack: () => void;
}

const ModuleDrill: React.FC<ModuleDrillProps> = ({ onBack }) => {
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<'simple' | 'phone'>('simple');
    const [lastPlayed, setLastPlayed] = useState('');

    const playAudio = async (filename: string) => {
      setLastPlayed(filename);
      await play('drill', filename);
      setTimeout(() => setLastPlayed(''), 900);
    };

    const handlePress = (key: string) => {
        if (key === 'Del') {
            setInput(prev => prev.slice(0, -1));
            return;
        }
        const newVal = input + key;
        if (mode === 'simple' && newVal.length > 6) return;
        if (mode === 'phone' && newVal.length > 11) return;
        setInput(newVal);

        if (mode === 'phone') playAudio(`audio_${key}.mp3`);
        else if (mode === 'simple') {
            const val = parseInt(newVal, 10);
            if (!Number.isNaN(val) && val <= 100) playAudio(`audio_${val}.mp3`);
        }
    };

    useEffect(() => { setInput(''); setLastPlayed(''); }, [mode]);

    return (
        <div className="h-full bg-gray-900 text-white flex flex-col" translate="no">
             <div className="flex justify-between items-center p-6">
                <button onClick={onBack}><X className="text-gray-400" /></button>
                <span className="font-bold text-gray-200">Number Drill</span>
                <div className="w-8"></div>
            </div>

            <div className="flex justify-center gap-4 mb-8">
                <button onClick={() => setMode('simple')} className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${mode === 'simple' ? 'bg-green-500 text-white shadow-lg shadow-green-500/30' : 'bg-gray-800 text-gray-500'}`}>Simple (0-100)</button>
                <button onClick={() => setMode('phone')} className={`px-6 py-2 rounded-full text-sm font-bold transition-all ${mode === 'phone' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30' : 'bg-gray-800 text-gray-500'}`}>Phone #</button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center px-6 relative">
                <div className={`absolute top-0 transition-opacity duration-300 ${lastPlayed ? 'opacity-100' : 'opacity-0'}`}>
                    <span className="bg-gray-800 text-green-400 px-3 py-1 rounded-full text-xs flex items-center gap-2"><Music size={12} className="animate-pulse" /> {lastPlayed}</span>
                </div>
                <div className="text-6xl font-mono tracking-wider mb-2 break-all text-center">
                  <span className={input ? 'text-white' : 'text-gray-700'}>{input || '0'}</span>
                </div>
            </div>

            <div className="bg-gray-800 rounded-t-3xl p-6 pb-8 shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
                <div className="grid grid-cols-3 gap-4">
                     {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
                         <button key={num} onClick={() => handlePress(num.toString())} className="bg-gray-700 aspect-square rounded-2xl text-2xl font-bold shadow-sm active:bg-gray-600 active:scale-95 transition text-white">{num}</button>
                     ))}
                     <div className="flex items-center justify-center"></div>
                     <button onClick={() => handlePress('0')} className="bg-gray-700 aspect-square rounded-2xl text-2xl font-bold shadow-sm active:bg-gray-600 active:scale-95 transition text-white">0</button>
                     <button onClick={() => handlePress('Del')} className="bg-red-500/20 text-red-400 aspect-square rounded-2xl flex items-center justify-center active:bg-red-500/30 active:scale-95 transition"><Delete size={28} /></button>
                </div>
            </div>
        </div>
    );
};

export default ModuleDrill;
