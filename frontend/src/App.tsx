import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/auth/LoginPage';
import HomePage from './pages/HomePage';
import FeedPage from './pages/FeedPage';
import ProfilePage from './pages/ProfilePage';
import AdminPayments from './pages/admin/AdminPayments';
import AdminUsers from './pages/admin/AdminUsers';
import AdminEmployees from './pages/admin/AdminEmployees';
import AdminClients from './pages/admin/AdminClients';
import AdminBilling from './pages/admin/AdminBilling';
import AdminAttendance from './pages/admin/AdminAttendance';
import AdminLocationMap from './pages/admin/AdminLocationMap';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminUniformPage from './pages/admin/AdminUniformPage';
import AdminBillHistoryPage from './pages/admin/AdminBillHistoryPage';
import AddEmployeePage from './pages/shared/AddEmployeePage';
import UniformDistributePage from './pages/shared/UniformDistributePage';
import UserProfilePage from './pages/UserProfilePage';
import IdCardPage from './pages/IdCardPage';
import AddClientPage from './pages/shared/AddClientPage';
import MyAttendancePage from './pages/shared/MyAttendancePage';
import MyPaymentsPage from './pages/shared/MyPaymentsPage';
import MessagesPage from './pages/MessagesPage';
import AppLayout from './components/common/AppLayout';
import { useBackgroundLocation } from './hooks/useBackgroundLocation';

// Inner component that uses auth context
function AppInner() {
  useBackgroundLocation(); // starts auto-tracking for non-admin users
  return null;
}

const ProtectedRoute = ({ children, roles }: { children: React.ReactNode; roles?: string[] }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
};

function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      {user && <AppInner />}
      <Toaster
        position="top-center"
        toastOptions={{
          style: { background: '#1a1a2e', color: '#fff', border: '1px solid rgba(255,255,255,0.1)' },
          success: { iconTheme: { primary: '#27ae60', secondary: '#fff' } },
          error: { iconTheme: { primary: '#e74c3c', secondary: '#fff' } },
        }}
      />
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />

        <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route path="/" element={<HomePage />} />
          <Route path="/feed" element={<FeedPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/user/:id" element={<UserProfilePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/id-card" element={<IdCardPage />} />
          <Route path="/my-attendance" element={<MyAttendancePage />} />
          <Route path="/my-payments" element={<MyPaymentsPage />} />
          <Route path="/add-employee" element={<ProtectedRoute roles={['admin', 'manager', 'rounder_supervisor']}><AddEmployeePage /></ProtectedRoute>} />
          <Route path="/add-client" element={<ProtectedRoute roles={['admin', 'manager', 'rounder_supervisor']}><AddClientPage /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute roles={['admin']}><AdminPayments /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/employees" element={<ProtectedRoute roles={['admin']}><AdminEmployees /></ProtectedRoute>} />
          <Route path="/admin/clients" element={<ProtectedRoute roles={['admin']}><AdminClients /></ProtectedRoute>} />
          <Route path="/admin/billing" element={<ProtectedRoute roles={['admin']}><AdminBilling /></ProtectedRoute>} />
          <Route path="/admin/attendance" element={<ProtectedRoute roles={['admin', 'manager', 'rounder_supervisor']}><AdminAttendance /></ProtectedRoute>} />
          <Route path="/admin/location" element={<ProtectedRoute roles={['admin', 'manager', 'rounder_supervisor']}><AdminLocationMap /></ProtectedRoute>} />
          <Route path="/admin/notifications" element={<ProtectedRoute roles={['admin']}><AdminNotificationsPage /></ProtectedRoute>} />
          <Route path="/admin/uniform" element={<ProtectedRoute roles={['admin']}><AdminUniformPage /></ProtectedRoute>} />
          <Route path="/admin/bills" element={<ProtectedRoute roles={['admin']}><AdminBillHistoryPage /></ProtectedRoute>} />
          <Route path="/uniform/distribute" element={<ProtectedRoute roles={['admin', 'manager', 'rounder_supervisor']}><UniformDistributePage /></ProtectedRoute>} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
