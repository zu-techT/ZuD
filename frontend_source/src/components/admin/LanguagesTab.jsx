import React, { useState, useEffect, useMemo } from 'react';
import { Globe, Plus, Search, Trash2, Edit2, Check, X, Upload, Star, RefreshCw, AlertCircle, Languages, BookOpen } from 'lucide-react';
import { api } from '../../services/api';
import { toast } from 'react-hot-toast';

// Platform UI keywords categorized for easy editing
const KEYWORD_GROUPS = [
  {
    group: 'Navigation & Header',
    keys: [
      { key: 'home', label: 'Home', defaultVal: 'Home' },
      { key: 'browse', label: 'Browse', defaultVal: 'Browse' },
      { key: 'movies', label: 'Movies', defaultVal: 'Movies' },
      { key: 'series', label: 'Series', defaultVal: 'Series' },
      { key: 'watchlist', label: 'Watchlist', defaultVal: 'Watchlist' },
      { key: 'vipPlans', label: 'VIP Plans', defaultVal: 'VIP Plans' },
      { key: 'profile', label: 'Profile', defaultVal: 'Profile' },
      { key: 'adminPanel', label: 'Admin Panel', defaultVal: 'Admin Panel' },
      { key: 'search', label: 'Search Input', defaultVal: 'Search movies, series, actors...' },
    ]
  },
  {
    group: 'Actions & Buttons',
    keys: [
      { key: 'signIn', label: 'Sign In', defaultVal: 'Sign In' },
      { key: 'signUp', label: 'Sign Up', defaultVal: 'Sign Up' },
      { key: 'signOut', label: 'Sign Out', defaultVal: 'Sign Out' },
      { key: 'subscribe', label: 'Subscribe Now', defaultVal: 'Subscribe Now' },
      { key: 'upgradeVip', label: 'Upgrade to VIP', defaultVal: 'Upgrade to VIP' },
      { key: 'watchNow', label: 'Watch Now', defaultVal: 'Watch Now' },
      { key: 'playTrailer', label: 'Watch Trailer', defaultVal: 'Watch Trailer' },
      { key: 'download', label: 'Download', defaultVal: 'Download' },
      { key: 'share', label: 'Share', defaultVal: 'Share' },
      { key: 'addToWatchlist', label: 'Add to Watchlist', defaultVal: 'Add to Watchlist' },
      { key: 'inWatchlist', label: 'In Watchlist', defaultVal: 'In Watchlist' },
      { key: 'deleteAccount', label: 'Delete Account', defaultVal: 'Delete Account' },
      { key: 'saveChanges', label: 'Save Changes', defaultVal: 'Save Changes' },
    ]
  },
  {
    group: 'Movie & Series Detail',
    keys: [
      { key: 'overview', label: 'Overview / Synopsis', defaultVal: 'Overview' },
      { key: 'cast', label: 'Cast & Crew', defaultVal: 'Cast & Crew' },
      { key: 'episodes', label: 'Episodes', defaultVal: 'Episodes' },
      { key: 'seasons', label: 'Seasons', defaultVal: 'Seasons' },
      { key: 'moreLikeThis', label: 'More Like This', defaultVal: 'More Like This' },
      { key: 'rating', label: 'Rating', defaultVal: 'Rating' },
      { key: 'duration', label: 'Duration', defaultVal: 'Duration' },
      { key: 'genre', label: 'Genre', defaultVal: 'Genre' },
      { key: 'releaseDate', label: 'Release Date', defaultVal: 'Release Date' },
      { key: 'quality', label: 'Quality', defaultVal: 'Quality' },
      { key: 'vipBadge', label: 'VIP Badge Text', defaultVal: 'VIP ACCESS' },
    ]
  },
  {
    group: 'Settings & Legal',
    keys: [
      { key: 'settings', label: 'Settings', defaultVal: 'Settings' },
      { key: 'language', label: 'Language', defaultVal: 'Language' },
      { key: 'selectLanguage', label: 'Select Language', defaultVal: 'Select Language' },
      { key: 'privacyPolicy', label: 'Privacy Policy', defaultVal: 'Privacy Policy' },
      { key: 'termsOfService', label: 'Terms of Service', defaultVal: 'Terms of Service' },
      { key: 'rateUs', label: 'Rate Us', defaultVal: 'Rate Us' },
      { key: 'offlinePayments', label: 'Offline Payments', defaultVal: 'Offline Payments' },
      { key: 'paymentHistory', label: 'Payment History', defaultVal: 'Payment History' },
      { key: 'popular', label: 'Popular', defaultVal: 'Popular' },
      { key: 'trending', label: 'Trending Now', defaultVal: 'Trending Now' },
      { key: 'topRated', label: 'Top Rated', defaultVal: 'Top Rated' },
      { key: 'noResults', label: 'No Results Found', defaultVal: 'No results found' },
    ]
  }
];

const PRESET_TRANSLATIONS = {
  ar: {
    home: 'الرئيسية', browse: 'تصفح', movies: 'الأفلام', series: 'المسلسلات',
    watchlist: 'قائمتي', vipPlans: 'خطط VIP', profile: 'الملف الشخصي', adminPanel: 'لوحة التحكم',
    search: 'ابحث عن أفلام، مسلسلات، ممثلين...', signIn: 'تسجيل الدخول', signUp: 'إنشاء حساب',
    signOut: 'تسجيل الخروج', subscribe: 'اشترك الآن', upgradeVip: 'الترقية إلى VIP', watchNow: 'شاهد الآن',
    playTrailer: 'الإعلان التشويقي', download: 'تحميل', share: 'مشاركة', addToWatchlist: 'إضافة إلى قائمتي',
    inWatchlist: 'في قائمتي', deleteAccount: 'حذف الحساب', saveChanges: 'حفظ التعديلات', overview: 'نظرة عامة',
    cast: 'طاقم العمل', episodes: 'الحلقات', seasons: 'المواسم', moreLikeThis: 'أعمال مشابهة',
    rating: 'التقييم', duration: 'المدة', genre: 'النوع', releaseDate: 'تاريخ الإصدار', quality: 'الجودة',
    vipBadge: 'عضوية VIP', settings: 'الإعدادات', language: 'اللغة', selectLanguage: 'اختر اللغة',
    privacyPolicy: 'سياسة الخصوصية', termsOfService: 'شروط الاستخدام', rateUs: 'قيّمنا',
    offlinePayments: 'الدفع المحلي', paymentHistory: 'سجل المعاملات', popular: 'شائع', trending: 'الأكثر رواجاً',
    topRated: 'الأعلى تقييماً', noResults: 'لم يتم العثور على نتائج'
  },
  fr: {
    home: 'Accueil', browse: 'Explorer', movies: 'Films', series: 'Séries',
    watchlist: 'Ma Liste', vipPlans: 'Plans VIP', profile: 'Profil', adminPanel: "Panneau d'administration",
    search: 'Rechercher films, séries, acteurs...', signIn: 'Connexion', signUp: "S'inscrire",
    signOut: 'Déconnexion', subscribe: "S'abonner maintenant", upgradeVip: 'Passer à VIP', watchNow: 'Regarder',
    playTrailer: 'Bande-annonce', download: 'Télécharger', share: 'Partager', addToWatchlist: 'Ajouter à ma liste',
    inWatchlist: 'Dans ma liste', deleteAccount: 'Supprimer le compte', saveChanges: 'Enregistrer', overview: 'Synopsis',
    cast: 'Distribution', episodes: 'Épisodes', seasons: 'Saisons', moreLikeThis: 'Titres similaires',
    rating: 'Note', duration: 'Durée', genre: 'Genre', releaseDate: 'Date de sortie', quality: 'Qualité',
    vipBadge: 'ACCÈS VIP', settings: 'Paramètres', language: 'Langue', selectLanguage: 'Choisir la langue',
    privacyPolicy: 'Politique de confidentialité', termsOfService: "Conditions d'utilisation", rateUs: 'Évaluez-nous',
    offlinePayments: 'Paiements locaux', paymentHistory: 'Historique des paiements', popular: 'Populaire', trending: 'Tendances',
    topRated: 'Mieux notés', noResults: 'Aucun résultat trouvé'
  },
  es: {
    home: 'Inicio', browse: 'Explorar', movies: 'Películas', series: 'Series',
    watchlist: 'Mi Lista', vipPlans: 'Planes VIP', profile: 'Perfil', adminPanel: 'Panel de Control',
    search: 'Buscar películas, series, actores...', signIn: 'Iniciar sesión', signUp: 'Registrarse',
    signOut: 'Cerrar sesión', subscribe: 'Suscribirme', upgradeVip: 'Mejorar a VIP', watchNow: 'Ver ahora',
    playTrailer: 'Ver tráiler', download: 'Descargar', share: 'Compartir', addToWatchlist: 'Añadir a mi lista',
    inWatchlist: 'En mi lista', deleteAccount: 'Eliminar cuenta', saveChanges: 'Guardar cambios', overview: 'Sinopsis',
    cast: 'Reparto', episodes: 'Episodios', seasons: 'Temporadas', moreLikeThis: 'Títulos similares',
    rating: 'Calificación', duration: 'Duración', genre: 'Género', releaseDate: 'Fecha de estreno', quality: 'Calidad',
    vipBadge: 'ACCESO VIP', settings: 'Ajustes', language: 'Idioma', selectLanguage: 'Seleccionar idioma',
    privacyPolicy: 'Política de privacidad', termsOfService: 'Términos de servicio', rateUs: 'Califícanos',
    offlinePayments: 'Pagos locales', paymentHistory: 'Historial de pagos', popular: 'Popular', trending: 'Tendencias ahora',
    topRated: 'Más valoradas', noResults: 'No se encontraron resultados'
  }
};

export default function LanguagesTab() {
  const [languages, setLanguages] = useState([]);
  const [availableFlags, setAvailableFlags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLanguage, setEditingLanguage] = useState(null);
  const [modalTab, setModalTab] = useState('general'); // 'general' | 'translations'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingFlag, setIsUploadingFlag] = useState(false);
  const [countryFilter, setCountryFilter] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    flag: '/uploads/images/flags/us.svg',
    country: 'United States',
    direction: 'ltr',
    isActive: true,
    isDefault: false,
    order: 0,
    translations: {},
  });

  useEffect(() => {
    loadLanguages();
    loadAvailableFlags();
  }, []);

  const loadLanguages = async () => {
    setLoading(true);
    try {
      const res = await api.getLanguages(true);
      if (res.data) {
        setLanguages(res.data);
      }
    } catch (err) {
      toast.error('Failed to load languages: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadAvailableFlags = async () => {
    try {
      const res = await api.getAvailableFlags();
      if (res.data) {
        setAvailableFlags(res.data);
      }
    } catch (err) {
      console.warn('Could not load flags list:', err.message);
    }
  };

  const openAddModal = () => {
    setEditingLanguage(null);
    setFormData({
      name: '',
      code: '',
      flag: availableFlags[0]?.url || '/uploads/images/flags/us.svg',
      country: availableFlags[0]?.country || 'United States',
      direction: 'ltr',
      isActive: true,
      isDefault: false,
      order: languages.length + 1,
      translations: {},
    });
    setCountryFilter('');
    setModalTab('general');
    setIsModalOpen(true);
  };

  const openEditModal = (lang) => {
    setEditingLanguage(lang);
    setFormData({
      name: lang.name,
      code: lang.code,
      flag: lang.flag || '/uploads/images/flags/us.svg',
      country: lang.country || '',
      direction: lang.direction || 'ltr',
      isActive: lang.isActive !== undefined ? lang.isActive : true,
      isDefault: Boolean(lang.isDefault),
      order: lang.order || 0,
      translations: lang.translations || {},
    });
    setCountryFilter('');
    setModalTab('general');
    setIsModalOpen(true);
  };

  const handleCustomFlagUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingFlag(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api.uploadFile(form, 'flags', `custom-${Date.now()}`);
      if (res.url) {
        setFormData((prev) => ({ ...prev, flag: res.url }));
        toast.success('Custom flag uploaded!');
      }
    } catch (err) {
      toast.error('Upload failed: ' + err.message);
    } finally {
      setIsUploadingFlag(false);
    }
  };

  const applyPresetTranslations = (langCode) => {
    const preset = PRESET_TRANSLATIONS[langCode];
    if (preset) {
      setFormData((prev) => ({
        ...prev,
        translations: { ...prev.translations, ...preset }
      }));
      toast.success(`Applied ${langCode.toUpperCase()} translation presets!`);
    } else {
      // Fallback: reset to English defaults
      const defaults = {};
      KEYWORD_GROUPS.forEach((g) => {
        g.keys.forEach((k) => {
          defaults[k.key] = k.defaultVal;
        });
      });
      setFormData((prev) => ({
        ...prev,
        translations: defaults
      }));
      toast.success('Reset keywords to English defaults!');
    }
  };

  const handleKeywordChange = (key, val) => {
    setFormData((prev) => ({
      ...prev,
      translations: {
        ...prev.translations,
        [key]: val,
      },
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim()) {
      toast.error('Language name and code are required');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingLanguage) {
        await api.updateLanguage(editingLanguage._id, formData);
        toast.success(`Language "${formData.name}" updated successfully!`);
      } else {
        await api.createLanguage(formData);
        toast.success(`Language "${formData.name}" added successfully!`);
      }
      setIsModalOpen(false);
      loadLanguages();
    } catch (err) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (lang) => {
    try {
      await api.updateLanguage(lang._id, { isActive: !lang.isActive });
      toast.success(`${lang.name} is now ${!lang.isActive ? 'Active' : 'Disabled'}`);
      loadLanguages();
    } catch (err) {
      toast.error('Failed to toggle status: ' + err.message);
    }
  };

  const handleSetDefault = async (lang) => {
    if (lang.isDefault) return;
    try {
      await api.updateLanguage(lang._id, { isDefault: true, isActive: true });
      toast.success(`${lang.name} is now the default language`);
      loadLanguages();
    } catch (err) {
      toast.error('Failed to set default: ' + err.message);
    }
  };

  const handleDelete = async (lang) => {
    if (lang.isDefault) {
      toast.error('Cannot delete the default language');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete ${lang.name}?`)) return;

    try {
      await api.deleteLanguage(lang._id);
      toast.success(`Language ${lang.name} deleted`);
      loadLanguages();
    } catch (err) {
      toast.error('Failed to delete: ' + err.message);
    }
  };

  const filteredLanguages = useMemo(() => {
    return languages.filter((lang) => {
      const matchesSearch =
        lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        lang.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (lang.country && lang.country.toLowerCase().includes(searchQuery.toLowerCase()));

      if (filterStatus === 'active') return matchesSearch && lang.isActive;
      if (filterStatus === 'inactive') return matchesSearch && !lang.isActive;
      return matchesSearch;
    });
  }, [languages, searchQuery, filterStatus]);

  // Filtered country list for searchable select
  const filteredCountries = useMemo(() => {
    if (!countryFilter.trim()) return availableFlags;
    const q = countryFilter.toLowerCase();
    return availableFlags.filter(
      (f) => f.country.toLowerCase().includes(q) || f.code.toLowerCase().includes(q)
    );
  }, [availableFlags, countryFilter]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-cine-surface border border-cine-border p-5 rounded-2xl">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cine-red/10 border border-cine-red/20 text-cine-red">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Languages</h2>
              <p className="text-xs text-cine-muted">
                Manage platform languages, country flags, and full UI keyword translations
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openAddModal}
            className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-lg glow-sapphire flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Language</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-cine-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search languages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-cine-surface border border-cine-border rounded-xl pl-9 pr-4 py-2 text-xs text-white outline-none focus:border-cine-red"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filterStatus === 'all'
                ? 'bg-white/10 text-white border border-white/20'
                : 'text-cine-muted hover:text-white'
            }`}
          >
            All ({languages.length})
          </button>
          <button
            onClick={() => setFilterStatus('active')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filterStatus === 'active'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-cine-muted hover:text-white'
            }`}
          >
            Active ({languages.filter((l) => l.isActive).length})
          </button>
          <button
            onClick={() => setFilterStatus('inactive')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              filterStatus === 'inactive'
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/30'
                : 'text-cine-muted hover:text-white'
            }`}
          >
            Disabled ({languages.filter((l) => !l.isActive).length})
          </button>
        </div>
      </div>

      {/* Languages Grid */}
      {loading ? (
        <div className="p-12 text-center text-cine-muted flex flex-col items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-cine-red" />
          <span className="text-xs">Loading languages...</span>
        </div>
      ) : filteredLanguages.length === 0 ? (
        <div className="p-12 text-center bg-cine-surface border border-cine-border rounded-2xl text-cine-muted">
          <AlertCircle className="w-8 h-8 text-cine-muted mx-auto mb-2 opacity-50" />
          <p className="text-sm font-bold text-white">No languages found</p>
          <p className="text-xs mt-1">Try adjusting your search query or add a new language.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLanguages.map((lang) => (
            <div
              key={lang._id}
              className={`bg-cine-surface border rounded-2xl p-4 transition-all hover:border-cine-red/40 flex flex-col justify-between ${
                lang.isDefault ? 'border-amber-500/50 shadow-md shadow-amber-500/5' : 'border-cine-border'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-8 rounded-lg overflow-hidden border border-white/20 bg-black/40 shadow shrink-0 flex items-center justify-center">
                      <img
                        src={lang.flag || '/uploads/images/flags/us.svg'}
                        alt={lang.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = '/uploads/images/flags/us.svg';
                        }}
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-white flex items-center gap-2">
                        <span>{lang.name}</span>
                        {lang.isDefault && (
                          <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400" />
                            Default
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-cine-muted font-mono uppercase mt-0.5">
                        {lang.code} • {lang.direction.toUpperCase()} • {lang.country || 'Global'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white/5 rounded-xl p-2.5 text-[11px] text-slate-300 space-y-1 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-cine-muted">Status:</span>
                    <span
                      className={`font-bold ${
                        lang.isActive ? 'text-emerald-400' : 'text-sky-400'
                      }`}
                    >
                      {lang.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-cine-muted">Keywords Translated:</span>
                    <span className="font-bold text-white font-mono">
                      {lang.translations ? Object.keys(lang.translations).length : 0} keys
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-cine-border/50">
                {!lang.isDefault && (
                  <button
                    onClick={() => handleSetDefault(lang)}
                    className="text-[11px] font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Star className="w-3 h-3" />
                    Set as Default
                  </button>
                )}
                {lang.isDefault && <div />}

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleStatus(lang)}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      lang.isActive
                        ? 'border-sky-500/30 text-sky-400 hover:bg-sky-500/10'
                        : 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10'
                    }`}
                  >
                    {lang.isActive ? 'Disable' : 'Enable'}
                  </button>

                  <button
                    onClick={() => openEditModal(lang)}
                    className="p-1.5 text-cine-muted hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                    title="Edit Language & Translations"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  {!lang.isDefault && (
                    <button
                      onClick={() => handleDelete(lang)}
                      className="p-1.5 text-cine-muted hover:text-sky-400 hover:bg-sky-500/10 rounded-lg transition-colors cursor-pointer"
                      title="Delete Language"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Language Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-cine-surface border border-cine-border rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-cine-border flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-cine-red/10 border border-cine-red/20 text-cine-red">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">
                    {editingLanguage ? `Edit Language: ${editingLanguage.name}` : 'Add New Language'}
                  </h3>
                  <p className="text-[11px] text-cine-muted">
                    Configure language metadata and all platform UI keyword translations
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-cine-muted hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-cine-border bg-cine-dark/40 px-6 pt-2">
              <button
                type="button"
                onClick={() => setModalTab('general')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                  modalTab === 'general'
                    ? 'border-cine-red text-white'
                    : 'border-transparent text-cine-muted hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                General Info & Country
              </button>
              <button
                type="button"
                onClick={() => setModalTab('translations')}
                className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                  modalTab === 'translations'
                    ? 'border-cine-red text-white'
                    : 'border-transparent text-cine-muted hover:text-white'
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                UI Keywords & Translations
                <span className="bg-cine-red/20 text-cine-red text-[10px] px-1.5 py-0.2 rounded-full font-mono">
                  {Object.keys(formData.translations || {}).length}
                </span>
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1">
              {modalTab === 'general' ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Language Name */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Language Display Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. English, Français, العربية"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full bg-cine-dark border border-cine-border rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-cine-red"
                      />
                    </div>

                    {/* Language Code */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        ISO Language Code *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={10}
                        placeholder="e.g. en, fr, ar, es, de, tr"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        className="w-full bg-cine-dark border border-cine-border rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-mono focus:border-cine-red"
                      />
                    </div>

                    {/* Country Association: All 255 Countries Dropdown */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-slate-300">
                          Country Association ({availableFlags.length} Countries) *
                        </label>
                      </div>
                      <select
                        value={
                          availableFlags.find(
                            (f) => f.country === formData.country || f.url === formData.flag
                          )?.code || ''
                        }
                        onChange={(e) => {
                          const selectedCode = e.target.value;
                          const selected = availableFlags.find((f) => f.code === selectedCode);
                          if (selected) {
                            setFormData((prev) => ({
                              ...prev,
                              country: selected.country,
                              flag: selected.url,
                              code: prev.code ? prev.code : selected.code,
                            }));
                          }
                        }}
                        className="w-full bg-cine-dark border border-cine-border rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-cine-red cursor-pointer"
                      >
                        <option value="" disabled>
                          Select country from 255 available...
                        </option>
                        {availableFlags.map((f) => (
                          <option key={f.code} value={f.code}>
                            {f.country} ({f.code.toUpperCase()})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Text Direction */}
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Text Direction
                      </label>
                      <select
                        value={formData.direction}
                        onChange={(e) => setFormData({ ...formData, direction: e.target.value })}
                        className="w-full bg-cine-dark border border-cine-border rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-cine-red cursor-pointer"
                      >
                        <option value="ltr">LTR (Left to Right - English, French, Spanish...)</option>
                        <option value="rtl">RTL (Right to Left - Arabic, Hebrew, Persian...)</option>
                      </select>
                    </div>
                  </div>

                  {/* Selected Country Flag & Custom Flag Upload */}
                  <div className="bg-white/5 border border-cine-border p-4 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <label className="block text-xs font-bold text-slate-200">
                          Auto-Selected SVG Flag
                        </label>
                        <p className="text-[11px] text-cine-muted">
                          Automatically assigned based on the chosen country
                        </p>
                      </div>
                      <label className="text-[11px] font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer">
                        <Upload className="w-3 h-3" />
                        <span>Upload Custom SVG</span>
                        <input
                          type="file"
                          accept="image/svg+xml,image/png,image/webp"
                          className="hidden"
                          onChange={handleCustomFlagUpload}
                        />
                      </label>
                    </div>

                    <div className="flex items-center gap-4 bg-cine-dark p-3.5 rounded-xl border border-cine-border">
                      <div className="w-16 h-10 rounded-lg overflow-hidden border border-white/20 bg-black/40 shadow flex items-center justify-center shrink-0">
                        <img
                          src={formData.flag}
                          alt={formData.country || 'Flag'}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = '/uploads/images/flags/us.svg';
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate font-mono">
                          {formData.flag}
                        </p>
                        <p className="text-[11px] text-emerald-400 font-semibold">
                          Country: {formData.country || 'Global'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="flex items-center gap-3 p-3 bg-white/5 border border-cine-border rounded-xl cursor-pointer hover:bg-white/10">
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        className="w-4 h-4 rounded text-cine-red focus:ring-cine-red cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-white block">Active Language</span>
                        <span className="text-[11px] text-cine-muted">Visible across mobile app & website</span>
                      </div>
                    </label>

                    <label className="flex items-center gap-3 p-3 bg-white/5 border border-cine-border rounded-xl cursor-pointer hover:bg-white/10">
                      <input
                        type="checkbox"
                        checked={formData.isDefault}
                        onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                        className="w-4 h-4 rounded text-cine-red focus:ring-cine-red cursor-pointer"
                      />
                      <div>
                        <span className="text-xs font-bold text-white block">Default Language</span>
                        <span className="text-[11px] text-cine-muted">Primary language for visitors</span>
                      </div>
                    </label>
                  </div>
                </>
              ) : (
                <div className="space-y-5">
                  {/* UI Keywords & Translations Tab */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5 p-4 rounded-2xl border border-cine-border">
                    <div>
                      <h4 className="text-xs font-black text-white flex items-center gap-1.5">
                        <Languages className="w-3.5 h-3.5 text-cine-red" />
                        Quick Auto-Fill Presets
                      </h4>
                      <p className="text-[11px] text-cine-muted">
                        Auto-populate standard keywords in 1 click for supported languages
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => applyPresetTranslations('ar')}
                        className="px-2.5 py-1 bg-cine-dark border border-cine-border hover:border-cine-red text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        العربية (Arabic)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetTranslations('fr')}
                        className="px-2.5 py-1 bg-cine-dark border border-cine-border hover:border-cine-red text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Français (French)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetTranslations('es')}
                        className="px-2.5 py-1 bg-cine-dark border border-cine-border hover:border-cine-red text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        Español (Spanish)
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetTranslations('en')}
                        className="px-2.5 py-1 bg-cine-dark border border-cine-border hover:border-cine-red text-white text-[11px] font-bold rounded-lg transition-colors cursor-pointer"
                      >
                        English
                      </button>
                    </div>
                  </div>

                  {KEYWORD_GROUPS.map((group) => (
                    <div key={group.group} className="space-y-3">
                      <h4 className="text-xs font-black text-cine-muted uppercase tracking-wider border-b border-cine-border pb-1.5">
                        {group.group}
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {group.keys.map((k) => (
                          <div key={k.key} className="bg-cine-dark p-2.5 rounded-xl border border-cine-border/80">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[11px] font-bold text-slate-300">
                                {k.label}
                              </span>
                              <span className="text-[10px] text-cine-muted font-mono">
                                {k.key}
                              </span>
                            </div>
                            <input
                              type="text"
                              placeholder={k.defaultVal}
                              value={formData.translations?.[k.key] ?? ''}
                              onChange={(e) => handleKeywordChange(k.key, e.target.value)}
                              className="w-full bg-cine-surface border border-cine-border rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-cine-red"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-cine-border flex items-center justify-between">
                <div>
                  {modalTab === 'general' ? (
                    <button
                      type="button"
                      onClick={() => setModalTab('translations')}
                      className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      Configure UI Keywords & Translations →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setModalTab('general')}
                      className="text-xs font-bold text-cine-muted hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      ← Back to General Info
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-cine-muted hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-cine-red hover:bg-red-700 text-white font-bold text-xs px-6 py-2 rounded-xl shadow-lg glow-sapphire flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{editingLanguage ? 'Save Changes' : 'Create Language'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
