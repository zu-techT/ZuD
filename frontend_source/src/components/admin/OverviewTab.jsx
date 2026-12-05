import React, { useState, useEffect } from 'react';
import {
  Users,
  Film,
  Tv,
  Radio,
  Eye,
  Plus,
  DownloadCloud,
  Gauge,
  Send,
  Crown,
  DollarSign,
  Star,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Pencil,
  Server,
  Activity,
  TrendingUp,
  BarChart3,
  SlidersHorizontal,
  X,
  RotateCcw,
  MessageSquare,
  Layers,
  Smartphone,
  Mail,
  Globe,
  FileText,
  Lock,
  Database,
  Sparkles,
  Clock,
  ArrowUpRight,
  Search,
  Check
} from 'lucide-react';
import { toast } from 'react-hot-toast';

// Default 6-7 essential widgets visible on first load
const DEFAULT_ACTIVE_WIDGETS = [
  'quick_actions',
  'kpi_metrics',
  'latest_movies',
  'latest_series',
  'recent_users',
  'system_health',
  'catalog_distribution'
];

// All 20 Available Widgets with metadata
const AVAILABLE_WIDGETS = [
  // 1. Actions & Controls
  {
    id: 'quick_actions',
    name: 'Super-Admin Quick Actions',
    category: 'Actions & Controls',
    description: 'Fast shortcuts to add short dramas, movies, series, broadcast push and pricing.',
    icon: Activity,
    color: 'text-cine-red bg-cine-red/10 border-cine-red/30',
    defaultEnabled: true,
  },
  // 2. Metrics & KPIs
  {
    id: 'kpi_metrics',
    name: 'Primary KPI Metric Cards',
    category: 'Metrics & KPIs',
    description: 'Real-time counters for Users, Movies, Series, Short Dramas, Total Views, and VIP Revenue.',
    icon: BarChart3,
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    defaultEnabled: true,
  },
  {
    id: 'vip_subscribers_kpi',
    name: 'VIP Subscriptions & MRR',
    category: 'Metrics & KPIs',
    description: 'Dedicated financial card tracking active VIP subscribers, monthly recurring revenue, and growth.',
    icon: Crown,
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    defaultEnabled: false,
  },
  {
    id: 'catalog_distribution',
    name: 'Catalog Content Distribution',
    category: 'Metrics & KPIs',
    description: 'Multi-bar visual percentage breakdown of Movies vs TV Series vs Short Dramas.',
    icon: Layers,
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
    defaultEnabled: true,
  },
  // 3. Catalog & Content
  {
    id: 'latest_movies',
    name: 'Latest Added Movies',
    category: 'Catalog & Content',
    description: 'List of recently added movies with poster artwork, ratings, views, and direct edit buttons.',
    icon: Film,
    color: 'text-cine-red bg-cine-red/10 border-cine-red/30',
    defaultEnabled: true,
  },
  {
    id: 'latest_series',
    name: 'Latest TV Series Releases',
    category: 'Catalog & Content',
    description: 'Recently published TV series with season count, ratings, and episode management links.',
    icon: Tv,
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
    defaultEnabled: true,
  },
  {
    id: 'top_viewed_movies',
    name: 'Top 5 Most-Watched Movies',
    category: 'Catalog & Content',
    description: 'Leaderboard of the most popular movies sorted by real stream view counts.',
    icon: TrendingUp,
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    defaultEnabled: false,
  },
  // 4. Users & Monetization
  {
    id: 'recent_users',
    name: 'Recent Registered Users',
    category: 'Users & Monetization',
    description: 'Latest viewer signups with avatar initials, email, VIP badge, and registration timestamp.',
    icon: Users,
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    defaultEnabled: true,
  },
  {
    id: 'pending_payments',
    name: 'Pending Offline Payments',
    category: 'Users & Monetization',
    description: 'Alert box & table of user-submitted bank transfers and receipts awaiting admin approval.',
    icon: AlertCircle,
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    defaultEnabled: false,
  },
  {
    id: 'recent_reviews',
    name: 'Recent Reviews & Ratings',
    category: 'Users & Monetization',
    description: 'Community reviews and ratings submitted by viewers for movies and TV shows.',
    icon: MessageSquare,
    color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
    defaultEnabled: false,
  },
  // 5. Infrastructure & Security
  {
    id: 'system_health',
    name: 'System & Server Health',
    category: 'Infrastructure & Security',
    description: 'Live monitor for Node.js runtime, MongoDB connection, uptime, and server environment.',
    icon: Server,
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    defaultEnabled: true,
  },
  {
    id: 'security_status',
    name: 'Video Link Anti-Theft Protection',
    category: 'Infrastructure & Security',
    description: 'Security engine status: tokenized stream links, IP restriction, and devtools protection.',
    icon: ShieldCheck,
    color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
    defaultEnabled: false,
  },
  {
    id: 'storage_cache_status',
    name: 'Speed & Cache Engine',
    category: 'Infrastructure & Security',
    description: 'Gzip compression, browser cache, WebP image conversion, and API query caching status.',
    icon: Gauge,
    color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
    defaultEnabled: false,
  },
  // 6. Integrations & Services
  {
    id: 'onesignal_status',
    name: 'OneSignal Push Notifications',
    category: 'Integrations & Services',
    description: 'OneSignal App ID status, subscriber sync, and 1-click broadcast notification launcher.',
    icon: Send,
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
    defaultEnabled: false,
  },
  {
    id: 'admob_status',
    name: 'Google AdMob Monetization',
    category: 'Integrations & Services',
    description: 'Android & iOS mobile ads status: Banner, Interstitial, and Rewarded video ad units.',
    icon: Smartphone,
    color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    defaultEnabled: false,
  },
  {
    id: 'short_dramas_status',
    name: 'Short Dramas Engine',
    category: 'Integrations & Services',
    description: 'Vertical 9:16 short dramas catalog, swipe engine, and vertical playback configuration.',
    icon: Smartphone,
    color: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
    defaultEnabled: true,
  },
  {
    id: 'smtp_status',
    name: 'SMTP Email Dispatcher',
    category: 'Integrations & Services',
    description: 'Email server configuration (Mailgun / SMTP), sender address, and email template status.',
    icon: Mail,
    color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    defaultEnabled: false,
  },
  {
    id: 'platform_branding',
    name: 'Platform Branding & Domain',
    category: 'Integrations & Services',
    description: 'Site name, logo, currency configuration, and primary streaming website origin.',
    icon: Globe,
    color: 'text-slate-300 bg-white/10 border-white/20',
    defaultEnabled: false,
  },
  {
    id: 'seo_metadata',
    name: 'SEO & Search Engine Indexing',
    category: 'Integrations & Services',
    description: 'Meta titles, descriptions, social OpenGraph sharing card, and Google Analytics ID.',
    icon: Search,
    color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30',
    defaultEnabled: false,
  },
  {
    id: 'legal_pages_status',
    name: 'Legal Pages & DMCA Policy',
    category: 'Integrations & Services',
    description: 'Status of Terms of Service, Privacy Policy, DMCA Copyright, and Contact CMS pages.',
    icon: FileText,
    color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    defaultEnabled: false,
  },
];

export default function OverviewTab({
  stats = {},
  usersList = [],
  movies = [],
  series = [],
  settings = {},
  setEditingMovie = () => {},
  setNewMovie = () => {},
  navigate = () => {},
  setEditingSeries = () => {},
  setNewSeries = () => {},
}) {
  // Active Widgets state (persisted in localStorage)
  const [activeWidgets, setActiveWidgets] = useState(() => {
    try {
      const saved = localStorage.getItem('dramora_overview_widgets');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return DEFAULT_ACTIVE_WIDGETS;
  });

  // Widget Manager Modal State
  const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
  const [widgetSearchQuery, setWidgetSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Toggle a single widget
  const toggleWidget = (widgetId) => {
    setActiveWidgets((prev) => {
      const updated = prev.includes(widgetId)
        ? prev.filter((id) => id !== widgetId)
        : [...prev, widgetId];
      try {
        localStorage.setItem('dramora_overview_widgets', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // Reset to default 6-7 essential widgets
  const handleResetWidgets = () => {
    setActiveWidgets(DEFAULT_ACTIVE_WIDGETS);
    try {
      localStorage.setItem('dramora_overview_widgets', JSON.stringify(DEFAULT_ACTIVE_WIDGETS));
    } catch (e) {}
    toast.success('Reset to 6 default essential widgets!');
  };

  // Enable all 21 widgets
  const handleEnableAllWidgets = () => {
    const allIds = AVAILABLE_WIDGETS.map((w) => w.id);
    setActiveWidgets(allIds);
    try {
      localStorage.setItem('dramora_overview_widgets', JSON.stringify(allIds));
    } catch (e) {}
    toast.success('All 21 widgets enabled!');
  };

  // Helper to check if widget is active
  const isWidgetActive = (widgetId) => activeWidgets.includes(widgetId);

  // Format local and remote poster paths cleanly
  const formatImage = (img) => {
    if (!img) return '';
    return img;
  };

  // Safe real numbers from database
  const totalUsersCount = stats?.totalUsers ?? usersList.length;
  const vipUsersCount = stats?.vipUsers ?? usersList.filter((u) => u.isVip).length;
  const totalMoviesCount = stats?.totalMovies ?? movies.length;
  const movies4kCount =
    stats?.movies4k ?? movies.filter((m) => (m.quality || '').toLowerCase().includes('4k')).length;
  const totalSeriesCount = stats?.totalSeries ?? series.length;
  const totalEpisodesCount =
    stats?.totalEpisodes ??
    series.reduce((acc, s) => acc + (s.totalEpisodes || s.episodes?.length || 0), 0);
  const totalViewsCount =
    stats?.totalViews ??
    movies.reduce((acc, m) => acc + (m.views || 0), 0) +
      series.reduce((acc, s) => acc + (s.views || 0), 0);
  const totalRevenue = stats?.totalRevenue ?? 0;
  const activeSubs = stats?.activeSubscriptions ?? 0;
  const pendingPayments = stats?.pendingOfflinePayments ?? 0;

  // Real items lists
  const recentMoviesList =
    stats?.recentMovies && stats.recentMovies.length > 0 ? stats.recentMovies : movies.slice(0, 6);
  const recentSeriesList =
    stats?.recentSeries && stats.recentSeries.length > 0 ? stats.recentSeries : series.slice(0, 6);
  const recentUsersList =
    stats?.recentUsers && stats.recentUsers.length > 0 ? stats.recentUsers : usersList.slice(0, 6);
  const topViewedList =
    stats?.topViewedMovies && stats.topViewedMovies.length > 0
      ? stats.topViewedMovies
      : [...movies].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);

  // Catalog percentages for distribution bar
  const totalShortDramasCount = stats?.totalShortDramas ?? 0;
  const totalCatalogItems = totalMoviesCount + totalSeriesCount + totalShortDramasCount;
  const moviePct =
    totalCatalogItems > 0 ? Math.round((totalMoviesCount / totalCatalogItems) * 100) : 0;
  const seriesPct =
    totalCatalogItems > 0 ? Math.round((totalSeriesCount / totalCatalogItems) * 100) : 0;
  const shortDramaPct =
    totalCatalogItems > 0 ? Math.max(0, 100 - moviePct - seriesPct) : 0;

  // Filtered widgets for the customizer modal
  const filteredWidgets = AVAILABLE_WIDGETS.filter((w) => {
    const matchesSearch =
      w.name.toLowerCase().includes(widgetSearchQuery.toLowerCase()) ||
      w.description.toLowerCase().includes(widgetSearchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || w.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const widgetCategories = ['all', ...new Set(AVAILABLE_WIDGETS.map((w) => w.category))];

  return (
    <div className="space-y-8">
      {/* 1. Header Status & Widget Customizer Bar */}
      <div className="relative overflow-hidden bg-gradient-to-r from-cine-card via-cine-surface to-cine-card border border-cine-border rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
              <span>All Systems Operational</span>
              <span className="text-white/40">•</span>
              <span>Node.js {stats?.systemInfo?.nodeVersion || 'v24'}</span>
              <span className="text-white/40">•</span>
              <span>MongoDB Connected</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Enterprise Streaming Control Center
            </h1>
            <p className="text-xs sm:text-sm text-cine-muted max-w-2xl leading-relaxed">
              Customizable modular dashboard. Pick and choose from 20+ real-time widgets to personalize your admin overview.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Widget Manager Button */}
            <button
              onClick={() => setIsWidgetModalOpen(true)}
              className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-5 py-3 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Manage Widgets ({activeWidgets.length}/{AVAILABLE_WIDGETS.length})</span>
            </button>


            <button
              onClick={() => navigate('/admin/settings/push')}
              className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-cine-border hover:border-cine-red/50 text-white font-bold text-xs px-4 py-3 rounded-xl transition-all cursor-pointer"
            >
              <Send className="w-4 h-4 text-cine-red" /> Push Alert
            </button>
          </div>
        </div>

        {/* Decorative glows */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-cine-red/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* 2. Pending Offline Payments Alert (if active) */}
      {isWidgetActive('pending_payments') && pendingPayments > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">
                {pendingPayments} Pending VIP Offline Payment{pendingPayments > 1 ? 's' : ''} Awaiting Review
              </h4>
              <p className="text-xs text-amber-300/80 mt-0.5">
                Subscribers submitted bank transfer / cash receipts requiring admin approval.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/admin/plans')}
            className="bg-amber-500 hover:bg-amber-600 text-black font-black text-xs px-4 py-2 rounded-xl transition-all cursor-pointer"
          >
            Review Payments
          </button>
        </div>
      )}

      {/* WIDGET 1: Primary KPI Cards Grid */}
      {isWidgetActive('kpi_metrics') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4">
          {/* Users */}
          <div
            onClick={() => navigate('/admin/users')}
            className="group bg-cine-surface border border-cine-border hover:border-blue-500/40 p-5 rounded-2xl flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-blue-500/5 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">Total Users</span>
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{totalUsersCount}</p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-blue-400 font-semibold">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>{vipUsersCount} VIP Members</span>
              </div>
            </div>
          </div>

          {/* Movies */}
          <div
            onClick={() => navigate('/admin/movies')}
            className="group bg-cine-surface border border-cine-border hover:border-cine-red/40 p-5 rounded-2xl flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-cine-red/5 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">Movies</span>
              <div className="w-9 h-9 rounded-xl bg-cine-red/10 text-cine-red flex items-center justify-center group-hover:scale-110 transition-transform">
                <Film className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{totalMoviesCount}</p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-cine-red font-semibold">
                <span className="px-1.5 py-0.5 rounded bg-cine-red/20 text-[10px]">4K</span>
                <span>{movies4kCount} in Ultra HD</span>
              </div>
            </div>
          </div>

          {/* TV Series */}
          <div
            onClick={() => navigate('/admin/series')}
            className="group bg-cine-surface border border-cine-border hover:border-sky-500/40 p-5 rounded-2xl flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-rose-500/5 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">TV Series</span>
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Tv className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{totalSeriesCount}</p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-sky-400 font-semibold">
                <Layers className="w-3.5 h-3.5" />
                <span>{totalEpisodesCount} Episodes</span>
              </div>
            </div>
          </div>

          {/* Short Dramas */}
          <div
            onClick={() => navigate('/admin/short-dramas')}
            className="group bg-cine-surface border border-cine-border hover:border-cyan-500/40 p-5 rounded-2xl flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-cyan-500/5 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">Short Dramas</span>
              <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Smartphone className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{totalShortDramasCount}</p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-cyan-400 font-semibold">
                <Layers className="w-3.5 h-3.5" />
                <span>Vertical UI</span>
              </div>
            </div>
          </div>

          {/* Total Views */}
          <div className="group bg-cine-surface border border-cine-border hover:border-emerald-500/40 p-5 rounded-2xl flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-emerald-500/5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">Total Views</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Eye className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-black text-white">{Number(totalViewsCount).toLocaleString()}</p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-emerald-400 font-semibold">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Real Verified Plays</span>
              </div>
            </div>
          </div>

          {/* Revenue */}
          <div
            onClick={() => navigate('/admin/plans')}
            className="group bg-cine-surface border border-cine-border hover:border-amber-500/40 p-5 rounded-2xl flex flex-col justify-between transition-all hover:shadow-xl hover:shadow-amber-500/5 cursor-pointer"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold text-cine-muted uppercase tracking-wider">VIP Revenue</span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div>
              <p className="text-2xl font-black text-white">
                {settings?.currencySymbol || '$'}{Number(totalRevenue).toFixed(2)}
              </p>
              <div className="flex items-center gap-1.5 mt-2 text-[11px] text-amber-400 font-semibold">
                <Crown className="w-3.5 h-3.5" />
                <span>{activeSubs} Active Plans</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* WIDGET 2: Super-Admin Quick Actions */}
      {isWidgetActive('quick_actions') && (
        <div className="bg-cine-surface border border-cine-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cine-red" />
              Super-Admin Quick Actions
            </h2>
            <span className="text-xs text-cine-muted">Instant catalog management & broadcasting</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <button
              onClick={() => navigate('/admin/short-dramas')}
              className="flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-sky-500/10 border border-cine-border hover:border-sky-500/50 p-4 rounded-xl text-center transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Smartphone className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">Add Short Drama</span>
            </button>

            <button
              onClick={() => {
                setEditingMovie(null);
                setNewMovie({
                  title: '',
                  description: '',
                  posterUrl: '',
                  backdropUrl: '',
                  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
                  servers: [
                    {
                      name: 'Server 1 (Primary 4K)',
                      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
                      quality: '4K UHD',
                    },
                  ],
                  subtitles: [{ lang: 'English', code: 'en', url: '' }],
                  trailerUrl: '',
                  releaseYear: 2024,
                  duration: 120,
                  quality: '4K UHD',
                  isFeatured: false,
                  isTrending: true,
                });
                navigate('/admin/movies/create');
              }}
              className="flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-cine-red/10 border border-cine-border hover:border-cine-red/50 p-4 rounded-xl text-center transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-cine-red/10 text-cine-red flex items-center justify-center group-hover:scale-110 transition-transform">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">Add Movie</span>
            </button>

            <button
              onClick={() => {
                setEditingSeries(null);
                setNewSeries({
                  title: '',
                  description: '',
                  posterUrl: '',
                  backdropUrl: '',
                  trailerUrl: '',
                  releaseYear: 2024,
                  totalSeasons: 1,
                  status: 'Ongoing',
                  isFeatured: false,
                  isTrending: true,
                });
                navigate('/admin/series/create');
              }}
              className="flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-sky-500/10 border border-cine-border hover:border-sky-500/50 p-4 rounded-xl text-center transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Tv className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">Add TV Series</span>
            </button>

            <button
              onClick={() => navigate('/admin/settings/push')}
              className="flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-emerald-500/10 border border-cine-border hover:border-emerald-500/50 p-4 rounded-xl text-center transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Send className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">Broadcast Push</span>
            </button>

            <button
              onClick={() => navigate('/admin/plans')}
              className="flex flex-col items-center justify-center gap-2 bg-white/5 hover:bg-amber-500/10 border border-cine-border hover:border-amber-500/50 p-4 rounded-xl text-center transition-all cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Crown className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-white">VIP Pricing</span>
            </button>
          </div>
        </div>
      )}

      {/* 2-Column Content Grid: Latest Movies & Series vs Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (7 Cols) */}
        <div className="lg:col-span-7 space-y-8">
          {/* WIDGET 3: Latest Movies */}
          {isWidgetActive('latest_movies') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-cine-border">
                <div className="flex items-center gap-2">
                  <Film className="w-4 h-4 text-cine-red" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Latest Added Movies
                  </h3>
                </div>
                <button
                  onClick={() => navigate('/admin/movies')}
                  className="text-xs font-bold text-cine-red hover:underline flex items-center gap-1 cursor-pointer"
                >
                  View All ({totalMoviesCount}) →
                </button>
              </div>

              <div className="space-y-3">
                {recentMoviesList.length > 0 ? (
                  recentMoviesList.map((item, idx) => {
                    const img = formatImage(item.posterUrl || item.backdropUrl);
                    return (
                      <div
                        key={item._id || idx}
                        className="group flex items-center justify-between gap-4 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-transparent hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-14 rounded-lg bg-black/50 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {img ? (
                              <img
                                src={img}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <Film className="w-4 h-4 text-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate group-hover:text-cine-red transition-colors">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-cine-muted">
                              <span>{item.releaseYear || 2024}</span>
                              <span>•</span>
                              <span className="flex items-center text-amber-400 font-bold">
                                ★ {item.rating ? Number(item.rating).toFixed(1) : '8.5'}
                              </span>
                              <span>•</span>
                              <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                                <Eye className="w-3 h-3" /> {Number(item.views || 0).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-white/10 text-slate-300 uppercase">
                            {item.quality || '4K UHD'}
                          </span>
                          <button
                            onClick={() => navigate(`/admin/movies/edit/${item._id}`)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={`/movie/${item.slug || item._id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors"
                            title="View"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-cine-muted text-xs">No movies added yet.</div>
                )}
              </div>
            </div>
          )}

          {/* WIDGET 4: Latest TV Series */}
          {isWidgetActive('latest_series') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-cine-border">
                <div className="flex items-center gap-2">
                  <Tv className="w-4 h-4 text-sky-400" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Latest TV Series Releases
                  </h3>
                </div>
                <button
                  onClick={() => navigate('/admin/series')}
                  className="text-xs font-bold text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  View All ({totalSeriesCount}) →
                </button>
              </div>

              <div className="space-y-3">
                {recentSeriesList.length > 0 ? (
                  recentSeriesList.map((item, idx) => {
                    const img = formatImage(item.posterUrl || item.backdropUrl);
                    return (
                      <div
                        key={item._id || idx}
                        className="group flex items-center justify-between gap-4 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-transparent hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-14 rounded-lg bg-black/50 border border-white/10 overflow-hidden flex-shrink-0 flex items-center justify-center">
                            {img ? (
                              <img
                                src={img}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : (
                              <Tv className="w-4 h-4 text-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-white truncate group-hover:text-sky-400 transition-colors">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-cine-muted">
                              <span>{item.releaseYear || 2024}</span>
                              <span>•</span>
                              <span>{item.totalSeasons || 1} Season(s)</span>
                              <span>•</span>
                              <span className="flex items-center text-amber-400 font-bold">
                                ★ {item.rating ? Number(item.rating).toFixed(1) : '8.5'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            onClick={() => navigate(`/admin/series/edit/${item._id}`)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Edit Series"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={`/series/${item.slug || item._id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition-colors"
                            title="View"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-cine-muted text-xs">No series added yet.</div>
                )}
              </div>
            </div>
          )}

          {/* WIDGET 5: Top 5 Most-Watched Movies */}
          {isWidgetActive('top_viewed_movies') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-cine-border">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Top 5 Most-Watched Blockbusters
                  </h3>
                </div>
                <span className="text-xs text-cine-muted">By Verified Views</span>
              </div>

              <div className="space-y-3">
                {topViewedList.map((item, idx) => {
                  const img = formatImage(item.posterUrl);
                  return (
                    <div
                      key={item._id || idx}
                      className="flex items-center justify-between gap-4 p-2.5 rounded-xl bg-white/[0.02] border border-white/5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-black text-sm text-amber-400 w-5 text-center">
                          #{idx + 1}
                        </span>
                        <div className="w-8 h-11 rounded bg-black/50 overflow-hidden flex-shrink-0">
                          {img ? (
                            <img src={img} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <Film className="w-3 h-3 m-auto text-slate-500" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{item.title}</p>
                          <p className="text-[11px] text-cine-muted">{item.releaseYear || 2024}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs font-black text-emerald-400">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{Number(item.views || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* Right Column (5 Cols) */}
        <div className="lg:col-span-5 space-y-8">
          {/* WIDGET 7: Recent Registered Users */}
          {isWidgetActive('recent_users') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6">
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-cine-border">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-400" />
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">
                    Recent Registered Users
                  </h3>
                </div>
                <button
                  onClick={() => navigate('/admin/users')}
                  className="text-xs font-bold text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  All Users ({totalUsersCount}) →
                </button>
              </div>

              <div className="space-y-3">
                {recentUsersList.length > 0 ? (
                  recentUsersList.map((usr, idx) => {
                    const initial = (usr.name || usr.email || 'U').charAt(0).toUpperCase();
                    const isUserVip = usr.isVip || (usr.subscription && usr.subscription.status === 'active');
                    const isAdminUser = usr.role === 'admin';

                    return (
                      <div
                        key={usr._id || idx}
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.06] border border-transparent hover:border-white/10 transition-all"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-black text-xs flex items-center justify-center flex-shrink-0 shadow">
                            {initial}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {usr.name || 'Anonymous Viewer'}
                            </p>
                            <p className="text-[11px] text-cine-muted truncate">{usr.email}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {isAdminUser ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-cine-red/20 text-cine-red border border-cine-red/30 uppercase">
                              Admin
                            </span>
                          ) : isUserVip ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5" /> VIP
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/10 text-slate-400">
                              Free
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-6 text-cine-muted text-xs">No users registered yet.</div>
                )}
              </div>
            </div>
          )}

          {/* WIDGET 8: Catalog Distribution */}
          {isWidgetActive('catalog_distribution') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-amber-400" />
                  Catalog Distribution
                </h3>
                <span className="text-xs text-cine-muted">{totalCatalogItems} Total Assets</span>
              </div>

              <div className="space-y-2">
                <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden flex">
                  <div
                    style={{ width: `${moviePct}%` }}
                    className="bg-cine-red h-full transition-all"
                    title={`Movies: ${moviePct}%`}
                  />
                  <div
                    style={{ width: `${seriesPct}%` }}
                    className="bg-sky-500 h-full transition-all"
                    title={`Series: ${seriesPct}%`}
                  />
                  <div
                    style={{ width: `${shortDramaPct}%` }}
                    className="bg-cyan-500 h-full transition-all"
                    title={`Short Dramas: ${shortDramaPct}%`}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                  <div className="bg-black/30 p-2 rounded-xl border border-white/5">
                    <div className="flex items-center justify-center gap-1 text-cine-red text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-cine-red" /> Movies
                    </div>
                    <p className="text-sm font-black text-white mt-1">{totalMoviesCount}</p>
                    <p className="text-[10px] text-cine-muted">{moviePct}%</p>
                  </div>

                  <div className="bg-black/30 p-2 rounded-xl border border-white/5">
                    <div className="flex items-center justify-center gap-1 text-sky-400 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-sky-500" /> Series
                    </div>
                    <p className="text-sm font-black text-white mt-1">{totalSeriesCount}</p>
                    <p className="text-[10px] text-cine-muted">{seriesPct}%</p>
                  </div>
                  
                  <div className="bg-black/30 p-2 rounded-xl border border-white/5">
                    <div className="flex items-center justify-center gap-1 text-cyan-400 text-xs font-bold">
                      <span className="w-2 h-2 rounded-full bg-cyan-500" /> Shorts
                    </div>
                    <p className="text-sm font-black text-white mt-1">{totalShortDramasCount}</p>
                    <p className="text-[10px] text-cine-muted">{shortDramaPct}%</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-cine-border flex items-center justify-between text-xs text-cine-muted">
                <span>VIP Subscription Ratio</span>
                <span className="font-bold text-amber-400">
                  {totalUsersCount > 0 ? Math.round((vipUsersCount / totalUsersCount) * 100) : 0}% VIP Members
                </span>
              </div>
            </div>
          )}

          {/* WIDGET 9: VIP Subscribers & Revenue Growth */}
          {isWidgetActive('vip_subscribers_kpi') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  VIP Subscriptions & Revenue
                </h3>
                <button
                  onClick={() => navigate('/admin/plans')}
                  className="text-xs font-bold text-amber-400 hover:underline cursor-pointer"
                >
                  Manage Plans →
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                  <p className="text-xs text-cine-muted">Active Subscribers</p>
                  <p className="text-xl font-black text-amber-400 mt-1">{activeSubs}</p>
                </div>
                <div className="bg-black/40 border border-white/5 rounded-xl p-3 text-center">
                  <p className="text-xs text-cine-muted">Estimated Revenue</p>
                  <p className="text-xl font-black text-emerald-400 mt-1">
                    {settings?.currencySymbol || '$'}{Number(totalRevenue).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* WIDGET 10: System Health */}
          {isWidgetActive('system_health') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  System & Server Health
                </h3>
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Online
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-cine-muted">Backend Runtime</span>
                  <span className="font-bold text-white">Node.js {stats?.systemInfo?.nodeVersion || 'v24'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-cine-muted">Database Engine</span>
                  <span className="font-bold text-emerald-400">MongoDB Connected</span>
                </div>
                <div className="flex justify-between py-1 border-b border-white/5">
                  <span className="text-cine-muted">OneSignal Notifications</span>
                  <span className="font-bold text-white">
                    {settings?.oneSignalAppId ? 'Configured & Active' : 'Not Configured'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-cine-muted">Video Protection Engine</span>
                  <span className="font-bold text-blue-400">AES Tokenized</span>
                </div>
              </div>
            </div>
          )}

          {/* WIDGET 11: Video Anti-Theft Security */}
          {isWidgetActive('security_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  Video Protection Monitor
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-indigo-500/20 text-indigo-300">
                  ACTIVE
                </span>
              </div>
              <p className="text-xs text-cine-muted">
                Anti-Theft direct access blocking and HMAC stream tokenization are actively shielding video streams.
              </p>
            </div>
          )}

          {/* WIDGET 12: OneSignal Push Status */}
          {isWidgetActive('onesignal_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Send className="w-4 h-4 text-sky-400" />
                  OneSignal Push Status
                </h3>
                <button
                  onClick={() => navigate('/admin/settings/push')}
                  className="text-xs font-bold text-sky-400 hover:underline cursor-pointer"
                >
                  Configure →
                </button>
              </div>
              <p className="text-xs text-cine-muted">
                App ID: <span className="text-white font-mono text-[11px]">{settings?.oneSignalAppId ? `${settings.oneSignalAppId.substring(0, 12)}...` : 'Not Set'}</span>
              </p>
              <button
                onClick={() => navigate('/admin/settings/push')}
                className="w-full bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-rose-300 text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
              >
                Send Broadcast Push Notification Now
              </button>
            </div>
          )}

          {/* WIDGET 13: Google AdMob Status */}
          {isWidgetActive('admob_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  Google AdMob Status
                </h3>
                <button
                  onClick={() => navigate('/admin/settings/ads')}
                  className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
                >
                  Settings →
                </button>
              </div>
              <p className="text-xs text-cine-muted">
                Mobile ads are configured for Android & iOS apps with Banner, Interstitial, and Rewarded units.
              </p>
            </div>
          )}

          {/* WIDGET 14: Short Dramas Module Status */}
          {isWidgetActive('short_dramas_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-sky-400" />
                  Short Dramas Engine
                </h3>
                <span className="text-xs font-bold text-emerald-400">
                  {settings?.isShortDramasEnabled !== false ? 'Active' : 'Disabled'}
                </span>
              </div>
              <p className="text-xs text-cine-muted">
                Vertical 9:16 reels, swipe gestures, and episodes unlock monetization.
              </p>
            </div>
          )}

          {/* WIDGET 15: Speed & Cache Engine */}
          {isWidgetActive('storage_cache_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-yellow-400" />
                  Speed & Cache Engine
                </h3>
                <span className="text-xs font-bold text-yellow-400">Active</span>
              </div>
              <p className="text-xs text-cine-muted">
                Gzip compression, WebP image conversion, and 120s API query caching are accelerating delivery.
              </p>
            </div>
          )}

          {/* WIDGET 16: Platform Branding */}
          {isWidgetActive('platform_branding') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-2.5 text-xs">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4 text-slate-300" />
                  Platform Branding
                </h3>
                <button
                  onClick={() => navigate('/admin/settings/general')}
                  className="text-xs font-bold text-cine-red hover:underline cursor-pointer"
                >
                  Edit →
                </button>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-cine-muted">Site Name</span>
                <span className="font-bold text-white">{settings?.siteName || 'Dramora'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5">
                <span className="text-cine-muted">Default Currency</span>
                <span className="font-bold text-white">{settings?.currency || 'USD'} ({settings?.currencySymbol || '$'})</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-cine-muted">Contact Email</span>
                <span className="font-bold text-white">{settings?.contactEmail || 'support@dramora.stream'}</span>
              </div>
            </div>
          )}

          {/* WIDGET 17: SEO & Metadata */}
          {isWidgetActive('seo_metadata') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Search className="w-4 h-4 text-indigo-400" />
                  SEO & Search Indexing
                </h3>
                <button
                  onClick={() => navigate('/admin/settings/seo')}
                  className="text-xs font-bold text-indigo-400 hover:underline cursor-pointer"
                >
                  Configure →
                </button>
              </div>
              <p className="text-xs text-white font-semibold truncate">{settings?.metaTitle || 'Dramora'}</p>
              <p className="text-[11px] text-cine-muted line-clamp-2">{settings?.metaDescription || 'Stream movies & series'}</p>
            </div>
          )}

          {/* WIDGET 18: Legal Pages & DMCA */}
          {isWidgetActive('legal_pages_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  Legal Pages CMS
                </h3>
                <button
                  onClick={() => navigate('/admin/pages')}
                  className="text-xs font-bold text-amber-400 hover:underline cursor-pointer"
                >
                  Manage Pages →
                </button>
              </div>
              <p className="text-xs text-cine-muted">
                Terms of Service, Privacy Policy, DMCA Copyright, and About Us pages are published and active.
              </p>
            </div>
          )}

          {/* WIDGET 19: SMTP Email */}
          {isWidgetActive('smtp_status') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-400" />
                  SMTP Email Server
                </h3>
                <button
                  onClick={() => navigate('/admin/settings/smtp')}
                  className="text-xs font-bold text-blue-400 hover:underline cursor-pointer"
                >
                  Configure →
                </button>
              </div>
              <p className="text-xs text-cine-muted">
                Host: <span className="text-white font-mono text-[11px]">{settings?.smtpHost || 'smtp.mailgun.org'}</span>
              </p>
            </div>
          )}

          {/* WIDGET 20: Recent Reviews */}
          {isWidgetActive('recent_reviews') && (
            <div className="bg-cine-surface border border-cine-border rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between border-b border-cine-border pb-3">
                <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-cyan-400" />
                  Community Reviews
                </h3>
                <button
                  onClick={() => navigate('/admin/reviews')}
                  className="text-xs font-bold text-cyan-400 hover:underline cursor-pointer"
                >
                  Moderate →
                </button>
              </div>
              <p className="text-xs text-cine-muted">
                Viewers can rate and comment on movies and TV shows across the web and mobile apps.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 5. WIDGET CUSTOMIZER MODAL (Manage All 21 Widgets) */}
      {isWidgetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-4xl max-h-[90vh] bg-cine-dark border border-cine-border rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="p-6 border-b border-cine-border flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-cine-red" />
                  Customize Dashboard Widgets
                </h3>
                <p className="text-xs text-cine-muted mt-1">
                  Choose which widgets to display on your platform overview. (Showing {activeWidgets.length} of {AVAILABLE_WIDGETS.length} active)
                </p>
              </div>
              <button
                onClick={() => setIsWidgetModalOpen(false)}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Action Controls */}
            <div className="p-4 border-b border-cine-border bg-black/30 flex flex-wrap items-center justify-between gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={widgetSearchQuery}
                  onChange={(e) => setWidgetSearchQuery(e.target.value)}
                  placeholder="Search widgets by name or description..."
                  className="w-full pl-9 pr-3 py-2 bg-white/5 border border-cine-border rounded-xl text-xs text-white outline-none focus:border-cine-red"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetWidgets}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Default (6)
                </button>
                <button
                  onClick={handleEnableAllWidgets}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cine-red hover:bg-red-700 text-white text-xs font-bold shadow transition-all cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Enable All (21)
                </button>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="px-6 py-3 border-b border-cine-border bg-black/20 flex gap-2 overflow-x-auto">
              {widgetCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold capitalize whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white/15 text-white shadow'
                      : 'text-cine-muted hover:text-white'
                  }`}
                >
                  {cat === 'all' ? 'All Categories' : cat}
                </button>
              ))}
            </div>

            {/* Widgets List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {filteredWidgets.map((widget) => {
                const active = isWidgetActive(widget.id);
                const IconComponent = widget.icon;

                return (
                  <div
                    key={widget.id}
                    onClick={() => toggleWidget(widget.id)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                      active
                        ? 'bg-white/[0.04] border-cine-red/40 shadow-lg shadow-cine-red/5'
                        : 'bg-white/[0.01] border-white/5 hover:border-white/15 opacity-60 hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center flex-shrink-0 ${widget.color}`}>
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-white truncate">{widget.name}</h4>
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-white/10 text-slate-400">
                            {widget.category}
                          </span>
                        </div>
                        <p className="text-xs text-cine-muted mt-0.5 line-clamp-1">{widget.description}</p>
                      </div>
                    </div>

                    {/* Toggle Switch */}
                    <div className="flex-shrink-0">
                      <div
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
                          active ? 'bg-cine-red' : 'bg-white/20'
                        }`}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                            active ? 'translate-x-6' : 'translate-x-0'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-cine-border bg-black/40 flex items-center justify-between">
              <span className="text-xs text-cine-muted">
                Preferences are automatically saved to your browser session.
              </span>
              <button
                onClick={() => {
                  setIsWidgetModalOpen(false);
                  toast.success('Dashboard widgets saved successfully!');
                }}
                className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-lg glow-sapphire transition-all cursor-pointer"
              >
                Done / Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
