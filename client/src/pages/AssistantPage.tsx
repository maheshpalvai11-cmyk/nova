import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUp, Bot, Plus, Sparkles, Trash2, UserRound } from 'lucide-react';
import { Button, Card, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';

type Conversation = { id: string; title: string; updatedAt: string };
type Message = { id: string; role: 'user' | 'assistant'; content: string; createdAt: string };

export function AssistantPage() {
  const [refresh, setRefresh] = useState(0);
  const { data: conversations, loading: historyLoading, error: historyError } = useApiData<Conversation[]>('/ai/conversations', refresh);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, busy]);
  useEffect(() => {
    if (!selectedId) { setMessages([]); return; }
    let active = true;
    void api<Message[]>(`/ai/conversations/${selectedId}`).then((data) => {
      if (active) setMessages(data);
    }).catch((caught: unknown) => {
      if (active) setError(caught instanceof Error ? caught.message : 'Could not load this conversation.');
    });
    return () => { active = false; };
  }, [selectedId]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setError('');
    setBusy(true);
    setText('');
    const optimistic: Message = { id: `local-${Date.now()}`, role: 'user', content: message, createdAt: new Date().toISOString() };
    setMessages((items) => [...items, optimistic]);
    try {
      const result = await api<{ conversation: Conversation; answer: Message }>('/ai/chat', {
        method: 'POST',
        body: jsonBody({ ...(selectedId ? { conversationId: selectedId } : {}), message }),
      });
      setSelectedId(result.conversation.id);
      setMessages((items) => [...items.filter((item) => item.id !== optimistic.id), optimistic, result.answer]);
      setRefresh((value) => value + 1);
    } catch (caught) {
      setText(message);
      setMessages((items) => items.filter((item) => item.id !== optimistic.id));
      setError(caught instanceof Error ? caught.message : 'NOVA could not reply right now.');
    } finally {
      setBusy(false);
    }
  }

  async function newConversation() {
    setSelectedId(null);
    setMessages([]);
    setError('');
  }

  async function deleteConversation(id: string) {
    try {
      await api(`/ai/conversations/${id}`, { method: 'DELETE' });
      if (selectedId === id) newConversation();
      setRefresh((value) => value + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the conversation.');
    }
  }

  return <div className="page-stack">
    <PageHeader eyebrow="A FRIENDLY STUDY PARTNER" title="Ask NOVA" description="Ask a question, work through an idea, or ask for another way to look at it." />
    {error && <ErrorState message={error} />}
    <div className="assistant-layout">
      <Card className="conversation-sidebar">
        <div className="conversation-header"><div><p className="eyebrow">YOUR CHATS</p><h2>Conversations</h2></div><button className="icon-button" aria-label="New conversation" onClick={() => void newConversation()}><Plus size={18} /></button></div>
        <Button variant="secondary" className="new-chat-button" onClick={() => void newConversation()}><Plus size={15} /> New conversation</Button>
        {historyLoading ? <LoadingState label="Loading your chats…" /> : historyError ? <p className="muted-copy">{historyError}</p> : conversations?.length ? <div className="conversation-list">{conversations.map((conversation) => <div className={`conversation-row${conversation.id === selectedId ? ' active' : ''}`} key={conversation.id}><button onClick={() => { setError(''); setSelectedId(conversation.id); }}><span>{conversation.title}</span><small>{new Date(conversation.updatedAt).toLocaleDateString()}</small></button><button className="icon-button conversation-delete" aria-label={`Delete ${conversation.title}`} onClick={() => void deleteConversation(conversation.id)}><Trash2 size={14} /></button></div>)}</div> : <p className="muted-copy">Your conversations will show up here.</p>}
      </Card>
      <Card className="chat-panel">
        <div className="chat-heading"><span className="chat-avatar"><Sparkles size={18} /></span><div><h2>NOVA study partner</h2><p>Here to help you understand, not just memorize.</p></div><span className="chat-online"><i /> Ready to learn</span></div>
        <div className="chat-messages">
          {!messages.length ? <div className="chat-welcome"><span className="chat-welcome-icon"><Bot size={25} /></span><p className="eyebrow">A GOOD PLACE TO START</p><h3>What are you curious about?</h3><p>Ask a question, ask for a simple explanation, or try a small example together.</p><div className="suggestion-row">{['What is a closure in JavaScript?', 'How do I center a div in CSS?', 'Explain React useState hook', 'How does binary search work?'].map((suggestion) => <button key={suggestion} onClick={() => setText(suggestion)}>{suggestion}</button>)}</div></div> : <div className="message-list">{messages.map((message) => <div key={message.id} className={`message-row ${message.role}`}><span className="message-avatar">{message.role === 'assistant' ? <Sparkles size={15} /> : <UserRound size={15} />}</span><div className="message-bubble"><span className="message-author">{message.role === 'assistant' ? 'NOVA' : 'You'}</span><p>{message.content}</p></div></div>)}{busy && <div className="message-row assistant"><span className="message-avatar"><Sparkles size={15} /></span><div className="typing-indicator"><i /><i /><i /></div></div>}<div ref={bottomRef} /></div>}
        </div>
        <form className="chat-composer" onSubmit={send}><textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Ask your question…" rows={2} maxLength={4000} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); } }} /><div className="composer-footer"><span>Press Enter to send · Shift + Enter for a new line</span><Button disabled={!text.trim() || busy} aria-label="Send message"><ArrowUp size={17} /></Button></div></form>
      </Card>
    </div>
  </div>;
}
