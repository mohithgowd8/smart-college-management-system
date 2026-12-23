import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Database,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dataService } from '../services/dataService';
import { roleHomePath } from '../lib/format';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

type ViewMode = 'login' | 'forgot' | 'reset';

const PORTAL_INFO = [
  { role: 'HOD', email: 'hod.cse@sicms.edu', icon: Building2, desc: 'Staff, students, attendance & analytics' },
  { role: 'Faculty', email: 'faculty.cse@sicms.edu', icon: Users, desc: 'Syllabus, attendance & academic info' },
  { role: 'AO', email: 'ao@sicms.edu', icon: Wallet, desc: 'Fees, verified payments & reports' },
  { role: 'Placement', email: 'placement@sicms.edu', icon: Briefcase, desc: 'Companies, drives & registrations' },
];

export const LoginPage: React.FC = () => {
  const { login, provider } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<ViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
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
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Institutional Brand Panel */}
      <div className="lg:w-[46%] bg-[#0f2140] text-white p-8 sm:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">SICMS</p>
              <p className="text-xs text-blue-200/80">Smart Integrated College Management System</p>
            </div>
          </div>

          <h1 className="mt-10 text-3xl sm:text-4xl font-bold leading-tight tracking-tight">
            Unified Academic, Finance &amp; Placement Operations
          </h1>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
            One centralized college ERP connecting Heads of Department, Faculty, Administrative Officers, and Placement Cells with strict backend role-based security.
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PORTAL_INFO.map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.role}
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setEmail(p.email);
                    setError('');
                  }}
                  className="text-left p-3.5 rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-blue-200 mb-1">
                    <Icon className="h-4 w-4" />
                    <span className="text-xs font-semibold text-white">{p.role} Portal</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{p.desc}</p>
                  <p className="text-[11px] text-blue-300/90 mt-1.5 font-mono truncate">{p.email}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Server-side RBAC &amp; verified transactions</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[11px]">
            <Database className="h-3 w-3 text-blue-300" />
            <span>
              {provider === 'firebase'
                ? 'Firebase Cloud Firestore'
                : provider === 'browser'
                  ? 'GitHub Pages · Browser DB'
                  : 'Local API + SQLite'}
            </span>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-7 sm:p-8">
            {mode !== 'login' && (
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setInfoMessage(''); }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 mb-4 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
            )}

            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                {mode === 'login' && 'Sign in to your portal'}
                {mode === 'forgot' && 'Forgot password'}
                {mode === 'reset' && 'Set new password'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                {mode === 'login' && 'You will be redirected automatically based on your authorized role.'}
                {mode === 'forgot' && 'Enter your institutional email to request a password reset.'}
                {mode === 'reset' && 'Provide your single-use reset token and choose a strong password.'}
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800 space-y-2">
                <p>{infoMessage}</p>
                {devToken && (
                  <div className="flex items-center justify-between gap-2 bg-white/80 rounded px-2 py-1 border border-blue-200">
                    <code className="text-[10px] truncate">{devToken}</code>
                    <button
                      type="button"
                      onClick={() => { setMode('reset'); setError(''); }}
                      className="text-[11px] font-semibold text-blue-700 underline shrink-0 cursor-pointer"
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
                  <Input
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    placeholder="name@sicms.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <Mail className="h-4 w-4 text-slate-400 absolute right-3 top-[34px] pointer-events-none" />
                </div>

                <div className="relative">
                  <Input
                    label="Password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <Lock className="h-4 w-4 text-slate-400 absolute right-3 top-[34px] pointer-events-none" />
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setInfoMessage(''); }}
                    className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>

                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  Sign In
                </Button>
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
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  Request Reset
                </Button>
                {(provider === 'api' || provider === 'browser') && (
                  <button
                    type="button"
                    onClick={() => { setMode('reset'); setError(''); }}
                    className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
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
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <Button type="submit" size="lg" loading={submitting} className="w-full">
                  <KeyRound className="h-4 w-4" />
                  Update Password
                </Button>
              </form>
            )}

            {mode === 'login' && (provider === 'api' || provider === 'browser') && (
              <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 space-y-1.5">
                <p className="font-semibold text-slate-700">
                  {provider === 'browser' ? 'Interactive role accounts (stored in browser)' : 'Seeded local role accounts'}
                </p>
                <p>Click any portal card on the left to fill its email. Default password: <code className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-800 font-semibold">Campus@2026</code></p>
              </div>
            )}
          </div>
          <p className="text-center text-[11px] text-slate-400 mt-5">
            {provider === 'browser'
              ? 'GitHub Pages static hosting mode: data persists in your browser (localStorage). Deploy with Node/SQLite or Firebase for shared multi-user cloud DB.'
              : provider === 'api'
                ? 'Running against Local SQLite API backend. See FIREBASE_SETUP.md to switch to Cloud Firestore.'
                : 'Connected to Firebase Authentication & Cloud Firestore.'}
          </p>
        </div>
      </div>
    </div>
  );
};
