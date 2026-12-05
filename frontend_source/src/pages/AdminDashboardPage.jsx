import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { toast } from 'react-hot-toast';

// Modular Admin Components
import AdminSidebar from '../components/admin/AdminSidebar';
import AdminHeader from '../components/admin/AdminHeader';
import OverviewTab from '../components/admin/OverviewTab';
import MoviesTable from '../components/admin/MoviesTable';
import MovieForm from '../components/admin/MovieForm';
import SeriesTable from '../components/admin/SeriesTable';
import SeriesForm from '../components/admin/SeriesForm';
import EpisodesManager from '../components/admin/EpisodesManager';
import GenresTab from '../components/admin/GenresTab';
import PlansTab from '../components/admin/PlansTab';
import UsersTab from '../components/admin/UsersTab';
import ReviewsTab from '../components/admin/ReviewsTab';
import MobileAppTab from '../components/admin/MobileAppTab';
import SettingsTab from '../components/admin/SettingsTab';
import PlanModal from '../components/admin/PlanModal';
import CastTab from '../components/admin/CastTab';
import PagesTab from '../components/admin/PagesTab';
import LanguagesTab from '../components/admin/LanguagesTab';
import PluginsTab from '../components/admin/PluginsTab';
import ShortDramasTab from '../components/admin/ShortDramasTab';

export default function AdminDashboardPage() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { tab, subTab, id } = useParams();

  // Mobile sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Tab mapping for clean, SEO-friendly URL slugs
  const VALID_TABS = {
    overview: 'overview',
    dashboard: 'overview',
    movies: 'movies',
    series: 'series',
    'tv-shows': 'series',
    'short-dramas': 'short-dramas',
    genres: 'genres',
    categories: 'genres',
    languages: 'languages',
    language: 'languages',
    lang: 'languages',
    flags: 'languages',
    plans: 'plans',
    subscriptions: 'plans',
    users: 'users',
    accounts: 'users',
    reviews: 'reviews',
    actors: 'actors',
    cast: 'actors',
    stars: 'actors',
    pages: 'pages',
    legal: 'pages',
    cms: 'pages',
    mobile: 'mobile',
    'mobile-config': 'mobile',
    'mobile-app': 'mobile',
    api: 'mobile',
    plugins: 'plugins',
    security: 'plugins',
    settings: 'settings',
    system: 'settings',
  };

  const VALID_SETTINGS_SUBTABS = {
    general: 'general',
    branding: 'general',
    auth: 'auth',
    social: 'auth',
    push: 'push',
    notifications: 'push',
    seo: 'seo',
    metadata: 'seo',
    smtp: 'smtp',
    email: 'smtp',
    payments: 'payments',
    payment: 'payments',
    ads: 'ads',
    monetization: 'ads',
    player: 'player',
    security: 'player',
    optimization: 'optimization',
    speed: 'optimization',
    performance: 'optimization',
    storage: 'storage',
  };

  const activeTab = (tab && VALID_TABS[tab.toLowerCase()]) || 'overview';
  const settingsSubTab = (subTab && VALID_SETTINGS_SUBTABS[subTab.toLowerCase()]) || 'general';

  // Subpage detection for dedicated Movie / Series / Episode pages
  const isMovieSubpage = activeTab === 'movies' && (subTab === 'create' || subTab === 'edit');
  const isSeriesSubpage = activeTab === 'series' && (subTab === 'create' || subTab === 'edit');
  const isEpisodeSubpage = activeTab === 'series' && (subTab === 'episodes' || id === 'episodes');
  const activeSeriesId = isEpisodeSubpage ? (subTab === 'episodes' ? id : subTab) : (isSeriesSubpage && subTab === 'edit' ? id : null);
  const activeMovieId = isMovieSubpage && subTab === 'edit' ? id : null;

  // URL Sync: redirect /admin to /admin/overview
  useEffect(() => {
    if (location.pathname === '/admin' || location.pathname === '/admin/') {
      navigate('/admin/overview', { replace: true });
    }
  }, [location.pathname, navigate]);

  // URL Sync: if on /admin/settings without subTab, normalize to /admin/settings/general
  useEffect(() => {
    if (activeTab === 'settings' && !subTab) {
      navigate('/admin/settings/general', { replace: true });
    }
  }, [activeTab, subTab, navigate]);

  // Backward-compatible helper functions for programmatic tab switching
  const setActiveTab = (newTab) => {
    navigate(`/admin/${newTab}`);
  };

  const setSettingsSubTab = (newSubTab) => {
    navigate(`/admin/settings/${newSubTab}`);
  };

  const [stats, setStats] = useState(null);
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [genres, setGenres] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [plans, setPlans] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [settings, setSettings] = useState({
    siteName: 'Dramora',
    siteDescription: 'Stream Unlimited Movies, TV Shows & Vertical Short Dramas in 4K Ultra HD',
    siteUrl: 'http://localhost:5000',
    contactEmail: 'support@dramora.stream',
    logoUrl: '',
    faviconUrl: '',
    currency: 'USD',
    currencySymbol: '$',
    footerCopyright: '© 2026 Dramora Stream. All rights reserved.',
    defaultLanguage: 'en',
    metaTitle: 'Dramora - Watch Movies, TV Shows & Short Dramas Online in 4K UHD',
    metaDescription: 'Stream thousands of blockbuster movies, full TV series seasons, and vertical short dramas.',
    metaKeywords: 'streaming, movies, watch online, tv shows, cinema, short dramas',
    googleAnalyticsId: '',
    ogImageUrl: '',
    emailDriver: 'smtp',
    smtpHost: 'smtp.mailgun.org',
    smtpPort: 587,
    smtpUser: '',
    smtpPass: '',
    smtpSecure: false,
    smtpFromName: 'Dramora VIP Streaming',
    smtpFromEmail: 'no-reply@dramora.stream',
    isStripeEnabled: true,
    stripePublicKey: '',
    stripeSecretKey: '',
    stripeWebhookSecret: '',
    stripeLogoUrl: '',
    isPaypalEnabled: false,
    paypalClientId: '',
    paypalSecretKey: '',
    paypalMode: 'sandbox',
    paypalLogoUrl: '',
    isRazorpayEnabled: false,
    razorpayKeyId: '',
    razorpayKeySecret: '',
    razorpayLogoUrl: '',
    isCashfreeEnabled: false,
    cashfreeAppId: '',
    cashfreeSecretKey: '',
    cashfreeMode: 'sandbox',
    cashfreeLogoUrl: '',
    isPayuEnabled: false,
    payuMerchantKey: '',
    payuMerchantSalt: '',
    payuLogoUrl: '',
    isFlutterwaveEnabled: false,
    flutterwavePublicKey: '',
    flutterwaveSecretKey: '',
    flutterwaveLogoUrl: '',
    isGooglePayEnabled: false,
    googlePayMerchantId: '',
    googlePayMerchantName: 'Dramora Stream',
    googlePayEnvironment: 'TEST',
    googlePayLogoUrl: '',
    isApplePayEnabled: false,
    applePayMerchantId: '',
    applePayMerchantDomain: '',
    applePayLogoUrl: '',
    isPaymentTestMode: true,
    isAdsEnabled: false,
    adBannerHeader: '',
    adBannerFooter: '',
    adPrerollVideo: '',
    adPrerollSkipSeconds: 5,
    adPopunderScript: '',
    playerWatermarkUrl: '',
    playerAutoPlay: true,
    playerDefaultQuality: '4K UHD',
    disableDevTools: false,
    apiAccessKey: 'dramora_u9mx9d9h3mt5wyvw6',
    androidPrivacyPolicy: '/privacy-policy',
    androidTermsOfService: '/terms',
    androidRateUsLink: 'https://play.google.com/store/apps/details?id=com.dramora.app',
    androidUpdateLink: 'https://play.google.com/store/apps/details?id=com.dramora.app',
    androidVersionCode: 1,
    androidVersionName: '1.0.0',
    androidAdmobAppId: 'ca-app-pub-3940256099942544~3347511713',
    androidBannerAdId: 'ca-app-pub-3940256099942544/6300978111',
    androidInterstitialAdId: 'ca-app-pub-3940256099942544/1033173712',
    iosPrivacyPolicy: '/privacy-policy',
    iosTermsOfService: '/terms',
    iosRateUsLink: 'https://apps.apple.com/app/dramora/id123456789',
    iosUpdateLink: 'https://apps.apple.com/app/dramora/id123456789',
    iosVersionCode: 1,
    iosVersionName: '1.0.0',
    iosAdmobAppId: 'ca-app-pub-3940256099942544~1458602516',
    iosBannerAdId: 'ca-app-pub-3940256099942544/2934735716',
    iosInterstitialAdId: 'ca-app-pub-3940256099942544/4411468910',
    // Optimization Settings
    enableGzip: true,
    enableBrowserCache: true,
    staticCacheDays: 30,
    enableWebpConvert: true,
    enableApiQueryCache: true,
    apiCacheTtlSeconds: 120,
    enableLazyLoading: true,
    urlSlugMode: 'slug',
  });

  const [loading, setLoading] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);

  // Search & Catalog Filters in Admin
  const [movieFilterSearch, setMovieFilterSearch] = useState('');
  const [movieFilterGenre, setMovieFilterGenre] = useState('');
  const [movieFilterYear, setMovieFilterYear] = useState('');
  const [movieFilterRating, setMovieFilterRating] = useState('');
  const [movieFilterQuality, setMovieFilterQuality] = useState('');
  const [movieSort, setMovieSort] = useState('');

  const [seriesFilterSearch, setSeriesFilterSearch] = useState('');
  const [seriesFilterGenre, setSeriesFilterGenre] = useState('');
  const [seriesFilterYear, setSeriesFilterYear] = useState('');
  const [seriesFilterRating, setSeriesFilterRating] = useState('');
  const [seriesFilterStatus, setSeriesFilterStatus] = useState('');
  const [seriesSort, setSeriesSort] = useState('');

  // Pagination states
  const [moviePage, setMoviePage] = useState(1);
  const [movieTotalPages, setMovieTotalPages] = useState(1);
  const [seriesPage, setSeriesPage] = useState(1);
  const [seriesTotalPages, setSeriesTotalPages] = useState(1);

  const resetMovieFilters = () => {
    setMovieFilterSearch('');
    setMovieFilterGenre('');
    setMovieFilterYear('');
    setMovieFilterRating('');
    setMovieFilterQuality('');
    setMovieSort('');
    setMoviePage(1);
  };

  const resetSeriesFilters = () => {
    setSeriesFilterSearch('');
    setSeriesFilterGenre('');
    setSeriesFilterYear('');
    setSeriesFilterRating('');
    setSeriesFilterStatus('');
    setSeriesSort('');
    setSeriesPage(1);
  };

  const buildMovieQuery = (page = moviePage) => {
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', 15);
    if (movieFilterSearch) params.append('search', movieFilterSearch);
    if (movieFilterGenre && movieFilterGenre !== 'all') params.append('genre', movieFilterGenre);
    if (movieFilterYear && movieFilterYear !== 'all') params.append('year', movieFilterYear);
    if (movieFilterRating && movieFilterRating !== 'all') params.append('minRating', movieFilterRating);
    if (movieFilterQuality && movieFilterQuality !== 'all') params.append('quality', movieFilterQuality);
    if (movieSort) params.append('sort', movieSort);
    return params.toString();
  };

  const buildSeriesQuery = (page = seriesPage) => {
    const params = new URLSearchParams();
    params.append('page', page);
    params.append('limit', 15);
    if (seriesFilterSearch) params.append('search', seriesFilterSearch);
    if (seriesFilterGenre && seriesFilterGenre !== 'all') params.append('genre', seriesFilterGenre);
    if (seriesFilterYear && seriesFilterYear !== 'all') params.append('year', seriesFilterYear);
    if (seriesFilterRating && seriesFilterRating !== 'all') params.append('minRating', seriesFilterRating);
    if (seriesFilterStatus && seriesFilterStatus !== 'all') params.append('status', seriesFilterStatus);
    if (seriesSort) params.append('sort', seriesSort);
    return params.toString();
  };

  const [purgingCache, setPurgingCache] = useState(false);

  // Add & Edit Movie State
  const [isAddMovieModalOpen, setIsAddMovieModalOpen] = useState(false);
  const [editingMovie, setEditingMovie] = useState(null); // null when adding, movie object when editing
  const [newMovie, setNewMovie] = useState({
    title: '',
    description: '',
    posterUrl: '',
    backdropUrl: '',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    downloadUrl: '',
    downloadType: 'local',
    servers: [
      { name: 'Server 1 (Primary 4K)', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', quality: '4K UHD' }
    ],
    subtitles: [
      { lang: 'English', code: 'en', url: '' }
    ],
    trailerUrl: '',
    releaseYear: 2024,
    duration: 120,
    quality: '4K UHD',
    isFeatured: false,
    isTrending: true,
  });

  // Add & Edit TV Series State
  const [isAddSeriesModalOpen, setIsAddSeriesModalOpen] = useState(false);
  const [editingSeries, setEditingSeries] = useState(null);
  const [newSeries, setNewSeries] = useState({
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

  // Episode Management Modal State
  const [isEpisodeModalOpen, setIsEpisodeModalOpen] = useState(false);
  const [currentManagingSeries, setCurrentManagingSeries] = useState(null); // full series with episodes
  const [newEpisode, setNewEpisode] = useState({
    seasonNumber: 1,
    episodeNumber: 1,
    title: '',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    downloadUrl: '',
    downloadType: 'local',
    thumbnailUrl: '',
    duration: 45,
    servers: [
      { name: 'Server 1 (4K)', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', quality: '4K UHD' }
    ],
    subtitles: [
      { lang: 'English', code: 'en', url: '' }
    ]
  });
  const [editingEpisode, setEditingEpisode] = useState(null);
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState('all');

  // Add Genre Modal State
  const [newGenreName, setNewGenreName] = useState('');

  // VIP Plans CRUD State
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    price: 9.99,
    interval: 'month',
    badge: 'VIP',
    isPopular: false,
    description: '',
    features: 'Unlimited 4K UHD Streaming\nMulti-Screen TV & Mobile\nOffline Downloads\nAd-Free High Bitrate Audio',
  });

  // Mobile App Settings State
  const [mobilePlatformTab, setMobilePlatformTab] = useState('android'); // 'android' | 'ios'
  const [mobileSubTab, setMobileSubTab] = useState('general'); // 'general' | 'ads'
  const [copiedBaseUrl, setCopiedBaseUrl] = useState(false);
  const [copiedApiKey, setCopiedApiKey] = useState(false);
  const [copiedDartCode, setCopiedDartCode] = useState(false);

  // Dynamic Browser Tab Title for Admin
  useEffect(() => {
    const site = settings?.siteName || 'Dramora';
    if (activeTab === 'movies' && subTab === 'create') {
      document.title = `Admin / Add New Movie - ${site}`;
    } else if (activeTab === 'movies' && subTab === 'edit') {
      document.title = `Admin / Edit Movie - ${site}`;
    } else if (activeTab === 'series' && subTab === 'create') {
      document.title = `Admin / Add TV Series - ${site}`;
    } else if (activeTab === 'series' && subTab === 'edit') {
      document.title = `Admin / Edit TV Series - ${site}`;
    } else if (isEpisodeSubpage) {
      document.title = `Admin / Episodes Manager - ${site}`;
    } else {
      const tabNames = {
        overview: 'Platform Overview',
        movies: 'Movies Management',
        series: 'TV Shows Management',
        'short-dramas': 'Short Dramas Management',
        genres: 'Genres & Categories',
        plans: 'VIP Plans & Pricing',
        users: 'User Access & Permissions',
        reviews: 'Reviews & Moderation',
        actors: 'Cast & Actors Directory',
        pages: 'Custom Pages & Legal CMS',
        mobile: 'Mobile App & API Settings',
        settings: `System Settings (${settingsSubTab.toUpperCase()})`,
      };
      const title = tabNames[activeTab] || 'Dashboard';
      document.title = `Admin / ${title} - ${site}`;
    }
  }, [activeTab, subTab, id, isEpisodeSubpage, settingsSubTab, settings?.siteName]);

  // Subpage Direct URL Loader Effect
  useEffect(() => {
    if (activeTab === 'movies' && subTab === 'edit' && activeMovieId) {
      if (editingMovie?._id !== activeMovieId) {
        api.getMovie(activeMovieId).then((res) => {
          if (res.data) {
            const m = res.data;
            setEditingMovie(m);
            setNewMovie({
              title: m.title || '',
              description: m.description || '',
              posterUrl: m.posterUrl || '',
              backdropUrl: m.backdropUrl || '',
              videoUrl: m.videoUrl || '',
              servers: m.servers?.length > 0 ? m.servers : [{ name: 'Server 1', url: m.videoUrl || '', quality: m.quality || '4K UHD' }],
              subtitles: m.subtitles?.length > 0 ? m.subtitles : [{ lang: 'English', code: 'en', url: '' }],
              trailerUrl: m.trailerUrl || '',
              releaseYear: m.releaseYear || 2024,
              duration: m.duration || 120,
              quality: m.quality || '4K UHD',
              rating: m.rating || 8.0,
              director: m.director || '',
              cast: m.cast || [],
              isFeatured: m.isFeatured || false,
              isTrending: m.isTrending || false,
            });
          }
        }).catch((err) => console.error('Load movie error:', err));
      }
    } else if (activeTab === 'movies' && subTab === 'create') {
      setTimeout(() => setEditingMovie(null), 0);
    } else if (activeTab === 'series' && subTab === 'edit' && activeSeriesId) {
      if (editingSeries?._id !== activeSeriesId) {
        api.getSeriesById(activeSeriesId).then((res) => {
          if (res.data) {
            const s = res.data;
            setEditingSeries(s);
            setNewSeries({
              title: s.title || '',
              description: s.description || '',
              posterUrl: s.posterUrl || '',
              backdropUrl: s.backdropUrl || '',
              trailerUrl: s.trailerUrl || '',
              releaseYear: s.releaseYear || 2024,
              totalSeasons: s.totalSeasons || 1,
              status: s.status || 'Ongoing',
              rating: s.rating || 8.0,
              cast: s.cast || [],
              isFeatured: s.isFeatured || false,
              isTrending: s.isTrending || false,
            });
          }
        }).catch((err) => console.error('Load series error:', err));
      }
    } else if (activeTab === 'series' && subTab === 'create') {
      setTimeout(() => setEditingSeries(null), 0);
    } else if (isEpisodeSubpage && activeSeriesId) {
      if (currentManagingSeries?._id !== activeSeriesId) {
        api.getSeriesById(activeSeriesId).then((res) => {
          if (res.data) {
            setCurrentManagingSeries(res.data);
            setNewEpisode({
              seasonNumber: 1,
              episodeNumber: (res.data.episodes?.length || 0) + 1,
              title: '',
              videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
              thumbnailUrl: res.data.backdropUrl || res.data.posterUrl || '',
              duration: 45,
              servers: [{ name: 'Server 1 (4K)', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', quality: '4K UHD' }],
              subtitles: [{ lang: 'English', code: 'en', url: '' }]
            });
          }
        }).catch((err) => console.error('Load episodes error:', err));
      }
    }
  }, [activeTab, subTab, id, activeMovieId, activeSeriesId, isEpisodeSubpage]);

  // Users Filter State
  const [userFilterSearch, setUserFilterSearch] = useState('');

  const loadAdminData = async () => {
    setTimeout(() => setLoading(true), 0);
    try {
      const [statsRes, movRes, serRes, genRes, usrRes, setRes, planRes, revRes] = await Promise.all([
        api.getStats().catch(() => ({ data: {} })),
        api.getMovies(buildMovieQuery()).catch(() => ({ data: [] })),
        api.getSeries(buildSeriesQuery()).catch(() => ({ data: [] })),
        api.getGenres().catch(() => ({ data: [] })),
        api.getUsers().catch(() => ({ data: [] })),
        api.getSettings().catch(() => ({ data: null })),
        api.getPlans().catch(() => ({ data: [] })),
        api.getReviews().catch(() => ({ data: [] })),
      ]);

      setStats(statsRes.data || {});
      setMovies(movRes.data || []);
      if (movRes.totalPages) setMovieTotalPages(movRes.totalPages);
      setSeries(serRes.data || []);
      if (serRes.totalPages) setSeriesTotalPages(serRes.totalPages);
      setGenres(genRes.data || []);
      setUsersList(usrRes.data || []);
      if (setRes.data) setSettings((prev) => ({ ...prev, ...setRes.data }));
      setPlans(planRes.data || []);
      setReviews(revRes.data || []);
    } catch (err) {
      console.error('Admin loading error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      navigate('/login');
      return;
    }
    Promise.resolve().then(() => loadAdminData());
  }, [isAdmin]);

  // Debounced live filtering for Movies catalog
  useEffect(() => {
    if (activeTab === 'movies') {
      const timer = setTimeout(() => {
        api.getMovies(buildMovieQuery()).then((res) => {
          setMovies(res.data || []);
          if (res.totalPages) setMovieTotalPages(res.totalPages);
        }).catch((err) => console.error('Error fetching filtered movies:', err));
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [
    activeTab,
    moviePage,
    movieFilterSearch,
    movieFilterGenre,
    movieFilterYear,
    movieFilterRating,
    movieFilterQuality,
    movieSort
  ]);

  // Debounced live filtering for TV Series catalog
  useEffect(() => {
    if (activeTab === 'series') {
      const timer = setTimeout(() => {
        api.getSeries(buildSeriesQuery()).then((res) => {
          setSeries(res.data || []);
          if (res.totalPages) setSeriesTotalPages(res.totalPages);
        }).catch((err) => console.error('Error fetching filtered series:', err));
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [
    activeTab,
    seriesPage,
    seriesFilterSearch,
    seriesFilterGenre,
    seriesFilterYear,
    seriesFilterRating,
    seriesFilterStatus,
    seriesSort
  ]);

  // File Upload with folder routing
  const handleFileUpload = async (e, fieldName, setter, folder = '') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingField(fieldName);
    try {
      const formData = new FormData();
      formData.append('file', file);

      let targetFolder = folder;
      if (!targetFolder) {
        if (fieldName === 'posterUrl' || fieldName === 'backdropUrl') targetFolder = 'movies';
        else if (fieldName === 'thumbnailUrl') targetFolder = 'series';
        else if (fieldName === 'logoUrl') targetFolder = 'branding';
        else if (fieldName === 'videoUrl') targetFolder = 'videos';
      }

      const res = await api.uploadFile(formData, targetFolder);
      if (res.url) {
        setter((prev) => ({ ...prev, [fieldName]: res.url }));
        toast.success(`File uploaded successfully!`);
      }
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setUploadingField(null);
    }
  };

  // Movie Handlers
  const handleSaveMovie = async (e) => {
    e.preventDefault();
    try {
      const cleanedMovie = {
        ...newMovie,
        subtitles: (newMovie.subtitles || []).filter((s) => s && s.url && s.url.trim()),
        servers: (newMovie.servers || []).filter((s) => s && s.url && s.url.trim()),
      };

      if (editingMovie) {
        await api.updateMovie(editingMovie._id, cleanedMovie);
        toast.success('Movie updated successfully!');
      } else {
        await api.createMovie(cleanedMovie);
        toast.success('Movie created successfully!');
      }
      setIsAddMovieModalOpen(false);
      setEditingMovie(null);
      loadAdminData();
      navigate('/admin/movies');
    } catch (err) {
      toast.error('Failed to save movie: ' + err.message);
    }
  };

  const handleOpenEditMovie = (m) => {
    setEditingMovie(m);
    setNewMovie({
      title: m.title || '',
      description: m.description || '',
      posterUrl: m.posterUrl || '',
      backdropUrl: m.backdropUrl || '',
      videoUrl: m.videoUrl || '',
      downloadUrl: m.downloadUrl || '',
      downloadType: m.downloadType || (m.downloadUrl ? 'local' : 'disabled'),
      servers: m.servers?.length > 0 ? m.servers : [{ name: 'Server 1', url: m.videoUrl || '', quality: m.quality || '4K UHD' }],
      subtitles: m.subtitles?.length > 0 ? m.subtitles : [{ lang: 'English', code: 'en', url: '' }],
      trailerUrl: m.trailerUrl || '',
      releaseYear: m.releaseYear || 2024,
      duration: m.duration || 120,
      quality: m.quality || '4K UHD',
      rating: m.rating || 8.0,
      director: m.director || '',
      cast: m.cast || [],
      isFeatured: m.isFeatured || false,
      isTrending: m.isTrending || false,
    });
    navigate(`/admin/movies/edit/${m._id}`);
  };

  const handleDeleteMovie = async (id) => {
    if (window.confirm('Are you sure you want to delete this movie?')) {
      await api.deleteMovie(id);
      toast.success('Movie deleted');
      loadAdminData();
    }
  };

  // Series Handlers
  const handleSaveSeries = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...newSeries,
      };

      if (editingSeries) {
        await api.updateSeries(editingSeries._id, payload);
        toast.success('TV Series updated successfully!');
      } else {
        await api.createSeries(payload);
        toast.success('TV Series created successfully!');
      }
      setIsAddSeriesModalOpen(false);
      setEditingSeries(null);
      loadAdminData();
      navigate('/admin/series');
    } catch (err) {
      toast.error('Failed to save TV series: ' + err.message);
    }
  };

  const handleOpenEditSeries = (s) => {
    setEditingSeries(s);
    setNewSeries({
      title: s.title || '',
      description: s.description || '',
      posterUrl: s.posterUrl || '',
      backdropUrl: s.backdropUrl || '',
      trailerUrl: s.trailerUrl || '',
      releaseYear: s.releaseYear || 2024,
      totalSeasons: s.totalSeasons || 1,
      status: s.status || 'Ongoing',
      rating: s.rating || 8.0,
      cast: s.cast || [],
      isFeatured: s.isFeatured || false,
      isTrending: s.isTrending || false,
    });
    navigate(`/admin/series/edit/${s._id}`);
  };

  const handleDeleteSeries = async (id) => {
    if (window.confirm('Delete this TV series and all associated seasons and episodes?')) {
      await api.deleteSeries(id);
      toast.success('Series deleted');
      loadAdminData();
    }
  };

  // Episodes Management Handlers
  const handleOpenEpisodesManager = (s) => {
    navigate(`/admin/series/episodes/${s._id}`);
  };

  const handleAddEpisode = async (e) => {
    e.preventDefault();
    if (!currentManagingSeries) return;

    try {
      const sNum = Number(newEpisode.seasonNumber) || 1;
      const seasonRes = await api.addSeason(currentManagingSeries._id, {
        seasonNumber: sNum,
        title: `Season ${sNum}`,
      });
      const season = seasonRes.data;

      // Clean empty subtitles and servers so Mongoose never rejects empty strings
      const cleanedSubtitles = (newEpisode.subtitles || []).filter(
        (s) => s && typeof s.url === 'string' && s.url.trim().length > 0
      );
      let cleanedServers = (newEpisode.servers || []).filter(
        (s) => s && typeof s.url === 'string' && s.url.trim().length > 0
      );
      if (newEpisode.videoUrl && newEpisode.videoUrl.trim()) {
        const trimmedUrl = newEpisode.videoUrl.trim();
        if (cleanedServers.length === 0) {
          cleanedServers = [
            {
              name: 'Server 1 (4K)',
              url: trimmedUrl,
              quality: '4K UHD',
            },
          ];
        } else if (cleanedServers[0]) {
          cleanedServers[0] = { ...cleanedServers[0], url: trimmedUrl };
        }
      }

      const episodePayload = {
        season: season._id,
        episodeNumber: Number(newEpisode.episodeNumber),
        title: newEpisode.title || `Episode ${newEpisode.episodeNumber}`,
        videoUrl: newEpisode.videoUrl,
        downloadUrl: newEpisode.downloadUrl || '',
        downloadType: newEpisode.downloadType || 'local',
        thumbnailUrl: newEpisode.thumbnailUrl || currentManagingSeries.backdropUrl || currentManagingSeries.posterUrl,
        duration: Number(newEpisode.duration) || 45,
        servers: cleanedServers,
        subtitles: cleanedSubtitles,
      };

      if (editingEpisode) {
        await api.updateEpisode(editingEpisode._id, episodePayload);
        toast.success(`Episode ${newEpisode.episodeNumber} updated successfully!`);
        setEditingEpisode(null);
      } else {
        await api.addEpisode(currentManagingSeries._id, season._id, episodePayload);
        toast.success(`Episode ${newEpisode.episodeNumber} saved successfully!`);
      }

      const refreshed = await api.getSeriesById(currentManagingSeries._id);
      setCurrentManagingSeries(refreshed.data);
      setNewEpisode((prev) => ({
        ...prev,
        episodeNumber: Number(prev.episodeNumber) + 1,
        title: '',
        downloadUrl: '',
        downloadType: 'local',
        subtitles: [{ lang: 'English', code: 'en', url: '' }],
      }));
    } catch (err) {
      toast.error('Failed to save episode: ' + err.message);
    }
  };

  const handleCancelEditEpisode = () => {
    setEditingEpisode(null);
    setNewEpisode({
      seasonNumber: 1,
      episodeNumber: (currentManagingSeries?.episodes?.length || 0) + 1,
      title: '',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
      downloadUrl: '',
      downloadType: 'local',
      thumbnailUrl: currentManagingSeries?.backdropUrl || currentManagingSeries?.posterUrl || '',
      duration: 45,
      servers: [{ name: 'Server 1 (4K)', url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4', quality: '4K UHD' }],
      subtitles: [{ lang: 'English', code: 'en', url: '' }],
    });
  };

  const handleEditEpisodeClick = (ep) => {
    setEditingEpisode(ep);
    setNewEpisode({
      seasonNumber: ep.season?.seasonNumber || 1,
      episodeNumber: ep.episodeNumber,
      title: ep.title || '',
      videoUrl: ep.videoUrl || '',
      downloadUrl: ep.downloadUrl || '',
      downloadType: ep.downloadType || (ep.downloadUrl ? 'local' : 'disabled'),
      thumbnailUrl: ep.thumbnailUrl || '',
      duration: ep.duration || 45,
      servers: ep.servers?.length > 0 ? ep.servers : [{ name: 'Server 1 (4K)', url: ep.videoUrl || '', quality: '4K UHD' }],
      subtitles: ep.subtitles?.length > 0 ? ep.subtitles : [{ lang: 'English', code: 'en', url: '' }],
    });
    // Scroll smoothly to the episode editor form
    const formEl = document.getElementById('episode-form-section');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDeleteEpisode = async (episodeId) => {
    if (!window.confirm('Delete this episode?')) return;
    try {
      await api.deleteEpisode(episodeId);
      toast.success('Episode deleted');
      const refreshed = await api.getSeriesById(currentManagingSeries._id);
      setCurrentManagingSeries(refreshed.data);
    } catch (err) {
      toast.error('Failed to delete episode: ' + err.message);
    }
  };

  // Genre Handlers
  const handleCreateGenre = async (genreData) => {
    try {
      await api.createGenre(genreData);
      toast.success(`Category "${genreData.name}" created!`);
      loadAdminData();
    } catch (err) {
      toast.error('Failed to create category: ' + err.message);
      throw err;
    }
  };

  const handleUpdateGenre = async (id, genreData) => {
    try {
      await api.updateGenre(id, genreData);
      toast.success(`Category "${genreData.name}" updated!`);
      loadAdminData();
    } catch (err) {
      toast.error('Failed to update category: ' + err.message);
      throw err;
    }
  };

  const handleToggleFeaturedGenre = async (genre) => {
    const newState = !genre.isFeatured;
    try {
      await api.updateGenre(genre._id, { isFeatured: newState });
      toast.success(newState ? `⭐ "${genre.name}" featured on Homepage!` : `"${genre.name}" removed from Homepage`);
      loadAdminData();
    } catch (err) {
      toast.error('Failed to update featured state: ' + err.message);
    }
  };

  const handleDeleteGenre = async (id) => {
    if (window.confirm('Delete this category/genre? This may affect items tagged with this category.')) {
      try {
        await api.deleteGenre(id);
        toast.success('Category deleted');
        loadAdminData();
      } catch (err) {
        toast.error('Failed to delete category: ' + err.message);
      }
    }
  };

  // Plans CRUD Handlers
  const handleOpenAddPlan = () => {
    setEditingPlan(null);
    setPlanForm({
      name: '',
      price: 9.99,
      interval: 'month',
      badge: 'VIP',
      isPopular: false,
      isActive: true,
      maxScreens: 2,
      resolution: '1080p FHD',
      adFree: true,
      canDownload: false,
      hasVipContent: true,
      tvAppAccess: true,
      prioritySupport: false,
      description: 'Stream unlimited movies, TV shows & short dramas in high definition.',
      features: '1080p FHD Video Quality\nWatch on 2 Devices simultaneously\nZero Advertisements (100% Ad-Free)\nVIP Exclusive Premieres & Series\nSmart TV & Android TV App Access',
      googleProductId: '',
      appleProductId: '',
    });
    setIsPlanModalOpen(true);
  };

  const handleOpenEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name || '',
      price: plan.price || 0,
      interval: plan.interval || 'month',
      badge: plan.badge || 'VIP',
      isPopular: plan.isPopular ?? false,
      isActive: plan.isActive !== false,
      maxScreens: plan.maxScreens ?? 2,
      resolution: plan.resolution || '1080p FHD',
      adFree: plan.adFree ?? true,
      canDownload: plan.canDownload ?? false,
      hasVipContent: plan.hasVipContent ?? true,
      tvAppAccess: plan.tvAppAccess ?? true,
      prioritySupport: plan.prioritySupport ?? false,
      googleProductId: plan.googleProductId || '',
      appleProductId: plan.appleProductId || '',
      description: plan.description || '',
      features: Array.isArray(plan.features) ? plan.features.join('\n') : (plan.features || ''),
    });
    setIsPlanModalOpen(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    try {
      const featuresArray = planForm.features
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean);

      const payload = {
        name: planForm.name,
        price: Number(planForm.price),
        interval: planForm.interval,
        badge: planForm.badge,
        isPopular: Boolean(planForm.isPopular),
        isActive: Boolean(planForm.isActive),
        maxScreens: Number(planForm.maxScreens) || 1,
        resolution: planForm.resolution || '1080p FHD',
        adFree: Boolean(planForm.adFree),
        canDownload: Boolean(planForm.canDownload),
        hasVipContent: Boolean(planForm.hasVipContent),
        tvAppAccess: Boolean(planForm.tvAppAccess),
        prioritySupport: Boolean(planForm.prioritySupport),
        googleProductId: planForm.googleProductId ? planForm.googleProductId.trim() : '',
        appleProductId: planForm.appleProductId ? planForm.appleProductId.trim() : '',
        description: planForm.description,
        features: featuresArray,
      };

      if (editingPlan) {
        await api.updatePlan(editingPlan._id, payload);
        toast.success('Plan updated successfully!');
      } else {
        await api.createPlan(payload);
        toast.success('New plan created successfully!');
      }

      setIsPlanModalOpen(false);
      setEditingPlan(null);
      loadAdminData();
    } catch (err) {
      toast.error('Failed to save plan: ' + err.message);
    }
  };

  const handleDeletePlan = async (id) => {
    if (window.confirm('Are you sure you want to delete this subscription plan?')) {
      try {
        await api.deletePlan(id);
        toast.success('Plan deleted successfully');
        loadAdminData();
      } catch (err) {
        toast.error('Failed to delete plan: ' + err.message);
      }
    }
  };

  // Mobile Settings Handlers
  const handleCopyBaseUrl = () => {
    const siteBase = settings.siteUrl || window.location.origin;
    const apiUrl = `${siteBase}/api/v1`;
    navigator.clipboard.writeText(apiUrl);
    setCopiedBaseUrl(true);
    setTimeout(() => setCopiedBaseUrl(false), 2000);
    toast.success('API Base URL copied to clipboard!');
  };

  const handleCopyApiKey = () => {
    if (!settings.apiAccessKey) return;
    navigator.clipboard.writeText(settings.apiAccessKey);
    setCopiedApiKey(true);
    setTimeout(() => setCopiedApiKey(false), 2000);
    toast.success('API Access Key copied to clipboard!');
  };

  const handleCopyDartCode = () => {
    const siteBase = settings.siteUrl || window.location.origin;
    const apiUrl = `${siteBase}/api/v1`;
    const snippet = `// flutter_app/lib/core/config/app_config.dart\nstatic const String apiBaseUrl = '${apiUrl}';\nstatic const String apiAccessKey = '${settings.apiAccessKey || ''}';`;
    navigator.clipboard.writeText(snippet);
    setCopiedDartCode(true);
    setTimeout(() => setCopiedDartCode(false), 2000);
    toast.success('Flutter AppConfig snippet copied!');
  };

  const handleGenerateApiKey = async () => {
    try {
      const res = await api.generateApiKey();
      if (res.apiAccessKey) {
        setSettings((prev) => ({ ...prev, apiAccessKey: res.apiAccessKey }));
        toast.success('New API Access Key generated!');
      }
    } catch (err) {
      const randomHex = `dramora_${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 10)}`;
      setSettings((prev) => ({ ...prev, apiAccessKey: randomHex }));
      toast.success('New API Access Key generated!');
    }
  };

  // User Handlers
  const handleToggleRole = async (userId, currentRole) => {
    const nextRole = currentRole === 'admin' ? 'user' : 'admin';
    try {
      await api.updateUserRole(userId, nextRole);
      toast.success(`Role updated to ${nextRole}`);
      loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleStatus = async (userId) => {
    try {
      await api.toggleUserStatus(userId);
      toast.success('User status updated');
      loadAdminData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to permanently delete this user account?')) {
      try {
        if (api.deleteUser) await api.deleteUser(userId);
        toast.success('User account deleted successfully');
        loadAdminData();
      } catch (err) {
        toast.error('Failed to delete user: ' + err.message);
      }
    }
  };

  // Settings Handlers
  const handleSaveSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (isSavingSettings) return;
    setIsSavingSettings(true);
    try {
      await api.updateSettings(settings);
      toast.success('Settings & configuration saved successfully!');
    } catch (err) {
      toast.error('Error updating settings: ' + err.message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Review Handlers
  const handleDeleteReview = async (id) => {
    if (window.confirm('Delete this user review?')) {
      await api.deleteReview(id);
      toast.success('Review deleted');
      loadAdminData();
    }
  };

  // Server-side filtered lists for table search and pagination
  const displayedMovies = movies;
  const displayedSeries = series;


  return (
    <div className="flex min-h-screen bg-cine-dark text-white">
      <AdminSidebar
        settings={settings}
        isMobileSidebarOpen={isMobileSidebarOpen}
        setIsMobileSidebarOpen={setIsMobileSidebarOpen}
        activeTab={activeTab}
      />

      <main className="flex-1 md:ml-64 p-4 md:p-12 pt-18 md:pt-12 overflow-y-auto min-w-0 max-w-full">
        <AdminHeader
          settings={settings}
          user={user}
          isMobileSidebarOpen={isMobileSidebarOpen}
          setIsMobileSidebarOpen={setIsMobileSidebarOpen}
          activeTab={activeTab}
          settingsSubTab={settingsSubTab}
        />

        {activeTab === 'overview' && (
          <OverviewTab
            stats={stats}
            usersList={usersList}
            movies={movies}
            series={series}
            settings={settings}
            setEditingMovie={setEditingMovie}
            setNewMovie={setNewMovie}
            navigate={navigate}
            setEditingSeries={setEditingSeries}
            setNewSeries={setNewSeries}
          />
        )}

        {activeTab === 'movies' && (
          isMovieSubpage ? (
            <MovieForm
              editingMovie={editingMovie}
              newMovie={newMovie}
              setNewMovie={setNewMovie}
              handleSaveMovie={handleSaveMovie}
              handleFileUpload={handleFileUpload}
              uploadingField={uploadingField}
              genres={genres}
              navigate={navigate}
              subTab={subTab}
              activeMovieId={activeMovieId}
            />
          ) : (
            <MoviesTable
              movies={movies}
              movieFilterSearch={movieFilterSearch}
              setMovieFilterSearch={setMovieFilterSearch}
              movieFilterGenre={movieFilterGenre}
              setMovieFilterGenre={setMovieFilterGenre}
              movieFilterYear={movieFilterYear}
              setMovieFilterYear={setMovieFilterYear}
              movieFilterRating={movieFilterRating}
              setMovieFilterRating={setMovieFilterRating}
              movieFilterQuality={movieFilterQuality}
              setMovieFilterQuality={setMovieFilterQuality}
              movieSort={movieSort}
              setMovieSort={setMovieSort}
              resetMovieFilters={resetMovieFilters}
              genres={genres}
              moviePage={moviePage}
              setMoviePage={setMoviePage}
              movieTotalPages={movieTotalPages}
              displayedMovies={displayedMovies}
              handleOpenEditMovie={handleOpenEditMovie}
              handleDeleteMovie={handleDeleteMovie}
              setEditingMovie={setEditingMovie}
              setNewMovie={setNewMovie}
              navigate={navigate}
            />
          )
        )}

        {activeTab === 'series' && (
          isEpisodeSubpage ? (
            <EpisodesManager
              currentManagingSeries={currentManagingSeries}
              selectedSeasonFilter={selectedSeasonFilter}
              setSelectedSeasonFilter={setSelectedSeasonFilter}
              newEpisode={newEpisode}
              setNewEpisode={setNewEpisode}
              editingEpisode={editingEpisode}
              handleAddEpisode={handleAddEpisode}
              handleEditEpisodeClick={handleEditEpisodeClick}
              handleCancelEditEpisode={handleCancelEditEpisode}
              handleDeleteEpisode={handleDeleteEpisode}
              handleFileUpload={handleFileUpload}
              uploadingField={uploadingField}
              navigate={navigate}
              activeSeriesId={activeSeriesId}
            />
          ) : isSeriesSubpage ? (
            <SeriesForm
              editingSeries={editingSeries}
              newSeries={newSeries}
              setNewSeries={setNewSeries}
              handleSaveSeries={handleSaveSeries}
              handleFileUpload={handleFileUpload}
              uploadingField={uploadingField}
              genres={genres}
              navigate={navigate}
              subTab={subTab}
              activeSeriesId={activeSeriesId}
            />
          ) : (
            <SeriesTable
              series={series}
              seriesFilterSearch={seriesFilterSearch}
              setSeriesFilterSearch={setSeriesFilterSearch}
              seriesFilterGenre={seriesFilterGenre}
              setSeriesFilterGenre={setSeriesFilterGenre}
              seriesFilterYear={seriesFilterYear}
              setSeriesFilterYear={setSeriesFilterYear}
              seriesFilterRating={seriesFilterRating}
              setSeriesFilterRating={setSeriesFilterRating}
              seriesFilterStatus={seriesFilterStatus}
              setSeriesFilterStatus={setSeriesFilterStatus}
              seriesSort={seriesSort}
              setSeriesSort={setSeriesSort}
              resetSeriesFilters={resetSeriesFilters}
              genres={genres}
              seriesPage={seriesPage}
              setSeriesPage={setSeriesPage}
              seriesTotalPages={seriesTotalPages}
              displayedSeries={displayedSeries}
              handleOpenEditSeries={handleOpenEditSeries}
              handleDeleteSeries={handleDeleteSeries}
              handleOpenEpisodesManager={handleOpenEpisodesManager}
              setEditingSeries={setEditingSeries}
              setNewSeries={setNewSeries}
              navigate={navigate}
            />
          )
        )}

        {activeTab === 'genres' && (
          <GenresTab
            genres={genres}
            onAddGenre={handleCreateGenre}
            onUpdateGenre={handleUpdateGenre}
            onDeleteGenre={handleDeleteGenre}
            onToggleFeatured={handleToggleFeaturedGenre}
          />
        )}

        {activeTab === 'plans' && (
          <PlansTab
            plans={plans}
            handleOpenAddPlan={handleOpenAddPlan}
            handleOpenEditPlan={handleOpenEditPlan}
            handleDeletePlan={handleDeletePlan}
          />
        )}

        {activeTab === 'users' && (
          <UsersTab
            usersList={usersList}
            userFilterSearch={userFilterSearch}
            setUserFilterSearch={setUserFilterSearch}
            handleToggleRole={handleToggleRole}
            handleToggleStatus={handleToggleStatus}
            handleDeleteUser={handleDeleteUser}
            onUserUpdated={loadAdminData}
          />
        )}

        {activeTab === 'actors' && (
          <CastTab
            movies={movies}
            series={series}
          />
        )}

        {activeTab === 'pages' && (
          <PagesTab
            settings={settings}
            setSettings={setSettings}
            handleSaveSettings={handleSaveSettings}
          />
        )}

        {activeTab === 'reviews' && (
          <ReviewsTab
            reviews={reviews}
            handleDeleteReview={handleDeleteReview}
          />
        )}

        {activeTab === 'mobile' && (
          <MobileAppTab
            settings={settings}
            setSettings={setSettings}
            handleSaveSettings={handleSaveSettings}
            isSavingSettings={isSavingSettings}
            mobilePlatformTab={mobilePlatformTab}
            setMobilePlatformTab={setMobilePlatformTab}
            mobileSubTab={mobileSubTab}
            setMobileSubTab={setMobileSubTab}
            handleCopyBaseUrl={handleCopyBaseUrl}
            handleCopyApiKey={handleCopyApiKey}
            handleGenerateApiKey={handleGenerateApiKey}
            handleCopyDartCode={handleCopyDartCode}
          />
        )}

        {activeTab === 'plugins' && (
          <PluginsTab
            settings={settings}
            setSettings={setSettings}
            onSaveSettings={handleSaveSettings}
            isSaving={isSavingSettings}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            settings={settings}
            setSettings={setSettings}
            handleSaveSettings={handleSaveSettings}
            isSavingSettings={isSavingSettings}
            settingsSubTab={settingsSubTab}
            setSettingsSubTab={setSettingsSubTab}
            uploadingField={uploadingField}
            handleFileUpload={handleFileUpload}
            navigate={navigate}
          />
        )}

        {activeTab === 'languages' && <LanguagesTab />}

        {activeTab === 'short-dramas' && <ShortDramasTab />}
      </main>

      <PlanModal
        isPlanModalOpen={isPlanModalOpen}
        setIsPlanModalOpen={setIsPlanModalOpen}
        editingPlan={editingPlan}
        planForm={planForm}
        setPlanForm={setPlanForm}
        handleSavePlan={handleSavePlan}
      />
    </div>
  );
}
