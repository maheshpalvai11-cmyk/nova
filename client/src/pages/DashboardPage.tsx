import {
  ArrowRight, BookOpen, BookOpenCheck, BrainCircuit, CalendarDays,
  Clock3, Compass, Flame, Plus, Sparkles, Target, Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, EmptyState, ErrorState, LoadingState, PageHeader, ProgressBar } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useApiData } from '../hooks/useApiData';

type Overview = {
  completedLessons: number;
  activeRoadmaps: number;
  quizzesTaken: number;
  averageScore: number;
  studyMinutes: number;
  streak: number;
  recentActivity: Array<{ id: string; title: string; kind: string; createdAt: string }>;
};

type Roadmap = {
  id: string;
  title: string;
  goal: string;
  durationDays: number;
  completedDays: number;
  daysCount: number;
  status: string;
  days: Array<{ id: string; dayNumber: number; topic: string; completedAt?: string }>;
};

type Resource = {
  id: string;
  title: string;
  resourceType: string;
  url: string | null;
  createdAt: string;
};

export function DashboardPage() {
  const { user } = useAuth();
  const { data: overview, loading, error } = useApiData<Overview>('/progress/overview');
  const { data: roadmaps, loading: roadmapsLoading } = useApiData<Roadmap[]>('/roadmaps');
  const { data: resources, loading: resourcesLoading } = useApiData<Resource[]>('/resources');
  const name = (user?.user_metadata.full_name as string | undefined)?.split(' ')[0] ?? 'Engineer';

  if (loading) return <LoadingState label="Preparing your active learning dashboard…" />;

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="ENGINEERING WORKSPACE"
        title={`Welcome back, ${name}.`}
        description="Daily deliberate practice builds compound mastery. Review your active tracks and today's syllabus below."
        action={
          <Link
            className="button button-primary"
            to="/roadmaps"
            aria-label="Create a new roadmap"
          >
            <Plus size={16} aria-hidden="true" />
            <span>Create a roadmap</span>
          </Link>
        }
      />

      {error && <ErrorState message={error} />}

      {/* 3D Deep Oxblood Welcome Banner */}
      <section className="welcome-panel" aria-label="Current study recommendation">
        <div className="welcome-copy">
          <span className="welcome-kicker">
            <Sparkles size={14} aria-hidden="true" />
            <span>DAILY SYLLABUS RECOMMENDATION</span>
          </span>
          <h2 className="font-display font-bold">Consistently moving forward.</h2>
          <p>
            {roadmaps?.length
              ? 'Continue your sequential modules or verify mental models with a targeted practice quiz.'
              : 'Initialize your first domain track to generate structured micro-lessons and active diagnostics.'}
          </p>
          <Link
            className="button button-white"
            to={roadmaps?.length ? '/learn' : '/roadmaps'}
          >
            <span>{roadmaps?.length ? 'Resume Today\'s Lesson' : 'Generate Technical Track'}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="welcome-illustration" aria-hidden="true">
          <div className="welcome-orbit" />
          <div className="welcome-book">
            <BookOpenCheck size={32} />
          </div>
          <span className="welcome-star star-one">✦</span>
          <span className="welcome-star star-two">✧</span>
          <div className="welcome-mini-tag">
            <span><Clock3 size={14} /></span>
            <span>Focus: 45 min/day</span>
          </div>
        </div>
      </section>

      {/* Tactile Metrics Row */}
      <section className="metric-grid" aria-label="Key learning performance indicators">
        <Card className="metric-card" as="article">
          <span className="metric-icon purple" aria-hidden="true"><Compass size={18} /></span>
          <span className="metric-label">Active tracks</span>
          <strong>{overview?.activeRoadmaps ?? 0}</strong>
          <small>Curriculums in motion</small>
        </Card>

        <Card className="metric-card" as="article">
          <span className="metric-icon blue" aria-hidden="true"><BookOpen size={18} /></span>
          <span className="metric-label">Lessons completed</span>
          <strong>{overview?.completedLessons ?? 0}</strong>
          <small>Micro-modules retained</small>
        </Card>

        <Card className="metric-card" as="article">
          <span className="metric-icon amber" aria-hidden="true"><Trophy size={18} /></span>
          <span className="metric-label">Diagnostic score</span>
          <strong>
            {overview?.averageScore ?? 0}
            <small className="metric-unit">%</small>
          </strong>
          <small>Across {overview?.quizzesTaken ?? 0} assessments</small>
        </Card>

        <Card className="metric-card" as="article">
          <span className="metric-icon rose" aria-hidden="true"><Flame size={18} /></span>
          <span className="metric-label">Learning streak</span>
          <strong>
            {overview?.streak ?? 0}
            <small className="metric-unit"> days</small>
          </strong>
          <small>Unbroken momentum</small>
        </Card>

        <Card className="metric-card" as="article">
          <span className="metric-icon blue" aria-hidden="true"><Clock3 size={18} /></span>
          <span className="metric-label">Focus time</span>
          <strong>
            {overview?.studyMinutes ?? 0}
            <small className="metric-unit"> min</small>
          </strong>
          <small>Deep deliberate practice</small>
        </Card>
      </section>

      {/* Active Roadmaps & Recent Activity */}
      <div className="dashboard-grid">
        <Card className="roadmap-summary">
          <div className="card-heading">
            <div>
              <p className="eyebrow">ACTIVE PATHWAYS</p>
              <h2>Structured Tracks</h2>
            </div>
            <Link className="subtle-link" to="/roadmaps">
              <span>View all tracks</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {roadmapsLoading ? (
            <LoadingState label="Indexing your curriculums…" />
          ) : roadmaps?.length ? (
            <div className="roadmap-list">
              {roadmaps.slice(0, 3).map((roadmap) => {
                const progress = roadmap.daysCount
                  ? Math.round((roadmap.completedDays / roadmap.daysCount) * 100)
                  : 0;
                return (
                  <Link
                    key={roadmap.id}
                    to="/roadmaps"
                    className="roadmap-row group"
                  >
                    <div className="roadmap-row-icon" aria-hidden="true">
                      <Target size={18} />
                    </div>
                    <div className="roadmap-row-main">
                      <div className="roadmap-row-title">
                        <strong className="group-hover:text-brand transition-colors">{roadmap.title}</strong>
                        <span>{progress}%</span>
                      </div>
                      <ProgressBar value={progress} />
                      <small>
                        {roadmap.completedDays} of {roadmap.daysCount} days completed · {roadmap.durationDays} days total
                      </small>
                    </div>
                    <ArrowRight size={16} className="text-muted group-hover:text-brand group-hover:translate-x-0.5 transition-all" aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <EmptyState title="No active roadmaps yet">
              <p className="text-muted text-xs mb-3">Define an engineering or technical topic to generate your first structured sequence.</p>
              <Link className="text-link" to="/roadmaps">
                <span>Configure a roadmap</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </EmptyState>
          )}
        </Card>

        <Card className="activity-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">AUDIT TRAIL</p>
              <h2>Recent Activity</h2>
            </div>
            <CalendarDays size={18} className="heading-icon" aria-hidden="true" />
          </div>

          {overview?.recentActivity?.length ? (
            <div className="activity-list">
              {overview.recentActivity.slice(0, 5).map((item) => (
                <div className="activity-row" key={item.id}>
                  <span className="activity-dot" aria-hidden="true" />
                  <div>
                    <strong>{item.title}</strong>
                    <small>
                      {item.kind} · {new Date(item.createdAt).toLocaleDateString()}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Ready for your first session">
              <p className="text-muted text-xs">Complete a daily lesson or take a quiz to initiate your progress log.</p>
            </EmptyState>
          )}
        </Card>
      </div>

      {/* Today's Focus & Resources */}
      <div className="dashboard-grid">
        <Card className="today-focus-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">IMMEDIATE FOCUS</p>
              <h2>Today&apos;s Next Module</h2>
            </div>
            <BookOpenCheck size={18} className="heading-icon" aria-hidden="true" />
          </div>

          {roadmapsLoading ? (
            <LoadingState label="Locating next module…" />
          ) : roadmaps?.some((r) => r.days.some((d) => !d.completedAt)) ? (
            <div className="today-focus-list">
              {roadmaps
                .filter((r) => r.status === 'active')
                .map((roadmap) => {
                  const nextDay = roadmap.days.find((d) => !d.completedAt);
                  return nextDay ? (
                    <Link
                      to={`/learn?roadmapId=${roadmap.id}&dayId=${nextDay.id}`}
                      key={roadmap.id}
                      className="today-focus-row group"
                    >
                      <span className="today-focus-number" aria-hidden="true">
                        {String(nextDay.dayNumber).padStart(2, '0')}
                      </span>
                      <span>
                        <strong className="group-hover:text-brand transition-colors">{nextDay.topic}</strong>
                        <small>{roadmap.title} · Day {nextDay.dayNumber}</small>
                      </span>
                      <ArrowRight size={15} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                    </Link>
                  ) : null;
                })}
            </div>
          ) : (
            <EmptyState title="All current modules completed">
              <p className="text-muted text-xs mb-3">You have fulfilled today&apos;s syllabus milestones.</p>
              <Link className="text-link" to="/roadmaps">
                <span>Explore new topics</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </EmptyState>
          )}
        </Card>

        <Card className="recent-resources-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">SAVED REFERENCES</p>
              <h2>Technical Library</h2>
            </div>
            <Link className="subtle-link" to="/resources">
              <span>View all</span>
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          {resourcesLoading ? (
            <LoadingState label="Accessing library repository…" />
          ) : resources?.length ? (
            <div className="recent-resource-list">
              {resources.slice(0, 3).map((resource) => (
                <Link
                  className="recent-resource-row group"
                  to="/resources"
                  key={resource.id}
                >
                  <span className="resource-icon" aria-hidden="true">
                    <BookOpen size={16} />
                  </span>
                  <span>
                    <strong className="group-hover:text-brand transition-colors">{resource.title}</strong>
                    <small>
                      {resource.resourceType} · {new Date(resource.createdAt).toLocaleDateString()}
                    </small>
                  </span>
                  <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="No saved references yet">
              <p className="text-muted text-xs mb-3">Bookmark whitepapers, documentation, and repos during study sessions.</p>
              <Link className="text-link" to="/resources">
                <span>Add first reference</span>
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </EmptyState>
          )}
        </Card>
      </div>

      {/* Fast Shortcuts with 3D Tactile Affordance */}
      <section className="quick-actions" aria-label="Interactive quick actions">
        <div>
          <p className="eyebrow">FAST ACCESS POINTS</p>
          <h2 className="font-display font-bold">Recommended Study Vectors</h2>
        </div>

        <div className="quick-action-grid">
          <Link className="quick-action group" to="/assistant">
            <span className="quick-icon" aria-hidden="true">
              <BrainCircuit size={19} />
            </span>
            <strong className="group-hover:text-brand transition-colors">NOVA Socratic AI</strong>
            <small>Dissect complex algorithms and trade-offs</small>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>

          <Link className="quick-action group" to="/quizzes">
            <span className="quick-icon quick-icon-gold" aria-hidden="true">
              <Trophy size={19} />
            </span>
            <strong className="group-hover:text-brand transition-colors">Diagnostic Quiz</strong>
            <small>Active retrieval to identify cognitive gaps</small>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>

          <Link className="quick-action group" to="/skillx">
            <span className="quick-icon quick-icon-green" aria-hidden="true">
              <Sparkles size={19} />
            </span>
            <strong className="group-hover:text-brand transition-colors">SkillX Matchmaker</strong>
            <small>Exchange code reviews with peer engineers</small>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
