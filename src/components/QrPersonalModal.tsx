/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  QrCode,
  Camera,
  Upload,
  User,
  CreditCard,
  Building2,
  Check,
  Sparkles,
  Smartphone,
  Save,
  Trash2,
  AlertCircle
} from 'lucide-react';
import { VIETNAMESE_BANKS } from '../utils/bankData';
import { parseQrCodeString } from '../utils/qrParser';
import jsQR from 'jsqr';

interface QrPersonalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScannedTransfer: (scannedData: {
    bankShortName: string;
    accountNo: string;
    accountName: string;
    amount?: number;
    content?: string;
  }) => void;
}

export default function QrPersonalModal({
  isOpen,
  onClose,
  onScannedTransfer,
}: QrPersonalModalProps) {
  // Tabs
  const [activeTab, setActiveTab] = useState<'vietqr' | 'custom'>('vietqr');

  // Config VietQR Cá Nhân
  const [myBank, setMyBank] = useState(VIETNAMESE_BANKS[0]);
  const [myAccountNo, setMyAccountNo] = useState('');
  const [myAccountName, setMyAccountName] = useState('');
  const [bankSearch, setBankSearch] = useState('');
  const [showBankDropdown, setShowBankDropdown] = useState(false);

  // Custom QR Image Upload
  const [customQrImage, setCustomQrImage] = useState<string | null>(null);

  // Camera Reader States
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Load from local storage on mount
  useEffect(() => {
    try {
      const savedBankId = localStorage.getItem('nami_personal_qr_bank_id');
      const savedAccount = localStorage.getItem('nami_personal_qr_account');
      const savedName = localStorage.getItem('nami_personal_qr_name');
      const savedType = localStorage.getItem('nami_personal_qr_type');
      const savedCustomImage = localStorage.getItem('nami_personal_custom_qr_image');

      if (savedBankId) {
        const bank = VIETNAMESE_BANKS.find(b => b.id === savedBankId);
        if (bank) setMyBank(bank);
      }
      if (savedAccount) setMyAccountNo(savedAccount);
      if (savedName) setMyAccountName(savedName);
      if (savedType === 'custom') setActiveTab('custom');
      if (savedCustomImage) setCustomQrImage(savedCustomImage);
    } catch (e) {
      console.error('Error loading QR config', e);
    }
  }, []);

  // Filter banks
  const filteredBanks = VIETNAMESE_BANKS.filter(
    (b) =>
      b.shortName.toLowerCase().includes(bankSearch.toLowerCase()) ||
      b.name.toLowerCase().includes(bankSearch.toLowerCase())
  );

  // Save config
  const handleSaveVietQrConfig = () => {
    localStorage.setItem('nami_personal_qr_bank_id', myBank.id);
    localStorage.setItem('nami_personal_qr_account', myAccountNo);
    localStorage.setItem('nami_personal_qr_name', myAccountName);
    localStorage.setItem('nami_personal_qr_type', 'vietqr');
    
    // Play success chime
    playTone(659.25, 'triangle', 0.15);
    setTimeout(() => playTone(880, 'triangle', 0.2), 100);
  };

  // Upload custom QR
  const handleCustomQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setCustomQrImage(base64);
        localStorage.setItem('nami_personal_custom_qr_image', base64);
        localStorage.setItem('nami_personal_qr_type', 'custom');
        playTone(880, 'sine', 0.15);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  // Delete Custom QR
  const handleDeleteCustomQr = () => {
    setCustomQrImage(null);
    localStorage.removeItem('nami_personal_custom_qr_image');
  };

  // Synthesize audios
  const playTone = (freq: number, type: OscillatorType = 'sine', duration = 0.2) => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (err) {}
  };

  // Camera Controls
  const startCamera = async () => {
    setIsCameraActive(true);
    setCameraError(null);

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play();
        
        // Start processing frames
        animationFrameRef.current = requestAnimationFrame(scanQrFrame);
      }
    } catch (err: any) {
      console.error('Camera permissions or source issue', err);
      setCameraError('Không thể mở Camera. Vui lòng cấp quyền camera trong trình duyệt nhen sếp!');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    setIsCameraActive(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  // Scan frame by frame
  const scanQrFrame = () => {
    if (!videoRef.current || !canvasRef.current || !isCameraActive) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        // Found QR Code!
        const scannedText = code.data;
        console.log("Scanned text:", scannedText);
        
        const parsed = parseQrCodeString(scannedText);
        if (parsed && parsed.accountNumber && parsed.bankShortName) {
          // Success tone (high pitched chime)
          playTone(523.25, 'sine', 0.1); // C5
          setTimeout(() => playTone(659.25, 'sine', 0.1), 80); // E5
          setTimeout(() => playTone(783.99, 'sine', 0.15), 160); // G5
          setTimeout(() => playTone(1046.50, 'sine', 0.2), 240); // C6

          // Trigger callback
          onScannedTransfer({
            bankShortName: parsed.bankShortName,
            accountNo: parsed.accountNumber,
            accountName: parsed.accountName || '',
            amount: parsed.amount,
            content: parsed.content,
          });

          // Stop camera and close
          stopCamera();
          onClose();
          return;
        } else {
          // Unsupported QR format beep
          playTone(220, 'sawtooth', 0.2);
        }
      }
    }

    if (isCameraActive) {
      animationFrameRef.current = requestAnimationFrame(scanQrFrame);
    }
  };

  // Toggle camera
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
    }
  }, [isOpen]);

  // Generate my VietQR url
  const hasMyDetails = myAccountNo && myAccountName;
  const myVietQrUrl = hasMyDetails
    ? `https://img.vietqr.io/image/${myBank.shortName}-${myAccountNo}-compact2.png?accountName=${encodeURIComponent(myAccountName.toUpperCase())}`
    : '';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-end justify-center"
          />

          {/* Bottom Sheet / Dialog container */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 220 }}
            className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-slate-900/60 backdrop-blur-2xl border-t border-slate-800 rounded-t-[32px] shadow-2xl z-50 overflow-hidden flex flex-col max-h-[95vh]"
          >
            {/* Grabber indicator */}
            <div className="w-12 h-1.5 bg-slate-700 rounded-full mx-auto my-3 shrink-0" />

            {/* Header */}
            <div className="flex items-center justify-between px-6 pb-4 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white uppercase tracking-wider">QR Thanh toán & Nhận tiền</h3>
              </div>
              <button
                onClick={onClose}
                className="p-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* QR code visualizer section */}
              <div className="bg-slate-950/60 border border-slate-850 p-5 rounded-2xl flex flex-col items-center text-center relative overflow-hidden">
                <div className="absolute top-0 left-0 bg-indigo-500/10 text-indigo-300 font-bold font-mono text-[9px] px-3 py-1 rounded-br-xl uppercase tracking-wider border-r border-b border-white/5">
                  Két sắt nhận tiền
                </div>

                {/* Tabs */}
                <div className="flex gap-1.5 bg-slate-900/60 backdrop-blur-2xl border border-slate-800 p-1 rounded-xl w-full max-w-xs mt-3 mb-5">
                  <button
                    onClick={() => {
                      setActiveTab('vietqr');
                      localStorage.setItem('nami_personal_qr_type', 'vietqr');
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xxs font-bold uppercase transition-all cursor-pointer ${
                      activeTab === 'vietqr' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    Tạo VietQR
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab('custom');
                      localStorage.setItem('nami_personal_qr_type', 'custom');
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xxs font-bold uppercase transition-all cursor-pointer ${
                      activeTab === 'custom' ? 'bg-indigo-600 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    QR Của Tôi
                  </button>
                </div>

                {/* Display QR based on active Tab */}
                {activeTab === 'vietqr' ? (
                  hasMyDetails ? (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="space-y-4"
                    >
                      <div className="bg-white p-4 rounded-xl max-w-[200px] mx-auto shadow-xl border-4 border-indigo-500/10 relative">
                        <img src={myVietQrUrl} alt="VietQR Ca Nhan" className="w-full h-auto object-contain" />
                        <div className="absolute bottom-1 right-1 bg-indigo-600 text-white font-mono font-bold text-[6px] px-1.5 py-0.5 rounded-full shadow">
                          VietQR Live
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white font-mono">{myAccountName.toUpperCase()}</p>
                        <p className="text-xxs text-slate-400 font-medium font-mono mt-0.5">
                          {myBank.shortName} • {myAccountNo}
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="py-8 px-4 text-center space-y-3">
                      <div className="w-12 h-12 bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-2xl flex items-center justify-center text-slate-500 mx-auto">
                        <User className="w-6 h-6" />
                      </div>
                      <h4 className="text-xs font-semibold text-slate-300">Cấu hình VietQR nhận tiền</h4>
                      <p className="text-xxs text-slate-500 max-w-xs mx-auto leading-relaxed">
                        Sếp vui lòng điền thông tin tài khoản bên dưới để Nami tự động tạo mã VietQR chuẩn nha!
                      </p>
                    </div>
                  )
                ) : (
                  // Custom QR Code Tab
                  customQrImage ? (
                    <motion.div
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="space-y-4"
                    >
                      <div className="bg-white p-3 rounded-xl max-w-[200px] mx-auto shadow-xl border border-slate-200 relative group">
                        <img src={customQrImage} alt="Custom QR code" className="w-full h-auto object-contain max-h-[200px]" />
                        <button
                          onClick={handleDeleteCustomQr}
                          className="absolute -top-2 -right-2 p-1.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-lg cursor-pointer transition-colors"
                          title="Xóa QR"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xxs text-slate-400">Ảnh mã QR tĩnh đã được tải lên thiết bị của sếp</p>
                    </motion.div>
                  ) : (
                    <div className="py-8 px-4 text-center space-y-4 flex flex-col items-center">
                      <div className="w-12 h-12 bg-slate-900/60 backdrop-blur-2xl border border-slate-800 rounded-2xl flex items-center justify-center text-slate-500">
                        <Upload className="w-6 h-6 animate-pulse" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-slate-300">Tải lên ảnh QR nhận tiền của sếp</h4>
                        <p className="text-xxs text-slate-500 max-w-xs mx-auto leading-relaxed mt-1">
                          Nếu sếp đã có sẵn ảnh QR tài khoản MoMo, ZaloPay hoặc Ngân hàng riêng, hãy tải tệp ảnh lên đây nha!
                        </p>
                      </div>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 hover:border-indigo-500/50 text-indigo-300 font-bold px-4 py-2 rounded-xl text-xxs transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Upload className="w-3.5 h-3.5" /> Chọn ảnh QR thụ hưởng
                      </button>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handleCustomQrUpload}
                        className="hidden"
                      />
                    </div>
                  )
                )}
              </div>

              {/* Configure Form for VietQR */}
              {activeTab === 'vietqr' && (
                <div className="bg-slate-950/30 border border-slate-850 p-4 rounded-2xl space-y-4">
                  <div className="flex items-center gap-1.5 border-b border-slate-850 pb-2">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    <span className="text-[10px] font-bold text-slate-300 uppercase">Cài đặt thụ hưởng của sếp</span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xxs">
                    {/* Bank selection dropdown */}
                    <div className="relative">
                      <label className="text-slate-400 font-semibold block mb-1 uppercase tracking-wider">Ngân hàng nhận tiền</label>
                      <div
                        onClick={() => setShowBankDropdown(!showBankDropdown)}
                        className="w-full bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl px-3.5 py-2.5 text-left cursor-pointer flex items-center justify-between text-white transition-colors"
                      >
                        <span className="font-bold">{myBank.shortName}</span>
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                      </div>

                      {showBankDropdown && (
                        <div className="absolute left-0 right-0 bg-slate-850 border border-slate-700 mt-1.5 rounded-xl shadow-xl z-30 max-h-40 overflow-y-auto">
                          <div className="p-2 sticky top-0 bg-slate-850 border-b border-slate-700">
                            <input
                              type="text"
                              placeholder="Tìm ngân hàng..."
                              value={bankSearch}
                              onChange={(e) => setBankSearch(e.target.value)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xxs text-white focus:outline-none"
                            />
                          </div>
                          {filteredBanks.map((bank) => (
                            <div
                              key={bank.id}
                              onClick={() => {
                                setMyBank(bank);
                                setShowBankDropdown(false);
                                setBankSearch('');
                              }}
                              className="px-4 py-2 hover:bg-slate-800 cursor-pointer text-white font-bold transition-colors"
                            >
                              {bank.shortName}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Account number */}
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1 uppercase tracking-wider">Số tài khoản</label>
                      <input
                        type="text"
                        placeholder="Nhập số tài khoản thụ hưởng"
                        value={myAccountNo}
                        onChange={(e) => setMyAccountNo(e.target.value.replace(/[^0-9]/g, ''))}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>

                    {/* Account Name */}
                    <div>
                      <label className="text-slate-400 font-semibold block mb-1 uppercase tracking-wider">Tên chủ tài khoản (Không dấu)</label>
                      <input
                        type="text"
                        placeholder="Ví dụ: NGUYEN VAN A"
                        value={myAccountName}
                        onChange={(e) => setMyAccountName(e.target.value.toUpperCase())}
                        className="w-full bg-slate-800 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-white font-mono placeholder:text-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handleSaveVietQrConfig}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-4 rounded-xl text-xxs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Save className="w-3.5 h-3.5" /> Lưu Cấu Hình Nhận Tiền
                  </button>
                </div>
              )}

              {/* Live camera QR scanner section */}
              <div className="bg-slate-950/60 border border-slate-850 p-4 rounded-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-pink-400" />
                    <span className="text-[10px] font-bold text-slate-300 uppercase">Quét mã QR Chuyển khoản</span>
                  </div>
                  {isCameraActive && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  )}
                </div>

                {isCameraActive ? (
                  <div className="relative rounded-2xl overflow-hidden aspect-video bg-slate-950 border border-slate-800 flex items-center justify-center">
                    <video
                      ref={videoRef}
                      className="w-full h-full object-cover"
                    />
                    {/* Hidden canvas for jsQR processing */}
                    <canvas ref={canvasRef} className="hidden" />

                    {/* Overlay scanner reticle */}
                    <div className="absolute inset-0 border-2 border-indigo-500/10 pointer-events-none flex items-center justify-center">
                      <div className="w-36 h-36 border-2 border-dashed border-indigo-400/80 rounded-2xl relative animate-pulse">
                        {/* Scanning lasers / line effect */}
                        <div className="absolute left-0 right-0 h-0.5 bg-indigo-400 shadow-lg shadow-indigo-400/80 top-0 animate-[bounce_2.5s_infinite]" />
                      </div>
                    </div>

                    {/* Stop button overlay */}
                    <button
                      onClick={stopCamera}
                      className="absolute bottom-3 right-3 bg-rose-600/90 hover:bg-rose-500 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] transition-all cursor-pointer shadow-lg"
                    >
                      Tắt Camera
                    </button>
                  </div>
                ) : (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-xxs text-slate-400 leading-normal max-w-sm mx-auto">
                      Quét mã QR VietQR, QR Ngân hàng bất kỳ để tự động mở nhanh màn hình điền sẵn thông tin giao dịch nhen sếp!
                    </p>
                    <button
                      onClick={startCamera}
                      className="bg-pink-600 hover:bg-pink-500 text-white font-bold py-2.5 px-6 rounded-xl text-xxs transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer shadow-lg shadow-pink-600/10"
                    >
                      <Camera className="w-3.5 h-3.5" /> Bật Camera Quét QR
                    </button>
                  </div>
                )}

                {cameraError && (
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-xl flex gap-2 items-start text-xxs">
                    <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <p className="leading-relaxed font-semibold">{cameraError}</p>
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
