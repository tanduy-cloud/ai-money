/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Message,
  Transaction,
  Goal,
  Recipient,
  NamiPersona,
  NamiEmotion,
  UserMemory
} from './types';
import {
  getNamiSystemPrompt,
  parseTransactionFromResponse
} from './utils/namiPrompts';
import { CharacterView } from './components/CharacterView';
import { themeManager } from './core/ThemeManager';
import { emotionController } from './core/EmotionController';
import ChatInterface from './components/ChatInterface';
import FinanceDashboard from './components/FinanceDashboard';
import TransferModal from './components/TransferModal';
import CameraOcrModal from './components/CameraOcrModal';
import SettingsModal from './components/SettingsModal';
import QrPersonalModal from './components/QrPersonalModal';
import NoVoiceDialog from './components/NoVoiceDialog';
import {
  getBestVietnameseFemaleVoice,
  openAndroidTtsSettings
} from './utils/voiceUtils';
import {
  Sparkles,
  Smartphone,
  Tablet,
  Maximize2,
  Tv,
  Wallet,
  MessageSquare,
  RefreshCw,
  TrendingDown,
  CloudLightning,
  Flame,
  Cloud,
  BarChart3,
  Target,
  Settings,
  Lock,
  Fingerprint,
  QrCode
} from 'lucide-react';

// Path to generated Nami character background image



// Initial states for mock persistence
const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'init-tx-1',
    type: 'income',
    category: 'Salary',
    amount: 15000000,
    description: 'Nhận lương tháng này',
    date: new Date().toISOString(),
  },
  {
    id: 'init-tx-2',
    type: 'expense',
    category: 'Food & Drink',
    amount: 45000,
    description: 'Ăn phở bò buổi trưa',
    date: new Date().toISOString(),
    isAutoParsed: true,
  },
  {
    id: 'init-tx-3',
    type: 'expense',
    category: 'Shopping',
    amount: 520000,
    description: 'Mua áo thun Shopee',
    date: new Date().toISOString(),
  }
];

const INITIAL_GOALS: Goal[] = [
  {
    id: 'goal-1',
    name: 'Quỹ Dự Phòng Khẩn Cấp',
    targetAmount: 5000000,
    currentAmount: 1500000,
    category: 'emergency',
    status: 'active',
  },
  {
    id: 'goal-2',
    name: 'Đầu Tư Chứng Khoán',
    targetAmount: 10000000,
    currentAmount: 3000000,
    category: 'investment',
    status: 'active',
  }
];

const INITIAL_RECIPIENTS: Recipient[] = [
  {
    id: 'rec-1',
    bankId: 'vcb',
    bankName: 'Vietcombank',
    accountNumber: '1023456789',
    accountName: 'NGUYEN THE DUY',
    isFavorite: true,
    isPinned: true,
  },
  {
    id: 'rec-2',
    bankId: 'tcb',
    bankName: 'Techcombank',
    accountNumber: '1903456789012',
    accountName: 'TRAN TRUNG HAI',
    isFavorite: false,
    isPinned: false,
  }
];

const getPersonalizedTitle = (memoryName: string) => {
  const cleanName = (memoryName || '').trim();
  const defaultNames = ['bạn', 'user', 'khách hàng', 'khach hang', 'default', ''];
  if (!cleanName || defaultNames.includes(cleanName.toLowerCase())) {
    return "Sếp Duy";
  }
  if (/^(sếp|sep)\b/i.test(cleanName)) {
    return cleanName;
  }
  return `Sếp ${cleanName}`;
};

const getRandomGreeting = (userName: string) => {
  const title = getPersonalizedTitle(userName);
  const hour = new Date().getHours();
  
  let list: string[] = [];
  if (hour >= 5 && hour < 12) {
    list = [
      `Chào buổi sáng ${title}! ☀️ Chúc anh một ngày làm việc thật hiệu quả.`,
      `Chào buổi sáng ${title}! Hôm nay là một ngày tuyệt vời để cùng em tối ưu hóa tài chính nhen! 🌸`,
      `Chúc ${title} một buổi sáng tràn đầy năng lượng! ☀️ Hôm nay em có thể giúp gì cho anh ạ?`,
      `Chào buổi sáng ngọt ngào gửi tới ${title}! ☕ Chúc anh một ngày mới tràn ngập niềm vui và tài lộc!`
    ];
  } else if (hour >= 12 && hour < 18) {
    list = [
      `Chào buổi chiều ${title}! Hôm nay anh muốn quản lý tài chính hay trò chuyện với em?`,
      `Chào ${title} buổi chiều mát mẻ! Hôm nay công việc của anh vẫn suôn sẻ chứ ạ? 🌸`,
      `Chào buổi chiều ${title}! Em đã sẵn sàng ghi chép chi tiêu mới cho anh rồi nè! 💸`,
      `${title} ơi, chào buổi chiều anh nhen! 😊 Chiều nay có khoản chi tiêu nào cần em ghi sổ không ạ?`
    ];
  } else {
    list = [
      `Chào buổi tối ${title}! 🌙 Hôm nay anh đã chi tiêu gì chưa? Em luôn sẵn sàng hỗ trợ anh.`,
      `Chào buổi tối ấm áp gửi tới ${title}! 🌙 Hôm nay anh có một ngày làm việc tuyệt vời chứ ạ?`,
      `Chúc ${title} một buổi tối thư thái nhen! 🌸 Hôm nay anh muốn xem lại báo cáo chi tiêu của mình không?`,
      `Chào ${title}! Buổi tối mát mẻ và an lành nhé anh. Hôm nay có giao dịch nào cần em tổng hợp không ạ?`
    ];
  }
  
  const randomIndex = Math.floor(Math.random() * list.length);
  return list[randomIndex];
};

export default function App() {
  // Viewports & Views
  const [viewport, setViewport] = useState<'portrait' | 'landscape' | 'full'>('landscape');
  const [activeTab, setActiveTab] = useState<'chat' | 'wallet' | 'stats' | 'goals'>('chat');
  const [leftWidthPercent, setLeftWidthPercent] = useState(45);
  const [isDragging, setIsDragging] = useState(false);
  const [portraitSpacerHeightPercent, setPortraitSpacerHeightPercent] = useState(20);
  const [isDraggingPortrait, setIsDraggingPortrait] = useState(false);
  const deviceContainerRef = useRef<HTMLDivElement>(null);

  // Modals
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isOcrOpen, setIsOcrOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [isQrPersonalOpen, setIsQrPersonalOpen] = useState(false);
  const [prefilledTransferData, setPrefilledTransferData] = useState<{
    bankShortName?: string;
    accountNo?: string;
    accountName?: string;
    amount?: string | number;
    content?: string;
  } | undefined>(undefined);

  // States
  const [persona, setPersona] = useState<NamiPersona>('cute');
    const [isNamiTyping, setIsNamiTyping] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; x: number; y: number }[]>([]);
  const [isNoVoiceDialogOpen, setIsNoVoiceDialogOpen] = useState(false);

  // Persistent Settings
  const [voiceSettings, setVoiceSettings] = useState({
    autoReadEnabled: true,
    selectedVoiceURI: null,
    selectedLanguage: 'vi-VN',
    gender: 'female',
    pitch: 1.45,
    rate: 1.05,
    volume: 1.0,
  });

  
  const [startupSettings, setStartupSettings] = useState({
    playGreeting: true,
    readGreeting: true,
    logoGlow: true,
    onlineStatus: true,
    startupSound: false,
    chatOpacity: 85,
  });

  const [securitySettings, setSecuritySettings] = useState({
    fingerprintAuth: false,
    faceUnlock: false,
    lockOnOpen: false,
    lockAfterExit: false,
  });

  const [bankSettings, setBankSettings] = useState({
    smsTrackingEnabled: true,
    appNotificationTrackingEnabled: true,
    selectedBanks: ['vcb', 'mb', 'bidv', 'tcb', 'acb', 'tpB'],
  });

  // Local data lists
  const [messages, setMessages] = useState<Message[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);

  // Mock sync state indicator
  const [isSyncing, setIsSyncing] = useState(false);

  // User Memory state
  const [userMemory, setUserMemory] = useState<UserMemory>({
    userName: 'Bạn',
    preferredBank: 'Vietcombank',
    savingsGoal: 'Mua Laptop mới',
  });

  // Load cache on startup
  useEffect(() => {
    const cachedMessages = localStorage.getItem('nami_messages');
    const cachedTransactions = localStorage.getItem('nami_transactions');
    const cachedGoals = localStorage.getItem('nami_goals');
    const cachedRecipients = localStorage.getItem('nami_recipients');
    const cachedMemory = localStorage.getItem('nami_memory');
    const cachedPersona = localStorage.getItem('nami_persona');

    let loadedMemory: UserMemory = {
      userName: 'Bạn',
      preferredBank: 'Vietcombank',
      savingsGoal: 'Mua Laptop mới',
    };
    if (cachedMemory) {
      try {
        loadedMemory = JSON.parse(cachedMemory);
        setUserMemory(loadedMemory);
      } catch (e) {
        console.error(e);
      }
    }

    let loadedMessages: Message[] = [];
    if (cachedMessages) {
      try {
        loadedMessages = JSON.parse(cachedMessages);
      } catch (e) {
        console.error(e);
      }
    }

    const hasBeenGreeted = sessionStorage.getItem('nami_session_greeted') === 'true';
    if (!hasBeenGreeted) {
      const greetingText = getRandomGreeting(loadedMemory.userName);
      const greetingMsg: Message = {
        id: 'session-greeting-' + Date.now(),
        role: 'assistant',
        content: greetingText,
        timestamp: new Date().toISOString(),
      };
      const updatedMessages = [...loadedMessages, greetingMsg];
      setMessages(updatedMessages);
      localStorage.setItem('nami_messages', JSON.stringify(updatedMessages));
      sessionStorage.setItem('nami_session_greeted', 'true');
    } else {
      setMessages(loadedMessages);
    }

    if (cachedTransactions) setTransactions(JSON.parse(cachedTransactions));
    else setTransactions(INITIAL_TRANSACTIONS);

    if (cachedGoals) setGoals(JSON.parse(cachedGoals));
    else setGoals(INITIAL_GOALS);

    if (cachedRecipients) setRecipients(JSON.parse(cachedRecipients));
    else setRecipients(INITIAL_RECIPIENTS);

    if (cachedPersona) setPersona(cachedPersona as NamiPersona);

    // Restore voice, security, and bank settings
    const cachedVoice = localStorage.getItem('nami_voice_settings');
    if (cachedVoice) setVoiceSettings(JSON.parse(cachedVoice));

    const cachedSecurity = localStorage.getItem('nami_security_settings');
    if (cachedSecurity) {
      const sec = JSON.parse(cachedSecurity);
      setSecuritySettings(sec);
      if (sec.lockOnOpen) {
        setIsAppLocked(true);
      }
    }

    const cachedBank = localStorage.getItem('nami_bank_settings');
    if (cachedBank) setBankSettings(JSON.parse(cachedBank));

    const cachedStartup = localStorage.getItem('nami_startup_settings');
    if (cachedStartup) {
      try {
        const parsed = JSON.parse(cachedStartup);
        setStartupSettings((prev) => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Auto-detect and select the best Vietnamese female voice on startup
  useEffect(() => {
    let checkCount = 0;
    const detectAndSelectVoice = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const voices = window.speechSynthesis.getVoices();
        
        // If the voices list is empty, sometimes browsers take a moment to load it asynchronously.
        // We will wait for the onvoiceschanged event, but also retry once.
        if (voices.length === 0) {
          checkCount++;
          if (checkCount < 3) {
            setTimeout(detectAndSelectVoice, 500);
          }
          return;
        }

        const bestFemaleVoice = getBestVietnameseFemaleVoice(voices);
        if (bestFemaleVoice) {
          setVoiceSettings((prev) => {
            // Check if current selected voice is still valid in system voices
            const hasExplicitSelection = prev.selectedVoiceURI && voices.some(v => v.voiceURI === prev.selectedVoiceURI);
            
            // If there's no explicitly selected valid voice, or it is set to auto-detect (null/empty),
            // automatically select the best Vietnamese female voice.
            if (!hasExplicitSelection || prev.selectedVoiceURI === null || prev.selectedVoiceURI === '') {
              const updated = {
                ...prev,
                selectedVoiceURI: bestFemaleVoice.voiceURI,
              };
              localStorage.setItem('nami_voice_settings', JSON.stringify(updated));
              return updated;
            }
            return prev;
          });
        } else {
          // No Vietnamese female voice found! Trigger Dialog
          setIsNoVoiceDialogOpen(true);
        }
      }
    };

    // Run detection
    detectAndSelectVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = detectAndSelectVoice;
    }
  }, []);

  // Handle Lock After Exit (Tab hiding)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && securitySettings.lockAfterExit) {
        setIsAppLocked(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [securitySettings.lockAfterExit]);

  // Handle Custom Translucent Auto-Hiding Scrollbars globally
  useEffect(() => {
    const timers = new Map<HTMLElement, NodeJS.Timeout>();

    const handleInteraction = (e: Event) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      // Find the closest scrollable container or check if target is scrollable
      let scrollable: HTMLElement | null = target;
      while (scrollable && scrollable !== document.documentElement && scrollable !== document.body) {
        const style = window.getComputedStyle(scrollable);
        const hasOverflow = style.overflowY === 'auto' || style.overflowY === 'scroll' || 
                            style.overflowX === 'auto' || style.overflowX === 'scroll';
        if (hasOverflow && (scrollable.scrollHeight > scrollable.clientHeight || scrollable.scrollWidth > scrollable.clientWidth)) {
          break;
        }
        scrollable = scrollable.parentElement;
      }

      if (!scrollable) return;

      // Add scrollbar-visible class to the scrollable container
      scrollable.classList.add('scrollbar-visible');

      // Clear existing timer for this element
      const existingTimer = timers.get(scrollable);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      // Set new 3-second timer to hide the scrollbar
      const currentScrollable = scrollable;
      const timer = setTimeout(() => {
        if (currentScrollable) {
          currentScrollable.classList.remove('scrollbar-visible');
        }
      }, 3000);

      timers.set(scrollable, timer);
    };

    // Use capture phase to intercept scroll events since they don't bubble
    window.addEventListener('scroll', handleInteraction, true);
    window.addEventListener('pointerdown', handleInteraction, true);

    return () => {
      window.removeEventListener('scroll', handleInteraction, true);
      window.removeEventListener('pointerdown', handleInteraction, true);
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Handle drag-resizing the landscape split layout
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      // Calculate width percentage relative to the viewport
      const percentage = (e.clientX / window.innerWidth) * 100;
      // Constraint width between 25% and 75%
      const clamped = Math.max(25, Math.min(percentage, 75));
      setLeftWidthPercent(clamped);
    };

    const handlePointerUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging]);

  // Handle drag-resizing the portrait chat height
  useEffect(() => {
    if (!isDraggingPortrait) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!deviceContainerRef.current) return;
      const rect = deviceContainerRef.current.getBoundingClientRect();
      // Calculate y position relative to the device container
      const relativeY = e.clientY - rect.top;
      // Convert to percentage of container height
      const percentage = (relativeY / rect.height) * 100;
      // Constraint percentage between 10% and 65% (leaving space for top banner and bottom input)
      const clamped = Math.max(10, Math.min(percentage, 65));
      setPortraitSpacerHeightPercent(clamped);
    };

    const handlePointerUp = () => {
      setIsDraggingPortrait(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDraggingPortrait]);

  // Sync cache triggers
  const saveCache = (key: string, value: any) => {
    localStorage.setItem(key, JSON.stringify(value));
    // Simulate real-time cloud Firestore syncing indicator
    setIsSyncing(true);
    const timer = setTimeout(() => setIsSyncing(false), 800);
    return () => clearTimeout(timer);
  };

  const handleAddTransaction = (type: 'income' | 'expense', amount: number, category: any, desc: string, isAuto = false) => {
    const newTx: Transaction = {
      id: Math.random().toString(),
      type,
      category,
      amount,
      description: desc,
      date: new Date().toISOString(),
      isAutoParsed: isAuto,
    };
    const updated = [newTx, ...transactions];
    setTransactions(updated);
    saveCache('nami_transactions', updated);

    // If expense, trigger a brief surprised expression
    if (type === 'expense') {
      emotionController.analyzeAndReactToMessage("vượt", false);
      setTimeout(() => emotionController.handleTypingStopped(), 2500);
    }
  };

  const handleDeleteTransaction = (id: string) => {
    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    saveCache('nami_transactions', updated);
  };

  const handleAddGoal = (newGoal: Goal) => {
    const updated = [newGoal, ...goals];
    setGoals(updated);
    saveCache('nami_goals', updated);
  };

  const handleUpdateGoalProgress = (id: string, amount: number) => {
    const updated = goals.map((g) => {
      if (g.id === id) {
        const nextAmt = g.currentAmount + amount;
        return {
          ...g,
          currentAmount: nextAmt,
          status: nextAmt >= g.targetAmount ? ('completed' as const) : ('active' as const),
        };
      }
      return g;
    });
    setGoals(updated);
    saveCache('nami_goals', updated);
  };

  const handleDeleteGoal = (id: string) => {
    const updated = goals.filter((g) => g.id !== id);
    setGoals(updated);
    saveCache('nami_goals', updated);
  };

  const handleUpdateRecipients = (updated: Recipient[]) => {
    setRecipients(updated);
    saveCache('nami_recipients', updated);
  };

  const handleScannedTransfer = (scannedData: {
    bankShortName: string;
    accountNo: string;
    accountName: string;
    amount?: number;
    content?: string;
  }) => {
    setPrefilledTransferData({
      bankShortName: scannedData.bankShortName,
      accountNo: scannedData.accountNo,
      accountName: scannedData.accountName,
      amount: scannedData.amount || '',
      content: scannedData.content || '',
    });
    setIsQrPersonalOpen(false);
    setIsTransferOpen(true);
  };

  const handleOpenTransferManual = () => {
    setPrefilledTransferData(undefined);
    setIsTransferOpen(true);
  };

  // RESTful full-stack API Chat with SSE streaming
  const handleSendMessage = async (text: string) => {
    // 1. Save user message
    const userMsg: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    saveCache('nami_messages', updatedMessages);

    // 2. Clear voice reading and set thinking
    setIsNamiTyping(true);
    emotionController.handleTypingStarted();

    // Prepare system instructions with memory context
    const sysPrompt = getNamiSystemPrompt(persona, userMemory);

    try {
      // 3. Make server API request
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: updatedMessages.slice(-10), // send last 10 messages context
          systemPrompt: sysPrompt,
        }),
      });

      if (!response.body) {
        throw new Error('API return is empty');
      }

      // Add a blank assistant message to stream into
      const assistantMsgId = Math.random().toString();
      const assistantMsgPlaceholder: Message = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsgPlaceholder]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let done = false;
      let streamedResponse = '';

      // Set state to streaming
      emotionController.handleTypingStarted();

      while (!done) {
        const { value, done: isDone } = await reader.read();
        done = isDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const dataStr = line.slice(6).trim();
              if (dataStr === '[DONE]') {
                break;
              }
              try {
                const parsed = JSON.parse(dataStr);
                if (parsed.text) {
                  streamedResponse += parsed.text;
                  setMessages((prev) =>
                    prev.map((m) => (m.id === assistantMsgId ? { ...m, content: streamedResponse } : m))
                  );
                }
                if (parsed.error) {
                  throw new Error(parsed.error);
                }
              } catch (err) {
                // Ignore chunk parse issues
              }
            }
          }
        }
      }

      // Done streaming! Process response for transaction parsing
      setIsNamiTyping(false);
      emotionController.handleTypingStopped();

      const { cleanText, transaction } = parseTransactionFromResponse(streamedResponse);

      // If a transaction was detected by Gemini, log it!
      if (transaction) {
        handleAddTransaction(
          transaction.type,
          transaction.amount,
          transaction.category,
          transaction.description,
          true // marks as AI auto parsed
        );
        // Play success expressions
        emotionController.analyzeAndReactToMessage("tuyệt vời", false);
        
        // Update assistant message to be clean (without metadata tag)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: cleanText,
                  emotion: 'happy',
                  extractedTransaction: transaction,
                }
              : m
          )
        );
      } else {
        // Normal update
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, content: cleanText } : m))
        );
      }

      // Save complete messages list to local storage
      setMessages((prev) => {
        saveCache('nami_messages', prev);
        return prev;
      });

    } catch (apiErr: any) {
      console.error(apiErr);
      setIsNamiTyping(false);
      emotionController.analyzeAndReactToMessage("cân đối", false);

      const errStr = String(apiErr?.message || apiErr || '');
      const isTransient = errStr.includes('503') || errStr.includes('UNAVAILABLE') || errStr.includes('high demand') || errStr.includes('Service Unavailable');
      
      const fallbackContent = isTransient
        ? `Nami đang gặp chút sự cố kết nối do máy chủ Gemini quá tải (Lỗi 503/Hàng đợi đầy) sếp ơi... 😿 Sếp đợi vài giây rồi thử gửi lại tin nhắn nha!`
        : `Nami hông kết nối được máy chủ AI rồi sếp ơi... 😿 Có thể sếp chưa khai báo GEMINI_API_KEY trong Settings đó ạ. Sếp hãy kiểm tra lại nhé nhen!`;

      // Add a fallback text response if API fails
      const errMsg: Message = {
        id: Math.random().toString(),
        role: 'assistant',
        content: fallbackContent,
        timestamp: new Date().toISOString(),
        emotion: 'sad'
      };
      setMessages((prev) => {
        const list = [...prev, errMsg];
        saveCache('nami_messages', list);
        return list;
      });
    }
  };

  const handleSaveVoiceSettings = (newSettings: any) => {
    setVoiceSettings(newSettings);
    localStorage.setItem('nami_voice_settings', JSON.stringify(newSettings));
  };

  const handleSaveSecuritySettings = (newSettings: any) => {
    setSecuritySettings(newSettings);
    localStorage.setItem('nami_security_settings', JSON.stringify(newSettings));
  };

  const handleSaveStartupSettings = (newSettings: any) => {
    setStartupSettings(newSettings);
    localStorage.setItem('nami_startup_settings', JSON.stringify(newSettings));
  };

  const handleSaveBankSettings = (newSettings: any) => {
    setBankSettings(newSettings);
    localStorage.setItem('nami_bank_settings', JSON.stringify(newSettings));
  };

  const handleClearTransactions = (type: 'expense' | 'income' | 'all') => {
    let updatedTx = [...transactions];
    if (type === 'expense') {
      updatedTx = transactions.filter(t => t.type !== 'expense');
    } else if (type === 'income') {
      updatedTx = transactions.filter(t => t.type !== 'income');
    } else {
      updatedTx = [];
    }
    setTransactions(updatedTx);
    saveCache('nami_transactions', updatedTx);
  };

  const handleClearChatHistory = () => {
    setMessages([]);
    saveCache('nami_messages', []);
  };

  const handleClearMemory = () => {
    const blankMem = {
      userName: 'Bạn',
      preferredBank: 'Vietcombank',
      savingsGoal: 'Mua Laptop mới',
    };
    setUserMemory(blankMem);
    saveCache('nami_memory', blankMem);
  };

  const handleSimulateSMS = (smsText: string) => {
    if (!bankSettings.smsTrackingEnabled) {
      alert('Chức năng nhận SMS đang tắt! Sếp vui lòng bật lên trong cài đặt nhen.');
      return;
    }

    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {}

    handleSendMessage(`[SMS BIẾN ĐỘNG SỐ DƯ] ${smsText}`);
  };

  const handleDeleteMessage = (id: string) => {
    const updated = messages.filter((m) => m.id !== id);
    setMessages(updated);
    saveCache('nami_messages', updated);
  };

  const handleEditMessage = (id: string, newText: string) => {
    const updated = messages.map((m) => (m.id === id ? { ...m, content: newText } : m));
    setMessages(updated);
    saveCache('nami_messages', updated);
    // Automatically re-send edited text to trigger updated response
    handleSendMessage(newText);
  };

  const handleRegenerateMessage = (id: string) => {
    // Find previous user message
    const msgIndex = messages.findIndex((m) => m.id === id);
    if (msgIndex === -1) return;

    // Find the closest user message before this assistant message
    let lastUserMsg = '';
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMsg = messages[i].content;
        break;
      }
    }

    if (lastUserMsg) {
      // Delete this assistant message and trigger again
      const filtered = messages.filter((m, idx) => idx < msgIndex);
      setMessages(filtered);
      handleSendMessage(lastUserMsg);
    }
  };

  const tabs = [
    { id: 'chat', label: 'Trò chuyện', icon: MessageSquare },
    { id: 'wallet', label: 'Ví tiền', icon: Wallet },
    { id: 'stats', label: 'Thống kê', icon: BarChart3 },
    { id: 'goals', label: 'Mục tiêu', icon: Target },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col overflow-hidden select-none">
      
      {/* Visual background lightning elements if thunder sunset mood is active */}
      <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-indigo-950/20 pointer-events-none" />

      {/* Top Controller Bar - Outer view header */}
      <div className="relative bg-slate-900/40 border-b border-slate-800/80 px-6 py-2 shrink-0 flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Flame className="w-4 h-4 text-white animate-pulse" />
          </div>
          <div>
            <h1 className="text-xs font-black text-white tracking-wider uppercase flex items-center gap-2">
              Nami Money <span className="text-xs bg-indigo-500/20 text-indigo-300 font-mono font-bold px-1.5 py-0.5 rounded">AI FINANCIAL</span>
            </h1>
            <p className="text-xs text-slate-400">Trợ lý tài chính Anime sống động thế hệ mới</p>
          </div>
        </div>

        {/* Sync Indicator */}
        <div className="hidden sm:flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-full px-3 py-1 text-xxs text-slate-400">
          <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-indigo-500 animate-ping' : 'bg-emerald-500'}`} />
          <span>{isSyncing ? 'Đang lưu Cloud...' : 'Đồng bộ Offline Cache'}</span>
        </div>

        {/* Viewport & Settings controls */}
        <div className="flex gap-2 items-center">
          <div className="flex gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setViewport('portrait')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                viewport === 'portrait' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
              title="Điện thoại (Màn dọc)"
            >
              <Smartphone className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewport('landscape')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                viewport === 'landscape' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
              title="Máy tính bảng (Màn ngang)"
            >
              <Tablet className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewport('full')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-all ${
                viewport === 'full' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
              title="Toàn màn hình"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition-all cursor-pointer flex items-center justify-center shadow-lg"
            title="Cài đặt hệ thống"
          >
            <Settings className="w-4 h-4 animate-[spin_10s_linear_infinite]" />
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 flex items-center justify-center overflow-hidden p-2 md:p-6">
        
        {/* Wrapper to simulate device */}
        <div
          ref={deviceContainerRef}
          className={`w-full h-full bg-slate-900/60 border border-slate-800 shadow-2xl relative transition-all duration-300 flex flex-col ${
            viewport === 'portrait'
              ? 'max-w-sm aspect-[9/19] rounded-[40px] border-4 border-slate-750 overflow-hidden'
              : viewport === 'landscape'
              ? 'max-w-5xl rounded-3xl overflow-hidden aspect-[16/10]'
              : 'max-w-none rounded-none border-none'
          }`}
        >
          {/* Inner view Header for Phone Simulation */}
          {viewport === 'portrait' && (
            <div className="bg-slate-900/80 border-b border-slate-850 px-5 py-2 shrink-0 flex justify-between items-center z-10">
              <span className="text-xxs font-semibold font-mono text-slate-400">10:30 AM</span>
              <div className="flex gap-2 items-center">
                <span className={`w-1.5 h-1.5 rounded-full ${isSyncing ? 'bg-indigo-500 animate-ping' : 'bg-emerald-400'}`} />
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">NAMI LIVE</span>
              </div>
            </div>
          )}

          {/* Core Body Split layout based on Viewport and Tab */}
          <div className="flex-1 flex overflow-hidden relative">
            
            {/* 1. PORTRAIT MOBILE VIEW LAYOUT */}
            {viewport === 'portrait' && (
              <div className="flex-1 flex flex-col overflow-hidden relative bg-slate-950">
                {/* 2.5D Layered Background of the Phone simulation container */}
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                  <CharacterView imageSrc={themeManager.getBackgroundForPersona(persona)} isLandscape={false} />
                  {/* Seamless Fade Gradient from Top to Bottom (0% to 70%) */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/40 to-slate-950/80 pointer-events-none" />
                </div>

                {/* Content Overlay */}
                <div className="relative z-10 flex-1 flex flex-col justify-between overflow-hidden">
                  {/* Top section: Header banner and quick actions */}
                  <div className="pt-3 px-3 flex flex-col gap-2 shrink-0 z-20">
                    <div className="flex justify-between items-center">
                      {activeTab === 'chat' ? (
                        /* Wordmark Logo 'By Master Di' */
                        <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-xl px-3 py-1 select-none pointer-events-none">
                          <span className="text-xs uppercase tracking-widest text-white/50 font-bold">by</span>
                          <span className="font-sans font-extrabold tracking-tight text-xs text-white">
                            Master
                          </span>
                          <span className="font-sans font-bold tracking-wide text-[9.5px] text-white">
                            Di
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          {activeTab === 'wallet' && (
                            <button
                              onClick={() => setIsQrPersonalOpen(true)}
                              className="p-1 rounded bg-white/10 backdrop-blur-md border border-white/5 text-indigo-300 hover:text-indigo-200 transition-all cursor-pointer flex items-center justify-center shadow-md"
                              title="QR Cá nhân & Quét mã"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>
                          )}
                          <span className="text-xs bg-white/10 backdrop-blur-md border border-white/5 text-slate-100 rounded-full px-3 py-1 font-semibold uppercase">
                            {activeTab === 'wallet' && 'Ví cá nhân - Sổ chi tiêu'}
                            {activeTab === 'stats' && 'Báo cáo thống kê'}
                            {activeTab === 'goals' && 'Kế hoạch tiết kiệm'}
                          </span>
                        </div>
                      )}
                      <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="p-1 rounded-full bg-white/10 border-none text-white hover:bg-white/20 transition-all cursor-pointer flex items-center justify-center backdrop-blur-md shadow-lg"
                        title="Cài đặt hệ thống"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick Launcher chips right under the logo - only for chat */}
                    {activeTab === 'chat' && (
                      <div className="flex gap-2 shrink-0 z-10">
                        <button
                          onClick={() => setIsOcrOpen(true)}
                          className="flex-1 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full py-1.5 px-3 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer border-none shadow-none"
                        >
                          📸 Quét hóa đơn
                        </button>
                        <button
                          onClick={handleOpenTransferManual}
                          className="flex-1 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full py-1.5 px-3 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer border-none shadow-none"
                        >
                          💸 Chuyển tiền VietQR
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Spacer pushing content down to under Nami's torso */}
                  <div 
                    style={{ height: `${portraitSpacerHeightPercent}%` }} 
                    className="shrink-0 pointer-events-none" 
                  />

                  {/* Draggable Divider Handle for Portrait - Elegant translucent horizontal resizer */}
                  <div
                    onPointerDown={() => setIsDraggingPortrait(true)}
                    className={`h-2.5 w-full cursor-row-resize hover:bg-indigo-500/50 active:bg-indigo-500 transition-colors z-30 flex items-center justify-center relative select-none shrink-0 ${
                      isDraggingPortrait ? 'bg-indigo-500' : 'bg-white/5 border-t border-b border-white/5'
                    }`}
                    title="Kéo rê để điều chỉnh chiều cao khung chat"
                  >
                    <div className="w-16 h-1 bg-white/30 rounded-full opacity-60 hover:opacity-100 transition-opacity" />
                  </div>

                  {/* Floating Glassmorphic Container for Chat and Finance Views */}
                  <div 
                    style={{ 
                      backgroundColor: `rgba(2, 6, 23, ${(startupSettings.chatOpacity ?? 85) / 100})`
                    }}
                    className="flex-1 overflow-hidden flex flex-col pb-16 backdrop-blur-md rounded-t-[30px] border-t border-white/10 transition-colors duration-200"
                  >
                    {activeTab === 'chat' ? (
                      <ChatInterface
                        messages={messages}
                        onSendMessage={handleSendMessage}
                        onDeleteMessage={handleDeleteMessage}
                        onEditMessage={handleEditMessage}
                        onRegenerateMessage={handleRegenerateMessage}
                        persona={persona}
                        onChangePersona={setPersona}
                        isNamiTyping={isNamiTyping}
                        onOpenOcr={() => setIsOcrOpen(true)}
                        onOpenTransfer={handleOpenTransferManual}
                        voiceSettings={voiceSettings}
                        startupSettings={startupSettings}
                      />
                    ) : (
                      <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
                        <FinanceDashboard
                          transactions={transactions}
                          goals={goals}
                          persona={persona}
                          activeSection={activeTab}
                          onAddTransaction={handleAddTransaction}
                          onDeleteTransaction={handleDeleteTransaction}
                          onAddGoal={handleAddGoal}
                          onUpdateGoalProgress={handleUpdateGoalProgress}
                          onDeleteGoal={handleDeleteGoal}
                        />
                      </div>
                    )}
                  </div>

                  {/* Floating Bottom Navigation Tabbar inside the Phone Viewport */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[92%] bg-black/40 backdrop-blur-xl border-none rounded-full px-3 py-1.5 flex justify-between items-center z-30">
                    {tabs.map((tab) => {
                      const isActive = activeTab === tab.id;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as any)}
                          className="relative flex flex-col items-center justify-center py-1 px-3 cursor-pointer select-none group flex-1"
                        >
                          {isActive && (
                            <motion.div
                              layoutId="portraitActiveTabGlow"
                              className="absolute inset-0 bg-indigo-500/15 rounded-full blur-sm -z-10"
                              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            />
                          )}
                          <div className={`p-1 rounded-xl transition-all ${
                            isActive ? 'text-indigo-400 scale-110' : 'text-slate-500 group-hover:text-slate-300'
                          }`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className={`text-xs font-medium transition-colors ${
                            isActive ? 'text-indigo-300 font-bold' : 'text-slate-500 group-hover:text-slate-400'
                          }`}>
                            {tab.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 2. LANDSCAPE TABLET / DESKTOP SPLIT VIEW LAYOUT */}
            {(viewport === 'landscape' || viewport === 'full') && (
              <div className="flex-1 flex overflow-hidden relative bg-slate-950">
                {/* Unified Seamless Background for Landscape */}
                <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                  {/* Ambient background blur using the theme image */}
                  <motion.img
                    key={persona}
                    src={themeManager.getBackgroundForPersona(persona)}
                    alt="Nami Landscape Background Blur"
                    className="w-full h-full object-cover opacity-35 blur-[25px]"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.35 }}
                    transition={{ duration: 0.5 }}
                  />
                  {/* Seamless Fade Gradient from Top to Bottom and Left to Right */}
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-950/20 to-slate-950/80 pointer-events-none" />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-slate-950/30 to-slate-950/70 pointer-events-none" />
                </div>

                {/* Left Side: Drag-resizable width - Interactive Overlays & Character */}
                <div 
                  style={{ width: `${leftWidthPercent}%` }}
                  className={`h-full relative overflow-hidden shrink-0 flex flex-col justify-between z-10 bg-transparent ${isDragging ? '' : 'transition-[width] duration-150 ease-out'}`}
                >
                  {/* Sharp Nami Character View bounded inside the left column (acts like portrait aspect ratio) */}
                  <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                    <CharacterView imageSrc={themeManager.getBackgroundForPersona(persona)} isLandscape={false} />
                  </div>

                  {/* Glassmorphic Dashboard or Character Controls Overlaid on Left Column */}
                  <div className="relative z-10 p-2.5 flex flex-col h-full justify-between overflow-hidden">
                    
                    {/* Header line & "By Master Di" Logo + Scan buttons right below */}
                    <div className="flex flex-col gap-2 shrink-0 z-20 mb-3 pointer-events-auto">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {activeTab === 'wallet' && (
                            <button
                              onClick={() => setIsQrPersonalOpen(true)}
                              className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-indigo-400 hover:text-indigo-300 transition-all cursor-pointer flex items-center justify-center shadow-md"
                              title="QR Cá nhân & Quét mã"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>
                          )}
                          {activeTab === 'chat' ? (
                            /* Wordmark Logo 'By Master Di' */
                            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md rounded-xl px-3 py-1 select-none pointer-events-none">
                              <span className="text-xs uppercase tracking-widest text-white/50 font-bold">by</span>
                              <span className="font-sans font-extrabold tracking-tight text-xs text-white">
                                Master
                              </span>
                              <span className="font-sans font-bold tracking-wide text-[9.5px] text-white">
                                Di
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs bg-slate-950/70 backdrop-blur-md border border-white/5 text-slate-300 rounded-full px-3 py-1 font-semibold tracking-wider uppercase inline-block">
                              {activeTab === 'wallet' && 'Sổ Chi Tiêu - Ví Cá Nhân'}
                              {activeTab === 'stats' && 'Thống Kê Thu Chi'}
                              {activeTab === 'goals' && 'Kế Hoạch Tiết Kiệm'}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => setIsSettingsOpen(true)}
                          className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/30 transition-all cursor-pointer flex items-center justify-center shadow-lg"
                          title="Cài đặt hệ thống"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                      </div>

                      {/* AI scan and VietQR buttons right below 'By Master Di' logo in landscape */}
                      {activeTab === 'chat' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => setIsOcrOpen(true)}
                            className="flex-1 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl py-2 px-3 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer border-none shadow-none"
                          >
                            📸 Quét Hóa Đơn AI
                          </button>
                          <button
                            onClick={() => setIsTransferOpen(true)}
                            className="flex-1 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-xl py-2 px-3 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer border-none shadow-none"
                          >
                            💸 Chuyển Tiền VietQR
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Left Column Active Content Area */}
                    <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-track-transparent pb-16">
                      {activeTab === 'chat' ? (
                        <div className="h-full flex flex-col justify-end pb-8">
                          {/* Cute floating info badge */}
                          <div className="bg-slate-950/50 backdrop-blur-md border border-white/5 p-2.5 rounded-2xl max-w-sm pointer-events-auto shadow-lg space-y-2 mb-4">
                            <h3 className="text-xs font-bold text-indigo-300">🌸 Trò chuyện cùng Nami</h3>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              Tớ có thể giúp cậu quản lý chi tiêu và lên kế hoạch tiết kiệm. Hãy nói <span className="font-mono text-pink-400">"Tớ vừa mua cafe 45k"</span> hoặc <span className="font-mono text-pink-400">"Phân tích tài chính cho tớ"</span> nhé!
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="pointer-events-auto py-1">
                          <FinanceDashboard
                            transactions={transactions}
                            goals={goals}
                            persona={persona}
                            activeSection={activeTab} // pass active tab ('wallet' | 'stats' | 'goals')
                            onAddTransaction={handleAddTransaction}
                            onDeleteTransaction={handleDeleteTransaction}
                            onAddGoal={handleAddGoal}
                            onUpdateGoalProgress={handleUpdateGoalProgress}
                            onDeleteGoal={handleDeleteGoal}
                          />
                        </div>
                      )}
                    </div>

                    {/* Floating Bottom Navigation Tabbar in Left Column */}
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[92%] bg-black/40 backdrop-blur-xl border-none rounded-full px-3 py-1.5 flex justify-between items-center z-30">
                      {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        const Icon = tab.icon;
                        return (
                          <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className="relative flex flex-col items-center justify-center py-1 px-3 cursor-pointer select-none group flex-1"
                          >
                            {isActive && (
                              <motion.div
                                layoutId="landscapeActiveTabGlow"
                                className="absolute inset-0 bg-indigo-500/15 rounded-full blur-sm -z-10"
                                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                              />
                            )}
                            <div className={`p-1 rounded-xl transition-all ${
                              isActive ? 'text-indigo-400 scale-110' : 'text-slate-500 group-hover:text-slate-300'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className={`text-xs font-medium transition-colors ${
                              isActive ? 'text-indigo-300 font-bold' : 'text-slate-500 group-hover:text-slate-400'
                            }`}>
                              {tab.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Draggable Divider Handle - Elegant translucent column resizer */}
                <div
                  onPointerDown={() => setIsDragging(true)}
                  className={`w-1.5 h-full cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-500 transition-colors z-35 flex items-center justify-center relative select-none shrink-0 ${
                    isDragging ? 'bg-indigo-500' : 'bg-white/5 border-r border-l border-white/5'
                  }`}
                  title="Kéo rê để điều chỉnh kích thước khung chat"
                >
                  <div className="w-0.5 h-12 bg-white/30 rounded-full opacity-60 hover:opacity-100 transition-opacity" />
                </div>

                {/* Right Side: Resizable width - ALWAYS the Glassmorphic Chat Panel */}
                <div 
                  style={{ 
                    backgroundColor: `rgba(2, 6, 23, ${(startupSettings.chatOpacity ?? 85) / 100})`,
                    width: `${100 - leftWidthPercent}%`
                  }}
                  className="h-full flex flex-col relative overflow-hidden z-20 backdrop-blur-lg border-l border-white/5 transition-colors duration-200"
                >
                  <div className="flex-1 overflow-hidden relative z-10">
                    <ChatInterface
                      messages={messages}
                      onSendMessage={handleSendMessage}
                      onDeleteMessage={handleDeleteMessage}
                      onEditMessage={handleEditMessage}
                      onRegenerateMessage={handleRegenerateMessage}
                      persona={persona}
                      onChangePersona={setPersona}
                      isNamiTyping={isNamiTyping}
                                                                  onOpenOcr={() => setIsOcrOpen(true)}
                      onOpenTransfer={handleOpenTransferManual}
                      voiceSettings={voiceSettings}
                      startupSettings={startupSettings}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Popups & Modals */}
      <TransferModal
        isOpen={isTransferOpen}
        onClose={() => {
          setIsTransferOpen(false);
          setPrefilledTransferData(undefined);
        }}
        onAddTransaction={handleAddTransaction}
        recipients={recipients}
        onUpdateRecipients={handleUpdateRecipients}
        prefilledData={prefilledTransferData}
      />

      <QrPersonalModal
        isOpen={isQrPersonalOpen}
        onClose={() => setIsQrPersonalOpen(false)}
        onScannedTransfer={handleScannedTransfer}
      />

      <CameraOcrModal
        isOpen={isOcrOpen}
        onClose={() => setIsOcrOpen(false)}
        onAddTransaction={(type, amt, cat, desc) => handleAddTransaction(type, amt, cat, desc, true)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        voiceSettings={voiceSettings}
        onSaveVoiceSettings={handleSaveVoiceSettings}
        securitySettings={securitySettings}
        
        onSaveSecuritySettings={handleSaveSecuritySettings}
        startupSettings={startupSettings}
        onSaveStartupSettings={handleSaveStartupSettings}
        bankSettings={bankSettings}

        onSaveBankSettings={handleSaveBankSettings}
        onClearTransactions={handleClearTransactions}
        onClearChatHistory={handleClearChatHistory}
        onClearMemory={handleClearMemory}
        onSimulateSMS={handleSimulateSMS}
        onTriggerNoVoiceDialog={() => setIsNoVoiceDialogOpen(true)}
      />

      <NoVoiceDialog
        isOpen={isNoVoiceDialogOpen}
        onClose={() => setIsNoVoiceDialogOpen(false)}
        onOpenSettings={openAndroidTtsSettings}
      />

      {/* Biometric Security Lock Screen Overlay */}
      <AnimatePresence>
        {isAppLocked && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950 z-50 flex flex-col items-center justify-center p-6 text-center font-sans"
            style={{
              backgroundImage: `linear-gradient(to top, rgba(9, 11, 20, 0.95), rgba(15, 12, 30, 0.9)), url(${themeManager.getBackgroundForPersona(persona)})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-md" />
            
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="relative z-10 max-w-sm w-full space-y-8 bg-slate-900/60 border border-white/5 p-8 rounded-3xl backdrop-blur-xl shadow-2xl flex flex-col items-center"
            >
              {/* Lock Header */}
              <div className="flex flex-col items-center space-y-2">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shadow-xl shadow-indigo-500/5">
                  <Lock className="w-4 h-4 animate-pulse" />
                </div>
                <h2 className="text-base font-black text-white tracking-wider uppercase pt-2">
                  Nami Money Locked
                </h2>
                <p className="text-xxs text-indigo-300 font-semibold uppercase tracking-wider bg-indigo-500/10 border border-indigo-500/20 px-3 py-0.5 rounded-full">
                  Khóa Sinh Trắc Học
                </p>
              </div>

              {/* Character dialog */}
              <div className="bg-slate-950/40 border border-white/5 rounded-2xl p-3 text-left w-full space-y-1">
                <p className="text-xs font-bold text-pink-400">🌸 Trợ lý Nami:</p>
                <p className="text-xxs text-slate-300 leading-relaxed">
                  "Hế lô sếp! Nami đã khóa két sắt an toàn rồi nhen. Sếp vui lòng quét vân tay hoặc khuôn mặt để vào kiểm tra sổ sách nha!"
                </p>
              </div>

              {/* Biometrics Scan area */}
              <button
                onClick={async () => {
                  // Play scan audio chime
                  try {
                    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(440, ctx.currentTime);
                    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.15);
                    gain.gain.setValueAtTime(0.1, ctx.currentTime);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    osc.stop(ctx.currentTime + 0.3);
                  } catch (e) {}

                  // Simulate scanning and unlock
                  setIsAppLocked(false);
                }}
                className="w-24 h-24 rounded-full bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 hover:text-indigo-300 transition-all active:scale-95 cursor-pointer relative group shadow-2xl shadow-indigo-500/5"
              >
                {/* Spinning scanner rings */}
                <div className="absolute inset-0 rounded-full border-2 border-dashed border-indigo-500/20 animate-spin" style={{ animationDuration: '12s' }} />
                <div className="absolute -inset-1 rounded-full border border-indigo-500/10 animate-ping" style={{ animationDuration: '3s' }} />
                
                <Fingerprint className="w-8 h-8 group-hover:scale-110 transition-transform" />
              </button>

              <div className="space-y-1">
                <p className="text-xs text-slate-400 font-medium">Chạm vân tay để quét Sinh trắc học</p>
                <p className="text-xs text-slate-500">Hoặc tự động quét FaceID qua Camera AI</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
