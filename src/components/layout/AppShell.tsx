import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Database,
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
import { CampusFlowLogo } from '../ui/CampusFlowLogo';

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
    <div className="min-h-screen bg-[#F4F7F6] flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#052B27]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar — Deep Forest Green (#073B35) */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-40 h-screen w-[258px] bg-[#073B35] text-[#DDF5EC]/85 flex flex-col transition-transform duration-200 ease-out shrink-0 border-r border-white/[0.06]',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* CampusFlow Brand Header */}
        <div className="h-[70px] px-5 flex items-center justify-between border-b border-white/[0.08] shrink-0">
          <CampusFlowLogo size="md" dark subtitle={roleLabel(user.role)} />
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#A8DFCA] hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7FB9A4]">
            Menu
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
                      ? 'bg-[#078765] text-white shadow-[0_6px_16px_-4px_rgba(7,135,101,0.55)]'
                      : 'text-[#DDF5EC]/80 hover:bg-white/[0.08] hover:text-white',
                  )
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0 opacity-90" strokeWidth={1.85} />
                <span className="truncate flex-1">{item.label}</span>
                <ChevronRight className="h-3.5 w-3.5 opacity-40 group-hover:opacity-80 transition-opacity" />
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Status + Profile Section */}
        <div className="p-3.5 border-t border-white/[0.08] space-y-3 shrink-0 bg-[#052B27]">
          <div className="px-3 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.07] flex items-center gap-2 text-[11px] text-[#A8DFCA]">
            <Database className="h-3.5 w-3.5 text-[#5FE0B5] shrink-0" />
            <span className="truncate">
              {provider === 'firebase'
                ? 'Firebase Firestore'
                : provider === 'browser'
                  ? 'Browser Local DB'
                  : 'Local SQLite API'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 px-1.5 py-1">
            <div className="h-9 w-9 rounded-full bg-[#078765] text-white text-xs font-bold flex items-center justify-center shrink-0 ring-2 ring-[#5FE0B5]/30">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-[#A8DFCA]/80 truncate">{user.title}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#DDF5EC] bg-white/[0.05] hover:bg-[#DC2626]/25 hover:text-[#FECACA] border border-white/[0.08] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean White Top Navbar */}
        <header className="sticky top-0 z-20 h-[70px] bg-white border-b border-[#E0E8E5] px-4 sm:px-7 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#073B35] hover:bg-[#DDF5EC] border border-[#E0E8E5] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-[19px] font-bold text-[#182522] truncate leading-tight tracking-tight">
                {pageTitle}
              </h1>
              {pageSubtitle && (
                <p className="text-xs text-[#78847F] truncate hidden sm:block mt-0.5">{pageSubtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Search bar */}
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search className="h-4 w-4 text-[#78847F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search modules..."
                className="w-full rounded-full border border-[#E0E8E5] bg-[#F4F7F6] pl-9 pr-3 py-1.5 text-xs text-[#182522] placeholder:text-[#98A49F] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#078765]/20 focus:border-[#078765] transition-colors"
              />
              {quickQuery.trim() && (
                <div className="absolute left-0 right-0 top-10 bg-white rounded-xl border border-[#E0E8E5] shadow-lg overflow-hidden z-50">
                  {matchingNav.length === 0 ? (
                    <p className="px-3.5 py-2.5 text-xs text-[#78847F]">No matching module</p>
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
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-[#182522] hover:bg-[#DDF5EC] hover:text-[#073B35] text-left transition-colors cursor-pointer"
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
                className="relative p-2 rounded-full text-[#182522] hover:bg-[#DDF5EC] hover:text-[#073B35] transition-colors cursor-pointer"
                aria-label="Notification center"
              >
                <Bell className="h-[19px] w-[19px]" />
                {announcements.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
                )}
              </button>
              {notifOpen && (
                <div className="fixed sm:absolute right-4 sm:right-0 top-[70px] sm:top-12 w-[calc(100vw-2rem)] sm:w-[340px] bg-white rounded-2xl border border-[#E0E8E5] shadow-[0_18px_40px_-10px_rgba(7,59,53,0.18)] z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E0E8E5] bg-[#F4F7F6] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#182522] uppercase tracking-wide">
                      Notifications ({announcements.length})
                    </span>
                    <button onClick={() => setNotifOpen(false)} className="text-[#78847F] hover:text-[#182522] cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF3F1]">
                    {announcements.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-[#78847F]">No active notifications.</p>
                    ) : (
                      announcements.map((a) => (
                        <div key={a.id} className="px-4 py-3.5 hover:bg-[#F4F7F6] transition-colors">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <Badge variant={statusBadgeVariant(a.priority)}>{a.category}</Badge>
                            <span className="text-[11px] text-[#78847F]">Exp {formatDate(a.expiryDate)}</span>
                          </div>
                          <p className="text-xs font-semibold text-[#182522]">{a.title}</p>
                          <p className="text-xs text-[#78847F] mt-0.5 line-clamp-2 leading-relaxed">{a.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-[#E0E8E5] hidden sm:block" />

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
                className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-full hover:bg-[#F4F7F6] transition-colors cursor-pointer"
              >
                <div className="h-9 w-9 rounded-full bg-[#073B35] text-white text-xs font-bold flex items-center justify-center shrink-0 ring-2 ring-[#DDF5EC]">
                  {user.avatarInitials}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold text-[#182522] leading-tight">{user.name}</p>
                  <p className="text-[11px] text-[#78847F] leading-tight">{roleLabel(user.role)}</p>
                </div>
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-2xl border border-[#E0E8E5] shadow-[0_18px_40px_-10px_rgba(7,59,53,0.18)] z-50 p-3 space-y-2">
                  <div className="px-2.5 py-2 border-b border-[#E0E8E5]">
                    <p className="text-sm font-semibold text-[#182522]">{user.name}</p>
                    <p className="text-xs text-[#78847F] truncate">{user.email}</p>
                    <p className="text-[11px] text-[#78847F] mt-1">{user.phone}</p>
                    <div className="mt-2">
                      <Badge variant="blue">{roleLabel(user.role)}</Badge>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-[#FDECEC] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out of CampusFlow
                  </button>
                </div>
              )}
            </div>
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
