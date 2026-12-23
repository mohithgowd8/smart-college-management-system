import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Database,
  GraduationCap,
  LogOut,
  Menu,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dataService } from '../../services/dataService';
import type { Announcement } from '../../types/models';
import { cn, formatDate, roleLabel } from '../../lib/format';
import { Badge, statusBadgeVariant } from '../ui/Card';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export const AppShell: React.FC<{
  navItems: NavItem[];
  pageTitle: string;
  pageSubtitle?: string;
  children: React.ReactNode;
}> = ({ navItems, pageTitle, pageSubtitle, children }) => {
  const { user, logout, provider } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    let active = true;
    dataService.getAnnouncements()
      .then((list) => {
        if (!active || !user) return;
        const today = new Date().toISOString().slice(0, 10);
        const visible = list.filter(
          (a) => a.published && a.expiryDate >= today && a.targetRoles.includes(user.role),
        );
        setAnnouncements(visible);
      })
      .catch(() => {
        // non-blocking for shell chrome
      });
    return () => { active = false; };
  }, [user]);

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out securely.');
    navigate('/login', { replace: true });
  };

  if (!user) return null;

  const matchingNav = quickQuery.trim()
    ? navItems.filter((item) => item.label.toLowerCase().includes(quickQuery.trim().toLowerCase()))
    : [];

  return (
    <div className="min-h-screen bg-[#F7F8FA] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#20252B]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar — Deep Charcoal (#20252B) */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-40 h-screen w-[260px] bg-[#20252B] text-[#C5CCD6] flex flex-col transition-transform duration-200 ease-out shrink-0 border-r border-white/[0.06]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* College Brand Header */}
        <div className="h-[68px] px-5 flex items-center justify-between border-b border-white/[0.07] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#16866A] flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(22,134,106,0.35)]">
              <GraduationCap className="h-5 w-5 text-white" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <p className="text-[15px] font-bold text-white tracking-tight leading-none">SICMS ERP</p>
              <p className="text-[11px] text-[#8CE0C7] mt-1 truncate font-medium">{roleLabel(user.role)}</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#A6B0BC] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8490]">
            Navigation
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150',
                    isActive
                      ? 'bg-[#16866A] text-white shadow-[0_4px_12px_-2px_rgba(22,134,106,0.4)]'
                      : 'text-[#C5CCD6] hover:bg-white/[0.06] hover:text-white',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0 opacity-90" strokeWidth={1.85} />
                <span className="truncate flex-1">{item.label}</span>
                <ChevronRight className="h-3.5 w-3.5 opacity-40 group-hover:opacity-75 transition-opacity" />
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Status + Profile Section */}
        <div className="p-3.5 border-t border-white/[0.07] space-y-3 shrink-0 bg-[#1A1F24]">
          <div className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/[0.06] flex items-center gap-2 text-[11px] text-[#A6B0BC]">
            <Database className="h-3.5 w-3.5 text-[#2BB692] shrink-0" />
            <span className="truncate">
              {provider === 'firebase'
                ? 'Firebase Firestore'
                : provider === 'browser'
                  ? 'Browser Local DB'
                  : 'Local SQLite API'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="h-9 w-9 rounded-full bg-[#16866A] text-white text-xs font-bold flex items-center justify-center shrink-0 ring-2 ring-[#16866A]/25">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-[#8A94A0] truncate">{user.title}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#C5CCD6] bg-white/[0.04] hover:bg-[#DC2626]/20 hover:text-[#FCA5A5] border border-white/[0.07] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean White Top Navbar */}
        <header className="sticky top-0 z-20 h-[68px] bg-white border-b border-[#E7E9ED] px-4 sm:px-7 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#252A31] hover:bg-[#F7F8FA] border border-[#E7E9ED] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-[18px] font-bold text-[#252A31] truncate leading-tight tracking-tight">
                {pageTitle}
              </h1>
              {pageSubtitle && (
                <p className="text-xs text-[#7B8490] truncate hidden sm:block mt-0.5">{pageSubtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick Jump Search (Desktop/Laptop) */}
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search className="h-4 w-4 text-[#7B8490] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Jump to module..."
                className="w-full rounded-lg border border-[#E7E9ED] bg-[#F7F8FA] pl-9 pr-3 py-1.5 text-xs text-[#252A31] placeholder:text-[#9AA2AC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#16866A]/20 focus:border-[#16866A] transition-colors"
              />
              {quickQuery.trim() && (
                <div className="absolute left-0 right-0 top-10 bg-white rounded-xl border border-[#E7E9ED] shadow-lg overflow-hidden z-50">
                  {matchingNav.length === 0 ? (
                    <p className="px-3.5 py-2.5 text-xs text-[#7B8490]">No matching module</p>
                  ) : (
                    matchingNav.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.to}
                          type="button"
                          onClick={() => {
                            navigate(item.to);
                            setQuickQuery('');
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#252A31] hover:bg-[#E5F4EF] hover:text-[#16866A] text-left transition-colors cursor-pointer"
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }}
                className="relative p-2 rounded-lg text-[#525A65] hover:bg-[#F7F8FA] hover:text-[#252A31] border border-transparent hover:border-[#E7E9ED] transition-colors cursor-pointer"
                aria-label="Notification center"
              >
                <Bell className="h-[19px] w-[19px]" />
                {announcements.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#16866A] ring-2 ring-white" />
                )}
              </button>
              {notifOpen && (
                <div className="fixed sm:absolute right-4 sm:right-0 top-[68px] sm:top-12 w-[calc(100vw-2rem)] sm:w-[340px] bg-white rounded-2xl border border-[#E7E9ED] shadow-[0_18px_40px_-10px_rgba(32,37,43,0.16)] z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E7E9ED] bg-[#FAFBFD] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#252A31] uppercase tracking-wide">
                      Notifications ({announcements.length})
                    </span>
                    <button onClick={() => setNotifOpen(false)} className="text-[#7B8490] hover:text-[#252A31] cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF0F3]">
                    {announcements.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[#7B8490]">No active notifications.</p>
                    ) : (
                      announcements.map((a) => (
                        <div key={a.id} className="px-4 py-3.5 hover:bg-[#F7F8FA] transition-colors">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <Badge variant={statusBadgeVariant(a.priority)}>{a.category}</Badge>
                            <span className="text-[11px] text-[#7B8490]">Exp {formatDate(a.expiryDate)}</span>
                          </div>
                          <p className="text-xs font-semibold text-[#252A31]">{a.title}</p>
                          <p className="text-xs text-[#7B8490] mt-0.5 line-clamp-2 leading-relaxed">{a.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-[#E7E9ED] hidden sm:block" />

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-xl hover:bg-[#F7F8FA] transition-colors cursor-pointer"
              >
                <div className="h-8 w-8 rounded-full bg-[#20252B] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user.avatarInitials}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold text-[#252A31] leading-tight">{user.name}</p>
                  <p className="text-[11px] text-[#7B8490] leading-tight">{roleLabel(user.role)}</p>
                </div>
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl border border-[#E7E9ED] shadow-[0_18px_40px_-10px_rgba(32,37,43,0.16)] z-50 p-3 space-y-2">
                  <div className="px-2.5 py-2 border-b border-[#E7E9ED]">
                    <p className="text-sm font-semibold text-[#252A31]">{user.name}</p>
                    <p className="text-xs text-[#7B8490] truncate">{user.email}</p>
                    <p className="text-[11px] text-[#7B8490] mt-1">{user.phone}</p>
                    <div className="mt-2">
                      <Badge variant="blue">{roleLabel(user.role)}</Badge>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-[#FEECEC] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out of portal
                  </button>
                </div>
              )}
            </div>

            {/* Direct Logout Button (Desktop) */}
            <button
              onClick={handleLogout}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#525A65] hover:text-[#DC2626] hover:bg-[#FEECEC] border border-[#E7E9ED] transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
