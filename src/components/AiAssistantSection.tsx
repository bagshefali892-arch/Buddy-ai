import React, { useEffect, useRef, useState } from 'react';
import { Send, Loader2, ExternalLink, Trash2, Headphones, Square } from 'lucide-react';
import { SafeMarkdown } from './SafeMarkdown';
import { getLanguage } from '../data/languages';
import { voicePlayer } from '../utils/voicePlayer';

export type AssistantMode = 'coach' | 'historian';

interface SourceLink {
  url: string;
  title?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  mode: AssistantMode;
  text: string;
  languageCode?: string;
  sources?: SourceLink[];
  createdAt: number;
}

interface AiAssistantSectionProps {
  pendingPrompt: { text: string; mode: AssistantMode; nonce: number } | null;
  onPendingConsumed: () => void;
  languageCode: string;
}

const STORAGE_KEY = 'pitch-and-archive-ai-thread-v1';

const COACH_STARTERS = [
  'Build a 20-minute solo dribbling session using just 4 cones',
  'How do I beat a faster fullback 1v1 on the wing?',
  'Which foot surfaces should I train to master close control?',
];

const HISTORIAN_STARTERS = [
  'How did Garrincha and Sócrates pass away?',
  'Explain the 1958 Munich air disaster and Duncan Edwards',
  'How did Matthias Sindelar die in 1939?',
];

function hostnameFromUrl(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function AiAssistantSection({
  pendingPrompt,
  onPendingConsumed,
  languageCode,
}: AiAssistantSectionProps) {
  const [mode, setMode] = useState<AssistantMode>('coach');
  const [input, setInput] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(-24);
      }
    } catch {
      // Ignore storage parsing errors
    }
    return [];
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingMsgId, setLoadingMsgId] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const activeLang = getLanguage(languageCode);

  const handleToggleSpeak = async (msg: ChatMessage) => {
    if (speakingMsgId === msg.id) {
      voicePlayer.stop();
      setSpeakingMsgId(null);
      return;
    }
    setLoadingMsgId(msg.id);
    setError('');
    try {
      const cleanText = msg.text.replace(/[#*`]/g, '').slice(0, 1450);
      await voicePlayer.speak(
        cleanText,
        msg.languageCode || languageCode,
        `chat-${msg.id}`,
        () => setSpeakingMsgId(null),
      );
      setSpeakingMsgId(msg.id);
    } catch (err) {
      setSpeakingMsgId(null);
      setError(err instanceof Error ? err.message : 'Voice playback unavailable.');
    } finally {
      setLoadingMsgId(null);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  const sendQuestion = async (questionText: string, targetMode: AssistantMode) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setMode(targetMode);
    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode: targetMode,
      text: trimmed,
      createdAt: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => m.mode === targetMode)
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await fetch('/api/football/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          mode: targetMode,
          history: historyPayload,
          languageCode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not retrieve an answer right now.');
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        mode: targetMode,
        text: data.answer,
        languageCode,
        sources: Array.isArray(data.sources) ? data.sources : [],
        createdAt: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the AI service right now. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt) {
      void sendQuestion(pendingPrompt.text, pendingPrompt.mode);
      onPendingConsumed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt?.nonce]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input, mode);
  };

  const starters = mode === 'coach' ? COACH_STARTERS : HISTORIAN_STARTERS;

  return (
    <section id="ai-coach" className="py-20 border-t border-[#DED8CC]">
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Editorial Intro */}
          <div className="lg:col-span-4 space-y-5">
            <div>
              <p className="text-xs font-medium text-[#655F56] tracking-wide mb-2">
                Live AI Guidance
              </p>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1C1A17] [text-wrap:balance]">
                AI Coach &amp; Historian
              </h2>
              <p className="mt-3 text-[15px] text-[#4A453E] leading-relaxed">
                Switch between tactical dribbling coaching and web-grounded football history. Ask about any skill move, weak-foot drill, or any legendary player’s life and passing.
              </p>
            </div>

            <div className="pt-4 border-t border-[#DED8CC]">
              <p className="text-xs font-medium text-[#655F56] mb-3">
                Suggested {mode === 'coach' ? 'coaching' : 'history'} prompts
              </p>
              <div className="space-y-2">
                {starters.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt, mode)}
                    disabled={loading}
                    className="w-full text-left px-3.5 py-2.5 text-sm text-[#1C1A17] bg-white border border-[#DED8CC] rounded-lg hover:border-[#14532D]/60 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#655F56] hover:text-[#991B1B] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear conversation
              </button>
            )}
          </div>

          {/* Right Conversation Workspace */}
          <div className="lg:col-span-8 bg-white border border-[#DED8CC] rounded-xl flex flex-col min-h-[520px] max-h-[680px]">
            {/* Mode Switch Header */}
            <div className="px-5 py-3.5 border-b border-[#DED8CC] flex flex-wrap items-center justify-between gap-3">
              <div
                className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg"
                role="tablist"
                aria-label="Choose AI role"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'coach'}
                  onClick={() => setMode('coach')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'coach'
                      ? 'bg-white text-[#1C1A17] shadow-xs'
                      : 'text-[#655F56] hover:text-[#1C1A17]'
                  }`}
                >
                  Dribbling Coach
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'historian'}
                  onClick={() => setMode('historian')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'historian'
                      ? 'bg-white text-[#1C1A17] shadow-xs'
                      : 'text-[#655F56] hover:text-[#1C1A17]'
                  }`}
                >
                  Legends Historian
                </button>
              </div>
              <span className="text-xs text-[#655F56]">
                {activeLang.nativeName} <span aria-hidden="true">·</span>{' '}
                {mode === 'historian' ? 'Web-grounded history' : 'Pitch coaching'}
              </span>
            </div>

            {/* Thread Messages */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
              {messages.length === 0 && !loading && (
                <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6">
                  <p className="font-display text-xl text-[#1C1A17]">
                    {mode === 'coach'
                      ? 'Ask about any dribbling move, feint, or drill'
                      : 'Ask about any legend’s career or how they passed away'}
                  </p>
                  <p className="text-sm text-[#655F56] mt-2 max-w-md leading-relaxed">
                    {mode === 'coach'
                      ? 'Get clear foot-surface cues, defender triggers, and timed training routines tailored to your space.'
                      : 'Historian replies are checked against live web sources and include respectful, factual context with citations.'}
                  </p>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'flex justify-end'
                      : 'pb-6 border-b border-[#EFECE4] last:border-b-0 last:pb-0'
                  }
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[82%] bg-[#14532D] text-white px-4 py-3 rounded-xl text-sm leading-relaxed">
                      {msg.text}
                    </div>
                  ) : (
                    <div
                      className="space-y-2"
                      dir={getLanguage(msg.languageCode || 'en').dir}
                    >
                      <div className="flex items-center justify-between gap-3" dir="ltr">
                        <span className="text-xs font-medium text-[#655F56]">
                          {msg.mode === 'coach' ? 'Dribbling Coach' : 'Legends Historian'} ·{' '}
                          {getLanguage(msg.languageCode || 'en').name}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleToggleSpeak(msg)}
                          disabled={loadingMsgId === msg.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#DED8CC] text-xs font-medium text-[#14532D] hover:bg-[#EFECE4] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {loadingMsgId === msg.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : speakingMsgId === msg.id ? (
                            <Square className="w-3 h-3 fill-current" />
                          ) : (
                            <Headphones className="w-3.5 h-3.5" />
                          )}
                          {loadingMsgId === msg.id
                            ? 'Loading'
                            : speakingMsgId === msg.id
                              ? 'Stop'
                              : 'Listen'}
                        </button>
                      </div>
                      <SafeMarkdown content={msg.text} />
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="pt-3 mt-3 border-t border-[#EFECE4]">
                          <p className="text-xs font-medium text-[#655F56] mb-1.5">Sources</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                            {msg.sources.map((src, i) => (
                              <a
                                key={`${src.url}-${i}`}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-[#14532D] hover:underline"
                              >
                                <span className="max-w-[200px] truncate">
                                  {src.title || hostnameFromUrl(src.url)}
                                </span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2.5 text-sm text-[#655F56]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#14532D]" />
                  <span>
                    {mode === 'coach'
                      ? 'Preparing coaching breakdown…'
                      : 'Researching historical archive…'}
                  </span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] text-sm text-[#991B1B]"
                >
                  {error}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-4 border-t border-[#DED8CC] bg-[#FAF8F4] rounded-b-xl flex items-end gap-3"
            >
              <label htmlFor="ai-question-input" className="sr-only">
                Ask the AI football assistant
              </label>
              <textarea
                id="ai-question-input"
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendQuestion(input, mode);
                  }
                }}
                placeholder={
                  mode === 'coach'
                    ? 'Ask how to dribble past defenders, build a drill, or fix a habit…'
                    : 'Ask about any football legend’s history or how they died…'
                }
                className="flex-1 resize-none px-3.5 py-2.5 text-sm bg-white border border-[#DED8CC] rounded-lg text-[#1C1A17] placeholder:text-[#8E877D] focus-visible:outline-2 focus-visible:outline-[#14532D]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#14532D] text-white hover:bg-[#0F3F22] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 h-[42px]"
              >
                <Send className="w-4 h-4" />
                Ask
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
