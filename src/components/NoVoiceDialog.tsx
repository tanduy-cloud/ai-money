/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Settings, X } from 'lucide-react';

interface NoVoiceDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export default function NoVoiceDialog({ isOpen, onClose, onOpenSettings }: NoVoiceDialogProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md z-[100] flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-slate-900 border border-amber-500/30 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl relative p-6 text-slate-200 font-sans"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Icon Header */}
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shadow-inner">
              <AlertTriangle className="w-6 h-6 animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Thiếu giọng đọc nữ tiếng Việt
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed px-2">
                Thiết bị của bạn chưa cài đặt giọng đọc tiếng Việt nữ. Bạn có muốn mở phần cài đặt để tải thêm giọng nói không?
              </p>
            </div>
          </div>

          {/* Explanatory instruction list */}
          <div className="mt-5 bg-slate-950/40 border border-slate-800/80 rounded-2xl p-4 text-left space-y-2.5">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Hướng dẫn tải nhanh:</h4>
            <ul className="text-[11px] text-slate-400 space-y-1.5 list-decimal pl-4">
              <li>Mở <strong className="text-slate-300">Cài đặt Text-to-Speech</strong> qua nút bên dưới.</li>
              <li>Chọn bánh răng bên cạnh <strong className="text-slate-300">Công cụ ưa thích</strong> (Google/Samsung TTS).</li>
              <li>Nhấp vào <strong className="text-slate-300">Cài đặt dữ liệu giọng nói</strong>.</li>
              <li>Tìm chọn <strong className="text-slate-300">Tiếng Việt (Vietnam)</strong> và tải về gói giọng đọc Nữ.</li>
            </ul>
          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-all border border-slate-700/50"
            >
              Để sau nhen
            </button>
            <button
              onClick={() => {
                onOpenSettings();
                onClose();
              }}
              className="flex-1 py-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-1.5"
            >
              <Settings className="w-4 h-4" />
              Mở Cài đặt TTS Android
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
