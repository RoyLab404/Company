import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { LoginPage } from './pages/LoginPage';
import { OrdersPage } from './pages/OrdersPage';
import { PayrollPage } from './pages/PayrollPage';
import { ProductsPage } from './pages/ProductsPage';
import { StorefrontPage } from './pages/StorefrontPage';
import { TargetsPage } from './pages/TargetsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<StorefrontPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route
              path="orders"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'STAFF']}>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="products"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'STAFF']}>
                  <ProductsPage />
                </ProtectedRoute>
              }
            />
            <Route path="targets" element={<TargetsPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="payrolls" element={<PayrollPage />} />
            <Route
              path="audit-logs"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AuditLogsPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
