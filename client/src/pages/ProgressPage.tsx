import { BarChart3, BookOpenCheck, Clock3, Flame, Sparkles, Target, Trophy } from 'lucide-react';
import { Card, EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui';
import { useApiData } from '../hooks/useApiData';

type Activity = { id: string; title: string; kind: string; createdAt: string };
type Progress = { completedLessons: number; activeRoadmaps: number; totalRoadmaps: number; quizzesTaken: number; averageScore: number; studyMinutes: number; streak: number; skills: string[]; recentActivity: Activity[]; weeklyActivity: Array<{ day: string; minutes: number }> };

export function ProgressPage() {
  const { data, loading, error } = useApiData<Progress>('/progress/overview');
  if (loading) return <LoadingState />;
  if (!data) return <div className="page-stack"><PageHeader eyebrow="YOUR LEARNING, IN PERSPECTIVE" title="My progress" description="Every lesson, practice session, and return is part of your story." />{error && <ErrorState message={error} />}</div>;
  const maxMinutes = Math.max(1, ...data.weeklyActivity.map((item) => item.minutes));
  const hours = Math.floor(data.studyMinutes / 60);
  const remainder = data.studyMinutes % 60;
  return <div className="page-stack">
    <PageHeader eyebrow="YOUR LEARNING, IN PERSPECTIVE" title="My progress" description="Every lesson, practice session, and return is part of your story." />
    {error && <ErrorState message={error} />}
    <section className="progress-overview-strip"><span className="progress-overview-icon"><Sparkles size={20} /></span><div><strong>You’re showing up for your goals.</strong><p>Here’s a look at the learning steps you’ve taken so far.</p></div><span className="progress-streak"><Flame size={17} /> {data.streak} day streak</span></section>
    <section className="progress-metrics-grid">
      <Card className="progress-metric"><span className="metric-icon purple"><BookOpenCheck size={18} /></span><span className="metric-label">Lessons completed</span><strong>{data.completedLessons}</strong><small>Little wins along the way</small></Card>
      <Card className="progress-metric"><span className="metric-icon blue"><Target size={18} /></span><span className="metric-label">Learning paths</span><strong>{data.activeRoadmaps}<small className="metric-unit"> / {data.totalRoadmaps}</small></strong><small>Currently in motion</small></Card>
      <Card className="progress-metric"><span className="metric-icon amber"><Trophy size={18} /></span><span className="metric-label">Quiz average</span><strong>{data.averageScore}<small className="metric-unit">%</small></strong><small>Across {data.quizzesTaken} attempts</small></Card>
      <Card className="progress-metric"><span className="metric-icon rose"><Clock3 size={18} /></span><span className="metric-label">Study time</span><strong>{hours}<small className="metric-unit">h </small>{remainder}<small className="metric-unit">m</small></strong><small>Time you made for yourself</small></Card>
    </section>
    <div className="progress-content-grid">
      <Card className="weekly-chart-card"><div className="card-heading"><div><p className="eyebrow">ONE DAY AT A TIME</p><h2>Study time this week</h2></div><BarChart3 size={18} className="heading-icon" /></div>
        {data.weeklyActivity.every((item) => item.minutes === 0) ? <EmptyState title="Your first study session will show here"><p>Take a few minutes to learn and your activity will start to appear.</p></EmptyState> : <div className="weekly-chart">{data.weeklyActivity.map((item) => <div className="chart-column" key={item.day}><div className="chart-bar-wrap"><span className="chart-value">{item.minutes ? `${item.minutes}m` : ''}</span><span className={`chart-bar${item.minutes ? ' has-value' : ''}`} style={{ height: `${Math.max(4, (item.minutes / maxMinutes) * 100)}%` }} /></div><span className="chart-day">{item.day}</span></div>)}</div>}
      </Card>
      <Card className="skills-progress-card"><div className="card-heading"><div><p className="eyebrow">WHAT YOU’RE GROWING</p><h2>Skills in focus</h2></div><Sparkles size={18} className="heading-icon" /></div>
        {data.skills.length ? <div className="focus-skills">{data.skills.map((skill, index) => <div className="focus-skill" key={skill}><span className={`focus-skill-icon focus-skill-${index % 4}`}>{index + 1}</span><div><strong>{skill}</strong><small>One of your learning goals</small></div><span className="focus-skill-tag">In focus</span></div>)}</div> : <EmptyState title="Choose a skill to start growing"><p>Your learning goals will show up here.</p></EmptyState>}
      </Card>
    </div>
    <Card className="progress-activity-card"><div className="card-heading"><div><p className="eyebrow">A RECORD OF YOUR MOMENTUM</p><h2>Recent learning activity</h2></div></div>
      {data.recentActivity.length ? <div className="activity-list progress-activity-list">{data.recentActivity.map((item) => <div className="activity-row" key={item.id}><span className="activity-dot" /><div><strong>{item.title}</strong><small>{item.kind} · {new Date(item.createdAt).toLocaleString()}</small></div></div>)}</div> : <EmptyState title="There’s room for your first learning step"><p>When you complete a lesson or take a quiz, it will show up here.</p></EmptyState>}
    </Card>
  </div>;
}
