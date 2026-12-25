import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppDispatch } from '@/src/store/hooks';
import { restoreSession } from '@/src/store/authSlice';
import { ProtectedRoute } from '@/src/components/routing/ProtectedRoute';
import { CustomerLayout } from '@/src/layouts/CustomerLayout';
import { AdminLayout } from '@/src/layouts/AdminLayout';

import { LoginPage } from '@/src/pages/auth/LoginPage';
import { RegisterPage } from '@/src/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/src/pages/auth/ForgotPasswordPage';

import { HomePage } from '@/src/pages/customer/HomePage';
import { ServicesPage } from '@/src/pages/customer/ServicesPage';
import { BookServicePage } from '@/src/pages/customer/BookServicePage';
import { MyBookingsPage } from '@/src/pages/customer/MyBookingsPage';
import { ProfilePage } from '@/src/pages/customer/ProfilePage';

import { AdminDashboardPage } from '@/src/pages/admin/AdminDashboardPage';
import { AdminServicesPage } from '@/src/pages/admin/AdminServicesPage';
import { AdminSlotsPage } from '@/src/pages/admin/AdminSlotsPage';
import { AdminBookingsPage } from '@/src/pages/admin/AdminBookingsPage';
import { AdminCustomersPage } from '@/src/pages/admin/AdminCustomersPage';

export default function App() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Authentication Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Customer Website Routes */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/book-service/:serviceId" element={<BookServicePage />} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['customer', 'admin']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Admin Console Routes (Strictly Admin Only) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="slots" element={<AdminSlotsPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="customers" element={<AdminCustomersPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
