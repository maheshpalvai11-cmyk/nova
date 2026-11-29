import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight, BookOpen, Check, ChevronDown, Clock3, Lightbulb,
  Mic, RotateCcw, Sparkles, Volume2, VolumeX,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { useVoiceTutor } from '../hooks/useVoiceTutor';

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
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [doubtText, setDoubtText] = useState('');
  const [doubtAnswer, setDoubtAnswer] = useState('');
  const [doubtLoading, setDoubtLoading] = useState(false);
  const [dictatingTopic, setDictatingTopic] = useState(false);
  const [dictatingDoubt, setDictatingDoubt] = useState(false);

  const selectedRoadmap = roadmaps?.find((roadmap) => roadmap.id === roadmapId);
  const selectedDay = selectedRoadmap?.days.find((day) => day.id === dayId);
  const days = useMemo(() => selectedRoadmap?.days ?? [], [selectedRoadmap]);

  // Voice engine for audio reading and spoken doubts
  const voice = useVoiceTutor({
    autoSubmit: false,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (!clean) return;

      if (dictatingTopic) {
        setCustomTopic(clean);
        setDictatingTopic(false);
      } else if (dictatingDoubt) {
        setDoubtText(clean);
        setDictatingDoubt(false);
        void askLessonDoubt(clean);
      }
    },
    onError: (errMsg) => {
      setLessonError(errMsg);
      setDictatingTopic(false);
      setDictatingDoubt(false);
    },
  });

  useEffect(() => {
    setIsPlayingAudio(voice.voiceState === 'speaking');
  }, [voice.voiceState]);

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

  function togglePlayLesson() {
    if (!lesson) return;
    if (isPlayingAudio) {
      voice.stopSpeaking();
    } else {
      const conceptsText = lesson.content.concepts?.length
        ? `Key ideas to keep: ${lesson.content.concepts.join('. ')}.`
        : '';
      const exampleText = (lesson.content.example || selectedDay?.practicalExample)
        ? `Here is an example: ${lesson.content.example || selectedDay?.practicalExample}.`
        : '';
      const script = `Today's lesson: ${lesson.title}. ${lesson.content.explanation ?? selectedDay?.explanation ?? ''}. ${conceptsText} ${exampleText}`;
      voice.speak(script);
    }
  }

  async function askLessonDoubt(question: string) {
    if (!question.trim() || doubtLoading) return;
    setDoubtLoading(true);
    setDoubtAnswer('');
    try {
      const topicContext = lesson?.title || selectedDay?.topic || 'this topic';
      const prompt = `Context: Current lesson is on "${topicContext}". Student doubt: "${question}". Explain simply and directly.`;
      const result = await api<{ answer: { content: string } }>('/ai/chat', {
        method: 'POST',
        body: jsonBody({
          message: prompt,
          voiceMode: true,
          language: voice.selectedLanguage,
        }),
      });
      setDoubtAnswer(result.answer.content);
      voice.speak(result.answer.content);
    } catch (err) {
      setLessonError(err instanceof Error ? err.message : 'Could not resolve doubt right now.');
    } finally {
      setDoubtLoading(false);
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
            <Field label="Learning path"><select id="learn-roadmap-select" name="roadmapId" value={roadmapId} onChange={(event) => { setRoadmapId(event.target.value); setDayId(''); setLesson(null); }}><option value="">Choose a roadmap</option>{roadmaps.map((roadmap) => <option value={roadmap.id} key={roadmap.id}>{roadmap.title}</option>)}</select></Field>
            {selectedRoadmap && <div className="day-picker-list">{days.map((day) => <button key={day.id} className={`day-picker-item${dayId === day.id ? ' active' : ''}`} onClick={() => void loadLesson(day)}><span className="day-picker-number">{String(day.dayNumber).padStart(2, '0')}</span><span><strong>{day.topic}</strong><small>Day {day.dayNumber} · {day.estimatedMinutes} min</small></span><ChevronDown size={16} /></button>)}</div>}
          </>}
        </div> : <form className="custom-lesson-form" onSubmit={createCustomLesson}>
          <p>Tell NOVA what’s on your mind and get a bite-sized learning session.</p>
          <div className="field">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="custom-topic" className="font-semibold text-xs text-ink">What do you want to explore?</label>
              <button
                type="button"
                onClick={() => {
                  setDictatingTopic(true);
                  void voice.startListening();
                }}
                className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md border font-semibold transition-all ${
                  dictatingTopic
                    ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
                    : 'bg-[#faf4ed] text-ink hover:text-[#790b13] border-[#eadccd]'
                }`}
              >
                <Mic size={13} />
                <span>{dictatingTopic ? 'Listening...' : 'Dictate'}</span>
              </button>
            </div>
            <input
              id="custom-topic"
              name="customTopic"
              required
              maxLength={160}
              value={customTopic}
              onChange={(event) => setCustomTopic(event.target.value)}
              placeholder="e.g. How Web APIs and WebSockets work"
            />
          </div>
          <Field label="Time you have"><select id="custom-duration-select" name="duration" value={duration} onChange={(event) => setDuration(Number(event.target.value))}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option></select></Field>
          <Field label="Difficulty"><select id="custom-difficulty-select" name="difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
          <Button type="submit" disabled={lessonLoading}>Create my lesson <Sparkles size={16} /></Button>
        </form>}
      </Card>
      <div className="lesson-content-column">
        {lessonError && <ErrorState message={lessonError} />}
        {lessonLoading ? <Card className="lesson-loading-card"><LoadingState label="Putting your lesson together…" /><p>NOVA is gathering the key ideas and a useful example.</p></Card> : lesson ? <Card className="lesson-card">
          <div className="lesson-topline"><span className="eyebrow">{selectedDay ? `DAY ${selectedDay.dayNumber} · YOUR ROADMAP` : 'CUSTOM LEARNING SESSION'}</span><span className="day-time"><Clock3 size={14} /> {lesson.estimatedMinutes} min</span></div>
          <h2>{lesson.title}</h2>

          {/* Interactive Spoken Audio Narration & Voice Doubt Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 my-3 rounded-xl bg-[#faf4ed] border border-[#eadccd]">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={isPlayingAudio ? 'secondary' : 'primary'}
                onClick={togglePlayLesson}
              >
                {isPlayingAudio ? <VolumeX size={15} /> : <Volume2 size={15} />}
                <span>{isPlayingAudio ? 'Stop Spoken Audio' : 'Listen with NOVA'}</span>
              </Button>
              {isPlayingAudio && (
                <span className="text-xs font-semibold text-[#1e6945] flex items-center gap-1.5 animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-[#1e6945]" />
                  Narrating lesson
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setDictatingDoubt(true);
                void voice.startListening();
              }}
              className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-semibold transition-all ${
                dictatingDoubt
                  ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
                  : 'bg-white text-ink hover:text-[#790b13] border-[#eadccd]'
              }`}
            >
              <Mic size={14} />
              <span>{dictatingDoubt ? 'Listening to your doubt...' : 'Ask doubt by voice'}</span>
            </button>
          </div>

          {/* Spoken Doubt Resolution Spotlight */}
          {(doubtAnswer || doubtLoading || dictatingDoubt) && (
            <div className="p-3.5 mb-4 rounded-xl bg-white border border-[#eadccd] shadow-sm animate-fadeIn">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] uppercase tracking-wider font-bold text-[#790b13] flex items-center gap-1.5">
                  <Sparkles size={13} />
                  NOVA Spoken Doubt Clarification
                </span>
                {doubtAnswer && (
                  <button
                    onClick={() => voice.speak(doubtAnswer)}
                    className="text-xs text-muted hover:text-[#790b13] flex items-center gap-1"
                  >
                    <RotateCcw size={12} /> Replay
                  </button>
                )}
              </div>
              {dictatingDoubt && (
                <p className="text-xs text-muted italic">Listening... Speak your question about this lesson.</p>
              )}
              {doubtText && (
                <p className="text-[11px] font-medium text-muted mb-1">
                  Your question: <span className="text-ink font-semibold">"{doubtText}"</span>
                </p>
              )}
              {doubtLoading && (
                <p className="text-xs text-[#790b13] font-semibold flex items-center gap-1">
                  <Sparkles size={13} className="animate-spin" /> Formulating spoken explanation...
                </p>
              )}
              {doubtAnswer && (
                <p className="text-xs text-ink leading-relaxed whitespace-pre-wrap">{doubtAnswer}</p>
              )}
            </div>
          )}

          <p className="lesson-lede">{lesson.content.explanation ?? selectedDay?.explanation}</p>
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
