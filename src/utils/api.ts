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
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') ||
  'https://nurpluse.vercel.app';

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
