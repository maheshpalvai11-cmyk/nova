import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { CustomCursor } from './components/CustomCursor';
import { RouteGuard } from './components/RouteGuard';
import { AuthPage } from './pages/AuthPage';
import { AssistantPage } from './pages/AssistantPage';
import { DashboardPage } from './pages/DashboardPage';
import { LandingPage } from './pages/LandingPage';
import { LearnPage } from './pages/LearnPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { ProfilePage } from './pages/ProfilePage';
import { ProgressPage } from './pages/ProgressPage';
import { QuizPage } from './pages/QuizPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { RoadmapsPage } from './pages/RoadmapsPage';
import { SkillXPage } from './pages/SkillXPage';

function NotFound() {
  return <div className="not-found"><span className="brand-mark">✳</span><p className="eyebrow">THIS PAGE TOOK A DIFFERENT PATH</p><h1>We can’t find that page.</h1><p>It may have moved, or maybe it’s time to head back to your learning space.</p><Link className="button button-primary" to="/">Back to NOVA</Link></div>;
}

export function App() {
  return (
    <>
      <CustomCursor />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<AuthPage mode="forgot" />} />
        <Route path="/reset-password" element={<AuthPage mode="reset" />} />
        <Route element={<RouteGuard />}>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/roadmaps" element={<RoadmapsPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/quizzes" element={<QuizPage />} />
            <Route path="/skillx" element={<SkillXPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route path="/app" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
