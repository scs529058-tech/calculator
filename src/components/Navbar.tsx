import React, { useRef, useEffect, useState } from 'react';
import { ActiveTab, AngleMode } from '../types/math';
import { User as FirebaseUser } from 'firebase/auth';
import { UserProfile } from '../lib/firebase';
import { motion, AnimatePresence } from 'motion/react';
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
  BookOpen,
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
  { id: 'guides', label: 'Guides', icon: BookOpen },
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
  const pillRef = useRef<HTMLElement | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<{ label: string; x: number } | null>(null);

  // Track scroll for subtle floating elevation change
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Auto-scroll active tab into view on mobile/narrow viewports
  useEffect(() => {
    if (activeTabRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  const handleTabMouseEnter = (label: string, el: HTMLButtonElement) => {
    if (!pillRef.current) return;
    const pillRect = pillRef.current.getBoundingClientRect();
    const btnRect = el.getBoundingClientRect();
    setHoveredTooltip({
      label,
      x: btnRect.left - pillRect.left + btnRect.width / 2,
    });
  };

  return (
    <header className="sticky top-0 z-40 w-full px-2.5 pt-2.5 pb-1.5 sm:px-6 sm:pt-3.5 sm:pb-2 pointer-events-none bg-transparent">
      <div className="mx-auto flex justify-center">
        <nav
          ref={pillRef}
          aria-label="Primary Workspace Navigation"
          onMouseLeave={() => setHoveredTooltip(null)}
          className={`pointer-events-auto relative flex items-center rounded-full border backdrop-blur-xl transition-all duration-300 max-w-full h-[50px] sm:h-[54px] px-1.5 sm:px-2 ${
            isLight
              ? isScrolled
                ? 'border-slate-200/95 bg-white/95 text-slate-900 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.18)]'
                : 'border-slate-200/85 bg-white/95 text-slate-900 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.14)]'
              : isScrolled
                ? 'border-white/[0.14] bg-[#0b1224]/92 text-slate-100 shadow-[0_16px_38px_-10px_rgba(0,0,0,0.75)]'
                : 'border-white/[0.11] bg-[#0b1224]/85 text-slate-100 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.6)]'
          }`}
        >
          {/* Left Brand Compartment */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 pl-2 pr-2.5 sm:pl-2.5 sm:pr-3.5 py-1.5 rounded-full cursor-pointer hover:opacity-85 transition select-none shrink-0 whitespace-nowrap"
            title="GenMath Home"
          >
            <img
              src="/src/assets/images/advanced_maths_logo_1790918655644.jpg"
              alt="GenMath Logo"
              className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full object-cover shrink-0 border ${
                isLight ? 'border-slate-200' : 'border-white/15'
              }`}
              referrerPolicy="no-referrer"
            />
            <span
              className={`hidden md:inline font-display text-[15px] font-extrabold tracking-tight ${
                isLight ? 'text-[#0c2340]' : 'text-white'
              }`}
            >
              GenMath
            </span>
          </button>

          {/* Hairline Vertical Divider */}
          <div
            aria-hidden="true"
            className={`h-6 w-px shrink-0 ${
              isLight ? 'bg-slate-200/90' : 'bg-white/[0.1]'
            }`}
          />

          {/* Center Floating Icon Tabs */}
          <div className="flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 overflow-x-auto scrollbar-none scroll-smooth min-w-0">
            {TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={isActive ? activeTabRef : null}
                  id={`tab-btn-${tab.id}`}
                  type="button"
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                  title={tab.label}
                  onMouseEnter={e => handleTabMouseEnter(tab.label, e.currentTarget)}
                  onFocus={e => handleTabMouseEnter(tab.label, e.currentTarget)}
                  onBlur={() => setHoveredTooltip(null)}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex shrink-0 items-center justify-center gap-1.5 rounded-full transition-colors duration-150 touch-manipulation h-9 ${
                    isActive ? 'w-9 sm:w-auto sm:px-3.5' : 'w-9 sm:w-10'
                  } ${
                    isActive
                      ? isLight
                        ? 'text-blue-700 font-semibold'
                        : 'text-white font-semibold'
                      : isLight
                        ? 'text-[#0c2340]/75 hover:text-[#0c2340] hover:bg-slate-100/90'
                        : 'text-slate-300/80 hover:text-white hover:bg-white/[0.08]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="floating-dock-active-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className={`absolute inset-0 rounded-full ${
                        isLight
                          ? 'bg-blue-50/95 ring-1 ring-blue-200/80'
                          : 'bg-white/[0.13] ring-1 ring-white/[0.16]'
                      }`}
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-[18px] w-[18px] shrink-0 stroke-[2] transition-transform duration-150 ${
                      isActive ? 'scale-105' : ''
                    }`}
                  />
                  {isActive && (
                    <span className="relative z-10 hidden sm:inline text-xs font-semibold tracking-tight whitespace-nowrap">
                      {tab.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Hairline Vertical Divider */}
          <div
            aria-hidden="true"
            className={`h-6 w-px shrink-0 ${
              isLight ? 'bg-slate-200/90' : 'bg-white/[0.1]'
            }`}
          />

          {/* Right Utility & Profile Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 pl-1.5 pr-1 sm:pl-2.5 sm:pr-1.5 shrink-0">
            {/* Compact RAD / DEG Switcher */}
            <div
              className={`flex items-center rounded-full p-0.5 text-[10px] font-bold tracking-wide ${
                isLight ? 'bg-slate-100 text-slate-600' : 'bg-white/[0.06] text-slate-400'
              }`}
            >
              <button
                id="angle-mode-rad-btn"
                type="button"
                onClick={() => setAngleMode('RAD')}
                className={`rounded-full px-2 py-1 transition touch-manipulation whitespace-nowrap ${
                  angleMode === 'RAD'
                    ? isLight
                      ? 'bg-[#0c2340] text-white shadow-xs'
                      : 'bg-sky-500 text-slate-950 shadow-xs'
                    : isLight
                      ? 'hover:text-slate-900'
                      : 'hover:text-white'
                }`}
              >
                RAD
              </button>
              <button
                id="angle-mode-deg-btn"
                type="button"
                onClick={() => setAngleMode('DEG')}
                className={`rounded-full px-2 py-1 transition touch-manipulation whitespace-nowrap ${
                  angleMode === 'DEG'
                    ? isLight
                      ? 'bg-[#0c2340] text-white shadow-xs'
                      : 'bg-sky-500 text-slate-950 shadow-xs'
                    : isLight
                      ? 'hover:text-slate-900'
                      : 'hover:text-white'
                }`}
              >
                DEG
              </button>
            </div>

            {/* Theme Toggle */}
            <button
              id="quick-theme-toggle-btn"
              type="button"
              onClick={toggleMode}
              onMouseEnter={e =>
                handleTabMouseEnter(
                  isLight ? 'Dark Theme' : 'Light Theme',
                  e.currentTarget
                )
              }
              className={`flex h-9 w-9 items-center justify-center rounded-full transition touch-manipulation select-none active:scale-95 ${
                isLight
                  ? 'text-[#0c2340]/80 hover:bg-slate-100 hover:text-amber-600'
                  : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
              title={
                isLight
                  ? `Switch to Dark Mode (currently: ${theme.name})`
                  : `Switch to Light Mode (currently: ${theme.name})`
              }
            >
              {isLight ? (
                <Sun className="h-[18px] w-[18px] text-amber-500" />
              ) : (
                <Moon className="h-[18px] w-[18px] text-sky-300" />
              )}
            </button>

            {/* User Account Button */}
            <button
              id="navbar-user-btn"
              type="button"
              onClick={() => onOpenUserDrawer('account')}
              onMouseEnter={e =>
                handleTabMouseEnter(
                  currentUser
                    ? userProfile?.name || currentUser.displayName || 'Account'
                    : 'Account & History',
                  e.currentTarget
                )
              }
              className={`relative flex h-9 items-center justify-center gap-1.5 rounded-full transition active:scale-95 touch-manipulation select-none whitespace-nowrap ${
                historyCount > 0 ? 'px-2.5' : 'w-9'
              } ${
                isLight
                  ? 'text-[#0c2340] hover:bg-slate-100'
                  : 'text-slate-100 hover:bg-white/[0.08]'
              }`}
              title={
                currentUser
                  ? `Account: ${userProfile?.name || currentUser.displayName || 'Scholar'} (History, Themes & Settings)`
                  : 'User Account, History & Themes'
              }
            >
              {currentUser ? (
                currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={userProfile?.name || currentUser.displayName || 'User'}
                    className="h-6 w-6 rounded-full object-cover ring-1 ring-sky-400/60 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-[10px] font-bold text-white shrink-0">
                    {((userProfile?.name || currentUser.displayName || 'U')[0] || 'U').toUpperCase()}
                  </div>
                )
              ) : (
                <User className="h-[18px] w-[18px] shrink-0 stroke-[2]" />
              )}

              {historyCount > 0 && (
                <span
                  className={`text-[11px] font-mono tabular-nums font-bold ${
                    isLight ? 'text-blue-600' : 'text-sky-300'
                  }`}
                >
                  {historyCount}
                </span>
              )}
            </button>
          </div>

          {/* Non-clipped Floating Hover Label Tooltip */}
          <AnimatePresence>
            {hoveredTooltip && (
              <motion.div
                key={hoveredTooltip.label}
                initial={{ opacity: 0, y: -4, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.95 }}
                transition={{ duration: 0.14 }}
                style={{ left: hoveredTooltip.x }}
                className={`hidden md:block pointer-events-none absolute top-[calc(100%+8px)] -translate-x-1/2 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap shadow-md ${
                  isLight
                    ? 'border-slate-200 bg-white text-slate-800'
                    : 'border-white/15 bg-[#0e162c] text-slate-100'
                }`}
              >
                {hoveredTooltip.label}
              </motion.div>
            )}
          </AnimatePresence>
        </nav>
      </div>
    </header>
  );
};
