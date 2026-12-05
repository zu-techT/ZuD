const API_BASE = '/api/v1';

export const PRESET_AVATARS = Array.from({ length: 20 }, (_, i) => `/uploads/images/avatars/avatar-${i + 1}.svg`);

export const getToken = () => localStorage.getItem('dramora_token');
export const setToken = (token) => localStorage.setItem('dramora_token', token);
export const removeToken = () => localStorage.removeItem('dramora_token');

export const getUser = () => {
  const str = localStorage.getItem('dramora_user');
  try {
    return str ? JSON.parse(str) : null;
  } catch (e) {
    return null;
  }
};
export const setUser = (user) => localStorage.setItem('dramora_user', JSON.stringify(user));
export const removeUser = () => localStorage.removeItem('dramora_user');

async function request(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    if (!res.ok) {
      if (res.status === 403) {
        throw new Error('Access forbidden (403). Check admin permissions or WAF rules.');
      }
      if (res.status === 404) {
        throw new Error('API route not found (404). Please check server routing.');
      }
      if (res.status === 502 || res.status === 503) {
        throw new Error('Server temporarily unavailable (502/503). Please restart the Node.js application.');
      }
      throw new Error(`Server error (${res.status}): ${res.statusText || 'Unable to process request'}`);
    }
    try {
      data = JSON.parse(text);
    } catch (_) {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Request failed with status ${res.status}`);
    err.status = res.status;
    err.data = data;
    err.deviceLimitReached = data?.deviceLimitReached;
    err.maxScreens = data?.maxScreens;
    err.activeDevices = data?.activeDevices;
    throw err;
  }
  return data;
}

export function getInitialSettings() {
  if (typeof window !== 'undefined') {
    if (window.__INITIAL_SETTINGS__) return window.__INITIAL_SETTINGS__;
    try {
      const saved = localStorage.getItem('dramora_settings');
      if (saved) return JSON.parse(saved);
    } catch (_) {}
  }
  return null;
}

export function saveCachedSettings(settings) {
  if (typeof window !== 'undefined' && settings) {
    try {
      localStorage.setItem('dramora_settings', JSON.stringify(settings));
    } catch (_) {}
  }
}

export const api = {
  // Auth & Profile
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/auth/me'),
  updateUserProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),
  updateProfile: (arg1, arg2) => (arg2 !== undefined
    ? request(`/profiles/${arg1}`, { method: 'PUT', body: JSON.stringify(arg2) })
    : request('/auth/profile', { method: 'PUT', body: JSON.stringify(arg1) })),
  deleteAccount: () => request('/auth/account', { method: 'DELETE' }),
  getDevices: () => request('/auth/devices'),
  revokeDevice: (deviceId) => request(`/auth/devices/${deviceId}`, { method: 'DELETE' }),
  revokeAllOtherDevices: (data = {}) => request('/auth/devices/logout-others', { method: 'POST', body: JSON.stringify(data) }),
  getAuthProviders: () => request('/auth/providers'),
  socialLogin: (data) => request('/auth/social', { method: 'POST', body: JSON.stringify(data) }),
  phoneLogin: (data) => request('/auth/phone', { method: 'POST', body: JSON.stringify(data) }),
  getOAuthUrl: (provider) => request(`/auth/${provider}/url`),
  forgotPassword: (data) => request('/auth/forgotpassword', { method: 'POST', body: JSON.stringify(data) }),
  resetPassword: (token, data) => request(`/auth/resetpassword/${token}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Movies
  getMovies: (params = '') => request(`/movies${params ? '?' + params : ''}`),
  getFeaturedMovies: () => request('/movies/featured'),
  getTrendingMovies: () => request('/movies/trending'),
  getMovie: (id) => request(`/movies/${id}`),
  createMovie: (data) => request('/movies', { method: 'POST', body: JSON.stringify(data) }),
  updateMovie: (id, data) => request(`/movies/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMovie: (id) => request(`/movies/${id}`, { method: 'DELETE' }),
  trackMovieView: (id) => request(`/movies/${id}/view`, { method: 'POST' }),
  recordMovieView: (id) => request(`/movies/${id}/view`, { method: 'POST' }),

  // Profiles
  getProfiles: () => request('/profiles'),
  createProfile: (data) => request('/profiles', { method: 'POST', body: JSON.stringify(data) }),
  updateSubProfile: (id, data) => request(`/profiles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProfile: (id) => request(`/profiles/${id}`, { method: 'DELETE' }),
  verifyProfilePin: (profileId, pin) => request(`/profiles/${profileId}/verify-pin`, { method: 'POST', body: JSON.stringify({ pin }) }),
  getWatchProgressAPI: (profileId) => request(`/profiles/${profileId}/progress`),
  saveWatchProgressAPI: (profileId, data) => request(`/profiles/${profileId}/progress`, { method: 'POST', body: JSON.stringify(data) }),
  removeWatchProgressAPI: (profileId, mediaId) => request(`/profiles/${profileId}/progress/${mediaId}`, { method: 'DELETE' }),

  // Series
  getSeries: (params = '') => request(`/series${params ? '?' + params : ''}`),
  getFeaturedSeries: () => request('/series/featured'),
  getSeriesById: (id) => request(`/series/${id}`),
  getSeriesEpisode: (id) => request(`/series/episodes/${id}`),
  trackSeriesView: (id) => request(`/series/${id}/view`, { method: 'POST' }),
  createSeries: (data) => request('/series', { method: 'POST', body: JSON.stringify(data) }),
  updateSeries: (id, data) => request(`/series/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSeries: (id) => request(`/series/${id}`, { method: 'DELETE' }),
  addSeason: (seriesId, data) => request(`/series/${seriesId}/seasons`, { method: 'POST', body: JSON.stringify(data) }),
  addEpisode: (seriesId, seasonId, data) => request(`/series/${seriesId}/seasons/${seasonId}/episodes`, { method: 'POST', body: JSON.stringify(data) }),
  updateEpisode: (id, data) => request(`/series/episodes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEpisode: (id) => request(`/series/episodes/${id}`, { method: 'DELETE' }),

  // Short Dramas
  getShortDramas: (params = '') => request(`/short-dramas${params ? (params.startsWith('?') ? params : '?' + params) : ''}`),
  getShortDramaById: (id) => request(`/short-dramas/${id}`),
  createShortDrama: (data) => request('/short-dramas', { method: 'POST', body: JSON.stringify(data) }),
  updateShortDrama: (id, data) => request(`/short-dramas/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteShortDrama: (id) => request(`/short-dramas/${id}`, { method: 'DELETE' }),
  addShortDramaEpisode: (id, data) => request(`/short-dramas/${id}/episodes`, { method: 'POST', body: JSON.stringify(data) }),
  updateShortDramaEpisode: (id, episodeId, data) => request(`/short-dramas/${id}/episodes/${episodeId}`, { method: 'PUT', body: JSON.stringify(data) }),
  reorderShortDramaEpisodes: (id, episodeIds) => request(`/short-dramas/${id}/episodes/reorder`, { method: 'PUT', body: JSON.stringify({ episodeIds }) }),
  deleteShortDramaEpisode: (id, episodeId) => request(`/short-dramas/${id}/episodes/${episodeId}`, { method: 'DELETE' }),
  trackShortDramaView: (id, episodeId) => request(`/short-dramas/${id}/view${episodeId ? '?episodeId=' + episodeId : ''}`, { method: 'POST' }),
  likeShortDramaEpisode: (id, episodeId, increment = true) => request(`/short-dramas/${id}/episodes/${episodeId}/like`, { method: 'POST', body: JSON.stringify({ increment }) }),

  // Genres
  getGenres: (params = '') => request(`/genres${params ? (params.startsWith('?') ? params : '?' + params) : ''}`),
  createGenre: (data) => request('/genres', { method: 'POST', body: JSON.stringify(data) }),
  updateGenre: (id, data) => request(`/genres/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteGenre: (id) => request(`/genres/${id}`, { method: 'DELETE' }),

  // Settings & Ads
  getSettings: async () => {
    const res = await request('/settings');
    if (res.data) {
      try {
        localStorage.setItem('dramora_settings', JSON.stringify(res.data));
      } catch (e) {}
    }
    return res;
  },
  updateSettings: async (data) => {
    const res = await request('/settings', { method: 'PUT', body: JSON.stringify(data) });
    if (res.data) {
      try {
        localStorage.setItem('dramora_settings', JSON.stringify(res.data));
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('settings_updated', { detail: res.data }));
        }
      } catch (e) {}
    }
    return res;
  },
  sendTestEmail: (data) => request('/settings/test-email', { method: 'POST', body: JSON.stringify(data) }),
  testStorage: (data) => request('/settings/test-storage', { method: 'POST', body: JSON.stringify(data) }),
  getMobileConfig: () => request('/settings/mobile-config'),
  generateApiKey: () => request('/settings/generate-key', { method: 'POST' }),

  // Reviews
  getReviews: (params = '') => request(`/reviews${params ? '?' + params : ''}`),
  addReview: (data) => request('/reviews', { method: 'POST', body: JSON.stringify(data) }),
  deleteReview: (id) => request(`/reviews/${id}`, { method: 'DELETE' }),

  purgeCache: () => request('/admin/purge-cache', { method: 'POST' }),

  // Subscriptions & Plans
  getPlans: () => request('/subscriptions/plans'),
  updateFreePlanConfig: (data) => request('/subscriptions/admin/free-plan', { method: 'PUT', body: JSON.stringify(data) }),
  createPlan: (data) => request('/subscriptions/admin/plans', { method: 'POST', body: JSON.stringify(data) }),
  updatePlan: (id, data) => request(`/subscriptions/admin/plans/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePlan: (id) => request(`/subscriptions/admin/plans/${id}`, { method: 'DELETE' }),
  subscribe: (planId, paymentMethod = 'stripe') => request('/subscriptions/subscribe', { method: 'POST', body: JSON.stringify({ planId, paymentMethod }) }),
  verifySession: (sessionId) => request(`/subscriptions/verify-session/${sessionId}`),
  getMySubscription: () => request('/subscriptions/me'),
  submitOfflinePayment: (data) => request('/subscriptions/offline-payment', { method: 'POST', body: JSON.stringify(data) }),
  getMyOfflinePayments: () => request('/subscriptions/my-offline-payments'),
  getAllSubscriptions: () => request('/subscriptions/admin/all'),
  getAdminOfflinePayments: () => request('/subscriptions/admin/offline-payments'),
  approveOfflinePayment: (id) => request(`/subscriptions/admin/offline-payments/${id}/approve`, { method: 'PUT' }),
  rejectOfflinePayment: (id, reason) => request(`/subscriptions/admin/offline-payments/${id}/reject`, { method: 'PUT', body: JSON.stringify({ reason }) }),

  // Push Notifications
  sendBroadcastPush: (data) => request('/admin/send-push', { method: 'POST', body: JSON.stringify(data) }),

  // Watchlist
  getWatchlist: () => request('/watchlist'),
  addToWatchlist: (data) => request('/watchlist', { method: 'POST', body: JSON.stringify(data) }),
  removeFromWatchlist: (id) => request(`/watchlist/${id}`, { method: 'DELETE' }),
  checkInWatchlist: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/watchlist/check?${qs}`);
  },

  // File Upload with Progress Tracking
  uploadFile: (fileOrFormData, folder = '', name = '', onProgress) => {
    return new Promise((resolve, reject) => {
      const token = getToken();
      const queryParams = new URLSearchParams();
      let formData;
      if (fileOrFormData instanceof FormData) {
        formData = fileOrFormData;
      } else {
        formData = new FormData();
        formData.append('file', fileOrFormData);
      }
      if (folder && !formData.has('folder')) {
        formData.append('folder', folder);
      }
      if (folder) queryParams.append('folder', folder);
      if (name) queryParams.append('name', name);
      const qs = queryParams.toString() ? `?${queryParams.toString()}` : '';

      const xhr = new XMLHttpRequest();
      
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const percent = Math.round((event.loaded / event.total) * 100);
          onProgress(percent);
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data && data.data && data.data.url && !data.url) {
              data.url = data.data.url;
            }
            resolve(data);
          } catch (e) {
            reject(new Error('Invalid JSON response'));
          }
        } else {
          try {
            const data = JSON.parse(xhr.responseText);
            reject(new Error(data.message || `Upload failed with status ${xhr.status}`));
          } catch (e) {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => reject(new Error('Network error during file upload.'));
      xhr.onabort = () => reject(new Error('Upload cancelled.'));

      xhr.open('POST', `${API_BASE}/upload${qs}`, true);
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(formData);
    });
  },

  // Languages & Flags
  getLanguages: (admin = false) => request(`/languages${admin ? '?admin=true' : ''}`),
  getAvailableFlags: () => request('/languages/available-flags'),
  createLanguage: (data) => request('/languages', { method: 'POST', body: JSON.stringify(data) }),
  updateLanguage: (id, data) => request(`/languages/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteLanguage: (id) => request(`/languages/${id}`, { method: 'DELETE' }),

  // Admin
  getStats: () => request('/admin/stats'),
  getUsers: (params = '') => request(`/admin/users${params ? '?' + params : ''}`),
  createUser: (data) => request('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id, data) => request(`/admin/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateUserRole: (id, role) => request(`/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) }),
  toggleUserStatus: (id) => request(`/admin/users/${id}/status`, { method: 'PUT' }),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  getActors: () => request('/admin/actors'),
  deleteActor: (actorName) => request('/admin/actors/delete', { method: 'POST', body: JSON.stringify({ actorName }) }),

  // Generic REST Client Adapter
  client: {
    get: async (url, opts = {}) => {
      const data = await request(url, opts);
      return { data };
    },
    post: async (url, body = {}, opts = {}) => {
      const data = await request(url, { method: 'POST', body: JSON.stringify(body), ...opts });
      return { data };
    },
    put: async (url, body = {}, opts = {}) => {
      const data = await request(url, { method: 'PUT', body: JSON.stringify(body), ...opts });
      return { data };
    },
    delete: async (url, opts = {}) => {
      const data = await request(url, { method: 'DELETE', ...opts });
      return { data };
    },
  },
  getInstallStatus: () => request('/install/status'),
};
