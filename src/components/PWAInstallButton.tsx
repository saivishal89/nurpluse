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
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#ff5708]/15 hover:bg-[#ff5708]/25 border border-[#ff5708]/35 text-xs font-medium text-[#ff884d] transition-colors"
      title="Install NutriPulse AI App"
    >
      <Smartphone className="w-3.5 h-3.5" />
      <span className="hidden md:inline">Install App</span>
      <Download className="w-3 h-3 md:hidden" />
    </button>
  );
}
