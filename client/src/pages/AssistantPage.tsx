import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUp, BookOpen, Bot, Compass, Globe2, Mic,
  Plus, RotateCcw, Sparkles, Trash2, Trophy, UserRound, Volume2, VolumeX,
} from 'lucide-react';
import { Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { useVoiceTutor, type VoiceLanguage } from '../hooks/useVoiceTutor';
import { VoiceVisualizer } from '../components/VoiceVisualizer';

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string };

const QUICK_PROMPTS = [
  'Teach me Python loops',
  'Explain using a real-life example',
  'Give me a short quiz',
  'Option A: A for loop',
  'Explain that again simply',
  'Explain in Telugu (తెలుగు)',
  'Explain in Hindi (हिंदी)',
];

export function AssistantPage() {
  const [refresh, setRefresh] = useState(0);
  const { data: conversations, loading: historyLoading, error: historyError } = useApiData<Conversation[]>('/ai/conversations', refresh);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'voice' | 'text'>('voice');
  const [autoSend, setAutoSend] = useState(true);
  const [pendingTranscript, setPendingTranscript] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Initialize Voice Tutor Hook
  const voice = useVoiceTutor({
    autoSubmit: false,
    continuousMode: true,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (clean) {
        setPendingTranscript(clean);
        // In continuous hands-free voice mode or if autoSend is enabled:
        void executeSend(clean, true);
      }
    },
    onInterrupted: () => {
      setPendingTranscript('');
    },
    onError: (errMsg) => {
      setError(errMsg);
    },
  });

  // Keep pendingTranscript in sync while speech recognition is actively accumulating
  useEffect(() => {
    if (voice.transcript) {
      setPendingTranscript(voice.transcript);
    }
  }, [voice.transcript]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  // Load selected conversation
  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }
    let active = true;
    voice.stopSpeaking();
    void api<Message[]>(`/ai/conversations/${selectedId}`).then((data) => {
      if (active) setMessages(data);
    }).catch((caught: unknown) => {
      if (active) setError(caught instanceof Error ? caught.message : 'Could not load this conversation.');
    });
    return () => { active = false; };
  }, [selectedId]);

  // Execute chat interaction (from voice or text)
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
    setMessages((items) => [...items, optimistic]);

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
      setMessages((items) => [...items.filter((item) => item.id !== optimistic.id), optimistic, result.answer]);
      setRefresh((value) => value + 1);

      // Play audio response naturally if in voice mode or voice autoSpeak enabled
      if (viewMode === 'voice' || autoSpeak) {
        voice.speak(result.answer.content);
      } else {
        voice.setVoiceState('idle');
      }
    } catch (caught) {
      setText(messageToSend);
      setMessages((items) => items.filter((item) => item.id !== optimistic.id));
      voice.setVoiceState('idle');
      setError(caught instanceof Error ? caught.message : 'NOVA could not formulate an answer right now.');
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

  function handleVoiceMicToggle() {
    setError('');
    if (voice.voiceState === 'listening') {
      voice.stopListening();
    } else if (voice.voiceState === 'speaking') {
      voice.interrupt();
    } else if (voice.voiceState === 'paused') {
      voice.resumeSession();
    } else {
      voice.startSession();
    }
  }

  async function newConversation() {
    voice.stopSpeaking();
    voice.reset();
    setSelectedId(null);
    setMessages([]);
    setError('');
  }

  async function deleteConversation(id: string) {
    voice.stopSpeaking();
    try {
      await api(`/ai/conversations/${id}`, { method: 'DELETE' });
      if (selectedId === id) newConversation();
      setRefresh((value) => value + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the conversation.');
    }
  }

  // Find latest message exchange for voice spotlight card
  const latestAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');
  const latestUserMessage = [...messages].reverse().find((m) => m.role === 'user');

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="VOICE-FIRST LEARNING COMPANION"
        title="NOVA Voice AI Tutor"
        description="Speak naturally into your microphone for instant conceptual breakdowns, step-by-step code guidance, and active oral diagnostics."
        action={
          <div className="flex items-center gap-2 bg-[#faf4ed] p-1 rounded-xl border border-[#eadccd]">
            <button
              onClick={() => {
                setViewMode('voice');
                setError('');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'voice'
                  ? 'bg-[#790b13] text-[#fff0dc] shadow-sm'
                  : 'text-ink hover:text-[#790b13]'
              }`}
            >
              <Mic size={14} />
              <span>Voice Tutor</span>
            </button>
            <button
              onClick={() => {
                setViewMode('text');
                voice.stopSpeaking();
                setError('');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'text'
                  ? 'bg-[#790b13] text-[#fff0dc] shadow-sm'
                  : 'text-ink hover:text-[#790b13]'
              }`}
            >
              <Bot size={14} />
              <span>Text Chat</span>
            </button>
          </div>
        }
      />

      {error && <ErrorState message={error} />}

      <div className="assistant-layout">
        {/* Left Sidebar: Saved Conversation Threads */}
        <Card className="conversation-sidebar">
          <div className="conversation-header">
            <div>
              <p className="eyebrow">SAVED SESSIONS</p>
              <h2>Voice History</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Start new session"
              onClick={() => void newConversation()}
            >
              <Plus size={18} />
            </button>
          </div>

          <Button
            variant="secondary"
            className="new-chat-button mb-3"
            onClick={() => void newConversation()}
          >
            <Plus size={15} /> New voice session
          </Button>

          {historyLoading ? (
            <LoadingState label="Loading conversation history…" />
          ) : historyError ? (
            <p className="muted-copy">{historyError}</p>
          ) : conversations?.length ? (
            <div className="conversation-list">
              {conversations.map((conversation) => (
                <div
                  className={`conversation-row${conversation.id === selectedId ? ' active' : ''}`}
                  key={conversation.id}
                >
                  <button
                    onClick={() => {
                      setError('');
                      setSelectedId(conversation.id);
                    }}
                  >
                    <span>{conversation.title}</span>
                    <small>{new Date(conversation.updatedAt).toLocaleDateString()}</small>
                  </button>
                  <button
                    className="icon-button conversation-delete"
                    aria-label={`Delete ${conversation.title}`}
                    onClick={() => void deleteConversation(conversation.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted-copy">Your voice conversations will appear here automatically.</p>
          )}
        </Card>

        {/* Right Main Stage: Voice First Experience or Text Mode */}
        <Card className="chat-panel flex flex-col justify-between">
          {/* Top Control Bar: Audio States & Language Selector */}
          <div className="chat-heading flex flex-wrap items-center justify-between gap-3 border-b border-[#eadccd]/70 px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="chat-avatar">
                <Sparkles size={18} />
              </span>
              <div>
                <h2>NOVA Voice Companion</h2>
                <p>Interactive speech tutor with Gemini reasoning</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Language Selector */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#faf4ed] border border-[#eadccd] rounded-lg text-xs">
                <Globe2 size={13} className="text-muted" />
                <select
                  id="voice-language-select"
                  name="voiceLanguage"
                  value={voice.selectedLanguage}
                  onChange={(e) => voice.setSelectedLanguage(e.target.value as VoiceLanguage)}
                  className="bg-transparent text-xs text-ink font-medium focus:outline-none cursor-pointer"
                  aria-label="Select voice interaction language"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="en-US">English (US)</option>
                  <option value="hi-IN">हिन्दी (Hindi)</option>
                  <option value="te-IN">తెలుగు (Telugu)</option>
                </select>
              </div>

              {/* Replay Last Audio Button */}
              <button
                onClick={voice.replayLast}
                disabled={!latestAssistantMessage || voice.voiceState === 'listening'}
                className="icon-button"
                title="Replay last spoken answer"
                aria-label="Replay last spoken answer"
              >
                <RotateCcw size={16} />
              </button>

              {/* Mute / Unmute Voice Toggle */}
              <button
                onClick={voice.toggleMute}
                className="icon-button"
                title={voice.isMuted ? 'Unmute AI spoken audio' : 'Mute AI spoken audio'}
                aria-label={voice.isMuted ? 'Unmute audio' : 'Mute audio'}
              >
                {voice.isMuted ? <VolumeX size={16} className="text-rose-600" /> : <Volume2 size={16} />}
              </button>

              <span className="chat-online ml-1 hidden sm:flex">
                <i /> Ready
              </span>
            </div>
          </div>

          {/* MAIN STAGE CONTENT */}
          {viewMode === 'voice' ? (
            <div className="voice-stage-wrapper flex-1 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
              {/* Voice Visualizer Stage */}
              <div className="flex flex-col items-center justify-center pt-2 pb-4">
                <VoiceVisualizer
                  state={voice.voiceState}
                  audioLevel={voice.audioLevel}
                  isMuted={voice.isMuted}
                  continuousMode={voice.continuousMode}
                  isSessionActive={voice.isSessionActive}
                  onMicClick={handleVoiceMicToggle}
                  onInterrupt={voice.interrupt}
                  onStartSession={voice.startSession}
                  onPauseSession={voice.pauseSession}
                  onResumeSession={voice.resumeSession}
                  onEndSession={voice.endSession}
                  permissionDenied={voice.permissionDenied}
                />

                {/* Speech Recognition Transcript & Verification Area */}
                {(voice.interimTranscript || pendingTranscript || voice.transcript) && (
                  <div className="w-full max-w-xl mt-3 p-3.5 rounded-xl bg-[#faf4ed] border border-[#eadccd] shadow-inner animate-fadeIn">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] uppercase tracking-wider text-muted font-bold flex items-center gap-1.5">
                        {voice.voiceState === 'listening' ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-[#790b13] animate-ping" />
                            Hearing you live:
                          </>
                        ) : (
                          'Verify / Edit Spoken Query:'
                        )}
                      </span>
                      {voice.voiceState !== 'listening' && (
                        <span className="text-[10px] text-muted font-medium">Editable before sending</span>
                      )}
                    </div>

                    {voice.voiceState === 'listening' ? (
                      <p className="text-sm font-semibold text-ink text-center py-1">
                        {voice.transcript} <span className="text-[#790b13] italic">{voice.interimTranscript}</span>
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <textarea
                          id="pending-transcript-input"
                          name="pendingTranscript"
                          value={pendingTranscript}
                          onChange={(e) => setPendingTranscript(e.target.value)}
                          rows={2}
                          className="w-full p-2 text-xs font-medium text-ink bg-white border border-[#eadccd] rounded-lg focus:outline-none focus:border-[#790b13] resize-none"
                          placeholder="Verify or edit what NOVA heard..."
                        />
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="auto-send-toggle" className="flex items-center gap-1.5 text-[11px] text-muted cursor-pointer select-none">
                            <input
                              id="auto-send-toggle"
                              name="autoSend"
                              type="checkbox"
                              checked={autoSend}
                              onChange={(e) => setAutoSend(e.target.checked)}
                              className="accent-[#790b13]"
                            />
                            <span>Auto-send voice queries</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setPendingTranscript('');
                                voice.reset();
                              }}
                              className="px-2.5 py-1 text-xs text-muted hover:text-ink font-medium rounded-md hover:bg-[#f4dec6]/50 transition-colors"
                            >
                              Clear
                            </button>
                            <Button
                              size="sm"
                              onClick={() => {
                                if (pendingTranscript.trim()) {
                                  void executeSend(pendingTranscript.trim(), true);
                                  setPendingTranscript('');
                                  voice.reset();
                                }
                              }}
                              disabled={!pendingTranscript.trim() || busy}
                            >
                              <span>Send Spoken Query</span>
                              <ArrowUp size={14} />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Latest Answer Spotlight (Spoken & Visual Sync) */}
              {latestAssistantMessage ? (
                <div className="latest-voice-turn w-full max-w-2xl mx-auto my-2 p-4 rounded-xl bg-white border border-[#eadccd] shadow-sm">
                  {latestUserMessage && (
                    <div className="flex items-start gap-2 mb-3 pb-3 border-b border-[#eadccd]/50">
                      <span className="w-6 h-6 rounded-full bg-[#faf4ed] flex items-center justify-center shrink-0 text-muted">
                        <UserRound size={13} />
                      </span>
                      <div>
                        <span className="text-[11px] font-bold text-muted uppercase tracking-wider">You asked</span>
                        <p className="text-xs text-ink font-medium mt-0.5">{latestUserMessage.content}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full bg-[#790b13] text-[#fff0dc] flex items-center justify-center shrink-0">
                      <Sparkles size={13} />
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#790b13] uppercase tracking-wider">NOVA Tutor Response</span>
                        {voice.voiceState === 'speaking' && (
                          <span className="text-[10px] font-semibold text-[#1e6945] flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#1e6945] animate-ping" />
                            Speaking aloud
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-ink mt-2 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto pr-1">
                        {latestAssistantMessage.content}
                      </div>

                      {/* Direct Contextual Learning Workflow Actions */}
                      <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-[#eadccd]/50">
                        {latestAssistantMessage.content.toLowerCase().includes('roadmap') && (
                          <Link
                            to="/roadmaps"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#790b13] bg-[#faf4ed] hover:bg-[#f4dec6] px-2.5 py-1 rounded-md border border-[#eadccd] transition-colors"
                          >
                            <Compass size={13} />
                            <span>Open Technical Roadmaps</span>
                            <ArrowRight size={12} />
                          </Link>
                        )}
                        {latestAssistantMessage.content.toLowerCase().includes('quiz') && (
                          <Link
                            to="/quizzes"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#790b13] bg-[#faf4ed] hover:bg-[#f4dec6] px-2.5 py-1 rounded-md border border-[#eadccd] transition-colors"
                          >
                            <Trophy size={13} />
                            <span>Launch Practice Quiz</span>
                            <ArrowRight size={12} />
                          </Link>
                        )}
                        {latestAssistantMessage.content.toLowerCase().includes('lesson') && (
                          <Link
                            to="/learn"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#790b13] bg-[#faf4ed] hover:bg-[#f4dec6] px-2.5 py-1 rounded-md border border-[#eadccd] transition-colors"
                          >
                            <BookOpen size={13} />
                            <span>Open Daily Lesson</span>
                            <ArrowRight size={12} />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-xs text-muted font-medium">
                    Try speaking any question aloud or select a conversational prompt below:
                  </p>
                </div>
              )}

              {/* Conversational Quick Voice Prompt Chips */}
              <div className="quick-prompt-chips w-full max-w-2xl mx-auto pt-3">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {QUICK_PROMPTS.map((promptText) => (
                    <button
                      key={promptText}
                      onClick={() => void executeSend(promptText, true)}
                      disabled={busy || voice.voiceState === 'listening'}
                      className="px-3 py-1.5 rounded-full bg-[#faf4ed] hover:bg-[#f4dec6] border border-[#eadccd] text-xs font-medium text-ink transition-colors active:scale-95 text-left"
                    >
                      ✦ {promptText}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Dialogue Transcript Stream (Shared Context) */}
              {messages.length > 2 && (
                <div className="w-full max-w-2xl mx-auto mt-3">
                  <button
                    type="button"
                    onClick={() => setShowTranscript((prev) => !prev)}
                    className="text-xs font-semibold text-[#790b13] hover:underline flex items-center justify-center gap-1 mx-auto"
                  >
                    <span>{showTranscript ? 'Hide full dialogue history' : `View earlier dialogue turns (${messages.length} messages)`}</span>
                  </button>
                  {showTranscript && (
                    <div className="mt-2.5 p-3.5 bg-white border border-[#eadccd] rounded-xl max-h-56 overflow-y-auto space-y-2.5 text-xs text-ink shadow-inner animate-fadeIn">
                      {messages.map((m) => (
                        <div key={m.id} className={`p-2.5 rounded-lg ${m.role === 'user' ? 'bg-[#faf4ed] border border-[#eadccd]/50' : 'bg-white border border-[#eadccd]'}`}>
                          <div className="flex items-center justify-between font-bold text-[11px] text-muted mb-1">
                            <span className={m.role === 'assistant' ? 'text-[#790b13]' : ''}>{m.role === 'user' ? 'You' : 'NOVA Tutor'}</span>
                            <span className="font-normal text-[10px]">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Seamless Inline Multimodal Input Composer */}
              <form
                onSubmit={handleTextSubmit}
                className="voice-inline-composer flex items-center gap-2 mt-4 pt-3 border-t border-[#eadccd]/70 w-full max-w-2xl mx-auto"
              >
                <input
                  id="voice-mode-inline-input"
                  name="inlineMessage"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Or type here at any moment (e.g. Give me a short quiz)..."
                  className="flex-1 px-3.5 py-2 text-xs text-ink bg-white border border-[#eadccd] rounded-xl focus:outline-none focus:border-[#790b13] shadow-sm"
                />
                <Button size="sm" type="submit" disabled={!text.trim() || busy}>
                  <span>Send</span>
                  <ArrowUp size={13} />
                </Button>
              </form>
            </div>
          ) : (
            /* TEXT CHAT MODE */
            <div className="chat-messages flex-1 overflow-y-auto p-4 sm:p-5">
              {!messages.length ? (
                <div className="chat-welcome">
                  <span className="chat-welcome-icon">
                    <Bot size={25} />
                  </span>
                  <p className="eyebrow">CONVERSATIONAL REASONING</p>
                  <h3>What are you studying today?</h3>
                  <p>Ask for concept explanations, code debugging, or practical exercises.</p>
                  <div className="suggestion-row mt-4">
                    {QUICK_PROMPTS.slice(0, 4).map((suggestion) => (
                      <button key={suggestion} onClick={() => setText(suggestion)}>
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="message-list">
                  {messages.map((message) => (
                    <div key={message.id} className={`message-row ${message.role}`}>
                      <span className="message-avatar">
                        {message.role === 'assistant' ? <Sparkles size={15} /> : <UserRound size={15} />}
                      </span>
                      <div className="message-bubble">
                        <div className="flex items-center justify-between mb-1">
                          <span className="message-author">
                            {message.role === 'assistant' ? 'NOVA Voice Tutor' : 'You'}
                          </span>
                          {message.role === 'assistant' && (
                            <button
                              onClick={() => voice.speak(message.content)}
                              className="text-muted hover:text-[#790b13] p-1 transition-colors"
                              title="Speak this response aloud"
                              aria-label="Speak response aloud"
                            >
                              <Volume2 size={13} />
                            </button>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                    </div>
                  ))}

                  {busy && (
                    <div className="message-row assistant">
                      <span className="message-avatar">
                        <Sparkles size={15} />
                      </span>
                      <div className="typing-indicator">
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>
          )}

          {/* Bottom Composer Bar (Accessible in both modes for manual typing / fallback) */}
          <form className="chat-composer border-t border-[#eadccd]/70 p-3" onSubmit={handleTextSubmit}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleVoiceMicToggle}
                className={`p-2.5 rounded-xl border transition-all ${
                  voice.voiceState === 'listening'
                    ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
                    : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
                }`}
                title={voice.voiceState === 'listening' ? 'Listening... click to stop' : 'Click to speak'}
                aria-label="Microphone input"
              >
                {voice.voiceState === 'listening' ? <Mic size={18} /> : <Mic size={18} />}
              </button>

              <textarea
                id="chat-composer-textarea"
                name="chatMessage"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={
                  viewMode === 'voice'
                    ? 'Or type your question here / edit voice transcript…'
                    : 'Ask your question in English, Hindi, or Telugu…'
                }
                rows={1}
                maxLength={4000}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }}
                className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-[#eadccd] text-xs text-ink placeholder:text-muted focus:outline-none focus:border-[#790b13] resize-none"
              />

              <Button
                disabled={!text.trim() || busy}
                aria-label="Send message"
                size="sm"
              >
                <ArrowUp size={16} />
              </Button>
            </div>
            <div className="composer-footer flex items-center justify-between text-[11px] text-muted px-1 mt-1.5">
              <span>Press Enter to send · Shift+Enter for new line · Or tap mic to speak</span>
              {viewMode === 'voice' && (
                <span className="text-[#790b13] font-medium flex items-center gap-1">
                  <Sparkles size={11} /> Voice mode active
                </span>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
