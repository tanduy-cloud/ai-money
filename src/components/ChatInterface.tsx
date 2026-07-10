import { emotionController } from "../core/EmotionController";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Copy,
  Trash2,
  Edit2,
  RefreshCw,
  Sparkles,
  Smile,
  ChevronDown,
  Info,
  Check
} from 'lucide-react';
import { Message, NamiPersona, NamiEmotion } from '../types';
import {
  getBestVietnameseFemaleVoice,
  isFemaleVoice,
  isVietnameseVoice
} from '../utils/voiceUtils';

interface ChatInterfaceProps {
  messages: Message[];
  onSendMessage: (text: string) => void;
  onDeleteMessage: (id: string) => void;
  onEditMessage: (id: string, newText: string) => void;
  onRegenerateMessage: (id: string) => void;
  persona: NamiPersona;
  onChangePersona: (p: NamiPersona) => void;
  isNamiTyping: boolean;
      onOpenOcr: () => void;
  onOpenTransfer: () => void;
  voiceSettings?: {
    autoReadEnabled: boolean;
    selectedVoiceURI: string | null;
    selectedLanguage: string;
    gender: 'female' | 'male';
    pitch: number;
    rate: number;
    volume: number;
  };
  startupSettings?: {
    playGreeting: boolean;
    readGreeting: boolean;
    logoGlow: boolean;
    onlineStatus: boolean;
    startupSound: boolean;
  };
}

const QUICK_CHIPS = [
  { label: '🛒 Cà phê 45k', text: 'Tớ vừa uống cà phê Highlands 45k nè' },
  { label: '💰 Lương 20 triệu', text: 'Nhận lương tháng này 20 triệu đồng' },
  { label: '⚡ Tiền điện 1.2tr', text: 'Thanh toán tiền điện EVN hết 1.2 triệu' },
  { label: '📈 Phân tích tài chính', text: 'Hãy phân tích tình hình tài chính của tớ đi!' },
];

export default function ChatInterface({
  messages,
  onSendMessage,
  onDeleteMessage,
  onEditMessage,
  onRegenerateMessage,
  persona,
  onChangePersona,
  isNamiTyping,
      onOpenOcr,
  onOpenTransfer,
  voiceSettings,
  startupSettings,
}: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(voiceSettings?.autoReadEnabled ?? true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [showPersonaDropdown, setShowPersonaDropdown] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const lastReadMsgIdRef = useRef<string>('');
  const isFirstLoadRef = useRef<boolean>(true);

  // Sync voiceEnabled state with settings autoRead toggle
  useEffect(() => {
    if (voiceSettings) {
      setVoiceEnabled(voiceSettings.autoReadEnabled);
    }
  }, [voiceSettings?.autoReadEnabled]);

  // Auto Scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isNamiTyping]);

  // Handle Speech-To-Text (Mic capture)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'vi-VN';

      rec.onstart = () => {
        setIsListening(true);
        setMicError(null);
      };
      rec.onend = () => setIsListening(false);
      rec.onresult = (event: any) => {
        const resultText = event.results[0][0].transcript;
        setInput(resultText);
      };
      rec.onerror = (e: any) => {
        console.error('Speech recognition error:', e);
        setIsListening(false);
        if (e.error === 'not-allowed') {
          setMicError('Không thể truy cập Microphone. Sếp kiểm tra quyền cho phép dùng mic trên trình duyệt nhé!');
        } else if (e.error === 'no-speech') {
          setMicError('Hông nghe thấy sếp nói gì hết nè... Thử nói to rõ hơn xíu nhen!');
        } else if (e.error === 'network') {
          setMicError('Mạng chập chờn mất rồi sếp ơi!');
        } else {
          setMicError('Gặp sự cố ghi âm rồi sếp ơi. Sếp hãy gõ bàn phím tạm nhen!');
        }
        setTimeout(() => setMicError(null), 5000);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const handleMicClick = () => {
    if (!recognitionRef.current) {
      alert('Trình duyệt của bạn chưa hỗ trợ thu âm trực tiếp. Hãy gõ bàn phím nha!');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  // Text-To-Speech (Anime Voice simulator)
  const speakText = (text: string) => {
    if (!voiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel(); // cancel any active speech
    setVoiceError(null);

    // Clean metadata, tags, and markdown from speech
    const cleanSpeech = text
      .replace(/\[TRANSACTION_METADATA:.*?\]/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1') // remove bold asterisks
      .replace(/\*(.*?)\*/g, '$1') // remove single asterisks
      .replace(/`(.*?)`/g, '$1') // remove backticks
      .replace(/#+\s+/g, '') // remove heading markers
      .replace(/[-*+]\s+/g, '') // remove bullet points
      .trim();

    if (!cleanSpeech) return;

    // Load active settings
    const lang = voiceSettings?.selectedLanguage || 'vi-VN';
    const pitch = voiceSettings?.pitch ?? 1.45;
    const rate = voiceSettings?.rate ?? 1.05;
    const volume = voiceSettings?.volume ?? 1.0;

    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.lang = lang;
    utterance.pitch = pitch;
    utterance.rate = rate;
    utterance.volume = volume;

    const voices = window.speechSynthesis.getVoices();

    if (voiceSettings?.selectedVoiceURI) {
      const match = voices.find((v) => v.voiceURI === voiceSettings.selectedVoiceURI);
      if (match) {
        utterance.voice = match;
      }
    } else {
      const targetGender = voiceSettings?.gender || 'female';
      const viVoices = voices.filter(v => v.lang.startsWith(lang.split('-')[0]));
      
      let selectedVoice: SpeechSynthesisVoice | null = null;
      if (targetGender === 'female') {
        selectedVoice = getBestVietnameseFemaleVoice(voices);
      } else {
        const maleVi = viVoices.filter((v) => {
          const nameLower = v.name.toLowerCase();
          const cleanName = nameLower.replace(/viet[- ]?nam/g, '');
          return cleanName.includes('male') || cleanName.includes('nam') || cleanName.includes('gmn') || cleanName.includes('minh') || cleanName.includes('duc');
        });
        if (maleVi.length > 0) {
          selectedVoice = maleVi[0];
        } else if (viVoices.length > 0) {
          selectedVoice = viVoices[0];
        }
      }

      if (selectedVoice) {
        utterance.voice = selectedVoice;
      } else if (targetGender === 'female' && lang.startsWith('vi')) {
        // Warning: No female voice found! Do NOT play with male fallback
        setVoiceError("Thiết bị của bạn chưa cài đặt giọng đọc tiếng Việt nữ. Bạn có muốn tải thêm không?");
        setIsSpeaking(false);
        emotionController.handleSpeakingStopped();
        return;
      }
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      emotionController.handleSpeakingStarted();
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      emotionController.handleSpeakingStopped();
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      emotionController.handleSpeakingStopped();
    };

    // Chrome/Safari delay fix for speechSynthesis.cancel()
    setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 45);
  };

  // Trigger TTS only when Nami finishes typing a NEW assistant response
  useEffect(() => {
    if (messages.length > 0 && !isNamiTyping) {
      const lastMsg = messages[messages.length - 1];
      
      if (isFirstLoadRef.current) {
        isFirstLoadRef.current = false;
        lastReadMsgIdRef.current = lastMsg.id;
        
        // On startup first load, speak ONLY if the last message is a new session greeting,
        // has not been read yet, and greeting/reading features are enabled in settings
        const isSessionGreeting = lastMsg.id.startsWith('session-greeting-');
        const alreadySpoken = sessionStorage.getItem('nami_last_spoken_msg_id') === lastMsg.id;
        
        if (isSessionGreeting && !alreadySpoken && startupSettings?.playGreeting && voiceEnabled) {
          speakText(lastMsg.content);
          sessionStorage.setItem('nami_last_spoken_msg_id', lastMsg.id);
        }
        return;
      }

      if (lastMsg.role === 'assistant' && lastMsg.id !== lastReadMsgIdRef.current) {
        speakText(lastMsg.content);
        lastReadMsgIdRef.current = lastMsg.id;
        sessionStorage.setItem('nami_last_spoken_msg_id', lastMsg.id);
      }
    }
  }, [isNamiTyping, messages, startupSettings, voiceEnabled]);

  const handleSend = () => {
    if (!input.trim()) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    onSendMessage(input.trim());
    setInput('');
  };

  const copyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleStartEdit = (msg: Message) => {
    setEditingId(msg.id);
    setEditText(msg.content);
  };

  const handleSaveEdit = () => {
    if (!editText.trim() || !editingId) return;
    onEditMessage(editingId, editText.trim());
    setEditingId(null);
  };

  const formatMessageContent = (text: string) => {
    // Basic formatting: bold **text**, newline \n
    // Remove metadata block from displaying
    const cleanText = text.replace(/\[TRANSACTION_METADATA:.*?\]/g, '').trim();
    
    return cleanText.split('\n').map((line, idx) => {
      let formattedLine = line;
      // Bold converter
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;

      while ((match = boldRegex.exec(line)) !== null) {
        parts.push(line.substring(lastIndex, match.index));
        parts.push(<strong key={match.index} className="text-indigo-300 font-bold">{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      parts.push(line.substring(lastIndex));

      return (
        <p key={idx} className="min-h-[1.2em] leading-relaxed">
          {parts.length > 1 ? parts : formattedLine}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col h-full relative bg-transparent">
      {/* Top Bar / Persona bar - glassmorphic and floating */}
      <div className="flex items-center justify-between px-3 py-2 shrink-0 z-10">
        <div className="flex items-center gap-2">
          {/* Persona selector dropdown */}
          <div className="relative">
            <button
              id="persona-dropdown-btn"
              onClick={() => setShowPersonaDropdown(!showPersonaDropdown)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-white/90 font-semibold text-xs hover:bg-white/20 transition-all cursor-pointer border-none"
            >
              <Smile className="w-4 h-4 opacity-80" />
              <span>
                Tính cách: {persona === 'cute' ? 'Dễ thương' : persona === "playful" ? "Tinh nghịch" : persona === 'humorous' ? 'Hài hước' : 'Nghiêm túc'}
              </span>
              <ChevronDown className="w-4 h-4 opacity-80" />
            </button>

            <AnimatePresence>
              {showPersonaDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute left-0 top-full mt-2 w-48 bg-slate-900/90 border border-slate-850 rounded-2xl shadow-xl z-20 overflow-hidden backdrop-blur-lg"
                >
                  {(['cute', 'playful', 'humorous', 'serious'] as NamiPersona[]).map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        onChangePersona(p);
                        setShowPersonaDropdown(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-xs transition-colors hover:bg-slate-800 block cursor-pointer ${
                        persona === p ? 'text-indigo-400 font-bold bg-indigo-500/5' : 'text-slate-300'
                      }`}
                    >
                      {p === 'cute' && '🌸 Dễ thương'}
                      {p === 'playful' && '😜 Tinh nghịch'}
                      {p === 'humorous' && '😂 Hài hước'}
                      {p === 'serious' && '⚠️ Nghiêm túc'}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Global toggles: TTS Voice */}
        <button
          onClick={() => {
            setVoiceEnabled(!voiceEnabled);
            if (isSpeaking) {
              window.speechSynthesis.cancel();
              setIsSpeaking(false);
            }
          }}
          className={`p-1.5 rounded-full transition-colors cursor-pointer border-none backdrop-blur-md ${
            voiceEnabled ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-white/5 text-white/50'
          }`}
          title={voiceEnabled ? 'Tắt giọng nói Nami' : 'Bật giọng nói Nami'}
        >
          {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      </div>

      {/* Messages Scroll Area - fully transparent for background 2.5D integration */}
      <div className="flex-1 overflow-y-auto p-2 space-y-4 scrollbar-thin bg-transparent">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <p className="text-xs font-semibold text-white">Nami Money xin chào cậu! 🥰</p>
            <p className="text-xxs text-slate-400 max-w-xs leading-relaxed">
              Tớ là trợ lý tài chính cá nhân thông minh của cậu. Cậu có thể tâm sự chi tiêu hằng ngày như "Trưa nay ăn phở 45k nè", tớ sẽ tự động ghi sổ nhen!
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              {/* Message bubble - glassy floating cards */}
              <div
                className={`max-w-[85%] rounded-3xl p-3 relative group transition-all text-xs backdrop-blur-md ${
                  msg.role === 'user'
                    ? 'bg-white/20 text-white rounded-tr-none'
                    : 'bg-black/20 text-white rounded-tl-none'
                }`}
              >
                {/* Editing input */}
                {editingId === msg.id ? (
                  <div className="space-y-2 min-w-[200px]">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                      rows={2}
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setEditingId(null)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-2 py-1 rounded text-xs"
                      >
                        Hủy
                      </button>
                      <button
                        onClick={handleSaveEdit}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1 rounded text-xs"
                      >
                        Lưu
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Formatted Content */}
                    <div className="space-y-1.5">{formatMessageContent(msg.content)}</div>

                    {/* Auto-extracted confirmation label */}
                    {msg.extractedTransaction && (
                      <div className="mt-2.5 pt-2 border-t border-indigo-400/20 text-xs text-emerald-400 flex items-center gap-1 font-semibold">
                        <Check className="w-4 h-4" /> Tự động ghi nhận: +{(msg.extractedTransaction.amount).toLocaleString('vi-VN')}đ ({msg.extractedTransaction.category})
                      </div>
                    )}
                  </>
                )}

                {/* Bubble Hover Toolbar */}
                {editingId !== msg.id && (
                  <div
                    className={`absolute bottom-full mb-1 bg-slate-950/95 border border-slate-800 rounded-lg p-1 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg z-10 ${
                      msg.role === 'user' ? 'right-0' : 'left-0'
                    }`}
                  >
                    <button
                      onClick={() => copyMessage(msg.id, msg.content)}
                      className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded cursor-pointer"
                      title="Copy"
                    >
                      {copiedId === msg.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                    {msg.role === 'user' && (
                      <button
                        onClick={() => handleStartEdit(msg)}
                        className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded cursor-pointer"
                        title="Sửa tin nhắn"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    )}
                    {msg.role === 'assistant' && (
                      <>
                        <button
                          onClick={() => speakText(msg.content)}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded cursor-pointer"
                          title="Đọc lại"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onRegenerateMessage(msg.id)}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded cursor-pointer"
                          title="Tạo lại phản hồi"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => onDeleteMessage(msg.id)}
                      className="p-1 hover:bg-slate-800 text-slate-400 hover:text-rose-400 rounded cursor-pointer"
                      title="Xóa"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Timestamp */}
              <span className="text-xs text-slate-500 font-mono mt-1 px-1">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))
        )}

        {/* Typing thinking block */}
        {isNamiTyping && (
          <div className="flex flex-col items-start">
            <div className="bg-black/20 text-slate-300 rounded-3xl rounded-tl-none p-2 flex items-center gap-2 text-xs backdrop-blur-md">
              <span className="text-xs text-slate-300 font-semibold animate-pulse">✨ Nami đang suy nghĩ...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Footer Area: Quick Action Suggestions + Soundwaves + Input */}
      <div className="p-2 bg-transparent space-y-3 shrink-0 relative z-20">
        
        {/* Dynamic Soundwaves if Nami is Speaking */}
        <AnimatePresence>
          {isSpeaking && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex items-center justify-center gap-1 pb-1"
            >
              <div className="text-xs text-indigo-400 font-semibold mr-1.5 flex items-center gap-1 animate-pulse">
                <Sparkles className="w-4 h-4" /> Nami đang nói:
              </div>
              <div className="flex items-end gap-1 h-4">
                {[1, 2, 3, 4, 5].map((bar) => (
                  <motion.div
                    key={bar}
                    animate={{
                      height: [4, 16, 4],
                    }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      delay: bar * 0.1,
                    }}
                    className="w-1 bg-indigo-400 rounded-full"
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Microphone / Speech Recognition Error Banner */}
        <AnimatePresence>
          {micError && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-medium"
            >
              <Info className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{micError}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Voice Error Banner */}
        <AnimatePresence>
          {voiceError && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium"
            >
              <Info className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span className="flex-1">{voiceError}</span>
              <button onClick={() => setVoiceError(null)} className="text-xs underline text-slate-400 font-semibold cursor-pointer shrink-0 ml-1">Đóng</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Suggestion Chips */}
        {messages.length < 5 && (
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
            {QUICK_CHIPS.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setInput(chip.text);
                }}
                className="flex-shrink-0 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full text-xs font-medium text-white transition-all cursor-pointer backdrop-blur-md border-none"
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {/* Input Textbox bar */}
        <div className="flex items-center gap-2">
          {/* Microphone button */}
          <button
            id="mic-stt-btn"
            onClick={handleMicClick}
            className={`p-2 rounded-full cursor-pointer shrink-0 transition-colors backdrop-blur-md border-none ${
              isListening ? 'bg-rose-500/40 text-white animate-pulse' : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
            }`}
            title="Nói với Nami"
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Textbox input */}
          <div className="relative flex-1">
            <input
              id="chat-text-input"
              type="text"
              placeholder={isListening ? 'Đang nghe sếp nói...' : 'Nhập tin nhắn chi tiêu...'}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              className="w-full bg-white/10 rounded-full pl-4 pr-10 py-2 text-xs text-white placeholder:text-white/50 focus:outline-none focus:bg-white/20 font-sans backdrop-blur-md border-none"
            />
          </div>

          {/* Send button */}
          <button
            id="send-chat-btn"
            onClick={handleSend}
            disabled={!input.trim()}
            className="p-2 bg-white/20 hover:bg-white/30 disabled:bg-white/5 disabled:text-white/30 rounded-full text-white transition-colors cursor-pointer shrink-0 backdrop-blur-md border-none"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Extra Helper information */}
        <div className="flex gap-2 justify-center text-xs text-slate-500 pt-0.5 select-none">
          <span>Hãy gõ thử:</span>
          <span className="font-mono text-indigo-400/80 cursor-pointer hover:underline" onClick={() => setInput('Cafe 45k')}>Cafe 45k</span>
          <span>hoặc</span>
          <span className="font-mono text-indigo-400/80 cursor-pointer hover:underline" onClick={() => setInput('Ăn sáng 30k')}>Ăn sáng 30k</span>
        </div>
      </div>
    </div>
  );
}
