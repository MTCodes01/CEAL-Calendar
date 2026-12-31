import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { parseCalendarParams } from './utils/dateUtils';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import ErrorBoundary from './components/ErrorBoundary';
import Footer from './components/Footer';

// Lazy-loaded pages for optimal bundle splitting and Core Web Vitals
const HomePage = React.lazy(() => import('./pages/HomePage'));
const EventsPage = React.lazy(() => import('./pages/EventsPage'));
const EventDetailPage = React.lazy(() => import('./pages/EventDetailPage'));
const Login = React.lazy(() => import('./pages/Login'));
const Signup = React.lazy(() => import('./pages/Signup'));
const CalendarPage = React.lazy(() => import('./pages/CalendarPage'));
const Profile = React.lazy(() => import('./pages/Profile'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-neutral-950">
      <div
        className="animate-spin rounded-full h-9 w-9 border-2 border-blue-600 border-t-transparent"
        role="status"
        aria-label="Loading page"
      />
    </div>
  );
}

// Protected route wrapper -- allows authenticated users, and optionally guests
function ProtectedRoute({ children, allowGuest = false }) {
  const { isAuthenticated, isGuest, loading, enterGuestMode } = useAuth();
  const location = useLocation();
  const hasValidDateParam =
    allowGuest && parseCalendarParams(location.search) !== null;

  useEffect(() => {
    if (!loading && !isAuthenticated && !isGuest && hasValidDateParam) {
      enterGuestMode();
    }
  }, [loading, isAuthenticated, isGuest, hasValidDateParam, enterGuestMode]);

  if (loading || (!isAuthenticated && !isGuest && hasValidDateParam)) {
    return <PageLoader />;
  }

  if (isAuthenticated) return children;
  if (allowGuest && isGuest) return children;
  return <Navigate to="/login" state={{ from: location }} replace />;
}

// Admin route wrapper
function AdminRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  return isAuthenticated && user?.is_staff ? children : <Navigate to="/calendar" replace />;
}

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-neutral-950 text-slate-900 dark:text-neutral-100">
                <main className="flex-1 flex flex-col">
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/events" element={<EventsPage />} />
                      <Route path="/events/:slug" element={<EventDetailPage />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/signup" element={<Signup />} />
                      <Route path="/forgot-password" element={<ForgotPassword />} />
                      <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
                      <Route
                        path="/calendar"
                        element={
                          <ProtectedRoute allowGuest={true}>
                            <CalendarPage />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/settings"
                        element={
                          <ProtectedRoute>
                            <Navigate to="/profile?tab=settings" replace />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute>
                            <Profile />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/admin"
                        element={
                          <AdminRoute>
                            <Navigate to="/profile?tab=admin" replace />
                          </AdminRoute>
                        }
                      />
                      <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
              </div>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
