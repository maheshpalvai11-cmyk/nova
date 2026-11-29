import {
  ArrowDown, ArrowRight, ArrowUpRight, BookOpenCheck, BrainCircuit,
  Check, Compass, GraduationCap, Mic, ShieldCheck, Sparkles, Target, Trophy, UsersRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const curriculumFeatures = [
  {
    icon: Compass,
    title: 'Adaptive Knowledge Roadmaps',
    text: 'Break down complex engineering domains into structured daily milestones with real-world architectural checkpoints.',
    tag: 'Curriculum',
  },
  {
    icon: Mic,
    title: 'Voice-First AI Tutor & Mentor',
    text: 'Speak naturally to NOVA in English, Hindi, or Telugu. Receive instantaneous spoken explanations, audio debugging, and voice practice.',
    tag: 'Voice AI',
  },
  {
    icon: BookOpenCheck,
    title: 'Active Retrieval & Practice',
    text: 'Reinforce conceptual retention through focused practice questions, diagnostic quizzes, and code synthesis exercises.',
    tag: 'Evaluation',
  },
  {
    icon: UsersRound,
    title: 'Peer Skill Exchange Network',
    text: 'Collaborate with dedicated students, match technical skills, form study syndicates, and review code together.',
    tag: 'Community',
  },
];

const learningTracks = [
  { name: 'Distributed Systems & Cloud Architecture', weeks: '6 Weeks', level: 'Advanced' },
  { name: 'Applied Machine Learning & GenAI', weeks: '8 Weeks', level: 'Intermediate' },
  { name: 'Full-Stack TypeScript & Systems Design', weeks: '4 Weeks', level: 'Comprehensive' },
];

export function LandingPage() {
  return (
    <div className="landing-page bg-canvas text-ink antialiased selection:bg-brand selection:text-white">
      {/* Navigation */}
      <header className="landing-nav">
        <Link className="brand-lockup group" to="/" aria-label="NOVA Home">
          <span className="brand-mark transition-transform group-hover:scale-105">
            <GraduationCap size={20} />
          </span>
          <span className="font-display font-extrabold tracking-tight">
            NOVA<span className="brand-period">.</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          <a href="#how-it-works" className="nav-signin hover:text-brand transition-colors">Curriculum & Flow</a>
          <a href="#features" className="nav-signin hover:text-brand transition-colors">Core Capabilities</a>
          <a href="#tracks" className="nav-signin hover:text-brand transition-colors">Focus Tracks</a>
        </nav>

        <div className="landing-nav-actions">
          <Link
            className="nav-signin px-3 py-2 rounded-lg hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/30 outline-none"
            to="/login"
          >
            Sign in
          </Link>
          <Link
            className="button button-primary nav-get-started"
            to="/register"
          >
            <span>Get started</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main>
        {/* Hero Section with 3D Tactile Stage */}
        <section className="hero-section" aria-label="Introduction to NOVA platform">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="kicker-spark">
                <Sparkles size={12} />
              </span>
              <span>Rigorous Mastery Architecture</span>
            </div>

            <h1 className="tracking-tight text-ink font-display font-bold">
              Engineering skills built <br />
              with <span className="text-brand underline decoration-[#eadccd] underline-offset-8">deliberate practice</span> <br />
              and intellectual clarity.
            </h1>

            <p className="hero-description max-w-prose">
              NOVA replaces scattered tutorials with rigorous modular roadmaps, responsive AI diagnostic tutoring, and an active peer exchange network.
            </p>

            <div className="hero-actions">
              <Link
                className="button button-primary button-large"
                to="/register"
              >
                <span>Initialize Your Learning Track</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a className="text-link flex items-center gap-2 group" href="#how-it-works">
                <span>Explore the methodology</span>
                <ArrowDown size={15} className="group-hover:translate-y-0.5 transition-transform" aria-hidden="true" />
              </a>
            </div>

            <div className="hero-note pt-4">
              <span className="avatar-stack" aria-hidden="true">
                <i>SY</i><i>ML</i><i>TS</i>
              </span>
              <span className="text-xs text-muted font-medium">
                Engineered for serious learners, university researchers, and career builders.
              </span>
            </div>
          </div>

          {/* 3D Isometric Preview Stage */}
          <div className="hero-art" aria-label="Interactive 3D preview of a NOVA learning track">
            <div className="art-glow" />
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />

            {/* 3D Tilted Main Card */}
            <div className="art-card art-card-main">
              <div className="art-card-top">
                <div>
                  <span className="mini-label">ACTIVE ROADMAP TRACK</span>
                  <h3 className="font-display font-bold tracking-tight">Distributed Systems</h3>
                </div>
                <span className="art-icon" aria-hidden="true">
                  <BookOpenCheck size={20} />
                </span>
              </div>

              <div className="art-progress-copy">
                <span>Module 2 of 6 · Consensus & Raft</span>
                <strong>42% Complete</strong>
              </div>

              <div className="art-progress">
                <span />
              </div>

              <div className="art-today">
                <span className="today-check" aria-hidden="true">
                  <Check size={14} />
                </span>
                <div>
                  <strong>Today&apos;s Core Lesson</strong>
                  <small>Log Replication & Split-Brain Mitigation</small>
                </div>
                <ArrowUpRight size={16} aria-hidden="true" />
              </div>
            </div>

            {/* 3D Floating Badges & AI Chips */}
            <div className="art-card art-card-ai">
              <span className="ai-orb" aria-hidden="true">
                <BrainCircuit size={16} />
              </span>
              <div>
                <strong>NOVA Socratic Dialogue</strong>
                <small>&ldquo;How does Raft elect a new leader safely?&rdquo;</small>
              </div>
            </div>

            <div className="art-floating art-floating-top">
              <span aria-hidden="true"><Target size={16} /></span>
              <div>
                <strong>Focused Pace</strong>
                <small>45 min daily mastery</small>
              </div>
            </div>

            <div className="art-floating art-floating-bottom">
              <span className="floating-check" aria-hidden="true"><Trophy size={16} /></span>
              <div>
                <strong>Quiz Retained</strong>
                <small>Score: 94% on Consensus</small>
              </div>
            </div>

            <div className="art-dot art-dot-a" />
            <div className="art-dot art-dot-b" />
            <div className="art-dot art-dot-c" />
          </div>

          <div className="hero-bottom-note">
            <span className="hero-bottom-line" /> High-retention technical education.
          </div>
        </section>

        {/* Credibility & Trust Strip */}
        <section className="trust-strip">
          <span>FOUNDATIONS OF EFFECTIVE MASTERY</span>
          <div>
            <span><ShieldCheck size={16} aria-hidden="true" /> Modular Depth</span>
            <span><BookOpenCheck size={16} aria-hidden="true" /> Empirical Practice</span>
            <span><UsersRound size={16} aria-hidden="true" /> Peer Accountability</span>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="landing-section">
          <div className="section-heading">
            <span className="eyebrow">BUILT FOR INTENTIONAL STUDY</span>
            <h2 className="tracking-tight font-display font-bold">
              Eliminate friction from <br />
              deep technical learning.
            </h2>
            <p>
              NOVA integrates structured roadmaps, intelligent diagnostic tutoring, and peer collaboration into an editorial, high-performance workspace.
            </p>
          </div>

          <div className="feature-grid">
            {curriculumFeatures.map(({ icon: Icon, title, text, tag }, index) => (
              <article className="feature-card group" key={title}>
                <span className={`feature-icon feature-icon-${index}`} aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted mb-2 block">{tag}</span>
                <h3 className="font-display font-semibold tracking-tight">{title}</h3>
                <p>{text}</p>
                <span className="feature-number">0{index + 1}</span>
              </article>
            ))}
          </div>
        </section>

        {/* Focus Tracks Preview */}
        <section id="tracks" className="landing-section border-t border-line pt-16">
          <div className="section-heading">
            <span className="eyebrow">CURATED TRACKS</span>
            <h2 className="tracking-tight font-display font-bold">Comprehensive Curriculums</h2>
            <p>Ready-to-deploy pathways shaped with progressive difficulty and milestone assessments.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {learningTracks.map((track) => (
              <div
                key={track.name}
                className="bg-white border border-line p-6 rounded-2xl shadow-sm hover:border-brand/40 transition-all hover:-translate-y-1"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-muted mb-4">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#fdf3e7] text-brand border border-[#f4dec6]">{track.level}</span>
                  <span>{track.weeks}</span>
                </div>
                <h3 className="text-lg font-bold text-ink mb-2 tracking-tight">{track.name}</h3>
                <p className="text-xs text-muted mb-6">Designed with sequential modules, deep technical notes, practice drills, and project capstones.</p>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-dark"
                >
                  <span>Explore syllabus</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Methodology Workflow Section */}
        <section id="how-it-works" className="landing-section how-section">
          <div className="how-copy">
            <span className="eyebrow">METHODICAL PROGRESSION</span>
            <h2 className="tracking-tight font-display font-bold">
              From foundational concepts to verified mastery.
            </h2>
            <p>
              Replace cognitive overwhelm with a step-by-step framework that tests understanding at every inflection point.
            </p>
            <Link className="text-link group inline-flex items-center gap-2 mt-4 font-bold" to="/register">
              <span>Initialize your roadmap</span>
              <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
            </Link>
          </div>

          <div className="steps-list">
            <div className="step-item">
              <span className="step-num">01</span>
              <div>
                <h3 className="font-bold text-ink tracking-tight">Define Your Technical Objective</h3>
                <p>Specify the topic, desired duration, and your current level. NOVA structures an actionable, day-by-day progression.</p>
              </div>
            </div>

            <div className="step-item">
              <span className="step-num">02</span>
              <div>
                <h3 className="font-bold text-ink tracking-tight">Daily Micro-Lessons with AI Guidance</h3>
                <p>Absorb key concepts, read concrete code implementations, and query NOVA AI whenever an architectural nuance requires deeper exploration.</p>
              </div>
            </div>

            <div className="step-item">
              <span className="step-num">03</span>
              <div>
                <h3 className="font-bold text-ink tracking-tight">Assess, Retain, and Exchange Skills</h3>
                <p>Verify mental models with diagnostic quizzes, monitor retention trends, and connect with peer engineers to exchange expertise.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3D Deep Oxblood Call-to-Action Stage */}
        <section className="landing-cta" aria-labelledby="cta-heading">
          <div className="cta-spark cta-spark-a" aria-hidden="true">
            <Sparkles size={24} />
          </div>
          <div className="cta-spark cta-spark-b" aria-hidden="true">
            <ArrowUpRight size={22} />
          </div>

          <span className="eyebrow">COMMENCE YOUR STUDY</span>
          <h2 id="cta-heading" className="tracking-tight font-display font-bold">
            Master the subjects that matter to your future.
          </h2>
          <p>
            Build your personalized curriculum today. NOVA is free to start, open to all curious minds, and built for focused study.
          </p>

          <Link
            className="button button-white button-large"
            to="/register"
          >
            <span>Begin Learning with NOVA</span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>

          <div className="cta-footnote">
            <Check size={14} aria-hidden="true" />
            <span>Structured Roadmaps</span>
            <span aria-hidden="true" />
            <span>Socratic AI Support</span>
            <span aria-hidden="true" />
            <span>SkillX Collaboration</span>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <Link className="brand-lockup" to="/" aria-label="NOVA Home">
          <span className="brand-mark">
            <GraduationCap size={18} />
          </span>
          <span className="font-bold">
            NOVA<span className="brand-period">.</span>
          </span>
        </Link>

        <span>
          &copy; {new Date().getFullYear()} NOVA Learning Workspace. Dedicated to rigorous self-education.
        </span>

        <div>
          <a href="#features" className="hover:text-brand transition-colors">Features</a>
          <a href="#tracks" className="hover:text-brand transition-colors">Tracks</a>
          <Link to="/login" className="hover:text-brand transition-colors">Sign in</Link>
        </div>
      </footer>
    </div>
  );
}
