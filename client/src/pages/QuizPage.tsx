import { useState, type FormEvent } from 'react';
import {
  ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight,
  Mic, RotateCcw, Sparkles, Trophy, Volume2,
} from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { useVoiceTutor } from '../hooks/useVoiceTutor';

type QuizQuestion = { id: string; questionNumber: number; question: string; options: string[] };
type Quiz = { id: string; title: string; topic: string; difficulty: string; questions: QuizQuestion[] };
type Result = { score: number; totalQuestions: number; feedback: string; answers: Array<{ questionId: string; correctAnswer: string; explanation: string; isCorrect: boolean }> };
type Roadmap = { id: string; title: string; days: Array<{ id: string; topic: string; dayNumber: number }> };
type QuizAttempt = { id: string; score: number; totalQuestions: number; completedAt: string; quiz: { title: string; topic: string; difficulty: string } };

export function QuizPage() {
  const [refresh, setRefresh] = useState(0);
  const { data: history, loading: historyLoading } = useApiData<QuizAttempt[]>('/quizzes/history', refresh);
  const { data: roadmaps } = useApiData<Roadmap[]>('/roadmaps');
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('beginner');
  const [questionCount, setQuestionCount] = useState(5);
  const [roadmapDayId, setRoadmapDayId] = useState('');
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState<'history' | 'quiz'>('history');
  const [dictatingTopic, setDictatingTopic] = useState(false);
  const [listeningAnswer, setListeningAnswer] = useState(false);

  // Initialize Voice Tutor Hook for read-aloud and spoken answers
  const voice = useVoiceTutor({
    autoSubmit: false,
    onTranscriptComplete: (spokenText) => {
      const clean = spokenText.trim();
      if (!clean) return;

      if (dictatingTopic) {
        setTopic(clean);
        setDictatingTopic(false);
      } else if (listeningAnswer && quiz && quiz.questions[current]) {
        handleSpokenAnswer(clean);
      }
    },
    onError: (errMsg) => {
      setError(errMsg);
      setDictatingTopic(false);
      setListeningAnswer(false);
    },
  });

  function handleSpokenAnswer(spokenText: string) {
    if (!quiz || !quiz.questions[current]) return;
    const q = quiz.questions[current];
    const lower = spokenText.toLowerCase();

    let matchedOption: string | null = null;
    if (lower.includes('option a') || lower === 'a' || lower.startsWith('a:')) matchedOption = q.options[0];
    else if (lower.includes('option b') || lower === 'b' || lower.startsWith('b:')) matchedOption = q.options[1];
    else if (lower.includes('option c') || lower === 'c' || lower.startsWith('c:')) matchedOption = q.options[2];
    else if (lower.includes('option d') || lower === 'd' || lower.startsWith('d:')) matchedOption = q.options[3];
    else {
      matchedOption = q.options.find((opt) => lower.includes(opt.toLowerCase())) || null;
    }

    if (matchedOption) {
      setAnswers((prev) => ({ ...prev, [q.id]: matchedOption! }));
      voice.speak(`Selected: ${matchedOption}`);
    } else {
      voice.speak(`I heard "${spokenText}". Please say Option A, B, C, or D.`);
    }
    setListeningAnswer(false);
  }

  function readQuestionAloud() {
    if (!quiz || !quiz.questions[current]) return;
    const q = quiz.questions[current];
    const optionsScript = q.options
      .map((opt, idx) => `Option ${String.fromCharCode(65 + idx)}: ${opt}`)
      .join('. ');
    voice.speak(`Question ${current + 1}: ${q.question}. ${optionsScript}`);
  }

  async function generateQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const generated = await api<Quiz>('/quizzes/generate', {
        method: 'POST',
        body: jsonBody({
          topic: topic.trim() || undefined,
          difficulty,
          questionCount,
          roadmapDayId: roadmapDayId || undefined,
        }),
      });
      setQuiz(generated);
      setAnswers({});
      setCurrent(0);
      setView('quiz');
      setRefresh((value) => value + 1);

      voice.speak(`Your ${generated.topic} quiz is ready! Let's begin with Question 1.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create a quiz.');
    } finally {
      setBusy(false);
    }
  }

  async function submitQuiz() {
    if (!quiz) return;
    setBusy(true);
    setError('');
    try {
      const score = await api<Result>(`/quizzes/${quiz.id}/submit`, {
        method: 'POST',
        body: jsonBody({ answers }),
      });
      setResult(score);
      setRefresh((value) => value + 1);

      // Spoken score announcement
      voice.speak(`Quiz complete! You scored ${score.score} out of ${score.totalQuestions}. ${score.feedback}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not submit your answers.');
    } finally {
      setBusy(false);
    }
  }

  return <div className="page-stack">
    <PageHeader eyebrow="PRACTICE, NOT PRESSURE" title="Quizzes" description="A chance to check what’s clicking and what you’d like to revisit." />
    {error && <ErrorState message={error} />}
    {!quiz || view === 'history' ? <div className="quiz-home-grid">
      <Card className="quiz-create-card"><div className="quiz-create-icon"><Sparkles size={19} /></div><p className="eyebrow">A LITTLE PRACTICE</p><h2>Try a quiz on something you’re learning.</h2><p>NOVA will put together some thoughtful questions to help you check your understanding.</p>
        <form className="quiz-form" onSubmit={generateQuiz}>
          <div className="field">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="quiz-topic" className="font-semibold text-xs text-ink">Topic (or choose a roadmap day)</label>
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
                <span>{dictatingTopic ? 'Listening...' : 'Dictate topic'}</span>
              </button>
            </div>
            <input
              id="quiz-topic"
              name="topic"
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              maxLength={160}
              placeholder="e.g. HTML Semantics, JavaScript Closures, or Python Lists"
            />
          </div>
          <Field label="Roadmap lesson (optional)"><select id="quiz-roadmap-day" name="roadmapDayId" value={roadmapDayId} onChange={(event) => setRoadmapDayId(event.target.value)}><option value="">Any topic</option>{roadmaps?.flatMap((roadmap) => roadmap.days.map((day) => <option value={day.id} key={day.id}>{roadmap.title} · Day {day.dayNumber}: {day.topic}</option>))}</select></Field>
          <div className="form-grid"><Field label="Difficulty"><select id="quiz-difficulty" name="difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field><Field label="Questions"><select id="quiz-question-count" name="questionCount" value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))}><option value={3}>3 questions</option><option value={5}>5 questions</option><option value={10}>10 questions</option></select></Field></div>
          <Button disabled={busy || (!topic.trim() && !roadmapDayId)}>{busy ? 'Putting it together…' : 'Create my quiz'} <ArrowRight size={16} /></Button>
        </form>
      </Card>
      <Card className="quiz-history-card"><div className="card-heading"><div><p className="eyebrow">YOUR PRACTICE</p><h2>Recent quizzes</h2></div><Trophy size={18} className="heading-icon" /></div>
        {historyLoading ? <LoadingState label="Loading your quiz history…" /> : history?.length ? <div className="quiz-history-list">{history.slice(0, 8).map((item) => <div className="quiz-history-row" key={item.id}><span className="history-quiz-icon"><Trophy size={16} /></span><span><strong>{item.quiz.title}</strong><small>{item.score}/{item.totalQuestions} correct · {item.quiz.difficulty} · {new Date(item.completedAt).toLocaleDateString()}</small></span><span className="history-arrow"><ArrowRight size={15} /></span></div>)}</div> : <EmptyState title="No quiz attempts yet"><p>Generate one whenever you’re ready to practice.</p></EmptyState>}
      </Card>
    </div> : <Card className="active-quiz-card">
      {!result ? <>
        <div className="quiz-progress-header"><button className="subtle-link" onClick={() => { voice.stopSpeaking(); setView('history'); }}><ArrowLeft size={15} /> Leave quiz</button><span>Question {current + 1} of {quiz.questions.length}</span></div>
        <div className="quiz-progress-track"><span style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }} /></div>

        {/* Spoken Audio & Speech Answer Selection Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 mb-2 p-2.5 rounded-xl bg-[#faf4ed] border border-[#eadccd]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={readQuestionAloud}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-ink bg-white hover:text-[#790b13] border border-[#eadccd] rounded-lg transition-colors"
            >
              <Volume2 size={14} />
              <span>Read Question Aloud</span>
            </button>
            {voice.voiceState === 'speaking' && (
              <span className="text-xs font-semibold text-[#1e6945] flex items-center gap-1 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-[#1e6945]" />
                Reading question
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (listeningAnswer) {
                voice.stopListening();
                setListeningAnswer(false);
              } else {
                setListeningAnswer(true);
                void voice.startListening();
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
              listeningAnswer
                ? 'bg-[#790b13] text-[#fff0dc] border-[#790b13] animate-pulse'
                : 'bg-white text-ink hover:text-[#790b13] border-[#eadccd]'
            }`}
          >
            <Mic size={14} />
            <span>{listeningAnswer ? 'Listening... say Option A, B, C or D' : 'Speak Your Answer'}</span>
          </button>
        </div>

        {listeningAnswer && (
          <div className="p-2.5 mb-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-center justify-between animate-fadeIn">
            <span>Listening for your answer... Say: <strong>"Option A"</strong>, <strong>"Option B"</strong>, <strong>"Option C"</strong>, or <strong>"Option D"</strong></span>
            <button
              type="button"
              onClick={() => {
                voice.stopListening();
                setListeningAnswer(false);
              }}
              className="text-[#790b13] font-bold hover:underline"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="quiz-question-area"><span className="eyebrow">{quiz.topic} · {quiz.difficulty}</span><h2>{quiz.questions[current]?.question}</h2><div className="quiz-options">{quiz.questions[current]?.options.map((option, index) => {
          const questionId = quiz.questions[current].id;
          const picked = answers[questionId] === option;
          return <button key={`${option}-${index}`} className={`quiz-option${picked ? ' selected' : ''}`} onClick={() => setAnswers((value) => ({ ...value, [questionId]: option }))}><span className="option-letter">{String.fromCharCode(65 + index)}</span>{option}{picked && <Check size={17} />}</button>;
        })}</div></div>
        <div className="quiz-navigation"><Button variant="secondary" disabled={current === 0} onClick={() => { voice.stopSpeaking(); setCurrent((value) => value - 1); }}><ChevronLeft size={16} /> Previous</Button><span>{Object.keys(answers).length} of {quiz.questions.length} answered</span>{current < quiz.questions.length - 1 ? <Button onClick={() => { voice.stopSpeaking(); setCurrent((value) => value + 1); }}>Next <ChevronRight size={16} /></Button> : <Button disabled={busy} onClick={() => void submitQuiz()}>{busy ? 'Checking…' : 'Finish quiz'} <Check size={16} /></Button>}</div>
      </> : <div className="quiz-result"><div className="result-badge"><Trophy size={23} /></div><p className="eyebrow">A MOMENT TO NOTICE YOUR PROGRESS</p><h2>You got {result.score} out of {result.totalQuestions}.</h2><p className="result-feedback">{result.feedback}</p><div className="result-review">{result.answers.map((answer) => <article className={`result-answer${answer.isCorrect ? ' right' : ' wrong'}`} key={answer.questionId}><span className="result-answer-icon">{answer.isCorrect ? <Check size={16} /> : <RotateCcw size={15} />}</span><div><strong>{answer.isCorrect ? 'You got it' : 'Something to revisit'}</strong><p>{answer.explanation}</p></div></article>)}</div><div className="result-actions"><Button variant="secondary" onClick={() => { setQuiz(null); setResult(null); setView('history'); }}>Back to quizzes</Button><Button onClick={() => { setQuiz(null); setResult(null); setView('history'); }}>Try another quiz <ArrowRight size={16} /></Button></div></div>}
    </Card>}
  </div>;
}
