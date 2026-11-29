import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUp, Bot, Globe2, Mic, RotateCcw,
  Sparkles, UserRound, Volume2, X,
} from 'lucide-react';
import { api, jsonBody } from '../services/api';
import { useVoiceTutor, type VoiceLanguage } from '../hooks/useVoiceTutor';

type Message = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string };
type Conversation = { id: string; title: string; updatedAt: string };

export interface FloatingAIContainerProps {
  className?: string;
  style?: React.CSSProperties;
  initialMode?: 'voice' | 'text';
  onClose?: () => void;
  title?: string;
  subtitle?: string;
  id?: string;
  conversationId?: string | null;
  onConversationChange?: (id: string) => void;
  'data-testid'?: string;
}

export function FloatingAIContainer({
  className = '',
  style,
  onClose,
  title = 'NOVA AI Companion',
  subtitle = 'Conversational Voice & Reasoning',
  id = 'nova-floating-ai-container',
  conversationId: propConversationId,
  onConversationChange,
  'data-testid': testId = 'floating-ai-container',
}: FloatingAIContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(propConversationId ?? null);
  const [pendingTranscript, setPendingTranscript] = useState('');

  // Container dimensions & aspect-ratio tracking via ResizeObserver
  const [containerSize, setContainerSize] = useState<{
    width: number;
    height: number;
    aspectRatio: number;
    layout: 'square' | 'landscape' | 'portrait';
    isCompact: boolean;
  }>({
    width: 400,
    height: 400,
    aspectRatio: 1.0,
    layout: 'square',
    isCompact: false,
  });

  // Responsive container measurement
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = (w: number, h: number) => {
      const width = Math.round(w);
      const height = Math.round(h);
      if (width <= 0 || height <= 0) return;

      const ratio = width / height;
      let layout: 'square' | 'landscape' | 'portrait' = 'square';
      if (ratio > 1.22) layout = 'landscape';
      else if (ratio < 0.82) layout = 'portrait';

      setContainerSize({
        width,
        height,
        aspectRatio: ratio,
        layout,
        isCompact: height < 400 || width < 360,
      });
    };

    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      measure(rect.width, rect.height);
    }

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cr = entry.contentRect;
          measure(cr.width, cr.height);
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }
  }, []);

  // ChatGPT-style dual voice tutor integration
  const voice = useVoiceTutor({
    autoSubmit: false,
    continuousMode: true,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (clean) {
        setPendingTranscript('');
        void executeSend(clean, true);
      }
    },
    onInterrupted: () => setPendingTranscript(''),
    onError: (errMsg) => setError(errMsg),
  });

  useEffect(() => {
    if (voice.transcript) {
      setPendingTranscript(voice.transcript);
    }
  }, [voice.transcript]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages, busy, voice.transcript, voice.interimTranscript]);

  async function executeSend(messageToSend: string, autoSpeak = false) {
    if (!messageToSend || busy) return;
    setError('');
    setBusy(true);
    setText('');
    voice.setVoiceState('processing');

    const optimistic: Message = {
      id: `local-${Date.now()}`,
      role: 'user',
      content: messageToSend,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const result = await api<{ conversation: Conversation; answer: Message }>('/ai/chat', {
        method: 'POST',
        body: jsonBody({
          ...(selectedId ? { conversationId: selectedId } : {}),
          message: messageToSend,
          voiceMode: autoSpeak || voice.isSessionActive,
          language: voice.selectedLanguage,
        }),
      });

      setSelectedId(result.conversation.id);
      onConversationChange?.(result.conversation.id);
      setMessages((prev) => [...prev.filter((m) => m.id !== optimistic.id), optimistic, result.answer]);

      if (autoSpeak || voice.isSessionActive) {
        voice.speak(result.answer.content);
      } else {
        voice.setVoiceState('idle');
      }
    } catch (caught) {
      setText(messageToSend);
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      voice.setVoiceState('idle');
      setError(caught instanceof Error ? caught.message : 'Could not formulate a response.');
    } finally {
      setBusy(false);
    }
  }

  function handleTextSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = text.trim();
    if (!query) return;
    void executeSend(query, voice.isSessionActive);
  }

  function handleMicToggle() {
    setError('');
    if (voice.isSessionActive) {
      if (voice.voiceState === 'listening') {
        const query = (pendingTranscript || voice.transcript).trim();
        if (query) {
          voice.stopListening();
          setPendingTranscript('');
          void executeSend(query, true);
        } else {
          voice.endSession();
        }
      } else if (voice.voiceState === 'speaking') {
        voice.interrupt();
      } else {
        voice.endSession();
      }
    } else {
      setPendingTranscript('');
      voice.reset();
      voice.startSession();
    }
  }

  const latestAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div
      ref={containerRef}
      id={id}
      data-testid={testId}
      data-layout={containerSize.layout}
      data-compact={containerSize.isCompact ? 'true' : 'false'}
      style={style}
      className={`nova-floating-ai-container floating-ai-container flex flex-col w-full h-full min-w-[260px] min-h-[220px] max-w-full max-h-full rounded-2xl bg-white border border-[#eadccd] shadow-xl overflow-hidden box-border select-none ${className}`}
    >
      {/* Header bar */}
      <header className="floating-ai-header flex items-center justify-between px-3.5 py-2.5 bg-[#fdfbf7] border-b border-[#eadccd]/80 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#790b13] text-[#fff0dc] flex items-center justify-center shrink-0 shadow-sm">
            <Sparkles size={14} />
          </span>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-ink truncate leading-tight">{title}</h3>
            {!containerSize.isCompact && (
              <p className="text-[10px] text-muted truncate leading-none mt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Voice Session Activator */}
          <button
            type="button"
            onClick={handleMicToggle}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-all ${
              voice.isSessionActive
                ? 'bg-[#790b13] text-[#fff0dc] shadow-xs animate-pulse'
                : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border border-[#eadccd]'
            }`}
            title={voice.isSessionActive ? 'Voice active - tap to stop' : 'Start ChatGPT-style Voice'}
            aria-label={voice.isSessionActive ? 'Stop voice conversation' : 'Start voice conversation'}
          >
            <Mic size={12} />
            <span className="hidden sm:inline">{voice.isSessionActive ? 'Voice Live' : 'Voice'}</span>
          </button>

          {/* Language selector */}
          <div className="flex items-center gap-1 px-1.5 py-1 bg-[#faf4ed] border border-[#eadccd] rounded-lg text-[10px]">
            <Globe2 size={11} className="text-muted" />
            <select
              id="floating-ai-lang-select"
              name="floatingAiLanguage"
              value={voice.selectedLanguage}
              onChange={(e) => voice.setSelectedLanguage(e.target.value as VoiceLanguage)}
              className="bg-transparent text-[10px] text-ink font-semibold focus:outline-none cursor-pointer"
              aria-label="Select voice language"
            >
              <option value="en-IN">EN</option>
              <option value="en-US">US</option>
              <option value="hi-IN">HI</option>
              <option value="te-IN">TE</option>
            </select>
          </div>

          {/* Replay button */}
          <button
            type="button"
            onClick={voice.replayLast}
            disabled={!latestAssistantMessage || voice.voiceState === 'listening'}
            className="p-1 text-muted hover:text-ink disabled:opacity-30 rounded-md"
            title="Replay last spoken answer"
            aria-label="Replay last answer"
          >
            <RotateCcw size={13} />
          </button>

          {/* Optional close button */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-muted hover:text-rose-700 rounded-md"
              title="Close floating AI"
              aria-label="Close"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </header>

      {/* Error notification banner */}
      {error && (
        <div className="px-3 py-1.5 bg-rose-50 border-b border-rose-200 text-rose-800 text-[11px] font-medium shrink-0 flex items-center justify-between">
          <span className="truncate">{error}</span>
          <button type="button" onClick={() => setError('')} className="ml-2 font-bold text-rose-900">
            ×
          </button>
        </div>
      )}

      {/* Streamlined Clean Message Feed (No Duplicate Circle or Inputs) */}
      <div className="floating-ai-body flex-1 min-h-0 p-3 overflow-y-auto space-y-2.5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4 text-muted">
            <span className="w-9 h-9 rounded-xl bg-[#faf4ed] flex items-center justify-center text-[#790b13] mb-2 shadow-xs">
              <Bot size={18} />
            </span>
            <p className="text-xs font-semibold text-ink">How can NOVA assist you?</p>
            <p className="text-[11px] text-muted max-w-xs mt-0.5">
              Type or click the mic button below to converse naturally.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-xs ${
                  m.role === 'user'
                    ? 'bg-[#790b13] text-[#fff0dc]'
                    : 'bg-[#faf4ed] text-[#790b13] border border-[#eadccd]'
                }`}
              >
                {m.role === 'user' ? <UserRound size={12} /> : <Sparkles size={12} />}
              </span>
              <div
                className={`max-w-[85%] p-2.5 rounded-xl text-xs ${
                  m.role === 'user'
                    ? 'bg-[#faf4ed] text-ink border border-[#eadccd]/70 rounded-tr-xs'
                    : 'bg-white text-ink border border-[#eadccd] rounded-tl-xs shadow-xs'
                }`}
              >
                {m.role === 'assistant' && (
                  <div className="flex items-center justify-between mb-1 pb-1 border-b border-[#eadccd]/40">
                    <span className="text-[9px] font-bold text-[#790b13] uppercase tracking-wider">
                      NOVA
                    </span>
                    <button
                      type="button"
                      onClick={() => voice.speak(m.content)}
                      className="text-muted hover:text-[#790b13] p-0.5"
                      title="Speak aloud"
                    >
                      <Volume2 size={11} />
                    </button>
                  </div>
                )}
                <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              </div>
            </div>
          ))
        )}
        {busy && (
          <div className="flex items-center gap-1.5 p-2 text-xs text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-[#790b13] animate-pulse" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#790b13] animate-pulse delay-100" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#790b13] animate-pulse delay-200" />
            <span className="text-[11px] font-medium ml-1">NOVA is thinking...</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Live Voice Hearing / Speaking Banner (ChatGPT Style) */}
      {(voice.isSessionActive || voice.voiceState !== 'idle' || voice.interimTranscript || voice.transcript) && (
        <div className="px-3 py-1.5 bg-[#fdfaf5] border-t border-[#eadccd]/80 flex items-center justify-between gap-2 text-[11px] shrink-0 animate-fadeIn">
          <div className="flex items-center gap-1.5 min-w-0">
            {voice.voiceState === 'listening' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-[#790b13] animate-ping shrink-0" />
                <span className="font-bold text-[#790b13] shrink-0">Hearing:</span>
                <span className="truncate text-ink font-medium">
                  {voice.transcript} <span className="italic text-[#790b13]">{voice.interimTranscript}</span>
                </span>
              </>
            ) : voice.voiceState === 'speaking' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                <span className="font-bold text-emerald-800 shrink-0">Speaking aloud</span>
                <button
                  type="button"
                  onClick={voice.interrupt}
                  className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-semibold text-[10px]"
                >
                  Interrupt
                </button>
              </>
            ) : voice.voiceState === 'processing' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0" />
                <span className="font-bold text-amber-800">Thinking…</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                <span className="text-muted font-medium">Dual Voice Active</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={voice.endSession}
            className="px-1.5 py-0.5 text-muted hover:text-ink text-[10px] font-semibold rounded"
          >
            End Voice
          </button>
        </div>
      )}

      {/* Single Bottom Composer Bar (Text + Voice in One) */}
      <form
        onSubmit={handleTextSubmit}
        className="floating-ai-composer flex items-center gap-1.5 p-2 bg-[#fdfbf7] border-t border-[#eadccd]/80 shrink-0"
      >
        <button
          type="button"
          onClick={handleMicToggle}
          className={`p-2 rounded-xl border transition-all shrink-0 ${
            voice.isSessionActive
              ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse ring-2 ring-[#790b13]/25'
              : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
          }`}
          title={voice.isSessionActive ? 'Voice active - tap to stop' : 'Tap to converse with voice'}
          aria-label="Microphone input"
        >
          <Mic size={15} />
        </button>

        <input
          id="floating-ai-message-input"
          name="floatingAiMessage"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            voice.isSessionActive
              ? 'Listening to you... or type here...'
              : 'Ask NOVA a question or tap mic...'
          }
          className="flex-1 min-w-0 px-2.5 py-1.5 text-xs text-ink bg-white border border-[#eadccd] rounded-xl focus:outline-none focus:border-[#790b13] shadow-xs"
        />

        <button
          type="submit"
          disabled={!text.trim() || busy}
          className="p-2 rounded-xl bg-[#790b13] hover:bg-[#8f1019] text-[#fff0dc] disabled:opacity-40 transition-colors shrink-0"
          aria-label="Send message"
          title="Send"
        >
          <ArrowUp size={14} />
        </button>
      </form>
    </div>
  );
}

// Aliases so any import convention works seamlessly
export const FloatingAIAssistant = FloatingAIContainer;
export const FloatingVoiceChat = FloatingAIContainer;
export const FloatingAI = FloatingAIContainer;
export const FloatingVoiceTutor = FloatingAIContainer;
