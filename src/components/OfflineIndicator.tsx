import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div className="no-print bg-rose-50 border-b border-rose-200 text-rose-700 px-4 py-1.5 text-xs flex items-center justify-center gap-2">
      <WifiOff className="w-3.5 h-3.5 text-rose-500" />
      <span>Offline mode active — local logs & database work normally; AI features require connection.</span>
    </div>
  );
}
