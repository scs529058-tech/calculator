import React, { useRef, useEffect } from 'react';
import { ActiveTab, AngleMode } from '../types/math';
import { User as FirebaseUser } from 'firebase/auth';
import { UserProfile } from '../lib/firebase';
import {
  Home,
  GitCommit,
  Calculator,
  LineChart,
  Sigma,
  Cpu,
  Compass,
  Grid3X3,
  BarChart2,
  Binary,
  Bot,
  User,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  angleMode: AngleMode;
  setAngleMode: (mode: AngleMode) => void;
  onOpenUserDrawer: (tab?: 'account' | 'history' | 'theme') => void;
  historyCount: number;
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
}

const TABS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'calculator', label: 'Calculator', icon: Calculator },
  { id: 'graph', label: 'Graph', icon: LineChart },
  { id: 'calculus', label: 'Calculus', icon: Sigma },
  { id: 'cas', label: 'CAS', icon: Cpu },
  { id: 'complex', label: 'Complex', icon: Compass },
  { id: 'projection', label: 'Projection', icon: GitCommit },
  { id: 'matrix', label: 'Matrices', icon: Grid3X3 },
  { id: 'stats', label: 'Statistics', icon: BarChart2 },
  { id: 'numerical', label: 'Numerical', icon: Binary },
  { id: 'ai-assistant', label: 'AI Assistant', icon: Bot },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  angleMode,
  setAngleMode,
  onOpenUserDrawer,
  historyCount,
  currentUser,
  userProfile,
}) => {
  const { theme, toggleMode, isLight } = useTheme();
  const activeTabRef = useRef<HTMLButtonElement | null>(null);

  // Auto-scroll active tab into view on mobile
  useEffect(() => {
    if (activeTabRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200 ${
      isLight ? 'border-slate-200/90 bg-white/95 text-slate-900' : 'border-slate-800 bg-slate-950/90 text-slate-100'
    }`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-2 sm:px-6 sm:py-2.5">
        {/* Brand */}
        <div
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 sm:gap-3 cursor-pointer hover:opacity-90 transition select-none"
          title="GenMath Home"
        >
          <img
            src="/src/assets/images/advanced_maths_logo_1790918655644.jpg"
            alt="GenMath Logo"
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl object-cover shadow-md shadow-cyan-500/30 shrink-0 border border-slate-700/60 ring-1 ring-cyan-500/20"
            referrerPolicy="no-referrer"
          />
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className={`font-display text-base sm:text-lg font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                GenMath
              </span>
              <span className={`rounded-md border px-1 py-0.5 text-[9px] sm:text-[10px] font-bold ${
                isLight ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
              }`}>
                PRO
              </span>
            </div>
          </div>
        </div>

        {/* Center / Right controls */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          {/* Angle Mode Toggle */}
          <div className={`flex items-center rounded-lg border p-0.5 text-xs font-semibold ${
            isLight ? 'border-slate-200 bg-slate-100' : 'border-slate-800 bg-slate-900'
          }`}>
            <button
              id="angle-mode-rad-btn"
              onClick={() => setAngleMode('RAD')}
              className={`rounded-md px-2 py-1 sm:px-2.5 transition touch-manipulation ${
                angleMode === 'RAD'
                  ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              RAD
            </button>
            <button
              id="angle-mode-deg-btn"
              onClick={() => setAngleMode('DEG')}
              className={`rounded-md px-2 py-1 sm:px-2.5 transition touch-manipulation ${
                angleMode === 'DEG'
                  ? isLight ? 'bg-blue-600 text-white shadow-xs' : 'bg-indigo-600 text-white shadow-xs'
                  : isLight ? 'text-slate-600 hover:text-slate-900' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              DEG
            </button>
          </div>

          {/* Quick Light / Dark Mode Toggle */}
          <button
            id="quick-theme-toggle-btn"
            onClick={toggleMode}
            className={`flex h-[34px] w-[34px] items-center justify-center rounded-xl border transition touch-manipulation shadow-xs select-none active:scale-95 ${
              isLight
                ? 'border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100 hover:border-amber-400'
                : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-cyan-500/50 hover:bg-slate-800 hover:text-white'
            }`}
            title={isLight ? `Switch to Dark Mode (currently: ${theme.name})` : `Switch to Light Mode (currently: ${theme.name})`}
          >
            {isLight ? (
              <Sun className="h-4 w-4 text-amber-600 fill-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-400" />
            )}
          </button>

          {/* Unified User Side Tab Button */}
          <button
            id="navbar-user-btn"
            onClick={() => onOpenUserDrawer('account')}
            className={`relative flex items-center gap-2 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs font-medium active:scale-95 transition touch-manipulation min-h-[34px] shadow-xs select-none ${
              isLight
                ? 'border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-slate-50'
                : 'border-slate-800 bg-slate-900/90 text-slate-200 hover:border-cyan-500/50 hover:bg-slate-800'
            }`}
            title={
              currentUser
                ? `Account: ${userProfile?.name || currentUser.displayName || 'Scholar'} (History, Themes & Settings)`
                : 'User Account, History & Themes'
            }
          >
            {currentUser ? (
              <>
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={userProfile?.name || currentUser.displayName || 'User'}
                    className="h-5 w-5 rounded-full object-cover border border-cyan-500/40 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-500 text-[10px] font-bold text-white shrink-0">
                    {((userProfile?.name || currentUser.displayName || 'U')[0] || 'U').toUpperCase()}
                  </div>
                )}
                <span className="max-w-[110px] truncate font-medium hidden sm:inline">
                  {userProfile?.name || currentUser.displayName || 'Scholar'}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_6px_rgba(52,211,153,0.8)]" title="Signed In" />
              </>
            ) : (
              <>
                <div className={`flex h-5 w-5 items-center justify-center rounded-md shrink-0 ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-slate-800 text-slate-300'}`}>
                  <User className="h-3.5 w-3.5 text-cyan-500" />
                </div>
                <span className="hidden sm:inline font-medium">Account</span>
              </>
            )}

            {historyCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-cyan-500 px-1 text-[10px] font-bold text-slate-950 ml-0.5 shadow-xs">
                {historyCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Navigation Tab Bar with Palette Adjustment for Light & Dark */}
      <div className={`relative border-t transition-colors duration-200 px-2 sm:px-4 ${theme.tab.barBg}`}>
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto py-1.5 scrollbar-none scroll-smooth">
          {TABS.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={isActive ? activeTabRef : null}
                id={`tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs transition-all duration-150 touch-manipulation min-h-[32px] ${
                  isActive
                    ? theme.tab.activeClass
                    : theme.tab.inactiveClass
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? 'opacity-100' : 'opacity-70'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
