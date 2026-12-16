import { Fragment, useEffect, useRef, useState } from 'react';
import { Bot, History, Plus, RefreshCw, Send, Sparkles, X } from 'lucide-react';
import { ChatMessage, ChatSession, UserProfile } from '../types';
import { fetchApiJson, sanitizeErrorMessage } from '../utils/api';

function cleanLatexAndArtifacts(raw: string): string {
  let text = raw.replace(/\r\n/g, '\n');

  // Unwrap \text{...} and \mathrm{...}
  for (let i = 0; i < 3; i += 1) {
    text = text.replace(/\\(?:text|mathrm|mathbf|textbf)\{([^{}]*)\}/g, '$1');
  }
  // Convert \frac{a}{b} (after unwrapping inner braces) into readable (a ÷ b)
  for (let i = 0; i < 3; i += 1) {
    text = text.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1 ÷ $2)');
  }

  return text
    .replace(/\\\[|\\\]|\\\(|\\\)|\$\$/g, '')
    .replace(/\\approx/g, '≈')
    .replace(/\\times/g, '×')
    .replace(/\\cdot/g, '·')
    .replace(/\\div/g, '÷')
    .replace(/\\geq?/g, '≥')
    .replace(/\\leq?/g, '≤')
    .replace(/\\rightarrow|\\to/g, '→')
    .replace(/\\_/g, '_')
    .replace(/\\([a-zA-Z]+)/g, '')
    .replace(/`/g, '')
    .trim();
}

function renderInlineFormatted(line: string) {
  const cleaned = line.replace(/\*\*\*/g, '');
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    // Strip stray unclosed bold markers or single markdown italics markers
    const plain = part.replace(/\*\*/g, '').replace(/(^|\s)\*([^*\n]+)\*(?=\s|$|[.,;:!?])/g, '$1$2');
    return <Fragment key={idx}>{plain}</Fragment>;
  });
}

type CoachBlock =
  | { type: 'heading'; text: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'bullet'; items: string[] }
  | { type: 'numbered'; items: Array<{ num: string; text: string }> }
  | { type: 'paragraph'; text: string };

function parseCoachBlocks(raw: string): CoachBlock[] {
  const lines = cleanLatexAndArtifacts(raw).split('\n');
  const blocks: CoachBlock[] = [];

  let i = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed || /^[-_*]{3,}$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // Markdown / Pipe table block
    if (trimmed.includes('|') && trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        tableLines.push(lines[i].trim());
        i += 1;
      }
      const parsedRows = tableLines
        .filter((l) => !/^\|?[\s:|-]+\|?$/.test(l))
        .map((l) =>
          l
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => cell.trim())
        )
        .filter((row) => row.some(Boolean));

      if (parsedRows.length >= 2) {
        blocks.push({ type: 'table', headers: parsedRows[0], rows: parsedRows.slice(1) });
      } else {
        for (const r of parsedRows) {
          blocks.push({ type: 'paragraph', text: r.join(' — ') });
        }
      }
      continue;
    }

    // Heading (# / ## / ### or standalone **Header** line)
    if (/^#{1,6}\s+/.test(trimmed)) {
      blocks.push({ type: 'heading', text: trimmed.replace(/^#{1,6}\s+/, '').replace(/\*\*/g, '') });
      i += 1;
      continue;
    }

    if (/^\*\*[^*]+\*\*:?$/.test(trimmed) && trimmed.length <= 72) {
      blocks.push({ type: 'heading', text: trimmed.replace(/\*\*/g, '').replace(/:$/, '') });
      i += 1;
      continue;
    }

    // Bullet list
    if (/^([•*-])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^([•*-])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^([•*-])\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'bullet', items });
      continue;
    }

    // Numbered list
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: Array<{ num: string; text: string }> = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const lineText = lines[i].trim();
        const m = lineText.match(/^(\d+)[.)]\s+(.*)$/);
        if (m) {
          items.push({ num: m[1], text: m[2] });
        }
        i += 1;
      }
      blocks.push({ type: 'numbered', items });
      continue;
    }

    // Standard paragraph lines grouped until break or block marker
    const paraLines: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^#{1,6}\s+/.test(next) ||
        /^[-_*]{3,}$/.test(next) ||
        (next.includes('|') && next.startsWith('|')) ||
        /^([•*-])\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        (/^\*\*[^*]+\*\*:?$/.test(next) && next.length <= 72)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

function CoachMessageContent({ content }: { content: string }) {
  const blocks = parseCoachBlocks(content);
  return (
    <div className="space-y-2.5 text-[13px] sm:text-sm leading-relaxed text-slate-700">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          return (
            <div
              key={idx}
              className={`flex items-center gap-2 text-xs sm:text-[13px] font-bold text-slate-900 ${
                idx > 0 ? 'pt-2 border-t border-slate-200/70' : ''
              }`}
            >
              <span className="w-1.5 h-3.5 rounded-full bg-blue-600 shrink-0" />
              <span>{block.text}</span>
            </div>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="inset-surface rounded-2xl overflow-hidden my-1">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-white/60 border-b border-slate-200/70">
                    {block.headers.map((h, hi) => (
                      <th key={hi} className="px-3 py-2 font-bold text-slate-800">
                        {renderInlineFormatted(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, ri) => (
                    <tr key={ri} className="border-b border-slate-200/50 last:border-b-0">
                      {row.map((cell, ci) => (
                        <td
                          key={ci}
                          className={`px-3 py-1.5 ${
                            ci === 0 ? 'font-medium text-slate-600' : 'font-semibold text-slate-900 font-mono-num'
                          }`}
                        >
                          {renderInlineFormatted(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'bullet') {
          return (
            <ul key={idx} className="space-y-1.5">
              {block.items.map((item, ii) => (
                <li key={ii} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-2 shrink-0" />
                  <span className="flex-1">{renderInlineFormatted(item)}</span>
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'numbered') {
          return (
            <ol key={idx} className="space-y-1.5">
              {block.items.map((item, ii) => (
                <li key={ii} className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-mono-num text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {item.num}
                  </span>
                  <span className="flex-1">{renderInlineFormatted(item.text)}</span>
                </li>
              ))}
            </ol>
          );
        }

        return <p key={idx}>{renderInlineFormatted(block.text)}</p>;
      })}
    </div>
  );
}

interface AiNutritionCoachProps {
  profile: UserProfile;
  userScope: string;
}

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

export function AiNutritionCoach({ profile, userScope }: AiNutritionCoachProps) {
  const storageKey = `nutripulse_${userScope}_chat_sessions`;
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatSession[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((session) => ({
            ...session,
            messages: Array.isArray(session.messages)
              ? session.messages.map((m) =>
                  m.status === 'error'
                    ? { ...m, content: sanitizeErrorMessage(m.content) }
                    : m
                )
              : []
          }));
        }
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
  const sendingRef = useRef(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(sessions.slice(0, 20)));
    } catch {
      // Ignore storage quota overflow in chat logs
    }
  }, [sessions, storageKey]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length]);

  const sendMessage = async (text: string, retryMessageId?: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendingRef.current || isSending || !activeSession) return;

    const sessionId = activeSession.id;
    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
        s.id === sessionId
          ? { ...s, title: updatedTitle, updatedAt: now, messages: baseMessages }
          : s
      )
    );

    if (!retryMessageId) setInput('');
    sendingRef.current = true;
    setIsSending(true);

    try {
      const apiMessages = baseMessages
        .filter((m) => m.status !== 'error')
        .map((m) => ({ role: m.role, content: m.content }));

      const data = await fetchApiJson<{ reply: string; timestamp?: string }>(
        '/api/chat',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: apiMessages,
            profile,
            conversationId: sessionId
          })
        },
        30_000
      );

      if (!data.reply || !data.reply.trim()) {
        throw new Error('AI Coach returned an empty reply. Please tap Retry.');
      }

      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: data.reply.trim(),
        timestamp: data.timestamp || new Date().toISOString(),
        status: 'success'
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId
            ? { ...s, updatedAt: assistantMsg.timestamp, messages: [...baseMessages, assistantMsg] }
            : s
        )
      );
    } catch (err) {
      const cleanMessage = sanitizeErrorMessage(
        err instanceof Error ? err.message : '',
        'Unable to reach AI Coach right now. Please tap Retry.'
      );
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: cleanMessage,
        timestamp: new Date().toISOString(),
        status: 'error'
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === sessionId ? { ...s, messages: [...baseMessages, errMsg] } : s
        )
      );
    } finally {
      sendingRef.current = false;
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
    <div className="glass-card rounded-[24px] sm:rounded-[28px] overflow-hidden flex flex-col h-[calc(100dvh-10.5rem)] md:h-[74vh] min-h-[300px] sm:min-h-[440px] relative">
      {/* Compact Top Bar */}
      <div className="px-4 sm:px-5 py-3 border-b border-white/80 flex items-center justify-between gap-2 bg-[#ebf0f7]/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setDrawerOpen((o) => !o)}
            className="w-9 h-9 rounded-full neu-btn-soft inline-flex items-center justify-center text-slate-600 shrink-0"
            aria-label="Open session history"
            title={`History (${sessions.length})`}
          >
            <History className="w-4 h-4 text-blue-600" />
          </button>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 truncate">
              AI Nutrition Coach
              <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              Context: {profile.targetCalories} kcal · {profile.dietaryPreference.replace('_', ' ')}
            </div>
          </div>
        </div>

        <button
          onClick={handleFreshStart}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full neu-btn-soft text-xs font-semibold text-slate-700 shrink-0"
        >
          <Plus className="w-3.5 h-3.5 text-blue-600" />
          <span>Fresh Start</span>
        </button>
      </div>

      {/* Session Drawer */}
      {drawerOpen && (
        <div className="absolute top-16 left-4 right-4 sm:right-auto sm:w-72 z-30 max-h-80 overflow-y-auto glass-card rounded-2xl p-3">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-xs font-semibold text-slate-600">Chat Sessions ({sessions.length})</span>
            <button onClick={() => setDrawerOpen(false)} className="text-slate-400 hover:text-slate-700">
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
                className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all ${
                  s.id === activeSession?.id
                    ? 'neu-btn-primary text-white'
                    : 'inset-surface text-slate-700 hover:text-slate-900'
                }`}
              >
                <div className="font-semibold truncate">{s.title}</div>
                <div className={`text-[10px] mt-0.5 ${s.id === activeSession?.id ? 'text-blue-100' : 'text-slate-500'}`}>
                  {s.messages.length} messages
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#e8eef6]/75">
        {activeSession?.messages.map((msg) => {
          const isUser = msg.role === 'user';
          const isError = msg.status === 'error';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[90%] sm:max-w-[82%] rounded-[22px] p-3.5 sm:p-4 text-sm leading-relaxed ${
                  isUser
                    ? 'neu-btn-primary text-white whitespace-pre-wrap'
                    : isError
                      ? 'bg-rose-50 border border-rose-200 text-rose-700'
                      : 'glass-card text-slate-800 space-y-2.5'
                }`}
              >
                {!isUser && !isError && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                    <Bot className="w-4 h-4" />
                    <span>NutriPulse Coach</span>
                  </div>
                )}
                {isUser || isError ? (
                  <div>{msg.content}</div>
                ) : (
                  <CoachMessageContent content={msg.content} />
                )}
                {isError && (
                  <button
                    onClick={() => retryLastUserMessage(msg.id)}
                    disabled={isSending}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 hover:bg-rose-200 disabled:opacity-50 text-xs font-semibold text-rose-700"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {activeSession && activeSession.messages.length <= 1 && !isSending && (
          <div className="flex flex-wrap gap-2 pt-1">
            {[
              '15-min high-protein dinner idea',
              'Healthy pre-workout snack',
              'Optimize my macros for fat loss'
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="neu-btn-soft rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className="glass-card rounded-2xl px-4 py-3 text-xs font-medium text-blue-600">
              Thinking with your nutrition profile...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3 border-t border-white/80 bg-[#ebf0f7]/80"
      >
        <div className="glass-card rounded-full p-1.5 pl-4 flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about macros, swaps, or workouts..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Send message"
            className="w-10 h-10 rounded-full neu-btn-primary inline-flex items-center justify-center disabled:opacity-40 transition-all shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
