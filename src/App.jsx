/**
 * App.jsx - Main Application Entry Point
 * 
 * Responsibilities:
 * - Global state management (goals, data, navigation)
 * - Data loading from Preferences and init files
 * - Screen routing
 * - Debug panel management
 */

import React, { useState, useEffect } from 'react';
import { Preferences } from '@capacitor/preferences';

import { STORAGE } from './utils/storage';
import { Logger } from './utils/Logger';
import { APP_CONFIG } from './config/appConfig';
import DebugPanel from './components/DebugPanel';

// Error suppression auto-installs on import
import './utils/errorSuppression';

// Learning Modules
import ModuleVocab from './modules/vocab/ModuleVocab';
import ModuleChat from './modules/chat/ModuleChat';
import ModuleMeme from './modules/meme/ModuleMeme';
import ModuleDrill from './modules/drill/ModuleDrill';

// Pages
import PageListening from './pages/PageListening';
import PageStats from './pages/PageStats';
import HomeScreen from './pages/HomeScreen';

// Shared Components
import ErrorBoundary from './components/shared/ErrorBoundary';

// ==========================================
// Configuration
// ==========================================

// Global debug switch: when true, always show DebugPanel
const DEBUG_MODE = true;

// Dev-only lazy Time Travel panel (avoid bundling in prod)
let DevTimePanel = null;
if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
  DevTimePanel = React.lazy(() => import('./components/DebugPanel'));
  
  // Install SRS test harness in dev mode
  import('./dev/srsTestHarness').then((mod) => {
    try { mod.installSrsTest && mod.installSrsTest(); } catch (e) { console.warn('installSrsTest failed', e); }
  }).catch(() => {});
}

// ==========================================
// Data Loading Utilities
// ==========================================

/**
 * Safely fetch JSON from a URL with error handling
 */
async function fetchJsonSafe(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.warn('[loadData] fetch not ok', url, res.status);
      return null;
    }
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      const txt = await res.text();
      console.warn(`[loadData] Expected JSON but got ${ct || 'unknown'} for ${url}. Response snippet:`, txt.slice(0, 200));
      return null;
    }
    return await res.json();
  } catch (e) {
    console.error('[loadData] fetch failed for', url, e);
    return null;
  }
}

/**
 * Load initial data from Preferences and init files
 */
  async function loadAppData(setFullVocab, setFullChat) {
    let readError = false;
    try {
      // Unify storage access: Read from STORAGE adapter (Filesystem/localStorage) 
      // instead of direct Preferences to ensure we see the progress saved by SRSContext.
      let prefVocab = null;
      let prefChat = null;
      
      try {
        prefVocab = await STORAGE.read(APP_CONFIG.srs.storageKeys.vocab);
      } catch (e) { 
          console.error('[loadData] STORAGE.read vocab CRITICAL FAILURE', e); 
          readError = true;
      }
  
      try {
        prefChat = await STORAGE.read(APP_CONFIG.srs.storageKeys.chat);
      } catch (e) { 
          console.error('[loadData] STORAGE.read chat CRITICAL FAILURE', e); 
          readError = true;
      }
      
      // If we had a critical read error, STOP here. Do not attempt to merge/overwrite.
      // We can still load the UI data so the app runs (without progress), but we must protect the saved file.
      if (readError) {
          Logger.error('loadAppData aborted due to read errors - preventing overwrite');
          // Still fetch config data but do NOT write back
          const [vocabData, chatData] = await Promise.all([
             fetchJsonSafe(APP_CONFIG.paths.data.vocab),
             fetchJsonSafe(APP_CONFIG.paths.data.chat)
          ]);
          if (Array.isArray(vocabData)) setFullVocab(vocabData);
          if (Array.isArray(chatData)) setFullChat(chatData);
          return;
      }
  
      // Fetch the read-only manifest files (UI data)
      const [vocabData, chatData] = await Promise.all([
        fetchJsonSafe(APP_CONFIG.paths.data.vocab),
        fetchJsonSafe(APP_CONFIG.paths.data.chat)
      ]);
  
      // Apply UI data
      if (Array.isArray(vocabData)) setFullVocab(vocabData);
      if (Array.isArray(chatData)) setFullChat(chatData);
      
      // No need to write back to STORAGE immediately here since we just read from it.
      // But we might want to sync Legacy Preferences -> STORAGE if STORAGE was empty?
      // Actually SRSContext handles migration. We should just trust STORAGE.

    // Sync SRS logs: preserve existing progress + add new units
    const today = new Date().toISOString().split('T')[0];

    // Helper: merge existing log with new data (preserve existing, add missing)
    const mergeLog = (existingLog, dataList, idPrefix) => {
      if (!Array.isArray(dataList)) return existingLog || [];
      
      const existingMap = {};
      (existingLog || []).forEach(e => { if (e && e.id) existingMap[String(e.id)] = e; });
      
      const merged = [];
      let newCount = 0;
      
      dataList.forEach((unit, idx) => {
        const id = String(unit.id || `${idPrefix}${idx + 1}`);
        if (existingMap[id]) {
          // MERGE STRATEGY: Base on new content (JSON), overlay saved progress (Storage)
          // This ensures 'messages', 'title' etc come from the latest JSON, 
          // while 'level', 'lastDate' come from user history.
          const savedState = existingMap[id];
          merged.push({ 
            ...unit, // content from JSON
            level: savedState.level ?? 0,
            lastDate: savedState.lastDate || today,
            // Preserve other potential SRS fields if they exist in storage
            history: savedState.history || [],
            nextReview: savedState.nextReview || null
          });
        } else {
          // Add new unit with initial state, but KEEP the content from JSON!
          merged.push({ 
            ...unit, // Essential: keep content!
            level: 0, 
            lastDate: today 
          });
          newCount++;
        }
      });
      
      if (newCount > 0) {
        console.info(`[loadData] Added ${newCount} new ${idPrefix} units to SRS log`);
      }
      
      return merged;
    };

    // Merge vocab log
    if (Array.isArray(vocabData)) {
      const mergedVocab = mergeLog(prefVocab, vocabData, 'v');
      // Fix: Only write if meaningful change. 
      // If prefVocab was null (new user), mergedVocab is full init set -> We write it.
      // If readError was false, we assume safe to write.
      const hasChanges = !prefVocab || mergedVocab.length !== (prefVocab || []).length;
      if (hasChanges || !prefVocab) {
        await STORAGE.write(APP_CONFIG.srs.storageKeys.vocab, mergedVocab).catch((e) => Logger.error('STORAGE.write vocab failed', e));
        console.info('[loadData] Vocab SRS log synced, total:', mergedVocab.length);
      }
    }

    // Merge chat log
    if (Array.isArray(chatData)) {
      const mergedChat = mergeLog(prefChat, chatData, 's');
      const hasChanges = !prefChat || mergedChat.length !== (prefChat || []).length;
      if (hasChanges || !prefChat) {
        await STORAGE.write(APP_CONFIG.srs.storageKeys.chat, mergedChat).catch((e) => Logger.error('STORAGE.write chat failed', e));
        console.info('[loadData] Chat SRS log synced, total:', mergedChat.length);
      }
    }
  } catch (e) {
    console.error('Data load error', e);
  }
}

// ==========================================
// Main App Component
// ==========================================

export default function App() {
  // Navigation state
  const [activeScreen, setActiveScreen] = useState('home');
  const [navTab, setNavTab] = useState('home');
  
  // Data state
  const [fullVocab, setFullVocab] = useState([]);
  const [fullChat, setFullChat] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  
  // Debug state
  const [showDebugPanel, setShowDebugPanel] = useState(DEBUG_MODE);

  // Load data on mount
  useEffect(() => {
    loadAppData(setFullVocab, setFullChat).finally(() => setDataLoaded(true));
  }, []);

  // Screen routing
  const renderScreen = () => {
    // Module screens
    if (activeScreen === 'mod1') return <ModuleVocab onBack={() => setActiveScreen('home')} fullVocab={fullVocab} dataLoaded={dataLoaded} />;
    if (activeScreen === 'mod2') return <ModuleChat onBack={() => setActiveScreen('home')} fullChat={fullChat} />;
    if (activeScreen === 'mod3') return <ModuleMeme onBack={() => setActiveScreen('home')} />;
    if (activeScreen === 'mod4') return <ModuleDrill onBack={() => setActiveScreen('home')} />;
    
    // Tab screens
    if (navTab === 'stats') return <PageStats fullVocab={fullVocab} onNavigate={setNavTab} navTab={navTab} />;
    if (navTab === 'listening') return <PageListening onNavigate={setNavTab} vocabUnits={fullVocab} chatUnits={fullChat} navTab={navTab} />;
    
    // Default: Home screen
    return (
      <HomeScreen 
        onNavigateModule={setActiveScreen} 
        onNavigateTab={setNavTab} 
        navTab={navTab}
        showDebugPanel={showDebugPanel}
        onToggleDebug={() => setShowDebugPanel(s => !s)}
      />
    );
  };

  return (
    <div className="w-full h-[100dvh] max-w-md mx-auto bg-white shadow-2xl overflow-hidden text-sm sm:text-base font-sans pt-12">
      <ErrorBoundary>
        {renderScreen()}
        
        {/* Debug Panel Overlay */}
        {showDebugPanel && (
          <div className="fixed inset-0 z-50 flex items-start justify-center p-6">
            <div className="absolute inset-0 bg-black/40" onClick={() => setShowDebugPanel(false)} />
            <div className="relative w-full max-w-md">
              <div className="flex justify-end p-2">
                <button onClick={() => setShowDebugPanel(false)} className="px-3 py-1 bg-gray-700 text-white rounded">Close</button>
              </div>
              <div className="p-4">
                <DebugPanel />
              </div>
            </div>
          </div>
        )}
        
        {/* Dev-only Time Panel */}
        {DevTimePanel && (
          <React.Suspense fallback={null}>
            <DevTimePanel />
          </React.Suspense>
        )}
      </ErrorBoundary>
    </div>
  );
}
