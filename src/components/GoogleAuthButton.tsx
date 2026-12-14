import { LogIn, LogOut } from 'lucide-react';
import type { AuthUser } from '../utils/auth';

interface GoogleAuthButtonProps {
  user: AuthUser | null;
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
            className="w-8 h-8 rounded-full border-2 border-white shadow-sm"
          />
        ) : (
          <div className="w-8 h-8 rounded-full neu-btn-primary flex items-center justify-center text-xs font-bold">
            {(user.displayName || user.email || 'U')[0].toUpperCase()}
          </div>
        )}
        <button
          onClick={onSignOut}
          title="Sign out"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-medium transition-all"
        >
          <LogOut className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden lg:inline">Sign Out</span>
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={onOpenLogin}
      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full neu-btn-soft text-xs font-semibold transition-all"
      title="Sign in or switch account"
    >
      <LogIn className="w-3.5 h-3.5 text-blue-600" />
      <span className="hidden sm:inline">Sign In</span>
    </button>
  );
}
