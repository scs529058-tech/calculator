import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { StepItem, HistoryItem } from '../types/math';
import { GeometryShape } from '../types/geometry';
import { MathView } from './MathView';
import { AiMathResponse } from './AiMathResponse';
import { AiLoadingSkeleton } from './AiLoadingSkeleton';
import { AiQuizCard, InteractiveQuizData } from './AiQuizCard';
import { formatSpokenMathTranscript } from '../utils/mathSpeechFormatter';
import {
  Sparkles,
  Send,
  HelpCircle,
  Lightbulb,
  BookOpen,
  Target,
  LineChart,
  Copy,
  Check,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ArrowRight,
  ExternalLink,
  Camera,
  X,
  CheckCircle2,
  Atom,
  Zap,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Download,
  AlertTriangle,
  Compass,
  Edit3,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Plus,
  Trash2,
  Search,
  GraduationCap,
  Calculator,
  ArrowDown,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export type AssistantMode = 'solve' | 'hint' | 'concept' | 'practice' | 'simplify' | 'alternative' | 'quiz';
export type TutorPersona = 'tutor' | 'rigorous' | 'intuitive' | 'exam';

interface AiAssistantTabProps {
  onAddHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => void;
  onOpenSteps: (title: string, expression: string, result: string, steps: StepItem[], topic?: string) => void;
  onPlotGeometry?: (shapes: GeometryShape[]) => void;
  onPlotFunction?: (expr: string) => void;
  onNavigateTab?: (tab: string, expr?: string) => void;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  image?: string;
  mode?: AssistantMode;
  topic?: string;
  persona?: TutorPersona;
  finalAnswer?: string;
  keyInsight?: string;
  alternativeMethod?: string;
  commonPitfall?: string;
  verification?: string;
  steps?: StepItem[];
  suggestedFollowUps?: string[];
  interactiveQuiz?: InteractiveQuizData | null;
  bridgeAction?: {
    targetTab?: 'graph' | 'calculus' | 'cas' | 'calculator';
    label?: string;
    expression?: string;
  } | null;
  plotData?: {
    hasGraphable: boolean;
    functionExpressions?: string[];
    shapes?: GeometryShape[];
  } | null;
  reaction?: 'helpful' | 'unhelpful' | null;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  topic: string;
  mode: AssistantMode;
  persona: TutorPersona;
  messages: ChatMessage[];
}

const TOPICS = [
  'General Mathematics',
  'Calculus & Analysis',
  'Algebra & Polynomials',
  'Coordinate Geometry & Conics',
  'Linear Algebra & Matrices',
  'Differential Equations',
  'Complex Numbers & Trigonometry',
  'Probability & Statistics',
];

interface PresetQuestion {
  topic: string;
  mode: AssistantMode;
  label: string;
  category: 'Calculus' | 'Geometry' | 'Algebra' | 'DiffEq' | 'LinearAlgebra';
  query: string;
}

const PRESET_QUESTIONS: PresetQuestion[] = [
  {
    topic: 'Calculus & Analysis',
    mode: 'solve',
    category: 'Calculus',
    label: 'King’s Property Integral',
    query: 'Evaluate the definite integral ∫[0 to π/2] sin^3(x) / (sin^3(x) + cos^3(x)) dx using King’s property.',
  },
  {
    topic: 'Coordinate Geometry & Conics',
    mode: 'solve',
    category: 'Geometry',
    label: 'Tangent to Circle',
    query: 'Find the equation of tangents from point (7, 1) to the circle x^2 + y^2 = 25 and plot them.',
  },
  {
    topic: 'Linear Algebra & Matrices',
    mode: 'solve',
    category: 'LinearAlgebra',
    label: 'Eigenvalues & Vectors',
    query: 'Find the eigenvalues and corresponding eigenvectors of the matrix A = [[4, 2], [1, 3]].',
  },
  {
    topic: 'Calculus & Analysis',
    mode: 'hint',
    category: 'Calculus',
    label: 'L’Hôpital & Limit Hint',
    query: 'Find the limit as x approaches 0 of (e^x - 1 - x) / x^2. Guide me with progressive hints first.',
  },
  {
    topic: 'Differential Equations',
    mode: 'solve',
    category: 'DiffEq',
    label: '2nd Order Harmonic ODE',
    query: 'Solve the initial value problem y" + 4y = 0 with y(0) = 3 and y\'(0) = 8.',
  },
  {
    topic: 'Algebra & Polynomials',
    mode: 'concept',
    category: 'Algebra',
    label: 'Fundamental Theorem of Algebra',
    query: 'Explain the geometric and intuitive meaning behind the Fundamental Theorem of Algebra and complex roots.',
  },
  {
    topic: 'Calculus & Analysis',
    mode: 'practice',
    category: 'Calculus',
    label: 'Integration by Parts Drill',
    query: 'Give me an integration by parts practice problem involving polynomial and trigonometric functions with an interactive test question.',
  },
  {
    topic: 'Linear Algebra & Matrices',
    mode: 'solve',
    category: 'LinearAlgebra',
    label: 'Matrix Diagonalization',
    query: 'Determine if the matrix [[2, 1], [0, 2]] is diagonalizable, and explain why or why not.',
  },
];

interface ShortcutCategory {
  name: string;
  items: { label: string; insert: string }[];
}

const SHORTCUT_CATEGORIES: ShortcutCategory[] = [
  {
    name: 'Common',
    items: [
      { label: '√x', insert: '\\sqrt{x}' },
      { label: 'x²', insert: '^2' },
      { label: 'xⁿ', insert: '^{n}' },
      { label: 'π', insert: '\\pi' },
      { label: 'θ', insert: '\\theta' },
      { label: '±', insert: '\\pm' },
      { label: '∞', insert: '\\infty' },
    ],
  },
  {
    name: 'Calculus',
    items: [
      { label: '∫ dx', insert: '\\int f(x)\\, dx' },
      { label: '∫[a,b]', insert: '\\int_{a}^{b} f(x)\\, dx' },
      { label: 'd/dx', insert: '\\frac{d}{dx}' },
      { label: '∂/∂x', insert: '\\frac{\\partial}{\\partial x}' },
      { label: 'lim', insert: '\\lim_{x \\to 0}' },
      { label: 'Σ', insert: '\\sum_{k=1}^{n}' },
      { label: '∇f', insert: '\\nabla f' },
    ],
  },
  {
    name: 'Algebra',
    items: [
      { label: 'a/b', insert: '\\frac{a}{b}' },
      { label: '≠', insert: '\\neq' },
      { label: '≤', insert: '\\leq' },
      { label: '≥', insert: '\\geq' },
      { label: '≈', insert: '\\approx' },
      { label: '∈', insert: '\\in' },
      { label: '∀', insert: '\\forall' },
      { label: '∃', insert: '\\exists' },
    ],
  },
  {
    name: 'Linear Algebra',
    items: [
      { label: '2×2 Mat', insert: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
      { label: '3×3 Mat', insert: '\\begin{pmatrix} a & b & c \\\\ d & e & f \\\\ g & h & i \\end{pmatrix}' },
      { label: 'det(A)', insert: '\\det(A)' },
      { label: 'λ', insert: '\\lambda' },
      { label: 'v⃗', insert: '\\vec{v}' },
      { label: 'Aᵀ', insert: 'A^T' },
      { label: 'A⁻¹', insert: 'A^{-1}' },
    ],
  },
  {
    name: 'Greek & Physics',
    items: [
      { label: 'α', insert: '\\alpha' },
      { label: 'β', insert: '\\beta' },
      { label: 'γ', insert: '\\gamma' },
      { label: 'δ', insert: '\\delta' },
      { label: 'ε', insert: '\\epsilon' },
      { label: 'σ', insert: '\\sigma' },
      { label: 'ω', insert: '\\omega' },
      { label: 'Δ', insert: '\\Delta' },
    ],
  },
];

const PERSONA_CONFIG: Record<TutorPersona, { label: string; icon: React.FC<{ className?: string }>; desc: string }> = {
  tutor: {
    label: 'Socratic Tutor',
    icon: Lightbulb,
    desc: 'Encouraging, breaks concepts into clear digestible checkpoints, asks insightful questions',
  },
  rigorous: {
    label: 'Professor',
    icon: GraduationCap,
    desc: 'Axiomatic precision, formal theorem hypotheses, edge cases, domain restrictions and proofs',
  },
  intuitive: {
    label: 'Intuitive Guide',
    icon: Compass,
    desc: 'Geometric intuition, real-world analogies, conceptual explanations before algebra',
  },
  exam: {
    label: 'Exam Prep',
    icon: Zap,
    desc: 'High-yield shortcuts, common exam trap warnings, mental verification and time-saving heuristics',
  },
};

const SESSIONS_STORAGE_KEY = 'genmath_ai_sessions_v2';

export const AiAssistantTab: React.FC<AiAssistantTabProps> = ({
  onAddHistory,
  onOpenSteps,
  onPlotGeometry,
  onPlotFunction,
  onNavigateTab,
}) => {
  const { isLight } = useTheme();

  // Multi-session thread state
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem(SESSIONS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    const initSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: 'Mathematics Problem Solving',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      topic: 'General Mathematics',
      mode: 'solve',
      persona: 'tutor',
      messages: [],
    };
    return [initSession];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0]?.id || `session-${Date.now()}`);
  const [sessionDrawerOpen, setSessionDrawerOpen] = useState(false);
  const [sessionSearchQuery, setSessionSearchQuery] = useState('');

  // Active session helper
  const currentSession = useMemo(() => {
    return sessions.find(s => s.id === activeSessionId) || sessions[0];
  }, [sessions, activeSessionId]);

  const messages = currentSession.messages;
  const setMessages = useCallback(
    (updater: React.SetStateAction<ChatMessage[]>) => {
      setSessions(prevSessions => {
        return prevSessions.map(session => {
          if (session.id === activeSessionId) {
            const newMessages = typeof updater === 'function' ? updater(session.messages) : updater;
            let updatedTitle = session.title;
            if (session.title === 'Mathematics Problem Solving' && newMessages.length > 0) {
              const firstUserMsg = newMessages.find(m => m.sender === 'user');
              if (firstUserMsg) {
                const clean = firstUserMsg.text.replace(/[\n\r]+/g, ' ').trim();
                updatedTitle = clean.length > 36 ? clean.substring(0, 36) + '...' : clean;
              }
            }

            return {
              ...session,
              messages: newMessages,
              updatedAt: Date.now(),
              title: updatedTitle,
            };
          }
          return session;
        });
      });
    },
    [activeSessionId]
  );

  // Sync sessions to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // ignore
    }
  }, [sessions]);

  // Mode & Persona state
  const [selectedMode, setSelectedMode] = useState<AssistantMode>(currentSession.mode || 'solve');
  const [selectedPersona, setSelectedPersona] = useState<TutorPersona>(currentSession.persona || 'tutor');
  const [selectedTopic, setSelectedTopic] = useState<string>(currentSession.topic || 'General Mathematics');

  // Sync state if session changes
  useEffect(() => {
    if (currentSession) {
      setSelectedMode(currentSession.mode || 'solve');
      setSelectedPersona(currentSession.persona || 'tutor');
      setSelectedTopic(currentSession.topic || 'General Mathematics');
    }
  }, [activeSessionId, currentSession]);

  const [inputQuery, setInputQuery] = useState('');
  const [selectedPresetCategory, setSelectedPresetCategory] = useState<string>('All');
  const [activeShortcutTab, setActiveShortcutTab] = useState<string>('Common');
  const [isLoading, setIsLoading] = useState(false);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});
  const [completedSteps, setCompletedSteps] = useState<Record<string, Record<number, boolean>>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Photo Question Upload State
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // Voice Speech Recognition State
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Text to Speech State
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Container refs for scroll handling
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Floating scroll-to-bottom indicator
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);

  const handleMessagesScroll = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    const isScrolledUp = scrollHeight - scrollTop - clientHeight > 140;
    setShowScrollBottomBtn(isScrolledUp);
  };

  // Initialize Speech Recognition with mathematical transcription
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        setSpeechSupported(true);
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: any) => {
          let transcript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
          }
          if (transcript) {
            const formatted = formatSpokenMathTranscript(transcript);
            setInputQuery(prev => (prev ? prev + ' ' + formatted : formatted));
          }
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognition.onerror = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
      }
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleToggleVoice = () => {
    if (!recognitionRef.current) {
      showToast('Speech recognition not supported in this browser');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        showToast('Listening... Speak your math problem or formula');
      } catch (err) {
        console.warn('Voice recognition error:', err);
        setIsListening(false);
      }
    }
  };

  const handleToggleSpeak = (msg: ChatMessage) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      showToast('Speech synthesis not available');
      return;
    }

    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanSpeech =
      (msg.finalAnswer ? `The answer is ${msg.finalAnswer}. ` : '') +
      msg.text
        .replace(/\$\$[\s\S]*?\$\$/g, ' mathematical equation ')
        .replace(/\$([^\$]+)\$/g, '$1')
        .replace(/[#*`_~]/g, '')
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 over $2')
        .replace(/\\sqrt\{([^}]+)\}/g, 'square root of $1')
        .replace(/\\int/g, 'integral')
        .replace(/\\sum/g, 'sum')
        .replace(/\\infty/g, 'infinity');

    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);

    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const scrollToBottom = useCallback((smooth = true) => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
      setShowScrollBottomBtn(false);
    }
  }, []);

  useEffect(() => {
    scrollToBottom(true);
  }, [messages, isLoading, scrollToBottom]);

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Please upload an image file (PNG, JPG, WebP)');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const result = e.target?.result as string;
      setPhotoBase64(result);
      setPhotoFileName(file.name);
      showToast('Math problem photo attached');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processImageFile(files[0]);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          processImageFile(file);
          break;
        }
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleCreateNewSession = () => {
    const newSession: ChatSession = {
      id: `session-${Date.now()}`,
      title: 'New Study Thread',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      topic: selectedTopic,
      mode: selectedMode,
      persona: selectedPersona,
      messages: [],
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setSessionDrawerOpen(false);
    showToast('New study thread started');
  };

  const handleDeleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sessions.length <= 1) {
      showToast('Cannot delete the only chat session');
      return;
    }
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      const remaining = sessions.filter(s => s.id !== sessionId);
      setActiveSessionId(remaining[0].id);
    }
    showToast('Thread removed');
  };

  const handleSendQuery = async (
    queryText?: string,
    overrideMode?: AssistantMode,
    overridePersona?: TutorPersona
  ) => {
    const q = (queryText !== undefined ? queryText : inputQuery).trim();
    if ((!q && !photoBase64) || isLoading) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    const currentMode = overrideMode || selectedMode;
    const currentPersona = overridePersona || selectedPersona;
    const currentPhoto = photoBase64;
    const displayText = q || 'Please analyze and solve the mathematical problem shown in the photo with complete derivations.';

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: displayText,
      image: currentPhoto || undefined,
      mode: currentMode,
      topic: selectedTopic,
      persona: currentPersona,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputQuery('');
    setPhotoBase64(null);
    setPhotoFileName('');
    setIsLoading(true);

    try {
      const historyPayload = messages.slice(-6).map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        content: m.text,
      }));

      const response = await fetch('/api/ai-assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: displayText,
          history: historyPayload,
          mode: currentMode,
          topic: selectedTopic,
          persona: currentPersona,
          image: currentPhoto,
        }),
      });

      const data = await response.json();

      if (data.success && data.result) {
        const result = data.result;
        const assistantMessage: ChatMessage = {
          id: `ast-${Date.now()}`,
          sender: 'assistant',
          text: result.reply || 'Here is the step-by-step analysis of your question:',
          mode: currentMode,
          topic: selectedTopic,
          persona: currentPersona,
          finalAnswer: result.finalAnswer,
          keyInsight: result.keyInsight,
          alternativeMethod: result.alternativeMethod,
          commonPitfall: result.commonPitfall,
          verification: result.verification,
          steps: result.steps || [],
          suggestedFollowUps: result.suggestedFollowUps || [],
          interactiveQuiz: result.interactiveQuiz || null,
          bridgeAction: result.bridgeAction || null,
          plotData: result.plotData || null,
          reaction: null,
          timestamp: Date.now(),
        };

        setMessages(prev => [...prev, assistantMessage]);

        if (result.steps && result.steps.length > 0) {
          setExpandedSteps(prev => ({ ...prev, [assistantMessage.id]: true }));
        }
      } else {
        const errorMsg: ChatMessage = {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: `### Solver Notice\n\nCould not process this problem. ${data.error || 'Please check your input or connection.'}`,
          timestamp: Date.now(),
        };
        setMessages(prev => [...prev, errorMsg]);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: `### Connection Notice\n\nCould not reach the AI math service: ${message}. You can retry or test local calculus/matrix tabs.`,
        timestamp: Date.now(),
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShortcutInsert = (insertText: string) => {
    if (!textareaRef.current) return;
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const current = inputQuery;
    const updated = current.substring(0, start) + insertText + current.substring(end);
    setInputQuery(updated);
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + insertText.length;
      }
    }, 10);
  };

  const handleToggleSteps = (id: string) => {
    setExpandedSteps(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleStepComplete = (msgId: string, stepNumber: number) => {
    setCompletedSteps(prev => {
      const msgSteps = prev[msgId] || {};
      return {
        ...prev,
        [msgId]: {
          ...msgSteps,
          [stepNumber]: !msgSteps[stepNumber],
        },
      };
    });
  };

  const handleCopySolution = (msg: ChatMessage) => {
    const fullText = `Problem: ${msg.text}\nAnswer: ${msg.finalAnswer || ''}\n\nSteps:\n${
      msg.steps?.map(s => `${s.step}. ${s.title}: ${s.explanation} [${s.latex || ''}]`).join('\n') || ''
    }`;
    navigator.clipboard.writeText(fullText);
    setCopiedId(msg.id);
    showToast('Full solution copied');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveToHistory = (msg: ChatMessage, questionText: string) => {
    onAddHistory({
      expression: questionText,
      result: msg.finalAnswer || 'See detailed steps',
      latex: msg.finalAnswer || undefined,
      category: 'solver',
      steps: msg.steps,
    });
    setSavedId(msg.id);
    showToast('Saved to history');
    setTimeout(() => setSavedId(null), 2000);
  };

  const handlePlotFromMessage = (plotData: ChatMessage['plotData']) => {
    if (!plotData) return;

    if (plotData.shapes && plotData.shapes.length > 0 && onPlotGeometry) {
      onPlotGeometry(plotData.shapes);
      showToast('Geometric shapes plotted on Graph tab');
    }
    if (plotData.functionExpressions && plotData.functionExpressions.length > 0 && onPlotFunction) {
      onPlotFunction(plotData.functionExpressions[0]);
      showToast('Function plotted on Graph tab');
    }
  };

  const handleReaction = (msgId: string, reaction: 'helpful' | 'unhelpful') => {
    setMessages(prev =>
      prev.map(m => (m.id === msgId ? { ...m, reaction: m.reaction === reaction ? null : reaction } : m))
    );
    showToast(reaction === 'helpful' ? 'Marked as helpful 👍' : 'Feedback noted 👎');
  };

  const handleEditUserQuestion = (text: string) => {
    setInputQuery(text);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
    showToast('Question loaded into input');
  };

  const handleResetChat = () => {
    if (messages.length > 0 && !window.confirm('Clear messages in this conversation thread?')) {
      return;
    }
    if (speakingId && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
    }
    setMessages([]);
    setInputQuery('');
    setPhotoBase64(null);
    setPhotoFileName('');
    showToast('Thread cleared');
  };

  const handleExportChat = () => {
    if (messages.length === 0) return;
    let md = `# GenMath AI Studio Math Session: ${currentSession.title}\n*Exported on ${new Date().toLocaleString()}*\n*Persona: ${PERSONA_CONFIG[selectedPersona].label} | Mode: ${selectedMode}*\n\n---\n\n`;
    messages.forEach(m => {
      const role = m.sender === 'user' ? '👤 User' : '🤖 GenMath AI Assistant';
      md += `### ${role} (${m.mode ? m.mode.toUpperCase() : 'Query'})\n\n`;
      md += `${m.text}\n\n`;
      if (m.finalAnswer && m.finalAnswer !== 'N/A') {
        md += `**Final Answer:**\n$$${m.finalAnswer}$$\n\n`;
      }
      if (m.steps && m.steps.length > 0) {
        md += `**Derivation Steps:**\n`;
        m.steps.forEach(s => {
          md += `1. **${s.title}**: ${s.explanation}\n   $$${s.latex}$$\n`;
        });
        md += `\n`;
      }
      md += `---\n\n`;
    });

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `genmath_ai_${currentSession.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Transcript downloaded as Markdown');
  };

  const hasMathMarkup = useMemo(() => {
    if (!inputQuery) return false;
    return /[\^_\\]|\$.*?\$|\\frac|\\sqrt|\\int|\\lim|\b(sin|cos|tan|log|ln)\b/.test(inputQuery);
  }, [inputQuery]);

  const cleanPreviewLatex = useMemo(() => {
    if (!hasMathMarkup) return '';
    const trimmed = inputQuery.trim();
    if (trimmed.startsWith('$') && trimmed.endsWith('$')) {
      return trimmed.replace(/^\$+|\$+$/g, '');
    }
    return trimmed;
  }, [inputQuery, hasMathMarkup]);

  const filteredPresets = useMemo(() => {
    if (selectedPresetCategory === 'All') return PRESET_QUESTIONS;
    return PRESET_QUESTIONS.filter(p => p.category === selectedPresetCategory);
  }, [selectedPresetCategory]);

  const filteredSessions = useMemo(() => {
    if (!sessionSearchQuery.trim()) return sessions;
    const q = sessionSearchQuery.toLowerCase();
    return sessions.filter(
      s => s.title.toLowerCase().includes(q) || s.topic.toLowerCase().includes(q)
    );
  }, [sessions, sessionSearchQuery]);

  return (
    <div
      className={`flex flex-1 flex-col h-full min-h-0 w-full max-w-6xl mx-auto p-2 sm:p-3 sm:pb-4 gap-2.5 overflow-hidden transition-colors duration-200 ${
        isLight ? 'text-slate-900' : 'bg-slate-950 text-slate-100'
      }`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-6 z-50 flex items-center gap-2 rounded-xl bg-slate-900/95 border border-indigo-500/40 px-3.5 py-2 text-xs font-medium text-indigo-300 shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-top-2 duration-150">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Clean Top Header Control Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3 py-2 shrink-0 transition-colors duration-200 ${
          isLight ? 'border-slate-200/90 bg-white text-slate-800 shadow-2xs' : 'border-slate-800/80 bg-slate-900/80 backdrop-blur-md shadow-xs text-slate-100'
        }`}
      >
        {/* Left: Study Thread Dropdown & New Thread Button */}
        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={() => setSessionDrawerOpen(prev => !prev)}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                : 'border-slate-700/80 bg-slate-950/80 text-slate-200 hover:bg-slate-800'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span className="max-w-[130px] sm:max-w-[200px] truncate">{currentSession.title}</span>
            <span className="text-[11px] text-slate-400">({messages.length})</span>
            <ChevronDown className={`h-3 w-3 text-slate-400 transition-transform ${sessionDrawerOpen ? 'rotate-180' : ''}`} />
          </button>

          <button
            onClick={handleCreateNewSession}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium transition active:scale-95 cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                : 'border-slate-700/80 bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
            title="Start a new problem thread"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Thread</span>
          </button>

          {/* Session Switcher Popover */}
          {sessionDrawerOpen && (
            <div
              className={`absolute top-10 left-0 z-40 w-72 sm:w-80 rounded-xl border p-3 shadow-xl backdrop-blur-md animate-in fade-in zoom-in-95 duration-150 ${
                isLight ? 'border-slate-200 bg-white/98 text-slate-800' : 'border-slate-800 bg-slate-900/98 text-slate-100'
              }`}
            >
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-current/10">
                <span className="text-xs font-semibold">Your Problem Threads</span>
                <button
                  onClick={() => setSessionDrawerOpen(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={sessionSearchQuery}
                  onChange={e => setSessionSearchQuery(e.target.value)}
                  placeholder="Search threads..."
                  className={`w-full rounded-lg border pl-8 pr-2.5 py-1 text-xs focus:outline-hidden ${
                    isLight ? 'border-slate-200 bg-slate-50 focus:border-indigo-400' : 'border-slate-800 bg-slate-950 focus:border-indigo-400'
                  }`}
                />
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1 pr-1 chat-scroll-container">
                {filteredSessions.map(s => {
                  const isActive = s.id === activeSessionId;
                  return (
                    <div
                      key={s.id}
                      onClick={() => {
                        setActiveSessionId(s.id);
                        setSessionDrawerOpen(false);
                      }}
                      className={`group flex items-center justify-between gap-2 rounded-lg p-2 text-xs transition cursor-pointer ${
                        isActive
                          ? isLight
                            ? 'bg-indigo-50/80 border border-indigo-200 text-indigo-900 font-medium'
                            : 'bg-indigo-950/50 border border-indigo-500/40 text-indigo-200 font-medium'
                          : isLight
                          ? 'hover:bg-slate-100 text-slate-700'
                          : 'hover:bg-slate-800/60 text-slate-300'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-xs">{s.title}</div>
                        <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                          <span>{s.topic.split(' ')[0]}</span>
                          <span>·</span>
                          <span>{s.messages.length} msgs</span>
                        </div>
                      </div>

                      {sessions.length > 1 && (
                        <button
                          onClick={e => handleDeleteSession(s.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                          title="Delete thread"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Center: Clean Segmented Mode Selector */}
        <div
          className={`flex items-center p-0.5 rounded-lg border text-xs font-medium ${
            isLight ? 'border-slate-200 bg-slate-100 text-slate-600' : 'border-slate-800 bg-slate-950 text-slate-400'
          }`}
        >
          <button
            onClick={() => setSelectedMode('solve')}
            className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
              selectedMode === 'solve'
                ? isLight
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'bg-slate-800 text-white shadow-2xs font-semibold'
                : 'hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Solver
          </button>
          <button
            onClick={() => setSelectedMode('hint')}
            className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
              selectedMode === 'hint'
                ? isLight
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'bg-slate-800 text-white shadow-2xs font-semibold'
                : 'hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Hints
          </button>
          <button
            onClick={() => setSelectedMode('concept')}
            className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
              selectedMode === 'concept'
                ? isLight
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'bg-slate-800 text-white shadow-2xs font-semibold'
                : 'hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Theory
          </button>
          <button
            onClick={() => setSelectedMode('practice')}
            className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
              selectedMode === 'practice'
                ? isLight
                  ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                  : 'bg-slate-800 text-white shadow-2xs font-semibold'
                : 'hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Practice
          </button>
        </div>

        {/* Right: Persona Selector, Topic & Actions */}
        <div className="flex items-center gap-1.5">
          {/* Persona selector */}
          <select
            value={selectedPersona}
            onChange={e => setSelectedPersona(e.target.value as TutorPersona)}
            className={`rounded-lg border px-2 py-1 text-xs font-medium focus:outline-hidden cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 focus:border-indigo-500'
                : 'border-slate-800 bg-slate-950 text-slate-300 focus:border-indigo-500'
            }`}
            title="Choose pedagogical persona"
          >
            <option value="tutor">Persona: Tutor</option>
            <option value="rigorous">Persona: Professor</option>
            <option value="intuitive">Persona: Intuitive</option>
            <option value="exam">Persona: Exam Prep</option>
          </select>

          {/* Topic selector */}
          <select
            value={selectedTopic}
            onChange={e => setSelectedTopic(e.target.value)}
            className={`hidden md:block rounded-lg border px-2 py-1 text-xs font-medium focus:outline-hidden cursor-pointer ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 focus:border-indigo-500'
                : 'border-slate-800 bg-slate-950 text-slate-300 focus:border-indigo-500'
            }`}
          >
            {TOPICS.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <div className="flex items-center gap-1 border-l pl-1.5 border-current/15">
              <button
                onClick={handleExportChat}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  isLight
                    ? 'border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    : 'border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title="Export transcript as Markdown"
              >
                <Download className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={handleResetChat}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  isLight
                    ? 'border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
                    : 'border-slate-800 text-slate-400 hover:bg-rose-950/20 hover:text-rose-400 hover:border-rose-800'
                }`}
                title="Clear current thread"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Conversation Container */}
      <div
        className={`relative flex flex-1 flex-col min-h-0 overflow-hidden rounded-2xl border transition-colors duration-200 ${
          isLight
            ? 'border-slate-200/90 bg-slate-50/50 text-slate-800 shadow-xs'
            : 'border-slate-800/80 bg-slate-950 text-slate-100 shadow-sm'
        }`}
      >
        {/* Messages Scrollable List */}
        <div
          ref={messagesContainerRef}
          onScroll={handleMessagesScroll}
          className="flex-1 min-h-0 overflow-y-auto chat-scroll-container p-3 sm:p-6 space-y-5 select-text"
        >
          {/* Welcome Screen when no messages */}
          {messages.length === 0 ? (
            <div className="py-8 sm:py-12 max-w-2xl mx-auto space-y-6 select-none">
              <div className="text-center space-y-2">
                <div
                  className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border ${
                    isLight
                      ? 'bg-white border-slate-200 text-indigo-600 shadow-xs'
                      : 'bg-slate-900 border-slate-800 text-indigo-400'
                  }`}
                >
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className={`text-lg sm:text-xl font-bold tracking-tight ${isLight ? 'text-slate-900' : 'text-white'}`}>
                  Mathematics Problem Solver & Tutor
                </h3>
                <p className={`text-xs sm:text-sm max-w-md mx-auto leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Ask any problem, dictate with voice recognition, attach question photos, or generate step-by-step proofs with interactive plotting.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1 text-xs text-slate-500">
                  <span>Persona: {PERSONA_CONFIG[selectedPersona].label}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedTopic}</span>
                </div>
              </div>

              {/* Category Filter Pills for Presets */}
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                {['All', 'Calculus', 'Geometry', 'LinearAlgebra', 'DiffEq', 'Algebra'].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedPresetCategory(cat)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      selectedPresetCategory === cat
                        ? isLight
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-white text-slate-900 shadow-2xs font-semibold'
                        : isLight
                        ? 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        : 'bg-slate-900 border border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Subject Starter Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {filteredPresets.slice(0, 4).map((preset, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedTopic(preset.topic);
                      setSelectedMode(preset.mode);
                      handleSendQuery(preset.query, preset.mode);
                    }}
                    className={`group cursor-pointer rounded-xl border p-3.5 transition active:scale-98 flex flex-col justify-between ${
                      isLight
                        ? 'border-slate-200/90 bg-white hover:border-slate-400 text-slate-800 shadow-2xs'
                        : 'border-slate-800/80 bg-slate-900/60 hover:border-slate-700 text-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{preset.category}</span>
                        <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5 text-slate-400" />
                      </div>
                      <h4 className="text-xs font-semibold mb-1 text-slate-900 dark:text-slate-100">
                        {preset.label}
                      </h4>
                      <p className="text-[12px] leading-relaxed font-mono text-slate-500 dark:text-slate-400 line-clamp-2">
                        {preset.query}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, index) => {
              const isUser = msg.sender === 'user';
              const previousUserMessage =
                messages
                  .slice(0, index)
                  .reverse()
                  .find(m => m.sender === 'user')?.text || '';

              const isSpeakingThis = speakingId === msg.id;
              const msgStepsStatus = completedSteps[msg.id] || {};

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'} animate-in fade-in duration-150`}
                >
                  {!isUser && (
                    <div
                      className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border mt-0.5 shadow-2xs ${
                        isLight
                          ? 'bg-white border-slate-200 text-indigo-600'
                          : 'bg-slate-900 border-slate-800 text-indigo-400'
                      }`}
                    >
                      <Sparkles className="h-4 w-4" />
                    </div>
                  )}

                  <div
                    className={`transition select-text ${
                      isUser
                        ? `max-w-[88%] sm:max-w-[80%] rounded-2xl rounded-tr-xs px-4 py-3 sm:px-5 sm:py-3.5 ${
                            isLight
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'bg-indigo-600/90 text-white shadow-md shadow-indigo-950/30'
                          }`
                        : `flex-1 min-w-0 max-w-[95%] sm:max-w-[90%] rounded-2xl rounded-tl-xs p-4 sm:p-5 border ${
                            isLight
                              ? 'bg-white border-slate-200/90 text-slate-800 shadow-2xs'
                              : 'bg-slate-900/90 border-slate-800/80 text-slate-100 shadow-sm'
                          }`
                    }`}
                  >
                    {/* Assistant Metadata Line */}
                    {!isUser && (
                      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-current/10 pb-2">
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
                            {msg.mode === 'solve'
                              ? 'Solution'
                              : msg.mode === 'hint'
                              ? 'Guided Hint'
                              : msg.mode === 'concept'
                              ? 'Theory & Proof'
                              : msg.mode === 'practice'
                              ? 'Practice'
                              : msg.mode === 'simplify'
                              ? 'Intuitive Breakdown'
                              : msg.mode}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span>{msg.topic}</span>
                          {msg.persona && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                              <span>{PERSONA_CONFIG[msg.persona]?.label || msg.persona}</span>
                            </>
                          )}
                        </div>

                        {/* Read Aloud Button */}
                        <button
                          onClick={() => handleToggleSpeak(msg)}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                            isSpeakingThis
                              ? 'bg-rose-500 text-white animate-pulse'
                              : isLight
                              ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                          }`}
                          title={isSpeakingThis ? 'Stop audio' : 'Read explanation aloud'}
                        >
                          {isSpeakingThis ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          <span>{isSpeakingThis ? 'Stop' : 'Listen'}</span>
                        </button>
                      </div>
                    )}

                    {/* User Content */}
                    {isUser ? (
                      <div className="space-y-2">
                        {msg.image && (
                          <div className="overflow-hidden rounded-xl border border-white/20 max-w-sm p-1 bg-black/20">
                            <img
                              src={msg.image}
                              alt="Attached math problem"
                              className="max-h-60 w-auto object-contain rounded-lg"
                            />
                          </div>
                        )}
                        <div className="text-[14px] sm:text-[14.5px] font-normal leading-[1.65] whitespace-pre-wrap">
                          {msg.text}
                        </div>

                        {/* Edit User Question Action */}
                        <div className="flex items-center justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => handleEditUserQuestion(msg.text)}
                            className="flex items-center gap-1 text-[11px] text-white/70 hover:text-white transition cursor-pointer"
                            title="Edit this question"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 font-sans">
                        {/* Primary Explanation Body */}
                        <AiMathResponse content={msg.text} />

                        {/* Quiet Callout: Key Intuition */}
                        {msg.keyInsight && (
                          <div
                            className={`my-3 pl-3.5 py-2.5 border-l-2 text-[13px] leading-relaxed rounded-r-xl transition ${
                              isLight
                                ? 'border-indigo-500 bg-indigo-50/40 text-slate-800'
                                : 'border-indigo-400 bg-indigo-950/25 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400 mb-0.5 text-xs">
                              <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                              <span>Key Intuition</span>
                            </div>
                            <div className="text-[13px]">{msg.keyInsight}</div>
                          </div>
                        )}

                        {/* Quiet Callout: Common Pitfall */}
                        {msg.commonPitfall && (
                          <div
                            className={`my-3 pl-3.5 py-2.5 border-l-2 text-[13px] leading-relaxed rounded-r-xl transition ${
                              isLight
                                ? 'border-amber-500 bg-amber-50/40 text-slate-800'
                                : 'border-amber-400 bg-amber-950/25 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400 mb-0.5 text-xs">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>Common Pitfall</span>
                            </div>
                            <div className="text-[13px]">{msg.commonPitfall}</div>
                          </div>
                        )}

                        {/* Quiet Callout: Alternative Method */}
                        {msg.alternativeMethod && (
                          <div
                            className={`my-3 pl-3.5 py-2.5 border-l-2 text-[13px] leading-relaxed rounded-r-xl transition ${
                              isLight
                                ? 'border-purple-500 bg-purple-50/40 text-slate-800'
                                : 'border-purple-400 bg-purple-950/25 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold text-purple-600 dark:text-purple-400 mb-0.5 text-xs">
                              <Compass className="h-3.5 w-3.5 shrink-0" />
                              <span>Alternative Method</span>
                            </div>
                            <div className="text-[13px]">{msg.alternativeMethod}</div>
                          </div>
                        )}

                        {/* Quiet Callout: Verification */}
                        {msg.verification && (
                          <div
                            className={`my-3 pl-3.5 py-2.5 border-l-2 text-[13px] leading-relaxed rounded-r-xl transition ${
                              isLight
                                ? 'border-emerald-500 bg-emerald-50/40 text-slate-800'
                                : 'border-emerald-400 bg-emerald-950/25 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400 mb-0.5 text-xs">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Verification Check</span>
                            </div>
                            <div className="text-[13px]">{msg.verification}</div>
                          </div>
                        )}

                        {/* Interactive Quiz Component if available */}
                        {msg.interactiveQuiz && (
                          <div className="pt-2">
                            <AiQuizCard
                              quiz={msg.interactiveQuiz}
                              onAskFollowUp={prompt => handleSendQuery(prompt, 'solve')}
                              onTryAnother={() =>
                                handleSendQuery(
                                  `Give me another practice question or drill testing the same concept as "${previousUserMessage || msg.text}". Include interactive choices.`,
                                  'practice'
                                )
                              }
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Final Answer Banner */}
                    {msg.finalAnswer && msg.finalAnswer !== 'N/A' && (
                      <div
                        className={`my-3.5 rounded-xl border p-3.5 transition ${
                          isLight
                            ? 'border-slate-200 bg-slate-50/70 text-slate-900 shadow-2xs'
                            : 'border-slate-800 bg-slate-950/60 text-slate-100 shadow-xs'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Final Result
                          </span>
                          {onNavigateTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab('calculator', msg.finalAnswer)}
                              className={`flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border transition cursor-pointer ${
                                isLight
                                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                              }`}
                              title="Send to Calculator"
                            >
                              <Calculator className="h-3 w-3" />
                              <span>To Calculator</span>
                            </button>
                          )}
                        </div>
                        <div className="py-1 overflow-x-auto text-center sm:text-left">
                          <MathView
                            math={msg.finalAnswer}
                            displayMode
                            className={`text-base font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}
                          />
                        </div>
                      </div>
                    )}

                    {/* Step-by-Step Derivation Accordion */}
                    {msg.steps && msg.steps.length > 0 && (
                      <div className={`mt-3.5 border-t pt-2.5 ${isLight ? 'border-slate-200/80' : 'border-slate-800/80'}`}>
                        <button
                          onClick={() => handleToggleSteps(msg.id)}
                          className={`flex w-full items-center justify-between py-1 text-xs font-semibold transition cursor-pointer ${
                            isLight ? 'text-slate-700 hover:text-slate-900' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <Atom className="h-3.5 w-3.5 text-indigo-500" />
                            <span>Step-by-Step Derivation ({msg.steps.length} Steps)</span>
                          </span>
                          {expandedSteps[msg.id] ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </button>

                        {expandedSteps[msg.id] && (
                          <div className="mt-2.5 space-y-2">
                            {msg.steps.map(step => {
                              const isStepDone = Boolean(msgStepsStatus[step.step]);
                              return (
                                <div
                                  key={step.step}
                                  className={`rounded-xl border p-3 transition ${
                                    isStepDone
                                      ? isLight
                                        ? 'border-emerald-200 bg-emerald-50/40'
                                        : 'border-emerald-500/30 bg-emerald-950/20'
                                      : isLight
                                      ? 'border-slate-200/80 bg-slate-50/40'
                                      : 'border-slate-800/80 bg-slate-950/40'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-xs font-semibold">
                                      <button
                                        type="button"
                                        onClick={() => handleToggleStepComplete(msg.id, step.step)}
                                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                                          isStepDone
                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                            : isLight
                                            ? 'border-slate-300 bg-white text-slate-600 hover:border-emerald-500'
                                            : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-400'
                                        }`}
                                        title={isStepDone ? 'Mark unread' : 'Mark as understood'}
                                      >
                                        {isStepDone ? <Check className="h-3 w-3" /> : step.step}
                                      </button>
                                      <span>{step.title}</span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const prompt = `Please explain Step ${step.step} ("${step.title}") in thorough detail: ${step.explanation}. Why does this step hold mathematically?`;
                                        handleSendQuery(prompt, 'solve');
                                      }}
                                      className={`text-[11px] font-medium px-2 py-0.5 rounded-md border transition cursor-pointer ${
                                        isLight
                                          ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                          : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                                      }`}
                                    >
                                      Explain Step
                                    </button>
                                  </div>

                                  {step.latex && (
                                    <div className="my-2 overflow-x-auto py-1">
                                      <MathView
                                        math={step.latex}
                                        displayMode
                                        className="text-sm font-medium"
                                      />
                                    </div>
                                  )}
                                  {step.explanation && (
                                    <div className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 font-normal">
                                      {step.explanation}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action Bar for Assistant Messages */}
                    {!isUser && (
                      <div
                        className={`mt-3.5 space-y-2 border-t pt-2.5 ${
                          isLight ? 'border-slate-200/80' : 'border-slate-800/80'
                        }`}
                      >
                        {/* Follow-up Prompts */}
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <button
                            onClick={() =>
                              handleSendQuery(
                                `Can you explain "${previousUserMessage || msg.text}" in simpler, intuitive everyday terms with beginner-friendly metaphors?`,
                                'simplify'
                              )
                            }
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 cursor-pointer ${
                              isLight
                                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <Sparkles className="h-3 w-3 text-indigo-500" />
                            <span>Explain Simpler</span>
                          </button>

                          <button
                            onClick={() =>
                              handleSendQuery(
                                `What is an alternative mathematical method to solve "${previousUserMessage || msg.text}"?`,
                                'alternative'
                              )
                            }
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 cursor-pointer ${
                              isLight
                                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <Compass className="h-3 w-3 text-indigo-500" />
                            <span>Alternative Method</span>
                          </button>

                          <button
                            onClick={() =>
                              handleSendQuery(
                                `Give me a similar practice problem testing the same concepts as "${previousUserMessage || msg.text}". Include interactive quiz check.`,
                                'practice'
                              )
                            }
                            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition active:scale-95 cursor-pointer ${
                              isLight
                                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <Target className="h-3 w-3 text-indigo-500" />
                            <span>Practice Drill</span>
                          </button>

                          {msg.plotData?.hasGraphable && (
                            <button
                              onClick={() => handlePlotFromMessage(msg.plotData)}
                              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold active:scale-95 transition cursor-pointer ${
                                isLight
                                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                                  : 'border-indigo-500/40 bg-indigo-950/40 text-indigo-300 hover:bg-indigo-900/50'
                              }`}
                            >
                              <LineChart className="h-3 w-3" />
                              <span>Plot on Graph</span>
                            </button>
                          )}
                        </div>

                        {/* Standard Utilities & Feedback */}
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                          <div className="flex items-center gap-2">
                            {msg.steps && msg.steps.length > 0 && (
                              <button
                                onClick={() =>
                                  onOpenSteps(
                                    'AI Solution Proof',
                                    previousUserMessage || 'Problem',
                                    msg.finalAnswer || '',
                                    msg.steps || [],
                                    msg.topic
                                  )
                                }
                                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                                  isLight
                                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                                }`}
                              >
                                <ExternalLink className="h-3 w-3 text-slate-400" />
                                <span>Fullscreen Proof</span>
                              </button>
                            )}

                            <button
                              onClick={() => handleSaveToHistory(msg, previousUserMessage || 'Math Question')}
                              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                                isLight
                                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {savedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-500" />
                                  <span className="text-emerald-600 font-medium">Saved</span>
                                </>
                              ) : (
                                <>
                                  <BookmarkPlus className="h-3 w-3 text-slate-400" />
                                  <span>Save</span>
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => handleCopySolution(msg)}
                              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                                isLight
                                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-500" />
                                  <span className="text-emerald-600 font-medium">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3 text-slate-400" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Reaction buttons */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleReaction(msg.id, 'helpful')}
                              className={`p-1.5 rounded-lg border transition cursor-pointer active:scale-90 ${
                                msg.reaction === 'helpful'
                                  ? 'bg-emerald-500 text-white border-emerald-500'
                                  : isLight
                                  ? 'border-slate-200 hover:bg-slate-100 text-slate-500'
                                  : 'border-slate-800 hover:bg-slate-800 text-slate-400'
                              }`}
                              title="Helpful"
                            >
                              <ThumbsUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReaction(msg.id, 'unhelpful')}
                              className={`p-1.5 rounded-lg border transition cursor-pointer active:scale-90 ${
                                msg.reaction === 'unhelpful'
                                  ? 'bg-rose-500 text-white border-rose-500'
                                  : isLight
                                  ? 'border-slate-200 hover:bg-slate-100 text-slate-500'
                                  : 'border-slate-800 hover:bg-slate-800 text-slate-400'
                              }`}
                              title="Needs clarification"
                            >
                              <ThumbsDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Suggested Follow-ups */}
                    {msg.suggestedFollowUps && msg.suggestedFollowUps.length > 0 && (
                      <div className={`mt-3 border-t pt-2.5 ${isLight ? 'border-slate-200/80' : 'border-slate-800/80'}`}>
                        <div className="mb-1.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                          <Lightbulb className="h-3 w-3 text-amber-500" />
                          <span>Suggested Next Questions:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestedFollowUps.map((q, qIdx) => (
                            <button
                              key={qIdx}
                              onClick={() => handleSendQuery(q)}
                              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition cursor-pointer active:scale-95 ${
                                isLight
                                  ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white hover:border-slate-300'
                                  : 'border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-900 hover:border-slate-700'
                              }`}
                            >
                              <span>{q}</span>
                              <ArrowRight className="h-3 w-3 text-slate-400" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div
                      className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border mt-0.5 text-xs font-semibold shadow-2xs ${
                        isLight ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-slate-800 text-slate-200 border-slate-700'
                      }`}
                    >
                      <span>You</span>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Loading Skeleton */}
          {isLoading && (
            <div className="animate-in fade-in duration-150">
              <AiLoadingSkeleton topic={selectedTopic} mode={selectedMode} />
            </div>
          )}
        </div>

        {/* Floating Scroll to Bottom Button */}
        {showScrollBottomBtn && (
          <button
            type="button"
            onClick={() => scrollToBottom(true)}
            className={`absolute bottom-3 right-4 z-20 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-md transition active:scale-95 cursor-pointer animate-in fade-in zoom-in-90 duration-150 ${
              isLight
                ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <ArrowDown className="h-3.5 w-3.5" />
            <span>Latest message</span>
          </button>
        )}

        {/* Compact Templates Strip */}
        <div
          className={`border-t px-3 py-1.5 shrink-0 transition-colors ${
            isLight ? 'border-slate-200/80 bg-slate-50/70' : 'border-slate-800/80 bg-slate-900/40'
          }`}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <span className="text-[11px] font-medium text-slate-400 shrink-0 flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-indigo-500" /> Templates:
            </span>
            {PRESET_QUESTIONS.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setSelectedTopic(preset.topic);
                  setSelectedMode(preset.mode);
                  handleSendQuery(preset.query, preset.mode);
                }}
                className={`shrink-0 flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs transition cursor-pointer active:scale-95 ${
                  isLight
                    ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                    : 'border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Input & Math Symbol Bar (Anchored at the bottom) */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-t p-2.5 sm:p-3 shrink-0 transition ${
            isLight
              ? isDraggingFile
                ? 'border-dashed border-indigo-500 bg-indigo-50/50'
                : 'border-slate-200/90 bg-white'
              : isDraggingFile
              ? 'border-dashed border-indigo-500 bg-indigo-950/20'
              : 'border-slate-800 bg-slate-950'
          }`}
        >
          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {/* Photo Attachment Preview */}
          {photoBase64 && (
            <div
              className={`mb-2 flex items-center justify-between rounded-xl border p-2 text-xs ${
                isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <img
                  src={photoBase64}
                  alt="Attached question"
                  className="h-10 w-10 rounded-lg object-cover border border-current/15"
                />
                <div>
                  <div className="font-semibold text-xs flex items-center gap-1">
                    <Camera className="h-3 w-3 text-indigo-500" />
                    <span>Photo Attached</span>
                  </div>
                  <div className="text-[11px] truncate max-w-xs font-mono text-slate-400">
                    {photoFileName || 'problem.png'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPhotoBase64(null);
                  setPhotoFileName('');
                }}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Live Formula Preview Scratchpad */}
          {hasMathMarkup && (
            <div
              className={`mb-2 flex items-center justify-between rounded-lg border p-2 text-xs ${
                isLight ? 'border-slate-200 bg-slate-50 text-slate-800' : 'border-slate-800 bg-slate-900 text-slate-200'
              }`}
            >
              <div className="flex items-center gap-2 overflow-x-auto">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                  Formula Preview:
                </span>
                <div className="overflow-x-auto py-0.5">
                  <MathView math={cleanPreviewLatex} className="text-sm font-medium" />
                </div>
              </div>
            </div>
          )}

          {/* Categorized Math Symbol Bar */}
          <div className="mb-2 flex items-center justify-between gap-1 overflow-x-auto pb-1 text-xs scrollbar-none">
            <div className="flex items-center gap-1 shrink-0">
              {SHORTCUT_CATEGORIES.map(cat => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setActiveShortcutTab(cat.name)}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                    activeShortcutTab === cat.name
                      ? isLight
                        ? 'bg-slate-200 text-slate-900 font-semibold'
                        : 'bg-slate-800 text-white font-semibold'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pl-2">
              {SHORTCUT_CATEGORIES.find(c => c.name === activeShortcutTab)?.items.map((s, sIdx) => (
                <button
                  key={sIdx}
                  type="button"
                  onClick={() => handleShortcutInsert(s.insert)}
                  className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-xs active:scale-95 transition cursor-pointer ${
                    isLight
                      ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Query Input Row */}
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSendQuery();
            }}
            className="flex items-end gap-2"
          >
            {/* Camera Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border active:scale-95 transition touch-manipulation cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
              title="Attach photo or problem image"
            >
              <Camera className="h-4 w-4" />
            </button>

            {/* Speech-to-Text Mic Button */}
            {speechSupported && (
              <button
                type="button"
                onClick={handleToggleVoice}
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border active:scale-95 transition touch-manipulation cursor-pointer ${
                  isListening
                    ? 'border-rose-500 bg-rose-500 text-white animate-pulse shadow-md shadow-rose-500/30'
                    : isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`}
                title={isListening ? 'Click to stop' : 'Speak problem with voice'}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}

            <div className="relative flex-1">
              <textarea
                ref={textareaRef}
                id="ai-question-input"
                rows={2}
                value={inputQuery}
                onPaste={handlePaste}
                onChange={e => setInputQuery(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendQuery();
                  }
                }}
                placeholder={
                  isListening
                    ? 'Listening... speak your math question or formula...'
                    : photoBase64
                    ? 'Add a question or click Send...'
                    : 'Ask any math problem, dictate, paste image, or type LaTeX...'
                }
                className={`w-full resize-none rounded-xl border p-2.5 sm:p-3 text-[14px] leading-relaxed focus:outline-hidden font-sans ${
                  isLight
                    ? 'border-slate-200 bg-slate-50 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white'
                    : 'border-slate-800 bg-slate-900 text-slate-100 placeholder-slate-500 focus:border-indigo-500'
                }`}
              />
            </div>

            <button
              type="submit"
              id="ai-send-btn"
              disabled={(!inputQuery.trim() && !photoBase64) || isLoading}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition touch-manipulation cursor-pointer ${
                isLight
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-indigo-600 hover:bg-indigo-500'
              }`}
              title="Send question"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
