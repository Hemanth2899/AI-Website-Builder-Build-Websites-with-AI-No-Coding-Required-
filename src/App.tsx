import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { PublicHome } from './pages/PublicHome.tsx';
import {
  AuthPage,
  FeaturesPage,
  PricingPublicPage,
  RoadmapPublicPage,
  TemplatesPublicPage,
} from './pages/PublicPages.tsx';
import { DashboardLayout } from './pages/dashboard/DashboardLayout.tsx';
import { OverviewPage } from './pages/dashboard/OverviewPage.tsx';
import { WebsitesPage } from './pages/dashboard/WebsitesPage.tsx';
import { CreateWebsitePage } from './pages/dashboard/CreateWebsitePage.tsx';
import { DashboardTemplatesPage } from './pages/dashboard/DashboardTemplatesPage.tsx';
import { MediaLibraryPage } from './pages/dashboard/MediaLibraryPage.tsx';
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage.tsx';
import { TeamWorkspacePage } from './pages/dashboard/TeamWorkspacePage.tsx';
import { BillingPage } from './pages/dashboard/BillingPage.tsx';
import { SettingsPage, SupportPage } from './pages/dashboard/SettingsAndSupportPages.tsx';
import { WebsiteStudioPage } from './pages/studio/WebsiteStudioPage.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';

function FullScreenSpinner() {
  return (
    <div className="min-h-screen bg-[#070912] flex items-center justify-center text-sm text-slate-400">
      Loading AuraForge Studio...
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, authReady, isAdmin } = useAuth();
  if (!authReady) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#070912] text-slate-100 flex flex-col items-center justify-center px-6 text-center space-y-4">
      <div className="font-mono text-xs text-indigo-400">404</div>
      <h1 className="font-display text-3xl font-bold text-white">Page not found</h1>
      <p className="text-sm text-slate-400 max-w-md">
        The route you requested does not exist inside AuraForge Studio.
      </p>
      <Link
        to="/"
        className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Website */}
            <Route path="/" element={<PublicHome />} />
            <Route path="/features" element={<FeaturesPage />} />
            <Route path="/templates" element={<TemplatesPublicPage />} />
            <Route path="/pricing" element={<PricingPublicPage />} />
            <Route path="/roadmap" element={<RoadmapPublicPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />

            {/* Authenticated Dashboard */}
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <DashboardLayout />
                </RequireAuth>
              }
            >
              <Route index element={<OverviewPage />} />
              <Route path="websites" element={<WebsitesPage />} />
              <Route path="create" element={<CreateWebsitePage />} />
              <Route path="templates" element={<DashboardTemplatesPage />} />
              <Route path="media" element={<MediaLibraryPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="team" element={<TeamWorkspacePage />} />
              <Route path="billing" element={<BillingPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="support" element={<SupportPage />} />
            </Route>

            {/* Visual & Code Website Studio */}
            <Route
              path="/studio/:websiteId"
              element={
                <RequireAuth>
                  <WebsiteStudioPage />
                </RequireAuth>
              }
            />

            {/* Admin Console */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminDashboardPage />
                </RequireAdmin>
              }
            />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
