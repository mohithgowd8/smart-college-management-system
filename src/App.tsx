import React from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  ClipboardCheck,
  FileBarChart2,
  GraduationCap,
  LayoutDashboard,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell, type NavItem } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { roleHomePath } from './lib/format';
import { LoginPage } from './pages/LoginPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';

// HOD pages
import { HodOverview } from './pages/hod/HodOverview';
import { StaffManagement } from './pages/hod/StaffManagement';
import { StaffAttendance } from './pages/hod/StaffAttendance';
import { StudentManagement } from './pages/hod/StudentManagement';
import { StudentAttendance } from './pages/hod/StudentAttendance';

// Faculty pages
import { FacultyOverview } from './pages/faculty/FacultyOverview';
import { SyllabusManagement } from './pages/faculty/SyllabusManagement';
import { MyAttendance } from './pages/faculty/MyAttendance';
import { MarkAttendance } from './pages/faculty/MarkAttendance';
import { AcademicInfo } from './pages/faculty/AcademicInfo';

// AO pages
import { AoOverview } from './pages/ao/AoOverview';
import { FeeManagement } from './pages/ao/FeeManagement';
import { FeeReports } from './pages/ao/FeeReports';

// Placement pages
import { PlacementOverview } from './pages/placement/PlacementOverview';
import { NotificationsPage } from './pages/placement/NotificationsPage';
import { JobsPage } from './pages/placement/JobsPage';
import { RegistrationsPage } from './pages/placement/RegistrationsPage';

const HOD_NAV: NavItem[] = [
  { to: '/hod', label: 'Analytics Overview', icon: LayoutDashboard, end: true },
  { to: '/hod/staff', label: 'Staff Management', icon: Users },
  { to: '/hod/staff-attendance', label: 'Staff Attendance', icon: CalendarCheck },
  { to: '/hod/students', label: 'Student Management', icon: GraduationCap },
  { to: '/hod/student-attendance', label: 'Student Attendance', icon: ClipboardCheck },
];

const FACULTY_NAV: NavItem[] = [
  { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/faculty/syllabus', label: 'Syllabus Progress', icon: BookOpen },
  { to: '/faculty/my-attendance', label: 'My Attendance', icon: CalendarCheck },
  { to: '/faculty/mark-attendance', label: 'Student Attendance', icon: ClipboardCheck },
  { to: '/faculty/academics', label: 'Academic Info', icon: GraduationCap },
];

const AO_NAV: NavItem[] = [
  { to: '/ao', label: 'Fee Analytics', icon: LayoutDashboard, end: true },
  { to: '/ao/fees', label: 'Fee Management', icon: Wallet },
  { to: '/ao/reports', label: 'Fee Reports & Ledger', icon: FileBarChart2 },
];

const PLACEMENT_NAV: NavItem[] = [
  { to: '/placement', label: 'Analytics Overview', icon: LayoutDashboard, end: true },
  { to: '/placement/notifications', label: 'Notifications', icon: Bell },
  { to: '/placement/jobs', label: 'Companies & Jobs', icon: Briefcase },
  { to: '/placement/registrations', label: 'Student Registrations', icon: UserCheck },
];

const RootRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? roleHomePath(user.role) : '/login'} replace />;
};

const PortalRoute: React.FC<{
  allowedRole: 'hod' | 'faculty' | 'ao' | 'placement';
  navItems: NavItem[];
  title: string;
  subtitle: string;
  element: React.ReactNode;
}> = ({ allowedRole, navItems, title, subtitle, element }) => (
  <ProtectedRoute allowedRoles={[allowedRole]}>
    <AppShell navItems={navItems} pageTitle={title} pageSubtitle={subtitle}>
      {element}
    </AppShell>
  </ProtectedRoute>
);

const Router =
  (import.meta.env.VITE_ROUTER_MODE as string | undefined)?.toLowerCase() === 'hash'
    ? HashRouter
    : BrowserRouter;

export function App() {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/unauthorized" element={<UnauthorizedPage />} />

            {/* HOD Portal */}
            <Route path="/hod" element={<PortalRoute allowedRole="hod" navItems={HOD_NAV} title="HOD Analytics Overview" subtitle="Live department performance, attendance, and placements" element={<HodOverview />} />} />
            <Route path="/hod/staff" element={<PortalRoute allowedRole="hod" navItems={HOD_NAV} title="Staff Management" subtitle="Manage department faculty profiles and employment records" element={<StaffManagement />} />} />
            <Route path="/hod/staff-attendance" element={<PortalRoute allowedRole="hod" navItems={HOD_NAV} title="Staff Attendance" subtitle="Mark daily faculty attendance and export monthly reports" element={<StaffAttendance />} />} />
            <Route path="/hod/students" element={<PortalRoute allowedRole="hod" navItems={HOD_NAV} title="Student Management" subtitle="Add, view, edit, and filter department student profiles" element={<StudentManagement />} />} />
            <Route path="/hod/student-attendance" element={<PortalRoute allowedRole="hod" navItems={HOD_NAV} title="Student Attendance" subtitle="Subject-wise overview, monthly reports, and absent records" element={<StudentAttendance />} />} />

            {/* Faculty Portal */}
            <Route path="/faculty" element={<PortalRoute allowedRole="faculty" navItems={FACULTY_NAV} title="Faculty Dashboard" subtitle="Assigned subjects, syllabus completion, and personal attendance" element={<FacultyOverview />} />} />
            <Route path="/faculty/syllabus" element={<PortalRoute allowedRole="faculty" navItems={FACULTY_NAV} title="Syllabus Management" subtitle="Update unit progress and generate syllabus reports" element={<SyllabusManagement />} />} />
            <Route path="/faculty/my-attendance" element={<PortalRoute allowedRole="faculty" navItems={FACULTY_NAV} title="My Attendance" subtitle="Monthly personal attendance and percentage summary" element={<MyAttendance />} />} />
            <Route path="/faculty/mark-attendance" element={<PortalRoute allowedRole="faculty" navItems={FACULTY_NAV} title="Student Attendance" subtitle="Mark Present/Absent by subject and date with history export" element={<MarkAttendance />} />} />
            <Route path="/faculty/academics" element={<PortalRoute allowedRole="faculty" navItems={FACULTY_NAV} title="Student Academic Information" subtitle="Authorized department student records and attendance rates" element={<AcademicInfo />} />} />

            {/* AO Portal */}
            <Route path="/ao" element={<PortalRoute allowedRole="ao" navItems={AO_NAV} title="Administrative Officer Overview" subtitle="Centralized fee collections, dues, and verified transaction analytics" element={<AoOverview />} />} />
            <Route path="/ao/fees" element={<PortalRoute allowedRole="ao" navItems={AO_NAV} title="Fee Management" subtitle="Manage fee accounts and record independently verified payments" element={<FeeManagement />} />} />
            <Route path="/ao/reports" element={<PortalRoute allowedRole="ao" navItems={AO_NAV} title="Fee Reports & Ledger" subtitle="Student-wise dues report, verified ledger, and CSV exports" element={<FeeReports />} />} />

            {/* Placement Portal */}
            <Route path="/placement" element={<PortalRoute allowedRole="placement" navItems={PLACEMENT_NAV} title="Placement Analytics" subtitle="Companies, job opportunities, registrations, and selections" element={<PlacementOverview />} />} />
            <Route path="/placement/notifications" element={<PortalRoute allowedRole="placement" navItems={PLACEMENT_NAV} title="Placement Notifications" subtitle="Create, publish, expire, and manage campus announcements" element={<NotificationsPage />} />} />
            <Route path="/placement/jobs" element={<PortalRoute allowedRole="placement" navItems={PLACEMENT_NAV} title="Companies & Job Drives" subtitle="Manage partner organizations, roles, packages, and deadlines" element={<JobsPage />} />} />
            <Route path="/placement/registrations" element={<PortalRoute allowedRole="placement" navItems={PLACEMENT_NAV} title="Student Registrations" subtitle="Eligibility screening, registration, shortlisting, and selections" element={<RegistrationsPage />} />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
}

export default App;
