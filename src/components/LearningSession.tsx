import React, { useEffect, useRef, useState } from 'react';
import LogManager, { LearningItem, LogFilename } from '../utils/LogManager';
import { App as CapacitorApp } from '@capacitor/app';

type Props = {
  filename: LogFilename;
  onExit?: () => void; // navigation callback
};

/**
 * LearningSession
 * - Loads log into React state on mount (via LogManager)
 * - Tracks hasUnsavedChanges and uses refs to ensure the Android backButton listener sees latest state
 * - Implements saveAndExit(): if there are unsaved changes, writes via LogManager.saveLog()
 *
 * Save-on-Exit pattern rationale:
 * - To minimize filesystem I/O, we only persist to disk when the user exits the learning session (or when explicitly requested),
 *   while keeping frequent updates in memory (React state).
 * - The Android hardware back button listener needs to access the latest in-memory state; using `useRef` prevents stale closure bugs
 *   that occur when event listeners capture old state values.
 */
const LearningSession: React.FC<Props> = ({ filename, onExit }) => {
  const [items, setItems] = useState<LearningItem[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Refs to hold the latest values for use inside event listeners
  const itemsRef = useRef<LearningItem[]>(items);
  const dirtyRef = useRef<boolean>(hasUnsavedChanges);

  // Keep refs in sync whenever state changes
  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { dirtyRef.current = hasUnsavedChanges; }, [hasUnsavedChanges]);

  // Load data on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await LogManager.init();
        const data = await LogManager.readLog(filename);
        if (!mounted) return;
        setItems(data);
        setHasUnsavedChanges(false);
      } catch (e) {
        console.error('Failed to load learning data', e);
      }
    })();

    return () => { mounted = false; };
  }, [filename]);

  // Save & exit function used both by UI and back button handler
  const saveAndExit = async () => {
    try {
      if (dirtyRef.current) {
        // write latest items to disk
        await LogManager.saveLog(filename, itemsRef.current);
        // mark saved
        setHasUnsavedChanges(false);
      }
    } catch (e) {
      console.error('Failed to save learning log on exit', e);
    } finally {
      if (onExit) onExit();
    }
  };

  // Android hardware back button handler: must use refs to access latest state
  useEffect(() => {
    let listener: any = null;
    const handler = async () => {
      // Ensure latest values via refs
      if (dirtyRef.current) {
        await LogManager.saveLog(filename, itemsRef.current);
        setHasUnsavedChanges(false);
      }
      if (onExit) onExit();
    };

    // addListener returns an object with remove() in Capacitor
    try {
      // @ts-ignore - Capacitor typing may vary; addListener exists at runtime
      listener = CapacitorApp.addListener('backButton', handler);
    } catch (e) {
      console.warn('Capacitor App.addListener not available', e);
    }

    return () => {
      try { if (listener && typeof listener.remove === 'function') listener.remove(); }
      catch (e) { /* ignore */ }
    };
  }, [filename, onExit]);

  // Example interaction: mark a unit as mastered (updates in-memory only, sets dirty flag)
  const markMastered = (id: string) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, level: 6, lastDate: new Date().toISOString().split('T')[0] } : it));
    setHasUnsavedChanges(true);
  };

  // Minimal UI skeleton; real app will replace with full session UI
  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold">Learning Session</h2>
        <div className="flex items-center gap-2">
          <button onClick={saveAndExit} className="px-3 py-1 rounded bg-indigo-600 text-white">Save & Exit</button>
        </div>
      </div>

      <div className="space-y-2">
        {items.length === 0 && <div className="text-sm text-gray-500">No items loaded.</div>}
        {items.map(it => (
          <div key={it.id} className="p-3 border rounded flex items-center justify-between">
            <div>
              <div className="font-bold">{it.main?.pt || it.id}</div>
              <div className="text-xs text-gray-500">Level: {it.level ?? 0}</div>
            </div>
            <div>
              <button onClick={() => markMastered(it.id)} className="px-2 py-1 bg-green-500 text-white rounded">Mark Mastered</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 text-xs text-gray-500">Unsaved changes: {hasUnsavedChanges ? 'Yes' : 'No'}</div>
    </div>
  );
};

export default LearningSession;
