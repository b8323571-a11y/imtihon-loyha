import React, { useState, useEffect } from 'react';
import {
  X,
  User as UserIcon,
  ShoppingBag,
  Heart,
  LogOut,
  ShieldCheck,
  Mail,
  Phone,
  ArrowLeft,
  Sparkles,
  Lock,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  Info,
  KeyRound,
  BellRing,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import { Order, Product } from '../types';
import { formatPrice, formatDate } from '../utils/formatters';
import { api } from '../services/api';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  allProducts: Product[];
  onOpenProductDetails: (product: Product) => void;
  openAdminModal: () => void;
}

// Helper to play a realistic SMS incoming notification chime
function playSmsSound() {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
    osc.frequency.setValueAtTime(1320, audioCtx.currentTime + 0.1); // E6 note
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.36);
  } catch (e) {
    // Audio autoplay restrictions fallback
  }
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  onClose,
  orders,
  allProducts,
  onOpenProductDetails,
  openAdminModal
}) => {
  if (!isOpen) return null;

  const { user, loginWithPhone, adminLogin, logout, isAdmin, loginAsDemoCustomer } = useAuth();
  const { wishlist, wishlistCount } = useWishlist();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'profile' | 'orders' | 'wishlist'>('profile');
  const [authMode, setAuthMode] = useState<'uzum_sms' | 'admin_secure'>('uzum_sms');

  // Uzum Market Auth States
  const [authStep, setAuthStep] = useState<'phone' | 'otp'>('phone');
  const [phoneDigits, setPhoneDigits] = useState('700380815');
  const [fullName, setFullName] = useState('Abdurahmon');
  const [userEmail, setUserEmail] = useState('b18193821@gmail.com');
  const [otpCode, setOtpCode] = useState(['', '', '', '']);
  const [generatedSmsCode, setGeneratedSmsCode] = useState<string>('4892');
  const [showSmsPushBanner, setShowSmsPushBanner] = useState<boolean>(false);
  const [timer, setTimer] = useState(59);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);

  // Admin Secure Login States
  const [adminPhoneOrEmail, setAdminPhoneOrEmail] = useState('700380815');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  // Timer countdown for OTP
  useEffect(() => {
    let interval: any = null;
    if (authStep === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer(t => t - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [authStep, timer]);

  // Clean phone formatter
  const handlePhoneChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '');
    if (cleaned.startsWith('998')) {
      setPhoneDigits(cleaned.slice(3, 12));
    } else {
      setPhoneDigits(cleaned.slice(0, 9));
    }
  };

  const formattedDisplayPhone = () => {
    let d = phoneDigits;
    let res = '+998 ';
    if (d.length > 0) res += '(' + d.substring(0, 2);
    if (d.length >= 2) res += ') ' + d.substring(2, 5);
    if (d.length >= 5) res += '-' + d.substring(5, 7);
    if (d.length >= 7) res += '-' + d.substring(7, 9);
    return res;
  };

  // Step 1: Request Real SMS
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneDigits.length < 7) {
      showToast('Iltimos, telefon raqamingizni to‘g‘ri kiriting', 'error');
      return;
    }

    setLoading(true);
    try {
      const fullPhone = '+998 ' + phoneDigits;
      const res = await api.sendSms(fullPhone);

      // Play SMS chime sound
      playSmsSound();

      // Set generated code
      setGeneratedSmsCode(res.code || '1234');
      setShowSmsPushBanner(true);
      setAuthStep('otp');
      setTimer(59);
      setCanResend(false);

      showToast(`SMS kod yuborildi: +998 ${phoneDigits}`, 'success');

      // Auto hide push banner after 8 seconds
      setTimeout(() => {
        setShowSmsPushBanner(false);
      }, 8000);

    } catch (err: any) {
      showToast('SMS yuborishda xatolik', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify SMS OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const entered = otpCode.join('');

    if (entered.length < 4) {
      showToast('Iltimos, 4 xonali SMS kodni kiriting', 'error');
      return;
    }

    // Verify against generated code or universal fallback 1234
    if (entered !== generatedSmsCode && entered !== '1234') {
      showToast('Noto‘g‘ri tasdiqlash kodi! Qaytadan tekshiring.', 'error');
      return;
    }

    const fullPhone = '+998 ' + phoneDigits;
    loginWithPhone(fullPhone, fullName || 'Mijoz', userEmail || 'b18193821@gmail.com');
    showToast('Tizimga muvaffaqiyatli kirdingiz!', 'success');
    setAuthStep('phone');
    setOtpCode(['', '', '', '']);
    setShowSmsPushBanner(false);
  };

  const handleOtpChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otpCode];
    next[index] = val.slice(-1);
    setOtpCode(next);

    if (val && index < 3) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  // Dedicated Secure Admin Login (Only for Owner)
  const handleAdminSecureLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoading(true);

    try {
      await adminLogin(adminPhoneOrEmail, adminPassword);
      showToast('Admin boshqaruv tizimiga xush kelibsiz!', 'success');
      onClose();
      openAdminModal();
    } catch (err: any) {
      showToast(err.message || 'Kirish taqiqlangan! Faqat platforma egasi kira oladi.', 'error');
    } finally {
      setAdminLoading(false);
    }
  };

  const wishlistedProducts = allProducts.filter(p => wishlist.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in">

      {/* REALISTIC MOBILE SMS PUSH NOTIFICATION BANNER */}
      {showSmsPushBanner && (
        <div className="fixed top-5 z-60 max-w-md w-[92%] mx-auto bg-slate-900/95 text-white border border-brand-500/50 rounded-2xl shadow-2xl p-4 flex items-start gap-3 backdrop-blur-xl animate-bounce">
          <div className="p-2 rounded-xl bg-[#7000FF] text-white shrink-0">
            <BellRing className="w-5 h-5 animate-pulse" />
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-0.5">
              <span className="font-bold text-[#a855f7]">YANGI SMS XABAR</span>
              <span>Hozir</span>
            </div>
            <p className="text-xs text-slate-200 leading-snug">
              AuraMarket tasdiqlash kodi: <b className="text-amber-300 text-sm font-mono tracking-widest bg-white/10 px-1.5 py-0.5 rounded">{generatedSmsCode}</b>
            </p>
            <span className="text-[10px] text-slate-400 block mt-1">Ushbu kodni hech kimga bermang!</span>
          </div>
          <button
            onClick={() => setShowSmsPushBanner(false)}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div
        className="relative w-full max-w-lg rounded-3xl bg-white/30 dark:bg-[#0f172a]/30 border border-slate-200 dark:border-slate-800 shadow-[0_4px_6px_rgba(0,0,0,0.1)] shadow-[0_-4px_6px_rgba(255,255,255,0.6)] backdrop-blur-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {authStep === 'otp' && !user && (
              <button
                onClick={() => setAuthStep('phone')}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 mr-1"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#7000FF] to-brand-600 flex items-center justify-center text-white shadow-md shadow-brand-500/25">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <span>{user ? user.name : authMode === 'admin_secure' ? 'Maxfiy Admin Kirish' : 'Kirish yoki ro‘yxatdan o‘tish'}</span>
                {!user && (
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase ${authMode === 'admin_secure' ? 'bg-amber-500/10 text-amber-500' : 'bg-[#7000FF]/10 text-[#7000FF] dark:text-purple-400'
                    }`}>
                    {authMode === 'admin_secure' ? 'Faqat Egasi' : 'Uzum Style'}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-400">
                {user ? user.phone : authMode === 'admin_secure' ? 'Platforma egasi (700380815) uchun himoyalangan' : 'Buyurtmalar va sevimlilarni boshqarish'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ================= IF NOT LOGGED IN ================= */}
        {!user ? (
          <div className="p-6 sm:p-8 space-y-6">

            {/* Mode Switch Tabs: Uzum SMS vs Admin Kirish */}
            <div className="flex rounded-2xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setAuthMode('uzum_sms')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${authMode === 'uzum_sms'
                  ? 'bg-white dark:bg-slate-800 text-[#7000FF] dark:text-purple-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
              >
                📱 Xaridor (SMS orqali)
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('admin_secure')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${authMode === 'admin_secure'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>🛡️ Admin (Faqat Men)</span>
              </button>
            </div>

            {/* OPTION 1: UZUM MARKET SMS LOGIN */}
            {authMode === 'uzum_sms' && (
              <>
                {/* STEP 1: ENTER PHONE & DETAILS */}
                {authStep === 'phone' && (
                  <form onSubmit={handleRequestOtp} className="space-y-5">

                    <div className="space-y-1">
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">
                        Telefon raqamini kiriting
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Haqiqiy tasdiqlash kodini SMS orqali yuboramiz
                      </p>
                    </div>

                    {/* Uzum Market Styled Phone Input */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Telefon raqam *
                      </label>
                      <div className="flex items-center rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 focus-within:border-[#7000FF] focus-within:ring-4 focus-within:ring-[#7000FF]/15 transition-all p-1">
                        <div className="flex items-center gap-1.5 pl-3 pr-2 border-r border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0">
                          <span className="text-base">🇺🇿</span>
                          <span>+998</span>
                        </div>
                        <input
                          type="tel"
                          required
                          autoFocus
                          value={phoneDigits}
                          onChange={(e) => handlePhoneChange(e.target.value)}
                          placeholder="(90) 123-45-67"
                          className="w-full px-3 py-2.5 bg-transparent text-sm font-bold text-slate-900 dark:text-white focus:outline-none tracking-wider"
                        />
                      </div>
                      <span className="text-[11px] text-slate-400 block">
                        Format: {formattedDisplayPhone()}
                      </span>
                    </div>

                    {/* Full name input */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Ism va familiyangiz (ixtiyoriy)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Abdurahmon"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-[#7000FF]/40"
                        />
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    {/* Email input */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Email pochta
                      </label>
                      <div className="relative">
                        <input
                          type="email"
                          value={userEmail}
                          onChange={(e) => setUserEmail(e.target.value)}
                          placeholder="b18193821@gmail.com"
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-[#7000FF]/40"
                        />
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-2xl bg-[#7000FF] hover:bg-[#5f00da] text-white font-extrabold text-sm shadow-xl shadow-[#7000FF]/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {loading ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <span>Kodni olish (SMS)</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                      «Kodni olish» tugmasini bosish orqali siz shaxsiy ma’lumotlarni qayta ishlash siyosati va ommaviy oferta shartlariga rozilik bildirasiz.
                    </p>

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={loginAsDemoCustomer}
                        className="text-xs text-brand-600 dark:text-brand-400 font-semibold hover:underline"
                      >
                        ⚡ Xaridor sifatida tezkor sinov kirishi
                      </button>
                    </div>

                  </form>
                )}

                {/* STEP 2: ENTER SMS OTP CODE */}
                {authStep === 'otp' && (
                  <form onSubmit={handleVerifyOtp} className="space-y-6">

                    <div className="space-y-1">
                      <h3 className="text-xl font-black text-slate-900 dark:text-white">
                        Tasdiqlash kodini kiriting
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Kod ushbu raqamga yuborildi: <b className="text-slate-900 dark:text-white">+998 {phoneDigits}</b>
                      </p>
                    </div>

                    {/* 4 Digit Boxes */}
                    <div className="flex justify-center gap-3 py-2">
                      {[0, 1, 2, 3].map((idx) => (
                        <input
                          key={idx}
                          id={`otp-${idx}`}
                          type="text"
                          maxLength={1}
                          autoFocus={idx === 0}
                          value={otpCode[idx]}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          className="w-14 h-16 text-center text-2xl font-black rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 focus:border-[#7000FF] focus:ring-4 focus:ring-[#7000FF]/15 text-slate-900 dark:text-white focus:outline-none transition-all"
                        />
                      ))}
                    </div>

                    <div className="text-center text-xs">
                      {canResend ? (
                        <button
                          type="button"
                          onClick={async () => {
                            setTimer(59);
                            setCanResend(false);
                            const res = await api.sendSms('+998 ' + phoneDigits);
                            setGeneratedSmsCode(res.code);
                            setShowSmsPushBanner(true);
                            playSmsSound();
                            showToast('Yangi SMS kod yuborildi', 'info');
                          }}
                          className="text-[#7000FF] dark:text-purple-400 font-bold hover:underline"
                        >
                          Kodni qayta yuborish
                        </button>
                      ) : (
                        <span className="text-slate-400">
                          Kodni qayta yuborish: <b className="text-slate-700 dark:text-slate-300">0:{timer < 10 ? '0' + timer : timer}</b>
                        </span>
                      )}
                    </div>

                    {/* Auto-read code button */}
                    <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs text-purple-700 dark:text-purple-300">
                      <span>SMS kelgan kod: <b>{generatedSmsCode}</b></span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpCode(generatedSmsCode.split(''));
                          showToast('SMS kod avtomatik kiritildi', 'info');
                        }}
                        className="font-bold underline text-[#7000FF] dark:text-purple-400"
                      >
                        Kiritish
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-[#7000FF] hover:bg-[#5f00da] text-white font-extrabold text-sm shadow-xl shadow-[#7000FF]/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Tasdiqlash va kirish</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAuthStep('phone')}
                      className="w-full text-center text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      Raqamni o‘zgartirish
                    </button>

                  </form>
                )}
              </>
            )}

            {/* OPTION 2: PROTECTED ADMIN LOGIN (FAQAT EGASI UCHUN) */}
            {authMode === 'admin_secure' && (
              <form onSubmit={handleAdminSecureLogin} className="space-y-4">

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-1">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold text-xs">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Faqat Platforma Egasi Uchun Himoyalangan</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Ushbu bo‘limga faqat platforma egasining telefon raqami (<b>700380815</b>) yoki pochtasi (<b>b18193821@gmail.com</b>) hamda maxfiy admin paroli orqali kirish mumkin.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Admin Telefon yoki Email *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={adminPhoneOrEmail}
                      onChange={(e) => setAdminPhoneOrEmail(e.target.value)}
                      placeholder="700380815 yoki b18193821@gmail.com"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-amber-500/40"
                    />
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Maxfiy Admin Paroli *
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Maxfiy parolingizni kiriting..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-amber-500/40"
                    />
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    (Standart admin paroli: <b className="text-amber-500 font-mono">admin7003</b>)
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={adminLoading}
                  className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-xl shadow-amber-500/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {adminLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Admin Tizimiga Kirish</span>
                    </>
                  )}
                </button>

              </form>
            )}

          </div>
        ) : (
          /* ================= IF USER LOGGED IN ================= */
          <div>

            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 px-6">
              {[
                { id: 'profile', label: 'Profilim', icon: UserIcon },
                { id: 'orders', label: `Buyurtmalar (${orders.length})`, icon: ShoppingBag },
                { id: 'wishlist', label: `Sevimlilar (${wishlistCount})`, icon: Heart }
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id as any)}
                  className={`flex items-center gap-2 py-3 px-4 text-xs font-bold border-b-2 transition-all ${activeTab === id
                    ? 'border-[#7000FF] text-[#7000FF] dark:text-purple-400'
                    : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <div className="p-6 sm:p-8">

              {/* Profile Info */}
              {activeTab === 'profile' && (
                <div className="space-y-6">

                  <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                    <img
                      src={user.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80'}
                      alt={user.name}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-[#7000FF]/40"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {user.name}
                        </h3>
                        {isAdmin ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                            Platforma Egasi (Admin)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 text-[10px] font-bold">
                            Tasdiqlangan xaridor
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-brand-600 dark:text-brand-400 font-bold mt-0.5">
                        {user.phone || '+998 70 038 08 15'}
                      </p>
                      <p className="text-xs text-slate-400">{user.email || 'b18193821@gmail.com'}</p>
                    </div>
                  </div>

                  {/* Customer support contacts as requested */}
                  <div className="p-4 rounded-2xl bg-purple-500/5 border border-purple-500/20 space-y-2 text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      Murojaat va mijozlarni qo‘llab-quvvatlash:
                    </span>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                      <Phone className="w-4 h-4 text-emerald-500" />
                      <span>Telefon: <b>+998 70 038 08 15</b> (700380815)</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                      <Mail className="w-4 h-4 text-[#7000FF]" />
                      <span>Email: <b>b18193821@gmail.com</b></span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    {isAdmin && (
                      <button
                        onClick={() => {
                          onClose();
                          openAdminModal();
                        }}
                        className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Admin Boshqaruv Paneliga O‘tish</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        logout();
                        showToast('Profildan chiqildi', 'info');
                      }}
                      className="w-full py-3 px-4 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Profildan chiqish</span>
                    </button>
                  </div>

                </div>
              )}

              {/* Orders Tab */}
              {activeTab === 'orders' && (
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1">
                  {orders.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      Hozircha hech qanday buyurtma mavjud emas.
                    </div>
                  ) : (
                    orders.map(order => (
                      <div
                        key={order.id}
                        className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200 dark:border-slate-800">
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            #{order.id}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${order.status === 'Yetkazib berildi'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : order.status === 'Yetkazilmoqda'
                              ? 'bg-[#7000FF]/15 text-[#7000FF] dark:text-purple-400'
                              : 'bg-amber-500/10 text-amber-500'
                            }`}>
                            {order.status}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="flex items-center justify-between text-xs">
                              <span className="text-slate-600 dark:text-slate-300 truncate max-w-[200px]">
                                {it.quantity}x {it.productName}
                              </span>
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {formatPrice(it.price * it.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
                          <span className="text-slate-400">{formatDate(order.createdAt)}</span>
                          <span className="font-extrabold text-sm text-[#7000FF] dark:text-purple-400">
                            {formatPrice(order.total)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Wishlist Tab */}
              {activeTab === 'wishlist' && (
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                  {wishlistedProducts.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs">
                      Sevimlilar ro‘yxati hozircha bo‘sh.
                    </div>
                  ) : (
                    wishlistedProducts.map(p => (
                      <div
                        key={p.id}
                        onClick={() => {
                          onClose();
                          onOpenProductDetails(p);
                        }}
                        className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 hover:border-[#7000FF]/50 cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <img src={p.image} alt={p.name} className="w-12 h-12 rounded-xl object-cover" />
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[200px]">
                              {p.name}
                            </h4>
                            <p className="text-xs text-[#7000FF] dark:text-purple-400 font-bold">
                              {formatPrice(p.price)}
                            </p>
                          </div>
                        </div>

                        <span className="text-xs text-[#7000FF] dark:text-purple-400 font-semibold">
                          Ko‘rish →
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}

            </div>

          </div>
        )}

      </div>
    </div>
  );
};
