import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { Button, Card, EmptyState, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';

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

  async function generateQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const generated = await api<Quiz>('/quizzes/generate', { method: 'POST', body: jsonBody({ topic: topic.trim() || undefined, difficulty, questionCount, roadmapDayId: roadmapDayId || undefined }) });
      setQuiz(generated);
      setAnswers({});
      setCurrent(0);
      setView('quiz');
      setRefresh((value) => value + 1);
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
      const score = await api<Result>(`/quizzes/${quiz.id}/submit`, { method: 'POST', body: jsonBody({ answers }) });
      setResult(score);
      setRefresh((value) => value + 1);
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
          <Field label="Topic (optional if you choose a roadmap day)"><input value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={160} placeholder="e.g. JavaScript functions" /></Field>
          <Field label="Roadmap lesson (optional)"><select value={roadmapDayId} onChange={(event) => setRoadmapDayId(event.target.value)}><option value="">Any topic</option>{roadmaps?.flatMap((roadmap) => roadmap.days.map((day) => <option value={day.id} key={day.id}>{roadmap.title} · Day {day.dayNumber}: {day.topic}</option>))}</select></Field>
          <div className="form-grid"><Field label="Difficulty"><select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field><Field label="Questions"><select value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))}><option value={3}>3 questions</option><option value={5}>5 questions</option><option value={10}>10 questions</option></select></Field></div>
          <Button disabled={busy || (!topic.trim() && !roadmapDayId)}>{busy ? 'Putting it together…' : 'Create my quiz'} <ArrowRight size={16} /></Button>
        </form>
      </Card>
      <Card className="quiz-history-card"><div className="card-heading"><div><p className="eyebrow">YOUR PRACTICE</p><h2>Recent quizzes</h2></div><Trophy size={18} className="heading-icon" /></div>
        {historyLoading ? <LoadingState label="Loading your quiz history…" /> : history?.length ? <div className="quiz-history-list">{history.slice(0, 8).map((item) => <div className="quiz-history-row" key={item.id}><span className="history-quiz-icon"><Trophy size={16} /></span><span><strong>{item.quiz.title}</strong><small>{item.score}/{item.totalQuestions} correct · {item.quiz.difficulty} · {new Date(item.completedAt).toLocaleDateString()}</small></span><span className="history-arrow"><ArrowRight size={15} /></span></div>)}</div> : <EmptyState title="No quiz attempts yet"><p>Generate one whenever you’re ready to practice.</p></EmptyState>}
      </Card>
    </div> : <Card className="active-quiz-card">
      {!result ? <>
        <div className="quiz-progress-header"><button className="subtle-link" onClick={() => setView('history')}><ArrowLeft size={15} /> Leave quiz</button><span>Question {current + 1} of {quiz.questions.length}</span></div>
        <div className="quiz-progress-track"><span style={{ width: `${((current + 1) / quiz.questions.length) * 100}%` }} /></div>
        <div className="quiz-question-area"><span className="eyebrow">{quiz.topic} · {quiz.difficulty}</span><h2>{quiz.questions[current]?.question}</h2><div className="quiz-options">{quiz.questions[current]?.options.map((option, index) => {
          const questionId = quiz.questions[current].id;
          const picked = answers[questionId] === option;
          return <button key={`${option}-${index}`} className={`quiz-option${picked ? ' selected' : ''}`} onClick={() => setAnswers((value) => ({ ...value, [questionId]: option }))}><span className="option-letter">{String.fromCharCode(65 + index)}</span>{option}{picked && <Check size={17} />}</button>;
        })}</div></div>
        <div className="quiz-navigation"><Button variant="secondary" disabled={current === 0} onClick={() => setCurrent((value) => value - 1)}><ChevronLeft size={16} /> Previous</Button><span>{Object.keys(answers).length} of {quiz.questions.length} answered</span>{current < quiz.questions.length - 1 ? <Button onClick={() => setCurrent((value) => value + 1)}>Next <ChevronRight size={16} /></Button> : <Button disabled={busy} onClick={() => void submitQuiz()}>{busy ? 'Checking…' : 'Finish quiz'} <Check size={16} /></Button>}</div>
      </> : <div className="quiz-result"><div className="result-badge"><Trophy size={23} /></div><p className="eyebrow">A MOMENT TO NOTICE YOUR PROGRESS</p><h2>You got {result.score} out of {result.totalQuestions}.</h2><p className="result-feedback">{result.feedback}</p><div className="result-review">{result.answers.map((answer) => <article className={`result-answer${answer.isCorrect ? ' right' : ' wrong'}`} key={answer.questionId}><span className="result-answer-icon">{answer.isCorrect ? <Check size={16} /> : <RotateCcw size={15} />}</span><div><strong>{answer.isCorrect ? 'You got it' : 'Something to revisit'}</strong><p>{answer.explanation}</p></div></article>)}</div><div className="result-actions"><Button variant="secondary" onClick={() => { setQuiz(null); setResult(null); setView('history'); }}>Back to quizzes</Button><Button onClick={() => { setQuiz(null); setResult(null); setView('history'); }}>Try another quiz <ArrowRight size={16} /></Button></div></div>}
    </Card>}
  </div>;
}
