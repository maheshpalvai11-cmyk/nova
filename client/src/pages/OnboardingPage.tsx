import { useState, type FormEvent } from 'react';
import { ArrowRight, GraduationCap, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, ErrorState, Field } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const interestOptions = ['Programming', 'Design', 'Languages', 'Science', 'Business', 'Writing'];

export function OnboardingPage() {
  const { user, configured } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState((user?.user_metadata.full_name as string | undefined) ?? '');
  const [educationLevel, setEducationLevel] = useState('College');
  const [school, setSchool] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [skills, setSkills] = useState('');
  const [level, setLevel] = useState('beginner');
  const [dailyMinutes, setDailyMinutes] = useState(30);
  const [learningStyle, setLearningStyle] = useState('mixed');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function toggleInterest(value: string) {
    setInterests((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/profile', { method: 'PUT', body: jsonBody({
        fullName: fullName.trim(),
        educationLevel,
        schoolOrCollege: school.trim(),
        academicYear: academicYear.trim(),
      }) });
      await api('/preferences', { method: 'PUT', body: jsonBody({
        interests,
        skillsToLearn: skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        currentSkillLevel: level,
        dailyStudyMinutes: dailyMinutes,
        learningStyle,
      }) });
      navigate('/dashboard');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save your learning preferences.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="onboarding-page">
      <header className="onboarding-top"><Link className="brand-lockup" to="/"><span className="brand-mark"><GraduationCap size={19} /></span><span>NOVA<span className="brand-period">.</span></span></Link><span>STEP 1 OF 1</span></header>
      <form className="onboarding-card" onSubmit={submit}>
        <div className="onboarding-intro"><span className="onboarding-spark"><Sparkles size={18} /></span><p className="eyebrow">LET’S MAKE THIS YOURS</p><h1>A learning path that feels like you.</h1><p>Share a little about yourself. You can always change these preferences later.</p></div>
        {!configured && <div className="alert alert-warning">Connect Supabase to save your profile and preferences.</div>}
        {error && <ErrorState message={error} />}
        <div className="onboarding-fields">
          <div className="onboarding-section"><h2>About you</h2><div className="form-grid">
            <Field label="Full name"><input id="onboarding-fullname" name="fullName" required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" /></Field>
            <Field label="Education level"><select id="onboarding-education-level" name="educationLevel" value={educationLevel} onChange={(event) => setEducationLevel(event.target.value)}><option value="School">School</option><option value="College">College</option><option value="University">University</option><option value="Self-taught">Self-taught</option><option value="Other">Other</option></select></Field>
            <Field label="School or college (optional)"><input id="onboarding-school" name="school" value={school} onChange={(event) => setSchool(event.target.value)} placeholder="Your school or college" /></Field>
            <Field label="Academic year (optional)"><input id="onboarding-academic-year" name="academicYear" value={academicYear} onChange={(event) => setAcademicYear(event.target.value)} placeholder="e.g. First year" /></Field>
          </div></div>
          <div className="onboarding-section"><h2>What are you curious about?</h2><div className="interest-options">{interestOptions.map((option) => <button type="button" className={`interest-chip${interests.includes(option) ? ' selected' : ''}`} key={option} onClick={() => toggleInterest(option)}>{option}</button>)}</div>
            <Field label="Skills you’d like to learn"><input id="onboarding-skills" name="skills" value={skills} onChange={(event) => setSkills(event.target.value)} placeholder="e.g. Python, public speaking" /><small>Separate a few skills with commas</small></Field>
          </div>
          <div className="onboarding-section"><h2>Your learning rhythm</h2><div className="form-grid">
            <Field label="Current skill level"><select id="onboarding-level" name="level" value={level} onChange={(event) => setLevel(event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
            <Field label="Daily study time"><select id="onboarding-daily-minutes" name="dailyMinutes" value={dailyMinutes} onChange={(event) => setDailyMinutes(Number(event.target.value))}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option></select></Field>
            <Field label="How do you like to learn?"><select id="onboarding-learning-style" name="learningStyle" value={learningStyle} onChange={(event) => setLearningStyle(event.target.value)}><option value="mixed">A little bit of everything</option><option value="reading">Reading and notes</option><option value="practical">Hands-on practice</option><option value="visual">Visual examples</option></select></Field>
          </div></div>
        </div>
        <div className="onboarding-footer"><p>Just right for you. Never set in stone.</p><Button type="submit" disabled={busy || !configured}>{busy ? 'Saving…' : 'Set up my learning space'} <ArrowRight size={16} /></Button></div>
      </form>
    </div>
  );
}
