import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

export type LearningItem = {
  id: string;
  main?: {
    pt: string;
    en: string;
    audio: string;
    gender?: string;
    plural?: {
      text: string;
      audio: string;
      is_irregular: boolean;
    };
    [k: string]: any;
  };
  subCore?: Record<string, any>;
  attributes?: any[];
  distractors?: string[];
  feedback?: {
    error_tag?: string;
    hint_text?: string;
    explanation?: string;
  };
  lastDate?: string;
  theme?: string;
  level?: number;
  [k: string]: any;
};

export type LogFilename = 'vocab_log.json' | 'grammar_log.json';

class LogManager {
  private static instance: LogManager | null = null;
  private initialized = false;

  private constructor() {}

  static getInstance() {
    if (!LogManager.instance) LogManager.instance = new LogManager();
    return LogManager.instance;
  }

  /**
   * Ensure both log files exist in Directory.Documents. If missing, fetch default from app assets and write.
   */
  async init(): Promise<void> {
    if (this.initialized) return;
    const filenames: LogFilename[] = ['vocab_log.json', 'grammar_log.json'];

    for (const fn of filenames) {
      try {
        // Check if file exists
        await Filesystem.stat({ path: fn, directory: Directory.Documents });
        // exists -> nothing to do
      } catch (e) {
        // missing -> try to fetch default from assets and write to Documents
        try {
          const defaultJson = await this.fetchDefaultJson(fn);
          const serialized = typeof defaultJson === 'string' ? defaultJson : JSON.stringify(defaultJson);
          await Filesystem.writeFile({
            path: fn,
            data: serialized,
            directory: Directory.Documents,
            encoding: Encoding.UTF8,
          });
        } catch (inner) {
          // As a last resort write an empty array
          await Filesystem.writeFile({
            path: fn,
            data: '[]',
            directory: Directory.Documents,
            encoding: Encoding.UTF8,
          });
        }
      }
    }

    this.initialized = true;
  }

  /**
   * Read the JSON array from Documents and return parsed array.
   * If any error occurs, returns an empty array.
   */
  async readLog(filename: LogFilename): Promise<LearningItem[]> {
    try {
      const res = await Filesystem.readFile({ path: filename, directory: Directory.Documents, encoding: Encoding.UTF8 });
      if (!res || !res.data) return [];
      try {
        const raw = typeof res.data === 'string' ? res.data : String(res.data);
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        // If data isn't valid JSON, fall back to empty
        return [];
      }
    } catch (e) {
      // File missing or unreadable
      return [];
    }
  }

  /**
   * Overwrite the log file in Documents. Uses compact JSON (no extra spaces) for space efficiency.
   */
  async saveLog(filename: LogFilename, data: LearningItem[]): Promise<void> {
    const serialized = JSON.stringify(data); // compact
    await Filesystem.writeFile({ path: filename, data: serialized, directory: Directory.Documents, encoding: Encoding.UTF8 });
  }

  /**
   * Try to fetch a default JSON from public assets. We try a couple of common paths.
   */
  private async fetchDefaultJson(filename: string): Promise<any> {
    const candidates = [
      `/assets/init/${filename}`,
      `/assets/inits/${filename}`,
      `/init/${filename}`,
      `/assets/${filename}`,
    ];

    for (const url of candidates) {
      try {
        // Use global fetch (works in browser / capacitor webview)
        const resp = await fetch(url);
        if (!resp.ok) continue;
        const text = await resp.text();
        try {
          return JSON.parse(text);
        } catch (e) {
          // return raw text if not JSON
          return text;
        }
      } catch (e) {
        // try next
        continue;
      }
    }

    throw new Error('No default asset found for ' + filename);
  }
}

export default LogManager.getInstance();
