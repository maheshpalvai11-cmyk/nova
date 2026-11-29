import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft, ArrowRight, BookOpen, Heart, MessageCircle, Mic,
  Plus, Radio, Search, Send, Users, UsersRound, Volume2, VolumeX,
} from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useVoiceTutor } from '../hooks/useVoiceTutor';

type Student = { userId: string; displayName: string; bio: string; avatarUrl: string | null; skills: Array<{ name: string; type: string }> };
type Group = { id: string; name: string; description: string; topic: string; memberCount: number; isMember: boolean };
type Post = { id: string; content: string; displayName: string; createdAt: string; likeCount: number; commentCount: number; likedByMe: boolean };
type SkillXData = { students: Student[]; groups: Group[]; posts: Post[]; memberCountsAvailable?: boolean };
type GroupMessage = { id: string; senderId: string; senderName: string; content: string; createdAt: string };
type Connection = { id: string; otherId: string; otherName: string; status: string; direction: string; canReview: boolean; createdAt: string };
type PostComment = { id: string; displayName: string; content: string; createdAt: string };

function CommunityPost({ post, refresh }: { post: Post; refresh: () => void }) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<PostComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [speakingPost, setSpeakingPost] = useState(false);

  const commentVoice = useVoiceTutor({
    autoSubmit: false,
    onTranscriptComplete: (text) => {
      setDraft(text.trim());
    },
  });

  const speakPost = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (speakingPost) {
        window.speechSynthesis.cancel();
        setSpeakingPost(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`${post.displayName} shared: ${post.content}`);
      utterance.onend = () => setSpeakingPost(false);
      utterance.onerror = () => setSpeakingPost(false);
      setSpeakingPost(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    if (!commentsOpen) return;
    let active = true;
    setCommentsLoading(true);
    void api<PostComment[]>(`/skillx/posts/${post.id}/comments`)
      .then((items) => { if (active) setComments(items); })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : 'Comments could not be loaded.'); })
      .finally(() => { if (active) setCommentsLoading(false); });
    return () => { active = false; };
  }, [commentsOpen, post.id, post.commentCount]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    setBusy(true); setError('');
    try {
      await api(`/skillx/posts/${post.id}/comments`, { method: 'POST', body: jsonBody({ content }) });
      setDraft('');
      refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your comment could not be shared.');
    } finally { setBusy(false); }
  }

  return <Card className="post-card">
    <div className="post-author"><span className="student-avatar small">{post.displayName.slice(0, 1).toUpperCase()}</span><span><strong>{post.displayName}</strong><small>{new Date(post.createdAt).toLocaleString()}</small></span></div>
    <p className="post-content">{post.content}</p>
    <div className="post-actions flex flex-wrap items-center gap-3">
      <button className={post.likedByMe ? 'liked' : ''} onClick={() => void api(`/skillx/posts/${post.id}/like`, { method: post.likedByMe ? 'DELETE' : 'POST' }).then(refresh).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'The post could not be updated.'))}><Heart size={16} /> {post.likeCount} {post.likeCount === 1 ? 'appreciation' : 'appreciations'}</button>
      <button onClick={() => setCommentsOpen((open) => !open)}><MessageCircle size={16} /> {post.commentCount} comments</button>
      <button
        type="button"
        onClick={speakPost}
        className={`subtle-link inline-flex items-center gap-1 text-xs ${speakingPost ? 'text-[#790b13] font-bold' : ''}`}
        title="Listen to this post aloud"
      >
        <Volume2 size={15} className={speakingPost ? 'animate-pulse' : ''} />
        <span>{speakingPost ? 'Listening...' : 'Listen to post'}</span>
      </button>
    </div>
    {error && <ErrorState message={error} />}
    {commentsOpen && <div className="post-comments">
      {commentsLoading ? <LoadingState label="Loading comments…" /> : comments.length ? comments.map((comment) => <div className="post-comment" key={comment.id}><span>{comment.displayName.slice(0, 1).toUpperCase()}</span><div><strong>{comment.displayName}<small>{new Date(comment.createdAt).toLocaleDateString()}</small></strong><p>{comment.content}</p></div></div>) : <p className="muted-copy">No comments yet. You can start a thoughtful conversation.</p>}
      <form className="comment-form flex items-center gap-2" onSubmit={submitComment}>
        <input id={`post-comment-${post.id}`} name="comment" value={draft} maxLength={5000} onChange={(event) => setDraft(event.target.value)} placeholder="Write a kind, helpful comment…" />
        <button
          type="button"
          onClick={() => {
            if (commentVoice.voiceState === 'listening') {
              commentVoice.stopListening();
            } else {
              void commentVoice.startListening();
            }
          }}
          className={`p-2 rounded-lg border text-xs font-semibold flex items-center justify-center transition-all ${
            commentVoice.voiceState === 'listening'
              ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
              : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
          }`}
          title="Dictate comment with voice"
          aria-label="Dictate comment with voice"
        >
          <Mic size={14} />
        </button>
        <Button disabled={busy || !draft.trim()}>{busy ? 'Sharing…' : 'Comment'} <ArrowRight size={14} /></Button>
      </form>
    </div>}
  </Card>;
}

function GroupChat({ group, onClose }: { group: Group; onClose: () => void }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [voiceRoomOpen, setVoiceRoomOpen] = useState(false);
  const [autoBroadcast, setAutoBroadcast] = useState(true);
  const [autoReadIncoming, setAutoReadIncoming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const previousCountRef = useRef(0);
  const loadingMessagesRef = useRef(false);

  const autoBroadcastRef = useRef(autoBroadcast);
  autoBroadcastRef.current = autoBroadcast;
  const autoReadIncomingRef = useRef(autoReadIncoming);
  autoReadIncomingRef.current = autoReadIncoming;

  const sendContentRef = useRef<(content: string) => Promise<void>>(async () => {});

  const voice = useVoiceTutor({
    autoSubmit: false,
    continuousMode: true,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (clean) {
        setDraft(clean);
        if (autoBroadcastRef.current) {
          void sendContentRef.current(clean);
        }
      }
    },
    onError: (errMsg) => setError(errMsg),
  });

  const speakRef = useRef(voice.speak);
  speakRef.current = voice.speak;

  async function sendContent(contentToSend: string) {
    if (!contentToSend.trim() || busy) return;
    setBusy(true); setError('');
    try {
      await api(`/skillx/groups/${group.id}/messages`, { method: 'POST', body: jsonBody({ content: contentToSend.trim() }) });
      setDraft('');
      const updated = await api<GroupMessage[]>(`/skillx/groups/${group.id}/messages`);
      setMessages(updated);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your message could not be sent.');
    } finally { setBusy(false); }
  }
  sendContentRef.current = sendContent;

  useEffect(() => {
    let active = true;
    const loadMessages = async () => {
      if (loadingMessagesRef.current) return;
      loadingMessagesRef.current = true;
      try {
        const items = await api<GroupMessage[]>(`/skillx/groups/${group.id}/messages`);
        if (!active) return;
        setMessages(items);
        if (autoReadIncomingRef.current && items.length > previousCountRef.current && previousCountRef.current > 0) {
          const newest = items[items.length - 1];
          if (newest && newest.senderId !== user?.id) {
            speakRef.current(`${newest.senderName} said: ${newest.content}`);
          }
        }
        previousCountRef.current = items.length;
      } catch (caught: unknown) {
        if (active) setError(caught instanceof Error ? caught.message : 'Group messages could not be loaded.');
      } finally {
        loadingMessagesRef.current = false;
      }
    };

    void loadMessages();

    const channel = supabase?.channel(`group-messages-${group.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'group_messages',
        filter: `group_id=eq.${group.id}`,
      }, () => { void loadMessages(); })
      .subscribe();

    return () => {
      active = false;
      if (channel && supabase) void supabase.removeChannel(channel);
    };
  }, [group.id, user?.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendContent(draft);
  }

  return <Card className="group-chat-card">
    <div className="group-chat-header flex flex-wrap items-center justify-between gap-2 px-4 py-3">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          className="subtle-link"
          onClick={() => {
            voice.stopSpeaking();
            voice.stopListening();
            onClose();
          }}
        >
          <ArrowLeft size={15} /> Back to groups
        </button>
        <div className="min-w-0">
          <h2>{group.name}</h2>
          <p>{group.topic} · {group.memberCount} learners</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Toggle Live Voice Discussion Room */}
        <button
          type="button"
          onClick={() => {
            if (voiceRoomOpen) {
              voice.stopSpeaking();
              voice.stopListening();
              setVoiceRoomOpen(false);
            } else {
              setVoiceRoomOpen(true);
              void voice.startListening();
            }
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
            voiceRoomOpen
              ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] shadow-sm animate-pulse'
              : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
          }`}
          title="Toggle live voice chat discussion room"
        >
          <Mic size={14} />
          <span>{voiceRoomOpen ? 'Voice Discussion Active' : 'Start Voice Chat'}</span>
        </button>

        {/* Read incoming aloud toggle */}
        <button
          type="button"
          onClick={() => setAutoReadIncoming((prev) => !prev)}
          className={`icon-button ${autoReadIncoming ? 'text-[#790b13]' : 'text-muted'}`}
          title={autoReadIncoming ? 'Auto-reading incoming messages aloud (On)' : 'Read incoming messages aloud (Off)'}
          aria-label="Toggle auto read incoming messages"
        >
          {autoReadIncoming ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <span className="chat-online hidden sm:flex"><i /> Group space</span>
      </div>
    </div>

    {error && <ErrorState message={error} />}

    {/* Live Voice Discussion Room Banner */}
    {voiceRoomOpen && (
      <div className="p-3.5 mx-4 my-2 rounded-xl bg-[#faf4ed] border border-[#eadccd] flex flex-col gap-2.5 animate-fadeIn">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#790b13] flex items-center gap-1.5">
            <Radio size={14} className="animate-pulse" />
            Live Voice Discussion Channel Active
          </span>
          <span className="text-[11px] text-muted font-medium">
            {voice.voiceState === 'listening' ? 'Listening to your voice...' : 'Speak into your mic to discuss'}
          </span>
        </div>

        {/* Dynamic audio waveform */}
        <div className="flex items-center justify-center gap-1 h-6 py-1" aria-hidden="true">
          {[0.3, 0.6, 1.0, 0.7, 0.4, 0.9, 0.5, 0.8, 0.3].map((m, i) => (
            <span
              key={i}
              className={`w-1 rounded-full transition-all duration-150 ${
                voice.voiceState === 'listening' ? 'bg-[#790b13]' : 'bg-[#eadccd]'
              }`}
              style={{
                height: `${Math.max(20, Math.min(100, voice.audioLevel * 100 * m + 20))}%`,
              }}
            />
          ))}
        </div>

        {/* Live spoken preview & Broadcast button */}
        <div className="flex items-center justify-between gap-2 bg-white p-2 rounded-lg border border-[#eadccd]">
          <p className="text-xs text-ink font-medium flex-1 truncate">
            {voice.transcript || voice.interimTranscript || (
              <span className="text-muted italic">Speak directly to discuss with your group...</span>
            )}
          </p>
          <button
            type="button"
            disabled={!voice.transcript.trim() || busy}
            onClick={() => {
              if (voice.transcript.trim()) {
                void sendContent(voice.transcript.trim());
                voice.reset();
              }
            }}
            className="px-2.5 py-1 bg-[#790b13] hover:bg-[#8f1019] text-[#fff0dc] text-xs font-bold rounded-md disabled:opacity-50 transition-colors shrink-0"
          >
            Broadcast Message
          </button>
        </div>

        <div className="flex items-center justify-between text-[11px] text-muted">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              id="group-auto-send-voice"
              name="autoSendVoice"
              type="checkbox"
              checked={autoBroadcast}
              onChange={(e) => setAutoBroadcast(e.target.checked)}
              className="accent-[#790b13]"
            />
            <span>Auto-send voice when finished speaking</span>
          </label>

          <button
            type="button"
            onClick={() => {
              if (voice.voiceState === 'listening') {
                voice.stopListening();
              } else {
                void voice.startListening();
              }
            }}
            className="font-bold text-[#790b13] hover:underline"
          >
            {voice.voiceState === 'listening' ? 'Mute Microphone' : 'Unmute & Speak'}
          </button>
        </div>
      </div>
    )}

    <div className="group-chat-messages">
      {messages.length ? (
        messages.map((message) => (
          <div className={`group-message${message.senderId === user?.id ? ' own-message' : ''}`} key={message.id}>
            <span>{message.senderName.slice(0, 1).toUpperCase()}</span>
            <div>
              <div className="flex items-center justify-between gap-2">
                <strong>{message.senderId === user?.id ? 'You' : message.senderName}</strong>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className="text-muted hover:text-[#790b13] p-0.5 rounded transition-colors"
                    onClick={() => voice.speak(`${message.senderName} said: ${message.content}`)}
                    title="Listen to this message"
                    aria-label={`Listen to message from ${message.senderName}`}
                  >
                    <Volume2 size={13} />
                  </button>
                  <small>{new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small>
                </div>
              </div>
              <p>{message.content}</p>
            </div>
          </div>
        ))
      ) : (
        <EmptyState title="A fresh page for your group">
          <p>Share a question or start a live voice discussion to get things started.</p>
        </EmptyState>
      )}
      <div ref={bottomRef} />
    </div>

    <form className="group-chat-composer" onSubmit={send}>
      <input
        id={`group-msg-${group.id}`}
        name="groupMessage"
        value={draft}
        maxLength={10000}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="Write a message, or use Voice Chat to discuss directly…"
      />
      <button
        type="button"
        onClick={() => {
          if (voice.voiceState === 'listening') {
            voice.stopListening();
          } else {
            setVoiceRoomOpen(true);
            void voice.startListening();
          }
        }}
        className={`px-2.5 py-1 text-xs font-semibold rounded-md border flex items-center gap-1 transition-all ${
          voice.voiceState === 'listening'
            ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13]'
            : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
        }`}
        title="Voice discuss with group"
        aria-label="Voice discuss with group"
      >
        <Mic size={14} className={voice.voiceState === 'listening' ? 'animate-pulse' : ''} />
        <span className="hidden sm:inline">{voice.voiceState === 'listening' ? 'Listening...' : 'Voice'}</span>
      </button>
      <Button disabled={busy || !draft.trim()} aria-label="Send group message">
        <Send size={15} />
      </Button>
    </form>
  </Card>;
}

export function SkillXPage() {
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error } = useApiData<SkillXData>('/skillx', refresh);
  const { data: connections } = useApiData<Connection[]>('/skillx/connections', refresh);
  const [search, setSearch] = useState('');
  const [postText, setPostText] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupTopic, setGroupTopic] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [reviewConnection, setReviewConnection] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const postVoice = useVoiceTutor({
    autoSubmit: false,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (clean) {
        setPostText((prev) => (prev ? prev + ' ' + clean : clean));
      }
    },
    onError: (err) => setActionError(err),
  });

  const filteredStudents = data?.students.filter((student) => student.displayName.toLowerCase().includes(search.toLowerCase()) || student.skills.some((skill) => skill.name.toLowerCase().includes(search.toLowerCase()))) ?? [];

  async function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    try {
      await api('/skillx/posts', { method: 'POST', body: jsonBody({ content: postText.trim() }) });
      setPostText('');
      setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not share your post.');
    } finally { setBusy(false); }
  }

  async function createGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setActionError('');
    try {
      await api('/skillx/groups', { method: 'POST', body: jsonBody({ name: groupName.trim(), topic: groupTopic.trim(), description: groupDescription.trim() }) });
      setGroupName(''); setGroupTopic(''); setGroupDescription(''); setShowGroupForm(false);
      setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not create the study group.');
    } finally { setBusy(false); }
  }

  async function perform(path: string, method: string, body?: unknown) {
    setActionError('');
    try {
      await api(path, { method, ...(body ? { body: jsonBody(body) } : {}) });
      setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'This action could not be completed.');
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>, connection: Connection) {
    event.preventDefault();
    setBusy(true); setActionError('');
    try {
      await api('/skillx/reviews', { method: 'POST', body: jsonBody({
        connectionId: connection.id,
        reviewedId: connection.otherId,
        rating: reviewRating,
        comment: reviewComment.trim(),
      }) });
      setReviewConnection('');
      setReviewComment('');
      setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Your skill exchange feedback could not be saved.');
    } finally { setBusy(false); }
  }

  if (loading) return <LoadingState />;
  return <div className="page-stack">
    <PageHeader eyebrow="SKILLX COMMUNITY" title="Learn alongside each other." description="Find study partners, share what you’re learning, and make room for a little collaboration." />
    {error && <ErrorState message={error} />}{actionError && <ErrorState message={actionError} />}
    <div className="skillx-banner"><span className="skillx-banner-icon"><UsersRound size={20} /></span><div><strong>Good things happen when we learn together.</strong><p>Be kind, be curious, and share what’s working for you.</p></div><span className="skillx-banner-decoration">✦</span></div>
    <section className="skillx-section">
      <div className="section-title-row"><div><p className="eyebrow">YOUR NEXT STUDY BUDDY</p><h2>Meet curious learners</h2></div><div className="search-field"><Search size={16} /><input id="skillx-search" name="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search students or skills" /></div></div>
      {filteredStudents.length ? <div className="student-grid">{filteredStudents.slice(0, 6).map((student) => {
        const connStatus = connections?.find((c) => c.otherId === student.userId)?.status;
        return <Card className="student-card" key={student.userId}>
          <div className="student-card-top">
            <span className="student-avatar">{student.avatarUrl ? <img src={student.avatarUrl} alt="" /> : student.displayName.slice(0, 1).toUpperCase()}</span>
            {connStatus === 'accepted' ? (
              <span className="connection-status">Connected</span>
            ) : connStatus === 'pending' ? (
              <span className="connection-status">Pending</span>
            ) : (
              <button className="button button-secondary connect-button" onClick={() => void perform('/skillx/connections', 'POST', { addresseeId: student.userId })}>Connect <ArrowRight size={14} /></button>
            )}
          </div>
          <h3>{student.displayName}</h3>
          <p className="student-bio">{student.bio || 'Curious about learning and sharing new ideas.'}</p>
          <div className="student-skills">{student.skills.slice(0, 4).map((skill) => <span className={`skill-tag skill-${skill.type}`} key={`${skill.type}-${skill.name}`}>{skill.type === 'offered' ? 'Can share' : 'Learning'} · {skill.name}</span>)}</div>
        </Card>;
      })}</div> : <Card><EmptyState title="No learners match just yet"><p>Try a different search or check back as more students join NOVA.</p></EmptyState></Card>}
    </section>
    {connections?.length ? <section className="skillx-section">
      <div className="section-title-row"><div><p className="eyebrow">LEARNERS IN YOUR CIRCLE</p><h2>Connections & exchanges</h2></div></div>
      <div className="connection-list">{connections.map((connection) => <Card className="connection-card" key={connection.id}><span className="student-avatar">{connection.otherName.slice(0, 1).toUpperCase()}</span><div className="connection-details"><strong>{connection.otherName}</strong><small>{connection.status === 'accepted' ? 'Connected student' : connection.direction === 'incoming' ? 'Connection request waiting' : 'Request sent'}</small></div>{connection.canReview ? <button className="subtle-link" onClick={() => setReviewConnection(reviewConnection === connection.id ? '' : connection.id)}>Leave feedback <ArrowRight size={14} /></button> : connection.status === 'accepted' ? <span className="connection-status">Connected</span> : <span className="connection-status">Pending</span>}
        {reviewConnection === connection.id && <form className="connection-review-form" onSubmit={(event) => void submitReview(event, connection)}><Field label="How was your skill exchange?"><select id={`review-rating-${connection.id}`} name="rating" value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))}><option value={5}>5 — Great experience</option><option value={4}>4 — Good experience</option><option value={3}>3 — Positive experience</option><option value={2}>2 — Could be better</option><option value={1}>1 — Needs improvement</option></select></Field><Field label="A few helpful words (optional)"><input id={`review-comment-${connection.id}`} name="comment" maxLength={1000} value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} placeholder="Share respectful, constructive feedback" /></Field><Button disabled={busy}>{busy ? 'Saving…' : 'Share feedback'} <ArrowRight size={14} /></Button></form>}
      </Card>)}</div>
    </section> : null}
    <section className="skillx-section">
      <div className="section-title-row"><div><p className="eyebrow">MAKE A LITTLE ROOM TO COLLABORATE</p><h2>Study groups</h2></div><Button variant="secondary" onClick={() => setShowGroupForm((value) => !value)}><Plus size={16} /> Start a group</Button></div>
      {showGroupForm && <Card className="inline-form-card"><form className="group-form" onSubmit={createGroup}><Field label="Group name"><input id="group-name" name="groupName" required maxLength={100} value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="e.g. Frontend friends" /></Field><Field label="Learning topic"><input id="group-topic" name="groupTopic" required maxLength={120} value={groupTopic} onChange={(event) => setGroupTopic(event.target.value)} placeholder="What are you learning together?" /></Field><Field label="A few details"><input id="group-description" name="groupDescription" value={groupDescription} maxLength={500} onChange={(event) => setGroupDescription(event.target.value)} placeholder="What should learners know?" /></Field><Button disabled={busy}>{busy ? 'Starting…' : 'Create group'}</Button></form></Card>}
      {selectedGroup ? <GroupChat group={selectedGroup} onClose={() => setSelectedGroup(null)} /> : data?.groups.length ? <div className="group-grid">{data.groups.slice(0, 6).map((group) => <Card className="group-card" key={group.id}><span className="group-card-icon"><Users size={19} /></span><span className="group-topic">{group.topic || 'Study group'}</span><h3>{group.name}</h3><p>{group.description || 'A space to learn, ask questions, and share your progress.'}</p><div className="group-card-footer"><div className="flex items-center gap-2"><span><UsersRound size={14} /> {data.memberCountsAvailable === false ? 'Member count unavailable' : `${group.memberCount} learners`}</span><span className="text-[10px] font-bold text-[#790b13] bg-[#faf4ed] px-1.5 py-0.5 rounded border border-[#eadccd] inline-flex items-center gap-1"><Mic size={10} /> Voice Chat</span></div>{group.isMember ? <button className="subtle-link" onClick={() => setSelectedGroup(group)}>Open voice group chat <ArrowRight size={14} /></button> : <button className="subtle-link" onClick={() => void perform(`/skillx/groups/${group.id}/join`, 'POST')}>Join group <ArrowRight size={14} /></button>}</div></Card>)}</div> : <Card><EmptyState title="A group for every learning goal"><p>Start a study group or be the first to explore one.</p></EmptyState></Card>}
    </section>
    <section className="skillx-section">
      <div className="section-title-row"><div><p className="eyebrow">A LITTLE KNOWLEDGE GOES A LONG WAY</p><h2>Community board</h2></div><span className="community-label"><BookOpen size={15} /> Share with care</span></div>
      <Card className="post-compose-card">
        <div className="flex items-center justify-between mb-2 pb-2 border-b border-[#eadccd]/60">
          <p className="eyebrow">SHARE A LEARNING DISCOVERY</p>
          <button
            type="button"
            onClick={() => {
              if (postVoice.voiceState === 'listening') {
                postVoice.stopListening();
              } else {
                void postVoice.startListening();
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
              postVoice.voiceState === 'listening'
                ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
                : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
            }`}
            title="Dictate your post with voice to save time"
          >
            <Mic size={13} className={postVoice.voiceState === 'listening' ? 'animate-pulse' : ''} />
            <span>{postVoice.voiceState === 'listening' ? 'Listening... Speak your post' : 'Dictate with Voice'}</span>
          </button>
        </div>
        <form onSubmit={createPost}>
          <textarea
            id="skillx-post-text"
            name="postContent"
            required
            maxLength={5000}
            value={postText}
            onChange={(event) => setPostText(event.target.value)}
            placeholder="What have you been learning lately? Speak with voice or type..."
          />
          <div>
            <span>Keep it kind and helpful.</span>
            <Button disabled={busy || !postText.trim()}>
              {busy ? 'Sharing…' : 'Share a post'} <ArrowRight size={15} />
            </Button>
          </div>
        </form>
      </Card>
      {data?.posts.length ? <div className="post-list">{data.posts.map((post) => <CommunityPost post={post} key={post.id} refresh={() => setRefresh((value) => value + 1)} />)}</div> : <Card><EmptyState title="Your community starts with a hello"><p>Share a learning win, a question, or a helpful resource.</p></EmptyState></Card>}
    </section>
  </div>;
}
