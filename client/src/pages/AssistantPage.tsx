import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUp, BookOpen, Bot, Compass, Edit3, Globe2,
  Mic, Plus, RotateCcw, Sparkles, Square, Trash2, Trophy,
  UserRound, Volume2, VolumeX,
} from 'lucide-react';
import { Button, Card, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { useVoiceTutor, type VoiceLanguage } from '../hooks/useVoiceTutor';

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string };

const QUICK_PROMPTS = [
  'Explain Python loops in simple English',
  'Explain using a real-life example',
  'Give me a short quiz on loops',
  'Explain closures in JavaScript',
  'Explain in Telugu (తెలుగు)',
  'Explain in Hindi (हिंदी)',
  'Debug a React state update issue',
];

export function AssistantPage() {
  const [refresh, setRefresh] = useState(0);
  const { data: conversations, loading: historyLoading, error: historyError } = useApiData<Conversation[]>('/ai/conversations', refresh);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [autoSendVoice, setAutoSendVoice] = useState(true);
  const [lastUserPrompt, setLastUserPrompt] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Initialize Voice Tutor Hook for ChatGPT-style continuous two-way dialogue
  const voice = useVoiceTutor({
    autoSubmit: false,
    continuousMode: true,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (clean) {
        if (autoSendVoice) {
          void executeSend(clean, true);
        } else {
          // If auto-send is turned off, populate input for confirmation & correction
          setText(clean);
        }
      }
    },
    onInterrupted: () => {
      // Interrupted smoothly
    },
    onError: (errMsg) => {
      setError(errMsg);
    },
  });

  // Keep bottom view scrolled into view on new messages or speech activity
  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages, busy, voice.transcript, voice.interimTranscript]);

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

  // Execute chat interaction with minimal latency and multi-turn conversational memory
  async function executeSend(messageToSend: string, autoSpeak = false) {
    if (!messageToSend || busy) return;
    setError('');
    setBusy(true);
    setText('');
    setLastUserPrompt(messageToSend);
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
          voiceMode: autoSpeak || voice.isSessionActive,
          language: voice.selectedLanguage,
        }),
      });

      setSelectedId(result.conversation.id);
      setMessages((items) => [...items.filter((item) => item.id !== optimistic.id), optimistic, result.answer]);
      setRefresh((value) => value + 1);

      // Play audio response automatically when in voice session or requested
      if (autoSpeak || voice.isSessionActive) {
        voice.speak(result.answer.content);
      } else {
        voice.setVoiceState('idle');
      }
    } catch (caught) {
      setText(messageToSend);
      setMessages((items) => items.filter((item) => item.id !== optimistic.id));
      voice.setVoiceState('idle');
      setError(caught instanceof Error ? caught.message : 'NOVA could not formulate an answer right now. Please tap retry.');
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

  // ChatGPT-style Voice Conversation activator: toggles continuous hands-free dialogue
  function handleVoiceToggle() {
    setError('');
    if (voice.isSessionActive) {
      if (voice.voiceState === 'listening') {
        const query = voice.transcript.trim();
        if (query) {
          voice.stopListening();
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
      voice.reset();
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

  const latestAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="VOICE-FIRST LEARNING COMPANION"
        title="NOVA Conversational Assistant"
        description="Ask conceptual doubts, discuss architectures, generate custom learning roadmaps, or evaluate code using natural two-way voice or text."
        action={
          <div className="flex items-center gap-2">
            {/* Quick ChatGPT-style Voice Conversation Activator */}
            <button
              onClick={handleVoiceToggle}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                voice.isSessionActive
                  ? 'bg-[#790b13] text-[#fff0dc] ring-2 ring-[#790b13]/30 animate-pulse'
                  : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border border-[#eadccd]'
              }`}
              title={voice.isSessionActive ? 'Voice Conversation active - tap to stop' : 'Start live ChatGPT-style Voice Conversation'}
            >
              <Mic size={15} />
              <span>{voice.isSessionActive ? 'Voice Active · Listening' : 'Start Voice Chat'}</span>
            </button>
          </div>
        }
      />

      {/* Permission Denied Guidance Banner */}
      {voice.permissionDenied && (
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs" role="alert">
          <div>
            <strong>Microphone Access Blocked:</strong> To converse with NOVA by voice, click the lock or settings icon in your browser address bar and set Microphone to <strong>Allow</strong>.
          </div>
          <Button size="sm" onClick={() => void voice.startListening()} className="shrink-0">
            Retry Microphone
          </Button>
        </div>
      )}

      {/* Browser Compatibility Notice */}
      {!voice.isSupported && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900" role="alert">
          <strong>Browser Speech Support:</strong> Live Web Speech recognition runs best in Google Chrome, Microsoft Edge, and Safari. You can use full text chat below seamlessly on any device.
        </div>
      )}

      {/* General Error Banner with Retry */}
      {error && (
        <div className="flex items-center justify-between p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
          <span>{error}</span>
          <div className="flex items-center gap-2">
            {lastUserPrompt && (
              <button
                type="button"
                onClick={() => void executeSend(lastUserPrompt, voice.isSessionActive)}
                className="font-bold underline text-rose-900 hover:text-rose-700"
              >
                Retry
              </button>
            )}
            <button type="button" onClick={() => setError('')} className="font-bold text-rose-900 ml-2">
              ✕
            </button>
          </div>
        </div>
      )}

      <div className="assistant-layout">
        {/* Left Sidebar: Saved Conversation Threads */}
        <Card className="conversation-sidebar">
          <div className="conversation-header">
            <div>
              <p className="eyebrow">SAVED SESSIONS</p>
              <h2>History</h2>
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
            <Plus size={15} /> New conversation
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
            <p className="muted-copy">Your voice and text conversations will appear here automatically.</p>
          )}
        </Card>

        {/* Right Main Stage: Clean Unified Dual Voice & Text Chat Panel */}
        <Card className="chat-panel flex flex-col justify-between">
          {/* Top Control Bar with Language, Mute, Replay, and Status */}
          <div className="chat-heading flex flex-wrap items-center justify-between gap-3 border-b border-[#eadccd]/70 px-5 py-3">
            <div className="flex items-center gap-3">
              <span className="chat-avatar">
                <Sparkles size={18} />
              </span>
              <div>
                <h2>NOVA Voice Companion</h2>
                <p>Live dual speech & text with Gemini reasoning</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Language Selector supporting Indian English, US, Hindi, Telugu */}
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#faf4ed] border border-[#eadccd] rounded-lg text-xs" title="Select Speech & Conversation Language">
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

              {/* Mute Audio Playback Toggle */}
              <button
                type="button"
                onClick={voice.toggleMute}
                className="icon-button"
                title={voice.isMuted ? 'Unmute NOVA spoken audio' : 'Mute NOVA spoken audio'}
                aria-label={voice.isMuted ? 'Unmute audio' : 'Mute audio'}
              >
                {voice.isMuted ? <VolumeX size={16} className="text-[#8a131a]" /> : <Volume2 size={16} />}
              </button>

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

              {/* Explicit Microphone State Indicator: Ready, Listening, Processing, Speaking, Error */}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border border-[#eadccd] bg-[#faf4ed]">
                {voice.voiceState === 'listening' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#790b13] animate-ping" />
                    <span className="text-[#790b13]">Listening</span>
                  </>
                ) : voice.voiceState === 'speaking' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                    <span className="text-emerald-800">Speaking</span>
                  </>
                ) : voice.voiceState === 'processing' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                    <span className="text-amber-800">Processing</span>
                  </>
                ) : voice.voiceState === 'error' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-rose-600" />
                    <span className="text-rose-800">Error</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#1e6945]" />
                    <span className="text-muted">Ready</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Unified Messages Area with Shared Conversational Context */}
          <div className="chat-messages flex-1 overflow-y-auto p-4 sm:p-5">
            {!messages.length ? (
              <div className="chat-welcome">
                <span className="chat-welcome-icon">
                  <Bot size={25} />
                </span>
                <p className="eyebrow">VOICE & CONVERSATIONAL REASONING</p>
                <h3>What are you studying today?</h3>
                <p>Ask for concept explanations, code debugging, or practical exercises using natural voice or text.</p>
                <div className="suggestion-row mt-4">
                  {QUICK_PROMPTS.slice(0, 5).map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => void executeSend(suggestion, voice.isSessionActive)}
                    >
                      ✦ {suggestion}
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
                            className="text-muted hover:text-[#790b13] p-1 transition-colors flex items-center gap-1 text-[11px]"
                            title="Speak this response aloud"
                            aria-label="Speak response aloud"
                          >
                            <Volume2 size={13} />
                            <span>Read aloud</span>
                          </button>
                        )}
                      </div>
                      <p className="whitespace-pre-wrap">{message.content}</p>

                      {/* Direct Contextual Learning Workflow Actions */}
                      {message.role === 'assistant' && (
                        <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-[#eadccd]/50">
                          {message.content.toLowerCase().includes('roadmap') && (
                            <Link
                              to="/roadmaps"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#790b13] bg-[#faf4ed] hover:bg-[#f4dec6] px-2.5 py-1 rounded-md border border-[#eadccd] transition-colors"
                            >
                              <Compass size={13} />
                              <span>Open Technical Roadmaps</span>
                              <ArrowRight size={12} />
                            </Link>
                          )}
                          {message.content.toLowerCase().includes('quiz') && (
                            <Link
                              to="/quizzes"
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#790b13] bg-[#faf4ed] hover:bg-[#f4dec6] px-2.5 py-1 rounded-md border border-[#eadccd] transition-colors"
                            >
                              <Trophy size={13} />
                              <span>Launch Practice Quiz</span>
                              <ArrowRight size={12} />
                            </Link>
                          )}
                          {message.content.toLowerCase().includes('lesson') && (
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
                      )}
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

          {/* Sleek ChatGPT-style Live Voice Audio Indicator Bar (appears when voice is active or hearing) */}
          {(voice.isSessionActive || voice.voiceState !== 'idle' || voice.interimTranscript || voice.transcript) && (
            <div className="px-4 py-2 bg-[#fdfaf5] border-t border-[#eadccd]/80 flex flex-wrap items-center justify-between gap-3 text-xs animate-fadeIn shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {voice.voiceState === 'listening' ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#790b13] animate-ping shrink-0" />
                    <span className="font-bold text-[#790b13] shrink-0">Hearing live:</span>
                    <span className="truncate text-ink font-medium">
                      {voice.transcript} <span className="italic text-[#790b13]">{voice.interimTranscript}</span>
                    </span>
                  </>
                ) : voice.voiceState === 'speaking' ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                    <span className="font-bold text-emerald-800 shrink-0">NOVA speaking aloud</span>
                    <button
                      type="button"
                      onClick={voice.interrupt}
                      className="ml-2 px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 font-semibold text-[11px] transition-colors flex items-center gap-1"
                    >
                      <Square size={10} fill="currentColor" />
                      <span>Interrupt / Stop</span>
                    </button>
                  </>
                ) : voice.voiceState === 'processing' ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                    <span className="font-bold text-amber-800">NOVA is formulating answer…</span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                    <span className="text-muted font-medium">Voice conversation ready · Speak naturally</span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Allow student to edit recognized text before sending */}
                {voice.voiceState === 'listening' && (voice.transcript || voice.interimTranscript) && (
                  <button
                    type="button"
                    onClick={() => {
                      const spoken = (voice.transcript + ' ' + voice.interimTranscript).trim();
                      voice.stopListening();
                      setText(spoken);
                    }}
                    className="px-2 py-1 rounded bg-[#faf4ed] hover:bg-[#f4dec6] text-ink text-[11px] font-semibold border border-[#eadccd] flex items-center gap-1"
                    title="Edit recognized text in composer"
                  >
                    <Edit3 size={11} />
                    <span>Edit Text</span>
                  </button>
                )}

                {/* Instant Send */}
                {voice.voiceState === 'listening' && (
                  <button
                    type="button"
                    onClick={() => {
                      const query = voice.transcript.trim();
                      if (query) {
                        voice.stopListening();
                        void executeSend(query, true);
                      }
                    }}
                    disabled={!voice.transcript.trim()}
                    className="px-2.5 py-1 rounded-md bg-[#790b13] text-[#fff0dc] text-[11px] font-bold hover:bg-[#8f1019] transition-colors disabled:opacity-40"
                  >
                    Send Now
                  </button>
                )}

                <button
                  type="button"
                  onClick={voice.endSession}
                  className="px-2 py-1 text-muted hover:text-ink text-[11px] font-semibold rounded-md hover:bg-[#faf4ed]"
                  title="End voice conversation"
                >
                  End Voice
                </button>
              </div>
            </div>
          )}

          {/* Single Unified Bottom Composer Bar (Text + Voice in One) */}
          <form className="chat-composer border-t border-[#eadccd]/70 p-3" onSubmit={handleTextSubmit}>
            <div className="flex items-center gap-2">
              {/* ChatGPT-style Voice Toggle Button */}
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`p-2.5 rounded-xl border transition-all ${
                  voice.isSessionActive
                    ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] shadow-md ring-2 ring-[#790b13]/25 animate-pulse'
                    : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
                }`}
                title={voice.isSessionActive ? 'Live Voice active - tap to stop' : 'Tap to start live ChatGPT-style Voice Conversation'}
                aria-label="Voice conversation button"
              >
                <Mic size={18} />
              </button>

              <textarea
                id="chat-composer-textarea"
                name="chatMessage"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={
                  voice.isSessionActive
                    ? 'Speak directly into your mic or type here anytime…'
                    : 'Ask anything in English, Hindi, or Telugu (or tap mic to speak aloud)…'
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
              <span>Press Enter to send · Shift+Enter for new line · Tap mic to converse naturally</span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] text-muted">
                  <input
                    type="checkbox"
                    id="auto-send-voice-checkbox"
                    name="autoSendVoice"
                    checked={autoSendVoice}
                    onChange={(e) => setAutoSendVoice(e.target.checked)}
                    className="accent-[#790b13] rounded"
                  />
                  <span>Hands-free auto-send</span>
                </label>
                {voice.isSessionActive && (
                  <span className="text-[#790b13] font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#790b13] animate-pulse" />
                    Dual Voice Active
                  </span>
                )}
              </div>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
