import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Heart, MessageCircle, Plus, Search, Send, Users, UsersRound } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { supabase } from '../config/supabase';
import { useAuth } from '../contexts/AuthContext';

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
    <div className="post-actions">
      <button className={post.likedByMe ? 'liked' : ''} onClick={() => void api(`/skillx/posts/${post.id}/like`, { method: post.likedByMe ? 'DELETE' : 'POST' }).then(refresh).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'The post could not be updated.'))}><Heart size={16} /> {post.likeCount} {post.likeCount === 1 ? 'appreciation' : 'appreciations'}</button>
      <button onClick={() => setCommentsOpen((open) => !open)}><MessageCircle size={16} /> {post.commentCount} comments</button>
    </div>
    {error && <ErrorState message={error} />}
    {commentsOpen && <div className="post-comments">
      {commentsLoading ? <LoadingState label="Loading comments…" /> : comments.length ? comments.map((comment) => <div className="post-comment" key={comment.id}><span>{comment.displayName.slice(0, 1).toUpperCase()}</span><div><strong>{comment.displayName}<small>{new Date(comment.createdAt).toLocaleDateString()}</small></strong><p>{comment.content}</p></div></div>) : <p className="muted-copy">No comments yet. You can start a thoughtful conversation.</p>}
      <form className="comment-form" onSubmit={submitComment}><input id={`post-comment-${post.id}`} name="comment" value={draft} maxLength={5000} onChange={(event) => setDraft(event.target.value)} placeholder="Write a kind, helpful comment…" /><Button disabled={busy || !draft.trim()}>{busy ? 'Sharing…' : 'Comment'} <ArrowRight size={14} /></Button></form>
    </div>}
  </Card>;
}

function GroupChat({ group, onClose }: { group: Group; onClose: () => void }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const loadMessages = () => api<GroupMessage[]>(`/skillx/groups/${group.id}/messages`).then((items) => {
      if (active) setMessages(items);
    }).catch((caught: unknown) => {
      if (active) setError(caught instanceof Error ? caught.message : 'Group messages could not be loaded.');
    });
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
  }, [group.id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    setBusy(true); setError('');
    try {
      await api(`/skillx/groups/${group.id}/messages`, { method: 'POST', body: jsonBody({ content }) });
      setDraft('');
      const updated = await api<GroupMessage[]>(`/skillx/groups/${group.id}/messages`);
      setMessages(updated);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your message could not be sent.');
    } finally { setBusy(false); }
  }

  return <Card className="group-chat-card">
    <div className="group-chat-header"><button className="subtle-link" onClick={onClose}><ArrowLeft size={15} /> Back to groups</button><div><h2>{group.name}</h2><p>{group.topic} · {group.memberCount} learners</p></div><span className="chat-online"><i /> Group space</span></div>
    {error && <ErrorState message={error} />}
    <div className="group-chat-messages">{messages.length ? messages.map((message) => <div className={`group-message${message.senderId === user?.id ? ' own-message' : ''}`} key={message.id}><span>{message.senderName.slice(0, 1).toUpperCase()}</span><div><strong>{message.senderId === user?.id ? 'You' : message.senderName}<small>{new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small></strong><p>{message.content}</p></div></div>) : <EmptyState title="A fresh page for your group"><p>Share a question or a helpful thought to get things started.</p></EmptyState>}<div ref={bottomRef} /></div>
    <form className="group-chat-composer" onSubmit={send}><input id={`group-msg-${group.id}`} name="groupMessage" value={draft} maxLength={10000} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message to your group…" /><Button disabled={busy || !draft.trim()} aria-label="Send group message"><Send size={15} /></Button></form>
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
      {selectedGroup ? <GroupChat group={selectedGroup} onClose={() => setSelectedGroup(null)} /> : data?.groups.length ? <div className="group-grid">{data.groups.slice(0, 6).map((group) => <Card className="group-card" key={group.id}><span className="group-card-icon"><Users size={19} /></span><span className="group-topic">{group.topic || 'Study group'}</span><h3>{group.name}</h3><p>{group.description || 'A space to learn, ask questions, and share your progress.'}</p><div className="group-card-footer"><span><UsersRound size={14} /> {data.memberCountsAvailable === false ? 'Member count unavailable' : `${group.memberCount} learners`}</span>{group.isMember ? <button className="subtle-link" onClick={() => setSelectedGroup(group)}>Open group chat <ArrowRight size={14} /></button> : <button className="subtle-link" onClick={() => void perform(`/skillx/groups/${group.id}/join`, 'POST')}>Join group <ArrowRight size={14} /></button>}</div></Card>)}</div> : <Card><EmptyState title="A group for every learning goal"><p>Start a study group or be the first to explore one.</p></EmptyState></Card>}
    </section>
    <section className="skillx-section">
      <div className="section-title-row"><div><p className="eyebrow">A LITTLE KNOWLEDGE GOES A LONG WAY</p><h2>Community board</h2></div><span className="community-label"><BookOpen size={15} /> Share with care</span></div>
      <Card className="post-compose-card"><form onSubmit={createPost}><textarea id="skillx-post-text" name="postContent" required maxLength={5000} value={postText} onChange={(event) => setPostText(event.target.value)} placeholder="What have you been learning lately?" /><div><span>Keep it kind and helpful.</span><Button disabled={busy || !postText.trim()}>{busy ? 'Sharing…' : 'Share a post'} <ArrowRight size={15} /></Button></div></form></Card>
      {data?.posts.length ? <div className="post-list">{data.posts.map((post) => <CommunityPost post={post} key={post.id} refresh={() => setRefresh((value) => value + 1)} />)}</div> : <Card><EmptyState title="Your community starts with a hello"><p>Share a learning win, a question, or a helpful resource.</p></EmptyState></Card>}
    </section>
  </div>;
}
