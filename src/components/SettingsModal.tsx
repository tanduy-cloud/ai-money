/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Volume2,
  Lock,
  Building,
  Database,
  Play,
  Fingerprint,
  Smile,
  Shield,
  Trash2,
  Check,
  AlertTriangle,
  Smartphone,
  Info,
  Cpu,
  Sparkles
} from 'lucide-react';
import { VIETNAMESE_BANKS } from '../utils/bankData';
import {
  isFemaleVoice,
  getVoicePriorityScore,
  getBestVietnameseFemaleVoice,
  openAndroidTtsSettings,
  isVietnameseVoice
} from '../utils/voiceUtils';

export interface StartupSettings {
  playGreeting: boolean;
  readGreeting: boolean;
  logoGlow: boolean;
  onlineStatus: boolean;
  startupSound: boolean;
  chatOpacity?: number;
}

export interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  
  // Voice Settings & Callbacks
  voiceSettings: {
    autoReadEnabled: boolean;
    selectedVoiceURI: string | null;
    selectedLanguage: string;
    gender: 'female' | 'male';
    pitch: number;
    rate: number;
    volume: number;
  };
  onSaveVoiceSettings: (settings: any) => void;

  // Startup Settings & Callbacks
  startupSettings: StartupSettings;
  onSaveStartupSettings: (settings: StartupSettings) => void;

  // Security Settings & Callbacks
  securitySettings: {
    fingerprintAuth: boolean;
    faceUnlock: boolean;
    lockOnOpen: boolean;
    lockAfterExit: boolean;
  };
  onSaveSecuritySettings: (settings: any) => void;

  // Bank Settings & Callbacks
  bankSettings: {
    smsTrackingEnabled: boolean;
    appNotificationTrackingEnabled: boolean;
    selectedBanks: string[];
  };
  onSaveBankSettings: (settings: any) => void;

  // Data management actions
  onClearTransactions: (type?: 'income' | 'expense' | 'all') => void;
  onClearChatHistory: () => void;
  onClearMemory: () => void;
  onSimulateSMS: (smsText: string) => void;
  onTriggerNoVoiceDialog?: () => void;
}

export default function SettingsModal({
  isOpen,
  onClose,
  voiceSettings,
  onSaveVoiceSettings,
  startupSettings,
  onSaveStartupSettings,
  securitySettings,
  onSaveSecuritySettings,
  bankSettings,
  onSaveBankSettings,
  onClearTransactions,
  onClearChatHistory,
  onClearMemory,
  onSimulateSMS,
  onTriggerNoVoiceDialog,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'voice' | 'startup' | 'debugVoice' | 'security' | 'bank' | 'data'>('voice');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isTestSpeaking, setIsTestSpeaking] = useState(false);
  const [voiceNotification, setVoiceNotification] = useState<string | null>(null);

  // Confirm delete dialog states
  const [confirmType, setConfirmType] = useState<'expense' | 'income' | 'chat' | 'memory' | null>(null);

  // Load browser voices
  useEffect(() => {
    const updateVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const list = window.speechSynthesis.getVoices();
        setVoices(list);
      }
    };
    
    updateVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = updateVoices;
    }
  }, []);

  if (!isOpen) return null;

  // TTS sample testing
  const playSample = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      alert('Trình duyệt không hỗ trợ tổng hợp giọng nói.');
      return;
    }

    window.speechSynthesis.cancel();
    setIsTestSpeaking(true);

    const text = voiceSettings.gender === 'female' 
      ? "Nami xin chào Sếp ạ! Sếp có thấy giọng đọc mới của Nami dễ thương và ngọt ngào hông nè? Hãy cùng Nami quản lý chi tiêu thật tốt nhé!"
      : "Nami xin chào Sếp! Tôi là trợ lý giọng nam của bạn, rất hân hạnh được đồng hành quản lý tài chính cùng bạn.";

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceSettings.selectedLanguage || 'vi-VN';
    utterance.pitch = voiceSettings.pitch;
    utterance.rate = voiceSettings.rate;
    utterance.volume = voiceSettings.volume;

    // Find and assign voice
    if (voiceSettings.selectedVoiceURI) {
      const match = voices.find(v => v.voiceURI === voiceSettings.selectedVoiceURI);
      if (match) utterance.voice = match;
    } else {
      // Automatic detection using voiceUtils
      let selectedVoice: SpeechSynthesisVoice | null = null;
      
      if (voiceSettings.gender === 'female') {
        selectedVoice = getBestVietnameseFemaleVoice(voices);
      } else {
        const viVoices = voices.filter(v => v.lang.startsWith('vi'));
        const maleVi = viVoices.filter(v => {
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
      } else if (voiceSettings.gender === 'female') {
        // Warning: No female voice found! Show the custom dialog.
        if (onTriggerNoVoiceDialog) {
          onTriggerNoVoiceDialog();
        } else {
          setVoiceNotification("Thiết bị của bạn chưa cài đặt giọng đọc tiếng Việt nữ. Bạn có muốn tải thêm không?");
          setTimeout(() => setVoiceNotification(null), 8000);
        }
        setIsTestSpeaking(false);
        return;
      }
    }

    utterance.onend = () => setIsTestSpeaking(false);
    utterance.onerror = () => setIsTestSpeaking(false);
    setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 45);
  };

  const handleBankToggle = (bankId: string) => {
    const current = [...bankSettings.selectedBanks];
    const idx = current.indexOf(bankId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(bankId);
    }
    onSaveBankSettings({
      ...bankSettings,
      selectedBanks: current
    });
  };

  const executeClearAction = () => {
    if (confirmType === 'expense') {
      onClearTransactions('expense');
    } else if (confirmType === 'income') {
      onClearTransactions('income');
    } else if (confirmType === 'chat') {
      onClearChatHistory();
    } else if (confirmType === 'memory') {
      onClearMemory();
    }
    setConfirmType(null);
  };

  // Preset SMS simulator values
  const triggerSimSMS = (type: 'vcb_in' | 'mbb_out' | 'tcb_out') => {
    let text = '';
    const dateStr = new Date().toLocaleDateString('vi-VN');
    if (type === 'vcb_in') {
      text = `Vietcombank: Giao dich +3,500,000 VND luc ${new Date().toLocaleTimeString()} ngay ${dateStr}. So du cuoi: 12,450,000 VND. Noi dung: CT luong thang 7, hi hi.`;
    } else if (type === 'mbb_out') {
      text = `MB Bank: GD -150,000 VND luc ${new Date().toLocaleTimeString()} ngay ${dateStr}. Tai khoan ..4567. Noi dung: thanh toan tien an trua phở bò nha.`;
    } else if (type === 'tcb_out') {
      text = `Techcombank: GD -80,000 VND tai Highlands Coffee. So du: 2,410,000 VND luc ${new Date().toLocaleTimeString()} ngay ${dateStr}.`;
    }
    onSimulateSMS(text);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-3xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] shadow-2xl relative text-slate-200 font-sans"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-600/20 flex items-center justify-center text-indigo-400 border border-indigo-500/10">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Cài đặt bổ sung</h2>
              <p className="text-[10px] text-slate-500">Đã kích hoạt đồng bộ SharedPreferences & Local Cache</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800/80 bg-slate-950/20 p-2 gap-1 overflow-x-auto scrollbar-none shrink-0">
          {[
            { id: 'voice', label: 'Giọng nói AI', icon: Volume2 },
            { id: 'startup', label: 'Khởi động', icon: Sparkles },
            { id: 'debugVoice', label: 'Debug Voice', icon: Cpu },
            { id: 'security', label: 'Bảo mật & Khóa', icon: Lock },
            { id: 'bank', label: 'Liên kết SMS', icon: Building },
            { id: 'data', label: 'Quản lý Dữ liệu', icon: Database },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                  isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 scrollbar-thin">
          
          {/* TTS notification banner */}
          <AnimatePresence>
            {voiceNotification && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs rounded-xl flex items-start gap-2.5 shadow-md"
              >
                <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-semibold">{voiceNotification}</p>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Vui lòng vào cài đặt hệ điều hành (Accessibility - Text-to-Speech) để tải thêm gói dữ liệu giọng nói tiếng Việt nữ chất lượng cao nha!
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 1. VOICE TAB */}
          {activeTab === 'voice' && (
            <div className="space-y-4">
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      🌸 Tự động đọc tin nhắn
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Tự động phát giọng đọc của Nami ngay khi có tin nhắn mới.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={voiceSettings.autoReadEnabled}
                      onChange={(e) => onSaveVoiceSettings({ ...voiceSettings, autoReadEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>

                <div className="border-t border-white/5 pt-4 grid grid-cols-2 gap-4">
                  {/* Gender Selection */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Giới tính giọng nói</label>
                    <div className="flex bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-xl p-1 gap-1">
                      <button
                        onClick={() => onSaveVoiceSettings({ ...voiceSettings, gender: 'female' })}
                        className={`flex-1 py-1.5 text-center text-xs font-bold rounded-lg cursor-pointer transition-all ${
                          voiceSettings.gender === 'female' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Nữ (Anime)
                      </button>
                      <button
                        onClick={() => onSaveVoiceSettings({ ...voiceSettings, gender: 'male' })}
                        className={`flex-1 py-1.5 text-center text-xs font-bold rounded-lg cursor-pointer transition-all ${
                          voiceSettings.gender === 'male' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Nam
                      </button>
                    </div>
                  </div>

                  {/* Language Selection */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ngôn ngữ đọc</label>
                    <select
                      value={voiceSettings.selectedLanguage}
                      onChange={(e) => onSaveVoiceSettings({ ...voiceSettings, selectedLanguage: e.target.value })}
                      className="w-full bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-indigo-600/50"
                    >
                      <option value="vi-VN">Tiếng Việt (vi-VN)</option>
                      <option value="en-US">English (en-US)</option>
                      <option value="ja-JP">日本語 (ja-JP)</option>
                    </select>
                  </div>
                </div>

                {/* Voice Selection */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Chọn Voice từ hệ thống</label>
                  <select
                    value={voiceSettings.selectedVoiceURI || ''}
                    onChange={(e) => onSaveVoiceSettings({ ...voiceSettings, selectedVoiceURI: e.target.value || null })}
                    className="w-full bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-indigo-600/50"
                  >
                    <option value="">Tự động quét giọng nói tối ưu nhất</option>
                    {voices
                      .filter(v => v.lang.startsWith(voiceSettings.selectedLanguage.split('-')[0]))
                      .map(v => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name} ({v.localService ? 'Offline' : 'Online'})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Speech Attributes Sliders */}
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-4">
                <h3 className="text-xs font-bold text-white">Chỉ số giọng đọc Nami</h3>
                
                <div className="space-y-3">
                  {/* Pitch */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Cao độ (Pitch): {voiceSettings.pitch}</span>
                      <span>{voiceSettings.pitch > 1.2 ? 'Ngọt ngào, cute 🌸' : 'Trầm ấm'}</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="2.0"
                      step="0.05"
                      value={voiceSettings.pitch}
                      onChange={(e) => onSaveVoiceSettings({ ...voiceSettings, pitch: parseFloat(e.target.value) })}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  {/* Rate */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Tốc độ đọc (Rate): {voiceSettings.rate}x</span>
                      <span>Lively</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="2.0"
                      step="0.05"
                      value={voiceSettings.rate}
                      onChange={(e) => onSaveVoiceSettings({ ...voiceSettings, rate: parseFloat(e.target.value) })}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  {/* Volume */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Âm lượng (Volume): {Math.round(voiceSettings.volume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1.0"
                      step="0.1"
                      value={voiceSettings.volume}
                      onChange={(e) => onSaveVoiceSettings({ ...voiceSettings, volume: parseFloat(e.target.value) })}
                      className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/5 flex justify-end">
                  <button
                    onClick={playSample}
                    disabled={isTestSpeaking}
                    className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/25 rounded-xl text-xs font-bold cursor-pointer transition-all disabled:opacity-55 shadow-lg"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isTestSpeaking ? 'Nami đang thử giọng...' : 'Kiểm tra giọng nói (Play Sample)'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 1.8. STARTUP TAB */}
          {activeTab === 'startup' && (
            <div className="space-y-4">
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                  <Sparkles className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-xs font-bold text-white">Thiết lập hành vi khởi động</h3>
                </div>

                {/* playGreeting */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Phát lời chào khi mở ứng dụng</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Tự động chọn ngẫu nhiên 1 trong 30 mẫu lời chào cá nhân hóa khi mở app.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={startupSettings.playGreeting}
                      onChange={(e) => onSaveStartupSettings({ ...startupSettings, playGreeting: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                  </label>
                </div>

                {/* readGreeting */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Đọc lời chào</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Nami sẽ đọc to lời chào khởi động bằng giọng nói AI ngọt ngào.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={startupSettings.readGreeting}
                      onChange={(e) => onSaveStartupSettings({ ...startupSettings, readGreeting: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                  </label>
                </div>

                {/* logoGlow */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Hiệu ứng Logo</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Logo "By Master Di" phát sáng nhẹ nhàng trong 1 giây đầu tiên.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={startupSettings.logoGlow}
                      onChange={(e) => onSaveStartupSettings({ ...startupSettings, logoGlow: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                  </label>
                </div>

                {/* onlineStatus */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Hiệu ứng Online</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Hiển thị thẻ "🟢 Online • Sẵn sàng hỗ trợ" nhỏ dưới logo rồi biến mất sau 3 giây.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={startupSettings.onlineStatus}
                      onChange={(e) => onSaveStartupSettings({ ...startupSettings, onlineStatus: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                  </label>
                </div>

                {/* startupSound */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Âm thanh khởi động</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Phát hiệu ứng âm thanh AI online cực ngắn (&lt;300ms) âm lượng nhỏ khi mở app.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={startupSettings.startupSound}
                      onChange={(e) => onSaveStartupSettings({ ...startupSettings, startupSound: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white" />
                  </label>
                </div>

                {/* chatOpacity */}
                <div className="border-t border-white/5 pt-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">Độ đậm/mờ của nền Chat</h4>
                      <p className="text-[9px] text-slate-500 mt-0.5">Tinh chỉnh độ mờ của nền khung chat so với hình nền phía sau.</p>
                    </div>
                    <span className="text-xs font-mono font-bold text-indigo-400">{(startupSettings.chatOpacity ?? 85)}%</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={startupSettings.chatOpacity ?? 85}
                    onChange={(e) => onSaveStartupSettings({ ...startupSettings, chatOpacity: parseInt(e.target.value) })}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 1.5. DEBUG VOICE TAB */}
          {activeTab === 'debugVoice' && (
            <div className="space-y-4">
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      ⚙️ Toàn bộ giọng đọc trên thiết bị
                    </h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Danh sách đầy đủ các giọng đọc khả dụng trên thiết bị hiện tại.</p>
                  </div>
                  <button
                    onClick={() => openAndroidTtsSettings()}
                    className="flex items-center gap-1 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600 border border-indigo-500/30 text-indigo-300 hover:text-white rounded-xl text-[10px] font-bold cursor-pointer transition-all shadow-md"
                  >
                    Mở Cài đặt TTS Android
                  </button>
                </div>

                <div className="border-t border-white/5 pt-3 space-y-2 max-h-[450px] overflow-y-auto scrollbar-thin pr-1">
                  {voices.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">
                      Không tìm thấy giọng đọc nào khả dụng trên thiết bị này.
                    </div>
                  ) : (
                    voices.map((v) => {
                      const isFem = isFemaleVoice(v);
                      const isViet = isVietnameseVoice(v);
                      const score = getVoicePriorityScore(v);
                      
                      const genderStr = isFem ? 'Nữ 🌸' : (v.name.toLowerCase().replace(/viet[- ]?nam/g, '').includes('male') || v.name.toLowerCase().replace(/viet[- ]?nam/g, '').includes('nam') || v.name.toLowerCase().replace(/viet[- ]?nam/g, '').includes('gmn') ? 'Nam 🧑' : 'Chưa rõ 👤');
                      
                      const engine = (() => {
                        const uriLower = v.voiceURI.toLowerCase();
                        const nameLower = v.name.toLowerCase();
                        if (uriLower.includes('com.google.android.tts') || uriLower.includes('google') || nameLower.includes('google')) {
                          return 'Google Speech Services';
                        }
                        if (uriLower.includes('com.samsung.smt') || uriLower.includes('samsung') || nameLower.includes('samsung')) {
                          return 'Samsung TTS Engine';
                        }
                        if (uriLower.includes('microsoft') || nameLower.includes('microsoft') || uriLower.includes('edge') || nameLower.includes('edge')) {
                          return 'Microsoft Edge TTS';
                        }
                        return v.localService ? 'Hệ thống (Offline)' : 'Trình duyệt / Cloud';
                      })();

                      return (
                        <div key={v.voiceURI} className="p-3 bg-slate-900/60 backdrop-blur-2xl/60 border border-white/[0.03] hover:border-indigo-500/20 rounded-xl flex items-center justify-between gap-3 transition-all">
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[11px] font-bold text-slate-200 truncate block max-w-[280px]" title={v.name}>
                                {v.name}
                              </span>
                              {isViet && (
                                <span className="px-1.5 py-0.5 text-[8px] font-bold rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                  Tiếng Việt 🇻🇳
                                </span>
                              )}
                              {isFem && isViet && (
                                <span className="px-1.5 py-0.5 text-[8px] font-bold rounded bg-pink-500/10 text-pink-400 border border-pink-500/20">
                                  Ưu tiên #{6 - score}
                                </span>
                              )}
                            </div>
                            
                            <div className="flex gap-2 flex-wrap items-center">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                                isFem 
                                  ? 'bg-pink-500/10 text-pink-400 border border-pink-500/10' 
                                  : genderStr.startsWith('Nam') 
                                    ? 'bg-sky-500/10 text-sky-400 border border-sky-500/10' 
                                    : 'bg-slate-800/80 text-slate-400 border border-slate-700/50'
                              }`}>
                                Giới tính: {genderStr}
                              </span>
                              <span className="text-[9px] bg-slate-950/40 text-indigo-400 border border-indigo-950/50 px-1.5 py-0.5 rounded font-mono">
                                Lang: {v.lang}
                              </span>
                              <span className="text-[9px] bg-slate-950/40 text-slate-400 border border-slate-800 px-1.5 py-0.5 rounded">
                                Engine: {engine}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => {
                              window.speechSynthesis.cancel();
                              const text = v.lang.startsWith('vi')
                                ? "Xin chào sếp! Giọng đọc tiếng Việt này đang hoạt động rất tốt nè!"
                                : (v.lang.startsWith('ja') ? "こんにちは、音声テストは成功しました。" : "Hello! Voice test was successful.");
                              const utterance = new SpeechSynthesisUtterance(text);
                              utterance.voice = v;
                              utterance.pitch = voiceSettings.pitch;
                              utterance.rate = voiceSettings.rate;
                              utterance.volume = voiceSettings.volume;
                              window.speechSynthesis.speak(utterance);
                            }}
                            className="p-2 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white rounded-xl transition-all cursor-pointer flex-shrink-0 border border-indigo-500/10"
                            title="Thử giọng đọc"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. SECURITY TAB */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-4.5">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                  <Fingerprint className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-xs font-bold text-white">Xác thực Sinh trắc học & App Lock</h3>
                </div>

                {/* Fingerprint auth toggle */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Xác thực vân tay</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Sử dụng cảm biến vân tay để đăng nhập và thanh toán.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={securitySettings.fingerprintAuth}
                      onChange={(e) => onSaveSecuritySettings({ ...securitySettings, fingerprintAuth: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>

                {/* Face unlock toggle */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Nhận diện khuôn mặt (Face Unlock)</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Khôi phục bảo mật bằng FaceID hoặc Camera AI.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={securitySettings.faceUnlock}
                      onChange={(e) => onSaveSecuritySettings({ ...securitySettings, faceUnlock: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>

                {/* Lock on open toggle */}
                <div className="flex justify-between items-center border-t border-white/5 pt-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Khóa ứng dụng khi mở</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Yêu cầu quét sinh trắc học ngay khi vừa mở ứng dụng lên.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={securitySettings.lockOnOpen}
                      onChange={(e) => onSaveSecuritySettings({ ...securitySettings, lockOnOpen: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>

                {/* Lock after exit toggle */}
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Khóa sau khi thoát ứng dụng</h4>
                    <p className="text-[9px] text-slate-500 mt-0.5">Yêu cầu khóa lại ứng dụng ngay lập tức khi thoát màn hình / ẩn tab.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={securitySettings.lockAfterExit}
                      onChange={(e) => onSaveSecuritySettings({ ...securitySettings, lockAfterExit: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* 3. BANK LINK TAB */}
          {activeTab === 'bank' && (
            <div className="space-y-4">
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      🏦 Đọc SMS Ngân hàng tự động
                    </h3>
                    <p className="text-[9px] text-slate-400 mt-0.5">Sử dụng quyền SMS để bắt biến động số dư và tự động ghi chép.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={bankSettings.smsTrackingEnabled}
                      onChange={(e) => onSaveBankSettings({ ...bankSettings, smsTrackingEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>

                <div className="flex justify-between items-center border-t border-white/5 pt-4">
                  <div>
                    <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                      🔔 Quét Notification Banking App
                    </h3>
                    <p className="text-[9px] text-slate-400 mt-0.5">Nếu Android cho phép Notification Listener, đọc trực tiếp từ thông báo app ngân hàng.</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={bankSettings.appNotificationTrackingEnabled}
                      onChange={(e) => onSaveBankSettings({ ...bankSettings, appNotificationTrackingEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600 peer-checked:after:bg-white"></div>
                  </label>
                </div>
              </div>

              {/* Bank Checklist */}
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="text-xs font-bold text-white">Chọn Ngân hàng muốn theo dõi</h3>
                  <span className="text-[9px] text-slate-500 font-semibold uppercase font-mono bg-slate-900/60 backdrop-blur-2xl border border-slate-800 px-2 py-0.5 rounded-lg">
                    {bankSettings.selectedBanks.length} / {VIETNAMESE_BANKS.length} Bank
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto scrollbar-thin pr-1">
                  {VIETNAMESE_BANKS.map(bank => {
                    const isChecked = bankSettings.selectedBanks.includes(bank.id);
                    return (
                      <button
                        key={bank.id}
                        onClick={() => handleBankToggle(bank.id)}
                        className={`flex items-center justify-between p-2 rounded-xl border text-left cursor-pointer transition-all ${
                          isChecked 
                            ? 'bg-indigo-600/10 border-indigo-500/30 text-white' 
                            : 'bg-slate-900/60 backdrop-blur-2xl border-slate-850 hover:bg-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <img src={bank.logoUrl} alt={bank.shortName} className="w-5 h-5 object-contain bg-white rounded-md p-0.5" />
                          <span className="text-xs font-semibold truncate">{bank.shortName}</span>
                        </div>
                        <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                          isChecked ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700'
                        }`}>
                          {isChecked && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Simulated Actions */}
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-white flex items-center gap-1">
                  💡 Giả lập biến động số dư SMS
                </h3>
                <p className="text-[9px] text-slate-400 leading-relaxed">
                  Nhấp vào một mẫu giao dịch bên dưới để giả lập SMS gửi về điện thoại. Nami sẽ tự động bắt giao dịch, thông báo biến động, phân tích danh mục chi tiêu và đọc to chi tiết bằng giọng nói!
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => triggerSimSMS('vcb_in')}
                    className="bg-slate-900/60 backdrop-blur-2xl hover:bg-slate-800 border border-slate-850 hover:border-slate-750 px-3 py-1.5 rounded-xl text-[10px] font-semibold text-emerald-400 cursor-pointer"
                  >
                    📥 +3.5 triệu (Vietcombank)
                  </button>
                  <button
                    onClick={() => triggerSimSMS('mbb_out')}
                    className="bg-slate-900/60 backdrop-blur-2xl hover:bg-slate-800 border border-slate-850 hover:border-slate-750 px-3 py-1.5 rounded-xl text-[10px] font-semibold text-rose-400 cursor-pointer"
                  >
                    💸 -150k Phở bò (MB Bank)
                  </button>
                  <button
                    onClick={() => triggerSimSMS('tcb_out')}
                    className="bg-slate-900/60 backdrop-blur-2xl hover:bg-slate-800 border border-slate-850 hover:border-slate-750 px-3 py-1.5 rounded-xl text-[10px] font-semibold text-rose-400 cursor-pointer"
                  >
                    ☕ -80k Highlands (Techcombank)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 4. DATA TAB */}
          {activeTab === 'data' && (
            <div className="space-y-4">
              <div className="bg-slate-950/30 border border-white/5 rounded-2xl p-4 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                  <AlertTriangle className="w-5 h-5 text-rose-400" />
                  <h3 className="text-xs font-bold text-white">Xóa & Làm sạch dữ liệu cá nhân</h3>
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Các hành động này tác động trực tiếp lên bộ nhớ LocalStorage và SharedPreferences cache. Vui lòng xác nhận kỹ lưỡng trước khi bấm xóa nhen sếp!
                </p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  {/* Expense Wipe */}
                  <button
                    onClick={() => setConfirmType('expense')}
                    className="flex flex-col items-start p-3 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 rounded-2xl text-left cursor-pointer transition-all"
                  >
                    <span className="text-xs font-bold text-rose-400">Xóa toàn bộ Chi tiêu</span>
                    <span className="text-[9px] text-slate-500 mt-1">Chỉ xóa các khoản chi tiêu hằng ngày. Giữ nguyên thu nhập & tài khoản.</span>
                  </button>

                  {/* Income Wipe */}
                  <button
                    onClick={() => setConfirmType('income')}
                    className="flex flex-col items-start p-3 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 rounded-2xl text-left cursor-pointer transition-all"
                  >
                    <span className="text-xs font-bold text-rose-400">Xóa toàn bộ Thu nhập</span>
                    <span className="text-[9px] text-slate-500 mt-1">Chỉ xóa dòng tiền thu nhập. Không ảnh hưởng giao dịch khác.</span>
                  </button>

                  {/* Chat Wipe */}
                  <button
                    onClick={() => setConfirmType('chat')}
                    className="flex flex-col items-start p-3 bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/20 rounded-2xl text-left cursor-pointer transition-all"
                  >
                    <span className="text-xs font-bold text-amber-400">Xóa lịch sử Chat</span>
                    <span className="text-[9px] text-slate-500 mt-1">Xóa sạch toàn bộ đoạn hội thoại tin nhắn cũ giữa sếp và Nami.</span>
                  </button>

                  {/* Memory Wipe */}
                  <button
                    onClick={() => setConfirmType('memory')}
                    className="flex flex-col items-start p-3 bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/20 rounded-2xl text-left cursor-pointer transition-all"
                  >
                    <span className="text-xs font-bold text-amber-400">Xóa Trí nhớ AI</span>
                    <span className="text-[9px] text-slate-500 mt-1">Xóa sạch những gì Nami đã ghi nhớ về tên, ngân hàng, sở thích... của sếp.</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Outer confirmation alert modal overlay (nested inside this view for simplicity and reliability) */}
        <AnimatePresence>
          {confirmType !== null && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/95 z-30 flex items-center justify-center p-6"
            >
              <div className="bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-2xl p-5 max-w-sm w-full text-center space-y-4 shadow-2xl">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mx-auto">
                  <AlertTriangle className="w-6 h-6 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">Xác nhận xóa dữ liệu?</h4>
                  <p className="text-xxs text-slate-400 leading-relaxed">
                    Hành động này hông thể khôi phục lại được đâu sếp ơi! Sếp có chắc chắn muốn tiến hành xóa sạch dữ liệu này hông ạ?
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    onClick={() => setConfirmType(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    onClick={executeClearAction}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold cursor-pointer shadow-lg shadow-rose-600/15"
                  >
                    Chắc chắn, xóa ngay!
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
