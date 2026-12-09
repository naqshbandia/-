import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  HeartHandshake,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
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
  getAuthorizedAdminWebUrl,
  isAuthorizedAdminEmailCandidate,
  isGooglePopupSupportedOrigin,
  isInsideCrossOriginIframe,
  resolvePendingAdminRedirect,
  signInKhanqahAdmin,
  signInWithRedirectKhanqahAdmin,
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
import {
  DonationRecord,
  DonationStatus,
  deleteAdminDonation,
  fetchAdminDonations,
  updateDonationStatus,
} from '../utils/donationService';

import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getDir,
} from '../data/translations';

interface CompactSignInBarProps {
  isDark: boolean;
  onNotify: (msg: string) => void;
  lang?: AppLanguage;
}

export const CompactSignInBar: React.FC<CompactSignInBarProps> = ({
  isDark,
  onNotify,
  lang = DEFAULT_LANGUAGE,
}) => {
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';
  const dir = getDir(lang);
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
      onNotify(
        isUrFamily
          ? `✓ آپ کا نام اور نمبر محفوظ ہو گیا ہے، جزاک اللہ خیراً`
          : `✓ Name and phone saved, JazakAllah Khair`
      );
    } catch (err) {
      const message =
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : isUrFamily
            ? 'محفوظ کرنے میں دشواری ہوئی، براہ کرم دوبارہ کوشش کریں۔'
            : 'Could not save details. Please try again.';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (savedReg && !isEditing) {
    return (
      <section
        dir={dir}
        aria-label={isUrFamily ? 'رجسٹریشن مکمل' : 'Registration Complete'}
        className={`rounded-2xl border-2 border-[#C49A45]/85 px-3 py-1.5 shadow-sm flex items-center justify-between gap-2 transition-colors ${
          isDark
            ? 'bg-gradient-to-r from-[#0c2317] via-[#064326]/85 to-[#0c2317] text-[#f0faf4]'
            : 'bg-gradient-to-r from-[#f0faf4] via-[#e2f2e9] to-[#f0faf4] text-[#064326]'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 text-[11.5px] sm:text-xs font-bold">
          <CheckCircle2 className="w-4 h-4 text-[#25D366] shrink-0" />
          <span className="truncate">
            {isUrFamily ? 'خوش آمدید، ' : 'Welcome, '}
            <strong className="font-extrabold text-[#F5B942]">{savedReg.fullName}</strong>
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
          className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#C49A45]/60 bg-[#064326]/15 dark:bg-white/10 hover:bg-[#F5B942]/20 text-[10.5px] font-bold cursor-pointer transition-colors"
        >
          <Pencil className="w-3 h-3 text-[#C49A45] dark:text-[#F5B942]" />
          <span>{isUrFamily ? 'تبدیل' : 'Edit'}</span>
        </button>
      </section>
    );
  }

  return (
    <section
      dir={dir}
      aria-label={isUrFamily ? 'سائن ان / رجسٹریشن' : 'Sign In / Registration'}
      className={`rounded-2xl border-2 border-[#C49A45]/85 px-2 py-1.5 shadow-sm transition-colors ${
        isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
      }`}
    >
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5 w-full min-w-0">
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={isUrFamily ? 'نام لکھیں' : 'Full Name'}
          aria-label={isUrFamily ? 'نام' : 'Name'}
          maxLength={60}
          required
          className={`min-w-0 flex-1 h-8 px-2 rounded-xl border text-[11.5px] sm:text-xs font-semibold outline-none transition-colors ${
            isDark
              ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4] placeholder:text-[#f0faf4]/45 focus:border-[#F5B942]'
              : 'bg-white border-[#C49A45]/35 text-[#09150f] placeholder:text-[#064326]/45 focus:border-[#F5B942]'
          }`}
        />

        <input
          type="tel"
          dir="ltr"
          inputMode="tel"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          placeholder="03xx-xxxxxxx"
          aria-label={isUrFamily ? 'موبائل نمبر' : 'Phone Number'}
          maxLength={20}
          required
          className={`min-w-0 flex-[1.08] h-8 px-2 rounded-xl border text-[11.5px] sm:text-xs font-semibold tabular-nums outline-none transition-colors ${
            isDark
              ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4] placeholder:text-[#f0faf4]/45 focus:border-[#F5B942]'
              : 'bg-white border-[#C49A45]/35 text-[#09150f] placeholder:text-[#064326]/45 focus:border-[#F5B942]'
          }`}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="shrink-0 h-8 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] hover:brightness-105 text-[#09150f] text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 shadow-xs cursor-pointer active:scale-95 disabled:opacity-60 transition-all"
        >
          {isSubmitting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <UserCheck className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isUrFamily ? 'سائن ان' : 'Sign In'}</span>
        </button>

        {savedReg && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setIsEditing(false);
            }}
            aria-label={isUrFamily ? 'منسوخ کریں' : 'Cancel'}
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
  lang?: AppLanguage;
}

function escapeCsvCell(value: string | number | boolean): string {
  const raw = String(value ?? '');
  const trimmedStart = raw.replace(/^\s+/, '');
  const safe = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function formatModeLabel(mode: InstallMode, isUrFamily: boolean): string {
  if (mode === 'apk_webview') return isUrFamily ? 'APK ایپ' : 'APK App';
  if (mode === 'pwa_standalone') return isUrFamily ? 'PWA انسٹال' : 'PWA Installed';
  return isUrFamily ? 'ویب براؤزر' : 'Web Browser';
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
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  const dir = getDir(lang);
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSessionVerified, setIsSessionVerified] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [showAdminEmail, setShowAdminEmail] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showBrowserPortalHelp, setShowBrowserPortalHelp] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<AdminRegistrySnapshot | null>(null);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'registrations' | 'donations' | 'devices'>('registrations');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingDonationId, setUpdatingDonationId] = useState<string | null>(null);
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(null);

  const popupSupported = isGooglePopupSupportedOrigin();
  const inIframe = isInsideCrossOriginIframe();
  const authorizedPortalUrl = getAuthorizedAdminWebUrl();

  const loadSnapshot = useCallback(async () => {
    setIsLoadingData(true);
    setErrorMsg(null);
    try {
      const [data, donList] = await Promise.all([
        fetchAdminRegistrySnapshot(),
        fetchAdminDonations().catch(() => [] as DonationRecord[]),
      ]);
      setSnapshot(data);
      setDonations(donList);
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
    (async () => {
      try {
        const redirectRes = await resolvePendingAdminRedirect().catch(() => null);
        if (!active) return;
        if (redirectRes?.isAdmin) {
          setIsAdmin(true);
          setIsSessionVerified(true);
          setCheckingAuth(false);
          onNotify('✓ ایڈمن گوگل تصدیق مکمل ہو گئی');
          loadSnapshot();
          return;
        }
        const ok = await verifyUserIsAdmin(auth.currentUser);
        if (!active) return;
        if (ok) {
          setIsAdmin(true);
          setIsSessionVerified(true);
          setCheckingAuth(false);
          loadSnapshot();
          return;
        }
        setIsAdmin(false);
        setIsSessionVerified(false);
        setCheckingAuth(false);
      } catch {
        if (!active) return;
        setIsAdmin(false);
        setIsSessionVerified(false);
        setCheckingAuth(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [isOpen, loadSnapshot, onNotify]);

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

    if (!popupSupported) {
      setIsSigningIn(false);
      setShowBrowserPortalHelp(true);
      setErrorMsg(
        isUrFamily
          ? 'ایپ (WebView) یا بیرونی ڈومین پر گوگل پاپ اپ براہِ راست نہیں کھلتا۔ نیچے دیے گئے بٹن سے کروم براؤزر میں محفوظ ایڈمن پینل کھولیں۔'
          : 'Google Sign-In popup is restricted inside the Android WebView or external domain. Open the secure Admin Portal directly in Chrome below.'
      );
      return;
    }

    try {
      const res = await signInKhanqahAdmin(typedEmail);
      if (res.isAdmin) {
        setIsAdmin(true);
        setIsSessionVerified(true);
        setShowBrowserPortalHelp(false);
        setAdminEmailInput('');
        onNotify('✓ ایڈمن گوگل تصدیق مکمل ہو گئی');
        await loadSnapshot();
      } else {
        setIsAdmin(false);
        setIsSessionVerified(false);
        setErrorMsg('رسائی مسترد: منتخب کردہ گوگل اکاؤنٹ مجاز ایڈمن نہیں ہے۔');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setShowBrowserPortalHelp(true);
      if (code === 'auth/popup-blocked') {
        setErrorMsg(
          isUrFamily
            ? 'گوگل تصدیق پاپ اپ بلاک ہو گیا۔ براہِ کرم کروم براؤزر میں نئے ٹیب میں کھول کر لاگ ان کریں۔'
            : 'Popup was blocked. Please open in a direct Chrome tab below to sign in.'
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setErrorMsg(
          isUrFamily
            ? 'لاگ ان ونڈو بند ہو گئی۔ اگر پاپ اپ مسئلہ کرے تو نیچے "کروم براؤزر میں کھولیں" بٹن استعمال کریں۔'
            : 'Sign-in window closed. Use the Direct Chrome Tab button below if mobile popup fails.'
        );
      } else if (
        code === 'auth/unauthorized-domain' ||
        code === 'auth/unauthorized-domain-or-webview' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/web-storage-unsupported'
      ) {
        setErrorMsg(
          isUrFamily
            ? 'موجودہ براؤزر ونڈو میں گوگل تصدیق سپورٹ نہیں ہو رہی۔ نیچے دیے گئے بٹن سے نئے کروم ٹیب میں کھول کر سائن ان کریں۔'
            : 'This embedded window cannot complete Google Sign-In. Open in a direct Chrome tab below.'
        );
      } else {
        setErrorMsg(
          isUrFamily
            ? 'گوگل اکاؤنٹ تصدیق مکمل نہ ہو سکی۔ براہِ کرم نیچے دیے گئے بٹن سے براہِ راست کروم ٹیب میں ایڈمن پینل کھولیں۔'
            : 'Google Sign-In could not complete here. Please open the Admin Portal directly in Chrome below.'
        );
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRedirectFallback = async () => {
    const typedEmail = adminEmailInput.trim().toLowerCase();
    if (!typedEmail || !isAuthorizedAdminEmailCandidate(typedEmail)) {
      setErrorMsg('پہلے مجاز ایڈمن جی میل درج کریں۔');
      return;
    }
    setIsSigningIn(true);
    setErrorMsg(null);
    try {
      await signInWithRedirectKhanqahAdmin(typedEmail);
    } catch {
      setIsSigningIn(false);
      setShowBrowserPortalHelp(true);
      setErrorMsg(
        isUrFamily
          ? 'براہِ کرم نیچے دیے گئے بٹن سے کروم براؤزر میں کھول کر سائن ان کریں۔'
          : 'Please open in a direct Chrome tab below to sign in.'
      );
    }
  };

  const handleAdminSignOut = async () => {
    await signOutKhanqahAdmin().catch(() => {});
    setIsAdmin(false);
    setIsSessionVerified(false);
    setAdminEmailInput('');
    setSnapshot(null);
    setDonations([]);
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

  const handleToggleDonationStatus = async (donation: DonationRecord) => {
    const nextStatus: DonationStatus = donation.status === 'verified' ? 'new' : 'verified';
    setUpdatingDonationId(donation.donationId);
    try {
      await updateDonationStatus(donation.donationId, nextStatus);
      setDonations((prev) =>
        prev.map((d) =>
          d.donationId === donation.donationId
            ? { ...d, status: nextStatus, verifiedAtMs: Date.now() }
            : d
        )
      );
      onNotify(
        nextStatus === 'verified'
          ? isUrFamily ? '✓ عطیہ تصدیق شدہ قرار دیا گیا' : 'Donation marked verified'
          : isUrFamily ? 'عطیہ دوبارہ نیا قرار دیا گیا' : 'Donation marked pending'
      );
    } catch {
      onNotify(isUrFamily ? 'اسٹیٹس اپڈیٹ نہیں ہو سکا' : 'Could not update status');
    } finally {
      setUpdatingDonationId(null);
    }
  };

  const handleDeleteDonation = async (donationId: string) => {
    setDeletingId(donationId);
    try {
      await deleteAdminDonation(donationId);
      setDonations((prev) => prev.filter((d) => d.donationId !== donationId));
      setConfirmDeleteId(null);
      onNotify(isUrFamily ? 'عطیہ ریکارڈ حذف کر دیا گیا' : 'Donation deleted');
    } catch {
      onNotify(isUrFamily ? 'عطیہ حذف نہیں ہو سکا' : 'Could not delete donation');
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

  const filteredDonations = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return donations;
    return donations.filter(
      (d) =>
        d.donorName.toLowerCase().includes(q) ||
        d.cityVillage.toLowerCase().includes(q) ||
        d.phoneNumber.toLowerCase().includes(q) ||
        d.helpType.toLowerCase().includes(q) ||
        String(d.amountPkr).includes(q)
    );
  }, [donations, searchTerm]);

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

  const newDonationsCount = useMemo(
    () => donations.filter((d) => d.status === 'new').length,
    [donations]
  );

  const handleExportCsv = () => {
    if (!snapshot && activeTab !== 'donations') return;
    let headers: string[];
    let rows: (string | number | boolean)[][];
    let fileName: string;

    if (activeTab === 'donations') {
      headers = [
        'Donor Name',
        'City/Village',
        'Phone/WhatsApp',
        'Bayah Relation',
        'Other Sheikh',
        'Help Type',
        'Amount (PKR)',
        'Status',
        'Receipt File',
        'Submitted At',
      ];
      rows = filteredDonations.map((d) => [
        d.donorName,
        d.cityVillage,
        d.phoneNumber,
        d.pledgeRelation,
        d.otherSheikhName || '',
        d.helpType,
        d.amountPkr,
        d.status,
        d.receiptFileName || '',
        formatUrduDateTime(d.createdAtMs),
      ]);
      fileName = `khanqah-donations-${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (activeTab === 'registrations') {
      headers = ['Full Name', 'Phone Number', 'Device ID', 'Platform', 'Install Mode', 'Installed', 'Registered At', 'Last Active'];
      rows = filteredRegistrations.map((r) => [
        r.fullName,
        r.phoneNumber,
        r.deviceId,
        r.platform,
        r.installMode,
        r.installed ? 'Yes' : 'No',
        formatUrduDateTime(r.createdAtMs),
        formatUrduDateTime(r.lastActiveAtMs),
      ]);
      fileName = `khanqah-registered-users-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      headers = ['Device ID', 'Platform', 'Install Mode', 'Installed', 'APK Downloaded', 'Version', 'First Seen', 'Last Active'];
      rows = filteredDevices.map((d) => [
        d.deviceId,
        d.platform,
        d.installMode,
        d.installed ? 'Yes' : 'No',
        d.apkDownloaded ? 'Yes' : 'No',
        d.appVersion,
        formatUrduDateTime(d.createdAtMs),
        formatUrduDateTime(d.lastActiveAtMs),
      ]);
      fileName = `khanqah-devices-${new Date().toISOString().slice(0, 10)}.csv`;
    }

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
    link.download = fileName;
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
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] rounded-3xl border-2 border-[#C49A45] shadow-2xl flex flex-col overflow-hidden ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#09150f]'
        }`}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#064326] via-[#0c2317] to-[#064326] text-[#f0faf4] px-4 py-3 flex items-center justify-between gap-2 border-b border-[#C49A45]/70 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#F5B942] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold truncate text-[#F5B942]">
                {isUrFamily ? 'ایڈمن پینل: صارفین اور ڈیوائسز لسٹ' : 'Admin Panel: Users & Devices List'}
              </h3>
              <p className="text-[10px] text-[#f0faf4]/80 truncate">
                {isUrFamily
                  ? 'نام، موبائل نمبر، ڈیوائس آئی ڈی اور فعال شماریات'
                  : 'Names, phone numbers, device IDs & active statistics'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && isSessionVerified && (
              <button
                type="button"
                onClick={handleAdminSignOut}
                title={isUrFamily ? 'لاگ آؤٹ' : 'Sign Out'}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#F5B942] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeBtn}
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
              <Loader2 className="w-6 h-6 animate-spin text-[#F5B942]" />
              <span className="text-xs font-bold">{t.loadingLabel}</span>
            </div>
          ) : !isAdmin || !isSessionVerified ? (
            <div className="py-7 px-3 sm:px-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#064326]/15 dark:bg-[#F5B942]/15 border border-[#C49A45]/60 flex items-center justify-center">
                <Lock className="w-7 h-7 text-[#F5B942]" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold">
                  {isUrFamily ? 'صرف مقررہ ایڈمن کے لیے مقفل پینل' : 'Locked Admin Panel'}
                </h4>
                <p className="text-xs opacity-80 max-w-md mx-auto leading-relaxed">
                  {isUrFamily
                    ? 'یہ پینل اندرونی طور پر صرف مقررہ خفیہ ایڈمن جی میل اور گوگل اکاؤنٹ تصدیق سے مقفل ہے۔ کی بورڈ آٹو فل بند کر دیا گیا ہے تاکہ جی میل ظاہر نہ ہو؛ دوسرے موبائل پر جی میل درج کرنے کی صورت میں بھی گوگل پاس ورڈ اور 2-Step تصدیق کے بغیر پینل نہیں کھلے گا۔'
                    : 'This panel is internally locked to the authorized secret admin Gmail & Google Account verification. Keyboard autofill is disabled; Google sign-in verification is required.'}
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
                    placeholder={isUrFamily ? 'خفیہ ایڈمن جی میل ٹائپ کریں...' : 'Type authorized admin Gmail...'}
                    aria-label="Admin Gmail"
                    required
                    className={`w-full h-10 pl-10 pr-3 rounded-xl border text-xs sm:text-sm font-semibold outline-none ${
                      isDark
                        ? 'bg-[#09150f] border-[#C49A45]/50 text-[#f0faf4] placeholder:text-[#f0faf4]/40 focus:border-[#F5B942]'
                        : 'bg-white border-[#C49A45]/35 text-[#064326] placeholder:text-[#064326]/40 focus:border-[#F5B942]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminEmail((s) => !s)}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 opacity-65 hover:opacity-100 cursor-pointer"
                    aria-label="Show / Hide"
                  >
                    {showAdminEmail ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {errorMsg && (
                  <p className="text-xs font-bold text-red-600 dark:text-red-400 text-center leading-relaxed">
                    {errorMsg}
                  </p>
                )}

                {popupSupported ? (
                  <button
                    type="submit"
                    disabled={isSigningIn}
                    className="w-full py-2.5 px-5 rounded-2xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] text-[#09150f] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95 disabled:opacity-60"
                  >
                    {isSigningIn ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    <span>{isUrFamily ? 'جی میل تصدیق و گوگل سائن ان کریں' : 'Verify Gmail & Sign In'}</span>
                  </button>
                ) : null}

                {popupSupported && !inIframe && showBrowserPortalHelp && (
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={handleRedirectFallback}
                    className="w-full py-2 px-4 rounded-xl border border-[#C49A45]/70 bg-[#064326] text-[#F5B942] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#095c34] disabled:opacity-60"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>
                      {isUrFamily
                        ? 'متبادل محفوظ گوگل لاگ ان (Redirect)'
                        : 'Alternative Google Sign-In (Redirect)'}
                    </span>
                  </button>
                )}

                {(!popupSupported || inIframe || showBrowserPortalHelp) && (
                  <div
                    className={`rounded-2xl p-3 border text-center space-y-2 ${
                      isDark
                        ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#f0faf4]'
                        : 'bg-white border-[#C49A45]/45 text-[#064326]'
                    }`}
                  >
                    <p className="text-[11px] leading-relaxed opacity-85">
                      {!popupSupported
                        ? isUrFamily
                          ? 'نوٹ: APK ایپ یا بیرونی ڈومین کے اندر گوگل لاگ ان پاپ اپ کام نہیں کرتا۔ نیچے دیے گئے بٹن سے محفوظ ایڈمن پورٹل کروم براؤزر میں کھولیں:'
                          : 'Note: Google Sign-In cannot open inside the APK WebView or external domain. Open the secure Admin Portal directly in Chrome:'
                        : isUrFamily
                        ? 'اگر موبائل پریویو کے اندر گوگل پاپ اپ نہ کھلے تو ایڈمن پینل کو براہِ راست کروم براؤزر کے نئے ٹیب میں کھول کر جی میل سے لاگ ان کریں:'
                        : 'If the mobile preview blocks the Google popup, open the Admin Panel directly in a new Chrome tab to sign in:'}
                    </p>
                    <a
                      href={authorizedPortalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 ${
                        !popupSupported
                          ? 'bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] text-[#09150f]'
                          : 'bg-[#064326] hover:bg-[#095c34] text-[#F5B942] border border-[#C49A45]/60'
                      }`}
                    >
                      <ExternalLink className="w-4 h-4 shrink-0" />
                      <span>
                        {isUrFamily
                          ? 'کروم براؤزر میں ایڈمن پینل کھولیں'
                          : 'Open Admin Panel in Chrome Tab'}
                      </span>
                    </a>
                  </div>
                )}
              </form>
            </div>
          ) : (
            <>
              {/* KPI Summary Grid */}
              {snapshot && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0c2317] border-[#C49A45]/35' : 'bg-white border-[#C49A45]/25'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-[#064326] dark:text-[#F5B942]">
                      {snapshot.counts.registeredCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">
                      {isUrFamily ? 'رجسٹرڈ نام و نمبر' : 'Registered Users'}
                    </div>
                  </div>
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0c2317] border-[#C49A45]/35' : 'bg-white border-[#C49A45]/25'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-[#064326] dark:text-[#F4A944]">
                      {snapshot.counts.installedCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">
                      {isUrFamily ? 'انسٹال شدہ ڈیوائسز' : 'Installed Devices'}
                    </div>
                  </div>
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0c2317] border-[#C49A45]/35' : 'bg-white border-[#C49A45]/25'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-[#C49A45] dark:text-[#F5B942]">
                      {snapshot.counts.active7dCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">
                      {isUrFamily ? 'فعال (گزشتہ 7 دن)' : 'Active (7d)'}
                    </div>
                  </div>
                  <div
                    className={`rounded-2xl p-2.5 border ${
                      isDark ? 'bg-[#0c2317] border-[#C49A45]/35' : 'bg-white border-[#C49A45]/25'
                    }`}
                  >
                    <div className="text-lg font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                      {snapshot.counts.inactive30dCount}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-80">
                      {isUrFamily ? 'غیر فعال (30+ دن)' : 'Inactive (30d+)'}
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Action Row */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 absolute top-1/2 -translate-y-1/2 start-2.5 opacity-60" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={isUrFamily ? 'نام، نمبر یا ڈیوائس آئی ڈی تلاش کریں...' : 'Search name, phone or device ID...'}
                    className={`w-full h-9 ps-8 pe-2.5 rounded-xl border text-xs font-semibold outline-none ${
                      isDark
                        ? 'bg-[#09150f] border-[#C49A45]/40 text-[#f0faf4] placeholder:text-[#f0faf4]/45'
                        : 'bg-white border-[#C49A45]/25 text-[#064326] placeholder:text-[#064326]/45'
                    }`}
                  />
                </div>

                <button
                  type="button"
                  onClick={loadSnapshot}
                  disabled={isLoadingData}
                  className="h-9 px-3 rounded-xl border border-[#C49A45]/50 bg-[#064326]/10 dark:bg-white/10 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                  <span>{t.refreshBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={!snapshot}
                  className="h-9 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isUrFamily ? 'CSV ڈاؤنلوڈ' : 'Export CSV'}</span>
                </button>
              </div>

              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('registrations')}
                  className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border cursor-pointer transition-all ${
                    activeTab === 'registrations'
                      ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                      : isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/30 opacity-80'
                      : 'bg-white border-[#C49A45]/25 opacity-80'
                  }`}
                >
                  {isUrFamily ? 'رجسٹرڈ افراد' : 'Registered'} ({filteredRegistrations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('donations')}
                  className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border cursor-pointer transition-all flex items-center justify-center gap-1 ${
                    activeTab === 'donations'
                      ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                      : isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/30 opacity-80'
                      : 'bg-white border-[#C49A45]/25 opacity-80'
                  }`}
                >
                  <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                  <span>{isUrFamily ? 'عطیات' : 'Donations'} ({filteredDonations.length})</span>
                  {newDonationsCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#F5B942] text-[#09150f] text-[9.5px] font-black">
                      {newDonationsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('devices')}
                  className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-extrabold border cursor-pointer transition-all ${
                    activeTab === 'devices'
                      ? 'bg-[#064326] text-[#F5B942] border-[#F5B942]'
                      : isDark
                      ? 'bg-[#0c2317] border-[#C49A45]/30 opacity-80'
                      : 'bg-white border-[#C49A45]/25 opacity-80'
                  }`}
                >
                  {isUrFamily ? 'ڈیوائسز' : 'Devices'} ({filteredDevices.length})
                </button>
              </div>

              {errorMsg && (
                <p className="text-xs font-bold text-red-600 dark:text-red-400">{errorMsg}</p>
              )}

              {isLoadingData && !snapshot ? (
                <div className="py-10 flex items-center justify-center gap-2 opacity-80">
                  <Loader2 className="w-5 h-5 animate-spin text-[#F5B942]" />
                  <span className="text-xs font-bold">{t.loadingLabel}</span>
                </div>
              ) : activeTab === 'registrations' ? (
                filteredRegistrations.length === 0 ? (
                  <div className="py-8 text-center text-xs opacity-75 font-semibold">
                    {isUrFamily ? 'ابھی تک کوئی نام اور موبائل نمبر رجسٹر نہیں ہوا۔' : 'No registered users yet.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredRegistrations.map((reg) => (
                      <div
                        key={reg.deviceId}
                        className={`rounded-2xl border p-3 flex items-start justify-between gap-2 ${
                          isDark
                            ? 'bg-[#0c2317] border-[#C49A45]/35'
                            : 'bg-white border-[#C49A45]/25 shadow-2xs'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs sm:text-sm font-extrabold">{reg.fullName}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#064326]/15 dark:bg-[#F5B942]/15 font-bold">
                              {formatModeLabel(reg.installMode, isUrFamily)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold">
                            <a
                              href={`tel:${reg.phoneNumber.replace(/\s+/g, '')}`}
                              dir="ltr"
                              className="inline-flex items-center gap-1 text-[#064326] dark:text-[#F5B942] hover:underline tabular-nums"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{reg.phoneNumber}</span>
                            </a>
                            <span dir="ltr" className="text-[10px] opacity-65 font-mono">
                              ID: {reg.deviceId.slice(0, 14)}…
                            </span>
                          </div>
                          <div className="text-[10px] opacity-70">
                            {isUrFamily ? 'آخری سرگرمی:' : 'Last Active:'}{' '}
                            <span dir="ltr">{formatUrduDateTime(reg.lastActiveAtMs)}</span>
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
                                {deletingId === reg.deviceId ? '...' : isUrFamily ? 'حذف' : 'Delete'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-black/10 dark:bg-white/10 text-[10px] font-bold cursor-pointer"
                              >
                                {isUrFamily ? 'نہیں' : 'No'}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(reg.deviceId)}
                              title={isUrFamily ? 'حذف کریں' : 'Delete'}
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
              ) : activeTab === 'donations' ? (
                filteredDonations.length === 0 ? (
                  <div className="py-8 text-center text-xs opacity-75 font-semibold">
                    {isUrFamily
                      ? 'ابھی تک کوئی عطیہ فارم موصول نہیں ہوا۔ صارف کے فارم جمع کرتے ہی یہاں فوراً ظاہر ہو جائے گا۔'
                      : 'No donation submissions yet. New donor submissions will appear here immediately.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredDonations.map((don) => {
                      const cleanPhone = don.phoneNumber.replace(/[^+0-9]/g, '');
                      const waPhone = cleanPhone.startsWith('0')
                        ? `92${cleanPhone.slice(1)}`
                        : cleanPhone.replace(/^\+/, '');
                      return (
                        <div
                          key={don.donationId}
                          className={`rounded-2xl border p-3 space-y-2 ${
                            don.status === 'new'
                              ? 'border-[#F5B942] shadow-sm ' +
                                (isDark ? 'bg-[#0e2a1b]' : 'bg-[#fffaf0]')
                              : isDark
                              ? 'bg-[#0c2317] border-[#C49A45]/35'
                              : 'bg-white border-[#C49A45]/25 shadow-2xs'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-xs sm:text-sm font-extrabold">{don.donorName}</span>
                                <span className="text-[10px] px-2 py-0.5 rounded-md bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] font-black tabular-nums">
                                  {don.amountPkr.toLocaleString()} {isUrFamily ? 'روپے' : 'PKR'}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#064326]/15 dark:bg-[#F5B942]/15 font-bold">
                                  {don.helpType}
                                </span>
                                <span
                                  className={`text-[9.5px] px-1.5 py-0.5 rounded-md font-extrabold ${
                                    don.status === 'verified'
                                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-amber-500/25 text-amber-800 dark:text-amber-300'
                                  }`}
                                >
                                  {don.status === 'verified'
                                    ? isUrFamily ? '✓ تصدیق شدہ' : 'Verified'
                                    : isUrFamily ? 'نیا پیغام' : 'New'}
                                </span>
                              </div>

                              <div className="text-[11px] opacity-85">
                                <strong>{isUrFamily ? 'شہر / گاؤں:' : 'Location:'}</strong> {don.cityVillage}
                                {' · '}
                                <strong>{isUrFamily ? 'بیعت:' : 'Bayah:'}</strong>{' '}
                                {don.otherSheikhName ? `${don.pledgeRelation} (${don.otherSheikhName})` : don.pledgeRelation}
                              </div>

                              <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold">
                                <a
                                  href={`tel:${cleanPhone}`}
                                  dir="ltr"
                                  className="inline-flex items-center gap-1 text-[#064326] dark:text-[#F5B942] hover:underline tabular-nums"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>{don.phoneNumber}</span>
                                </a>
                                <a
                                  href={`https://api.whatsapp.com/send?phone=${waPhone}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#25D366] text-white text-[10px] font-bold"
                                >
                                  <MessageCircle className="w-3 h-3 fill-white" />
                                  <span>{isUrFamily ? 'واٹس ایپ جواب' : 'WhatsApp'}</span>
                                </a>
                                <span className="text-[10px] opacity-70" dir="ltr">
                                  {formatUrduDateTime(don.createdAtMs)}
                                </span>
                              </div>
                            </div>

                            <div className="shrink-0 flex items-center gap-1">
                              <button
                                type="button"
                                disabled={updatingDonationId === don.donationId}
                                onClick={() => handleToggleDonationStatus(don)}
                                className="px-2 py-1 rounded-lg bg-[#064326] text-[#F5B942] border border-[#C49A45]/50 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                {updatingDonationId === don.donationId
                                  ? '...'
                                  : don.status === 'verified'
                                  ? isUrFamily ? 'تصدیق ہٹائیں' : 'Unverify'
                                  : isUrFamily ? 'تصدیق کریں' : 'Verify'}
                              </button>
                              {confirmDeleteId === don.donationId ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={deletingId === don.donationId}
                                    onClick={() => handleDeleteDonation(don.donationId)}
                                    className="px-2 py-1 rounded-lg bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    {deletingId === don.donationId ? '...' : isUrFamily ? 'حذف' : 'Delete'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded-lg bg-black/10 dark:bg-white/10 text-[10px] font-bold cursor-pointer"
                                  >
                                    {isUrFamily ? 'نہیں' : 'No'}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(don.donationId)}
                                  title={isUrFamily ? 'حذف کریں' : 'Delete'}
                                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {don.receiptDataUrl && (
                            <div className="pt-1 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewReceiptUrl(don.receiptDataUrl || null)}
                                className="inline-flex items-center gap-2 p-1.5 rounded-xl border border-[#C49A45]/45 bg-black/5 dark:bg-white/5 cursor-pointer hover:border-[#F5B942]"
                              >
                                <img
                                  src={don.receiptDataUrl}
                                  alt={don.receiptFileName || 'Receipt'}
                                  className="w-12 h-12 object-cover rounded-lg border border-[#C49A45]/40"
                                />
                                <span className="text-[10.5px] font-bold text-[#064326] dark:text-[#F5B942]">
                                  {isUrFamily ? 'رسید اسکرین شاٹ دیکھیں' : 'View Receipt Screenshot'}
                                </span>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )
              ) : filteredDevices.length === 0 ? (
                <div className="py-8 text-center text-xs opacity-75 font-semibold">
                  {isUrFamily ? 'کوئی ڈیوائس ریکارڈ موجود نہیں۔' : 'No device records found.'}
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
                            ? 'bg-[#0c2317] border-[#C49A45]/35'
                            : 'bg-white border-[#C49A45]/25 shadow-2xs'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                            <Smartphone className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
                            <span dir="ltr" className="font-mono text-[11px]">
                              {dev.deviceId.slice(0, 18)}…
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#064326]/15 dark:bg-[#F5B942]/15">
                              {dev.platform.toUpperCase()} · {formatModeLabel(dev.installMode, isUrFamily)}
                            </span>
                          </div>
                          <div className="text-[10px] opacity-70">
                            {isUrFamily ? 'آخری سرگرمی:' : 'Last Active:'}{' '}
                            <span dir="ltr">{formatUrduDateTime(dev.lastActiveAtMs)}</span>
                          </div>
                        </div>

                        <div className="shrink-0 flex flex-col items-end gap-1 text-[10px] font-bold">
                          <span
                            className={`px-2 py-0.5 rounded-md ${
                              dev.installed
                                ? 'bg-[#F5B942]/20 text-[#064326] dark:text-[#F5B942]'
                                : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                            }`}
                          >
                            {dev.installed
                              ? isUrFamily ? 'انسٹال شدہ' : 'Installed'
                              : isUrFamily ? 'صرف ویب' : 'Web Only'}
                          </span>
                          {isRecent && (
                            <span className="text-[9.5px] text-[#C49A45] dark:text-[#F5B942]">
                              {isUrFamily ? 'فعال (7 دن)' : 'Active (7d)'}
                            </span>
                          )}
                          {isDormant && (
                            <span className="text-[9.5px] text-red-500">
                              {isUrFamily ? 'غیر فعال (30+ دن)' : 'Inactive (30d+)'}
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

      {previewReceiptUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85"
          onClick={() => setPreviewReceiptUrl(null)}
        >
          <div className="relative max-w-lg w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewReceiptUrl(null)}
              className="absolute -top-10 end-0 p-2 rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
              aria-label="Close Preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewReceiptUrl}
              alt="Payment Receipt"
              className="w-full max-h-[80vh] object-contain rounded-2xl border-2 border-[#C49A45] bg-white"
            />
          </div>
        </div>
      )}
    </div>
  );
};
