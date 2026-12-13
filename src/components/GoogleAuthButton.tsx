import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';

interface GoogleAuthButtonProps {
  user: User | null;
  onOpenLogin: () => void;
  onSignOut: () => void;
}

export function GoogleAuthButton({ user, onOpenLogin, onSignOut }: GoogleAuthButtonProps) {
  if (user) {
    return (
      <div className="flex items-center gap-2">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || user.email || 'Account'}
            className="w-7 h-7 rounded-full border border-white/20"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-[#4edea3]/20 text-[#4edea3] flex items-center justify-center text-xs font-bold">
            {(user.displayName || user.email || 'U')[0].toUpperCase()}
          </div>
        )}
        <button
          onClick={onSignOut}
          title="Sign out"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Sign Out</span>
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onOpenLogin}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors"
      title="Sign in or switch account"
    >
      <LogIn className="w-3.5 h-3.5 text-[#4edea3]" />
      <span className="hidden sm:inline">Sign In</span>
    </button>
  );
}
