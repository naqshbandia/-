import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  ExternalLink,
  Search,
  Share2,
  MessageCircle,
  Lock,
} from 'lucide-react';
import { BaseModal } from './Modals';
import { OFFICIAL_APK_URL } from '../data/appConfig';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getAppExtraStrings,
  getDir,
} from '../data/translations';
import {
  SafeMobileStatus,
  getAndroidBridge,
  getNativeSafeMobileStatus,
} from '../utils/nativeAutoSilent';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
  onNotify?: (msg: string) => void;
}

const PRIMARY_FAMILY_DNS = 'family.adguard-dns.com';
const BACKUP_FAMILY_DNS = 'family-filter-dns.cleanbrowsing.org';
const GOOGLE_SAFESEARCH_URL = 'https://www.google.com/safesearch';

export const SafeMobileModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  onNotify,
}) => {
  const dir = getDir(lang);
  const ex = getAppExtraStrings(lang);
  const isUrFamily = lang === 'ur' || lang === 'fa' || lang === 'ps' || lang === 'ar';
  const [status, setStatus] = useState<SafeMobileStatus>(() =>
    getNativeSafeMobileStatus()
  );
  const [copiedHost, setCopiedHost] = useState<string | null>(null);

  const refreshStatus = useCallback(() => {
    setStatus(getNativeSafeMobileStatus());
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    refreshStatus();
    const handleFocus = () => refreshStatus();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') refreshStatus();
    };
    window.addEventListener('kdf-native-resume', handleFocus);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('kdf-native-resume', handleFocus);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isOpen, refreshStatus]);

  const isFamilyFilterKnown = useMemo(() => {
    const s = (status.privateDnsServer || '').toLowerCase();
    return (
      status.privateDnsActive &&
      (s.includes('family') || s.includes('cleanbrowsing') || s.includes('adguard') || s.length > 0)
    );
  }, [status]);

  const copyText = async (val: string, msg: string) => {
    try {
      await navigator.clipboard?.writeText(val);
      setCopiedHost(val);
      window.setTimeout(() => setCopiedHost(null), 2800);
      onNotify?.(msg);
    } catch {
      onNotify?.(isUrFamily ? `یہ کوڈ نوٹ کر لیں: ${val}` : `Note this DNS host: ${val}`);
    }
  };

  const handleOpenPrivateDns = async (host = PRIMARY_FAMILY_DNS) => {
    try {
      await navigator.clipboard?.writeText(host);
      setCopiedHost(host);
      window.setTimeout(() => setCopiedHost(null), 3500);
    } catch {
      // Clipboard may still be populated on native side
    }

    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.openPrivateDnsSettings === 'function') {
      bridge.openPrivateDnsSettings(host);
      return;
    }

    onNotify?.(
      isUrFamily
        ? `${host} کاپی ہو گیا! موبائل کی Settings ← Network & Internet ← Private DNS میں پیسٹ کر کے Save کریں۔`
        : `${host} copied! Paste in Settings → Network & Internet → Private DNS and Save.`
    );
  };

  const handleOpenExternal = (url: string, label: string) => {
    const bridge = getAndroidBridge();
    if (bridge && typeof bridge.openExternalUrl === 'function') {
      bridge.openExternalUrl(url);
      onNotify?.(label);
      return;
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const shareText = useMemo(
    () =>
      [
        '🛡️ *پاک موبائل سیفٹی — فحاشی و گندے اشتہارات سے بچاؤ (صدقۂ جاریہ)*',
        '',
        'اپنے اور اپنے بچوں کے موبائل میں فحش ویب سائٹس، گندے اشتہارات اور غلط سرچ نتائج مستقل بند کرنے کے لیے خانقاہ دارالفلاح ایپ میں *"پاک موبائل سیفٹی"* کھول کر Private DNS آن کریں:',
        `کوڈ: ${PRIMARY_FAMILY_DNS}`,
        '',
        '📲 *خانقاہ دارالفلاح آفیشل ایپ ڈاؤنلوڈ لنک:*',
        OFFICIAL_APK_URL,
      ].join('\n'),
    []
  );

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`🛡️ ${ex.drawerSafeMobileTitle}`}
      isDark={isDark}
      lang={lang}
      compact
    >
      <div className="space-y-3 text-xs" dir={dir}>
        {/* Live System Status Card */}
        <div
          className={`p-3 rounded-2xl border-2 space-y-2 shadow-sm ${
            isFamilyFilterKnown
              ? isDark
                ? 'bg-[#0c2317] border-[#25D366]/70 text-[#f0faf4]'
                : 'bg-[#f0faf4] border-[#25D366] text-[#064326]'
              : isDark
              ? 'bg-gradient-to-b from-[#0c2317] to-[#09150f] border-[#C49A45]/80 text-[#f0faf4]'
              : 'bg-gradient-to-b from-[#f0faf4] to-white border-[#C49A45] text-[#064326]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isFamilyFilterKnown ? (
                <ShieldCheck className="w-5 h-5 text-[#25D366] shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#F5B942] shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-extrabold text-xs sm:text-[13px] truncate">
                  {status.isNative
                    ? isFamilyFilterKnown
                      ? isUrFamily ? 'پورے موبائل کا پاک فلٹر آن ہے ✅' : 'Family Filter Active ✅'
                      : isUrFamily ? 'موبائل کا سسٹم فلٹر ابھی آن نہیں ہے' : 'System Family Filter Not Yet Enabled'
                    : ex.drawerSafeMobileSub}
                </div>
                {isFamilyFilterKnown && status.privateDnsServer && (
                  <div className="text-[10.5px] font-mono opacity-85 truncate" dir="ltr">
                    Active DNS: {status.privateDnsServer}
                  </div>
                )}
              </div>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                isFamilyFilterKnown
                  ? 'bg-[#25D366] text-[#09150f]'
                  : 'bg-[#F5B942] text-[#09150f]'
              }`}
            >
              {isFamilyFilterKnown
                ? isUrFamily ? 'محفوظ ✓' : 'Protected ✓'
                : isUrFamily ? 'سیٹ کریں' : 'Configure'}
            </span>
          </div>

          <p className="text-[11px] leading-relaxed opacity-90">
            {isUrFamily ? (
              <>
                اینڈرائیڈ سیکیورٹی قوانین کی وجہ سے کوئی بھی ایپ صارف کی اجازت کے بغیر فون کی سسٹم سیٹنگ خود نہیں بدل سکتی، لیکن نیچے دیا گیا <strong>1 کلک طریقہ</strong> آن کرنے کے بعد{' '}
                <strong>پورے موبائل (کروم، براؤزرز، سرچ اور ایپس)</strong> میں فحش ویب سائٹس، گندے ویڈیوز اور نامناسب اشتہارات مستقل طور پر خودکار بند ہو جاتے ہیں۔
              </>
            ) : (
              <>
                Android requires user confirmation for system DNS settings. Once you enable our <strong>1-Click Private DNS filter</strong> below, adult sites, harmful ads, and explicit search results are automatically blocked across your device.
              </>
            )}
          </p>
        </div>

        {/* Step 1: System-Wide Private DNS (Strongest Zero-Battery Protection) */}
        <div
          className={`p-3 rounded-2xl border-2 border-[#C49A45]/60 space-y-2.5 ${
            isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-white text-[#064326]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-extrabold text-xs sm:text-[13px] text-[#064326] dark:text-[#F5B942]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>{isUrFamily ? '1. پورے موبائل کی مکمل حفاظت (Private DNS)' : '1. System-Wide Family Shield (Private DNS)'}</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F5B942]/15 text-[#064326] dark:text-[#F5B942] font-bold">
              {isUrFamily ? 'بغیر VPN' : 'No VPN Needed'}
            </span>
          </div>

          <ul className="text-[11px] space-y-1 opacity-90 list-disc ps-4">
            {isUrFamily ? (
              <>
                <li>تمام فحش ویب سائٹس (18+ / Adult Sites) فوری بند</li>
                <li>گندے اور فحش اشتہارات (Bad Ads) اور پاپ اپس بند</li>
                <li>Google، Bing اور YouTube سرچ پر محفوظ نتائج خودکار لاک</li>
              </>
            ) : (
              <>
                <li>Blocks all 18+ adult websites across browsers & apps</li>
                <li>Blocks intrusive & inappropriate ads and pop-ups</li>
                <li>Enforces SafeSearch automatically on Google, Bing & YouTube</li>
              </>
            )}
          </ul>

          {/* DNS Hostname Copy Row */}
          <div
            className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
              isDark
                ? 'bg-[#09150f] border-[#C49A45]/45'
                : 'bg-[#f0faf4] border-[#C49A45]/35'
            }`}
            dir="ltr"
          >
            <code className="text-xs font-extrabold text-[#064326] dark:text-[#F5B942] select-all truncate">
              {PRIMARY_FAMILY_DNS}
            </code>
            <button
              type="button"
              onClick={() =>
                copyText(
                  PRIMARY_FAMILY_DNS,
                  isUrFamily
                    ? `${PRIMARY_FAMILY_DNS} کاپی ہو گیا! اب Private DNS میں پیسٹ کریں`
                    : `${PRIMARY_FAMILY_DNS} copied! Paste in Private DNS settings`
                )
              }
              className="px-2.5 py-1 rounded-lg bg-[#064326] text-white text-[10.5px] font-bold flex items-center gap-1 shrink-0 cursor-pointer active:scale-95"
            >
              {copiedHost === PRIMARY_FAMILY_DNS ? (
                <>
                  <Check className="w-3 h-3 text-[#25D366]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-[#F5B942]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleOpenPrivateDns(PRIMARY_FAMILY_DNS)}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] hover:brightness-105 text-[#09150f] font-extrabold text-xs border border-[#f0faf4]/50 shadow-md flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {isUrFamily
                ? '⚡ 1 کلک میں کوڈ کاپی کر کے Private DNS سیٹنگ کھولیں'
                : '⚡ Copy Hostname & Open Private DNS Settings'}
            </span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </button>

          <div
            className={`p-2.5 rounded-xl border text-[10.5px] leading-relaxed space-y-1 ${
              isDark
                ? 'bg-[#0c2317] border-[#C49A45]/35 text-[#f0faf4]'
                : 'bg-[#f0faf4] border-[#C49A45]/50 text-[#064326]'
            }`}
          >
            <div className="font-extrabold text-[#065f46] dark:text-[#F5B942]">
              {isUrFamily ? '📋 صرف 10 سیکنڈ کا آسان طریقہ:' : '📋 Quick 10-Second Setup:'}
            </div>
            <div>
              {isUrFamily ? (
                <>
                  <strong>1.</strong> اوپر بٹن دبا کر کھلنے والی سیٹنگ میں <strong>More connections</strong> (یا <strong>Network &amp; Internet</strong> / اوپر سرچ 🔍) میں <strong>Private DNS</strong> کھولیں۔
                </>
              ) : (
                <>
                  <strong>1.</strong> Open <strong>Private DNS</strong> inside <strong>Network &amp; Internet</strong> / <strong>More connections</strong>.
                </>
              )}
            </div>
            <div>
              {isUrFamily ? (
                <>
                  <strong>2.</strong> تیسرا آپشن <strong>Private DNS provider hostname</strong> منتخب کریں۔
                </>
              ) : (
                <>
                  <strong>2.</strong> Choose <strong>Private DNS provider hostname</strong>.
                </>
              )}
            </div>
            <div>
              {isUrFamily ? (
                <>
                  <strong>3.</strong> وہاں <strong>{PRIMARY_FAMILY_DNS}</strong> پیسٹ کر کے <strong>Save</strong> کر دیں (بیک اپ کوڈ:{' '}
                  <button
                    type="button"
                    onClick={() => copyText(BACKUP_FAMILY_DNS, `${BACKUP_FAMILY_DNS} کاپی ہو گیا`)}
                    className="underline font-mono text-[#064326] dark:text-[#F5B942] cursor-pointer"
                    dir="ltr"
                  >
                    {BACKUP_FAMILY_DNS}
                  </button>
                  )۔
                </>
              ) : (
                <>
                  <strong>3.</strong> Paste <strong>{PRIMARY_FAMILY_DNS}</strong> and tap <strong>Save</strong> (backup:{' '}
                  <button
                    type="button"
                    onClick={() => copyText(BACKUP_FAMILY_DNS, `${BACKUP_FAMILY_DNS} copied`)}
                    className="underline font-mono text-[#064326] dark:text-[#F5B942] cursor-pointer"
                    dir="ltr"
                  >
                    {BACKUP_FAMILY_DNS}
                  </button>
                  ).
                </>
              )}
            </div>
          </div>
        </div>

        {/* Step 2: Google SafeSearch Lock */}
        <div
          className={`p-3 rounded-2xl border border-[#C49A45]/45 space-y-2 ${
            isDark ? 'bg-[#09150f]' : 'bg-white'
          }`}
        >
          <div className="flex items-center gap-1.5 font-extrabold text-xs text-[#064326] dark:text-[#F5B942]">
            <Search className="w-4 h-4 shrink-0" />
            <span>{isUrFamily ? '2. Google سرچ فلٹر (SafeSearch)' : '2. Google SafeSearch Filter'}</span>
          </div>
          <p className="text-[10.5px] opacity-85 leading-relaxed">
            {isUrFamily ? (
              <>
                کروم اور گوگل سرچ میں فحش تصاویر اور گندے صفحات ہمیشہ کے لیے چھپانے کے لیے نیچے بٹن دبا کر <strong>Filter (فلٹر)</strong> منتخب کریں۔
              </>
            ) : (
              <>
                Tap below and choose <strong>Filter</strong> to hide explicit images and pages permanently in Google Search.
              </>
            )}
          </p>
          <button
            type="button"
            onClick={() =>
              handleOpenExternal(
                GOOGLE_SAFESEARCH_URL,
                isUrFamily
                  ? 'Google SafeSearch صفحہ کھولا جا رہا ہے — وہاں Filter منتخب کریں'
                  : 'Opening Google SafeSearch — select Filter'
              )
            }
            className="w-full py-2 px-2.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white font-bold text-[11px] border border-[#F5B942]/60 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Search className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />
            <span>{isUrFamily ? 'SafeSearch آن کریں' : 'Enable SafeSearch'}</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </button>
        </div>

        {/* Share Sadaqah Jariyah Card */}
        <div
          className={`p-3 rounded-2xl border border-[#C49A45]/50 space-y-2 text-center ${
            isDark ? 'bg-[#09150f]' : 'bg-[#f0faf4]'
          }`}
        >
          <p className="text-[11px] font-bold text-[#064326] dark:text-[#F5B942]">
            {isUrFamily
              ? '🤲 اپنے گھر والوں اور دوستوں کے موبائل پاک و محفوظ بنانے کے لیے شیئر کریں'
              : '🤲 Share with family & friends to help protect their phones'}
          </p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
          >
            <MessageCircle className="w-4 h-4 fill-white shrink-0" />
            <span>{isUrFamily ? 'واٹس ایپ پر شیئر کریں' : 'Share on WhatsApp'}</span>
            <Share2 className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </BaseModal>
  );
};
