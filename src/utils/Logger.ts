/* Logger service
 * - In dev: logs to console
 * - In prod: placeholder to write to file (not implemented here)
 */
const isNode = typeof process !== 'undefined' && !!process?.env;
const isDev = (() => {
  try {
    if (typeof process !== 'undefined' && process.env && process.env.NODE_ENV) return process.env.NODE_ENV !== 'production';
    // Vite-style env
    // eslint-disable-next-line no-undef
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.MODE) return import.meta.env.MODE !== 'production';
  } catch (e) {}
  return true;
})();

export const Logger = {
  info: (...args: any[]) => {
    try {
      if (isDev) console.info('[INFO]', ...args);
      // In prod we could buffer or write to filesystem
    } catch (e) {
      // swallow safely
    }
  },
  warn: (...args: any[]) => {
    try {
      if (isDev) console.warn('[WARN]', ...args);
    } catch (e) {}
  },
  error: (...args: any[]) => {
    try {
      // Ensure errors are visible in dev and always send to console.error
      console.error('[ERROR]', ...args);
      // TODO: in production, write to a persistent file/log endpoint
      // Placeholder: we keep synchronous console output only
    } catch (e) {
      try { /* best-effort fallback */ console.error('Logger fallback error', e); } catch (e2) {}
    }
  },
  debug: (...args: any[]) => {
    try { if (isDev) console.debug('[DEBUG]', ...args); } catch (e) {}
  }
};

export default Logger;
