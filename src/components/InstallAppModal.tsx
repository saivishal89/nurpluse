import { Download, Smartphone, X } from 'lucide-react';

interface InstallAppModalProps {
  canNativeInstall: boolean;
  onNativeInstall: () => Promise<boolean>;
  onClose: () => void;
}

export function InstallAppModal({
  canNativeInstall,
  onNativeInstall,
  onClose
}: InstallAppModalProps) {
  const handleInstall = async () => {
    const ok = await onNativeInstall();
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-[28px] w-full max-w-md p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-blue-600" />
            Install NutriPulse AI
          </h2>
          <button onClick={onClose} className="p-2 rounded-full neu-btn-soft text-slate-500 hover:text-slate-800">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          Install NutriPulse AI as a standalone Progressive Web App for offline food logging, fast launch, and home-screen access.
        </p>

        {canNativeInstall && (
          <button
            onClick={handleInstall}
            className="w-full py-2.5 rounded-full neu-btn-primary text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Install Now
          </button>
        )}

        <div className="inset-surface rounded-2xl p-4 space-y-2 text-xs text-slate-600">
          <div className="font-bold text-slate-800">Manual Install / Android APK</div>
          <p>• <strong>Android Chrome:</strong> Menu (⋮) → <em>Add to Home screen / Install app</em>.</p>
          <p>• <strong>iOS Safari:</strong> Share button → <em>Add to Home Screen</em>.</p>
          <p>• <strong>Android TWA / APK:</strong> Deploy to HTTPS and package via PWABuilder or Bubblewrap using <code>/manifest.webmanifest</code>.</p>
        </div>
      </div>
    </div>
  );
}
