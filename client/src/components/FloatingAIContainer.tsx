import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUp, Bot, Globe2, Mic, RotateCcw,
  Sparkles, UserRound, Volume2, X,
} from 'lucide-react';
import { api, jsonBody } from '../services/api';
import { useVoiceTutor, type VoiceLanguage } from '../hooks/useVoiceTutor';
import { VoiceVisualizer } from './VoiceVisualizer';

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
  initialMode = 'voice',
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

  const [viewMode, setViewMode] = useState<'voice' | 'text'>(initialMode);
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

    // Initial check from parent container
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

  // Voice tutor hook integration
  const voice = useVoiceTutor({
    autoSubmit: false,
    continuousMode: true,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (clean) {
        setPendingTranscript(clean);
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
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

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
          voiceMode: viewMode === 'voice' || autoSpeak,
          language: voice.selectedLanguage,
        }),
      });

      setSelectedId(result.conversation.id);
      onConversationChange?.(result.conversation.id);
      setMessages((prev) => [...prev.filter((m) => m.id !== optimistic.id), optimistic, result.answer]);

      if (viewMode === 'voice' || autoSpeak) {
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
    void executeSend(query, viewMode === 'voice');
  }

  function handleMicToggle() {
    setError('');
    if (voice.voiceState === 'listening') {
      voice.stopListening();
      const query = (pendingTranscript || voice.transcript).trim();
      if (query) {
        void executeSend(query, true);
        setPendingTranscript('');
        voice.reset();
      }
    } else if (voice.voiceState === 'speaking') {
      voice.interrupt();
    } else {
      voice.reset();
      setPendingTranscript('');
      void voice.startListening();
    }
  }

  const latestAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');

  // Compute adaptive visualizer orb size based on container layout and height
  const visualizerSize = (() => {
    if (containerSize.layout === 'landscape') {
      // In wide landscape mode: scale orb based on available height
      return Math.max(76, Math.min(150, Math.floor(containerSize.height * 0.44)));
    }
    if (containerSize.isCompact) {
      return Math.max(72, Math.min(110, Math.floor(containerSize.height * 0.3)));
    }
    if (containerSize.layout === 'portrait') {
      return Math.max(88, Math.min(160, Math.floor(containerSize.height * 0.28)));
    }
    // Square container (aspect-ratio ~ 1): balanced middle size
    return Math.max(90, Math.min(160, Math.floor(containerSize.height * 0.35)));
  })();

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
          {/* Mode toggle */}
          <div className="flex items-center p-0.5 bg-[#faf4ed] border border-[#eadccd] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setViewMode('voice');
                setError('');
              }}
              className={`p-1 rounded-md text-[11px] font-semibold transition-all ${
                viewMode === 'voice'
                  ? 'bg-[#790b13] text-[#fff0dc] shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
              title="Voice Companion Mode"
              aria-label="Switch to Voice mode"
            >
              <Mic size={13} />
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('text');
                voice.stopSpeaking();
                setError('');
              }}
              className={`p-1 rounded-md text-[11px] font-semibold transition-all ${
                viewMode === 'text'
                  ? 'bg-[#790b13] text-[#fff0dc] shadow-xs'
                  : 'text-muted hover:text-ink'
              }`}
              title="Text Chat Mode"
              aria-label="Switch to Text mode"
            >
              <Bot size={13} />
            </button>
          </div>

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

      {/* Dynamic Main Body Content */}
      <div className="floating-ai-body flex-1 min-h-0 flex flex-col overflow-hidden relative">
        {viewMode === 'voice' ? (
          /* VOICE MODE ADAPTIVE LAYOUT */
          containerSize.layout === 'landscape' ? (
            /* Landscape: 2-column horizontal arrangement */
            <div className="flex-1 min-h-0 grid grid-cols-2 gap-3 p-3 overflow-hidden">
              <div className="flex flex-col items-center justify-center p-2 bg-[#faf4ed]/50 rounded-xl border border-[#eadccd]/60 min-h-0 overflow-hidden">
                <VoiceVisualizer
                  state={voice.voiceState}
                  audioLevel={voice.audioLevel}
                  onMicClick={handleMicToggle}
                  onInterrupt={voice.interrupt}
                  permissionDenied={voice.permissionDenied}
                  size={visualizerSize}
                />
              </div>

              <div className="flex flex-col min-h-0 overflow-y-auto space-y-2 pr-1">
                {/* Live transcript or latest message */}
                {(voice.interimTranscript || pendingTranscript || voice.transcript) ? (
                  <div className="p-2.5 rounded-xl bg-[#faf4ed] border border-[#eadccd] text-xs">
                    <span className="text-[10px] font-bold text-[#790b13] uppercase tracking-wider block mb-1">
                      Live Hearing:
                    </span>
                    <p className="font-medium text-ink">
                      {voice.transcript} <span className="italic text-[#790b13]">{voice.interimTranscript}</span>
                    </p>
                  </div>
                ) : latestAssistantMessage ? (
                  <div className="p-2.5 rounded-xl bg-white border border-[#eadccd] shadow-xs">
                    <span className="text-[10px] font-bold text-[#790b13] uppercase tracking-wider block mb-1">
                      NOVA Response:
                    </span>
                    <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
                      {latestAssistantMessage.content}
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-3 text-muted">
                    <p className="text-xs">Speak into your mic to ask NOVA anything.</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Square or Portrait: Centered stacked arrangement */
            <div className="flex-1 min-h-0 flex flex-col justify-between p-3 overflow-y-auto">
              <div className="flex flex-col items-center justify-center my-auto">
                <VoiceVisualizer
                  state={voice.voiceState}
                  audioLevel={voice.audioLevel}
                  onMicClick={handleMicToggle}
                  onInterrupt={voice.interrupt}
                  permissionDenied={voice.permissionDenied}
                  size={visualizerSize}
                />

                {(voice.interimTranscript || pendingTranscript || voice.transcript) && (
                  <div className="w-full mt-2 p-2.5 rounded-xl bg-[#faf4ed] border border-[#eadccd] text-center text-xs animate-fadeIn">
                    <span className="text-[10px] font-bold text-[#790b13] uppercase tracking-wider block mb-0.5">
                      Hearing you live:
                    </span>
                    <p className="font-semibold text-ink">
                      {voice.transcript} <span className="text-[#790b13] italic">{voice.interimTranscript}</span>
                    </p>
                  </div>
                )}

                {latestAssistantMessage && !(voice.interimTranscript || pendingTranscript || voice.transcript) && (
                  <div className="w-full mt-2 p-2.5 rounded-xl bg-white border border-[#eadccd] text-xs shadow-xs text-left">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold text-[#790b13] uppercase tracking-wider">
                        NOVA Answer:
                      </span>
                      {voice.voiceState === 'speaking' && (
                        <span className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                          Speaking
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed max-h-24 overflow-y-auto">
                      {latestAssistantMessage.content}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )
        ) : (
          /* TEXT CHAT MODE */
          <div className="flex-1 min-h-0 p-3 overflow-y-auto space-y-2.5">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-4 text-muted">
                <span className="w-10 h-10 rounded-xl bg-[#faf4ed] flex items-center justify-center text-[#790b13] mb-2 shadow-xs">
                  <Bot size={20} />
                </span>
                <p className="text-xs font-semibold text-ink">How can NOVA assist you?</p>
                <p className="text-[11px] text-muted max-w-xs mt-1">
                  Type or tap the mic below to ask questions or debug code.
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
        )}
      </div>

      {/* Responsive Bottom Composer Bar */}
      <form
        onSubmit={handleTextSubmit}
        className="floating-ai-composer flex items-center gap-1.5 p-2 bg-[#fdfbf7] border-t border-[#eadccd]/80 shrink-0"
      >
        <button
          type="button"
          onClick={handleMicToggle}
          className={`p-2 rounded-xl border transition-all shrink-0 ${
            voice.voiceState === 'listening'
              ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
              : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
          }`}
          title={voice.voiceState === 'listening' ? 'Listening... click to stop' : 'Click to speak'}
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
            viewMode === 'voice'
              ? 'Or type a question...'
              : 'Ask NOVA a question...'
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
