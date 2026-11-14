import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, BookOpen, Check, ChevronDown, Clock3, Lightbulb, Sparkles } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';

type RoadmapDay = { id: string; dayNumber: number; topic: string; explanation: string; objectives: string[]; concepts: string[]; practicalExample: string; practiceTask: string; estimatedMinutes: number };
type Roadmap = { id: string; title: string; days: RoadmapDay[] };
type Lesson = { id: string; title: string; topic: string; content: { explanation?: string; concepts?: string[]; example?: string; exercises?: string[]; resources?: Array<{ title: string; url: string }> }; estimatedMinutes: number; progress?: { completedAt: string | null } };

export function LearnPage() {
  const { data: roadmaps, loading, error } = useApiData<Roadmap[]>('/roadmaps');
  const [searchParams] = useSearchParams();
  const deepLinkHandled = useRef(false);
  const [roadmapId, setRoadmapId] = useState(() => searchParams.get('roadmapId') ?? '');
  const [dayId, setDayId] = useState(() => searchParams.get('dayId') ?? '');
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [lessonLoading, setLessonLoading] = useState(false);
  const [lessonError, setLessonError] = useState('');
  const [customTopic, setCustomTopic] = useState('');
  const [duration, setDuration] = useState(30);
  const [difficulty, setDifficulty] = useState('beginner');
  const [custom, setCustom] = useState(false);
  const selectedRoadmap = roadmaps?.find((roadmap) => roadmap.id === roadmapId);
  const selectedDay = selectedRoadmap?.days.find((day) => day.id === dayId);
  const days = useMemo(() => selectedRoadmap?.days ?? [], [selectedRoadmap]);

  useEffect(() => {
    if (!roadmaps || deepLinkHandled.current) return;
    deepLinkHandled.current = true;
    const targetRoadmap = roadmaps.find((roadmap) => roadmap.id === searchParams.get('roadmapId'));
    const targetDay = targetRoadmap?.days.find((day) => day.id === searchParams.get('dayId'));
    if (targetRoadmap && targetDay) {
      setRoadmapId(targetRoadmap.id);
      void loadLesson(targetDay);
    }
  }, [roadmaps, searchParams]);

  async function loadLesson(day: RoadmapDay) {
    setLessonLoading(true);
    setLessonError('');
    setLesson(null);
    setDayId(day.id);
    try {
      const result = await api<Lesson>('/lessons/generate', { method: 'POST', body: jsonBody({ roadmapDayId: day.id }) });
      setLesson(result);
    } catch (caught) {
      setLessonError(caught instanceof Error ? caught.message : 'Could not load this lesson.');
    } finally {
      setLessonLoading(false);
    }
  }

  async function createCustomLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLessonLoading(true);
    setLessonError('');
    setLesson(null);
    try {
      const result = await api<Lesson>('/lessons/generate', { method: 'POST', body: jsonBody({ topic: customTopic.trim(), estimatedMinutes: duration, difficulty }) });
      setLesson(result);
    } catch (caught) {
      setLessonError(caught instanceof Error ? caught.message : 'Could not create your lesson.');
    } finally {
      setLessonLoading(false);
    }
  }

  async function completeLesson() {
    if (!lesson) return;
    setLessonError('');
    try {
      const result = await api<Lesson>(`/lessons/${lesson.id}/complete`, { method: 'POST', body: jsonBody({ minutesSpent: lesson.estimatedMinutes }) });
      setLesson({ ...lesson, progress: result.progress });
    } catch (caught) {
      setLessonError(caught instanceof Error ? caught.message : 'Could not save your lesson progress.');
    }
  }

  return <div className="page-stack">
    <PageHeader eyebrow="ONE DAY AT A TIME" title="Daily learning" description="A quiet place to focus, explore, and make something click." />
    {error && <ErrorState message={error} />}
    {loading ? <LoadingState /> : <div className="learning-layout">
      <Card className="learning-picker">
        <div className="card-heading"><div><p className="eyebrow">PICK UP A THREAD</p><h2>Choose a lesson</h2></div><BookOpen size={18} className="heading-icon" /></div>
        <button className={`learning-tab${!custom ? ' active' : ''}`} onClick={() => setCustom(false)}>From a roadmap</button>
        <button className={`learning-tab${custom ? ' active' : ''}`} onClick={() => setCustom(true)}>Explore a topic</button>
        {!custom ? <div className="roadmap-day-picker">
          {!roadmaps?.length ? <EmptyState title="Make a roadmap first"><p>Your roadmap will give you a clear next lesson to open.</p></EmptyState> : <>
            <Field label="Learning path"><select value={roadmapId} onChange={(event) => { setRoadmapId(event.target.value); setDayId(''); setLesson(null); }}><option value="">Choose a roadmap</option>{roadmaps.map((roadmap) => <option value={roadmap.id} key={roadmap.id}>{roadmap.title}</option>)}</select></Field>
            {selectedRoadmap && <div className="day-picker-list">{days.map((day) => <button key={day.id} className={`day-picker-item${dayId === day.id ? ' active' : ''}`} onClick={() => void loadLesson(day)}><span className="day-picker-number">{String(day.dayNumber).padStart(2, '0')}</span><span><strong>{day.topic}</strong><small>Day {day.dayNumber} · {day.estimatedMinutes} min</small></span><ChevronDown size={16} /></button>)}</div>}
          </>}
        </div> : <form className="custom-lesson-form" onSubmit={createCustomLesson}>
          <p>Tell NOVA what’s on your mind and get a bite-sized learning session.</p>
          <Field label="What do you want to explore?"><input required maxLength={160} value={customTopic} onChange={(event) => setCustomTopic(event.target.value)} placeholder="e.g. How APIs work" /></Field>
          <Field label="Time you have"><select value={duration} onChange={(event) => setDuration(Number(event.target.value))}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option></select></Field>
          <Field label="Difficulty"><select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
          <Button type="submit" disabled={lessonLoading}>Create my lesson <Sparkles size={16} /></Button>
        </form>}
      </Card>
      <div className="lesson-content-column">
        {lessonError && <ErrorState message={lessonError} />}
        {lessonLoading ? <Card className="lesson-loading-card"><LoadingState label="Putting your lesson together…" /><p>NOVA is gathering the key ideas and a useful example.</p></Card> : lesson ? <Card className="lesson-card">
          <div className="lesson-topline"><span className="eyebrow">{selectedDay ? `DAY ${selectedDay.dayNumber} · YOUR ROADMAP` : 'CUSTOM LEARNING SESSION'}</span><span className="day-time"><Clock3 size={14} /> {lesson.estimatedMinutes} min</span></div>
          <h2>{lesson.title}</h2><p className="lesson-lede">{lesson.content.explanation ?? selectedDay?.explanation}</p>
          {lesson.content.concepts?.length ? <section className="lesson-section"><h3><span><Lightbulb size={16} /></span>Key ideas to keep</h3><ul className="lesson-bullet-list">{lesson.content.concepts.map((item) => <li key={item}>{item}</li>)}</ul></section> : selectedDay?.concepts?.length ? <section className="lesson-section"><h3><span><Lightbulb size={16} /></span>Key ideas to keep</h3><ul className="lesson-bullet-list">{selectedDay.concepts.map((item) => <li key={item}>{item}</li>)}</ul></section> : null}
          {(lesson.content.example || selectedDay?.practicalExample) && <section className="lesson-section"><h3>See it in action</h3><div className="lesson-example">{lesson.content.example ?? selectedDay?.practicalExample}</div></section>}
          {lesson.content.exercises?.length || selectedDay?.practiceTask ? <section className="lesson-section"><h3>Try it yourself</h3><ul className="lesson-bullet-list">{(lesson.content.exercises?.length ? lesson.content.exercises : selectedDay?.practiceTask ? [selectedDay.practiceTask] : []).map((exercise) => <li key={exercise}>{exercise}</li>)}</ul></section> : null}
          {lesson.content.resources?.length ? <section className="lesson-section"><h3>Keep exploring</h3>{lesson.content.resources.map((resource) => <a className="lesson-resource" key={resource.url} href={resource.url} target="_blank" rel="noreferrer">{resource.title} <ArrowRight size={14} /></a>)}</section> : null}
          <div className="lesson-end"><div><span className={lesson.progress?.completedAt ? 'lesson-check done' : 'lesson-check'}><Check size={15} /></span><span><strong>{lesson.progress?.completedAt ? 'This lesson is complete' : 'Ready when you are'}</strong><small>{lesson.progress?.completedAt ? 'Nice work making time to learn.' : 'Mark the lesson complete when you’re done.'}</small></span></div><Button disabled={Boolean(lesson.progress?.completedAt)} onClick={() => void completeLesson()}>{lesson.progress?.completedAt ? 'Completed' : 'Mark complete'} <Check size={15} /></Button></div>
        </Card> : selectedDay ? <Card className="lesson-placeholder"><span className="lesson-placeholder-icon"><BookOpen size={23} /></span><h2>{selectedDay.topic}</h2><p>{selectedDay.explanation}</p><Button onClick={() => void loadLesson(selectedDay)}>Open this day’s lesson <ArrowRight size={16} /></Button></Card> : <Card className="lesson-placeholder"><span className="lesson-placeholder-icon"><Sparkles size={23} /></span><h2>A little space to focus</h2><p>Choose a day from your roadmap, or create a custom lesson around something you’re curious about.</p></Card>}
      </div>
    </div>}
  </div>;
}
