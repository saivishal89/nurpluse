import { Download, Smartphone } from 'lucide-react';

interface PWAInstallButtonProps {
  isInstalled: boolean;
  onOpenInstallModal: () => void;
}

export function PWAInstallButton({ isInstalled, onOpenInstallModal }: PWAInstallButtonProps) {
  if (isInstalled) return null;

  return (
    <button
      onClick={onOpenInstallModal}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-blue-600 transition-all"
      title="Install NutriPulse AI App"
    >
      <Smartphone className="w-3.5 h-3.5 text-blue-600" />
      <span className="hidden md:inline">Install App</span>
      <Download className="w-3 h-3 md:hidden" />
    </button>
  );
}
