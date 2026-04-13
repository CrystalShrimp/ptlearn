import { Preferences } from '@capacitor/preferences';
import { Logger } from '../utils/Logger';

// Simplistic Storage Adapter valid for BOTH Web and Native.
// Uses @capacitor/preferences which maps to:
// - localStorage on Web
// - SharedPreferences on Android
// - UserDefaults on iOS
//
// This avoids all Filesystem path/permission issues on Android.

export interface IStorage {
  read(key: string): Promise<any | null>;
  write(key: string, value: any): Promise<boolean>;
}

export class PreferencesStorage implements IStorage {
  async read(key: string): Promise<any | null> {
    try {
      const { value } = await Preferences.get({ key });
      if (!value) return null;
      try {
        return JSON.parse(value);
      } catch (e) {
        return value;
      }
    } catch (e) {
      Logger.error('PreferencesStorage.read error', e, { key });
      return null;
    }
  }

  async write(key: string, value: any): Promise<boolean> {
    try {
      const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
      await Preferences.set({ key, value: stringValue });
      return true;
    } catch (e) {
      Logger.error('PreferencesStorage.write error', e, { key });
      return false;
    }
  }
}

// Factory: Always return PreferencesStorage
// We no longer need to distinguish between Web/Native for storage strategy
// because Preferences handles abstraction perfectly for our data size (<5MB).
export function createStorageAdapter(): IStorage {
  return new PreferencesStorage();
}
