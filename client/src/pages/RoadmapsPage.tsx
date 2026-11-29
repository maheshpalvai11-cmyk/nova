import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight, BookOpen, Check, ChevronDown, ChevronUp, Clock3,
  Mic, Plus, Target, Trash2, Volume2,
} from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader, ProgressBar } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { useVoiceTutor } from '../hooks/useVoiceTutor';

type RoadmapDay = { id: string; dayNumber: number; topic: string; objectives: string[]; concepts: string[]; explanation: string; practicalExample: string; practiceTask: string; estimatedMinutes: number; completedAt?: string };
type Roadmap = { id: string; title: string; goal: string; currentLevel: string; dailyStudyMinutes: number; durationDays: number; status: string; days: RoadmapDay[]; daysCount?: number; completedDays?: number };

export function RoadmapsPage() {
  const [refresh, setRefresh] = useState(0);
  const { data: roadmaps, loading, error } = useApiData<Roadmap[]>('/roadmaps', refresh);
  const [showForm, setShowForm] = useState(false);
  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState('beginner');
  const [minutes, setMinutes] = useState(30);
  const [durationDays, setDurationDays] = useState(14);
  const [language, setLanguage] = useState('English');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [dictating, setDictating] = useState(false);

  // Initialize Voice Tutor for dictation & read-aloud
  const voice = useVoiceTutor({
    autoSubmit: false,
    onTranscriptComplete: (spokenText) => {
      setDictating(false);
      const clean = spokenText.trim();
      if (!clean) return;

      const lower = clean.toLowerCase();
      // Parse days
      if (lower.includes('7 day') || lower.includes('seven day')) setDurationDays(7);
      else if (lower.includes('15 day') || lower.includes('fifteen day') || lower.includes('14 day') || lower.includes('two week')) setDurationDays(14);
      else if (lower.includes('21 day')) setDurationDays(21);
      else if (lower.includes('30 day') || lower.includes('month')) setDurationDays(30);
      else if (lower.includes('60 day')) setDurationDays(60);

      // Parse level
      if (lower.includes('advanced')) setLevel('advanced');
      else if (lower.includes('intermediate')) setLevel('intermediate');
      else if (lower.includes('beginner') || lower.includes('starting') || lower.includes('scratch')) setLevel('beginner');

      // Parse minutes
      if (lower.includes('15 min')) setMinutes(15);
      else if (lower.includes('30 min')) setMinutes(30);
      else if (lower.includes('45 min')) setMinutes(45);
      else if (lower.includes('1 hour') || lower.includes('60 min')) setMinutes(60);
      else if (lower.includes('90 min')) setMinutes(90);

      // Clean goal title
      const extractedGoal = clean
        .replace(/^(create|make|generate|build|i want to learn|plan for)\s+(a|an)?\s*/i, '')
        .replace(/\s+(for|in)\s+(\d+|seven|fourteen|fifteen|twenty-one|thirty)\s+days.*/i, '')
        .replace(/\s+for\s+(beginners?|intermediates?|advanced).*/i, '')
        .trim();

      setGoal(extractedGoal || clean);
    },
    onError: (errMsg) => {
      setDictating(false);
      setFormError(errMsg);
    },
  });

  const activeCount = useMemo(() => roadmaps?.filter((item) => item.status === 'active').length ?? 0, [roadmaps]);

  function handleVoiceDictationToggle() {
    setFormError('');
    if (voice.voiceState === 'listening') {
      voice.stopListening();
      setDictating(false);
    } else {
      setDictating(true);
      void voice.startListening();
    }
  }

  async function createRoadmap(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setFormError('');
    try {
      const createdGoal = goal.trim();
      await api('/roadmaps', {
        method: 'POST',
        body: jsonBody({
          goal: createdGoal,
          currentLevel: level,
          dailyStudyMinutes: minutes,
          durationDays,
          preferredLanguage: language,
        }),
      });
      setGoal('');
      setShowForm(false);
      setRefresh((value) => value + 1);

      // Spoken voice feedback
      voice.speak(`Your ${durationDays}-day learning roadmap for ${createdGoal} has been generated! Day 1 covers foundational concepts.`);
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not create your roadmap.');
    } finally {
      setBusy(false);
    }
  }

  async function markComplete(roadmapId: string, dayId: string, completed: boolean) {
    setActionError('');
    try {
      await api(`/roadmaps/${roadmapId}/days/${dayId}/complete`, { method: 'PUT', body: jsonBody({ completed }) });
      setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not update lesson progress.');
    }
  }

  async function removeRoadmap(id: string) {
    if (!window.confirm('Delete this roadmap and its saved days?')) return;
    setActionError('');
    try {
      await api(`/roadmaps/${id}`, { method: 'DELETE' });
      setRefresh((value) => value + 1);
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : 'Could not delete the roadmap.');
    }
  }

  return <div className="page-stack">
    <PageHeader
      eyebrow={activeCount ? `${activeCount} ACTIVE LEARNING PATHS` : 'YOUR LEARNING PATHS'}
      title="Roadmaps"
      description="Make a big learning goal feel manageable, one deliberate day at a time."
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setShowForm(true);
              handleVoiceDictationToggle();
            }}
          >
            <Mic size={15} /> Voice Create
          </Button>
          <Button onClick={() => setShowForm((value) => !value)}>
            <Plus size={16} /> Create roadmap
          </Button>
        </div>
      }
    />
    {showForm && (
      <Card className="roadmap-create-card">
        <div className="card-heading">
          <div>
            <p className="eyebrow">A PLAN MADE FOR YOU</p>
            <h2>What would you like to learn?</h2>
          </div>
        </div>
        {formError && <ErrorState message={formError} />}

        {dictating && (
          <div className="mb-3 p-3 rounded-xl bg-[#faf4ed] border border-[#eadccd] flex items-center justify-between text-xs text-ink animate-fadeIn">
            <span className="flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-[#790b13] animate-ping" />
              Listening... Say: <em>"Create a 15-day roadmap for Python for beginners, 30 minutes a day"</em>
            </span>
            <button
              type="button"
              onClick={handleVoiceDictationToggle}
              className="font-bold text-[#790b13] hover:underline"
            >
              Done speaking
            </button>
          </div>
        )}

        <form onSubmit={createRoadmap} className="roadmap-form">
          <div className="field">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="roadmap-goal" className="font-semibold text-xs text-ink">Learning goal</label>
              <button
                type="button"
                onClick={handleVoiceDictationToggle}
                className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border font-semibold transition-all ${
                  dictating
                    ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
                    : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
                }`}
              >
                <Mic size={13} />
                <span>{dictating ? 'Listening...' : 'Dictate with Voice'}</span>
              </button>
            </div>
            <input
              id="roadmap-goal"
              name="goal"
              required
              maxLength={160}
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
              placeholder="e.g. Python for Web Development, React Architecture, or Data Structures"
            />
          </div>

          <div className="form-grid form-grid-three">
            <Field label="Starting level">
              <select id="roadmap-level-select" name="level" value={level} onChange={(event) => setLevel(event.target.value)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </Field>
            <Field label="Time each day">
              <select id="roadmap-minutes-select" name="minutes" value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>1 hour</option>
                <option value={90}>1.5 hours</option>
              </select>
            </Field>
            <Field label="Learning duration">
              <select id="roadmap-duration-select" name="durationDays" value={durationDays} onChange={(event) => setDurationDays(Number(event.target.value))}>
                <option value={7}>7 days</option>
                <option value={14}>14 days</option>
                <option value={21}>21 days</option>
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
                <option value={90}>90 days</option>
              </select>
            </Field>
          </div>
          <Field label="Preferred learning language">
            <input id="roadmap-language" name="language" value={language} maxLength={40} onChange={(event) => setLanguage(event.target.value)} />
          </Field>
          <div className="form-footer">
            <span>Thoughtful steps, sized to fit your day.</span>
            <Button disabled={busy}>
              {busy ? 'Creating your plan…' : 'Generate my roadmap'} <ArrowRight size={16} />
            </Button>
          </div>
        </form>
      </Card>
    )}
    {actionError && <ErrorState message={actionError} />}
    {loading ? <LoadingState /> : error ? <ErrorState message={error} /> : !roadmaps?.length ? <Card><EmptyState title="You haven’t made a roadmap yet"><p>Start with something you’re curious about. NOVA will help break it into daily steps.</p><Button onClick={() => setShowForm(true)}><Plus size={16} /> Create your first roadmap</Button></EmptyState></Card> : <div className="roadmap-cards">{roadmaps.map((roadmap) => {
      const days = roadmap.days ?? [];
      const completed = roadmap.completedDays ?? days.filter((day) => day.completedAt).length;
      const progress = days.length ? Math.round((completed / (roadmap.daysCount ?? days.length)) * 100) : 0;
      const isExpanded = expanded === roadmap.id;
      return <Card className="roadmap-card" key={roadmap.id}>
        <div className="roadmap-card-top"><span className="roadmap-card-icon"><Target size={20} /></span><span className={`status-pill status-${roadmap.status}`}>{roadmap.status}</span><button className="icon-button roadmap-delete" aria-label={`Delete ${roadmap.title}`} onClick={() => void removeRoadmap(roadmap.id)}><Trash2 size={16} /></button></div>
        <h2>{roadmap.title}</h2><p className="roadmap-goal">{roadmap.goal}</p>
        <div className="roadmap-card-meta"><span><Clock3 size={14} /> {roadmap.dailyStudyMinutes} min/day</span><span><BookOpen size={14} /> {roadmap.durationDays} days</span><span>{completed}/{roadmap.daysCount ?? days.length} complete</span></div>
        <ProgressBar value={progress} />
        <div className="roadmap-progress-copy"><span>Your progress</span><strong>{progress}%</strong></div>
        <button className="roadmap-expand" onClick={() => setExpanded(isExpanded ? null : roadmap.id)}>{isExpanded ? 'Hide your day-by-day plan' : 'Explore your day-by-day plan'} {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}</button>
        {isExpanded && <div className="roadmap-days">{days.length ? days.map((day) => <article className={`roadmap-day${day.completedAt ? ' day-complete' : ''}`} key={day.id}>
          <div className="day-marker">{day.completedAt ? <Check size={14} /> : String(day.dayNumber).padStart(2, '0')}</div>
          <div className="day-content">
            <div className="day-heading">
              <div>
                <span className="day-caption">DAY {day.dayNumber}</span>
                <h3>{day.topic}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="px-2.5 py-1 text-xs font-semibold text-[#790b13] bg-[#faf4ed] hover:bg-[#f4dec6] border border-[#eadccd] rounded-md inline-flex items-center gap-1 transition-colors"
                  onClick={() => {
                    voice.speak(`Day ${day.dayNumber}: ${day.topic}. ${day.explanation}. Practical task: ${day.practiceTask || 'Practice this in code'}.`);
                  }}
                  title="Listen to day plan"
                >
                  <Volume2 size={13} />
                  <span>Listen</span>
                </button>
                <span className="day-time"><Clock3 size={13} /> {day.estimatedMinutes} min</span>
              </div>
            </div>
            <details><summary>Learning objectives and practice</summary><p>{day.explanation}</p>{day.objectives?.length > 0 && <ul>{day.objectives.map((objective) => <li key={objective}>{objective}</li>)}</ul>}{day.practicalExample && <p><strong>Example:</strong> {day.practicalExample}</p>}{day.practiceTask && <p><strong>Try it:</strong> {day.practiceTask}</p>}</details>
            <button className={`day-complete-button${day.completedAt ? ' is-complete' : ''}`} onClick={() => void markComplete(roadmap.id, day.id, !day.completedAt)}>{day.completedAt ? 'Completed' : 'Mark day complete'} <Check size={14} /></button>
          </div>
        </article>) : <LoadingState label="Loading your roadmap days…" />}</div>}
      </Card>;
    })}</div>}
  </div>;
}
