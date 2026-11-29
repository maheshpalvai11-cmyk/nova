import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Bookmark, FileText, Link2, Plus, Trash2, Video } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';

type Resource = { id: string; title: string; url: string | null; resourceType: string; notes: string; createdAt: string };
const resourceIcons: Record<string, typeof Bookmark> = { note: FileText, link: Link2, video: Video, reference: Bookmark };

export function ResourcesPage() {
  const [refresh, setRefresh] = useState(0);
  const { data: resources, loading, error } = useApiData<Resource[]>('/resources', refresh);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [type, setType] = useState('note');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setActionError('');
    try {
      await api('/resources', { method: 'POST', body: jsonBody({ title: title.trim(), url: url.trim() || undefined, resourceType: type, notes: notes.trim() }) });
      setTitle(''); setUrl(''); setNotes(''); setShowForm(false); setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not save your resource.');
    } finally { setBusy(false); }
  }

  async function remove(id: string) {
    setActionError('');
    try { await api(`/resources/${id}`, { method: 'DELETE' }); setRefresh((value) => value + 1); }
    catch (caught) { setActionError(caught instanceof Error ? caught.message : 'Could not remove this resource.'); }
  }

  return <div className="page-stack">
    <PageHeader eyebrow="YOUR PERSONAL LIBRARY" title="Saved resources" description="Keep useful links, notes, videos, and references close at hand." action={<Button onClick={() => setShowForm((value) => !value)}><Plus size={16} /> Save a resource</Button>} />
    {error && <ErrorState message={error} />}{actionError && <ErrorState message={actionError} />}
    {showForm && <Card className="resource-form-card"><div className="card-heading"><div><p className="eyebrow">KEEP SOMETHING CLOSE</p><h2>Add to your library</h2></div></div><form className="resource-form" onSubmit={save}><div className="form-grid"><Field label="Title"><input id="resource-title" name="title" required maxLength={180} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give this resource a name" /></Field><Field label="Type"><select id="resource-type" name="type" value={type} onChange={(event) => setType(event.target.value)}><option value="note">Note</option><option value="link">Link</option><option value="video">Video</option><option value="reference">Reference</option></select></Field></div><Field label="URL (optional)"><input id="resource-url" name="url" type="url" maxLength={2000} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" /></Field><Field label="Your notes (optional)"><textarea id="resource-notes" name="notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={3000} placeholder="Why is this useful to you?" rows={3} /></Field><div className="form-footer"><span>Only you can see your saved resources.</span><Button disabled={busy}>{busy ? 'Saving…' : 'Save resource'} <Bookmark size={15} /></Button></div></form></Card>}
    {loading ? <LoadingState /> : resources?.length ? <div className="resources-grid">{resources.map((resource) => { const Icon = resourceIcons[resource.resourceType] ?? Bookmark; return <Card className="resource-card" key={resource.id}><div className="resource-card-top"><span className="resource-icon"><Icon size={18} /></span><span className="resource-type">{resource.resourceType}</span><button className="icon-button" aria-label={`Delete ${resource.title}`} onClick={() => void remove(resource.id)}><Trash2 size={15} /></button></div><h3>{resource.title}</h3>{resource.notes && <p>{resource.notes}</p>}{resource.url && <a className="resource-open-link" href={resource.url} target="_blank" rel="noreferrer">Open resource <ArrowUpRight size={15} /></a>}<small className="resource-date">Saved {new Date(resource.createdAt).toLocaleDateString()}</small></Card>; })}</div> : <Card><EmptyState title="A little corner for things worth keeping"><p>Save helpful links, videos, lesson notes, or references as you learn.</p><Button onClick={() => setShowForm(true)}><Plus size={16} /> Save your first resource</Button></EmptyState></Card>}
  </div>;
}
