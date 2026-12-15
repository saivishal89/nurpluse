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

export function getApiBaseUrl(): string {
  if (typeof window === 'undefined') return '';
  const override = localStorage.getItem(API_BASE_STORAGE_KEY)?.trim().replace(/\/+$/, '');
  if (override) return override;
  if (isNativeApp()) {
    return 'http://127.0.0.1:3000';
  }
  return '';
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalized}`;
}
