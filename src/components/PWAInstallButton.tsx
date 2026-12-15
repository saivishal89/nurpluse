import { Download, Smartphone } from 'lucide-react';
import { isNativeApp } from '../utils/api';

interface PWAInstallButtonProps {
  isInstalled: boolean;
  onOpenInstallModal: () => void;
}

export function PWAInstallButton({ isInstalled, onOpenInstallModal }: PWAInstallButtonProps) {
  if (isInstalled || isNativeApp()) return null;

  return (
    <button
      onClick={onOpenInstallModal}
      className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-blue-600 transition-all"
      title="Install NutriPulse AI App"
    >
      <Smartphone className="w-3.5 h-3.5 text-blue-600" />
      <span className="hidden md:inline">Install App</span>
      <Download className="w-3 h-3 md:hidden" />
    </button>
  );
}
