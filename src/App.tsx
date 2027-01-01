import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminRoute } from './components/AdminRoute';
import { HangingSpiderman } from './components/HangingSpiderman';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SmoothScrollProvider } from './components/SmoothScrollProvider';
import { SpiderWebBackground } from './components/SpiderWebBackground';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ForbiddenPage } from './pages/ForbiddenPage';
import { GoalsPage } from './pages/GoalsPage';
import { LoginPage } from './pages/LoginPage';
import { PendingApprovalPage } from './pages/PendingApprovalPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { TodayPage } from './pages/TodayPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SmoothScrollProvider>
          <SpiderWebBackground />
          <HangingSpiderman />
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/pending" element={<PendingApprovalPage />} />
              <Route path="/403" element={<ForbiddenPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/" element={<TodayPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/goals" element={<GoalsPage />} />

                  <Route element={<AdminRoute />}>
                    <Route
                      path="/admin"
                      element={
                        <Suspense
                          fallback={
                            <div className="py-12 text-center text-sm text-secondary">
                              Loading admin portal...
                            </div>
                          }
                        >
                          <AdminPage />
                        </Suspense>
                      }
                    />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SmoothScrollProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
