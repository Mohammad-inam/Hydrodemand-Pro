import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  X,
  Trash2,
  Globe,
  Zap,
  Brain,
  Sparkles,
  ExternalLink,
  AlertCircle,
  Loader2
} from 'lucide-react';

export type ChatTaskMode = 'fast' | 'general' | 'deep' | 'search';

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  modelUsed?: string;
  taskMode?: ChatTaskMode;
  sources?: GroundingSource[];
}

interface GeminiChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onClearHistory: () => void;
  projectContextSummary: string;
}

const MODE_OPTIONS: {
  id: ChatTaskMode;
  label: string;
  modelHint: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'general', label: 'General', modelHint: 'gemini-4-hydrogen', icon: Sparkles },
  { id: 'search', label: 'Web Search', modelHint: 'gemini-4-hydrogen + Search', icon: Globe },
  { id: 'deep', label: 'Deep Analysis', modelHint: 'gemini-4-hydrogen (High)', icon: Brain },
  { id: 'fast', label: 'Fast', modelHint: 'gemini-3.1-flash-lite', icon: Zap }
];

const STARTER_PROMPTS: { label: string; prompt: string; mode: ChatTaskMode }[] = [
  {
    label: 'Review Hayatabad survey forecast & hydraulics',
    prompt:
      'Review our active Hayatabad, Peshawar population forecast, total daily demand (MLD), treatment/chlorination capacity, deep tube-well pump duty (TDH/kW), and main pipe velocity. Highlight any optimization or sizing risks.',
    mode: 'deep'
  },
  {
    label: 'Search Hayatabad Peshawar water & census data',
    prompt:
      'Search for the latest Hayatabad, Peshawar demographic (UC-55 & UC-56), PDA tube-well supply capacity, and Hayatabad Industrial Estate water demand benchmarks and compare with our survey.',
    mode: 'search'
  },
  {
    label: 'Quick peak factor & tube-well formula check',
    prompt:
      'Summarize the standard monthly, daily, and hourly peak factors plus Kuichling fire demand and Hazen-Williams head loss formulas in concise bullet points.',
    mode: 'fast'
  }
];

export const GeminiChatDrawer: React.FC<GeminiChatDrawerProps> = ({
  isOpen,
  onClose,
  messages,
  onAddMessage,
  onClearHistory,
  projectContextSummary
}) => {
  const [input, setInput] = useState('');
  const [taskMode, setTaskMode] = useState<ChatTaskMode>('general');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [isOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const sendMessage = async (textOverride?: string, modeOverride?: ChatTaskMode) => {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || isLoading) return;

    const activeMode = modeOverride ?? taskMode;
    if (modeOverride) {
      setTaskMode(modeOverride);
    }

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      taskMode: activeMode
    };

    const nextHistory = [...messages, userMsg];
    onAddMessage(userMsg);
    if (!textOverride) setInput('');
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map(m => ({ role: m.role, text: m.text })),
          taskMode: activeMode,
          projectContext: projectContextSummary
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }

      const modelMsg: ChatMessage = {
        id: `model_${Date.now()}`,
        role: 'model',
        text: data.reply || 'No response received.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modelUsed: data.modelUsed,
        taskMode: activeMode,
        sources: Array.isArray(data.sources) ? data.sources : []
      };

      onAddMessage(modelMsg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Gemini assistant.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col h-full">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center flex-shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                Hydraulic Engineering Assistant
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Live project context · Multi-turn conversation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {messages.length > 0 && (
              <button
                onClick={onClearHistory}
                disabled={isLoading}
                className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer disabled:opacity-40"
                title="Clear conversation history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Task Mode Selector */}
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
            {MODE_OPTIONS.map(opt => {
              const Icon = opt.icon;
              const active = taskMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTaskMode(opt.id)}
                  title={opt.modelHint}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-slate-700 text-sky-700 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3 h-3 flex-shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Message Thread */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-4 pt-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                  Ask about forecasts, hydraulics, or live web data
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  I have visibility into your active Hydrodemand Pro project (population forecast, water demand, WTP sizing, pump TDH/kW, and pipe reach hydraulics). Switch between General, Web Search, Deep Analysis, and Fast modes above.
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                  Suggested prompts
                </span>
                {STARTER_PROMPTS.map((sp, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => sendMessage(sp.prompt, sp.mode)}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-600 bg-white dark:bg-slate-900 text-xs transition cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{sp.label}</span>
                      <span className="text-[10px] font-mono text-sky-600 dark:text-sky-400">
                        {sp.mode}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {sp.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map(msg => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mb-1 px-1">
                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                      {isUser ? 'You' : 'Gemini Assistant'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    {!isUser && msg.modelUsed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{msg.modelUsed}</span>
                      </>
                    )}
                  </div>

                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    {msg.text}

                    {/* Grounded Search Sources */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Globe className="w-3 h-3 text-sky-500" />
                          <span>Google Search Sources</span>
                        </span>
                        <div className="flex flex-col gap-1">
                          {msg.sources.slice(0, 6).map((src, sIdx) => (
                            <a
                              key={sIdx}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-sky-700 dark:text-sky-300 hover:underline flex items-center gap-1 truncate"
                            >
                              <ExternalLink className="w-3 h-3 flex-shrink-0" />
                              <span className="truncate">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {isLoading && (
            <div className="flex items-start">
              <div className="rounded-2xl px-3.5 py-2.5 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                <span>
                  {taskMode === 'search'
                    ? 'Searching Google & grounding response...'
                    : taskMode === 'deep'
                      ? 'Running deep hydraulic analysis...'
                      : 'Generating response...'}
                </span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Assistant Error</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}
        </div>

        {/* Input Composer */}
        <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form
            onSubmit={e => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-end gap-2"
          >
            <textarea
              ref={inputRef}
              rows={2}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about population forecasting, water demand, pumps, or search live census data..."
              className="flex-1 resize-none bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="px-3.5 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
