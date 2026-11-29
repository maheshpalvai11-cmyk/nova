import { useEffect, useState, type FormEvent } from 'react';
import { Check, LogOut, Save, UserRound, UsersRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, ErrorState, Field, LoadingState, PageHeader } from '../components/ui';
import { api, jsonBody } from '../services/api';
import { useApiData } from '../hooks/useApiData';
import { useAuth } from '../contexts/AuthContext';

type ProfileData = {
  profile: { fullName: string; educationLevel: string; schoolOrCollege: string; academicYear: string };
  publicProfile: { bio: string; avatarUrl: string | null; isDiscoverable: boolean };
  preferences: { interests: string[]; skillsToLearn: string[]; currentSkillLevel: string; dailyStudyMinutes: number; learningStyle: string; preferredLanguage: string; studyReminderEnabled: boolean; studyReminderTime: string };
};
type UserSkill = { name: string; type: 'offered' | 'wanted' | 'learning'; level: string };

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error } = useApiData<ProfileData>('/profile');
  const [skillsRefresh, setSkillsRefresh] = useState(0);
  const { data: userSkills } = useApiData<UserSkill[]>('/skillx/skills', skillsRefresh);
  const [form, setForm] = useState<ProfileData | null>(null);
  const [offered, setOffered] = useState('');
  const [wanted, setWanted] = useState('');
  const [learning, setLearning] = useState('');
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [skillsMessage, setSkillsMessage] = useState('');
  const [skillsError, setSkillsError] = useState('');
  const [skillsBusy, setSkillsBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (data) setForm(data); }, [data]);
  useEffect(() => {
    if (!userSkills) return;
    setOffered(userSkills.filter((skill) => skill.type === 'offered').map((skill) => skill.name).join(', '));
    setWanted(userSkills.filter((skill) => skill.type === 'wanted').map((skill) => skill.name).join(', '));
    setLearning(userSkills.filter((skill) => skill.type === 'learning').map((skill) => skill.name).join(', '));
  }, [userSkills]);
  function updateProfile<K extends keyof ProfileData['profile']>(key: K, value: string) {
    setForm((current) => current ? { ...current, profile: { ...current.profile, [key]: value } } : current);
  }
  function updatePreference<K extends keyof ProfileData['preferences']>(key: K, value: ProfileData['preferences'][K]) {
    setForm((current) => current ? { ...current, preferences: { ...current.preferences, [key]: value } } : current);
  }
  function updatePublicProfile<K extends keyof ProfileData['publicProfile']>(key: K, value: ProfileData['publicProfile'][K]) {
    setForm((current) => current ? { ...current, publicProfile: { ...current.publicProfile, [key]: value } } : current);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setBusy(true); setMessage(''); setSaveError('');
    try {
      await api('/profile', { method: 'PUT', body: jsonBody(form.profile) });
      await api('/preferences', { method: 'PUT', body: jsonBody(form.preferences) });
      await api('/profile/public', { method: 'PUT', body: jsonBody({
        bio: form.publicProfile.bio,
        isDiscoverable: form.publicProfile.isDiscoverable,
      }) });
      setMessage('Your learning preferences have been saved.');
    } catch (caught) { setSaveError(caught instanceof Error ? caught.message : 'Could not save your profile.'); }
    finally { setBusy(false); }
  }
  async function saveSkills(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSkillsBusy(true); setSkillsError(''); setSkillsMessage('');
    const split = (value: string) => value.split(',').map((skill) => skill.trim()).filter(Boolean);
    try {
      await api('/skillx/skills', { method: 'PUT', body: jsonBody({ offered: split(offered), wanted: split(wanted), learning: split(learning) }) });
      setSkillsRefresh((value) => value + 1);
      setSkillsMessage('Your SkillX skills have been updated.');
    } catch (caught) { setSkillsError(caught instanceof Error ? caught.message : 'Could not save your SkillX skills.'); }
    finally { setSkillsBusy(false); }
  }
  async function logout() { await signOut(); navigate('/'); }
  return <div className="page-stack">
    <PageHeader eyebrow="YOUR NOVA ACCOUNT" title="Profile & preferences" description="Make your learning space feel more like you. You can change these anytime." />
    {loading ? <LoadingState /> : error ? <ErrorState message={error} /> : form && <>
      {saveError && <ErrorState message={saveError} />}{message && <div className="alert alert-success"><Check size={16} /> {message}</div>}
      <form className="profile-form" onSubmit={save}>
        <Card className="profile-section"><div className="profile-section-title"><span className="profile-section-icon"><UserRound size={18} /></span><div><h2>About you</h2><p>A few details to make your experience personal.</p></div></div><div className="profile-form-grid">
          <Field label="Full name"><input id="profile-full-name" name="fullName" required value={form.profile.fullName} onChange={(event) => updateProfile('fullName', event.target.value)} /></Field>
          <Field label="Email address"><input id="profile-email" name="email" type="email" disabled value={user?.email ?? ''} /><small>Your sign-in email is managed securely by Supabase Auth.</small></Field>
          <Field label="Education level"><select id="profile-education-level" name="educationLevel" value={form.profile.educationLevel ?? ''} onChange={(event) => updateProfile('educationLevel', event.target.value)}><option value="">Choose one</option><option value="School">School</option><option value="College">College</option><option value="University">University</option><option value="Self-taught">Self-taught</option><option value="Other">Other</option></select></Field>
          <Field label="School or college"><input id="profile-school" name="schoolOrCollege" value={form.profile.schoolOrCollege ?? ''} onChange={(event) => updateProfile('schoolOrCollege', event.target.value)} /></Field>
          <Field label="Academic year"><input id="profile-academic-year" name="academicYear" value={form.profile.academicYear ?? ''} onChange={(event) => updateProfile('academicYear', event.target.value)} /></Field>
        </div></Card>
        <Card className="profile-section"><div className="profile-section-title"><span className="profile-section-icon"><UsersRound size={18} /></span><div><h2>Your SkillX profile</h2><p>Choose what other learners can see about you.</p></div></div><div className="profile-form-grid">
          <Field label="Short bio"><textarea id="profile-bio" name="bio" rows={3} maxLength={500} value={form.publicProfile.bio} onChange={(event) => updatePublicProfile('bio', event.target.value)} placeholder="A little about what you enjoy learning" /></Field>
          <label className="privacy-toggle"><input id="profile-discoverable" name="isDiscoverable" type="checkbox" checked={form.publicProfile.isDiscoverable} onChange={(event) => updatePublicProfile('isDiscoverable', event.target.checked)} /><span><strong>Show me in SkillX discovery</strong><small>When off, other students won’t find your profile in the directory.</small></span></label>
        </div></Card>
        <Card className="profile-section"><div className="profile-section-title"><span className="profile-section-icon"><Save size={18} /></span><div><h2>Your learning rhythm</h2><p>Small steps that fit your day and the way you like to learn.</p></div></div><div className="profile-form-grid">
          <Field label="Skills you want to learn"><input id="profile-skills-to-learn" name="skillsToLearn" value={form.preferences.skillsToLearn.join(', ')} onChange={(event) => updatePreference('skillsToLearn', event.target.value.split(',').map((skill) => skill.trim()).filter(Boolean))} /><small>Separate skills with commas</small></Field>
          <Field label="Current level"><select id="profile-current-level" name="currentSkillLevel" value={form.preferences.currentSkillLevel} onChange={(event) => updatePreference('currentSkillLevel', event.target.value)}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></Field>
          <Field label="Daily study time"><select id="profile-daily-study-minutes" name="dailyStudyMinutes" value={form.preferences.dailyStudyMinutes} onChange={(event) => updatePreference('dailyStudyMinutes', Number(event.target.value))}><option value={15}>15 minutes</option><option value={30}>30 minutes</option><option value={45}>45 minutes</option><option value={60}>1 hour</option><option value={90}>1.5 hours</option></select></Field>
          <Field label="Preferred learning style"><select id="profile-learning-style" name="learningStyle" value={form.preferences.learningStyle} onChange={(event) => updatePreference('learningStyle', event.target.value)}><option value="mixed">A little bit of everything</option><option value="reading">Reading and notes</option><option value="practical">Hands-on practice</option><option value="visual">Visual examples</option></select></Field>
          <Field label="Preferred language"><input id="profile-preferred-language" name="preferredLanguage" value={form.preferences.preferredLanguage} onChange={(event) => updatePreference('preferredLanguage', event.target.value)} /></Field>
          <Field label="Interests"><input id="profile-interests" name="interests" value={form.preferences.interests.join(', ')} onChange={(event) => updatePreference('interests', event.target.value.split(',').map((interest) => interest.trim()).filter(Boolean))} /><small>Separate interests with commas</small></Field>
          <label className="privacy-toggle"><input id="profile-study-reminder-enabled" name="studyReminderEnabled" type="checkbox" checked={form.preferences.studyReminderEnabled} onChange={(event) => updatePreference('studyReminderEnabled', event.target.checked)} /><span><strong>Daily study reminder</strong><small>Get a reminder if you haven’t studied yet that day.</small></span></label>
          {form.preferences.studyReminderEnabled && <Field label="Reminder time (UTC)"><input id="profile-study-reminder-time" name="studyReminderTime" type="time" value={form.preferences.studyReminderTime} onChange={(event) => updatePreference('studyReminderTime', event.target.value)} /></Field>}
        </div></Card>
        <div className="profile-form-footer"><Button disabled={busy}>{busy ? 'Saving changes…' : 'Save preferences'} <Check size={16} /></Button></div>
      </form>
      <Card className="profile-section"><div className="profile-section-title"><span className="profile-section-icon"><UsersRound size={18} /></span><div><h2>Skills to share</h2><p>Help students find a good skill exchange match.</p></div></div>
        {skillsError && <ErrorState message={skillsError} />}{skillsMessage && <div className="alert alert-success"><Check size={15} />{skillsMessage}</div>}
        <form className="profile-form-grid skill-profile-form" onSubmit={saveSkills}>
          <Field label="Skills you can offer"><input id="profile-offered-skills" name="offeredSkills" value={offered} onChange={(event) => setOffered(event.target.value)} placeholder="e.g. Python, UI design" /><small>Separate skills with commas</small></Field>
          <Field label="Skills you want to learn"><input id="profile-wanted-skills" name="wantedSkills" value={wanted} onChange={(event) => setWanted(event.target.value)} placeholder="e.g. public speaking" /><small>Separate skills with commas</small></Field>
          <Field label="Skills you’re learning"><input id="profile-learning-skills" name="learningSkills" value={learning} onChange={(event) => setLearning(event.target.value)} placeholder="e.g. data visualization" /><small>Separate skills with commas</small></Field>
          <div className="profile-form-footer"><Button disabled={skillsBusy}>{skillsBusy ? 'Saving skills…' : 'Save SkillX skills'} <Check size={16} /></Button></div>
        </form>
      </Card>
    </>}
    <Card className="account-actions"><div><h2>Account access</h2><p>Sign out of NOVA on this device.</p></div><Button variant="secondary" onClick={() => void logout()}><LogOut size={16} /> Sign out</Button></Card>
  </div>;
}
