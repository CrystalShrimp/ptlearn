/**
 * Audio Manager - Centralized audio playback utilities
 * Extracted from App.jsx for modular architecture
 */

import { APP_CONFIG } from '../config/appConfig';

// ==========================================
// AUDIO UTILITIES
// ==========================================

/** Normalize audio filename to ensure .mp3 extension */
export const normAudioName = (name: string | number | undefined | null): string => {
  if (!name) return '';
  const s = name.toString();
  return s.toLowerCase().endsWith('.mp3') ? s : `${s}.mp3`;
};

/** Sanitize a word/key for audio filenames: remove diacritics and unsafe chars */
export const sanitizeAudioKey = (raw: string | undefined | null): string => {
  if (!raw) return '';
  try {
    // normalize and remove diacritics
    let s = String(raw).normalize('NFD').replace(/\p{M}/gu, '');
    s = s.toLowerCase();
    // replace non-word characters with underscore, collapse multiple underscores
    s = s.replace(/[^a-z0-9]+/g, '_').replace(/_+/g, '_');
    // trim leading/trailing underscores
    s = s.replace(/^_+|_+$/g, '');
    return s;
  } catch (e) {
    return String(raw).toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  }
};

// Audio manager: Singleton for playback control
interface AudioManagerInstance {
  audio: HTMLAudioElement | null;
  playUrl: (url: string) => Promise<{ ok: boolean; url?: string; error?: any }>;
  stop: () => void;
}

export const audioManager: AudioManagerInstance = {
  audio: null,
  playUrl: (url: string) => {
    return new Promise((resolve) => {
      try {
        if (!url) return resolve({ ok: false, url });
        
        if (!audioManager.audio) audioManager.audio = new Audio();
        const a = audioManager.audio;
        
        // Interrupt previous playback
        a.pause();
        a.src = url;
        a.currentTime = 0;

        const cleanup = () => {
          a.removeEventListener('ended', onEnd);
          a.removeEventListener('error', onErr);
        };

        const onEnd = () => { cleanup(); resolve({ ok: true, url }); };
        const onErr = (ev: Event) => { cleanup(); console.warn('[audioManager] error ->', url); resolve({ ok: false, url, error: ev }); };

        a.addEventListener('ended', onEnd);
        a.addEventListener('error', onErr);
        
        const p = a.play();
        if (p && p.catch) p.catch((err) => { 
            console.warn('[audioManager] play rejected', url); 
            cleanup();
            resolve({ ok: false, error: err }); 
        });
      } catch (e) { 
        resolve({ ok: false, url, error: e }); 
      }
    });
  },
  stop: () => { try { audioManager.audio?.pause(); } catch (e) { /* ignore */ } }
};

/** Probe URL to check if it exists and is audio */
export const probeUrl = async (u: string): Promise<boolean> => {
  try {
    const res = await fetch(u, { method: 'HEAD' });
    const type = res.headers.get('content-type');
    return res.ok && !!type && type.startsWith('audio');
  } catch (e) {
    return false;
  }
};

/**
 * Unified play function for all modules
 * @param module - Module name: 'vocab', 'chat', 'meme', 'drill'
 * @param idOrName - Audio file ID or name
 * @param type - Optional type for chat: 'ask' or 'reply'
 */
export const play = async (
  module: string | undefined | null,
  idOrName: string | number | undefined | null,
  type?: string
): Promise<{ ok: boolean; error?: string }> => {
  if (!module) return { ok: false };
  
  const mod = module.toLowerCase();
  let name = '';
  
  // For vocab-like single-word audio files, we MUST sanitize the key to match generated filenames
  // e.g. "ça va" -> "audio_ca_va.mp3"
  if (['vocab', 'meme', 'drill'].includes(mod)) {
     const slug = sanitizeAudioKey(String(idOrName));
     // Prevent double prefix if slug already contains it (though sanitize replaces underscores, 
     // so audio_foo might become audio_foo if underscore preserved, or audiofoo if stripped.
     // sanitizeAudioKey preserves underscores between words.
     
     // Actually, if idOrName was "audio_visage", sanitize -> "audio_visage".
     // Then we add "audio_", making "audio_audio_visage".
     
     if (slug.startsWith('audio_')) {
         name = `${slug}.mp3`;
     } else {
         name = `audio_${slug}.mp3`;
     }
  } else {
     // For other types like chat sentences (id-based) or direct filenames
     name = normAudioName(idOrName);
  }
  
  let primaryUrl: string | null = null;

  // Construct Primary URL
  switch (mod) {
    // All general word/sound files are stored under `words` now
    case 'vocab': primaryUrl = `${APP_CONFIG.paths.audio.words}/${name}`; break;
    case 'meme': primaryUrl = `${APP_CONFIG.paths.audio.words}/${name}`; break;
    case 'drill': primaryUrl = `${APP_CONFIG.paths.audio.words}/${name}`; break;
    case 'chat': {
        // ensure id is numeric (e.g. "s4" -> "4"), default to raw id if not found
        const digits = (String(idOrName).match(/\d+/) || [String(idOrName)])[0];
        const idx = (type && type.toLowerCase() === 'reply') ? '2' : '1'; // ask -> 1, reply -> 2
        // Chat sentence audio files are stored under `sentences`
        primaryUrl = `${APP_CONFIG.paths.audio.sentences}/audio_chat_${digits}_${idx}.mp3`;
      } break;
    default: 
      if (typeof idOrName === 'string' && idOrName.startsWith('/')) primaryUrl = idOrName; 
      break;
  }

  console.log(`[play] ${mod}: ${primaryUrl}`);

  // Try primary URL only
  if (primaryUrl) {
    const exists = await probeUrl(primaryUrl);
    if (exists) return audioManager.playUrl(primaryUrl);
    return { ok: false, error: 'Not found' };
  }

  return { ok: false, error: 'No primary URL' };
};

export default {
  audioManager,
  play,
  probeUrl,
  normAudioName,
  sanitizeAudioKey
};
