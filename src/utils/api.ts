const API_BASE_STORAGE_KEY = 'nutripulse_api_base';

export function isNativeApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return true;
  return (
    window.location.protocol === 'capacitor:' ||
    (window.location.hostname === 'localhost' && window.location.port === '')
  );
}

const DEFAULT_NATIVE_API_BASE =
  (
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ?.VITE_API_BASE_URL
  )
    ?.trim()
    .replace(/\/+$/, '') || 'https://nurpluse.vercel.app';

export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  const override = localStorage.getItem(API_BASE_STORAGE_KEY)?.trim().replace(/\/+$/, '');
  if (override) return override;
  if (isNativeApp()) {
    return DEFAULT_NATIVE_API_BASE;
  }
  return '';
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}

export function sanitizeErrorMessage(raw: string, fallback = 'Request failed. Please tap Retry.'): string {
  const text = (raw || '').trim();
  if (!text) return fallback;

  if (/failed to fetch|networkerror|load failed|network request failed/i.test(text)) {
    return 'Unable to connect to the NutriPulse AI server. Check your internet connection and tap Retry.';
  }

  if (text.includes('<!DOCTYPE') || text.includes('<html') || text.includes('<pre>')) {
    return fallback;
  }

  if (text.includes('@type') || text.includes('googleapis.com') || text.includes('PERMISSION_DENIED')) {
    return 'AI provider configuration mismatch on the server. Please tap Retry.';
  }

  if (text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } | string; message?: string };
      const inner =
        typeof parsed?.error === 'string'
          ? parsed.error
          : parsed?.error?.message || parsed?.message || '';
      if (inner && inner.length <= 200 && !inner.includes('http')) {
        return inner;
      }
      return fallback;
    } catch {
      return fallback;
    }
  }

  if (text.length > 220 || text.includes('http://') || text.includes('https://')) {
    return fallback;
  }

  return text;
}

export async function fetchApiJson<T>(
  path: string,
  init: RequestInit = {},
  timeoutMs = 30_000
): Promise<T> {
  const controller = new AbortController();
  const externalSignal = init.signal;
  const onExternalAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(apiUrl(path), {
      ...init,
      signal: controller.signal
    });

    const rawText = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
    } catch {
      parsed = null;
    }

    if (!res.ok) {
      const serverErr =
        parsed && typeof parsed.error === 'string'
          ? parsed.error
          : rawText || `Server error (${res.status})`;
      throw new Error(sanitizeErrorMessage(serverErr, `AI service error (${res.status}). Please tap Retry.`));
    }

    if (!parsed) {
      throw new Error('Server returned an unexpected response format. Please tap Retry.');
    }

    return parsed as T;
  } catch (err) {
    if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw err;
      }
      throw new Error('AI request timed out. Please tap Retry.');
    }
    const msg = err instanceof Error ? err.message : '';
    throw new Error(sanitizeErrorMessage(msg));
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
