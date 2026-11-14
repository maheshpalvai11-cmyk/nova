import { useState } from 'react';
import { Bell, Check, CheckCheck, MessageCircle, Sparkles, UsersRound, X } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { api } from '../services/api';
import { useApiData } from '../hooks/useApiData';

type Notification = { id: string; kind: string; title: string; body: string; data: { groupId?: string; connectionId?: string }; readAt: string | null; createdAt: string };
const iconByKind: Record<string, typeof Bell> = { group: UsersRound, message: MessageCircle, milestone: Sparkles, community: MessageCircle };

export function NotificationsPage() {
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error } = useApiData<Notification[]>('/notifications', refresh);
  const unread = data?.filter((item) => !item.readAt).length ?? 0;
  const [actionError, setActionError] = useState('');
  async function markRead(id: string) {
    setActionError('');
    try { await api(`/notifications/${id}/read`, { method: 'PUT' }); setRefresh((value) => value + 1); }
    catch (caught) { setActionError(caught instanceof Error ? caught.message : 'Could not update this notification.'); }
  }
  async function markAllRead() {
    setActionError('');
    try { await api('/notifications/read-all', { method: 'PUT' }); setRefresh((value) => value + 1); }
    catch (caught) { setActionError(caught instanceof Error ? caught.message : 'Could not update your notifications.'); }
  }
  async function answerInvitation(notification: Notification, accept: boolean) {
    if (!notification.data.groupId) return;
    setActionError('');
    try {
      await api(`/skillx/groups/${notification.data.groupId}/invitations${accept ? '/accept' : ''}`, {
        method: accept ? 'PUT' : 'DELETE',
      });
      await api(`/notifications/${notification.id}/read`, { method: 'PUT' });
      setRefresh((value) => value + 1);
    } catch (caught) { setActionError(caught instanceof Error ? caught.message : 'Could not respond to this invitation.'); }
  }
  async function answerConnection(notification: Notification, accept: boolean) {
    if (!notification.data.connectionId) return;
    setActionError('');
    try {
      await api(`/skillx/connections/${notification.data.connectionId}/${accept ? 'accept' : 'decline'}`, { method: 'PUT' });
      await api(`/notifications/${notification.id}/read`, { method: 'PUT' });
      setRefresh((value) => value + 1);
    } catch (caught) { setActionError(caught instanceof Error ? caught.message : 'Could not respond to this connection request.'); }
  }
  return <div className="page-stack">
    <PageHeader eyebrow="A LITTLE SOMETHING TO KNOW" title="Notifications" description="Learning reminders and updates from your NOVA community." action={unread > 0 ? <Button variant="secondary" onClick={() => void markAllRead()}><CheckCheck size={16} /> Mark all read</Button> : undefined} />
    {error && <ErrorState message={error} />}{actionError && <ErrorState message={actionError} />}
    <Card className="notifications-card"><div className="notifications-heading"><div><h2>Your updates</h2><p>{unread ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'You’re all caught up.'}</p></div><span className="notification-heading-icon"><Bell size={18} /></span></div>
      {loading ? <LoadingState /> : data?.length ? <div className="notifications-list">{data.map((notification) => { const Icon = iconByKind[notification.kind] ?? Bell; return <article className={`notification-row${notification.readAt ? '' : ' unread'}`} key={notification.id}><span className="notification-icon"><Icon size={17} /></span><div className="notification-content"><strong>{notification.title}</strong>{notification.body && <p>{notification.body}</p>}<small>{new Date(notification.createdAt).toLocaleString()}</small></div>{notification.kind === 'group' && notification.data.groupId ? <div className="notification-actions"><button className="mark-read-button" onClick={() => void answerInvitation(notification, true)}><Check size={14} /> Accept</button><button className="icon-button" aria-label="Decline invitation" onClick={() => void answerInvitation(notification, false)}><X size={14} /></button></div> : notification.kind === 'connection' && notification.data.connectionId ? <div className="notification-actions"><button className="mark-read-button" onClick={() => void answerConnection(notification, true)}><Check size={14} /> Accept</button><button className="icon-button" aria-label="Decline connection request" onClick={() => void answerConnection(notification, false)}><X size={14} /></button></div> : !notification.readAt && <button className="mark-read-button" onClick={() => void markRead(notification.id)}><Check size={14} /> Mark read</button>}</article>; })}</div> : <EmptyState title="Nothing new right now"><p>We’ll keep your important learning updates here.</p></EmptyState>}
    </Card>
  </div>;
}
