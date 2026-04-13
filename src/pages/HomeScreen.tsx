/**
 * HomeScreen - Main Dashboard
 * Extracted from App.jsx
 */

import React, { useState } from 'react';
import { 
  Settings, ChevronUp, ChevronDown, BookOpen, MessageSquare, 
  Globe, Hash
} from 'lucide-react';
import BottomNav, { NavTab } from '../components/shared/BottomNav';
import { useSRS } from '../context/SRSContext';

interface HomeScreenProps {
  onNavigateModule: (module: string) => void;
  onNavigateTab: (tab: string) => void;
  navTab: string;
  showDebugPanel: boolean;
  onToggleDebug: () => void;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ 
  onNavigateModule, 
  onNavigateTab, 
  navTab, 
  showDebugPanel, 
  onToggleDebug 
}) => {
  const { dailyGoals, updateGoals } = useSRS();
  const [isGoalMenuOpen, setIsGoalMenuOpen] = useState(false);

  return (
    <div className="h-full flex flex-col bg-gray-50">
      <div className="bg-white shadow-sm z-20">
        <div className="pt-12 px-6 pb-4">
          <div className="flex justify-between items-start mb-1">
            <div>
              <h1 className="text-2xl font-extrabold text-gray-800">Olá, Student!</h1>
              <p className="text-xs text-gray-400 mt-1">Let's achieve your goals today.</p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={onToggleDebug} 
                className={`p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition text-gray-600 ${showDebugPanel ? 'ring-2 ring-indigo-200' : ''}`} 
                title="Toggle Debug Panel"
              >
                <Settings size={18} />
              </button>
              <button 
                onClick={() => setIsGoalMenuOpen(!isGoalMenuOpen)} 
                className="p-2 bg-gray-100 rounded-full hover:bg-gray-200 transition text-gray-600"
              >
                {isGoalMenuOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
              </button>
            </div>
          </div>
          {!isGoalMenuOpen && (
            <div className="flex gap-4 mt-2 animate-in fade-in slide-in-from-top-1 duration-300">
              <div className="flex items-center gap-2 text-sm font-bold text-orange-600 bg-orange-50 px-3 py-1.5 rounded-lg border border-orange-100">
                <BookOpen size={14} /><span>{dailyGoals.word} Words</span>
              </div>
              <div className="flex items-center gap-2 text-sm font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                <MessageSquare size={14} /><span>{dailyGoals.chat} Chats</span>
              </div>
            </div>
          )}
        </div>
        {isGoalMenuOpen && (
          <div className="px-6 pb-6 bg-white border-t border-gray-100 animate-in slide-in-from-top-2 duration-200">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 mt-4">Daily Targets</p>
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="flex items-center gap-2 text-sm font-bold text-gray-700">
                  <BookOpen size={14} /> Word Goal
                </span>
                <span className="text-lg font-extrabold text-orange-600">{dailyGoals.word}</span>
              </div>
              <input 
                type="range" 
                min="3" 
                max="50" 
                value={dailyGoals.word} 
                onChange={(e) => updateGoals({...dailyGoals, word: Math.max(3, parseInt(e.target.value) || 3)})} 
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="flex items-center gap-2 text-sm font-bold text-gray-700">
                  <MessageSquare size={14} /> Chat Goal
                </span>
                <span className="text-lg font-extrabold text-blue-600">{dailyGoals.chat}</span>
              </div>
              <input 
                type="range" 
                min="3" 
                max="50" 
                value={dailyGoals.chat} 
                onChange={(e) => updateGoals({...dailyGoals, chat: Math.max(3, parseInt(e.target.value) || 3)})} 
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 px-6 py-2 grid grid-cols-2 gap-4 overflow-y-auto content-start mt-4">
        <button 
          onClick={() => onNavigateModule('mod1')} 
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start hover:shadow-md transition aspect-square justify-between"
        >
          <div className="bg-orange-100 p-3 rounded-xl text-orange-600 w-12 h-12 flex items-center justify-center">
            <BookOpen size={24} />
          </div>
          <div><h3 className="font-bold text-gray-800">Flash Match</h3><p className="text-xs text-gray-400">Adaptive Learning</p></div>
        </button>
        <button 
          onClick={() => onNavigateModule('mod2')} 
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start hover:shadow-md transition aspect-square justify-between"
        >
          <div className="bg-blue-100 p-3 rounded-xl text-blue-600 w-12 h-12 flex items-center justify-center">
            <MessageSquare size={24} />
          </div>
          <div><h3 className="font-bold text-gray-800">Chat Bot</h3><p className="text-xs text-gray-400">Dialogue</p></div>
        </button>
        <button 
          onClick={() => onNavigateModule('mod3')} 
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start hover:shadow-md transition aspect-square justify-between"
        >
          <div className="bg-purple-100 p-3 rounded-xl text-purple-600 w-12 h-12 flex items-center justify-center">
            <Globe size={24} />
          </div>
          <div><h3 className="font-bold text-gray-800">Meme Sync</h3><p className="text-xs text-gray-400">Native</p></div>
        </button>
        <button 
          onClick={() => onNavigateModule('mod4')} 
          className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start hover:shadow-md transition aspect-square justify-between"
        >
          <div className="bg-green-100 p-3 rounded-xl text-green-600 w-12 h-12 flex items-center justify-center">
            <Hash size={24} />
          </div>
          <div><h3 className="font-bold text-gray-800">Drill</h3><p className="text-xs text-gray-400">Numbers</p></div>
        </button>
      </div>

      <div className="text-center text-[10px] text-gray-300 py-2">v2026.02.01-fix3</div>
      <BottomNav activeTab={navTab as NavTab} onNavigate={onNavigateTab} />
    </div>
  );
};

export default HomeScreen;
