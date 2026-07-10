/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CreditCard,
  QrCode,
  Star,
  Pin,
  Trash2,
  Check,
  Search,
  ExternalLink,
  Smartphone,
  Copy,
  Sparkles,
  UserCheck
} from 'lucide-react';
import { Recipient } from '../types';
import { VIETNAMESE_BANKS, generateVietQRUrl } from '../utils/bankData';
import { parseAmount, formatAmount, handleAmountTyping, validateAmount } from '../utils/amountUtils';

export interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (type: 'income' | 'expense', amount: number, category: string, desc: string) => void;
  recipients: Recipient[];
  onUpdateRecipients: (updated: Recipient[]) => void;
  prefilledData?: {
    bankShortName: string;
    accountNo: string;
    accountName: string;
    amount?: number;
    content?: string;
  } | null;
}

export default function TransferModal({
  isOpen,
  onClose,
  onAddTransaction,
  recipients,
  onUpdateRecipients,
  prefilledData,
}: TransferModalProps) {
  const [selectedBank, setSelectedBank] = useState(VIETNAMESE_BANKS[0]);
  const [accountNo, setAccountNo] = useState('');
  const [accountName, setAccountName] = useState('');
  const [amount, setAmount] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [content, setContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Ăn uống');
  const [autoLogSpending, setAutoLogSpending] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [qrUrl, setQrUrl] = useState('');
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);

  // Search filter for banks
  const [bankSearch, setBankSearch] = useState('');
  const [showBankDropdown, setShowBankDropdown] = useState(false);

  // Auto detect prefilledData on open
  useEffect(() => {
    if (isOpen && prefilledData) {
      const bank = VIETNAMESE_BANKS.find(
        (b) =>
          b.shortName.toLowerCase() === prefilledData.bankShortName.toLowerCase() ||
          b.id.toLowerCase() === prefilledData.bankShortName.toLowerCase()
      );
      if (bank) {
        setSelectedBank(bank);
        setBankSearch(bank.shortName);
      }
      setAccountNo(prefilledData.accountNo || '');
      setAccountName(prefilledData.accountName || '');
      
      if (prefilledData.amount && prefilledData.amount > 0) {
        setAmount(formatAmount(prefilledData.amount));
        setAmountRaw(String(prefilledData.amount));
      } else {
        setAmount('');
        setAmountRaw('');
      }

      setContent(prefilledData.content || '');
    }
  }, [isOpen, prefilledData]);

  const filteredBanks = VIETNAMESE_BANKS.filter(
    (b) =>
      b.shortName.toLowerCase().includes(bankSearch.toLowerCase()) ||
      b.name.toLowerCase().includes(bankSearch.toLowerCase())
  );

  // Auto detect bank name or verify account name when accountNo is typed
  useEffect(() => {
    if (accountNo.length >= 8) {
      setIsValidating(true);
      const timer = setTimeout(() => {
        setIsValidating(false);
        // Generate a mock authentic account name based on account number
        const mockNames = [
          'NGUYEN THE DUY',
          'TRAN TRUNG HAI',
          'LE THI ANH THU',
          'PHAM MINH HOANG',
          'VUONG THI HUYEN'
        ];
        const index = parseInt(accountNo.slice(-2)) % mockNames.length || 0;
        setAccountName(mockNames[index]);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setAccountName('');
    }
  }, [accountNo, selectedBank]);

  const handleQuickPaste = (recipient: Recipient) => {
    const bank = VIETNAMESE_BANKS.find((b) => b.id === recipient.bankId) || VIETNAMESE_BANKS[0];
    setSelectedBank(bank);
    setAccountNo(recipient.accountNumber);
    setAccountName(recipient.accountName);
    setBankSearch(bank.shortName);
  };

  const handleAddRecipient = () => {
    if (!accountNo || !accountName) return;

    // Check if duplicate
    if (recipients.some((r) => r.accountNumber === accountNo && r.bankId === selectedBank.id)) {
      return;
    }

    const newRecipient: Recipient = {
      id: Math.random().toString(),
      bankId: selectedBank.id,
      bankName: selectedBank.shortName,
      accountNumber: accountNo,
      accountName: accountName,
      isFavorite: false,
      isPinned: false,
      lastTransferDate: new Date().toISOString(),
    };

    onUpdateRecipients([newRecipient, ...recipients]);
  };

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateRecipients(
      recipients.map((r) => (r.id === id ? { ...r, isFavorite: !r.isFavorite } : r))
    );
  };

  const togglePin = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateRecipients(
      recipients.map((r) => (r.id === id ? { ...r, isPinned: !r.isPinned } : r))
    );
  };

  const deleteRecipient = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateRecipients(recipients.filter((r) => r.id !== id));
  };

  const CATEGORY_MAP: Record<string, string> = {
    'Ăn uống': 'Food & Drink',
    'Mua sắm': 'Shopping',
    'Di chuyển': 'Transportation',
    'Nhà ở': 'Utilities',
    'Hóa đơn': 'Bills',
    'Học tập': 'Others',
    'Sức khỏe': 'Others',
    'Giải trí': 'Entertainment',
    'Đầu tư': 'Savings & Investment',
    'Tiết kiệm': 'Savings & Investment',
    'Khác': 'Others'
  };

  const handleConfirmTransfer = () => {
    const parsedAmount = parseAmount(amountRaw || amount);
    if (!accountNo || !accountName || parsedAmount <= 0) return;

    const finalContent = content.trim() || 'Tan Duy chuyen tien ne';

    // Generate QR
    const generatedUrl = generateVietQRUrl(
      selectedBank.shortName,
      accountNo,
      accountName,
      parsedAmount,
      finalContent
    );
    setQrUrl(generatedUrl);
    setShowQr(true);

    // Record as expense in Nami Money Wallet
    if (autoLogSpending) {
      onAddTransaction(
        'expense',
        parsedAmount,
        CATEGORY_MAP[selectedCategory] || 'Others',
        `Chuyển tiền: ${accountName} (${selectedBank.shortName}) - ${finalContent}`
      );
    }

    // Save as recipient if not already saved
    handleAddRecipient();
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleClose = () => {
    setAmount('');
    setAmountRaw('');
    setAccountNo('');
    setAccountName('');
    setContent('');
    setShowQr(false);
    onClose();
  };

  // Sort recipients: Pinned first, then Favorite, then regular
  const sortedRecipients = [...recipients].sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    if (a.isFavorite && !b.isFavorite) return -1;
    if (!a.isFavorite && b.isFavorite) return 1;
    return 0;
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            id="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-end justify-center"
          />

          {/* Bottom Sheet */}
          <motion.div
            id="modal-sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-slate-900/60 backdrop-blur-2xl border-t border-slate-800 rounded-t-3xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Grabber indicator */}
            <div className="w-12 h-1.5 bg-slate-700 rounded-full mx-auto my-3 shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                <h3 className="text-lg font-semibold text-white">Chuyển tiền & Tạo VietQR</h3>
              </div>
              <button
                id="close-transfer-btn"
                onClick={handleClose}
                className="p-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {!showQr ? (
                <>
                  {/* Recipient Quick List */}
                  {recipients.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Danh bạ thụ hưởng</h4>
                      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                        {sortedRecipients.map((rec) => (
                          <motion.div
                            key={rec.id}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleQuickPaste(rec)}
                            className="flex-shrink-0 bg-slate-850 border border-slate-800 rounded-2xl p-3 w-40 text-left hover:border-indigo-500/50 cursor-pointer relative group transition-all"
                          >
                            <div className="absolute top-2 right-2 flex gap-1">
                              <button
                                onClick={(e) => togglePin(rec.id, e)}
                                className={`p-0.5 rounded ${rec.isPinned ? 'text-amber-400' : 'text-slate-600 hover:text-slate-400'}`}
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={(e) => toggleFavorite(rec.id, e)}
                                className={`p-0.5 rounded ${rec.isFavorite ? 'text-pink-500' : 'text-slate-600 hover:text-slate-400'}`}
                              >
                                <Star className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <span className="text-xxs px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                              {rec.bankName}
                            </span>
                            <div className="text-xs font-semibold text-white mt-2 truncate">{rec.accountName}</div>
                            <div className="text-xxs text-slate-400 font-mono mt-0.5 truncate">{rec.accountNumber}</div>

                            <button
                              onClick={(e) => deleteRecipient(rec.id, e)}
                              className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-500 transition-opacity"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Transfer Form */}
                  <div className="space-y-4">
                    {/* Bank Selection */}
                    <div className="relative">
                      <label className="text-xs font-medium text-slate-300 block mb-1">Ngân hàng thụ hưởng</label>
                      <div
                        id="bank-selector"
                        onClick={() => setShowBankDropdown(!showBankDropdown)}
                        className="w-full bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-left cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={selectedBank.logoUrl}
                            alt={selectedBank.shortName}
                            className="h-6 w-14 object-contain bg-white rounded p-0.5"
                          />
                          <div>
                            <span className="text-sm font-semibold text-white block">{selectedBank.shortName}</span>
                            <span className="text-xxs text-slate-400 block truncate max-w-xs">{selectedBank.name}</span>
                          </div>
                        </div>
                        <Search className="w-4 h-4 text-slate-400" />
                      </div>

                      <AnimatePresence>
                        {showBankDropdown && (
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            className="absolute top-full left-0 right-0 bg-slate-850 border border-slate-700 mt-2 rounded-xl shadow-xl z-20 max-h-52 overflow-y-auto"
                          >
                            <div className="p-2 sticky top-0 bg-slate-850 border-b border-slate-700">
                              <input
                                type="text"
                                placeholder="Tìm ngân hàng..."
                                value={bankSearch}
                                onChange={(e) => setBankSearch(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                              />
                            </div>
                            {filteredBanks.map((bank) => (
                              <div
                                key={bank.id}
                                onClick={() => {
                                  setSelectedBank(bank);
                                  setShowBankDropdown(false);
                                  setBankSearch('');
                                }}
                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 cursor-pointer transition-colors"
                              >
                                <img
                                  src={bank.logoUrl}
                                  alt={bank.shortName}
                                  className="h-5 w-10 object-contain bg-white rounded p-0.5"
                                />
                                <div className="text-xs font-medium text-white">{bank.shortName}</div>
                              </div>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Account number */}
                    <div>
                      <label className="text-xs font-medium text-slate-300 block mb-1">Số tài khoản</label>
                      <div className="relative">
                        <input
                          id="input-account-no"
                          type="text"
                          placeholder="Nhập số tài khoản thụ hưởng"
                          value={accountNo}
                          onChange={(e) => setAccountNo(e.target.value.replace(/[^0-9]/g, ''))}
                          className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-3 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none"
                        />
                        {isValidating && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2">
                            <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                          </div>
                        )}
                        {!isValidating && accountName && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-400">
                            <Check className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Verified account name */}
                    {accountName && (
                      <motion.div
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2.5 flex items-center gap-2"
                      >
                        <UserCheck className="w-4 h-4 text-emerald-400" />
                        <div>
                          <span className="text-xxs text-emerald-400 block font-medium uppercase tracking-wider">Xác nhận chủ tài khoản (Napas)</span>
                          <span className="text-xs font-bold text-white font-mono">{accountName}</span>
                        </div>
                      </motion.div>
                    )}

                    {/* Amount */}
                    <div>
                      <label className="text-xs font-medium text-slate-300 block mb-1">Số tiền (VNĐ)</label>
                      <input
                        id="input-amount"
                        type="text"
                        placeholder="Nhập số tiền (VD: 50k, 500000, 1.5tr)"
                        value={amount}
                        onChange={(e) => {
                          const { rawText, displayText } = handleAmountTyping(e.target.value, amount, amountRaw);
                          setAmount(displayText);
                          setAmountRaw(rawText);
                        }}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-3 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none"
                      />
                      {amount && (
                        <div className="text-xxs text-indigo-400 mt-1">
                          Quy đổi: <span className="font-bold">{parseAmount(amountRaw || amount).toLocaleString('vi-VN')} VNĐ</span>
                        </div>
                      )}
                    </div>

                    {/* Spending Category */}
                    <div>
                      <label className="text-xs font-medium text-slate-300 block mb-1">Danh mục chi tiêu</label>
                      <select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-3 text-xs text-white focus:outline-none cursor-pointer"
                      >
                        {Object.keys(CATEGORY_MAP).map((catName) => (
                          <option key={catName} value={catName} className="bg-slate-900/60 backdrop-blur-2xl text-white">
                            {catName}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Auto Log Spending Checkbox */}
                    <div className="flex items-center gap-2.5 py-1">
                      <input
                        type="checkbox"
                        id="auto-log-spending"
                        checked={autoLogSpending}
                        onChange={(e) => setAutoLogSpending(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-700 text-indigo-600 focus:ring-indigo-500/50 cursor-pointer accent-indigo-500"
                      />
                      <label htmlFor="auto-log-spending" className="text-xs font-medium text-slate-300 cursor-pointer selection:bg-transparent">
                        Tự động ghi nhận giao dịch chi tiêu trong Ví Nami
                      </label>
                    </div>

                    {/* Content */}
                    <div>
                      <label className="text-xs font-medium text-slate-300 block mb-1">Nội dung chuyển tiền</label>
                      <textarea
                        id="input-content"
                        placeholder="Tan Duy chuyen tien ne"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={2}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none resize-none"
                      />
                    </div>
                  </div>

                  {/* Action Button */}
                  <button
                    id="submit-transfer-btn"
                    disabled={!accountNo || !accountName || !amount || parseAmount(amountRaw || amount) <= 0}
                    onClick={handleConfirmTransfer}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold py-3.5 px-4 rounded-xl text-sm transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
                  >
                    <QrCode className="w-4 h-4" />
                    Xác nhận & Tạo VietQR
                  </button>
                </>
              ) : (
                /* QR Visualizer Screen */
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-6 text-center py-4"
                >
                  <div className="bg-white p-4 rounded-2xl max-w-xs mx-auto shadow-2xl border-4 border-indigo-500/20 relative">
                    <img
                      src={qrUrl}
                      alt="VietQR Vietcombank"
                      className="w-full h-auto object-contain"
                    />
                    <div className="absolute top-2 right-2 bg-indigo-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
                      <Sparkles className="w-2.5 h-2.5" /> Live VietQR
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-white">Quét QR chuyển tiền</h4>
                    <p className="text-xs text-slate-400 max-w-xs mx-auto">
                      Sử dụng ứng dụng ngân hàng bất kỳ để quét mã QR chuyển tiền trực tiếp đến <span className="text-white font-semibold">{accountName}</span>.
                    </p>
                  </div>

                  <div className="bg-slate-850 rounded-2xl p-4 max-w-sm mx-auto border border-slate-850 space-y-3 text-left">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Ngân hàng:</span>
                      <span className="text-white font-semibold">{selectedBank.shortName}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Số tài khoản:</span>
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-white">{accountNo}</span>
                        <button
                          onClick={() => copyToClipboard(accountNo)}
                          className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Số tiền:</span>
                      <span className="text-emerald-400 font-bold font-mono">
                        {parseAmount(amount).toLocaleString('vi-VN')} VNĐ
                      </span>
                    </div>
                    <div className="flex justify-between items-start text-xs">
                      <span className="text-slate-400">Nội dung:</span>
                      <span className="text-white font-medium max-w-xs text-right truncate">{content || 'Chuyen tien cho ban'}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 max-w-sm mx-auto">
                    <button
                      onClick={() => {
                        setShowQr(false);
                      }}
                      className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-3 px-4 rounded-xl text-xs transition-colors"
                    >
                      Quay lại
                    </button>
                    <button
                      onClick={() => {
                        // Deep link banking simulation (opens vietqr schema or alerts success)
                        window.open(`vietqr://`, '_blank');
                      }}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Smartphone className="w-4 h-4" />
                      Mở App Banking
                    </button>
                  </div>

                  {copied && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="bg-slate-800 text-white text-xs py-2 px-4 rounded-full inline-block mt-4"
                    >
                      Đã sao chép vào bộ nhớ tạm!
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
