import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Phone,
  RotateCw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { auth } from '../firebase';
import {
  isAuthorizedAdminEmailCandidate,
  signInKhanqahAdmin,
  signOutKhanqahAdmin,
  verifyUserIsAdmin,
} from '../utils/khanqahScheduleService';
import {
  AdminRegistrySnapshot,
  InstallMode,
  UserRegistrationLocal,
  deleteAdminRegistration,
  fetchAdminRegistrySnapshot,
  loadSavedUserRegistration,
  submitUserRegistration,
} from '../utils/installStatsService';

interface CompactSignInBarProps {
  isDark: boolean;
  onNotify: (msg: string) => void;
}

export const CompactSignInBar: React.FC<CompactSignInBarProps> = ({ isDark, onNotify }) => {
  const [savedReg, setSavedReg] = useState<UserRegistrationLocal | null>(() =>
    loadSavedUserRegistration()
  );
  const [isEditing, setIsEditing] = useState<boolean>(() => !loadSavedUserRegistration());
  const [fullName, setFullName] = useState<string>(() => loadSavedUserRegistration()?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState<string>(
    () => loadSavedUserRegistration()?.phoneNumber || ''
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const saved = await submitUserRegistration({ fullName, phoneNumber });
      setSavedReg(saved);
      setFullName(saved.fullName);
      setPhoneNumber(saved.phoneNumber);
      setIsEditing(false);
      onNotify(`✓ آپ کا نام اور نمبر محفوظ ہو گیا ہے، جزاک اللہ خیراً`);
    } catch (err) {
      const message =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'محفوظ کرنے میں دشواری ہوئی، براہ کرم دوبارہ کوشش کریں۔';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (savedReg && !isEditing) {
    return (
      <section
        aria-label="رجسٹریشن مکمل"
        className={`rounded-2xl border-2 border-[#d4af37]/80 px-3 py-1.5 shadow-sm flex items-center justify-between gap-2 transition-colors ${
          isDark
            ? 'bg-gradient-to-r from-[#072617] via-[#0b3520] to-[#072617] text-emerald-50'
            : 'bg-gradient-to-r from-[#f7fbf8] via-[#fffdf6] to-[#f7fbf8] text-[#064326]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 text-[11.5px] sm:text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-[#00c97a] shrink-0" />
          <span className="truncate">
            خوش آمدید، <strong className="font-extrabold">{savedReg.fullName}</strong>
          </span>
          <span
            dir="ltr"
            className="shrink-0 text-[10.5px] sm:text-[11px] font-semibold opacity-80 tabular-nums"
          >
            ({savedReg.phoneNumber})
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setFullName(savedReg.fullName);
            setPhoneNumber(savedReg.phoneNumber);
            setErrorMsg(null);
            setIsEditing(true);
          }}
          className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#d4af37]/60 bg-[#064326]/10 dark:bg-white/10 hover:bg-[#d4af37]/20 text-[10.5px] font-bold cursor-pointer transition-colors"
        >
          <Pencil className="w-3 h-3 text-[#b8860b] dark:text-[#d4af37]" />
          <span>تبدیل</span>
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="سائن ان / رجسٹریشن"
      className={`rounded-2xl border-2 border-[#d4af37]/80 px-2 py-1.5 shadow-sm transition-colors ${
        isDark ? 'bg-[#0c2317] text-emerald-50' : 'bg-white text-[#064326]'
      }`}
    >
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5 w-full min-w-0">
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="نام لکھیں"
          aria-label="نام"
          maxLength={60}
          required
          className={`min-w-0 flex-1 h-8 px-2 rounded-xl border text-[11.5px] sm:text-xs font-semibold outline-none transition-colors ${
            isDark
              ? 'bg-[#071910] border-[#d4af37]/40 text-white placeholder:text-emerald-200/50 focus:border-[#d4af37]'
              : 'bg-[#f6faf7] border-emerald-900/20 text-[#064326] placeholder:text-emerald-950/45 focus:border-[#d4af37]'
          }`}
        />

        <input
          type="tel"
          dir="ltr"
          inputMode="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="03xx-xxxxxxx"
          aria-label="موبائل نمبر"
          maxLength={20}
          required
          className={`min-w-0 flex-[1.08] h-8 px-2 rounded-xl border text-[11.5px] sm:text-xs font-semibold tabular-nums outline-none transition-colors ${
            isDark
              ? 'bg-[#071910] border-[#d4af37]/40 text-white placeholder:text-emerald-200/50 focus:border-[#d4af37]'
              : 'bg-[#f6faf7] border-emerald-900/20 text-[#064326] placeholder:text-emerald-950/45 focus:border-[#d4af37]'
          }`}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="shrink-0 h-8 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-[#d4af37] via-[#e8c76a] to-[#b8860b] hover:brightness-105 text-[#051a0f] text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 shadow-xs cursor-pointer active:scale-95 disabled:opacity-60 transition-all"
        >
          {isSubmitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>سائن ان</span>
        </button>

        {savedReg && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setIsEditing(false);
            }}
            aria-label="منسوخ کریں"
            className="shrink-0 w-7 h-8 rounded-xl border border-current/20 flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {errorMsg && (
        <p className="mt-1 px-1 text-[10.5px] font-bold text-red-600 dark:text-red-400 leading-snug">
          {errorMsg}
        </p>
      )}
    </section>
  );
};

interface AdminRegistryModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  onNotify: (msg: string) => void;
}

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const trimmedStart = raw.replace(/^\s+/, '');
  const safe = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatModeUrdu(mode: InstallMode): string {
  if (mode === 'apk_webview') return 'APK ایپ';
  if (mode === 'pwa_standalone') return 'PWA انسٹال';
  return 'ویب براؤزر';
}

function formatUrduDateTime(ms: number): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString('en-PK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export const AdminRegistryModal: React.FC<AdminRegistryModalProps> = ({
  isOpen,
  onClose,
  isDark,
  onNotify,
}) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSessionVerified, setIsSessionVerified] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [showAdminEmail, setShowAdminEmail] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<AdminRegistrySnapshot | null>(null);
  const [activeTab, setActiveTab] = useState<'registrations' | 'devices'>('registrations');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setIsLoadingData(true);
    setErrorMsg(null);
    try {
      const data = await fetchAdminRegistrySnapshot();
      setSnapshot(data);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'فہرست لوڈ کرنے میں دشواری ہوئی۔'
      );
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setCheckingAuth(true);
    setErrorMsg(null);
    verifyUserIsAdmin(auth.currentUser)
      .then((ok) => {
        if (!active) return;
        const unlocked = ok && isSessionVerified;
        setIsAdmin(unlocked);
        setCheckingAuth(false);
        if (unlocked) {
          loadSnapshot();
        }
      })
      .catch(() => {
        if (!active) return;
        setIsAdmin(false);
        setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, isSessionVerified, loadSnapshot]);

  const handleAdminSignIn = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const typedEmail = adminEmailInput.trim().toLowerCase();
    if (!typedEmail || !typedEmail.includes('@')) {
      setErrorMsg('براہ کرم اپنا مجاز جی میل ایڈریس درج کریں۔');
      return;
    }

    setIsSigningIn(true);
    setErrorMsg(null);

    if (!isAuthorizedAdminEmailCandidate(typedEmail)) {
      await signOutKhanqahAdmin().catch(() => {});
      setIsAdmin(false);
      setIsSessionVerified(false);
      setIsSigningIn(false);
      setErrorMsg('رسائی مسترد: یہ جی میل ایڈمن کے طور پر مجاز نہیں ہے۔');
      return;
    }

    try {
      const res = await signInKhanqahAdmin(typedEmail);
      if (res.isAdmin) {
        setIsAdmin(true);
        setIsSessionVerified(true);
        setAdminEmailInput('');
        onNotify('✓ ایڈمن گوگل تصدیق مکمل ہو گئی');
        await loadSnapshot();
      } else {
        setIsAdmin(false);
        setIsSessionVerified(false);
        setErrorMsg('رسائی مسترد: منتخب کردہ گوگل اکاؤنٹ مجاز ایڈمن نہیں ہے۔');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked') {
        setErrorMsg('گوگل تصدیق ونڈو بلاک ہو گئی، براہ کرم پاپ اپ کی اجازت دے کر دوبارہ کوشش کریں۔');
      } else {
        setErrorMsg('گوگل اکاؤنٹ تصدیق مکمل نہ ہو سکی، براہ کرم مقررہ جی میل سے سائن ان کریں۔');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleAdminSignOut = async () => {
    await signOutKhanqahAdmin().catch(() => {});
    setIsAdmin(false);
    setIsSessionVerified(false);
    setAdminEmailInput('');
    setSnapshot(null);
    onNotify('ایڈمن اکاؤنٹ لاگ آؤٹ ہو گیا');
  };

  const handleDeleteReg = async (deviceId: string) => {
    setDeletingId(deviceId);
    try {
      await deleteAdminRegistration(deviceId);
      setSnapshot((prev) => {
        if (!prev) return prev;
        const nextRegs = prev.registrations.filter((r) => r.deviceId !== deviceId);
        return {
          ...prev,
          registrations: nextRegs,
          counts: {
            ...prev.counts,
            registeredCount: nextRegs.length,
          },
        };
      });
      setConfirmDeleteId(null);
      onNotify('ریکارڈ حذف کر دیا گیا');
    } catch {
      onNotify('ریکارڈ حذف نہیں ہو سکا');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredRegistrations = useMemo(() => {
    const list = snapshot?.registrations || [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.phoneNumber.toLowerCase().includes(q) ||
        r.deviceId.toLowerCase().includes(q)
    );
  }, [snapshot, searchTerm]);

  const filteredDevices = useMemo(() => {
    const list = snapshot?.devices || [];
    const q = searchTerm.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (d) =>
        d.deviceId.toLowerCase().includes(q) ||
        d.platform.toLowerCase().includes(q) ||
        d.installMode.toLowerCase().includes(q)
    );
  }, [snapshot, searchTerm]);

  const handleExportCsv = () => {
    if (!snapshot) return;
    const isRegsTab = activeTab === 'registrations';
    const headers = isRegsTab
      ? ['Full Name', 'Phone Number', 'Device ID', 'Platform', 'Install Mode', 'Installed', 'Registered At', 'Last Active']
      : ['Device ID', 'Platform', 'Install Mode', 'Installed', 'APK Downloaded', 'Version', 'First Seen', 'Last Active'];

    const rows = isRegsTab
      ? filteredRegistrations.map((r) => [
          r.fullName,
          r.phoneNumber,
          r.deviceId,
          r.platform,
          r.installMode,
          r.installed ? 'Yes' : 'No',
          formatUrduDateTime(r.createdAtMs),
          formatUrduDateTime(r.lastActiveAtMs),
        ])
      : filteredDevices.map((d) => [
          d.deviceId,
          d.platform,
          d.installMode,
          d.installed ? 'Yes' : 'No',
          d.apkDownloaded ? 'Yes' : 'No',
          d.appVersion,
          formatUrduDateTime(d.createdAtMs),
          formatUrduDateTime(d.lastActiveAtMs),
        ]);

    const csvLines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = isRegsTab
      ? `khanqah-registered-users-${new Date().toISOString().slice(0, 10)}.csv`
      : `khanqah-devices-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('✓ CSV فائل ڈاؤنلوڈ ہو گئی (گوگل شیٹ یا ایکسل میں کھولیں)');
  };

  if (!isOpen) return null;

  const now = Date.now();
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/70 backdrop-blur-xs"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] rounded-3xl border-2 border-[#d4af37] shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#071910] text-emerald-50' : 'bg-[#f8fbf9] text-[#064326]'
        }`}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#063B2E] via-[#094d3c] to-[#063B2E] text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-[#d4af37]/60 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#d4af37] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate text-[#fef9e7]">
                ایڈمن پینل: صارفین اور ڈیوائسز لسٹ
              </h3>
              <p className="text-[10px] text-emerald-100/80 truncate">
                نام، موبائل نمبر، ڈیوائس آئی ڈی اور فعال شماریات
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && isSessionVerified && (
              <button
                type="button"
                onClick={handleAdminSignOut}
                title="لاگ آؤٹ"
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-amber-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="بند کریں"
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3">
          {checkingAuth ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 opacity-80">
              <Loader2 className="w-6 h-6 animate-spin text-[#d4af37]" />
              <span className="text-xs font-bold">تصدیق چیک کی جا رہی ہے...</span>
            </div>
          ) : !isAdmin || !isSessionVerified ? (
            <div className="py-7 px-3 sm:px-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#064326]/15 dark:bg-[#d4af37]/15 border border-[#d4af37]/50 flex items-center justify-center">
                <Lock className="w-7 h-7 text-[#d4af37]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold">صرف مقررہ ایڈمن کے لیے مقفل پینل</h4>
                <p className="text-xs opacity-80 max-w-md mx-auto leading-relaxed">
                  یہ پینل اندرونی طور پر صرف مقررہ خفیہ ایڈمن جی میل اور گوگل اکاؤنٹ تصدیق سے مقفل ہے۔ کی بورڈ آٹو فل بند کر دیا گیا ہے تاکہ جی میل ظاہر نہ ہو؛ دوسرے موبائل پر جی میل درج کرنے کی صورت میں بھی گوگل پاس ورڈ اور 2-Step تصدیق کے بغیر پینل نہیں کھلے گا۔
                </p>
              </div>

              <form
                onSubmit={handleAdminSignIn}
                autoComplete="off"
                className="max-w-sm mx-auto space-y-2.5 text-start"
              >
                <div className="relative">
                  <input
                    type={showAdminEmail ? 'text' : 'password'}
                    dir="ltr"
                    name="kdf_owner_gate_field"
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    inputMode="text"
                    value={adminEmailInput}
                    onChange={(e) => {
                      setAdminEmailInput(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="خفیہ ایڈمن جی میل ٹائپ کریں..."
                    aria-label="ایڈمن جی میل"
                    required
                    className={`w-full h-10 pl-10 pr-3 rounded-xl border text-xs sm:text-sm font-semibold outline-none ${
                      isDark
                        ? 'bg-[#0e2318] border-[#d4af37]/45 text-white placeholder:text-emerald-200/45 focus:border-[#d4af37]'
                        : 'bg-white border-emerald-900/20 text-[#064326] placeholder:text-emerald-950/40 focus:border-[#d4af37]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminEmail((s) => !s)}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-65 hover:opacity-100 cursor-pointer"
                    aria-label="جی میل دکھائیں / چھپائیں"
                  >
                    {showAdminEmail ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-red-600 dark:text-red-400 text-center">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSigningIn}
                  className="w-full py-2.5 px-5 rounded-2xl bg-gradient-to-r from-[#d4af37] to-[#b8860b] text-[#051a0f] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 disabled:opacity-60"
                >
                  {isSigningIn ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>جی میل تصدیق و گوگل سائن ان کریں</span>
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* KPI Summary Grid */}
              {snapshot && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0e2318] border-[#d4af37]/30' : 'bg-white border-emerald-900/10'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-[#064326] dark:text-[#d4af37]">
                      {snapshot.counts.registeredCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">رجسٹرڈ نام و نمبر</div>
                  </div>
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0e2318] border-[#d4af37]/30' : 'bg-white border-emerald-900/10'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-[#064326] dark:text-[#00ff99]">
                      {snapshot.counts.installedCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">انسٹال شدہ ڈیوائسز</div>
                  </div>
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0e2318] border-[#d4af37]/30' : 'bg-white border-emerald-900/10'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {snapshot.counts.active7dCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">فعال (گزشتہ 7 دن)</div>
                  </div>
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0e2318] border-[#d4af37]/30' : 'bg-white border-emerald-900/10'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                      {snapshot.counts.inactive30dCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">غیر فعال (30+ دن)</div>
                  </div>
                </div>
              )}

              {/* Search & Action Row */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 right-2.5 opacity-60" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="نام، نمبر یا ڈیوائس آئی ڈی تلاش کریں..."
                    className={`w-full h-9 pr-8 pl-2.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark
                        ? 'bg-[#0e2318] border-[#d4af37]/35 text-white placeholder:text-emerald-200/50'
                        : 'bg-white border-emerald-900/15 text-[#064326] placeholder:text-emerald-950/45'
                    }`}
                  />
                </div>

                <button
                  type="button"
                  onClick={loadSnapshot}
                  disabled={isLoadingData}
                  className="h-9 px-3 rounded-xl border border-[#d4af37]/50 bg-[#064326]/10 dark:bg-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                  <span>تازہ کریں</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={!snapshot}
                  className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#d4af37] to-[#b8860b] text-[#051a0f] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV ڈاؤنلوڈ</span>
                </button>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('registrations')}
                  className={`py-2 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                    activeTab === 'registrations'
                      ? 'bg-[#064326] text-[#fef08a] border-[#d4af37]'
                      : isDark
                      ? 'bg-[#0e2318] border-[#d4af37]/25 opacity-80'
                      : 'bg-white border-emerald-900/10 opacity-80'
                  }`}
                >
                  رجسٹرڈ افراد ({filteredRegistrations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('devices')}
                  className={`py-2 px-3 rounded-xl text-xs font-extrabold border cursor-pointer transition-all ${
                    activeTab === 'devices'
                      ? 'bg-[#064326] text-[#fef08a] border-[#d4af37]'
                      : isDark
                      ? 'bg-[#0e2318] border-[#d4af37]/25 opacity-80'
                      : 'bg-white border-emerald-900/10 opacity-80'
                  }`}
                >
                  تمام ڈیوائسز ({filteredDevices.length})
                </button>
              </div>

              {errorMsg && (
                <p className="text-xs font-bold text-red-600 dark:text-red-400">{errorMsg}</p>
              )}

              {isLoadingData && !snapshot ? (
                <div className="py-10 flex items-center justify-center gap-2 opacity-80">
                  <Loader2 className="w-5 h-5 animate-spin text-[#d4af37]" />
                  <span className="text-xs font-bold">فہرست لوڈ ہو رہی ہے...</span>
                </div>
              ) : activeTab === 'registrations' ? (
                filteredRegistrations.length === 0 ? (
                  <div className="py-8 text-center text-xs opacity-75 font-semibold">
                    ابھی تک کوئی نام اور موبائل نمبر رجسٹر نہیں ہوا۔
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredRegistrations.map((reg) => (
                      <div
                        key={reg.deviceId}
                        className={`rounded-2xl border p-3 flex items-start justify-between gap-2 ${
                          isDark
                            ? 'bg-[#0e2318] border-[#d4af37]/25'
                            : 'bg-white border-emerald-900/12 shadow-2xs'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs sm:text-sm font-extrabold">{reg.fullName}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#064326]/15 dark:bg-[#d4af37]/15 font-bold">
                              {formatModeUrdu(reg.installMode)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                            <a
                              href={`tel:${reg.phoneNumber.replace(/\s+/g, '')}`}
                              dir="ltr"
                              className="inline-flex items-center gap-1 text-[#064326] dark:text-[#00ff99] hover:underline tabular-nums"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{reg.phoneNumber}</span>
                            </a>
                            <span dir="ltr" className="text-[10px] opacity-65 font-mono">
                              ID: {reg.deviceId.slice(0, 14)}…
                            </span>
                          </div>
                          <div className="text-[10px] opacity-70">
                            آخری سرگرمی: <span dir="ltr">{formatUrduDateTime(reg.lastActiveAtMs)}</span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {confirmDeleteId === reg.deviceId ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === reg.deviceId}
                                onClick={() => handleDeleteReg(reg.deviceId)}
                                className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                {deletingId === reg.deviceId ? '...' : 'حذف'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-black/10 dark:bg-white/10 text-[10px] font-bold cursor-pointer"
                              >
                                نہیں
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(reg.deviceId)}
                              title="حذف کریں"
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : filteredDevices.length === 0 ? (
                <div className="py-8 text-center text-xs opacity-75 font-semibold">
                  کوئی ڈیوائس ریکارڈ موجود نہیں۔
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredDevices.map((dev) => {
                    const age = dev.lastActiveAtMs ? now - dev.lastActiveAtMs : 0;
                    const isRecent = dev.lastActiveAtMs > 0 && age <= SEVEN_DAYS;
                    const isDormant = dev.lastActiveAtMs > 0 && age > THIRTY_DAYS;
                    return (
                      <div
                        key={dev.deviceId}
                        className={`rounded-2xl border p-2.5 flex items-center justify-between gap-2 ${
                          isDark
                            ? 'bg-[#0e2318] border-[#d4af37]/25'
                            : 'bg-white border-emerald-900/12 shadow-2xs'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                            <Smartphone className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                            <span dir="ltr" className="font-mono text-[11px]">
                              {dev.deviceId.slice(0, 18)}…
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#064326]/15 dark:bg-[#d4af37]/15">
                              {dev.platform.toUpperCase()} · {formatModeUrdu(dev.installMode)}
                            </span>
                          </div>
                          <div className="text-[10px] opacity-70">
                            آخری سرگرمی: <span dir="ltr">{formatUrduDateTime(dev.lastActiveAtMs)}</span>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1 text-[10px] font-bold">
                          <span
                            className={`px-2 py-0.5 rounded-md ${
                              dev.installed
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                            }`}
                          >
                            {dev.installed ? 'انسٹال شدہ' : 'صرف ویب'}
                          </span>
                          {isRecent && (
                            <span className="text-[9.5px] text-emerald-600 dark:text-[#00ff99]">
                              فعال (7 دن)
                            </span>
                          )}
                          {isDormant && (
                            <span className="text-[9.5px] text-red-500">
                              غیر فعال (30+ دن)
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
