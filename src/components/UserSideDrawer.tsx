import React, { useState, useEffect } from 'react';
import { HistoryItem } from '../types/math';
import {
  UserProfile,
  signInWithGoogle,
  signInAsGuest,
  signOutUser,
  saveUserProfile,
} from '../lib/firebase';
import { User as FirebaseUser } from 'firebase/auth';
import { useTheme } from '../context/ThemeContext';
import { ThemeId, THEME_CONFIGS } from '../types/theme';
import { MathView } from './MathView';
import { CopyLatexButton } from './CopyLatexButton';
import {
  X,
  User,
  LogIn,
  LogOut,
  Clock,
  Palette,
  Check,
  Trash2,
  ArrowDownLeft,
  Search,
  Sparkles,
  CloudCheck,
  Mail,
  Award,
  ChevronRight,
  Sliders,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';

const MATH_LEVELS = [
  'JEE Main & Advanced Aspirant',
  'High School (Calculus & Algebra)',
  'Undergraduate STEM / Engineering',
  'Pure Mathematics & Physics',
  'Competitive Programming / Olympiad',
  'General Science & Computing',
];

interface UserSideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  onProfileUpdated: (profile: UserProfile) => void;
  onUserLoggedOut: () => void;
  history: HistoryItem[];
  onSelectHistoryItem: (item: HistoryItem) => void;
  onClearHistory: () => void;
  onDeleteHistoryItem: (id: string) => void;
  initialTab?: 'account' | 'history' | 'theme';
}

export const UserSideDrawer: React.FC<UserSideDrawerProps> = ({
  isOpen,
  onClose,
  currentUser,
  userProfile,
  onProfileUpdated,
  onUserLoggedOut,
  history,
  onSelectHistoryItem,
  onClearHistory,
  onDeleteHistoryItem,
  initialTab = 'account',
}) => {
  const [activeTab, setActiveTab] = useState<'account' | 'history' | 'theme'>(initialTab);
  const { themeId, setThemeId, availableThemes, isLight } = useTheme();

  // Profile Form State
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [mathGoal, setMathGoal] = useState<string>(MATH_LEVELS[0]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // History Search State
  const [historySearch, setHistorySearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [themeToast, setThemeToast] = useState<string | null>(null);
  const [themeModeFilter, setThemeModeFilter] = useState<'all' | 'light' | 'dark'>('all');

  // Sync profile fields
  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || currentUser?.displayName || '');
      setAge(userProfile.age ? String(userProfile.age) : '');
      setMathGoal(userProfile.mathGoal || MATH_LEVELS[0]);
    } else if (currentUser) {
      setName(currentUser.displayName || '');
      setAge('');
      setMathGoal(MATH_LEVELS[0]);
    } else {
      setName('');
      setAge('');
      setMathGoal(MATH_LEVELS[0]);
    }
  }, [userProfile, currentUser, isOpen]);

  // Sync initial tab when drawer opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Google Login Handler
  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
      // Auth state listener in App.tsx updates user
    } catch (err: any) {
      console.error('Google sign-in error:', err);
      // If popup was blocked or failed, give clear feedback
      setAuthError(err?.message || 'Sign in popup was closed or blocked. You can also continue as guest.');
    } finally {
      setSigningIn(false);
    }
  };

  // Guest Login Handler
  const handleGuestSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInAsGuest();
    } catch (err: any) {
      setAuthError(err?.message || 'Could not initialize guest session.');
    } finally {
      setSigningIn(false);
    }
  };

  // Sign Out Handler
  const handleSignOut = async () => {
    try {
      await signOutUser();
      onUserLoggedOut();
    } catch (err: any) {
      setAuthError(err?.message || 'Failed to sign out.');
    }
  };

  // Save Profile Handler
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setAuthError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setAuthError('Please enter a display name.');
      return;
    }

    const parsedAge = age.trim() ? parseInt(age, 10) : null;
    if (parsedAge !== null && (isNaN(parsedAge) || parsedAge < 5 || parsedAge > 120)) {
      setAuthError('Please enter a valid age between 5 and 120.');
      return;
    }

    try {
      setSavingProfile(true);
      const updated: UserProfile = {
        uid: currentUser.uid,
        email: currentUser.email || '',
        name: trimmedName,
        age: parsedAge,
        photoURL: currentUser.photoURL || undefined,
        mathGoal,
        updatedAt: new Date().toISOString(),
      };

      await saveUserProfile(currentUser.uid, updated);
      onProfileUpdated(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err: any) {
      console.error('Failed to save profile:', err);
      setAuthError(err?.message || 'Failed to save profile changes.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Theme switch handler
  const handleSelectTheme = (id: ThemeId) => {
    setThemeId(id);
    const chosen = THEME_CONFIGS[id];
    setThemeToast(`Applied "${chosen.name}"`);
    setTimeout(() => setThemeToast(null), 2000);
  };

  // Filter history
  const filteredHistory = history.filter(
    item =>
      item.expression.toLowerCase().includes(historySearch.toLowerCase()) ||
      item.result.toLowerCase().includes(historySearch.toLowerCase()) ||
      item.category.toLowerCase().includes(historySearch.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      {/* Backdrop click to dismiss */}
      <div className="flex-1" onClick={onClose} />

      {/* Side Tab Drawer */}
      <div
        id="user-side-drawer-panel"
        className={`relative flex h-full w-full max-w-md flex-col border-l shadow-2xl animate-in slide-in-from-right duration-250 select-none overflow-hidden ${
          isLight ? 'border-slate-200 bg-white text-slate-800' : 'border-slate-800 bg-slate-950 text-slate-100'
        }`}
      >
        {/* Header with Title and Close Button */}
        <div className={`flex items-center justify-between border-b px-5 py-3.5 shrink-0 ${
          isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800/80 bg-slate-900/60'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
              isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400'
            }`}>
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className={`text-sm font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>Account & Workspace</h2>
              <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Profile, History & Theme Preferences</p>
            </div>
          </div>

          <button
            id="close-user-drawer-btn"
            onClick={onClose}
            className={`rounded-lg p-1.5 transition ${
              isLight ? 'text-slate-400 hover:bg-slate-200 hover:text-slate-800' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
            title="Close side tab (Esc)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Identity Banner (Prominently shows User Name, Email, Login/Logout) */}
        <div className={`border-b p-4 shrink-0 ${
          isLight ? 'border-slate-200 bg-slate-50/70' : 'border-slate-800/80 bg-slate-900/40'
        }`}>
          {currentUser ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={userProfile?.name || currentUser.displayName || 'User'}
                    className="h-11 w-11 rounded-xl object-cover border border-cyan-500/40 shadow-xs shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 font-bold text-base text-white shadow-xs shrink-0">
                    {((userProfile?.name || currentUser.displayName || 'U')[0] || 'U').toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-sm font-bold truncate max-w-[170px] ${isLight ? 'text-slate-900' : 'text-white'}`}>
                      {userProfile?.name || currentUser.displayName || 'GenMath Scholar'}
                    </span>
                    <span className={`flex items-center gap-1 rounded-md border px-1.5 py-0.2 text-[10px] font-semibold ${
                      isLight ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                    }`}>
                      <CloudCheck className="h-2.5 w-2.5" />
                      Synced
                    </span>
                  </div>
                  <p className={`text-xs truncate max-w-[190px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    {currentUser.email || 'Cloud Account'}
                  </p>
                  {userProfile?.mathGoal && (
                    <span className={`text-[10px] font-mono block truncate max-w-[190px] ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}>
                      {userProfile.mathGoal}
                    </span>
                  )}
                </div>
              </div>

              {/* Logout Button */}
              <button
                id="drawer-logout-btn"
                onClick={handleSignOut}
                className="flex items-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20 hover:border-rose-500/40 active:scale-95 transition shrink-0"
                title="Sign out of GenMath Cloud"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                    isLight ? 'bg-slate-100 border-slate-200 text-slate-500' : 'bg-slate-800 border-slate-700 text-slate-400'
                  }`}>
                    <User className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>Guest User</h3>
                    <p className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Sign in to sync your calculations</p>
                  </div>
                </div>

                <button
                  id="drawer-google-login-btn"
                  onClick={handleGoogleSignIn}
                  disabled={signingIn}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white shadow-md active:scale-95 transition disabled:opacity-50 shrink-0 ${
                    isLight ? 'bg-blue-600 hover:bg-blue-500 shadow-blue-600/20' : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/30'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{signingIn ? 'Connecting...' : 'Sign In'}</span>
                </button>
              </div>
            </div>
          )}

          {authError && (
            <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-950/30 p-2.5 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}
        </div>

        {/* Segmented Tab Bar */}
        <div className={`flex border-b p-1.5 shrink-0 gap-1 ${
          isLight ? 'border-slate-200 bg-slate-100/70' : 'border-slate-800 bg-slate-900/30'
        }`}>
          <button
            id="side-tab-account-btn"
            onClick={() => setActiveTab('account')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'account'
                ? isLight ? 'bg-white text-blue-700 shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Profile</span>
          </button>

          <button
            id="side-tab-history-btn"
            onClick={() => setActiveTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition relative ${
              activeTab === 'history'
                ? isLight ? 'bg-white text-blue-700 shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>History</span>
            {history.length > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                isLight
                  ? activeTab === 'history' ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-700'
                  : activeTab === 'history' ? 'bg-indigo-900 text-indigo-100' : 'bg-slate-800 text-slate-300'
              }`}>
                {history.length}
              </span>
            )}
          </button>

          <button
            id="side-tab-theme-btn"
            onClick={() => setActiveTab('theme')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              activeTab === 'theme'
                ? isLight ? 'bg-white text-blue-700 shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                : isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-white/50' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Themes</span>
          </button>
        </div>

        {/* Drawer Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: PROFILE & ACCOUNT */}
          {activeTab === 'account' && (
            <div className="space-y-5 select-text">
              {currentUser ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Award className="h-3.5 w-3.5 text-cyan-400" />
                      <span>Scholar Details</span>
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Personalize your identity across math solution proofs and cloud history.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Isaac Newton"
                      required
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Age <span className="text-slate-500 font-normal">(optional)</span>
                    </label>
                    <input
                      type="number"
                      value={age}
                      onChange={e => setAge(e.target.value)}
                      placeholder="e.g. 18"
                      min={5}
                      max={120}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Academic Focus / Math Goal
                    </label>
                    <select
                      value={mathGoal}
                      onChange={e => setMathGoal(e.target.value)}
                      className="w-full rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2.5 text-xs text-white focus:border-cyan-500 focus:outline-hidden"
                    >
                      {MATH_LEVELS.map((lvl, idx) => (
                        <option key={idx} value={lvl} className="bg-slate-900 text-white">
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-600/30 active:scale-98 transition disabled:opacity-50"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                  </button>

                  {saveSuccess && (
                    <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-2 text-xs font-semibold text-emerald-400">
                      <Check className="h-4 w-4" />
                      <span>Profile updated successfully!</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-800/80 space-y-2 text-[11px] text-slate-400">
                    <div className="flex justify-between py-1">
                      <span>Cloud Storage:</span>
                      <span className="text-emerald-400 font-mono">Firestore Connected</span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span>Saved Calculations:</span>
                      <span className="text-slate-200 font-mono">{history.length} items</span>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="space-y-4 text-center py-4">
                  <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
                    isLight ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                  }`}>
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <div className="space-y-1">
                    <h3 className={`text-base font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>Sign In to GenMath Cloud</h3>
                    <p className={`text-xs max-w-xs mx-auto ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      Sign in with your Google account to automatically preserve your calculation history, custom themes, and math solver notes across devices.
                    </p>
                  </div>

                  <div className="space-y-2 pt-2">
                    <button
                      id="drawer-google-main-btn"
                      onClick={handleGoogleSignIn}
                      disabled={signingIn}
                      className={`w-full flex items-center justify-center gap-3 rounded-xl border py-3 text-xs font-bold shadow-md active:scale-98 transition disabled:opacity-50 ${
                        isLight
                          ? 'border-slate-300 bg-white text-slate-800 hover:border-blue-400 hover:bg-slate-50'
                          : 'border-slate-700 bg-slate-900 text-white hover:border-cyan-500/50 hover:bg-slate-800'
                      }`}
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      <span>{signingIn ? 'Opening Google Sign-In...' : 'Continue with Google'}</span>
                    </button>

                    <button
                      onClick={handleGuestSignIn}
                      disabled={signingIn}
                      className={`w-full rounded-xl border py-2.5 text-xs font-semibold transition ${
                        isLight
                          ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      Continue as Guest (Local Storage Only)
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: HISTORY */}
          {activeTab === 'history' && (
            <div className="space-y-3">
              {/* Search & Clear Bar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-500" />
                  <input
                    type="text"
                    value={historySearch}
                    onChange={e => setHistorySearch(e.target.value)}
                    placeholder="Search expressions, answers..."
                    className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-hidden"
                  />
                  {historySearch && (
                    <button
                      onClick={() => setHistorySearch('')}
                      className="absolute right-2.5 top-2 text-slate-500 hover:text-slate-300"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {history.length > 0 && (
                  <button
                    onClick={onClearHistory}
                    className="flex items-center gap-1 rounded-xl border border-rose-500/20 bg-rose-500/10 px-2.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition shrink-0"
                    title="Clear all calculation history"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Clear</span>
                  </button>
                )}
              </div>

              {/* History Items List */}
              {filteredHistory.length === 0 ? (
                <div className="text-center py-10 space-y-2 border border-dashed border-slate-800 rounded-2xl p-6">
                  <Clock className="mx-auto h-8 w-8 text-slate-600" />
                  <p className="text-xs text-slate-400 font-medium">
                    {historySearch ? 'No matching calculations found.' : 'No calculation history yet.'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Calculations from Calculator, Calculus, and CAS tabs will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredHistory.map(item => (
                    <div
                      key={item.id}
                      onClick={() => {
                        onSelectHistoryItem(item);
                        onClose();
                      }}
                      className={`group relative cursor-pointer rounded-xl border p-3 transition select-text ${
                        isLight
                          ? 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                          : 'border-slate-800/80 bg-slate-900/60 hover:border-cyan-500/50 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                          isLight
                            ? 'border-slate-300 bg-slate-100 text-slate-700'
                            : 'border-slate-700 bg-slate-800 text-slate-300'
                        }`}>
                          {item.category}
                        </span>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                          <CopyLatexButton
                            latex={item.latex || item.result}
                            fallbackText={item.result}
                            label=""
                            copiedLabel=""
                            size="xs"
                            variant="ghost"
                          />
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              onDeleteHistoryItem(item.id);
                            }}
                            className="rounded-md p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                            title="Delete this calculation"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {/* Expression & Result */}
                      <div className="mt-2 space-y-1">
                        <div className="font-mono text-xs text-slate-300 break-all">
                          {item.expression}
                        </div>
                        <div className="text-sm font-semibold text-cyan-400 overflow-x-auto py-0.5">
                          {item.latex ? (
                            <MathView math={item.latex} />
                          ) : (
                            <span>= {item.result}</span>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                        <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span className="text-indigo-400 group-hover:underline flex items-center gap-0.5 font-medium">
                          Use in Tab <ChevronRight className="h-2.5 w-2.5" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: THEME */}
          {activeTab === 'theme' && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Color Themes & Palettes</span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  Select your preferred palette. Navigation tabs, graphs, and UI adjust to tailored light and dark designs.
                </p>
              </div>

              {/* Mode Filter Segmented Control */}
              <div className={`flex rounded-xl border p-1 gap-1 ${
                isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900/60'
              }`}>
                <button
                  onClick={() => setThemeModeFilter('all')}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    themeModeFilter === 'all'
                      ? isLight ? 'bg-white text-slate-900 shadow-xs' : 'bg-slate-800 text-white shadow-xs'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  All ({availableThemes.length})
                </button>
                <button
                  onClick={() => setThemeModeFilter('light')}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                    themeModeFilter === 'light'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sun className={`h-3.5 w-3.5 ${isLight ? 'text-amber-500' : 'text-amber-300'}`} />
                  <span>Light ({availableThemes.filter(t => t.mode === 'light').length})</span>
                </button>
                <button
                  onClick={() => setThemeModeFilter('dark')}
                  className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
                    themeModeFilter === 'dark'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Moon className="h-3.5 w-3.5 text-indigo-300" />
                  <span>Dark ({availableThemes.filter(t => t.mode === 'dark').length})</span>
                </button>
              </div>

              {themeToast && (
                <div className={`flex items-center gap-1.5 rounded-lg border p-2 text-xs font-semibold ${
                  isLight ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-cyan-500/30 bg-cyan-950/40 text-cyan-300'
                }`}>
                  <Check className={`h-3.5 w-3.5 ${isLight ? 'text-emerald-600' : 'text-cyan-400'}`} />
                  <span>{themeToast}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                {availableThemes
                  .filter(t => (themeModeFilter === 'all' ? true : t.mode === themeModeFilter))
                  .map(t => {
                    const isCurrent = t.id === themeId || (themeId === 'light' && t.id === 'light-clarity');
                    const isLightMode = t.mode === 'light';
                    return (
                      <button
                        key={t.id}
                        onClick={() => handleSelectTheme(t.id)}
                        className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                          isCurrent
                            ? isLightMode
                              ? 'border-blue-500 bg-blue-50/80 shadow-xs ring-1 ring-blue-500/50'
                              : 'border-cyan-500 bg-cyan-500/10 shadow-sm ring-1 ring-cyan-500/50'
                            : isLight
                              ? 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                              : 'border-slate-800 bg-slate-900/60 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 pr-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs font-bold ${isLight ? 'text-slate-900' : 'text-white'}`}>{t.name}</span>
                            <span className={`rounded-md px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                              isLightMode
                                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                                : 'bg-indigo-400/20 text-indigo-300 border border-indigo-400/30'
                            }`}>
                              {isLightMode ? <Sun className="h-2.5 w-2.5 text-amber-400" /> : <Moon className="h-2.5 w-2.5 text-indigo-400" />}
                              <span>{isLightMode ? 'Light' : 'Dark'}</span>
                            </span>
                            {isCurrent && (
                              <span className={`rounded-md px-1.5 py-0.2 text-[9px] font-bold ${
                                isLightMode ? 'bg-blue-600 text-white' : 'bg-cyan-500 text-slate-950'
                              }`}>
                                ACTIVE
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-cyan-400 font-mono">{t.tagline}</p>
                          <p className="text-[11px] text-slate-400 line-clamp-1">{t.description}</p>
                        </div>

                        {/* Color Palette Preview Swatches */}
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <span
                            className="h-4 w-4 rounded-full border border-white/20 shadow-xs"
                            style={{ backgroundColor: t.previewColors[0] }}
                            title="Base Canvas"
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-white/20 shadow-xs"
                            style={{ backgroundColor: t.previewColors[1] }}
                            title="Primary Accent"
                          />
                          <span
                            className="h-4 w-4 rounded-full border border-white/20 shadow-xs"
                            style={{ backgroundColor: t.previewColors[2] }}
                            title="Secondary Accent"
                          />
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
