import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { api, getInitialSettings, saveCachedSettings } from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import PlansModal from './components/PlansModal';
import WhatsAppWidget from './components/WhatsAppWidget';
import InterstitialModal from './components/InterstitialModal';

// Route code splitting (lazy loaded views)
import HomePage from './pages/HomePage';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const MovieDetailPage = lazy(() => import('./pages/MovieDetailPage'));
const SeriesDetailPage = lazy(() => import('./pages/SeriesDetailPage'));
const BrowsePage = lazy(() => import('./pages/BrowsePage'));
const ShortsPage = lazy(() => import('./pages/ShortsPage'));
const ShortsPlayerPage = lazy(() => import('./pages/ShortsPlayerPage'));
const PolicyPage = lazy(() => import('./pages/PolicyPage'));
const ActorProfilePage = lazy(() => import('./pages/ActorProfilePage'));
const UserProfilePage = lazy(() => import('./pages/UserProfilePage'));
const PaymentCallbackPage = lazy(() => import('./pages/PaymentCallbackPage'));
const ProfileSelectionPage = lazy(() => import('./pages/ProfileSelectionPage'));
const InstallPage = lazy(() => import('./pages/InstallPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
      <div className="w-10 h-10 border-3 border-cine-red border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-bold text-cine-muted uppercase tracking-wider animate-pulse">
        Loading Dramora...
      </span>
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  const { user, activeProfile, loading: authLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [isPlansOpen, setIsPlansOpen] = useState(false);
  const [isInterstitialOpen, setIsInterstitialOpen] = useState(false);
  const [settings, setSettings] = useState(getInitialSettings);
  const [isInstalled, setIsInstalled] = useState(
    typeof window !== 'undefined' && window.__INITIAL_IS_INSTALLED__ !== undefined
      ? window.__INITIAL_IS_INSTALLED__
      : null
  );

  const isAdminPage = location.pathname.startsWith('/admin');
  const isLoginPage = location.pathname === '/login';
  const isInstallPage = location.pathname === '/install';
  const isShortsPlayer = location.pathname.startsWith('/shorts/');
  const isProfileSelectionPage = location.pathname === '/profiles' || location.pathname === '/select-profile';

  useEffect(() => {
    // Always fetch latest server settings on mount
    api.getSettings()
      .then(s => {
        if (s?.data) {
          setSettings(s.data);
          saveCachedSettings(s.data);
        }
      })
      .catch(err => console.error('Settings load error:', err));

    const onSettingsUpdated = (e) => {
      if (e?.detail) setSettings(e.detail);
      else {
        api.getSettings().then(s => {
          if (s?.data) {
            setSettings(s.data);
            saveCachedSettings(s.data);
          }
        }).catch(() => {});
      }
    };

    window.addEventListener('settings_updated', onSettingsUpdated);
    return () => window.removeEventListener('settings_updated', onSettingsUpdated);
  }, []);

  useEffect(() => {
    if (isInstalled !== null) return;

    api.client.get('/install/status')
      .then(res => {
        setIsInstalled(res.data.isInstalled);
        if (res.data.isInstalled) {
          api.getSettings().then(s => {
            if (s.data) {
              setSettings(s.data);
              saveCachedSettings(s.data);
            }
          }).catch(err => console.error('Settings load error:', err));
        }
      })
      .catch(() => setIsInstalled(true));
  }, [isInstalled]);

  // Session interstitial ad trigger (suppressed in admin and install views)
  useEffect(() => {
    if (isAdminPage || user?.role === 'admin' || isInstallPage) return;

    if (settings?.isInterstitialEnabled && settings?.adInterstitialCode) {
      const seen = sessionStorage.getItem('dramora_interstitial_seen');
      if (!seen) {
        const timer = setTimeout(() => {
          setIsInterstitialOpen(true);
          sessionStorage.setItem('dramora_interstitial_seen', 'true');
        }, 1800);
        return () => clearTimeout(timer);
      }
    }
  }, [settings, isAdminPage, user, isInstallPage]);

  // Handle loading state
  if (isInstalled === null) {
    return <PageLoader />;
  }

  // Handle installation redirects
  if (isInstalled && isInstallPage) {
    return <Navigate to="/" replace />;
  }
  if (!isInstalled && !isInstallPage) {
    return <Navigate to="/install" replace />;
  }

  const isWhitelistedRoute =
    isLoginPage ||
    isAdminPage ||
    location.pathname === '/payment-callback' ||
    location.pathname === '/install' ||
    location.pathname.startsWith('/reset-password') ||
    ['/privacy', '/privacy-policy', '/terms', '/terms-of-service', '/dmca', '/about', '/contact', '/profiles', '/select-profile', '/shorts'].includes(location.pathname) ||
    location.pathname.startsWith('/page/');

  // Force login enforcement on website
  if (settings?.isForceLoginWeb === true && !authLoading && !user && !isWhitelistedRoute) {
    return <Navigate to="/login?forced=true" replace />;
  }

  // Profile Selection Interceptor
  if (user && !authLoading && !isAdminPage && !isWhitelistedRoute && !activeProfile) {
    return (
      <Suspense fallback={<PageLoader />}>
        <ProfileSelectionPage />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-cine-dark text-white flex flex-col">
      {!isAdminPage && !isLoginPage && !isInstallPage && !isShortsPlayer && !isProfileSelectionPage && (
        <Navbar onSearch={setSearchQuery} onOpenPlans={() => setIsPlansOpen(true)} settings={settings} />
      )}

      <PlansModal isOpen={isPlansOpen} onClose={() => setIsPlansOpen(false)} />
      {!isAdminPage && user?.role !== 'admin' && (
        <InterstitialModal
          isOpen={isInterstitialOpen}
          onClose={() => setIsInterstitialOpen(false)}
          adContent={settings?.adInterstitialCode}
          skipSeconds={settings?.adPrerollSkipSeconds || 5}
        />
      )}

      <div className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<HomePage searchQuery={searchQuery} />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/shorts" element={<ShortsPage />} />
            <Route path="/shorts/:id" element={<ShortsPlayerPage />} />
            <Route path="/movies" element={<HomePage searchQuery={searchQuery} />} />
            <Route path="/series" element={<HomePage searchQuery={searchQuery} />} />
            <Route path="/watchlist" element={<HomePage searchQuery={searchQuery} />} />
            <Route path="/profile" element={<UserProfilePage onOpenPlans={() => setIsPlansOpen(true)} />} />
            <Route path="/profiles" element={<ProfileSelectionPage />} />
            <Route path="/select-profile" element={<ProfileSelectionPage />} />
            <Route path="/movie/:id" element={<MovieDetailPage />} />
            <Route path="/series/:id" element={<SeriesDetailPage />} />
            <Route path="/actor/:name" element={<ActorProfilePage />} />
            <Route path="/privacy" element={<PolicyPage settings={settings} />} />
            <Route path="/privacy-policy" element={<PolicyPage settings={settings} />} />
            <Route path="/terms" element={<PolicyPage settings={settings} />} />
            <Route path="/terms-of-service" element={<PolicyPage settings={settings} />} />
            <Route path="/dmca" element={<PolicyPage settings={settings} />} />
            <Route path="/about" element={<PolicyPage settings={settings} />} />
            <Route path="/contact" element={<PolicyPage settings={settings} />} />
            <Route path="/page/:slug" element={<PolicyPage settings={settings} />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
            <Route path="/payment-callback" element={<PaymentCallbackPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/:tab" element={<AdminDashboardPage />} />
            <Route path="/admin/:tab/:subTab" element={<AdminDashboardPage />} />
            <Route path="/admin/:tab/:subTab/:id" element={<AdminDashboardPage />} />
            <Route path="/install" element={<InstallPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </div>

      {!isAdminPage && !isLoginPage && !isInstallPage && !isShortsPlayer && !isProfileSelectionPage && (
        <>
          <Footer settings={settings} onOpenPlans={() => setIsPlansOpen(true)} />
          <MobileBottomNav settings={settings} onOpenPlans={() => setIsPlansOpen(true)} />
          <WhatsAppWidget settings={settings} />
        </>
      )}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-cine-dark text-white flex flex-col items-center justify-center p-6 text-center gap-4">
          <h2 className="text-xl font-bold text-red-400">Something went wrong</h2>
          <p className="text-xs text-slate-400 max-w-md font-mono break-all">{this.state.error?.message || String(this.state.error)}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-brand-primary hover:bg-brand-hover text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <Router>
      <AuthProvider>
        <LanguageProvider>
          <Toaster position="top-right" toastOptions={{ style: { background: '#1C1C1C', color: '#fff', border: '1px solid #333' } }} />
          <AppContent />
        </LanguageProvider>
      </AuthProvider>
    </Router>
    </ErrorBoundary>
  );
}
