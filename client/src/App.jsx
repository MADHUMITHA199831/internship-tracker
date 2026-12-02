import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';

import AuthLayout from './layouts/AuthLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import FacultyLayout from './layouts/FacultyLayout.jsx';
import StudentLayout from './layouts/StudentLayout.jsx';

import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';

import AdminDashboard from './pages/admin/Dashboard.jsx';
import AdminStudents from './pages/admin/Students.jsx';
import AdminFaculty from './pages/admin/Faculty.jsx';
import AdminCompanies from './pages/admin/Companies.jsx';
import AdminDrives from './pages/admin/Drives.jsx';
import AdminInternships from './pages/admin/Internships.jsx';
import AdminReports from './pages/admin/Reports.jsx';
import AdminAnnouncements from './pages/admin/Announcements.jsx';
import AdminNotifications from './pages/admin/Notifications.jsx';
import AdminProfile from './pages/admin/Profile.jsx';

import FacultyDashboard from './pages/faculty/Dashboard.jsx';
import FacultyStudents from './pages/faculty/Students.jsx';
import FacultyApprovals from './pages/faculty/Approvals.jsx';
import FacultyReports from './pages/faculty/Reports.jsx';
import FacultyAttendance from './pages/faculty/Attendance.jsx';
import FacultyChat from './pages/faculty/Chat.jsx';
import FacultyProfile from './pages/faculty/Profile.jsx';

import StudentDashboard from './pages/student/Dashboard.jsx';
import StudentDrives from './pages/student/Drives.jsx';
import StudentInternships from './pages/student/Internships.jsx';
import StudentReports from './pages/student/Reports.jsx';
import StudentAttendance from './pages/student/Attendance.jsx';
import StudentProfile from './pages/student/Profile.jsx';

import NotFound from './pages/NotFound.jsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner label="Loading..." />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}/dashboard`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/students" element={<AdminStudents />} />
          <Route path="/admin/faculty" element={<AdminFaculty />} />
          <Route path="/admin/companies" element={<AdminCompanies />} />
          <Route path="/admin/drives" element={<AdminDrives />} />
          <Route path="/admin/internships" element={<AdminInternships />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/announcements" element={<AdminAnnouncements />} />
          <Route path="/admin/notifications" element={<AdminNotifications />} />
          <Route path="/admin/profile" element={<AdminProfile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['faculty']} />}>
        <Route element={<FacultyLayout />}>
          <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
          <Route path="/faculty/students" element={<FacultyStudents />} />
          <Route path="/faculty/approvals" element={<FacultyApprovals />} />
          <Route path="/faculty/reports" element={<FacultyReports />} />
          <Route path="/faculty/attendance" element={<FacultyAttendance />} />
          <Route path="/faculty/chat" element={<FacultyChat />} />
          <Route path="/faculty/profile" element={<FacultyProfile />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['student']} />}>
        <Route element={<StudentLayout />}>
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/drives" element={<StudentDrives />} />
          <Route path="/student/internships" element={<StudentInternships />} />
          <Route path="/student/reports" element={<StudentReports />} />
          <Route path="/student/attendance" element={<StudentAttendance />} />
          <Route path="/student/profile" element={<StudentProfile />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
