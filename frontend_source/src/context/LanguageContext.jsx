import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const { user } = useAuth();
  const [languages, setLanguages] = useState([]);
  const [currentLang, setCurrentLang] = useState(() => {
    return localStorage.getItem('dramora_lang') || 'en';
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLanguages();
  }, []);

  // Sync with user's preferred language if set on login
  useEffect(() => {
    if (user?.preferredLanguage && user.preferredLanguage !== currentLang) {
      changeLanguage(user.preferredLanguage, false);
    }
  }, [user]);

  const loadLanguages = async () => {
    try {
      const res = await api.getLanguages();
      if (res.data && res.data.length > 0) {
        setLanguages(res.data);
        // If current language is not in available languages, pick default
        const savedCode = localStorage.getItem('dramora_lang');
        const match = res.data.find((l) => l.code === savedCode);
        if (!match) {
          const defaultLang = res.data.find((l) => l.isDefault) || res.data[0];
          if (defaultLang) {
            changeLanguage(defaultLang.code, false);
          }
        } else {
          applyDirection(match.direction, match.code);
        }
      }
    } catch (err) {
      console.warn('Failed to load languages in context:', err);
    } finally {
      setLoading(false);
    }
  };

  const applyDirection = (dir, code) => {
    const isRtl = dir === 'rtl';
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.lang = code || 'en';
    if (isRtl) {
      document.documentElement.classList.add('rtl');
    } else {
      document.documentElement.classList.remove('rtl');
    }
  };

  const changeLanguage = async (code, persistToProfile = true) => {
    setCurrentLang(code);
    localStorage.setItem('dramora_lang', code);

    const langObj = languages.find((l) => l.code === code);
    if (langObj) {
      applyDirection(langObj.direction, langObj.code);
    }

    if (persistToProfile && user) {
      try {
        await api.updateProfile({ preferredLanguage: code });
      } catch (_) {}
    }
  };

  const activeLanguage = languages.find((l) => l.code === currentLang) || languages[0] || null;

  /**
   * Translate key with optional fallback text
   */
  const t = (key, fallback = '') => {
    if (!key) return '';
    if (activeLanguage?.translations && activeLanguage.translations[key]) {
      return activeLanguage.translations[key];
    }
    return fallback || key;
  };

  return (
    <LanguageContext.Provider
      value={{
        languages,
        currentLang,
        activeLanguage,
        direction: activeLanguage?.direction || 'ltr',
        isRtl: activeLanguage?.direction === 'rtl',
        setLanguage: changeLanguage,
        t,
        loading,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useTranslation = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      t: (k, fallback) => fallback || k,
      currentLang: 'en',
      activeLanguage: null,
      direction: 'ltr',
      isRtl: false,
      setLanguage: () => {},
      languages: [],
      loading: false,
    };
  }
  return context;
};
