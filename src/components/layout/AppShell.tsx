import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Database,
  GraduationCap,
  LogOut,
  Menu,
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

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-[#0f2140] text-slate-200 flex flex-col transition-transform duration-200 shrink-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-blue-600 flex items-center justify-center shrink-0 shadow-sm">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white tracking-tight truncate">SICMS ERP</p>
              <p className="text-[11px] text-blue-200/80 truncate">{roleLabel(user.role)}</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded text-slate-300 hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            Workspace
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
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate flex-1">{item.label}</span>
                <ChevronRight className="h-3.5 w-3.5 opacity-40" />
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom data source indicator + logout */}
        <div className="p-3 border-t border-white/10 space-y-2 shrink-0">
          <div className="px-3 py-2 rounded-lg bg-white/5 flex items-center gap-2 text-[11px] text-slate-300">
            <Database className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">
              {provider === 'firebase'
                ? 'Firebase Firestore'
                : provider === 'browser'
                  ? 'Browser Local DB'
                  : 'Local SQLite API'}
            </span>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">{pageTitle}</h1>
              {pageSubtitle && <p className="text-xs text-slate-500 truncate hidden sm:block">{pageSubtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => { setNotifOpen((o) => !o); setProfileOpen(false); }}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Notification center"
              >
                <Bell className="h-5 w-5" />
                {announcements.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
                )}
              </button>
              {notifOpen && (
                <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-12 w-[calc(100vw-2rem)] sm:w-80 bg-white rounded-xl border border-slate-200 shadow-xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                      Notifications ({announcements.length})
                    </span>
                    <button onClick={() => setNotifOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {announcements.length === 0 ? (
                      <p className="px-4 py-8 text-center text-xs text-slate-500">No active notifications.</p>
                    ) : (
                      announcements.map((a) => (
                        <div key={a.id} className="px-4 py-3 hover:bg-slate-50">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <Badge variant={statusBadgeVariant(a.priority)}>{a.category}</Badge>
                            <span className="text-[11px] text-slate-400">Exp {formatDate(a.expiryDate)}</span>
                          </div>
                          <p className="text-xs font-semibold text-slate-800">{a.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{a.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => { setProfileOpen((o) => !o); setNotifOpen(false); }}
                className="flex items-center gap-2.5 pl-2 pr-2 sm:pr-3 py-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <div className="h-8 w-8 rounded-full bg-[#0f2140] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {user.avatarInitials}
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold text-slate-900 leading-tight">{user.name}</p>
                  <p className="text-[11px] text-slate-500 leading-tight">{user.title}</p>
                </div>
              </button>
              {profileOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-xl border border-slate-200 shadow-xl z-50 p-3 space-y-2">
                  <div className="px-2 py-1.5 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{user.phone}</p>
                    <div className="mt-2">
                      <Badge variant="navy">{roleLabel(user.role)}</Badge>
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out of portal
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};
