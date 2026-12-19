import React, { useState, useEffect, useRef } from 'react';
import { ActiveTab, AngleMode, HistoryItem, StepItem } from './types/math';
import { GeometryShape } from './types/geometry';
import { Navbar } from './components/Navbar';
import { CalculatorTab } from './components/CalculatorTab';
import { GraphTab } from './components/GraphTab';
import { CalculusTab } from './components/CalculusTab';
import { CasTab } from './components/CasTab';
import { ComplexTab } from './components/ComplexTab';
import { OrthogonalProjectionTab } from './components/OrthogonalProjectionTab';
import { HomeScreen } from './components/HomeScreen';
import { MatrixTab } from './components/MatrixTab';
import { StatsTab } from './components/StatsTab';
import { NumericalTab } from './components/NumericalTab';
import { AiAssistantTab } from './components/AiAssistantTab';
import { GuidesTab } from './components/GuidesTab';
import { PolicyPages } from './components/PolicyPages';
import { Footer } from './components/Footer';
import { MATH_GUIDES } from './data/mathGuides';
import { UserSideDrawer } from './components/UserSideDrawer';
import { StepByStepModal } from './components/StepByStepModal';
import {
  auth,
  UserProfile,
  getUserProfile,
  saveUserProfile,
  subscribeUserHistory,
  addHistoryItemToFirestore,
  deleteHistoryItemFromFirestore,
  clearHistoryFromFirestore,
  migrateLocalHistory,
} from './lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { useTheme } from './context/ThemeContext';
import { MotionConfig } from 'motion/react';

const HISTORY_STORAGE_KEY = 'genmath_history_v1';
const LEGACY_HISTORY_KEY = 'novacalc_history_v1';

const VALID_TABS: ActiveTab[] = [
  'home',
  'calculator',
  'graph',
  'calculus',
  'cas',
  'complex',
  'projection',
  'matrix',
  'stats',
  'numerical',
  'ai-assistant',
  'guides',
  'about',
  'contact',
  'privacy',
  'terms',
];

const ROUTE_META: Record<ActiveTab, { title: string; description: string }> = {
  home: {
    title: 'GenMath — Advanced CAS, Interactive Graphing & Math Learning Guides',
    description:
      'GenMath combines step-by-step mathematics tutorials with interactive calculators, symbolic CAS, 2D/3D graphing, calculus, linear algebra, and AI reasoning.',
  },
  calculator: {
    title: 'Scientific Calculator — GenMath',
    description: 'High-precision scientific calculator with RAD/DEG modes, trig functions, and calculation history.',
  },
  graph: {
    title: '2D & 3D Interactive Grapher — GenMath',
    description: 'Plot curves, conics, tangents, normals, and inspect rounded curve intersections at 0.1 or 0.01 precision.',
  },
  calculus: {
    title: 'Calculus Studio — GenMath',
    description: 'Symbolic derivatives, definite and improper integrals, limits, and Taylor series expansions.',
  },
  cas: {
    title: 'Symbolic CAS & Polynomial Long Division — GenMath',
    description: 'Perform exact polynomial division with Q(x) and R(x) separation, factoring, and algebraic expansion.',
  },
  complex: {
    title: 'Complex Equations & Root Studio — GenMath',
    description: 'Solve z^n = w and visualize symmetric roots of unity polygons on the Argand plane.',
  },
  projection: {
    title: 'Orthogonal Vector Projection Studio — GenMath',
    description: 'Interactive 2D/3D vector decomposition, scalar projection, and perpendicular rejection geometry.',
  },
  matrix: {
    title: 'Linear Algebra & Matrices — GenMath',
    description: 'Compute determinants, inverses, RREF row reduction steps, eigenvalues, and eigenvectors.',
  },
  stats: {
    title: 'Statistics & Probability Studio — GenMath',
    description: 'Normal, Binomial, and Poisson distributions, regression analysis, and hypothesis testing.',
  },
  numerical: {
    title: 'Numerical Methods Solver — GenMath',
    description: 'Explore Newton-Raphson iterations, bisection bracketing, numerical quadrature, and ODE solvers.',
  },
  'ai-assistant': {
    title: 'AI Math Tutor — GenMath',
    description: 'Interactive step-by-step math explanations and photo question assistance.',
  },
  guides: {
    title: 'Mathematics Guides & Worked Tutorials — GenMath',
    description: 'Original step-by-step tutorials covering algebra, calculus, projections, complex numbers, matrices, and statistics.',
  },
  about: {
    title: 'About — GenMath',
    description: 'Learn about GenMath’s mission, interactive mathematics tools, and editorial accuracy standards.',
  },
  contact: {
    title: 'Contact — GenMath',
    description: 'Reach out with math tutorial suggestions, feedback, or calculation issue reports.',
  },
  privacy: {
    title: 'Privacy Policy — GenMath',
    description: 'How GenMath handles local storage, optional Google Sign-In history sync, cookies, and advertising.',
  },
  terms: {
    title: 'Terms of Service — GenMath',
    description: 'Terms, educational accuracy disclaimers, and acceptable use guidelines for GenMath.',
  },
};

function parseRoute(pathname: string): { tab: ActiveTab; guideSlug: string | null } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { tab: 'home', guideSlug: null };
  if (clean === '/guides') return { tab: 'guides', guideSlug: null };
  if (clean.startsWith('/guides/')) {
    const slug = clean.slice('/guides/'.length);
    const exists = MATH_GUIDES.some(g => g.slug === slug);
    return { tab: 'guides', guideSlug: exists ? slug : null };
  }
  const segment = clean.slice(1) as ActiveTab;
  if (VALID_TABS.includes(segment)) {
    return { tab: segment, guideSlug: null };
  }
  return { tab: 'home', guideSlug: null };
}

export default function App() {
  const { isLight } = useTheme();
  const initialRoute = typeof window !== 'undefined' ? parseRoute(window.location.pathname) : { tab: 'home' as ActiveTab, guideSlug: null };
  const [activeTab, setActiveTabState] = useState<ActiveTab>(initialRoute.tab);
  const [selectedGuideSlug, setSelectedGuideSlug] = useState<string | null>(initialRoute.guideSlug);
  const [angleMode, setAngleMode] = useState<AngleMode>('RAD');

  const navigateTo = (tab: ActiveTab, guideSlug: string | null = null) => {
    setActiveTabState(tab);
    setSelectedGuideSlug(tab === 'guides' ? guideSlug : null);

    if (typeof window !== 'undefined') {
      const nextPath =
        tab === 'home'
          ? '/'
          : tab === 'guides' && guideSlug
            ? `/guides/${guideSlug}`
            : `/${tab}`;
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ tab, guideSlug }, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const setActiveTab = (tab: ActiveTab) => navigateTo(tab, null);

  // Sync browser back / forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const route = parseRoute(window.location.pathname);
      setActiveTabState(route.tab);
      setSelectedGuideSlug(route.guideSlug);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Keep page <title> and meta description synced with the active URL route
  useEffect(() => {
    let title = ROUTE_META[activeTab].title;
    let description = ROUTE_META[activeTab].description;
    if (activeTab === 'guides' && selectedGuideSlug) {
      const guide = MATH_GUIDES.find(g => g.slug === selectedGuideSlug);
      if (guide) {
        title = `${guide.shortTitle} Guide — GenMath`;
        description = guide.summary;
      }
    }
    document.title = title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', description);
  }, [activeTab, selectedGuideSlug]);

  // Unified User Side Drawer State (Account, History, Themes)
  const [userDrawerOpen, setUserDrawerOpen] = useState(false);
  const [userDrawerTab, setUserDrawerTab] = useState<'account' | 'history' | 'theme'>('account');

  // Authentication & Profile State
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  const handleOpenUserDrawer = (tab: 'account' | 'history' | 'theme' = 'account') => {
    setUserDrawerTab(tab);
    setUserDrawerOpen(true);
  };

  // History state with LocalStorage fallback & Firestore cloud sync
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY) || localStorage.getItem(LEGACY_HISTORY_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      {
        id: 'init-1',
        expression: '2 * pi * 5',
        result: '31.41592654',
        latex: '31.41592654',
        category: 'calc',
        timestamp: Date.now() - 60000,
      },
      {
        id: 'init-2',
        expression: 'd/dx (x^3 * sin(x))',
        result: '3*x^2*sin(x) + x^3*cos(x)',
        latex: '3x^2\\sin(x) + x^3\\cos(x)',
        category: 'calculus',
        timestamp: Date.now() - 30000,
      },
    ];
  });

  // Modal Step-by-Step state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalExpr, setModalExpr] = useState('');
  const [modalResult, setModalResult] = useState('');
  const [modalSteps, setModalSteps] = useState<StepItem[]>([]);
  const [modalTopic, setModalTopic] = useState<string | undefined>(undefined);

  // Geometric shapes state for graphing & JEE geometry visualization
  const [graphShapes, setGraphShapes] = useState<GeometryShape[]>([
    {
      id: 'geom-circle-1',
      name: 'Circle C₁',
      type: 'circle',
      color: '#ec4899',
      visible: true,
      h: 0,
      k: 0,
      r: 5,
    },
    {
      id: 'geom-line-1',
      name: 'Tangent L₁',
      type: 'line',
      color: '#f59e0b',
      visible: true,
      lineMode: 'standard',
      lineA: 3,
      lineB: 4,
      lineC: 25,
      h: 0,
      k: 0,
    },
  ]);

  const [graphFunction, setGraphFunction] = useState<string | null>(null);

  const handlePlotGeometryFromAi = (shapes: GeometryShape[]) => {
    setGraphShapes(shapes);
    setActiveTab('graph');
  };

  const handlePlotFunctionFromAi = (expr: string) => {
    setGraphFunction(expr);
    setActiveTab('graph');
  };

  // Unsubscribe ref for real-time history listener
  const historyUnsubRef = useRef<(() => void) | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const authUnsubscribe = onAuthStateChanged(auth, async user => {
      // Clean up previous history subscription
      if (historyUnsubRef.current) {
        historyUnsubRef.current();
        historyUnsubRef.current = null;
      }

      if (user) {
        setCurrentUser(user);

        // Fetch or create Firestore user profile
        try {
          const profile = await getUserProfile(user.uid);
          if (profile) {
            setUserProfile(profile);
            // If user has not provided their name or age yet, prompt them
            if (!profile.name || !profile.age) {
              handleOpenUserDrawer('account');
            }
          } else {
            // First time user: create initial profile from Google account & prompt for details (name, age)
            const initialProfile: UserProfile = {
              uid: user.uid,
              name: user.displayName || '',
              age: null,
              email: user.email || '',
              photoURL: user.photoURL || undefined,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            await saveUserProfile(user.uid, initialProfile);
            setUserProfile(initialProfile);
            handleOpenUserDrawer('account');
          }
        } catch (err) {
          console.error('Error handling user profile on auth change:', err);
        }

        // Migrate local history into Firestore if any exist
        try {
          const localSaved = localStorage.getItem(HISTORY_STORAGE_KEY);
          if (localSaved) {
            const localItems: HistoryItem[] = JSON.parse(localSaved);
            if (localItems.length > 0) {
              await migrateLocalHistory(user.uid, localItems);
            }
          }
        } catch (e) {
          console.warn('Could not migrate local items:', e);
        }

        // Subscribe to real-time Firestore calculation history
        const unsub = subscribeUserHistory(
          user.uid,
          firestoreItems => {
            setHistory(firestoreItems);
          },
          err => {
            console.warn('Firestore subscription fallback:', err);
          }
        );
        historyUnsubRef.current = unsub;
      } else {
        // Logged out: revert to local state & storage
        setCurrentUser(null);
        setUserProfile(null);
        try {
          const localSaved = localStorage.getItem(HISTORY_STORAGE_KEY);
          if (localSaved) {
            setHistory(JSON.parse(localSaved));
          }
        } catch {
          // ignore
        }
      }
    });

    return () => {
      authUnsubscribe();
      if (historyUnsubRef.current) {
        historyUnsubRef.current();
      }
    };
  }, []);

  // Save history to localStorage for offline / guest use
  useEffect(() => {
    if (!currentUser) {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
      } catch {
        // ignore
      }
    }
  }, [history, currentUser]);

  const handleAddHistory = async (item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
    const timestamp = Date.now();
    const tempId = `${timestamp}-${Math.random().toString(36).substring(2, 6)}`;
    const newItem: HistoryItem = {
      ...item,
      id: tempId,
      timestamp,
    };

    if (currentUser) {
      // Save permanently to user's personal Firestore subcollection
      try {
        await addHistoryItemToFirestore(currentUser.uid, {
          expression: item.expression,
          result: item.result,
          latex: item.latex,
          category: item.category,
          steps: item.steps,
          timestamp,
        });
      } catch (err) {
        console.error('Failed to store history in Firestore:', err);
        // Fallback optimistic local update
        setHistory(prev => [newItem, ...prev.slice(0, 99)]);
      }
    } else {
      // Guest local update
      setHistory(prev => [newItem, ...prev.slice(0, 99)]);
    }
  };

  const handleDeleteHistoryItem = async (id: string) => {
    if (currentUser) {
      try {
        await deleteHistoryItemFromFirestore(currentUser.uid, id);
      } catch (err) {
        console.error('Failed to delete history item in Firestore:', err);
      }
    }
    setHistory(prev => prev.filter(h => h.id !== id));
  };

  const handleClearHistory = async () => {
    if (currentUser) {
      try {
        await clearHistoryFromFirestore(currentUser.uid, history);
      } catch (err) {
        console.error('Failed to clear history in Firestore:', err);
      }
    } else {
      try {
        localStorage.removeItem(HISTORY_STORAGE_KEY);
      } catch {
        // ignore
      }
    }
    setHistory([]);
  };

  const handleOpenSteps = (
    title: string,
    expression: string,
    result: string,
    steps: StepItem[],
    topic?: string
  ) => {
    setModalTitle(title);
    setModalExpr(expression);
    setModalResult(result);
    setModalSteps(steps);
    setModalTopic(topic);
    setModalOpen(true);
  };

  const handleSelectHistoryItem = (item: HistoryItem) => {
    setUserDrawerOpen(false);
    if (item.category === 'calc') {
      setActiveTab('calculator');
    } else if (item.category === 'calculus') {
      setActiveTab('calculus');
    } else if (item.category === 'cas' || item.category === 'solver') {
      setActiveTab('cas');
    } else if (item.category === 'matrix') {
      setActiveTab('matrix');
    } else if (item.category === 'complex') {
      setActiveTab('complex');
    }

    if (item.steps && item.steps.length > 0) {
      handleOpenSteps(
        `Calculation: ${item.expression}`,
        item.expression,
        item.result,
        item.steps,
        item.category.toUpperCase()
      );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className={`flex ${activeTab === 'ai-assistant' ? 'h-screen h-[100dvh] max-h-screen max-h-[100dvh] overflow-hidden' : 'min-h-screen'} flex-col selection:bg-indigo-600 selection:text-white font-sans antialiased transition-colors duration-200 ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-[#060914] text-slate-100'
    }`}>
      {/* Top Navbar with Auth & Profile */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        angleMode={angleMode}
        setAngleMode={setAngleMode}
        onOpenUserDrawer={handleOpenUserDrawer}
        historyCount={history.length}
        currentUser={currentUser}
        userProfile={userProfile}
      />

      {/* Main Tab Content */}
      <main className={`flex-1 flex flex-col min-h-0 ${activeTab === 'ai-assistant' ? 'overflow-hidden h-full' : 'overflow-x-clip'}`}>
        {activeTab === 'home' && (
          <HomeScreen
            onNavigate={setActiveTab}
            onOpenGuide={(slug) => navigateTo('guides', slug || null)}
            recentHistory={history}
            onOpenSteps={handleOpenSteps}
            onAddHistory={handleAddHistory}
          />
        )}

        {activeTab === 'calculator' && (
          <CalculatorTab
            angleMode={angleMode}
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'graph' && (
          <GraphTab
            initialShapes={graphShapes}
            initialFunction={graphFunction || undefined}
            onShapesChange={setGraphShapes}
          />
        )}

        {activeTab === 'calculus' && (
          <CalculusTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'cas' && (
          <CasTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'complex' && (
          <ComplexTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'projection' && (
          <OrthogonalProjectionTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'matrix' && (
          <MatrixTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'stats' && (
          <StatsTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'numerical' && (
          <NumericalTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
          />
        )}

        {activeTab === 'ai-assistant' && (
          <AiAssistantTab
            onAddHistory={handleAddHistory}
            onOpenSteps={handleOpenSteps}
            onPlotGeometry={handlePlotGeometryFromAi}
            onPlotFunction={handlePlotFunctionFromAi}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {activeTab === 'guides' && (
          <GuidesTab
            selectedSlug={selectedGuideSlug}
            onSelectGuide={(slug) => navigateTo('guides', slug)}
            onNavigateTab={setActiveTab}
          />
        )}

        {(activeTab === 'about' ||
          activeTab === 'contact' ||
          activeTab === 'privacy' ||
          activeTab === 'terms') && (
          <PolicyPages page={activeTab} onNavigate={setActiveTab} />
        )}
      </main>

      {/* Editorial Footer (hidden on locked-viewport AI Chat tab) */}
      {activeTab !== 'ai-assistant' && (
        <Footer onNavigate={(tab, slug) => navigateTo(tab, slug || null)} />
      )}

      {/* Unified Side Tab Drawer (User Profile, History, Themes, Login & Logout) */}
      <UserSideDrawer
        isOpen={userDrawerOpen}
        onClose={() => setUserDrawerOpen(false)}
        currentUser={currentUser}
        userProfile={userProfile}
        onProfileUpdated={updated => setUserProfile(updated)}
        onUserLoggedOut={() => {
          setUserProfile(null);
          setCurrentUser(null);
        }}
        history={history}
        onSelectHistoryItem={handleSelectHistoryItem}
        onClearHistory={handleClearHistory}
        onDeleteHistoryItem={handleDeleteHistoryItem}
        initialTab={userDrawerTab}
      />

      {/* Step-by-Step Modal with AI Reasoning */}
      <StepByStepModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        expression={modalExpr}
        result={modalResult}
        steps={modalSteps}
        topic={modalTopic}
      />
    </div>
    </MotionConfig>
  );
}
