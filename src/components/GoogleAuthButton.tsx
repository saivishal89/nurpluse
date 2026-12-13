import { useEffect, useState } from 'react';
import { LogIn, LogOut, User as UserIcon } from 'lucide-react';
import type { User } from 'firebase/auth';
import { isFirebaseConfigured, signInWithGoogle, signOutGoogle, subscribeAuthState } from '../utils/auth';

export function GoogleAuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const configured = isFirebaseConfigured();

  useEffect(() => {
    const unsub = subscribeAuthState(setUser);
    return unsub;
  }, []);

  const handleSignIn = async () => {
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    }
  };

  if (!configured) {
    return (
      <span
        title="Configure firebase-applet-config.json to enable Google Sign-In"
        className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-400"
      >
        <UserIcon className="w-3.5 h-3.5" />
        Local Mode
      </span>
    );
  }

  if (user) {
    return (
      <div className="flex items-center gap-2">
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'Account'}
            className="w-7 h-7 rounded-full border border-white/20"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-[#4edea3]/20 text-[#4edea3] flex items-center justify-center text-xs font-bold">
            {(user.displayName || 'U')[0]}
          </div>
        )}
        <button
          onClick={() => signOutGoogle()}
          title="Sign out"
          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={handleSignIn}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-200 transition-colors"
      >
        <LogIn className="w-3.5 h-3.5 text-[#4edea3]" />
        <span className="hidden sm:inline">Sign In</span>
      </button>
      {error && (
        <div className="absolute right-0 mt-2 w-60 p-2 rounded-lg bg-rose-950/90 border border-rose-500/40 text-[11px] text-rose-200 z-50">
          {error}
        </div>
      )}
    </div>
  );
}
