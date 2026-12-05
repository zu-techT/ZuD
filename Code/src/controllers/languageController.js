const fs = require('fs');
const path = require('path');
const Language = require('../models/Language');

const flagsDir = path.join(__dirname, '../../public/uploads/images/flags');

// Complete 255 ISO-2 / Regional code to Country Name dictionary
const COUNTRY_NAMES = {
  ad: 'Andorra', ae: 'United Arab Emirates', af: 'Afghanistan', ag: 'Antigua and Barbuda',
  ai: 'Anguilla', al: 'Albania', am: 'Armenia', ao: 'Angola', aq: 'Antarctica', ar: 'Argentina',
  as: 'American Samoa', at: 'Austria', au: 'Australia', aw: 'Aruba', ax: 'Aland Islands',
  az: 'Azerbaijan', ba: 'Bosnia and Herzegovina', bb: 'Barbados', bd: 'Bangladesh', be: 'Belgium',
  bf: 'Burkina Faso', bg: 'Bulgaria', bh: 'Bahrain', bi: 'Burundi', bj: 'Benin', bl: 'Saint Barthelemy',
  bm: 'Bermuda', bn: 'Brunei', bo: 'Bolivia', bq: 'Caribbean Netherlands', br: 'Brazil',
  bs: 'Bahamas', bt: 'Bhutan', bv: 'Bouvet Island', bw: 'Botswana', by: 'Belarus', bz: 'Belize',
  ca: 'Canada', cc: 'Cocos (Keeling) Islands', cd: 'Congo (DRC)', cf: 'Central African Republic',
  cg: 'Congo (Republic)', ch: 'Switzerland', ci: "Cote d'Ivoire", ck: 'Cook Islands', cl: 'Chile',
  cm: 'Cameroon', cn: 'China', co: 'Colombia', cr: 'Costa Rica', cu: 'Cuba', cv: 'Cape Verde',
  cw: 'Curacao', cx: 'Christmas Island', cy: 'Cyprus', cz: 'Czech Republic', de: 'Germany',
  dj: 'Djibouti', dk: 'Denmark', dm: 'Dominica', do: 'Dominican Republic', dz: 'Algeria',
  ec: 'Ecuador', ee: 'Estonia', eg: 'Egypt', eh: 'Western Sahara', er: 'Eritrea', es: 'Spain',
  et: 'Ethiopia', eu: 'European Union', fi: 'Finland', fj: 'Fiji', fk: 'Falkland Islands',
  fm: 'Micronesia', fo: 'Faroe Islands', fr: 'France', ga: 'Gabon', gb: 'United Kingdom',
  'gb-eng': 'England', 'gb-nir': 'Northern Ireland', 'gb-sct': 'Scotland', 'gb-wls': 'Wales',
  gd: 'Grenada', ge: 'Georgia', gf: 'French Guiana', gg: 'Guernsey', gh: 'Ghana', gi: 'Gibraltar',
  gl: 'Greenland', gm: 'Gambia', gn: 'Guinea', gp: 'Guadeloupe', gq: 'Equatorial Guinea',
  gr: 'Greece', gs: 'South Georgia', gt: 'Guatemala', gu: 'Guam', gw: 'Guinea-Bissau', gy: 'Guyana',
  hk: 'Hong Kong', hm: 'Heard and McDonald Islands', hn: 'Honduras', hr: 'Croatia', ht: 'Haiti',
  hu: 'Hungary', id: 'Indonesia', ie: 'Ireland', il: 'Israel', im: 'Isle of Man', in: 'India',
  io: 'British Indian Ocean Territory', iq: 'Iraq', ir: 'Iran', is: 'Iceland', it: 'Italy',
  je: 'Jersey', jm: 'Jamaica', jo: 'Jordan', jp: 'Japan', ke: 'Kenya', kg: 'Kyrgyzstan',
  kh: 'Cambodia', ki: 'Kiribati', km: 'Comoros', kn: 'Saint Kitts and Nevis', kp: 'North Korea',
  kr: 'South Korea', kw: 'Kuwait', ky: 'Cayman Islands', kz: 'Kazakhstan', la: 'Laos',
  lb: 'Lebanon', lc: 'Saint Lucia', li: 'Liechtenstein', lk: 'Sri Lanka', lr: 'Liberia',
  ls: 'Lesotho', lt: 'Lithuania', lu: 'Luxembourg', lv: 'Latvia', ly: 'Libya', ma: 'Morocco',
  mc: 'Monaco', md: 'Moldova', me: 'Montenegro', mf: 'Saint Martin', mg: 'Madagascar',
  mh: 'Marshall Islands', mk: 'North Macedonia', ml: 'Mali', mm: 'Myanmar', mn: 'Mongolia',
  mo: 'Macau', mp: 'Northern Mariana Islands', mq: 'Martinique', mr: 'Mauritania', ms: 'Montserrat',
  mt: 'Malta', mu: 'Mauritius', mv: 'Maldives', mw: 'Malawi', mx: 'Mexico', my: 'Malaysia',
  mz: 'Mozambique', na: 'Namibia', nc: 'New Caledonia', ne: 'Niger', nf: 'Norfolk Island',
  ng: 'Nigeria', ni: 'Nicaragua', nl: 'Netherlands', no: 'Norway', np: 'Nepal', nr: 'Nauru',
  nu: 'Niue', nz: 'New Zealand', om: 'Oman', pa: 'Panama', pe: 'Peru', pf: 'French Polynesia',
  pg: 'Papua New Guinea', ph: 'Philippines', pk: 'Pakistan', pl: 'Poland', pm: 'Saint Pierre and Miquelon',
  pn: 'Pitcairn Islands', pr: 'Puerto Rico', ps: 'Palestine', pt: 'Portugal', pw: 'Palau',
  py: 'Paraguay', qa: 'Qatar', re: 'Reunion', ro: 'Romania', rs: 'Serbia', ru: 'Russia',
  rw: 'Rwanda', sa: 'Saudi Arabia', sb: 'Solomon Islands', sc: 'Seychelles', sd: 'Sudan',
  se: 'Sweden', sg: 'Singapore', sh: 'Saint Helena', si: 'Slovenia', sj: 'Svalbard and Jan Mayen',
  sk: 'Slovakia', sl: 'Sierra Leone', sm: 'San Marino', sn: 'Senegal', so: 'Somalia',
  sr: 'Suriname', ss: 'South Sudan', st: 'Sao Tome and Principe', sv: 'El Salvador', sx: 'Sint Maarten',
  sy: 'Syria', sz: 'Eswatini', tc: 'Turks and Caicos', td: 'Chad', tf: 'French Southern Territories',
  tg: 'Togo', th: 'Thailand', tj: 'Tajikistan', tk: 'Tokelau', tl: 'Timor-Leste', tm: 'Turkmenistan',
  tn: 'Tunisia', to: 'Tonga', tr: 'Turkey', tt: 'Trinidad and Tobago', tv: 'Tuvalu', tw: 'Taiwan',
  tz: 'Tanzania', ua: 'Ukraine', ug: 'Uganda', um: 'US Minor Outlying Islands', us: 'United States',
  uy: 'Uruguay', uz: 'Uzbekistan', va: 'Vatican City', vc: 'Saint Vincent and the Grenadines',
  ve: 'Venezuela', vg: 'British Virgin Islands', vi: 'U.S. Virgin Islands', vn: 'Vietnam',
  vu: 'Vanuatu', wf: 'Wallis and Futuna', ws: 'Samoa', xk: 'Kosovo', ye: 'Yemen', yt: 'Mayotte',
  za: 'South Africa', zm: 'Zambia', zw: 'Zimbabwe'
};

const ENGLISH_DEFAULTS = {
  home: 'Home',
  browse: 'Browse',
  movies: 'Movies',
  series: 'Series',
  watchlist: 'Watchlist',
  vipPlans: 'VIP Plans',
  profile: 'Profile',
  settings: 'Settings',
  adminPanel: 'Admin Panel',
  search: 'Search movies, series, actors...',
  searchPlaceholder: 'Search movies, series, actors...',
  signIn: 'Sign In',
  signUp: 'Sign Up',
  signOut: 'Sign Out',
  subscribe: 'Subscribe Now',
  upgradeVip: 'Upgrade to VIP',
  watchNow: 'Watch Now',
  playTrailer: 'Watch Trailer',
  overview: 'Overview',
  cast: 'Cast and Crew',
  episodes: 'Episodes',
  seasons: 'Seasons',
  moreLikeThis: 'More Like This',
  rating: 'Rating',
  duration: 'Duration',
  genre: 'Genre',
  releaseDate: 'Release Date',
  quality: 'Quality',
  download: 'Download',
  share: 'Share',
  addToWatchlist: 'Add to Watchlist',
  inWatchlist: 'In Watchlist',
  vipBadge: 'VIP ACCESS',
  deleteAccount: 'Delete Account',
  privacyPolicy: 'Privacy Policy',
  termsOfService: 'Terms of Service',
  rateUs: 'Rate Us',
  offlinePayments: 'Offline Payments',
  paymentHistory: 'Payment History',
  statusPending: 'Pending Review',
  statusApproved: 'Approved and Active',
  statusRejected: 'Rejected',
  popular: 'Popular',
  trending: 'Trending Now',
  topRated: 'Top Rated',
  categories: 'Categories',
  noResults: 'No results found',
  language: 'Language',
  selectLanguage: 'Select Language',
  selectPaymentMethod: 'Select Payment Method',
  creditCard: 'Credit or Debit Card',
  payWithCard: 'Pay with Card',
  cancel: 'Cancel',
  submit: 'Submit',
  saveChanges: 'Save Changes',
};

const ARABIC_DEFAULTS = {
  home: 'الرئيسية',
  browse: 'تصفح',
  movies: 'الأفلام',
  series: 'المسلسلات',
  watchlist: 'قائمتي',
  vipPlans: 'خطط VIP',
  profile: 'الملف الشخصي',
  settings: 'الإعدادات',
  adminPanel: 'لوحة التحكم',
  search: 'ابحث عن أفلام، مسلسلات، ممثلين...',
  searchPlaceholder: 'ابحث عن أفلام، مسلسلات، ممثلين...',
  signIn: 'تسجيل الدخول',
  signUp: 'إنشاء حساب',
  signOut: 'تسجيل الخروج',
  subscribe: 'اشترك الآن',
  upgradeVip: 'الترقية إلى VIP',
  watchNow: 'شاهد الآن',
  playTrailer: 'الإعلان التشويقي',
  overview: 'نظرة عامة والقصة',
  cast: 'طاقم العمل والممثلين',
  episodes: 'الحلقات',
  seasons: 'المواسم',
  moreLikeThis: 'أعمال مشابهة',
  rating: 'التقييم',
  duration: 'المدة',
  genre: 'النوع والتصنيف',
  releaseDate: 'تاريخ الإصدار',
  quality: 'الجودة',
  download: 'تحميل',
  share: 'مشاركة',
  addToWatchlist: 'إضافة إلى قائمتي',
  inWatchlist: 'مضاف لقائمتي',
  vipBadge: 'عضوية VIP',
  deleteAccount: 'حذف الحساب',
  privacyPolicy: 'سياسة الخصوصية',
  termsOfService: 'شروط الاستخدام',
  rateUs: 'قيّمنا',
  offlinePayments: 'الدفع المحلي',
  paymentHistory: 'سجل المعاملات',
  statusPending: 'قيد المراجعة',
  statusApproved: 'تمت الموافقة ونشط',
  statusRejected: 'مرفوض',
  popular: 'شائع',
  trending: 'الأكثر رواجاً الآن',
  topRated: 'الأعلى تقييماً',
  categories: 'التصنيفات',
  noResults: 'لم يتم العثور على أي نتائج',
  language: 'اللغة',
  selectLanguage: 'اختر اللغة',
  selectPaymentMethod: 'اختر طريقة الدفع',
  creditCard: 'بطاقة بنكية (Stripe)',
  payWithCard: 'الدفع عبر البطاقة',
  cancel: 'إلغاء',
  submit: 'إرسال',
  saveChanges: 'حفظ التعديلات',
};

const FRENCH_DEFAULTS = {
  home: 'Accueil',
  browse: 'Explorer',
  movies: 'Films',
  series: 'Séries',
  watchlist: 'Ma Liste',
  vipPlans: 'Plans VIP',
  profile: 'Profil',
  settings: 'Paramètres',
  adminPanel: "Panneau d'administration",
  search: 'Rechercher films, séries, acteurs...',
  searchPlaceholder: 'Rechercher films, séries, acteurs...',
  signIn: 'Connexion',
  signUp: "S'inscrire",
  signOut: 'Déconnexion',
  subscribe: "S'abonner maintenant",
  upgradeVip: 'Passer à VIP',
  watchNow: 'Regarder',
  playTrailer: 'Bande-annonce',
  overview: 'Synopsis',
  cast: 'Distribution',
  episodes: 'Épisodes',
  seasons: 'Saisons',
  moreLikeThis: 'Titres similaires',
  rating: 'Note',
  duration: 'Durée',
  genre: 'Genre',
  releaseDate: 'Date de sortie',
  quality: 'Qualité',
  download: 'Télécharger',
  share: 'Partager',
  addToWatchlist: 'Ajouter à ma liste',
  inWatchlist: 'Dans ma liste',
  vipBadge: 'ACCÈS VIP',
  deleteAccount: 'Supprimer le compte',
  privacyPolicy: 'Politique de confidentialité',
  termsOfService: "Conditions d'utilisation",
  rateUs: 'Évaluez-nous',
  offlinePayments: 'Paiements locaux',
  paymentHistory: 'Historique des paiements',
  statusPending: 'En attente',
  statusApproved: 'Approuvé et actif',
  statusRejected: 'Rejeté',
  popular: 'Populaire',
  trending: 'Tendances actuelles',
  topRated: 'Mieux notés',
  categories: 'Catégories',
  noResults: 'Aucun résultat trouvé',
  language: 'Langue',
  selectLanguage: 'Choisir la langue',
  selectPaymentMethod: 'Mode de paiement',
  creditCard: 'Carte bancaire (Stripe)',
  payWithCard: 'Payer par carte',
  cancel: 'Annuler',
  submit: 'Envoyer',
  saveChanges: 'Enregistrer',
};

const SPANISH_DEFAULTS = {
  home: 'Inicio',
  browse: 'Explorar',
  movies: 'Películas',
  series: 'Series',
  watchlist: 'Mi Lista',
  vipPlans: 'Planes VIP',
  profile: 'Perfil',
  settings: 'Ajustes',
  adminPanel: 'Panel de Control',
  search: 'Buscar películas, series, actores...',
  searchPlaceholder: 'Buscar películas, series, actores...',
  signIn: 'Iniciar sesión',
  signUp: 'Registrarse',
  signOut: 'Cerrar sesión',
  subscribe: 'Suscribirme',
  upgradeVip: 'Mejorar a VIP',
  watchNow: 'Ver ahora',
  playTrailer: 'Ver tráiler',
  overview: 'Sinopsis',
  cast: 'Reparto',
  episodes: 'Episodios',
  seasons: 'Temporadas',
  moreLikeThis: 'Títulos similares',
  rating: 'Calificación',
  duration: 'Duración',
  genre: 'Género',
  releaseDate: 'Fecha de estreno',
  quality: 'Calidad',
  download: 'Descargar',
  share: 'Compartir',
  addToWatchlist: 'Añadir a mi lista',
  inWatchlist: 'En mi lista',
  vipBadge: 'ACCESO VIP',
  deleteAccount: 'Eliminar cuenta',
  privacyPolicy: 'Política de privacidad',
  termsOfService: 'Términos de servicio',
  rateUs: 'Califícanos',
  offlinePayments: 'Pagos locales',
  paymentHistory: 'Historial de pagos',
  statusPending: 'Pendiente',
  statusApproved: 'Aprobado y activo',
  statusRejected: 'Rechazado',
  popular: 'Popular',
  trending: 'Tendencias ahora',
  topRated: 'Más valoradas',
  categories: 'Categorías',
  noResults: 'No se encontraron resultados',
  language: 'Idioma',
  selectLanguage: 'Seleccionar idioma',
  selectPaymentMethod: 'Método de pago',
  creditCard: 'Tarjeta de crédito o débito',
  payWithCard: 'Pagar con tarjeta',
  cancel: 'Cancelar',
  submit: 'Enviar',
  saveChanges: 'Guardar cambios',
};

function getDefaultTranslations(code) {
  const c = (code || '').toLowerCase().trim();
  if (c === 'ar') return { ...ENGLISH_DEFAULTS, ...ARABIC_DEFAULTS };
  if (c === 'fr') return { ...ENGLISH_DEFAULTS, ...FRENCH_DEFAULTS };
  if (c === 'es') return { ...ENGLISH_DEFAULTS, ...SPANISH_DEFAULTS };
  return { ...ENGLISH_DEFAULTS };
}

const DEFAULT_SEEDS = [
  { name: 'English', code: 'en', flag: '/uploads/images/flags/us.svg', country: 'United States', direction: 'ltr', isDefault: true, order: 1, translations: ENGLISH_DEFAULTS },
  { name: 'العربية (Arabic)', code: 'ar', flag: '/uploads/images/flags/ma.svg', country: 'Morocco', direction: 'rtl', isDefault: false, order: 2, translations: { ...ENGLISH_DEFAULTS, ...ARABIC_DEFAULTS } },
  { name: 'Français (French)', code: 'fr', flag: '/uploads/images/flags/fr.svg', country: 'France', direction: 'ltr', isDefault: false, order: 3, translations: { ...ENGLISH_DEFAULTS, ...FRENCH_DEFAULTS } },
  { name: 'Español (Spanish)', code: 'es', flag: '/uploads/images/flags/es.svg', country: 'Spain', direction: 'ltr', isDefault: false, order: 4, translations: { ...ENGLISH_DEFAULTS, ...SPANISH_DEFAULTS } },
  { name: 'Deutsch (German)', code: 'de', flag: '/uploads/images/flags/de.svg', country: 'Germany', direction: 'ltr', isDefault: false, order: 5, translations: ENGLISH_DEFAULTS },
  { name: 'Italiano (Italian)', code: 'it', flag: '/uploads/images/flags/it.svg', country: 'Italy', direction: 'ltr', isDefault: false, order: 6, translations: ENGLISH_DEFAULTS },
  { name: 'Português (Portuguese)', code: 'pt', flag: '/uploads/images/flags/br.svg', country: 'Brazil', direction: 'ltr', isDefault: false, order: 7, translations: ENGLISH_DEFAULTS },
  { name: 'Türkçe (Turkish)', code: 'tr', flag: '/uploads/images/flags/tr.svg', country: 'Turkey', direction: 'ltr', isDefault: false, order: 8, translations: ENGLISH_DEFAULTS },
  { name: 'Русский (Russian)', code: 'ru', flag: '/uploads/images/flags/ru.svg', country: 'Russia', direction: 'ltr', isDefault: false, order: 9, translations: ENGLISH_DEFAULTS },
  { name: '日本語 (Japanese)', code: 'ja', flag: '/uploads/images/flags/jp.svg', country: 'Japan', direction: 'ltr', isDefault: false, order: 10, translations: ENGLISH_DEFAULTS },
  { name: '한국어 (Korean)', code: 'ko', flag: '/uploads/images/flags/kr.svg', country: 'South Korea', direction: 'ltr', isDefault: false, order: 11, translations: ENGLISH_DEFAULTS },
  { name: 'हिन्दी (Hindi)', code: 'hi', flag: '/uploads/images/flags/in.svg', country: 'India', direction: 'ltr', isDefault: false, order: 12, translations: ENGLISH_DEFAULTS },
];

async function ensureDefaultLanguages() {
  const count = await Language.countDocuments();
  if (count === 0) {
    console.log('[Languages] Initializing default languages with flags and translations...');
    for (const item of DEFAULT_SEEDS) {
      await Language.create(item);
    }
  } else {
    const existing = await Language.find({});
    for (const lang of existing) {
      if (!lang.translations || Object.keys(lang.translations).length === 0) {
        lang.translations = getDefaultTranslations(lang.code);
        lang.markModified('translations');
        await lang.save();
      }
    }
  }
}

exports.getLanguages = async (req, res) => {
  try {
    await ensureDefaultLanguages();
    const isAdminQuery = req.query.all === 'true' || req.query.admin === 'true';
    const filter = isAdminQuery ? {} : { isActive: true };
    const languages = await Language.find(filter).sort({ order: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: languages.length,
      data: languages,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createLanguage = async (req, res) => {
  try {
    const { name, code, flag, country, direction, isActive, isDefault, order, translations } = req.body;

    if (!name || !code) {
      return res.status(400).json({ success: false, message: 'Please provide language name and code' });
    }

    const cleanCode = code.trim().toLowerCase();

    if (isDefault) {
      await Language.updateMany({}, { isDefault: false });
    }

    const language = await Language.create({
      name: name.trim(),
      code: cleanCode,
      flag: flag || '/uploads/images/flags/us.svg',
      country: country || COUNTRY_NAMES[cleanCode] || '',
      direction: direction === 'rtl' ? 'rtl' : 'ltr',
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      isDefault: Boolean(isDefault),
      order: order !== undefined ? Number(order) : 0,
      translations: translations && Object.keys(translations).length > 0 ? translations : getDefaultTranslations(cleanCode),
    });

    return res.status(201).json({
      success: true,
      message: 'Language created successfully',
      data: language,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateLanguage = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, code, flag, country, direction, isActive, isDefault, order, translations } = req.body;

    const language = await Language.findById(id);
    if (!language) {
      return res.status(404).json({ success: false, message: 'Language not found' });
    }

    if (isDefault) {
      await Language.updateMany({ _id: { $ne: id } }, { isDefault: false });
    }

    if (name !== undefined) language.name = name.trim();
    if (code !== undefined) language.code = code.trim().toLowerCase();
    if (flag !== undefined) language.flag = flag.trim();
    if (country !== undefined) language.country = country.trim();
    if (direction !== undefined) language.direction = direction === 'rtl' ? 'rtl' : 'ltr';
    if (isActive !== undefined) language.isActive = Boolean(isActive);
    if (isDefault !== undefined) language.isDefault = Boolean(isDefault);
    if (order !== undefined) language.order = Number(order);
    if (translations !== undefined) language.translations = translations;

    language.markModified('translations');
    await language.save();

    return res.status(200).json({
      success: true,
      message: 'Language updated successfully',
      data: language,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteLanguage = async (req, res) => {
  try {
    const { id } = req.params;
    const language = await Language.findById(id);
    if (!language) {
      return res.status(404).json({ success: false, message: 'Language not found' });
    }

    if (language.isDefault) {
      return res.status(400).json({ success: false, message: 'Cannot delete default language' });
    }

    await Language.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: 'Language deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAvailableFlags = async (req, res) => {
  try {
    if (!fs.existsSync(flagsDir)) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    const files = fs.readdirSync(flagsDir).filter((f) => f.endsWith('.svg'));
    const flags = files.map((file) => {
      const code = file.replace('.svg', '').toLowerCase();
      return {
        code,
        filename: file,
        url: `/uploads/images/flags/${file}`,
        country: COUNTRY_NAMES[code] || code.toUpperCase(),
      };
    });

    flags.sort((a, b) => a.country.localeCompare(b.country));

    return res.status(200).json({
      success: true,
      count: flags.length,
      data: flags,
      defaultKeywords: ENGLISH_DEFAULTS,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDefaultTranslations = getDefaultTranslations;
exports.ENGLISH_DEFAULTS = ENGLISH_DEFAULTS;
