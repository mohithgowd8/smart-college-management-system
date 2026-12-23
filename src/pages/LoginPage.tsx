import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Database,
  Eye,
  EyeOff,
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
  { role: 'HOD Portal', email: 'hod.cse@sicms.edu', icon: Building2, desc: 'Staff, students, attendance & analytics' },
  { role: 'Faculty Portal', email: 'faculty.cse@sicms.edu', icon: Users, desc: 'Syllabus, attendance & academic info' },
  { role: 'AO Portal', email: 'ao@sicms.edu', icon: Wallet, desc: 'Fees, verified payments & reports' },
  { role: 'Placement Cell', email: 'placement@sicms.edu', icon: Briefcase, desc: 'Companies, drives & registrations' },
];

export const LoginPage: React.FC = () => {
  const { login, provider } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [mode, setMode] = useState<ViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <div className="min-h-screen bg-gradient-to-br from-[#F7F8FA] via-[#F2F4F7] to-[#E9F3EF] flex flex-col lg:flex-row">
      {/* Left Institutional Brand Panel */}
      <div className="lg:w-[48%] bg-[#20252B] text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        {/* Subtle atmospheric emerald glow */}
        <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-[#16866A]/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-[#16866A]/10 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <div className="relative z-10">
          {/* Logo & Brand */}
          <div className="flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-[#16866A] flex items-center justify-center shadow-[0_8px_20px_-4px_rgba(22,134,106,0.5)]">
              <GraduationCap className="h-6 w-6 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight leading-none">SICMS</p>
              <p className="text-[11px] text-[#A6B0BC] mt-1 tracking-wide">
                Smart Integrated College Management System
              </p>
            </div>
          </div>

          <div className="mt-10 lg:mt-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.1] text-[11px] font-medium text-[#8CE0C7]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#16866A]" />
              Enterprise Academic ERP
            </div>

            <h1 className="mt-5 text-3xl sm:text-[38px] font-bold leading-[1.15] tracking-tight text-white">
              Welcome to one unified campus command center.
            </h1>
            <p className="mt-4 text-sm sm:text-[15px] text-[#A6B0BC] leading-relaxed max-w-md">
              Streamline department administration, faculty academics, verified fee ledgers, and campus placements with role-based access control.
            </p>
          </div>

          {/* Clickable Role Quick-Fill Cards */}
          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PORTAL_INFO.map((p) => {
              const Icon = p.icon;
              const isSelected = email.trim().toLowerCase() === p.email.toLowerCase();
              return (
                <button
                  key={p.role}
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setEmail(p.email);
                    setError('');
                  }}
                  className={`group text-left p-4 rounded-xl border transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-[#16866A]/18 border-[#16866A]/60 shadow-[0_0_0_1px_rgba(22,134,106,0.2)]'
                      : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] hover:border-white/[0.18]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-7 w-7 rounded-lg flex items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-[#16866A] text-white'
                            : 'bg-white/[0.08] text-[#8CE0C7] group-hover:bg-[#16866A]/30'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xs font-semibold text-white">{p.role}</span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[#7B8490] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-[11px] text-[#A6B0BC] leading-snug">{p.desc}</p>
                  <p className="text-[11px] text-[#8CE0C7] mt-2 font-mono truncate">{p.email}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Trust Footer */}
        <div className="relative z-10 mt-10 pt-6 border-t border-white/[0.09] flex flex-wrap items-center justify-between gap-3 text-xs text-[#A6B0BC]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#2BB692]" />
            <span>Role-based security &amp; verified transactions</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] text-[11px] text-white/90">
            <Database className="h-3 w-3 text-[#2BB692]" />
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

      {/* Right Authentication Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-[430px]">
          <div className="bg-white rounded-2xl border border-[#E7E9ED] shadow-[0_12px_36px_-16px_rgba(32,37,43,0.12)] p-7 sm:p-9">
            {mode !== 'login' && (
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setInfoMessage(''); }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7B8490] hover:text-[#252A31] mb-5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </button>
            )}

            <div className="mb-7">
              <div className="h-10 w-10 rounded-xl bg-[#E5F4EF] text-[#16866A] flex items-center justify-center mb-4">
                {mode === 'login' ? <Lock className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
              </div>
              <h2 className="text-[22px] font-bold text-[#252A31] tracking-tight">
                {mode === 'login' && 'Sign in to your account'}
                {mode === 'forgot' && 'Forgot password'}
                {mode === 'reset' && 'Set new password'}
              </h2>
              <p className="text-sm text-[#7B8490] mt-1 leading-relaxed">
                {mode === 'login' && 'Enter your institutional credentials to access your authorized portal.'}
                {mode === 'forgot' && 'Enter your registered email to request a password reset.'}
                {mode === 'reset' && 'Provide your single-use reset token and choose a new password.'}
              </p>
            </div>

            {error && (
              <div className="mb-5 rounded-xl border border-[#F9CACA] bg-[#FEECEC] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
                {error}
              </div>
            )}

            {infoMessage && (
              <div className="mb-5 rounded-xl border border-[#CBE8DF] bg-[#E5F4EF] px-3.5 py-3 text-xs text-[#116A53] space-y-2">
                <p>{infoMessage}</p>
                {devToken && (
                  <div className="flex items-center justify-between gap-2 bg-white rounded-lg px-2.5 py-1.5 border border-[#BBE2D5]">
                    <code className="text-[11px] truncate text-[#252A31]">{devToken}</code>
                    <button
                      type="button"
                      onClick={() => { setMode('reset'); setError(''); }}
                      className="text-[11px] font-semibold text-[#16866A] underline shrink-0 cursor-pointer"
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
                    className="pr-10"
                    required
                  />
                  <Mail className="h-4 w-4 text-[#9AA2AC] absolute right-3.5 top-[34px] pointer-events-none" />
                </div>

                <div className="relative">
                  <Input
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-1 rounded text-[#7B8490] hover:text-[#252A31] absolute right-2.5 top-[29px] transition-colors cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <span className="text-[11px] text-[#7B8490]">Auto-redirects by role</span>
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setInfoMessage(''); }}
                    className="text-xs font-semibold text-[#16866A] hover:text-[#126E57] transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button type="submit" variant="accent" size="lg" loading={submitting} className="w-full py-2.5 mt-2">
                  Sign In to Portal
                  <ArrowRight className="h-4 w-4" />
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
                <Button type="submit" variant="accent" size="lg" loading={submitting} className="w-full py-2.5">
                  Request Reset
                </Button>
                {(provider === 'api' || provider === 'browser') && (
                  <button
                    type="button"
                    onClick={() => { setMode('reset'); setError(''); }}
                    className="w-full text-center text-xs font-medium text-[#7B8490] hover:text-[#252A31] cursor-pointer"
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
                <Button type="submit" variant="accent" size="lg" loading={submitting} className="w-full py-2.5">
                  <KeyRound className="h-4 w-4" />
                  Update Password
                </Button>
              </form>
            )}

            {mode === 'login' && (provider === 'api' || provider === 'browser') && (
              <div className="mt-7 pt-5 border-t border-[#E7E9ED] text-xs text-[#7B8490] space-y-1.5">
                <p className="font-semibold text-[#252A31]">
                  {provider === 'browser' ? 'Interactive role accounts (stored in browser)' : 'Seeded local role accounts'}
                </p>
                <p className="leading-relaxed">
                  Select any portal card on the left to fill its email. Default password:{' '}
                  <code className="px-1.5 py-0.5 bg-[#E5F4EF] border border-[#CBE8DF] rounded text-[#116A53] font-semibold">
                    Campus@2026
                  </code>
                </p>
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-[#7B8490] mt-5 leading-relaxed">
            {provider === 'browser'
              ? 'GitHub Pages static hosting mode: data persists in your browser (localStorage).'
              : provider === 'api'
                ? 'Running against Local SQLite API backend. See FIREBASE_SETUP.md for Cloud Firestore.'
                : 'Connected to Firebase Authentication & Cloud Firestore.'}
          </p>
        </div>
      </div>
    </div>
  );
};
