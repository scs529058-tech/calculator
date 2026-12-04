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

const HISTORY_STORAGE_KEY = 'genmath_history_v1';
const LEGACY_HISTORY_KEY = 'novacalc_history_v1';

export default function App() {
  const { isLight } = useTheme();
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [angleMode, setAngleMode] = useState<AngleMode>('RAD');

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
    <div className={`flex ${activeTab === 'ai-assistant' ? 'h-screen h-[100dvh] max-h-screen max-h-[100dvh] overflow-hidden' : 'min-h-screen'} flex-col selection:bg-indigo-600 selection:text-white font-sans antialiased transition-colors duration-200 ${
      isLight ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'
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
      <main className={`flex-1 flex flex-col min-h-0 ${activeTab === 'ai-assistant' ? 'overflow-hidden h-full' : 'overflow-y-auto'}`}>
        {activeTab === 'home' && (
          <HomeScreen
            onNavigate={setActiveTab}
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
      </main>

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
  );
}
