import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { createStorageAdapter } from '../services/StorageAdapter';
import { isDue as srsIsDue, calculateProgress as srsCalculateProgress, generateSession as srsGenerateSession } from '../core/SRSAlgorithm';
import { Preferences } from '@capacitor/preferences';
import { APP_CONFIG } from '../config/appConfig';
import { Logger } from '../utils/Logger';

// Storage keys (from shared APP_CONFIG)
const VOCAB_STORAGE_KEY = APP_CONFIG.srs.storageKeys.vocab;
const CHAT_STORAGE_KEY = APP_CONFIG.srs.storageKeys.chat;

export type SrsRecord = {
  id: string;
  level: number;
  lastDate?: string | null;
  [k: string]: any;
};

type SRSContextValue = {
  sessionQueue: SrsRecord[]; 
  chatQueue: SrsRecord[];
  loading: boolean;
  dailyGoals: { word: number; chat: number };
  updateGoals: (goals: { word: number; chat: number }) => Promise<void>;
  loadQueue: (type?: 'vocab' | 'chat') => Promise<void>;
  refreshSession: (fullPool?: any[], dailyGoal?: number, type?: 'vocab' | 'chat', dateOverride?: any) => Promise<void>;
  processResult: (itemId: string, grade: number, type?: 'vocab' | 'chat') => Promise<SrsRecord | null>;
  // Time travel debugging
  timeOffset: number;
  getVirtualNow: () => number;
  debug_forwardTime: (days: number) => void;
  debug_setVirtualDate: (target: string | number | Date) => void;
};

const SRSContext = createContext<SRSContextValue | undefined>(undefined);

const STORAGE = createStorageAdapter();

export const SRSProvider = ({ children }: { children: ReactNode }) => {
  const [sessionQueue, setSessionQueue] = useState<SrsRecord[]>([]);
  const [chatQueue, setChatQueue] = useState<SrsRecord[]>([]);
  const [dailyGoals, setDailyGoals] = useState({ 
    word: APP_CONFIG.srs.dailyGoals.defaultWord, 
    chat: APP_CONFIG.srs.dailyGoals.defaultChat 
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [timeOffset, setTimeOffset] = useState<number>(0); 

  const getVirtualNow = () => Date.now() + (timeOffset || 0);

  const updateGoals = async (newGoals: any) => {
    setDailyGoals(newGoals);
    await STORAGE.write(APP_CONFIG.srs.storageKeys.settings, newGoals);
  };

  const debug_forwardTime = (days: number) => {
    const ms = Math.round(Number(days) * 24 * 60 * 60 * 1000);
    setTimeOffset((prev) => (prev || 0) + ms);
  };

  const debug_setVirtualDate = (target: string | number | Date) => {
    const targetMs = typeof target === 'number' ? target : new Date(target).getTime();
    if (!Number.isFinite(targetMs)) return;
    setTimeOffset(targetMs - Date.now());
  };

  // loadQueue: read stored SRS log, filter items that are due, and set state
  const loadQueue = async (type: 'vocab' | 'chat' = 'vocab') => {
    setLoading(true);
    try {
      const key = type === 'chat' ? CHAT_STORAGE_KEY : VOCAB_STORAGE_KEY;
      const log = (await STORAGE.read(key)) || [];
      if (!Array.isArray(log)) {
        Logger.warn('SRS.loadQueue: log not array', { key, log });
        if (type === 'chat') setChatQueue([]); else setSessionQueue([]);
        return;
      }

      // Filter due items using srsIsDue
      const due = log.filter((rec: SrsRecord) => {
        try { return srsIsDue(rec, new Date(getVirtualNow())); } catch (e) { Logger.error('srsIsDue error', e, { rec }); return false; }
      });

      if (type === 'chat') setChatQueue(due); else setSessionQueue(due);
    } catch (e) {
      Logger.error('SRS.loadQueue failed', e);
      setSessionQueue([]);
      setChatQueue([]);
    } finally {
      setLoading(false);
    }
  };

  // processResult: apply algorithm, persist changes, and remove from queue
  const processResult = async (itemId: string, grade: number, type: 'vocab' | 'chat' = 'vocab'): Promise<SrsRecord | null> => {
    setLoading(true);
    try {
      const key = type === 'chat' ? CHAT_STORAGE_KEY : VOCAB_STORAGE_KEY;
      const log = (await STORAGE.read(key)) || [];
      if (!Array.isArray(log)) {
        Logger.warn('SRS.processResult: log not array', { key, log });
        return null;
      }

      const idx = log.findIndex((r: any) => String(r.id) === String(itemId));
      const before = idx >= 0 ? log[idx] : null;

      // If not found, create a default record
      const currentLevel = before ? (before.level || 0) : 0;
      const lastDate = before ? before.lastDate || null : null;

      // calculateProgress expects grade (number). We pass through.
      let calc;
      try {
        calc = srsCalculateProgress({ currentLevel, lastDate, grade, today: new Date(getVirtualNow()) });
      } catch (e) {
        Logger.error('calculateProgress error', e, { itemId, before, grade });
        // fallback: if grade < 3, reset; else promote by 1
        const newLevelFallback = grade < 3 ? 1 : Math.min(currentLevel + 1, 6);
        calc = { newLevel: newLevelFallback, nextIntervalDays: 0, promoted: newLevelFallback > currentLevel, reset: grade < 3 };
      }

      const todayStr = new Date(getVirtualNow()).toISOString().split('T')[0];

      const updated: SrsRecord = { ...(before || { id: itemId }), level: Math.min(calc.newLevel || 1, 6), lastDate: todayStr };

      if (idx >= 0) log[idx] = updated; else log.push(updated);

      // persist progress log
      const ok = await STORAGE.write(key, log);
      if (!ok) Logger.error('SRS.processResult: STORAGE.write returned false', { itemId, key });

      // update in-memory queue by removing processed item
      const filterQueue = (prev: SrsRecord[]) => prev.filter((r) => String(r.id) !== String(itemId));
      
      if (type === 'chat') {
        const newQ = filterQueue(chatQueue);
        setChatQueue(newQ);
        // Persist session snapshot
        await STORAGE.write(APP_CONFIG.srs.storageKeys.chatSession, { date: todayStr, queue: newQ });
      } else {
        const newQ = filterQueue(sessionQueue);
        setSessionQueue(newQ);
        // Persist session snapshot
        await STORAGE.write(APP_CONFIG.srs.storageKeys.vocabSession, { date: todayStr, queue: newQ });
      }

      // return updated record for callers that want to show friendly UI
      return updated;
    } catch (e) {
      Logger.error('SRS.processResult failed', e, { itemId, grade });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // On mount: ensure Preferences/storage initialized (first-run migration)
  useEffect(() => {
    const initMigration = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        const sharedDate = new Date(getVirtualNow()).toISOString().split('T')[0];

        // 1. Load User Settings (Goals)
        const savedSettings = await STORAGE.read(APP_CONFIG.srs.storageKeys.settings);
        if (savedSettings) setDailyGoals(savedSettings);

        // 2. Initialize log storage & migration
        const vocabKey = VOCAB_STORAGE_KEY;
        const chatKey = CHAT_STORAGE_KEY;
        const vocabAsset = '/assets/init/vocab_init.json';
        const chatAsset = '/assets/init/chat_init.json';

        const ensureKey = async (key: string, assetUrl: string) => {
          try {
            let prefVal: any = null;
            try {
              const p = await Preferences.get({ key });
              if (p && p.value) prefVal = JSON.parse(p.value);
            } catch (e) { Logger.warn('Preferences.get failed', { key }); }

            if (Array.isArray(prefVal) && prefVal.length > 0) {
              await STORAGE.write(key, prefVal);
              return;
            }

            try {
              const stored = await STORAGE.read(key);
              if (Array.isArray(stored) && stored.length > 0) return;
            } catch (e) { /* ignore */ }

            try {
              const res = await fetch(assetUrl);
              if (res && res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                  const initLog = data.map((u: any, idx: number) => ({ id: u.id || `${key}_${idx}`, level: 0, lastDate: today }));
                  await STORAGE.write(key, initLog);
                }
              }
            } catch (e) { Logger.error('fetch asset failed', { assetUrl }); }
          } catch (e) { Logger.error('ensureKey failed', e); }
        };

        await ensureKey(vocabKey, vocabAsset);
        await ensureKey(chatKey, chatAsset);

        // 3. Load Saved Session Snapshots (Persistence)
        const [savedVocabSession, savedChatSession] = await Promise.all([
          STORAGE.read(APP_CONFIG.srs.storageKeys.vocabSession),
          STORAGE.read(APP_CONFIG.srs.storageKeys.chatSession)
        ]);

        let vocabLoadedFromStorage = false;
        let chatLoadedFromStorage = false;

        if (savedVocabSession && savedVocabSession.date === sharedDate && Array.isArray(savedVocabSession.queue)) {
           setSessionQueue(savedVocabSession.queue);
           vocabLoadedFromStorage = true;
           console.log('[SRSContext] Restored Vocab session from storage:', savedVocabSession.queue.length);
        }

        if (savedChatSession && savedChatSession.date === sharedDate && Array.isArray(savedChatSession.queue)) {
           setChatQueue(savedChatSession.queue);
           chatLoadedFromStorage = true;
           console.log('[SRSContext] Restored Chat session from storage:', savedChatSession.queue.length);
        }

        // 4. Fallback: If no valid session in storage, calculate new ones
        if (!vocabLoadedFromStorage) {
          try { await refreshSession(undefined, savedSettings?.word || dailyGoals.word, 'vocab'); } catch (e) {}
        }
        if (!chatLoadedFromStorage) {
          try { await refreshSession(undefined, savedSettings?.chat || dailyGoals.chat, 'chat'); } catch (e) {}
        }
      } catch (e) {
        Logger.error('SRSProvider initMigration failed', e);
      }
    };
    initMigration();
  }, []);

  // refreshSession: generate a session using the pure algorithm and set the queue
  const refreshSession = async (fullPool: any[] = [], dailyGoal: number = 6, type: 'vocab' | 'chat' = 'vocab', dateOverride: any = null) => {
    setLoading(true);
    try {
      const key = type === 'chat' ? CHAT_STORAGE_KEY : VOCAB_STORAGE_KEY;
      const log = (await STORAGE.read(key)) || [];
      const virtualDate = dateOverride ? dateOverride : new Date(getVirtualNow());
      const newQueue = srsGenerateSession(Array.isArray(fullPool) ? fullPool : [], Array.isArray(log) ? log : [], Number(dailyGoal) || 6, virtualDate);
      
      const todayStr = (virtualDate as Date).toISOString().split('T')[0];
      
      if (type === 'chat') {
        setChatQueue(newQueue as SrsRecord[]);
        await STORAGE.write(APP_CONFIG.srs.storageKeys.chatSession, { date: todayStr, queue: newQueue });
      } else {
        setSessionQueue(newQueue as SrsRecord[]);
        await STORAGE.write(APP_CONFIG.srs.storageKeys.vocabSession, { date: todayStr, queue: newQueue });
      }
    } catch (e) {
      Logger.error('SRS.refreshSession failed', e, { dailyGoal, type });
      if (type === 'chat') setChatQueue([]); else setSessionQueue([]);
    } finally {
      setLoading(false);
    }
  };

  const value: SRSContextValue = {
    sessionQueue,
    chatQueue,
    loading,
    dailyGoals,
    updateGoals,
    loadQueue,
    refreshSession,
    processResult,
    timeOffset,
    getVirtualNow,
    debug_forwardTime,
    debug_setVirtualDate,
  };

  return <SRSContext.Provider value={value}>{children}</SRSContext.Provider>;
};

export const useSRS = (): SRSContextValue => {
  const ctx = useContext(SRSContext);
  if (!ctx) throw new Error('useSRS must be used within SRSProvider');
  return ctx;
};

export default SRSContext;
