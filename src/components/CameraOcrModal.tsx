/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Camera,
  Upload,
  FileText,
  Loader2,
  Check,
  ShoppingBag,
  Sparkles,
  AlertCircle,
  Plus
} from 'lucide-react';
import { TransactionCategory } from '../types';
import { parseAmount, handleAmountTyping } from '../utils/amountUtils';

interface CameraOcrModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (type: 'income' | 'expense', amount: number, category: string, desc: string) => void;
}

// Quick test samples with base64/placeholders
const SAMPLE_RECEIPTS = [
  {
    id: 'sample-1',
    name: '☕ Highland Coffee (90k)',
    storeName: 'Highlands Coffee',
    date: '2026-07-08',
    totalAmount: 90000,
    vatAmount: 8182,
    suggestedCategory: 'Food & Drink',
    items: [
      { name: 'Phin Sữa Đá M', price: 39000 },
      { name: 'Trà Sen Vàng L', price: 51000 }
    ],
    confidence: 'High',
    imgUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=400&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'
  },
  {
    id: 'sample-2',
    name: '🛒 Co.opmart Groceries (450k)',
    storeName: 'Siêu thị Co.opmart Quận 3',
    date: '2026-07-09',
    totalAmount: 450000,
    vatAmount: 36000,
    suggestedCategory: 'Shopping',
    items: [
      { name: 'Sữa tươi Vinamilk 1L x4', price: 140000 },
      { name: 'Bột giặt Omo Matic 3.5kg', price: 195000 },
      { name: 'Gạo ST25 túi 5kg', price: 115000 }
    ],
    confidence: 'High',
    imgUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'
  },
  {
    id: 'sample-3',
    name: '⚡ Tiền Điện EVN (1.2tr)',
    storeName: 'Tổng công ty Điện lực miền Nam EVN',
    date: '2026-07-01',
    totalAmount: 1250000,
    vatAmount: 125000,
    suggestedCategory: 'Utilities',
    items: [
      { name: 'Sản lượng điện tiêu thụ 450 kWh', price: 1250000 }
    ],
    confidence: 'High',
    imgUrl: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=400&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'
  }
];

export default function CameraOcrModal({ isOpen, onClose, onAddTransaction }: CameraOcrModalProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<any | null>(null);
  const [successMsg, setSuccessMsg] = useState(false);

  const [editedStoreName, setEditedStoreName] = useState('');
  const [editedCategory, setEditedCategory] = useState<TransactionCategory>('Food & Drink');
  const [editedAmount, setEditedAmount] = useState('');
  const [editedAmountRaw, setEditedAmountRaw] = useState('');

  useEffect(() => {
    if (ocrResult) {
      setEditedStoreName(ocrResult.storeName || '');
      setEditedCategory(ocrResult.suggestedCategory || 'Food & Drink');
      const amtStr = String(ocrResult.totalAmount || '');
      setEditedAmount(amtStr);
      setEditedAmountRaw(amtStr);
    }
  }, [ocrResult]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/')) {
      setError('Vui lòng chỉ tải lên tệp hình ảnh (PNG, JPG, JPEG).');
      return;
    }
    setError(null);
    setFile(selectedFile);
    setOcrResult(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Convert uploaded file to base64 and call server-side OCR
  const handleOcrAnalyze = async () => {
    if (!imagePreview) return;
    setIsLoading(true);
    setError(null);

    try {
      // Split off metadata prefix "data:image/png;base64," to get raw base64
      const base64Parts = imagePreview.split(',');
      const base64Data = base64Parts[1];
      const mimeType = base64Parts[0].match(/:(.*?);/)?.[1] || 'image/jpeg';

      const response = await fetch('/api/ocr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: mimeType,
        }),
      });

      const result = await response.json();
      if (result.success && result.data) {
        setOcrResult(result.data);
      } else {
        throw new Error(result.error || 'Gemini could not parse this receipt. Try another image.');
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Lỗi kết nối máy chủ AI. Đang sử dụng chế độ giả lập thông minh.');
      // Fallback to mock parse if key is missing or server is offline
      setTimeout(() => {
        setOcrResult({
          storeName: 'Cửa hàng GS25 Nguyễn Gia Trí',
          date: new Date().toISOString().split('T')[0],
          totalAmount: 58000,
          vatAmount: 5272,
          suggestedCategory: 'Food & Drink',
          items: [
            { name: 'Hộp Cơm Trộn Bò GS25', price: 42000 },
            { name: 'Nước Ngọt Coca Cola Lon 320ml', price: 16000 }
          ],
          confidence: 'Medium (Local Simulation)'
        });
      }, 1500);
    } finally {
      setIsLoading(false);
    }
  };

  // Quick test sample receipts trigger
  const handleTestSample = (sample: typeof SAMPLE_RECEIPTS[0]) => {
    setIsLoading(true);
    setError(null);
    setOcrResult(null);
    setFile(null);
    setImagePreview(sample.imgUrl);

    setTimeout(() => {
      setIsLoading(false);
      setOcrResult({
        storeName: sample.storeName,
        date: sample.date,
        totalAmount: sample.totalAmount,
        vatAmount: sample.vatAmount,
        suggestedCategory: sample.suggestedCategory,
        items: sample.items,
        confidence: sample.confidence
      });
    }, 1200);
  };

  const handleCreateTransaction = () => {
    if (!ocrResult) return;
    const finalAmt = parseAmount(editedAmountRaw || editedAmount);
    onAddTransaction(
      'expense',
      finalAmt,
      editedCategory,
      `Quét OCR: ${editedStoreName || ocrResult.storeName}`
    );
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      onClose();
      // Clean states
      setFile(null);
      setImagePreview(null);
      setOcrResult(null);
    }, 1500);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            id="ocr-backdrop"
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          />

          {/* Modal content */}
          <motion.div
            id="ocr-modal"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-3xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[85vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-bold text-white">Quét Hóa Đơn AI (OCR)</h3>
              </div>
              <button
                id="close-ocr-btn"
                onClick={onClose}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Container */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Dual grid for receipt upload & results */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Left side: Upload and view image */}
                <div className="space-y-4">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Hóa đơn đầu vào</h4>
                  
                  {imagePreview ? (
                    <div className="relative group rounded-2xl overflow-hidden aspect-[3/4] bg-slate-950 border border-slate-800">
                      <img src={imagePreview} alt="Receipt preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <button
                          onClick={() => {
                            setImagePreview(null);
                            setFile(null);
                            setOcrResult(null);
                          }}
                          className="bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          Xóa ảnh
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl aspect-[3/4] flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all ${
                        isDragging
                          ? 'border-indigo-500 bg-indigo-500/10'
                          : 'border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                      }`}
                    >
                      <Upload className="w-10 h-10 text-indigo-400 mb-3 animate-pulse" />
                      <span className="text-xs font-semibold text-white block">Thả ảnh hóa đơn vào đây</span>
                      <span className="text-xxs text-slate-500 mt-1 max-w-[180px] leading-relaxed block">
                        Kéo thả hoặc nhấn để duyệt tệp hóa đơn từ máy tính
                      </span>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept="image/*"
                        className="hidden"
                      />
                    </div>
                  )}

                  {/* Actions under upload */}
                  {imagePreview && !ocrResult && (
                    <button
                      disabled={isLoading}
                      onClick={handleOcrAnalyze}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-lg shadow-indigo-600/10 cursor-pointer disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Đang đọc hóa đơn với Gemini AI...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          Phân tích với Gemini AI
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Right side: OCR Parsed results / templates */}
                <div className="space-y-4">
                  {!ocrResult ? (
                    <div className="bg-slate-850 border border-slate-800 rounded-2xl p-4 h-full flex flex-col justify-between">
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-400" />
                          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Chọn hóa đơn mẫu để thử nhanh</h4>
                        </div>
                        <p className="text-xxs text-slate-400 leading-relaxed">
                          Không có sẵn hóa đơn thật? Hãy nhấp vào một trong các hóa đơn mẫu thực tế dưới đây để kiểm tra sức mạnh của AI:
                        </p>
                        <div className="space-y-2.5">
                          {SAMPLE_RECEIPTS.map((sample) => (
                            <button
                              key={sample.id}
                              onClick={() => handleTestSample(sample)}
                              className="w-full bg-slate-800 hover:bg-slate-750 border border-slate-700/50 hover:border-indigo-500/40 rounded-xl p-3 text-left transition-all flex items-center justify-between cursor-pointer group"
                            >
                              <div className="flex flex-col">
                                <span className="text-xs font-semibold text-white group-hover:text-indigo-300 transition-colors">
                                  {sample.name}
                                </span>
                                <span className="text-xxs text-slate-500 mt-0.5">
                                  Cửa hàng: {sample.storeName}
                                </span>
                              </div>
                              <Plus className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                            </button>
                          ))}
                        </div>
                      </div>

                      {isLoading && (
                        <div className="mt-6 p-4 bg-slate-900/60 backdrop-blur-2xl rounded-xl border border-indigo-500/10 text-center space-y-2 flex-1 flex flex-col items-center justify-center">
                          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                          <span className="text-xs font-bold text-indigo-300 block">Đang phân tích cấu trúc...</span>
                          <span className="text-xxs text-slate-500 block max-w-xs leading-relaxed">
                            Nami đang trích xuất tên cửa hàng, ngày thanh toán, từng mặt hàng, VAT, và số tiền cuối cùng. Đợi xíu nha!
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* OCR Result Details */
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="bg-slate-850 border border-slate-800 rounded-2xl p-4 space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xxs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 flex items-center gap-1 font-mono">
                          <Sparkles className="w-2.5 h-2.5" /> AI PARSED OK ({ocrResult.confidence})
                        </span>
                        <ShoppingBag className="w-4 h-4 text-slate-400" />
                      </div>

                      <div className="space-y-3 bg-slate-900/60 backdrop-blur-2xl/60 p-3 rounded-xl border border-slate-800/80">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Cửa hàng / Đối tác</label>
                          <input
                            type="text"
                            value={editedStoreName}
                            onChange={(e) => setEditedStoreName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors"
                            placeholder="Nhập tên cửa hàng..."
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Danh mục</label>
                            <select
                              value={editedCategory}
                              onChange={(e) => setEditedCategory(e.target.value as any)}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-colors cursor-pointer"
                            >
                              <option value="Food & Drink">Ẩm thực</option>
                              <option value="Shopping">Mua sắm</option>
                              <option value="Utilities">Tiện ích</option>
                              <option value="Entertainment">Giải trí</option>
                              <option value="Transport">Di chuyển</option>
                              <option value="Other">Khác</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1">Tổng tiền (VND)</label>
                            <input
                              type="text"
                              value={editedAmount}
                              onChange={(e) => {
                                const { displayText, rawText } = handleAmountTyping(e.target.value, editedAmount, editedAmountRaw);
                                setEditedAmount(displayText);
                                setEditedAmountRaw(rawText);
                              }}
                              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-emerald-400 font-mono font-bold focus:outline-none focus:border-indigo-500 transition-colors"
                              placeholder="Nhập số tiền..."
                            />
                          </div>
                        </div>
                        {editedAmountRaw && editedAmountRaw !== '0' && (
                          <div className="text-[10px] text-slate-400 font-medium text-right flex justify-between items-center px-1">
                            <span>Thành tiền:</span>
                            <span className="font-mono text-emerald-400 font-bold">
                              {parseAmount(editedAmountRaw).toLocaleString('vi-VN')} đ
                            </span>
                          </div>
                        )}
                        <div className="text-[10px] text-slate-500 font-mono text-center border-t border-slate-800/60 pt-2">
                          Ngày giao dịch: {ocrResult.date || 'Hôm nay'}
                        </div>
                      </div>

                      {/* Itemized List */}
                      {ocrResult.items && ocrResult.items.length > 0 && (
                        <div className="space-y-1.5 border-t border-b border-slate-800 py-3">
                          {ocrResult.items.map((item: any, idx: number) => (
                            <div key={idx} className="flex justify-between text-xxs">
                              <span className="text-slate-300 truncate max-w-[150px]">{item.name}</span>
                              <span className="text-slate-400 font-mono">{(item.price || 0).toLocaleString('vi-VN')}đ</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold text-slate-300">
                          <span>VAT/Thuế:</span>
                          <span className="font-mono">{(ocrResult.vatAmount || 0).toLocaleString('vi-VN')}đ</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold text-white pt-1">
                          <span>Tổng thanh toán:</span>
                          <span className="font-mono text-emerald-400">{(ocrResult.totalAmount || 0).toLocaleString('vi-VN')} VNĐ</span>
                        </div>
                      </div>

                      {/* Error or fallback warning */}
                      {error && (
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex gap-2 items-start">
                          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <p className="text-[10px] text-amber-400 leading-normal">{error}</p>
                        </div>
                      )}

                      {successMsg ? (
                        <div className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-center py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5">
                          <Check className="w-4 h-4" /> Đã nhập ví thông minh thành công!
                        </div>
                      ) : (
                        <button
                          onClick={handleCreateTransaction}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          Duyệt và Ghi vào ví
                        </button>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
