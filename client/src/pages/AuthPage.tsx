import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, GraduationCap, Sparkles } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Field } from '../components/ui';
import { supabase } from '../config/supabase';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function AuthPage({ mode }: { mode: AuthMode }) {
  const { user, configured, connectionError, signIn, signUp, sendPasswordReset } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  if (user && mode !== 'reset') return <Navigate to="/dashboard" replace />;
  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';
  const title = isRegister ? 'Make room to grow.' : isForgot ? 'A fresh start.' : mode === 'reset' ? 'Choose a new password.' : 'Welcome back.';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      if (mode === 'register') {
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
        if (password !== confirmPassword) throw new Error('Your passwords don’t match.');
        await signUp(name.trim(), email.trim(), password);
        const { data: { session } } = supabase ? await supabase.auth.getSession() : { data: { session: null } };
        if (session) {
          navigate('/onboarding');
          return;
        }
        setSuccess('Your account is ready. Check your email to confirm your address, then sign in.');
      } else if (mode === 'login') {
        await signIn(email.trim(), password);
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        await sendPasswordReset(email.trim());
        setSuccess('If an account exists for that email, a password reset link is on its way.');
      } else {
        if (!supabase) throw new Error('Supabase is not configured. See the setup instructions.');
        if (password.length < 8) throw new Error('Use at least 8 characters for your password.');
        if (password !== confirmPassword) throw new Error('Your passwords don’t match.');
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw new Error(updateError.message);
        setSuccess('Password updated. You can now sign in with your new password.');
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-visual">
        <Link className="brand-lockup auth-brand" to="/"><span className="brand-mark"><GraduationCap size={20} /></span><span>NOVA<span className="brand-period">.</span></span></Link>
        <div className="auth-visual-content">
          <span className="hero-kicker"><Sparkles size={14} /> YOUR LEARNING SPACE</span>
          <h1>Small steps.<br />Big <span>possibilities.</span></h1>
          <p>Make learning feel a little less overwhelming—and a lot more like you.</p>
          <div className="auth-quote"><span>“</span><p>You don’t have to see the whole staircase.<br />Just take the first step.</p><small>A little reminder from NOVA</small></div>
        </div>
        <span className="auth-visual-footer">A place for your next big thing.</span>
      </div>
      <div className="auth-form-side">
        <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to home</Link>
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-mark"><GraduationCap size={18} /></span>NOVA<span className="brand-period">.</span></div>
          <span className="eyebrow">{isRegister ? 'START SOMETHING GOOD' : isForgot ? 'ACCOUNT RECOVERY' : 'YOUR JOURNEY CONTINUES'}</span>
          <h2>{title}</h2>
          <p className="auth-subtitle">{isRegister ? 'Create your free account and make a little space for learning.' : isForgot ? 'Enter the email you use with NOVA and we’ll send a reset link.' : mode === 'reset' ? 'Make it something strong and easy for you to remember.' : 'Sign in and pick up right where you left off.'}</p>
          {!configured && <div className="alert alert-warning">Supabase isn’t connected yet. Add the values from <code>client/.env.example</code> to enable account access.</div>}
          {connectionError && !error && (
            <div className="alert alert-warning" role="alert" style={{ marginBottom: '1rem', fontSize: '0.85rem' }}>
              <strong>Notice:</strong> {connectionError}
            </div>
          )}
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {success && <div className="alert alert-success" role="status">{success}</div>}
          {!(success && mode === 'register') && <form className="auth-form" onSubmit={submit}>
            {isRegister && <Field label="Full name"><input id="auth-name" name="name" required autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="How should we call you?" /></Field>}
            {mode !== 'reset' && <Field label="Email address"><input id="auth-email" name="email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></Field>}
            {!isForgot && <Field label={mode === 'reset' ? 'New password' : 'Password'}><input id="auth-password" name="password" required type="password" autoComplete={isRegister || mode === 'reset' ? 'new-password' : 'current-password'} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></Field>}
            {(isRegister || mode === 'reset') && <Field label="Confirm password"><input id="auth-confirm-password" name="confirmPassword" required type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your password again" /></Field>}
            {mode === 'login' && <div className="auth-forgot"><Link to="/forgot-password">Forgot password?</Link></div>}
            <button disabled={busy || !configured} className="button button-primary auth-submit">{busy ? 'Please wait…' : isRegister ? 'Create your account' : isForgot ? 'Send reset link' : mode === 'reset' ? 'Update password' : 'Sign in'} {!busy && <ArrowRight size={16} />}</button>
          </form>}
          <div className="auth-switch">{isRegister ? <>Already have an account? <Link to="/login">Sign in</Link></> : mode === 'login' ? <>New to NOVA? <Link to="/register">Create a free account</Link></> : <Link to="/login">Back to sign in</Link>}</div>
        </div>
        <span className="auth-legal">By continuing, you agree to learn at your own pace.</span>
      </div>
    </div>
  );
}
