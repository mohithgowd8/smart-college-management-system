import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  CalendarCheck,
  CheckCircle2,
  IndianRupee,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { roleHomePath } from '../lib/format';
import { CampusFlowLogo } from '../components/ui/CampusFlowLogo';

const FEATURES = [
  {
    icon: Users,
    title: 'Student Management',
    desc: 'Centralized student profiles, roll numbers, academic progress, CGPA, backlogs, and searchable department directories.',
  },
  {
    icon: CalendarCheck,
    title: 'Attendance Tracking',
    desc: 'Daily staff and subject-wise student attendance with monthly percentages, absent alerts, and instant CSV reports.',
  },
  {
    icon: IndianRupee,
    title: 'Fee Management',
    desc: 'Verified transaction ledgers, receipts, pending dues tracking, and strict payment verification controls.',
  },
  {
    icon: Briefcase,
    title: 'Placement Support',
    desc: 'Partner companies, active job drives, automatic eligibility screening, shortlisting pipelines, and announcements.',
  },
];

const PORTALS = [
  { title: 'HOD Portal', desc: 'Oversee department staff, students, attendance analytics, and reports.', icon: Building2 },
  { title: 'Faculty Portal', desc: 'Track assigned subjects, syllabus completion, and daily class attendance.', icon: CalendarCheck },
  { title: 'AO Portal', desc: 'Manage fee billing, verified collections, dues, receipts, and ledgers.', icon: IndianRupee },
  { title: 'Placement Cell', desc: 'Publish drives, screen eligible students, and track selections.', icon: Briefcase },
];

export const WelcomePage: React.FC = () => {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const ctaTo = user ? roleHomePath(user.role) : '/login';
  const buildingImg = `${import.meta.env.BASE_URL}images/campus-building.jpg`;

  return (
    <div id="home" className="min-h-screen bg-[#F4F7F6] text-[#182522]">
      {/* Hero Section — Deep Forest Green with Curved White/Mint Wave */}
      <section className="relative bg-[#073B35] text-white overflow-hidden">
        {/* Flowing diagonal emerald/mint wave accents matching reference */}
        <svg
          viewBox="0 0 1440 760"
          fill="none"
          preserveAspectRatio="none"
          className="hidden lg:block absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M780 0H1440V760H590C670 610 735 460 760 320C782 190 770 85 780 0Z"
            fill="#078765"
            fillOpacity="0.48"
          />
          <path
            d="M870 0H1440V760H675C760 610 825 450 845 300C865 160 855 60 870 0Z"
            fill="#DDF5EC"
            fillOpacity="0.96"
          />
        </svg>

        {/* Top Navigation Bar */}
        <header className="relative z-20 max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4">
          <CampusFlowLogo size="md" dark />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <a href="#home" className="text-white border-b-2 border-[#5FE0B5] pb-1">Home</a>
            <a href="#about" className="text-[#DDF5EC]/90 hover:text-white transition-colors">About</a>
            <a href="#features" className="text-[#DDF5EC]/90 hover:text-white transition-colors">Features</a>
            <a href="#contact" className="text-[#DDF5EC]/90 hover:text-white transition-colors">Contact</a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to={ctaTo}
              className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#078765] hover:bg-[#066E53] text-white text-sm font-semibold shadow-[0_8px_20px_-6px_rgba(7,135,101,0.55)] transition-all"
            >
              {user ? 'Dashboard' : 'Login'}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg bg-white/10 text-white cursor-pointer"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {menuOpen && (
          <div className="relative z-20 md:hidden bg-[#052B27] border-t border-white/10 px-5 py-4 space-y-2">
            {['Home', 'About', 'Features', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-sm font-medium text-[#DDF5EC] hover:text-white"
              >
                {label}
              </a>
            ))}
            <Link
              to={ctaTo}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#078765] text-white text-sm font-semibold"
            >
              {user ? 'Open Dashboard' : 'Login'} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Hero Main Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-16 lg:pt-12 lg:pb-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-extrabold leading-[1.08] tracking-tight">
                <span className="text-white block">Ramachandra</span>
                <span className="text-[#5FE0B5] block mt-1">College of Engineering</span>
              </h1>
              <p className="mt-4 text-lg sm:text-xl font-semibold text-white/95">
                Smart College Management System
              </p>
              <p className="mt-1.5 text-sm font-medium tracking-wider text-[#A8DFCA]">
                Manage • Monitor • Excel
              </p>
            </div>

            <p className="text-sm sm:text-[15px] text-[#DDF5EC]/85 leading-relaxed max-w-lg">
              A modern and unified platform to manage students, faculty, attendance, verified fee ledgers, and campus placements efficiently across every department.
            </p>

            {/* 4 Reference Feature Icons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 max-w-lg">
              {[
                { icon: Users, line1: 'Student', line2: 'Management' },
                { icon: CalendarCheck, line1: 'Attendance', line2: 'Tracking' },
                { icon: IndianRupee, line1: 'Fee', line2: 'Management' },
                { icon: Briefcase, line1: 'Placement', line2: 'Support' },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.line1}
                    className="flex flex-col items-center text-center p-3 rounded-xl bg-white/[0.06] border border-white/[0.1] backdrop-blur-xs"
                  >
                    <div className="h-9 w-9 rounded-lg bg-[#078765]/35 text-[#5FE0B5] flex items-center justify-center mb-2">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-medium text-white leading-tight">{f.line1}</span>
                    <span className="text-[11px] text-[#A8DFCA] leading-tight">{f.line2}</span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to={ctaTo}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#078765] hover:bg-[#066E53] text-white text-sm font-semibold shadow-[0_12px_24px_-6px_rgba(7,135,101,0.6)] transition-all"
              >
                {user ? 'Go to Dashboard' : 'Get Started'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-white/25 hover:bg-white/10 text-white text-sm font-medium transition-colors"
              >
                Explore Features
              </a>
            </div>
          </div>

          {/* Right Column — Campus Building Image */}
          <div className="lg:col-span-6 relative">
            <div className="rounded-3xl overflow-hidden shadow-[0_24px_56px_-12px_rgba(5,43,39,0.45)] border-4 border-white bg-white">
              <img
                src={buildingImg}
                alt="Ramachandra College of Engineering campus building"
                className="w-full h-[280px] sm:h-[380px] lg:h-[420px] object-cover object-center"
              />
            </div>
            <div className="hidden sm:flex items-center gap-3 absolute -bottom-5 left-6 bg-white rounded-2xl px-4 py-3 shadow-[0_14px_30px_-8px_rgba(7,59,53,0.18)] border border-[#E0E8E5]">
              <div className="h-9 w-9 rounded-xl bg-[#DDF5EC] text-[#078765] flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#182522]">4 Role-Based Portals</p>
                <p className="text-[11px] text-[#78847F]">HOD · Faculty · AO · Placement</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#DDF5EC] text-[#073B35] text-xs font-semibold">
              About CampusFlow
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-[#182522] tracking-tight">
              Built for modern engineering institutions.
            </h2>
            <p className="mt-3 text-sm sm:text-[15px] text-[#78847F] leading-relaxed">
              CampusFlow brings academic administration, syllabus tracking, verified fee accounting, and placement operations together inside one secure, responsive workspace powered by real database records.
            </p>
            <ul className="mt-5 space-y-2.5 text-sm text-[#182522]">
              {[
                'Centralized role-based access with department isolation',
                'Verified fee transactions preventing manual status overrides',
                'Live analytics, attendance trends, and CSV report exports',
                'Instant cross-portal notification center',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#078765] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {PORTALS.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="bg-white rounded-2xl border border-[#E0E8E5] p-5 shadow-[0_2px_10px_rgba(7,59,53,0.04)] hover:border-[#078765]/40 transition-colors"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#DDF5EC] text-[#078765] flex items-center justify-center mb-3.5">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#182522]">{p.title}</h3>
                  <p className="text-xs text-[#78847F] mt-1.5 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="bg-white border-y border-[#E0E8E5] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#DDF5EC] text-[#073B35] text-xs font-semibold">
              Platform Capabilities
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-[#182522] tracking-tight">
              Everything your campus needs in one flow
            </h2>
            <p className="mt-2 text-sm text-[#78847F]">
              Designed for speed, accuracy, and complete transparency across departments.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl bg-[#F4F7F6] border border-[#E0E8E5] p-6 hover:bg-white hover:shadow-[0_12px_28px_-10px_rgba(7,59,53,0.12)] transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-[#073B35] text-[#5FE0B5] flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#182522]">{f.title}</h3>
                  <p className="text-xs text-[#78847F] mt-2 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 rounded-2xl bg-gradient-to-r from-[#073B35] to-[#078765] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 text-white">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                <BarChart3 className="h-6 w-6 text-[#5FE0B5]" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Ready to access your dashboard?</h3>
                <p className="text-xs sm:text-sm text-[#DDF5EC]/90">Sign in securely with your institutional credentials.</p>
              </div>
            </div>
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-[#073B35] hover:bg-[#DDF5EC] text-sm font-bold transition-colors"
            >
              {user ? 'Open Dashboard' : 'Login to CampusFlow'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer id="contact" className="bg-[#073B35] text-white py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-3">
            <CampusFlowLogo size="md" dark subtitle="Ramachandra College of Engineering" />
            <p className="text-xs text-[#A8DFCA] max-w-sm leading-relaxed">
              Smart Integrated College Management System connecting HOD, Faculty, Administrative Officer, and Placement Cell.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 text-xs text-[#DDF5EC]">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#5FE0B5] shrink-0" />
              <span>admin@sicms.edu</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#5FE0B5] shrink-0" />
              <span>+91 8812 248 900</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#5FE0B5] shrink-0" />
              <span>Eluru, Andhra Pradesh</span>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-5 sm:px-8 mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8DFCA]">
          <span>© 2026 CampusFlow · Ramachandra College of Engineering</span>
          <span>Secure &amp; Role-Protected Academic ERP</span>
        </div>
      </footer>
    </div>
  );
};
