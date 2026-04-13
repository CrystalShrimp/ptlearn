/**
 * BottomNav - Shared Bottom Navigation Bar
 * Used across HomeScreen, PageStats, PageListening
 */

import React from 'react';
import { Home, BarChart2, Headphones } from 'lucide-react';

export type NavTab = 'home' | 'stats' | 'listening';

interface BottomNavProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onNavigate }) => {
  const tabs: { id: NavTab; icon: React.ElementType; label: string }[] = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'stats', icon: BarChart2, label: 'Stats' },
    { id: 'listening', icon: Headphones, label: 'Listen' },
  ];

  return (
    <div className="bg-white border-t border-gray-200 p-3 pb-5 flex justify-around text-gray-400 shadow-[0_-5px_15px_rgba(0,0,0,0.02)] z-20">
      {tabs.map(({ id, icon: Icon, label }) => (
        <button
          key={id}
          onClick={() => onNavigate(id)}
          className={`flex flex-col items-center gap-1 ${activeTab === id ? 'text-indigo-600' : 'hover:text-gray-600'}`}
        >
          <Icon size={24} />
          <span className="text-[10px] font-bold">{label}</span>
        </button>
      ))}
    </div>
  );
};

export default BottomNav;
