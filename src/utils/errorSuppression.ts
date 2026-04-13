/**
 * Error Suppression - Global error filters for noisy browser extension errors
 * Extracted from App.jsx for modular architecture
 * 
 * This module suppresses common extension messaging errors (e.g. Zotero) and
 * malformed SVG path errors from third-party libraries that clutter the console.
 */

/**
 * Install global error suppression handlers.
 * Call this once at app startup (e.g., in main.jsx or App.jsx).
 */
export function installErrorSuppression(): void {
  // Suppress noisy extension messaging errors (e.g. Zotero "Could not establish connection")
  // These originate from browser extensions trying to talk to their background scripts and
  // are not caused by this app. We catch and convert them to warnings to avoid unhandled
  // promise rejections from cluttering the console during development.
  try {
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('unhandledrejection', (ev: PromiseRejectionEvent) => {
        try {
          const reason = ev && ev.reason;
          const msg = reason && (reason.message || (typeof reason === 'string' ? reason : ''));
          if (msg && msg.includes('Could not establish connection')) {
            // prevent the default uncaught rejection logging
            if (ev.preventDefault) ev.preventDefault();
            console.warn('Suppressed extension messaging error:', msg);
          }
        } catch (e) {
          /* ignore */
        }
      });
    }
  } catch (e) {
    // best-effort only
  }

  // Additional global error filtering: silently ignore noisy extension errors
  try {
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('error', (ev: ErrorEvent) => {
        try {
          const msg = ev && ev.message ? String(ev.message) : '';
          const src = ev && ev.filename ? String(ev.filename) : '';
          // Filter common extension/connectivity noise
          if (msg.includes('Could not establish connection') || msg.includes('Receiving end does not exist') || src.startsWith('chrome-extension://')) {
            if (ev.preventDefault) ev.preventDefault();
            // Make quieter in console but still note once for diagnostics
            console.warn('Suppressed noisy extension error:', msg || src);
            return true;
          }
          // Also filter malformed SVG path errors coming from third-party libraries which are noisy
          if (msg.includes('<path> attribute d: Expected number')) {
            if (ev.preventDefault) ev.preventDefault();
            console.warn('Suppressed malformed SVG path error (third-party):', msg);
            return true;
          }
        } catch (e) {
          /* ignore */
        }
      }, true);
    }
  } catch (e) {
    /* best-effort only */
  }
}

// Auto-install on module import for convenience
installErrorSuppression();

export default { installErrorSuppression };
