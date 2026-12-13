import { useEffect, useRef, useState } from 'react';
import { Bot, History, Plus, RefreshCw, Send, Sparkles, X } from 'lucide-react';
import { ChatMessage, ChatSession, UserProfile } from '../types';

interface AiNutritionCoachProps {
  profile: UserProfile;
}

const CHAT_SESSIONS_KEY = 'nutripulse_chat_sessions';

function createFreshSession(profile: UserProfile): ChatSession {
  const now = new Date().toISOString();
  return {
    id: `chat-${Date.now()}`,
    title: 'Fresh Coaching Session',
    createdAt: now,
    updatedAt: now,
    messages: [
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: `Hi ${profile.name}! I'm your NutriPulse AI Coach. Your targets are set to ${profile.targetCalories} kcal (${profile.proteinGrams}g P / ${profile.carbsGrams}g C / ${profile.fatGrams}g F) for your ${profile.goal.replace('_', ' ')} goal. What would you like to plan or optimize today?`,
        timestamp: now,
        status: 'success'
      }
    ]
  };
}

export function AiNutritionCoach({ profile }: AiNutritionCoachProps) {
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_SESSIONS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return [createFreshSession(profile)];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0]?.id || '');
  const [input, setInput] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  useEffect(() => {
    localStorage.setItem(CHAT_SESSIONS_KEY, JSON.stringify(sessions.slice(0, 20)));
  }, [sessions]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length]);

  const sendMessage = async (text: string, retryMessageId?: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending || !activeSession) return;

    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
      status: 'success'
    };

    const baseMessages = retryMessageId
      ? activeSession.messages.filter((m) => m.id !== retryMessageId)
      : [...activeSession.messages, userMsg];

    const updatedTitle =
      activeSession.messages.length <= 1 ? trimmed.slice(0, 36) : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: updatedTitle, updatedAt: now, messages: baseMessages }
          : s
      )
    );

    if (!retryMessageId) setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: baseMessages.map((m) => ({ role: m.role, content: m.content })),
          profile,
          conversationId: activeSession.id
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Server error (${res.status})`);
      }

      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        timestamp: data.timestamp || new Date().toISOString(),
        status: 'success'
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, updatedAt: assistantMsg.timestamp, messages: [...baseMessages, assistantMsg] }
            : s
        )
      );
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: err instanceof Error ? err.message : 'Unable to reach AI Coach.',
        timestamp: new Date().toISOString(),
        status: 'error'
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id ? { ...s, messages: [...baseMessages, errMsg] } : s
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleFreshStart = () => {
    const fresh = createFreshSession(profile);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setDrawerOpen(false);
  };

  const retryLastUserMessage = (errorMsgId: string) => {
    if (!activeSession) return;
    const lastUser = [...activeSession.messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      sendMessage(lastUser.content, errorMsgId);
    }
  };

  return (
    <div className="glass-card rounded-2xl overflow-hidden flex flex-col h-[72vh] min-h-[520px] relative">
      {/* Top Bar */}
      <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 bg-[#121620]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#4edea3]/15 border border-[#4edea3]/30 flex items-center justify-center">
            <Bot className="w-4 h-4 text-[#4edea3]" />
          </div>
          <div>
            <div className="text-sm font-bold text-white flex items-center gap-1.5">
              AI Nutrition Coach
              <Sparkles className="w-3.5 h-3.5 text-[#4edea3]" />
            </div>
            <div className="text-[11px] text-slate-400">
              Context-aware · {profile.targetCalories} kcal · {profile.dietaryPreference.replace('_', ' ')}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setDrawerOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-slate-200 transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            History ({sessions.length})
          </button>
          <button
            onClick={handleFreshStart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#4edea3]/15 hover:bg-[#4edea3]/25 border border-[#4edea3]/30 text-xs font-medium text-[#4edea3] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Fresh Start
          </button>
        </div>
      </div>

      {/* Session Drawer */}
      {drawerOpen && (
        <div className="absolute top-14 right-4 z-30 w-72 max-h-80 overflow-y-auto glass-card rounded-2xl p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-semibold text-slate-300">Chat Sessions</span>
            <button onClick={() => setDrawerOpen(false)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveSessionId(s.id);
                  setDrawerOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                  s.id === activeSession?.id
                    ? 'bg-[#4edea3]/15 text-[#4edea3] border border-[#4edea3]/30'
                    : 'bg-[#0a0e17] text-slate-300 hover:bg-white/5'
                }`}
              >
                <div className="font-medium truncate">{s.title}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  {s.messages.length} messages
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#0a0e17]">
        {activeSession?.messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isError = msg.status === 'error';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-[#ff5708] text-white'
                    : isError
                      ? 'bg-rose-950/70 border border-rose-500/40 text-rose-200'
                      : 'bg-[#121620] border border-white/10 text-slate-200'
                }`}
              >
                <div>{msg.content}</div>
                {isError && (
                  <button
                    onClick={() => retryLastUserMessage(msg.id)}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-medium text-rose-100"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {isSending && (
          <div className="flex justify-start">
            <div className="bg-[#121620] border border-white/10 rounded-2xl px-4 py-3 text-xs text-[#4edea3]">
              Thinking with your nutrition profile...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3.5 border-t border-white/10 bg-[#121620] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for high-protein meal swaps, macro adjustments, or pre-workout fuel..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-[#0a0e17] border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#4edea3]/50"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="p-2.5 rounded-xl bg-[#4edea3] text-[#090d16] font-semibold disabled:opacity-40 hover:opacity-90 transition-opacity"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
