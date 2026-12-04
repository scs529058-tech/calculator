import React, { createContext, useContext, useState, useEffect } from 'react';
import { ThemeId, ThemeConfig, THEME_CONFIGS } from '../types/theme';
import { saveUserProfile } from '../lib/firebase';
import { User as FirebaseUser } from 'firebase/auth';

interface ThemeContextType {
  themeId: ThemeId;
  theme: ThemeConfig;
  setThemeId: (id: ThemeId) => void;
  toggleMode: () => void;
  isLight: boolean;
  availableThemes: ThemeConfig[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'genmath_theme_preference';
const LAST_DARK_KEY = 'genmath_last_dark_theme';
const LAST_LIGHT_KEY = 'genmath_last_light_theme';
const LEGACY_STORAGE_KEY = 'novacalc_theme_preference';

interface ThemeProviderProps {
  children: React.ReactNode;
  currentUser?: FirebaseUser | null;
  userProfileTheme?: string;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  children,
  currentUser,
  userProfileTheme,
}) => {
  const [themeId, setThemeIdState] = useState<ThemeId>(() => {
    // 1. First check userProfileTheme if passed
    if (userProfileTheme && userProfileTheme in THEME_CONFIGS) {
      return userProfileTheme as ThemeId;
    }
    // 2. Check localStorage
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (stored && stored in THEME_CONFIGS) {
        return stored as ThemeId;
      }
    } catch {
      // ignore
    }
    // 3. Default
    return 'deep-space';
  });

  const currentTheme = THEME_CONFIGS[themeId] || THEME_CONFIGS['deep-space'];
  const isLight = currentTheme.mode === 'light';

  // Sync with profile if profile loads a saved theme
  useEffect(() => {
    if (userProfileTheme && userProfileTheme in THEME_CONFIGS && userProfileTheme !== themeId) {
      setThemeIdState(userProfileTheme as ThemeId);
    }
  }, [userProfileTheme, themeId]);

  // Apply data-theme attribute on document root and html element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeId);
    document.body.className = `theme-${themeId}`;
    if (isLight) {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, themeId);
      if (isLight) {
        localStorage.setItem(LAST_LIGHT_KEY, themeId);
      } else {
        localStorage.setItem(LAST_DARK_KEY, themeId);
      }
    } catch {
      // ignore
    }
  }, [themeId, isLight]);

  const setThemeId = (newId: ThemeId) => {
    setThemeIdState(newId);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, newId);
      const isNewLight = THEME_CONFIGS[newId]?.mode === 'light';
      if (isNewLight) {
        localStorage.setItem(LAST_LIGHT_KEY, newId);
      } else {
        localStorage.setItem(LAST_DARK_KEY, newId);
      }
    } catch {
      // ignore
    }
    // Save to Firestore profile if user is logged in
    if (currentUser?.uid) {
      saveUserProfile(currentUser.uid, { theme: newId }).catch((err) => {
        console.warn('Could not sync theme to Firebase:', err);
      });
    }
  };

  const toggleMode = () => {
    if (isLight) {
      // Switch to last preferred dark theme
      const lastDark = (localStorage.getItem(LAST_DARK_KEY) as ThemeId) || 'deep-space';
      setThemeId(lastDark in THEME_CONFIGS && THEME_CONFIGS[lastDark].mode === 'dark' ? lastDark : 'deep-space');
    } else {
      // Switch to last preferred light theme
      const lastLight = (localStorage.getItem(LAST_LIGHT_KEY) as ThemeId) || 'light-clarity';
      setThemeId(lastLight in THEME_CONFIGS && THEME_CONFIGS[lastLight].mode === 'light' ? lastLight : 'light-clarity');
    }
  };

  // Distinct theme list (omit 'light' alias since 'light-clarity' is the same)
  const availableThemes = Object.values(THEME_CONFIGS).filter(t => t.id !== 'light');

  return (
    <ThemeContext.Provider
      value={{
        themeId,
        theme: currentTheme,
        setThemeId,
        toggleMode,
        isLight,
        availableThemes,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    const defaultTheme = THEME_CONFIGS['deep-space'];
    return {
      themeId: 'deep-space',
      theme: defaultTheme,
      setThemeId: () => {},
      toggleMode: () => {},
      isLight: false,
      availableThemes: Object.values(THEME_CONFIGS).filter(t => t.id !== 'light'),
    };
  }
  return ctx;
};
