import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { roleHomePath } from '../lib/format';
import { CampusFlowLogo } from '../components/ui/CampusFlowLogo';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

type ViewMode = 'login' | 'forgot' | 'reset';

const REMEMBER_KEY = 'campusflow_remember_email';

const QUICK_ROLES = [
  { label: 'HOD', email: 'hod.cse@sicms.edu' },
  { label: 'Faculty', email: 'faculty.cse@sicms.edu' },
  { label: 'AO', email: 'ao@sicms.edu' },
  { label: 'Placement', email: 'placement@sicms.edu' },
];

export const LoginPage: React.FC = () => {
  const { login, provider } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const studentsImg = `${import.meta.env.BASE_URL}images/campus-students.jpg`;

  const [mode, setMode] = useState<ViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      if (rememberMe) {
        try { localStorage.setItem(REMEMBER_KEY, email.trim()); } catch { /* ignore */ }
      } else {
        try { localStorage.removeItem(REMEMBER_KEY); } catch { /* ignore */ }
      }
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(roleHomePath(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setDevToken('');
    if (!email.trim()) {
      setError('Please enter your registered email address.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await dataService.forgotPassword(email.trim());
      setInfoMessage(res.message);
      if (res.devResetToken) {
        setDevToken(res.devResetToken);
        setResetToken(res.devResetToken);
      }
      toast.info('Password reset request processed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!resetToken.trim() || newPassword.length < 8) {
      setError('Enter the reset token and a new password of at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await dataService.resetPassword(resetToken.trim(), newPassword);
      toast.success(res.message);
      setPassword('');
      setNewPassword('');
      setResetToken('');
      setDevToken('');
      setMode('login');
      setInfoMessage('Password updated successfully. Sign in with your new password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      {/* Subtle geometric mint/emerald background corners matching reference */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#078765]/12 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-[#073B35]/10 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage: 'radial-gradient(#c6dfd5 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      <div className="relative z-10 w-full max-w-[980px]">
        <div className="mb-4 flex items-center justify-between px-1">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#073B35] hover:text-[#078765] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to CampusFlow Home
          </Link>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-[#E0E8E5] text-[11px] font-medium text-[#78847F]">
            <Database className="h-3 w-3 text-[#078765]" />
            {provider === 'firebase'
              ? 'Firebase Cloud Firestore'
              : provider === 'browser'
                ? 'Browser Local DB (Pages)'
                : 'Local SQLite API'}
          </span>
        </div>

        {/* Main Split-Screen Card */}
        <div className="bg-white rounded-3xl border border-[#E0E8E5] shadow-[0_24px_60px_-20px_rgba(7,59,53,0.18)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Panel — CampusFlow Branding + Students Image */}
          <div className="lg:col-span-5 relative bg-gradient-to-br from-[#F0FBF6] via-[#E3F6EE] to-[#DDF5EC] flex flex-col justify-between overflow-hidden min-h-[300px] lg:min-h-[560px]">
            {/* Decorative emerald corner ribbons */}
            <div className="pointer-events-none absolute -top-12 -left-12 w-36 h-36 rounded-full bg-[#078765]/20" />
            <div className="pointer-events-none absolute top-0 left-0 w-24 h-24 bg-[#078765] rounded-br-[80px] opacity-90" />

            <div className="relative z-10 px-8 pt-12 pb-4 text-center flex flex-col items-center">
              <CampusFlowLogo size="xl" showText={false} dark={false} className="mb-3" />
              <h1 className="text-3xl font-extrabold tracking-tight text-[#073B35]">
                Campus<span className="text-[#078765]">Flow</span>
              </h1>
              <p className="text-sm font-semibold text-[#182522] mt-1">
                College Management System
              </p>
              <p
                className="text-base italic font-medium text-[#073B35]/85 mt-3 tracking-wide"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                Learn • Grow • Achieve
              </p>
            </div>

            <div className="relative z-10 mt-auto px-4 pt-2">
              <div className="rounded-t-2xl overflow-hidden shadow-[0_-4px_24px_rgba(7,59,53,0.08)]">
                <img
                  src={studentsImg}
                  alt="College students collaborating on laptop"
                  className="w-full h-56 sm:h-64 lg:h-72 object-cover object-top"
                />
              </div>
            </div>
          </div>

          {/* Right Panel — Pure White Auth Form */}
          <div className="lg:col-span-7 p-7 sm:p-11 lg:p-12 flex flex-col justify-center bg-white">
            {mode !== 'login' && (
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setInfoMessage(''); }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#78847F] hover:text-[#073B35] mb-5 transition-colors cursor-pointer self-start"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
            )}

            <div className="text-center mb-7">
              <h2 className="text-2xl sm:text-[28px] font-bold text-[#182522] tracking-tight">
                {mode === 'login' && 'Welcome Back!'}
                {mode === 'forgot' && 'Forgot Password'}
                {mode === 'reset' && 'Set New Password'}
              </h2>
              <p className="text-sm text-[#78847F] mt-1.5">
                {mode === 'login' && 'Sign in to continue to your dashboard'}
                {mode === 'forgot' && 'Enter your registered email to request a reset'}
                {mode === 'reset' && 'Paste your reset token and choose a strong password'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-[#F5C2C2] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-medium text-[#B42318]">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 rounded-xl border border-[#BFE8D9] bg-[#DDF5EC] px-3.5 py-3 text-xs text-[#073B35] space-y-2">
                <p>{infoMessage}</p>
                {devToken && (
                  <div className="flex items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-[#BFE8D9]">
                    <code className="text-[11px] truncate text-[#182522]">{devToken}</code>
                    <button
                      type="button"
                      onClick={() => { setMode('reset'); setError(''); }}
                      className="text-[11px] font-semibold text-[#078765] underline shrink-0 cursor-pointer"
                    >
                      Reset now
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="relative">
                  <Mail className="h-4 w-4 text-[#78847F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-label="Email Address"
                    required
                    className="w-full rounded-xl border border-[#D8E3DF] bg-white pl-10 pr-4 py-3 text-sm text-[#182522] placeholder:text-[#98A49F] focus:outline-none focus:ring-2 focus:ring-[#078765]/25 focus:border-[#078765] transition-colors"
                  />
                </div>

                <div className="relative">
                  <Lock className="h-4 w-4 text-[#78847F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-label="Password"
                    required
                    className="w-full rounded-xl border border-[#D8E3DF] bg-white pl-10 pr-11 py-3 text-sm text-[#182522] placeholder:text-[#98A49F] focus:outline-none focus:ring-2 focus:ring-[#078765]/25 focus:border-[#078765] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-1.5 rounded-lg text-[#78847F] hover:text-[#073B35] absolute right-2 top-1/2 -translate-y-1/2 transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[#182522] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-[#D8E3DF] accent-[#078765]"
                    />
                    <span>Remember Me</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setInfoMessage(''); }}
                    className="font-semibold text-[#078765] hover:text-[#073B35] transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  loading={submitting}
                  className="w-full py-3 rounded-xl text-[15px] font-semibold shadow-[0_10px_24px_-8px_rgba(7,135,101,0.55)]"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Button>

                <div className="relative py-2">
                  <div className="border-t border-[#E0E8E5]" />
                  <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-3 text-[11px] text-[#78847F]">
                    or
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2 text-xs text-[#78847F]">
                  <ShieldCheck className="h-4 w-4 text-[#078765]" />
                  <span className="font-medium text-[#182522]">Secure &amp; Trusted Platform</span>
                </div>

                {(provider === 'api' || provider === 'browser') && (
                  <div className="pt-4 mt-2 border-t border-[#EEF3F1]">
                    <p className="text-[11px] font-medium text-[#78847F] text-center mb-2">
                      Quick fill portal email · Password:{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#DDF5EC] text-[#073B35] font-semibold">
                        Campus@2026
                      </code>
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {QUICK_ROLES.map((r) => (
                        <button
                          key={r.label}
                          type="button"
                          onClick={() => { setEmail(r.email); setError(''); }}
                          className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            email.trim().toLowerCase() === r.email
                              ? 'bg-[#073B35] text-white border-[#073B35]'
                              : 'bg-[#F4F7F6] text-[#182522] border-[#E0E8E5] hover:bg-[#DDF5EC] hover:text-[#073B35]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <Input
                  label="Registered Email Address"
                  type="email"
                  placeholder="name@sicms.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Button type="submit" variant="accent" size="lg" loading={submitting} className="w-full py-3 rounded-xl">
                  Request Reset
                </Button>
                {(provider === 'api' || provider === 'browser') && (
                  <button
                    type="button"
                    onClick={() => { setMode('reset'); setError(''); }}
                    className="w-full text-center text-xs font-medium text-[#78847F] hover:text-[#073B35] cursor-pointer"
                  >
                    Already have a reset token? Enter it here
                  </button>
                )}
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <Input
                  label="Reset Token"
                  placeholder="Paste your single-use token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  required
                />
                <Input
                  label="New Password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Button type="submit" variant="accent" size="lg" loading={submitting} className="w-full py-3 rounded-xl">
                  <KeyRound className="h-4 w-4" />
                  Update Password
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
