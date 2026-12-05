import { api } from '../services/api';

const STORAGE_KEY = 'dramora_continue_watching';

export function getContinueWatching() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse continue watching data', e);
    return [];
  }
}

export function setContinueWatching(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Failed to save continue watching data', e);
  }
}

export async function syncWatchProgressFromBackend(profileIdParam = null) {
  try {
    let profileId = profileIdParam;
    if (!profileId) {
      const profileStr = localStorage.getItem('dramora_active_profile');
      if (!profileStr) return;
      profileId = JSON.parse(profileStr)?._id;
    }
    if (!profileId) return;

    const res = await api.getWatchProgressAPI(profileId);
    if (res && res.data) {
      const items = res.data.map(item => ({
        id: item.mediaId,
        _id: item.mediaId,
        title: item.title,
        posterUrl: item.poster,
        backdropUrl: item.poster,
        type: item.mediaType.toLowerCase(),
        currentTime: item.progress,
        duration: item.duration,
        progressPercent: item.duration > 0 ? Math.round((item.progress / item.duration) * 100) : 0,
        minutesLeft: item.duration > 0 ? Math.max(1, Math.round((item.duration - item.progress) / 60)) : 0,
        episodeInfo: item.episodeInfo || null,
        updatedAt: item.lastWatched
      }));
      items.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      setContinueWatching(items.slice(0, 12));
    }
  } catch (e) {
    console.error('Failed to sync watch progress from backend', e);
  }
}

export function getWatchProgress(id) {
  if (!id) return 0;
  const items = getContinueWatching();
  const found = items.find((i) => i.id === id || i._id === id);
  return found ? found.currentTime : 0;
}

export function saveWatchProgress({
  id,
  title,
  posterUrl,
  backdropUrl,
  type = 'movie',
  currentTime = 0,
  duration = 0,
  videoUrl,
  episodeInfo
}) {
  if (!id || !title || duration <= 0) return;
  if (currentTime < 10) return;
  if (currentTime > duration - 30 || (currentTime / duration) > 0.95) {
    removeWatchProgress(id);
    return;
  }

  try {
    let items = getContinueWatching();
    items = items.filter((i) => i.id !== id && i._id !== id);

    const progressPercent = Math.round((currentTime / duration) * 100);
    const minutesLeft = Math.max(1, Math.round((duration - currentTime) / 60));

    const newItem = {
      id,
      title,
      posterUrl,
      backdropUrl: backdropUrl || posterUrl,
      type,
      currentTime,
      duration,
      progressPercent,
      minutesLeft,
      videoUrl,
      episodeInfo: episodeInfo || null,
      updatedAt: Date.now()
    };

    items.unshift(newItem);
    setContinueWatching(items.slice(0, 12));

    const profileStr = localStorage.getItem('dramora_active_profile');
    if (profileStr) {
      const profile = JSON.parse(profileStr);
      if (profile && profile._id) {
        api.saveWatchProgressAPI(profile._id, {
          mediaId: id,
          mediaType: type.charAt(0).toUpperCase() + type.slice(1),
          progress: currentTime,
          duration,
          poster: posterUrl || backdropUrl,
          title,
          episodeInfo
        }).catch(e => console.error('Failed to save to backend', e));
      }
    }
  } catch (e) {
    console.error('Failed to save continue watching', e);
  }
}

export function removeWatchProgress(id) {
  if (!id) return;
  try {
    let items = getContinueWatching();
    items = items.filter((i) => i.id !== id && i._id !== id);
    setContinueWatching(items);

    const profileStr = localStorage.getItem('dramora_active_profile');
    if (profileStr) {
      const profile = JSON.parse(profileStr);
      if (profile && profile._id) {
        api.removeWatchProgressAPI(profile._id, id).catch(e => console.error('Failed to remove from backend', e));
      }
    }
  } catch (e) {
    console.error('Failed to remove continue watching item', e);
  }
}

