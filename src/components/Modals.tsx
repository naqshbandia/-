import React from 'react';
import { X, MessageCircle, Youtube, Facebook, ExternalLink, Sparkles, ShieldCheck, FileText, HeartHandshake, Copy, Check, Globe, Upload, Send, CheckCircle2, AlertCircle, Share2, Download, Mail } from 'lucide-react';
import { OFFICIAL_WHATSAPP_LINKS, WHATSAPP_DIRECT_CHAT_URL, BLOGGER_HOME_URL, SHEIKH_GLASS_BANNER_URL, OFFICIAL_APK_URL, getAppGiftWhatsAppShareUrl } from '../data/appConfig';
import khanqahLuxuryLogoImg from '../assets/images/khanqah_luxury_logo_1795501565146.jpg';
import { CombinedInstallStats, recordApkDownloadClick } from '../utils/installStatsService';
import { submitDonationToFirestore } from '../utils/donationService';
import {
  exportReceiptFile,
  generateReceiptPreviewDataUrl,
  saveReceiptFileToDevice,
  shareDonationJpgToChannel,
  DonationReceiptPayload,
} from '../utils/donationReceipt';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getDir,
  getDonationLabels,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  isDark?: boolean;
  lang?: AppLanguage;
  compact?: boolean;
  children: React.ReactNode;
}

export const BaseModal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  compact = false,
  children,
}) => {
  if (!isOpen) return null;
  const t = UI_STRINGS[lang];
  const dir = getDir(lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
      dir={dir}
    >
      <div
        className={`border-2 border-[#C49A45] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[94vh] transition-colors ${
          dir === 'ltr' ? 'text-left' : 'text-right'
        } ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#09150f]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className={`border-b border-[#C49A45]/45 flex items-center justify-between ${
            compact ? 'px-3.5 py-2' : 'px-5 py-3.5'
          } ${
            isDark ? 'bg-[#0c2317]' : 'bg-[#e2f2e9]'
          }`}
        >
          <h3 className={`font-bold font-lalezar tracking-wide flex items-center gap-2 text-[#064326] dark:text-[#F5B942] ${
            compact ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
          }`}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#C49A45] hover:bg-[#F5B942]/20 transition-colors cursor-pointer"
            title={t.closeBtn}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className={compact ? 'px-3 py-2 overflow-y-auto text-xs sm:text-sm leading-snug space-y-2' : 'p-5 overflow-y-auto text-sm leading-relaxed space-y-4'}>
          {children}
        </div>

        {/* Modal Footer */}
        <div
          className={`border-t border-[#C49A45]/35 flex justify-end ${
            compact ? 'px-3.5 py-2' : 'px-5 py-3'
          } ${
            isDark ? 'bg-[#09150f]' : 'bg-[#e2f2e9]/70'
          }`}
        >
          <button
            onClick={onClose}
            className="px-4 py-1 bg-[#064326] hover:bg-[#095c34] text-[#F5B942] font-lalezar text-xs sm:text-sm rounded-lg shadow-xs border border-[#C49A45]/60 transition-all active:scale-95 cursor-pointer"
          >
            {t.modalOkClose}
          </button>
        </div>
      </div>
    </div>
  );
};

// 1. خانقاہ دارالفلاح کا تعارف
export const IntroKhanqahModal: React.FC<{ isOpen: boolean; onClose: () => void; isDark?: boolean; lang?: AppLanguage }> = ({ isOpen, onClose, isDark = true, lang = DEFAULT_LANGUAGE }) => {
  const t = UI_STRINGS[lang];
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalKhanqahTitle} isDark={isDark} lang={lang}>
      <div className="space-y-4 font-lalezar text-base leading-relaxed">
        {/* Royal Luxury Khanqah Crest Showcase */}
        <div className="relative rounded-2xl p-[2.5px] bg-gradient-to-br from-[#F5B942] via-[#f0faf4] to-[#C49A45] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)]">
          <div className={`relative rounded-[14px] overflow-hidden px-4 py-5 text-center ${
            isDark
              ? 'bg-gradient-to-b from-[#09150f] via-[#0c2317] to-[#03150c]'
              : 'bg-gradient-to-b from-[#064326] via-[#064326] to-[#09150f]'
          }`}>
            {/* Subtle top glass sheen & warm radial halo */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(245,185,66,0.22),transparent_68%)]" />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f0faf4]/70 to-transparent" />

            {/* Ornamental Gold Corner Brackets */}
            <span className="pointer-events-none absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 border-[#F5B942]/80 rounded-tr-sm" />
            <span className="pointer-events-none absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 border-[#F5B942]/80 rounded-tl-sm" />
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 border-[#F5B942]/80 rounded-br-sm" />
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 border-[#F5B942]/80 rounded-bl-sm" />

            {/* Medallion Logo Frame */}
            <div className="relative mx-auto w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-br from-[#f0faf4] via-[#F5B942] to-[#C49A45] shadow-[0_0_28px_rgba(245,185,66,0.38)]">
              <div className="w-full h-full rounded-full p-1 bg-[#09150f] border border-[#f0faf4]/40">
                <img
                  src={khanqahLuxuryLogoImg}
                  alt={t.appName}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>

            <div className="relative mt-3.5 space-y-1">
              <p className="text-[#f3d97d] text-xl sm:text-2xl font-bold tracking-wide drop-shadow-xs">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </p>
              <div className="flex items-center justify-center gap-2 pt-0.5">
                <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#d4af37]/80" />
                <span className="text-white text-lg sm:text-xl font-bold">خانقاہ دارالفلاح</span>
                <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#d4af37]/80" />
              </div>
              <p className="text-[10px] sm:text-[11px] font-sans tracking-[0.18em] uppercase text-[#d4af37]/90">
                KHANQAH DAR-UL-FALAH DIGITAL ISLAMIC CENTER
              </p>
            </div>
          </div>
        </div>

        {lang === 'ps' ? (
          <>
            <p className="text-justify">
              <strong>خانقاه دارالفلاح</strong> یو ستر دینی، روحانی او اصلاحی مرکز دی چې موخه یې د زړونو تزکیه، د نبوي سنتوﷺ ژوندي کول او د الله رب العزت په یاد زړونه آبادول دي.
            </p>

            <div className={`p-3 rounded-lg border-r-4 border-[#b08d43] space-y-2 text-sm ${isDark ? 'bg-[#03150c]' : 'bg-amber-50'}`}>
              <h4 className="text-amber-500 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#b08d43]" />
                مهم فعالیتونه او څانګې:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-xs font-sans leading-relaxed">
                <li>اوونیزې د ذکر او مراقبې مجلسونه</li>
                <li>اصلاحي بیانات او د زړونو روحاني روزنه</li>
                <li>د قرآن کریم او احادیثو مبارکو درسونه</li>
                <li>دستارِ فضیلت او کلني روحاني غونډې</li>
                <li>ډیجیټل آډیو کتابتون او اسلامي کتابونه</li>
              </ul>
            </div>

            <p className="text-xs opacity-80">
              د خانقاه دارالفلاح فیض د شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندي مجددي دامت برکاتهم تر سرپرستۍ لاندې په ټوله نړۍ کې خپرېږي.
            </p>
          </>
        ) : lang === 'ur' || lang === 'fa' ? (
          <>
            <p className="text-justify">
              <strong>خانقاہ دارالفلاح</strong> ایک ممتاز دینی، روحانی اور اصلاحی مرکز ہے جس کی بنیاد تشنگانِ معرفت و تزکیہ نفس کی روحانی پیاس بجھانے، سنتِ نبویﷺ کے مطابق زندگیوں کو سنوارنے اور قلوب کو اللہ رب العزت کی یاد سے معمور کرنے کے لیے رکھی گئی ہے۔
            </p>

            <div className={`p-3 rounded-lg border-r-4 border-[#b08d43] space-y-2 text-sm ${isDark ? 'bg-[#03150c]' : 'bg-amber-50'}`}>
              <h4 className="text-amber-500 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#b08d43]" />
                اہم سرگرمیاں اور شعبہ جات:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-xs font-sans leading-relaxed">
                <li>ہفتہ وار مجالسِ ذکر و مراقبہ</li>
                <li>اصلاحی بیانات اور احوال و قلوب کا تزکیہ</li>
                <li>درسِ قرآن مجید اور احادیثِ مبارکہ کی تعلیم</li>
                <li>دستارِ فضیلت اور سالانہ روحانی اجتماعات</li>
                <li>ڈیجیٹل آڈیو لائبریری اور اسلامی اردو کتب کی اشاعت</li>
              </ul>
            </div>

            <p className="text-xs opacity-80">
              خانقاہ دارالفلاح کا فیض شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندی مجددی دامت برکاتہم کی سرپرستی میں دنیا بھر میں عام ہو رہا ہے۔
            </p>
          </>
        ) : lang === 'ar' ? (
          <>
            <p className="text-sm">
              <strong>خانقاه دار الفلاح</strong> مركز ديني وروحي وإصلاحي مخصص لتزكية النفوس وإحياء السنة النبوية الشريفة ونشر العلوم الإسلامية الأصيلة وذكر الله تعالى.
            </p>
            <div className={`p-3 rounded-lg border-r-4 border-[#b08d43] space-y-2 text-xs ${isDark ? 'bg-[#03150c]' : 'bg-amber-50'}`}>
              <h4 className="text-amber-500 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#b08d43]" />
                أهم الأنشطة والأقسام:
              </h4>
              <ul className="list-disc list-inside space-y-1 leading-relaxed">
                <li>مجالس الذكر والمراقبة الأسبوعية</li>
                <li>الدروس والمواعظ الإصلاحية وتزكية القلوب</li>
                <li>دروس القرآن الكريم والحديث النبوي الشريف</li>
                <li>حفلات التكريم والاجتماعات السنوية</li>
                <li>المكتبة الصوتية الرقمية والكتب الإسلامية</li>
              </ul>
            </div>
          </>
        ) : (
          <>
            <p className="font-sans text-sm">
              <strong>Khanqah Darul Falah</strong> is an Islamic spiritual and reformative center dedicated to purifying hearts (Tazkiyah), reviving the blessed Sunnah, and spreading authentic Islamic knowledge.
            </p>
            <div className={`p-3 rounded-lg border-l-4 border-[#b08d43] space-y-2 text-xs font-sans ${isDark ? 'bg-[#03150c]' : 'bg-amber-50'}`}>
              <h4 className="text-amber-500 font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#b08d43]" />
                Key Activities & Departments:
              </h4>
              <ul className="list-disc list-inside space-y-1 leading-relaxed">
                <li>Weekly Dhikr & Muraqaba gatherings (Majalis)</li>
                <li>Islahi Bayanat and spiritual mentorship</li>
                <li>Dars-e-Quran and Hadith instruction</li>
                <li>Dastar-e-Fazilat & annual gatherings</li>
                <li>Digital MP3 Audio Library & Islamic Urdu books</li>
              </ul>
            </div>
          </>
        )}
      </div>
    </BaseModal>
  );
};

// 11. عطیات و صدقہ جاریہ (Donations & Sadqa-e-Jariya Form Modal)
const SHEIKH_ARCHIVE_PNG = 'https://ia801004.us.archive.org/12/items/1743133488972_202509/Website-Logo--1761190197926.png';
const SADAQAH_FORM_LOGO = 'https://archive.org/download/1743133488972_202509/%D8%B5%D8%AF%D8%A7%D8%A6%DB%92-%D9%81%D9%82%DB%8C%D8%B1%D8%A7%D9%86%DB%81--1771060659812.png';
const DONATION_RECIPIENT_EMAIL = 'khanqahdarulfalah@gmail.com';
const PRESET_AMOUNTS = ['10', '50', '100', '200', '500', '1000'];

export const DonationModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
  onNotify?: (msg: string) => void;
}> = ({ isOpen, onClose, isDark = true, lang = DEFAULT_LANGUAGE, onNotify }) => {
  const [showForm, setShowForm] = React.useState(false);
  const [copiedKey, setCopiedKey] = React.useState<'iban' | 'ep' | null>(null);
  const [imgError, setImgError] = React.useState(false);
  const [formLogoError, setFormLogoError] = React.useState(false);

  // Native form fields
  const [userName, setUserName] = React.useState('');
  const [cityVillage, setCityVillage] = React.useState('');
  const [pledgeRelation, setPledgeRelation] = React.useState('');
  const [otherSheikhName, setOtherSheikhName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [helpType, setHelpType] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [screenshotFile, setScreenshotFile] = React.useState<File | null>(null);
  const [submitState, setSubmitState] = React.useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [statusMessage, setStatusMessage] = React.useState('');
  const [receiptPreviewUrl, setReceiptPreviewUrl] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<'whatsapp' | 'gmail' | 'jpg' | 'pdf' | null>(null);

  const labels = getDonationLabels(lang);
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);

  const buildCurrentPayload = (): DonationReceiptPayload => ({
    userName,
    cityVillage,
    pledgeRelation,
    otherSheikhName,
    phone,
    helpType,
    amount,
    screenshotFile,
  });

  const handleCopy = (val: string, key: 'iban' | 'ep') => {
    navigator.clipboard
      ?.writeText(val)
      .then(() => {
        setCopiedKey(key);
        if (onNotify) onNotify(`${val} — ${labels.copiedLabel}`);
        setTimeout(() => setCopiedKey(null), 2200);
      })
      .catch(() => {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey(null), 2200);
      });
  };

  const handleClose = () => {
    setShowForm(false);
    setSubmitState('idle');
    setStatusMessage('');
    setReceiptPreviewUrl(null);
    setBusyAction(null);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setScreenshotFile(null);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'فائل کا سائز 10MB سے زیادہ نہیں ہونا چاہیے۔',
          'File size must not exceed 10MB.'
        )
      );
      e.target.value = '';
      setScreenshotFile(null);
      return;
    }
    setSubmitState('idle');
    setStatusMessage('');
    setScreenshotFile(file);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !userName.trim() ||
      !cityVillage.trim() ||
      !pledgeRelation ||
      (pledgeRelation === 'کسی اور سے' && !otherSheikhName.trim()) ||
      !phone.trim() ||
      !helpType ||
      !amount.trim()
    ) {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'براہِ کرم تمام ضروری خانے پُر کریں۔',
          'Please fill in all required fields.'
        )
      );
      return;
    }

    setSubmitState('submitting');
    setStatusMessage(
      pickLocalizedText(
        lang,
        'براہِ کرم انتظار فرمائیں، آپ کا فارم محفوظ طریقے سے خانقاہ پینل میں بھیجا جا رہا ہے اور JPG رسید تیار کی جا رہی ہے...',
        'Please wait, saving your form to the Khanqah panel and preparing your JPG receipt...'
      )
    );

    const payload = buildCurrentPayload();
    generateReceiptPreviewDataUrl(payload)
      .then((preview) => setReceiptPreviewUrl(preview))
      .catch(() => {});

    const markSubmittedSuccess = () => {
      setSubmitState('success');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'جزاک اللہ! آپ کا عطیہ فارم ایڈمن پینل میں محفوظ ہو گیا ہے اور نیچے JPG رسید تیار ہے۔ اب آپ ایک کلک پر واٹس ایپ یا جی میل پر JPG رسید بھیج سکتے ہیں۔',
          'JazakAllah! Your donation form has been saved and your JPG receipt is ready below. Tap WhatsApp or Gmail below to send the JPG directly.'
        )
      );
      if (onNotify) {
        onNotify(
          pickLocalizedText(
            lang,
            'عطیات فارم موصول اور JPG رسید تیار ہو گئی!',
            'Donation saved & JPG receipt generated!'
          )
        );
      }
    };

    try {
      await submitDonationToFirestore({
        donorName: userName.trim(),
        cityVillage: cityVillage.trim(),
        pledgeRelation,
        otherSheikhName: pledgeRelation === 'کسی اور سے' ? otherSheikhName.trim() : undefined,
        phoneNumber: phone.trim(),
        helpType,
        amount: amount.trim(),
        screenshotFile,
      });
      markSubmittedSuccess();
    } catch {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'انٹرنیٹ کنکشن کی وجہ سے آن لائن ارسال نہیں ہو سکا، لیکن آپ کی JPG رسید تیار ہے۔ نیچے بٹن سے واٹس ایپ یا جی میل پر JPG بھیج دیں۔',
          'Online delivery failed due to network issue, but your JPG receipt is ready. Use WhatsApp or Gmail below to send the JPG.'
        )
      );
    }
  };

  const handleShareJpgChannel = async (channel: 'whatsapp' | 'gmail') => {
    if (!userName.trim() || !amount.trim()) {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          channel === 'whatsapp'
            ? 'واٹس ایپ پر JPG رسید بھیجنے کے لیے براہِ کرم کم از کم اپنا نام اور رقم درج کریں۔'
            : 'جی میل پر JPG رسید بھیجنے کے لیے براہِ کرم کم از کم اپنا نام اور رقم درج کریں۔',
          'Please enter at least your name and amount before sending the JPG receipt.'
        )
      );
      return;
    }

    setBusyAction(channel);
    try {
      const result = await shareDonationJpgToChannel(
        buildCurrentPayload(),
        channel,
        DONATION_RECIPIENT_EMAIL
      );
      setReceiptPreviewUrl(result.previewDataUrl);

      if (result.outcome === 'shared') {
        setSubmitState('success');
        const msg = pickLocalizedText(
          lang,
          channel === 'whatsapp'
            ? 'JPG رسید تیار ہے — فہرست سے واٹس ایپ منتخب کر کے براہِ راست تصویر بھیج دیں۔'
            : `JPG رسید تیار ہے — جی میل منتخب کر کے ${DONATION_RECIPIENT_EMAIL} پر براہِ راست تصویر بھیج دیں۔`,
          channel === 'whatsapp'
            ? 'JPG receipt ready — select WhatsApp from the share sheet to send the image directly.'
            : `JPG receipt ready — select Gmail to send the image directly to ${DONATION_RECIPIENT_EMAIL}.`
        );
        setStatusMessage(msg);
        if (onNotify) onNotify(msg);
      } else if (result.outcome === 'fallback_opened') {
        setSubmitState('success');
        const msg = pickLocalizedText(
          lang,
          channel === 'whatsapp'
            ? `JPG رسید (${result.fileName}) محفوظ ہو گئی ہے اور واٹس ایپ کھل گیا ہے — براہِ کرم چیٹ میں یہ JPG تصویر منسلک کر کے بھیج دیں۔`
            : `JPG رسید (${result.fileName}) محفوظ ہو گئی ہے اور جی میل کھل گیا ہے — براہِ کرم ای میل میں یہ JPG تصویر منسلک کر کے بھیج دیں۔`,
          channel === 'whatsapp'
            ? `JPG receipt (${result.fileName}) downloaded and WhatsApp opened — please attach the downloaded JPG image in the chat.`
            : `JPG receipt (${result.fileName}) downloaded and Gmail opened — please attach the downloaded JPG image to the email.`
        );
        setStatusMessage(msg);
        if (onNotify) onNotify(msg);
      }
    } catch {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'JPG رسید تیار کرنے میں دقت پیش آئی، براہِ کرم دوبارہ کوشش کریں۔',
          'Could not generate JPG receipt. Please try again.'
        )
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadReceiptFormat = async (format: 'jpg' | 'pdf') => {
    if (!userName.trim() || !amount.trim()) {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'رسید محفوظ کرنے کے لیے براہِ کرم کم از کم اپنا نام اور رقم درج کریں۔',
          'Please enter at least your name and amount to download the receipt.'
        )
      );
      return;
    }

    setBusyAction(format);
    try {
      const payload = buildCurrentPayload();
      const [file, preview] = await Promise.all([
        exportReceiptFile(payload, format),
        generateReceiptPreviewDataUrl(payload).catch(() => null),
      ]);
      if (preview) setReceiptPreviewUrl(preview);
      await saveReceiptFileToDevice(file, 'عطیات و صدقات فارم رسید');
      setSubmitState('success');
      const msg = pickLocalizedText(
        lang,
        `${format.toUpperCase()} رسید (${file.name}) ڈاؤنلوڈ فولڈر میں محفوظ ہو گئی ہے۔`,
        `${format.toUpperCase()} receipt (${file.name}) saved to downloads.`
      );
      setStatusMessage(msg);
      if (onNotify) onNotify(msg);
    } catch {
      setSubmitState('error');
      setStatusMessage(
        pickLocalizedText(
          lang,
          'رسید ڈاؤنلوڈ کرنے میں مسئلہ پیش آیا۔',
          'Could not download receipt.'
        )
      );
    } finally {
      setBusyAction(null);
    }
  };

  const inputClassName = `w-full rounded-xl border px-3 py-1.5 text-xs sm:text-sm outline-none transition-colors ${
    isDark
      ? 'bg-[#09150f] border-[#C49A45]/45 text-[#f0faf4] placeholder:text-[#f0faf4]/40 focus:border-[#F5B942]'
      : 'bg-white border-[#C49A45]/35 text-[#064326] placeholder:text-[#064326]/40 focus:border-[#064326]'
  }`;

  return (
    <BaseModal isOpen={isOpen} onClose={handleClose} title={labels.modalTitle} isDark={isDark} lang={lang} compact>
      <div className="space-y-1.5 text-center">
        {!showForm ? (
          <>
            {!imgError && (
              <div className="flex justify-center">
                <img
                  src={SHEIKH_ARCHIVE_PNG}
                  alt={pickLocalizedText(lang, 'حضرت شیخ صاحب', 'Hazrat Sheikh Sahib')}
                  onError={() => setImgError(true)}
                  className="max-h-[68px] w-auto object-contain mx-auto"
                />
              </div>
            )}

            <div>
              <span className="inline-block px-3 py-0.5 rounded-lg bg-[#064326] text-[#F5B942] border border-[#C49A45]/60 text-xs font-bold shadow-xs">
                {labels.institutionBadge}
              </span>
            </div>

            <p className="text-[11px] sm:text-xs font-semibold leading-snug">
              {labels.introLine}
            </p>
            <p className="text-[11px] text-rose-600 dark:text-rose-300 font-bold leading-snug">
              {labels.sadqaNote}
            </p>

            {/* Donation Bank & EasyPaisa Card */}
            <div
              className={`rounded-xl border px-2.5 py-2 space-y-1 text-[11px] sm:text-xs ${
                isDark
                  ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#f0faf4]'
                  : 'bg-[#f0faf4] border-[#C49A45]/40 text-[#064326]'
              }`}
            >
              <div className="inline-block px-2.5 py-0.5 rounded-md bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] text-[11px] font-extrabold">
                {labels.detailsHeading}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
                <span className="font-bold">{labels.bankLabel}</span>
                <span dir="ltr" className="font-mono text-[10.5px] sm:text-xs font-bold text-[#065f46] dark:text-[#F5B942] select-all">
                  PK61BAHL2021008100453301
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('PK61BAHL2021008100453301', 'iban')}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] border border-[#C49A45]/60 text-[10px] font-bold cursor-pointer"
                >
                  {copiedKey === 'iban' ? <Check className="w-2.5 h-2.5 text-[#F5B942]" /> : <Copy className="w-2.5 h-2.5" />}
                  <span>{copiedKey === 'iban' ? labels.copiedLabel : labels.copyLabel}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1">
                <span className="font-bold">{labels.easyPaisaLabel}</span>
                <span dir="ltr" className="font-mono font-bold text-[#065f46] dark:text-[#F5B942] select-all">
                  03369757393
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('03369757393', 'ep')}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] border border-[#C49A45]/60 text-[10px] font-bold cursor-pointer"
                >
                  {copiedKey === 'ep' ? <Check className="w-2.5 h-2.5 text-[#F5B942]" /> : <Copy className="w-2.5 h-2.5" />}
                  <span>{copiedKey === 'ep' ? labels.copiedLabel : labels.copyLabel}</span>
                </button>
              </div>

              <div className="text-[11px]">
                <span className="font-bold">{labels.nameLabel}</span>{' '}
                {pickLocalizedText(
                  lang,
                  'پیر حضرت مولانا محمد جمشید صاحب',
                  'Peer Hazrat Maulana Muhammad Jamshaid Sahib'
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 text-[11px]">
                <a
                  href={WHATSAPP_DIRECT_CHAT_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#25D366] hover:bg-[#1faa4e] text-white font-bold"
                >
                  <MessageCircle className="w-3 h-3 fill-white" />
                  <span>{labels.whatsappLabel} 03369757393</span>
                </a>
                <a
                  href={BLOGGER_HOME_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#C49A45]/50 text-[#065f46] dark:text-[#F5B942] font-bold hover:underline"
                >
                  <Globe className="w-3 h-3" />
                  <span>{labels.websiteLabel.replace('🌐 ', '')}</span>
                </a>
              </div>
            </div>

            {/* Hadees Blockquote */}
            <div className="space-y-1">
              <div className="inline-block px-2.5 py-0.5 rounded-md bg-[#064326] text-[#F5B942] border border-[#C49A45]/50 text-[11px] font-bold">
                {labels.hadeesHeading}
              </div>
              <blockquote
                className={`border-s-4 border-[#F5B942] px-2.5 py-1.5 rounded-lg text-[11px] leading-snug ${
                  isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#e2f2e9]/60 text-[#064326]'
                }`}
              >
                {labels.hadeesText}{' '}
                <strong className="text-[#065f46] dark:text-[#F5B942]">{labels.hadeesRef}</strong>
              </blockquote>
            </div>

            {/* Open Form Sparkling Button */}
            <div className="pt-0.5 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="khanqah-shine-btn inline-flex items-center justify-center gap-1.5 px-6 py-2 rounded-xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] hover:brightness-105 text-[#09150f] text-xs sm:text-sm font-extrabold border-2 border-[#f0faf4]/50 shadow-md active:scale-95 transition-transform cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4 text-[#09150f]" />
                <span>{labels.openFormBtn}</span>
              </button>
            </div>
          </>
        ) : (
          <div className={`space-y-2 ${dir === 'ltr' ? 'text-left' : 'text-right'}`} dir={dir}>
            {/* Form Logo */}
            {!formLogoError && (
              <div className={`rounded-xl p-1.5 border-b-2 border-[#C49A45] text-center ${isDark ? 'bg-[#0c2317]' : 'bg-white'}`}>
                <img
                  src={SADAQAH_FORM_LOGO}
                  alt={pickLocalizedText(lang, 'خانقاہ دارالفلاح لوگو', 'Khanqah Darul Falah Logo')}
                  onError={() => setFormLogoError(true)}
                  className="max-h-[54px] w-auto mx-auto"
                />
              </div>
            )}

            <div className="text-center">
              <h4 className="text-sm sm:text-base font-bold text-[#064326] dark:text-[#F5B942]">
                {pickLocalizedText(lang, 'عطیات و صدقات فارم', 'Donations & Sadaqah Form')}
              </h4>
              <p className="text-[10.5px] opacity-75">
                {pickLocalizedText(
                  lang,
                  'پیسے ادا کرنے کے بعد اسکرین شاٹ منسلک کر کے فارم ارسال کریں',
                  'After sending your contribution, attach the screenshot and submit below'
                )}
              </p>
            </div>

            <form
              onSubmit={handleSubmitForm}
              className="space-y-2"
            >
              <div>
                <label className="block text-xs font-bold mb-0.5">
                  {pickLocalizedText(lang, 'نام', 'Full Name')}
                </label>
                <input
                  type="text"
                  name="نام"
                  required
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder={ex.contactNamePh}
                  className={inputClassName}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-0.5">
                  {pickLocalizedText(lang, 'شہر یا گاؤں', 'City or Village')}
                </label>
                <input
                  type="text"
                  name="شہر-و-گاؤں"
                  required
                  value={cityVillage}
                  onChange={(e) => setCityVillage(e.target.value)}
                  placeholder={pickLocalizedText(lang, 'مثال: بنوں، میراخیل', 'e.g. Bannu, Mirakhel')}
                  className={inputClassName}
                />
              </div>

              <div className="space-y-1.5">
                <div>
                  <label className="block text-xs font-bold mb-0.5">
                    {pickLocalizedText(lang, 'بیعت کی نوعیت', 'Spiritual Connection (Bay\'ah)')}
                  </label>
                  <select
                    name="بیعت-کی-نوعیت"
                    required
                    value={pledgeRelation}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPledgeRelation(val);
                      if (val !== 'کسی اور سے') {
                        setOtherSheikhName('');
                      }
                    }}
                    className={inputClassName}
                  >
                    <option value="">{pickLocalizedText(lang, '-- منتخب کریں --', '-- Select --')}</option>
                    <option value="پیر محمد جمشید صاحب نقشبندی مجددی دامت برکاتہم العالیہ">
                      {pickLocalizedText(
                        lang,
                        'پیر محمد جمشید صاحب نقشبندی مجددی دامت برکاتہم العالیہ',
                        'Peer Muhammad Jamshaid Naqshbandi Mujaddidi (Damat Barakatuhum)'
                      )}
                    </option>
                    <option value="نہیں">{pickLocalizedText(lang, 'نہیں', 'None / Not yet')}</option>
                    <option value="کسی اور سے">{pickLocalizedText(lang, 'کسی اور سے', 'With Another Sheikh')}</option>
                  </select>
                </div>

                {pledgeRelation === 'کسی اور سے' && (
                  <div>
                    <label className="block text-xs font-bold mb-0.5 text-[#065f46] dark:text-[#F5B942]">
                      {pickLocalizedText(lang, 'اپنے شیخ کا نام لکھیں', 'Enter Your Sheikh\'s Name')}
                    </label>
                    <input
                      type="text"
                      name="شیخ-کا-نام"
                      required
                      value={otherSheikhName}
                      onChange={(e) => setOtherSheikhName(e.target.value)}
                      placeholder={pickLocalizedText(lang, 'اپنے شیخِ طریقت کا نام درج کریں...', 'Type your Sheikh\'s name...')}
                      className={inputClassName}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {pickLocalizedText(lang, 'واٹس ایپ / موبائل نمبر', 'WhatsApp / Mobile Number')}
                  </label>
                  <input
                    type="tel"
                    name="واٹس-ایپ-نمبر"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03xxxxxxxxx"
                    className={`${inputClassName} ${dir === 'ltr' ? 'text-left' : 'text-right'}`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  {pickLocalizedText(lang, 'تعاون کی نوعیت', 'Contribution Category')}
                </label>
                <select
                  name="تعاون-کی-نوعیت"
                  required
                  value={helpType}
                  onChange={(e) => setHelpType(e.target.value)}
                  className={inputClassName}
                >
                  <option value="">{pickLocalizedText(lang, '-- قسم منتخب کریں --', '-- Select Type --')}</option>
                  <option value="زکوٰۃ">{pickLocalizedText(lang, 'زکوٰۃ', 'Zakat')}</option>
                  <option value="صدقہ">{pickLocalizedText(lang, 'صدقہ', 'Sadaqah')}</option>
                  <option value="ہدیہ شیخ صاحب">{pickLocalizedText(lang, 'ہدیہ شیخ صاحب', 'Hadiyah (Gift for Sheikh)')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  {pickLocalizedText(lang, 'رقم (روپے)', 'Amount (PKR)')}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PRESET_AMOUNTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(preset)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        amount === preset
                          ? 'bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] border-[#f0faf4]/40'
                          : isDark
                          ? 'bg-[#0c2317] text-[#f0faf4] border-[#C49A45]/35 hover:border-[#F5B942]'
                          : 'bg-[#f0faf4] text-[#064326] border-[#C49A45]/35 hover:bg-[#e2f2e9]'
                      }`}
                    >
                      {preset} {pickLocalizedText(lang, 'روپے', 'PKR')}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  name="رقم-روپے"
                  min={1}
                  required
                  dir="ltr"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={pickLocalizedText(lang, 'مثال: 500', 'e.g. 500')}
                  className={`${inputClassName} ${dir === 'ltr' ? 'text-left' : 'text-right'}`}
                />
              </div>

              {/* Screenshot Upload */}
              <div
                className={`rounded-xl border border-dashed p-3 space-y-1.5 ${
                  isDark ? 'bg-[#0c2317] border-[#C49A45]/55' : 'bg-[#f0faf4] border-[#C49A45]/60'
                }`}
              >
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#065f46] dark:text-[#F5B942]">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>
                    {pickLocalizedText(
                      lang,
                      'پیمنٹ کی رسید یا اسکرین شاٹ اپلوڈ کریں (لازمی نہیں، 10MB تک)',
                      'Upload Payment Receipt or Screenshot (Optional, max 10MB)'
                    )}
                  </span>
                </label>
                <input
                  type="file"
                  name="رسید-اسکرین-شاٹ"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="block w-full text-xs file:me-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#064326] file:text-[#F5B942] file:font-bold file:cursor-pointer cursor-pointer"
                />
                {screenshotFile && (
                  <p className="text-[11px] font-bold text-[#065f46] dark:text-[#F5B942]">
                    {pickLocalizedText(lang, 'منتخب فائل:', 'Selected file:')} {screenshotFile.name}
                  </p>
                )}
                <p className="text-[11px] opacity-75">
                  {pickLocalizedText(
                    lang,
                    'پیسے ادا کرنے کے بعد اسکرین شاٹ لے کر یہاں بھیج دیں تاکہ تصدیق میں آسانی رہے۔',
                    'Please attach your payment screenshot after transferring to help verify quickly.'
                  )}
                </p>
              </div>

              {submitState !== 'idle' && (
                <div
                  className={`rounded-xl p-2.5 text-xs font-bold flex items-start gap-2 ${
                    submitState === 'success'
                      ? 'bg-amber-500/15 text-[#064326] dark:text-[#F5B942] border border-[#C49A45]/50'
                      : submitState === 'error'
                      ? 'bg-rose-600/20 text-rose-700 dark:text-rose-200 border border-rose-500/40'
                      : 'bg-amber-500/20 text-amber-800 dark:text-amber-200 border border-amber-500/40'
                  }`}
                >
                  {submitState === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMessage}</span>
                </div>
              )}

              {receiptPreviewUrl && (
                <div
                  className={`rounded-xl border p-2 text-center space-y-1.5 ${
                    isDark ? 'bg-[#09150f] border-[#C49A45]/50' : 'bg-white border-[#C49A45]/45'
                  }`}
                >
                  <p className="text-[11px] font-bold text-[#065f46] dark:text-[#F5B942]">
                    {pickLocalizedText(lang, 'تیار شدہ JPG رسید', 'Generated JPG Receipt')}
                  </p>
                  <img
                    src={receiptPreviewUrl}
                    alt={pickLocalizedText(lang, 'عطیات JPG رسید', 'Donation JPG Receipt')}
                    className="max-h-56 w-auto mx-auto rounded-lg border border-[#C49A45]/40 shadow-sm object-contain"
                  />
                </div>
              )}

              {/* 1. Primary Instant Submit Button */}
              <button
                type="submit"
                disabled={submitState === 'submitting' || busyAction !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#F5B942] via-[#F4A944] to-[#C49A45] hover:brightness-105 disabled:opacity-60 text-[#09150f] font-extrabold text-sm flex items-center justify-center gap-2 shadow-md border border-[#f0faf4]/40 cursor-pointer active:scale-98 transition-all"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>
                  {submitState === 'submitting'
                    ? pickLocalizedText(lang, 'فارم اور JPG رسید تیار ہو رہی ہے...', 'Submitting & Preparing JPG...')
                    : pickLocalizedText(lang, 'فارم سبمٹ کریں (فوراً ارسال کریں)', 'Submit Form Immediately')}
                </span>
              </button>

              {/* 2. Send JPG Receipt via WhatsApp & Gmail */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleShareJpgChannel('whatsapp')}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] disabled:opacity-60 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md border border-white/25 cursor-pointer active:scale-98 transition-all"
                >
                  <MessageCircle className="w-4 h-4 fill-white shrink-0" />
                  <span>
                    {busyAction === 'whatsapp'
                      ? pickLocalizedText(lang, 'JPG تیار ہو رہی ہے...', 'Preparing JPG...')
                      : pickLocalizedText(lang, 'واٹس ایپ پر JPG بھیجیں', 'Send JPG on WhatsApp')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleShareJpgChannel('gmail')}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#064326] hover:bg-[#095c34] disabled:opacity-60 text-[#F5B942] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md border border-[#C49A45]/60 cursor-pointer active:scale-98 transition-all"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  <span>
                    {busyAction === 'gmail'
                      ? pickLocalizedText(lang, 'JPG تیار ہو رہی ہے...', 'Preparing JPG...')
                      : pickLocalizedText(lang, 'جی میل پر JPG بھیجیں', 'Send JPG via Gmail')}
                  </span>
                </button>
              </div>

              {/* 3. Direct JPG / PDF Save Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleDownloadReceiptFormat('jpg')}
                  className={`w-full py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 ${
                    isDark
                      ? 'bg-[#0c2317] hover:bg-[#103020] text-[#f0faf4] border-[#C49A45]/45'
                      : 'bg-[#f0faf4] hover:bg-[#e2f2e9] text-[#064326] border-[#C49A45]/45'
                  }`}
                >
                  <Download className="w-3.5 h-3.5 shrink-0 text-[#C49A45]" />
                  <span>
                    {busyAction === 'jpg'
                      ? pickLocalizedText(lang, 'محفوظ ہو رہی ہے...', 'Saving...')
                      : pickLocalizedText(lang, 'JPG رسید محفوظ کریں', 'Save JPG Receipt')}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => handleDownloadReceiptFormat('pdf')}
                  className={`w-full py-2 px-2.5 rounded-xl text-[11px] sm:text-xs font-bold border flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 ${
                    isDark
                      ? 'bg-[#0c2317] hover:bg-[#103020] text-[#f0faf4] border-[#C49A45]/45'
                      : 'bg-[#f0faf4] hover:bg-[#e2f2e9] text-[#064326] border-[#C49A45]/45'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0 text-[#C49A45]" />
                  <span>
                    {busyAction === 'pdf'
                      ? pickLocalizedText(lang, 'محفوظ ہو رہی ہے...', 'Saving...')
                      : pickLocalizedText(lang, 'PDF رسید محفوظ کریں', 'Save PDF Receipt')}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </BaseModal>
  );
};


// 2. شیخ حضرت مولانا محمد جمشید صاحب نقشبندی مجددی دامت برکاتہم کا تعارف
export const IntroSheikhModal: React.FC<{ isOpen: boolean; onClose: () => void; isDark?: boolean; lang?: AppLanguage }> = ({ isOpen, onClose, isDark = true, lang = DEFAULT_LANGUAGE }) => {
  const t = UI_STRINGS[lang];
  const [bannerError, setBannerError] = React.useState(false);

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalSheikhTitle} isDark={isDark} lang={lang}>
      <div className="space-y-4 font-lalezar text-base leading-relaxed">
        {/* Sheikh Calligraphy Logo with Tight Animated Multi-Color Glowing Border */}
        <div className="kdf-sheikh-ambient-aura relative rounded-2xl p-[3px] overflow-hidden">
          <span aria-hidden="true" className="kdf-sheikh-glow-spinner" />
          <div className="relative z-[1] rounded-[13px] overflow-hidden bg-transparent">
            {!bannerError ? (
              <img
                src={SHEIKH_GLASS_BANNER_URL}
                alt={t.sheikhFullTitle}
                decoding="async"
                onError={() => setBannerError(true)}
                className="w-full h-auto block"
              />
            ) : (
              <div className="py-4 px-3 text-center text-[#064326] dark:text-[#f7e7a9] font-bold text-lg bg-white/85 dark:bg-[#09150f]/85">
                {t.sheikhFullTitle}
              </div>
            )}
          </div>
        </div>

        {lang === 'ps' ? (
          <>
            <p className="text-justify">
              شیخ الحدیث حضرت مولانا پیر محمد جمشید صاحب نقشبندي مجددي دامت برکاتهم د سلسلې عالیې نقشبندیې مجددیې ستر لارښود، روحاني مصلح او د حدیثو او سلوک جلیل القدر عالم دي.
            </p>
            <div className={`p-3 rounded-lg border-r-4 border-[#C49A45] space-y-2 text-xs font-sans ${isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'}`}>
              <p className="font-bold text-[#065f46] dark:text-[#F5B942] font-lalezar text-sm">د طریقې عالیې نقشبندیې مجددیې لارښوونې:</p>
              <p className="leading-relaxed">
                نوموړي خپل ژوند د دین دعوت، د ټولنې اصلاح، باطني تزکیې او د شریعت او سنتو د پابندۍ لپاره وقف کړی دی. د هغه په بیانونو کې پر اتباعِ سنت، محبتِ رسولﷺ او اخلاص خاص ټینګار کېږي.
              </p>
            </div>
          </>
        ) : lang === 'ur' || lang === 'fa' ? (
          <>
            <p className="text-justify">
              شیخ الحدیث حضرت مولانا پیر محمد جمشید صاحب نقشبندی مجددی دامت برکاتہم عصرِ حاضر میں سلسلہ عالیہ نقشبندیہ مجددیہ کے عظیم پیشوا، صاحبِ دل مصلح اور علومِ حدیث و سلوک کے جلیل القدر عالم ہیں۔
            </p>

            <div className={`p-3 rounded-lg border-r-4 border-[#C49A45] space-y-2 text-xs font-sans ${isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'}`}>
              <p className="font-bold text-[#065f46] dark:text-[#F5B942] font-lalezar text-sm">طریقۂ عالیہ نقشبندیہ مجددیہ کی تعلیمات:</p>
              <p className="leading-relaxed">
                آپ نے اپنی زندگی کو دعوتِ دین، اصلاحِ معاشرہ، تزکیہ باطن اور شریعت و سنت کی پابندی کے لیے وقف کر رکھا ہے۔ آپ کے علمی و اصلاحی خطابات میں اتباعِ سنت، حبِّ رسولﷺ، اخلاصِ نیت اور اللہ تعالیٰ کے ساتھ سچا تعلق قائم کرنے پر خاص زور دیا جاتا ہے۔
              </p>
            </div>

            <p className="text-xs opacity-80">
              آپ کے خطابات روزانہ اور ہفتہ وار بنیادوں پر آڈیو لائبریری اور واٹس ایپ چینلز کے ذریعے نشر کیے جاتے ہیں۔
            </p>
          </>
        ) : lang === 'ar' ? (
          <p className="text-sm leading-relaxed">
            شيخ الحديث فضيلة الشيخ محمد جمشيد النقشبندي المجددي حفظه الله عالم جليل في علوم الحديث والسلوك، ومرشد في الطريقة النقشبندية المجددية، يكرّس حياته للدعوة إلى الالتزام بالشريعة والسنة النبوية وتزكية الباطن والإخلاص لله تعالى.
          </p>
        ) : (
          <p className="font-sans text-sm leading-relaxed">
            Sheikh-ul-Hadees Hazrat Maulana Peer Muhammad Jamshaid Naqshbandi Mujaddidi (Damat Barakatuhum) is an eminent scholar of Hadith, spiritual guide in the Naqshbandi Mujaddidi order, and dedicated reformer calling people to adherence to Shari&apos;ah, Sunnah, sincerity, and closeness to Allah.
          </p>
        )}
      </div>
    </BaseModal>
  );
};

// 5. رابطہ کریں
export const ContactModal: React.FC<{ 
  isOpen: boolean; 
  onClose: () => void; 
  isDark?: boolean;
  lang?: AppLanguage;
  onOpenWhatsAppGroups?: () => void;
}> = ({ isOpen, onClose, isDark = true, lang = DEFAULT_LANGUAGE, onOpenWhatsAppGroups }) => {
  const t = UI_STRINGS[lang];
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalContactTitle} isDark={isDark} lang={lang}>
      <div className="space-y-3.5 text-sm">
        <p className="font-lalezar text-center mb-1 text-sm sm:text-base">
          {pickLocalizedText(
            lang,
            'خانقاہ دارالفلاح سے رابطے، آفیشل واٹس ایپ گروپس اور سوشل میڈیا میں شمولیت کے لنکس:',
            'Contact Khanqah Darul Falah and join our official WhatsApp groups and social channels:'
          )}
        </p>

        {/* Highlighted WhatsApp Groups Banner */}
        <div
          className={`p-3 border border-[#C49A45]/60 rounded-xl space-y-2 ${
            isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#e2f2e9]/60 text-[#064326]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                <MessageCircle className="w-4 h-4 fill-white" />
              </span>
              <div>
                <h4 className="font-bold text-[#065f46] dark:text-[#F5B942] font-lalezar text-base">
                  {pickLocalizedText(
                    lang,
                    'تمام آفیشل واٹس ایپ گروپس (4 گروپس + چینل)',
                    'All Official WhatsApp Groups (4 Groups + Channel)'
                  )}
                </h4>
                <p className="text-[11px] opacity-80">
                  {pickLocalizedText(
                    lang,
                    'بیانات، اعلانات اور روزانہ کے روحانی پیغامات',
                    'Bayanat, announcements, and daily spiritual reminders'
                  )}
                </p>
              </div>
            </div>
            {onOpenWhatsAppGroups && (
              <button
                onClick={() => {
                  onClose();
                  onOpenWhatsAppGroups();
                }}
                className="px-3 py-1.5 bg-[#25D366] hover:bg-[#1faa4e] text-white text-xs font-bold rounded-lg shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
              >
                {pickLocalizedText(lang, 'سب دیکھیں', 'View All')}
              </button>
            )}
          </div>

          {/* Quick Links inside Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs font-sans">
            <a
              href="https://whatsapp.com/channel/0029VaHFtAKDDmFU33nD360K"
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-between p-2 rounded-lg border border-[#C49A45]/40 transition-colors ${
                isDark
                  ? 'bg-[#09150f] hover:bg-[#113423] text-[#f0faf4]'
                  : 'bg-white hover:bg-[#f0faf4] text-[#064326]'
              }`}
            >
              <span className="font-semibold">📢 {pickLocalizedText(lang, 'واٹس ایپ چینل', 'WhatsApp Channel')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F5B942]" />
            </a>
            <a
              href="https://chat.whatsapp.com/F8R7NYrrC9y8Qh3ahZjbKP"
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-between p-2 rounded-lg border border-[#C49A45]/40 transition-colors ${
                isDark
                  ? 'bg-[#09150f] hover:bg-[#113423] text-[#f0faf4]'
                  : 'bg-white hover:bg-[#f0faf4] text-[#064326]'
              }`}
            >
              <span className="font-semibold">👥 {pickLocalizedText(lang, 'اصلاح وتربیت', 'Islah-o-Tarbiyat')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F5B942]" />
            </a>
            <a
              href="https://chat.whatsapp.com/LMrsIec0blR3YgPgtj7pZw"
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-between p-2 rounded-lg border border-[#C49A45]/40 transition-colors ${
                isDark
                  ? 'bg-[#09150f] hover:bg-[#113423] text-[#f0faf4]'
                  : 'bg-white hover:bg-[#f0faf4] text-[#064326]'
              }`}
            >
              <span className="font-semibold">👥 {pickLocalizedText(lang, 'درس قرآن', 'Dars-e-Quran')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F5B942]" />
            </a>
            <a
              href="https://chat.whatsapp.com/KOMhllk91BM6XagfBrHnAD"
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-between p-2 rounded-lg border border-[#C49A45]/40 transition-colors ${
                isDark
                  ? 'bg-[#09150f] hover:bg-[#113423] text-[#f0faf4]'
                  : 'bg-white hover:bg-[#f0faf4] text-[#064326]'
              }`}
            >
              <span className="font-semibold">👥 {pickLocalizedText(lang, 'دردِ دل', 'Dard-e-Dil')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F5B942]" />
            </a>
            <a
              href="https://chat.whatsapp.com/LfAEjp6PNFXExk9VfnnGuy?s=sh&p=a&mlu=3"
              target="_blank"
              rel="noreferrer"
              className={`flex items-center justify-between p-2 rounded-lg border border-[#C49A45]/40 transition-colors sm:col-span-2 ${
                isDark
                  ? 'bg-[#09150f] hover:bg-[#113423] text-[#f0faf4]'
                  : 'bg-white hover:bg-[#f0faf4] text-[#064326]'
              }`}
            >
              <span className="font-semibold">👥 {pickLocalizedText(lang, 'مجلس محبت الٰہی', 'Majlis Muhabbat-e-Ilahi')}</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#F5B942]" />
            </a>
          </div>
        </div>

        {/* Direct WhatsApp Call/Chat */}
        <a
          href={WHATSAPP_DIRECT_CHAT_URL}
          target="_blank"
          rel="noreferrer"
          className={`flex items-center justify-between p-3 border border-[#C49A45]/60 rounded-xl transition-all ${
            isDark
              ? 'bg-[#0c2317] hover:bg-[#03150c] text-[#f0faf4]'
              : 'bg-white hover:bg-[#f0faf4] text-[#064326]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-md shrink-0">
              <MessageCircle className="w-5 h-5 fill-white" />
            </div>
            <div>
              <p className="font-bold text-[#065f46] dark:text-[#F5B942] font-lalezar text-base">
                {pickLocalizedText(lang, 'براہ راست واٹس ایپ رابطہ', 'Direct WhatsApp Contact')}
              </p>
              <p className="text-xs opacity-80 font-sans">
                {pickLocalizedText(lang, 'شیخ صاحب سے واٹس ایپ پر رابطہ کریں', 'Message directly on WhatsApp')}
              </p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-[#C49A45]" />
        </a>

        {/* YouTube */}
        <a
          href="https://youtube.com/@peermolanamuhammadjamshedn1391"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between p-3 bg-red-950/35 hover:bg-red-900/50 border border-red-700/50 rounded-xl transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Youtube className="w-5 h-5 fill-white" />
            </div>
            <div>
              <p className="font-bold text-red-500 dark:text-red-300 font-lalezar text-base">
                {pickLocalizedText(lang, 'آفیشل یوٹیوب چینل', 'Official YouTube Channel')}
              </p>
              <p className="text-xs opacity-75">
                {pickLocalizedText(lang, 'ویڈیو بیانات و مجالس', 'Video bayanat & spiritual gatherings')}
              </p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-red-400" />
        </a>

        {/* Facebook */}
        <a
          href="https://www.facebook.com/profile.php?id=100068373408345"
          target="_blank"
          rel="noreferrer"
          className="flex items-center justify-between p-3 bg-blue-950/35 hover:bg-blue-900/50 border border-blue-700/50 rounded-xl transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Facebook className="w-5 h-5 fill-white" />
            </div>
            <div>
              <p className="font-bold text-blue-600 dark:text-blue-300 font-lalezar text-base">
                {pickLocalizedText(lang, 'فیس بک آفیشل پیج', 'Official Facebook Page')}
              </p>
              <p className="text-xs opacity-75">
                {pickLocalizedText(lang, 'پوسٹس، تصاویر اور اعلانات', 'Posts, posters & updates')}
              </p>
            </div>
          </div>
          <ExternalLink className="w-4 h-4 text-blue-400" />
        </a>
      </div>
    </BaseModal>
  );
};

// 6. واٹس ایپ گروپس اور چینل کا خصوصی ماڈل
export const WhatsAppGroupsModal: React.FC<{ 
  isOpen: boolean; 
  onClose: () => void; 
  isDark?: boolean;
  lang?: AppLanguage;
}> = ({ isOpen, onClose, isDark = true, lang = DEFAULT_LANGUAGE }) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId(null);
      }, 2500);
    }).catch(() => {
      // Fallback
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    });
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalWaGroupsTitle} isDark={isDark} lang={lang}>
      <div className="space-y-4">
        {/* Banner introduction */}
        <div className={`p-3.5 rounded-xl border border-[#C49A45]/55 text-center space-y-1.5 ${
          isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
        }`}>
          <div className="w-12 h-12 mx-auto rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-lg">
            <MessageCircle className="w-6 h-6 fill-white" />
          </div>
          <h4 className="font-bold font-lalezar text-lg text-[#065f46] dark:text-[#F5B942]">
            {t.sheikhFullTitle}
          </h4>
          <p className="text-xs leading-relaxed opacity-90 font-sans">
            {pickLocalizedText(
              lang,
              'حضرت اقدس کے تمام آفیشل واٹس ایپ گروپس اور چینل کی فہرست درج ذیل ہے۔ نیچے دیے گئے بٹن پر کلک کرکے باآسانی گروپ میں شامل ہو سکتے ہیں:',
              'Join any of the official WhatsApp groups and channel below for daily lectures, Quran lessons, and spiritual announcements:'
            )}
          </p>
        </div>

        {/* Groups and Channel List */}
        <div className="space-y-3">
          {OFFICIAL_WHATSAPP_LINKS.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 rounded-xl border transition-all ${
                item.type === 'channel'
                  ? isDark
                    ? 'border-[#F5B942] bg-[#03150c] shadow-sm'
                    : 'border-[#F5B942] bg-[#f0faf4] shadow-sm'
                  : isDark
                  ? 'border-[#C49A45]/40 bg-[#0c2317] hover:border-[#F5B942]'
                  : 'border-[#C49A45]/40 bg-white hover:border-[#064326] shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-sans ${
                    item.type === 'channel'
                      ? 'bg-[#25D366] text-white shadow-xs'
                      : 'bg-[#C49A45] text-[#09150f]'
                  }`}>
                    {item.badge}
                  </span>
                  <h5 className="font-bold font-lalezar text-base text-[#065f46] dark:text-[#F5B942]">
                    {pickLocalizedText(lang, item.title, item.subTitle || item.title)}
                  </h5>
                </div>
              </div>

              <p className="text-[11px] font-sans opacity-75 mb-1" dir="ltr">
                {item.subTitle}
              </p>

              <p className="text-xs leading-relaxed opacity-85 mb-3 font-sans">
                {pickLocalizedText(lang, item.description, item.subTitle || item.description)}
              </p>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2 px-3 bg-[#25D366] hover:bg-[#1faa4e] text-white font-bold text-xs rounded-lg flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95"
                >
                  <MessageCircle className="w-4 h-4 fill-white" />
                  <span>
                    {item.type === 'channel'
                      ? pickLocalizedText(lang, 'چینل فالو کریں', 'Follow Channel')
                      : ex.waGroupsJoinBtn}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={() => handleCopyLink(item.url, item.id)}
                  className={`py-2 px-3 border rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                    copiedId === item.id
                      ? 'bg-gradient-to-r from-[#F5B942] to-[#C49A45] text-[#09150f] border-[#F5B942]'
                      : isDark
                      ? 'border-[#C49A45]/45 hover:bg-[#C49A45]/20 text-[#f0faf4]'
                      : 'border-[#C49A45]/45 hover:bg-[#e2f2e9] text-[#064326]'
                  }`}
                  title={pickLocalizedText(lang, 'لنک کاپی کریں', 'Copy Link')}
                >
                  {copiedId === item.id ? (
                    <span>{pickLocalizedText(lang, 'کاپی ہو گیا!', 'Copied!')}</span>
                  ) : (
                    <span>{pickLocalizedText(lang, 'لنک کاپی', 'Copy Link')}</span>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Direct Contact Phone */}
        <div className={`p-3 rounded-xl border border-[#C49A45]/50 flex items-center justify-between gap-2 ${
          isDark ? 'bg-[#0c2317]' : 'bg-[#f0faf4]'
        }`}>
          <div>
            <p className="font-bold font-lalezar text-sm text-[#065f46] dark:text-[#F5B942]">
              {pickLocalizedText(lang, 'براہِ راست واٹس ایپ رابطہ', 'Direct WhatsApp Contact')}
            </p>
            <p className="text-xs opacity-80 font-sans">
              {pickLocalizedText(lang, 'شیخ صاحب سے براہِ راست واٹس ایپ میسج', 'Direct WhatsApp message to Sheikh Sahib')}
            </p>
          </div>
          <a
            href={WHATSAPP_DIRECT_CHAT_URL}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 bg-[#25D366] hover:bg-[#1faa4e] text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
          >
            <span>{pickLocalizedText(lang, 'میسج بھیجیں', 'Send Message')}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </BaseModal>
  );
};



// 8. ایپلیکیشن کے بارے میں
export const AboutAppModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
  installStats?: CombinedInstallStats & { refreshStats: () => void };
}> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
  installStats,
}) => {
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const totalDownloads =
    installStats && installStats.allTimeDownloads !== null
      ? installStats.allTimeDownloads
      : installStats?.totalApkClicks ?? 0;

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalAboutTitle} isDark={isDark} lang={lang}>
      <div className="space-y-3.5 font-lalezar text-sm">
        {/* Khanqah Icon, App Info & Direct WhatsApp Share Button */}
        <div className={`text-center p-4 border border-[#C49A45]/60 rounded-2xl space-y-2.5 ${isDark ? 'bg-[#0c2317]' : 'bg-[#f0faf4]'}`}>
          <img
            src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
            alt={t.appName}
            className="w-24 h-24 mx-auto rounded-2xl shadow-xl object-cover"
          />
          <div>
            <h3 className="text-2xl font-bold text-[#064326] dark:text-[#F5B942]">{t.appName}</h3>
            <p className="text-xs opacity-80 font-sans">Khanqah Darul Falah Mobile Application</p>
            <div className="inline-block px-3 py-0.5 bg-[#F5B942]/20 border border-[#C49A45]/50 rounded-full text-xs text-[#065f46] dark:text-[#F5B942] mt-1.5 font-sans font-bold">
              Version 1.0.0
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href={getAppGiftWhatsAppShareUrl()}
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 px-4 rounded-xl bg-[#25D366] hover:bg-[#1faa4e] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
            >
              <MessageCircle className="w-4 h-4 fill-white shrink-0" />
              <span>{t.giftShareAppBtn}</span>
              <Share2 className="w-3.5 h-3.5 shrink-0" />
            </a>

            <a
              href={OFFICIAL_APK_URL}
              download="Khanqah-Darul-Falah.apk"
              onClick={() => recordApkDownloadClick()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#064326] hover:bg-[#095c34] text-[#f0faf4] border border-[#C49A45]/70 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
            >
              <Download className="w-4 h-4 text-[#F5B942] shrink-0" />
              <span>{t.drawerDownloadApk}</span>
            </a>
          </div>
        </div>

        {/* Clean Download & Install Counts Only */}
        {installStats && (
          <div
            className={`p-3 rounded-xl border border-[#C49A45]/45 space-y-2 ${
              isDark ? 'bg-[#0c2317] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            <div className="text-center text-xs font-bold text-[#065f46] dark:text-[#F5B942]">
              {pickLocalizedText(lang, 'ڈاؤنلوڈز اور انسٹال شماریات', 'Downloads & Install Statistics')}
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-xl bg-white/80 dark:bg-white/5 border border-[#C49A45]/35">
                <div className="text-xl font-extrabold text-[#065f46] dark:text-[#F5B942] tabular-nums">
                  {totalDownloads}
                </div>
                <div className="text-[11px] font-bold opacity-85">{ex.dashboardTotalDownloads}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/80 dark:bg-white/5 border border-[#C49A45]/35">
                <div className="text-xl font-extrabold text-[#064326] dark:text-[#F4A944] tabular-nums">
                  {installStats.totalInstalledDevices}
                </div>
                <div className="text-[11px] font-bold opacity-85">
                  {pickLocalizedText(lang, 'انسٹال شدہ ایپس', 'Installed Devices')}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-2 px-1">
          <p className="text-xs leading-relaxed opacity-85 font-sans">
            {lang === 'ps'
              ? 'دا رسمي اپلیکېشن د خانقاه دارالفلاح آډیو بیانات، اسلامي کتابونه، د لمونځونو مهالوېش، ژوندۍ خبرتیاوې او د یو کلیک MP3 ډاونلوډ آسانتیا په ۱۴ ژبو کې وړاندې کوي.'
              : lang === 'ur' || lang === 'fa'
              ? 'یہ ایپلیکیشن خانقاہ دارالفلاح کے تمام اصلاحی بیانات، دروسِ قرآن، مجالسِ ذکر، کتب اور اوقاتِ نماز کو بغیر کسی ردوبدل کے پیش کرتی ہے، نیز اس میں اسمارٹ سرچ، آف لائن ڈاؤنلوڈ اور خوبصورت اسلامک تھیمز کی سہولت شامل ہے۔'
              : lang === 'ar'
              ? 'يقدّم هذا التطبيق الرسمي مجلدات خانقاه دار الفلاح الصوتية والكتب الإسلامية ومواقيت الصلاة وإشعارات البث المباشر والتحميل بضغطة واحدة.'
              : 'This official app presents Khanqah Darul Falah audio folders, Islamic books, prayer schedules, live notifications, and 1-click MP3 downloads across 14 global and regional languages.'}
          </p>
        </div>
      </div>
    </BaseModal>
  );
};

// 9. شرائط و ضوابط (Terms & Conditions)
export const TermsModal: React.FC<{ isOpen: boolean; onClose: () => void; isDark?: boolean; lang?: AppLanguage }> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalTermsTitle} isDark={isDark} lang={lang}>
      <div className="space-y-3.5 text-xs sm:text-sm leading-relaxed">
        <div className={`p-3 rounded-xl border border-[#C49A45]/45 flex items-center gap-2.5 ${isDark ? 'bg-[#0c2317]' : 'bg-[#f0faf4]'}`}>
          <FileText className="w-5 h-5 text-[#065f46] dark:text-[#F5B942] shrink-0" />
          <p className="font-bold text-[#064326] dark:text-[#F5B942]">
            {lang === 'ps'
              ? 'د خانقاه دارالفلاح ډیجیټل خدمتونو د کارولو اصول او شرایط'
              : lang === 'ur' || lang === 'fa'
              ? 'خانقاہ دارالفلاح ڈیجیٹل سروسز کے استعمال کے اصول و ضوابط'
              : lang === 'ar'
              ? 'ضوابط وشروط استخدام خدمات خانقاه دار الفلاح الرقمية'
              : 'Terms of Use for Khanqah Darul Falah Digital Services'}
          </p>
        </div>

        {lang === 'ps' ? (
          <ul className="space-y-2 list-disc list-inside opacity-90">
            <li><strong>موخه:</strong> پدې اپلیکېشن کې ټول اصلاحي بیانات، د قرآن درسونه او کتابونه یوازې د دینی او روحاني ګټې لپاره په وړیا توګه وړاندې کېږي.</li>
            <li><strong>شریکول:</strong> تاسو کولی شئ هر بیان یا کتاب په بشپړه امانتدارۍ او اصلي سرلیک سره د صدقه جاریې په نیت له دوستانو سره شریک کړئ.</li>
            <li><strong>د بدلون بندیز:</strong> په آډیو یا لیکلي موادو کې پرېکون، تحریف یا ناسمه نسبت ورکول شرعاً او اخلاقاً اجازه نلري.</li>
            <li><strong>آرکائیو لنکونه:</strong> ټولې آډیوګانې د Archive.org او رسمي بلاګ سره نښلول شوي ترڅو په یو کلیک یې خوندي کړئ.</li>
          </ul>
        ) : lang === 'ur' || lang === 'fa' ? (
          <ul className="space-y-2 list-disc list-inside opacity-90">
            <li>
              <strong>مقصدِ اشاعت:</strong> اس ایپ اور ویب سائٹ میں موجود تمام اصلاحی بیانات، دروسِ قرآن، مجالسِ ذکر اور کتب خالصتاً دینی، علمی اور اصلاحی فائدے کے لیے بلا معاوضہ فراہم کی گئی ہیں۔
            </li>
            <li>
              <strong>ثوابِ جاریہ کے لیے شیئرنگ:</strong> آپ کسی بھی بیان یا کتاب کو مکمل امانت داری اور اصل عنوان کے ساتھ سالکین و احباب میں واٹس ایپ یا دیگر ذرائع سے شیئر کر سکتے ہیں۔
            </li>
            <li>
              <strong>رد و بدل کی ممانعت:</strong> کسی بھی آڈیو بیان یا تحریر میں کاٹ چھانٹ، تحریف یا غلط نسبت کرنے کی شرعاً اور اخلاقاً اجازت نہیں۔
            </li>
            <li>
              <strong>آرکائیو و آن لائن لنکس:</strong> تمام آڈیوز Archive.org اور خانقاہ کے آفیشل بلاگ سے منسلک ہیں، جنہیں آپ 1-کلک کے ذریعے اپنے موبائل میں آف لائن سننے کے لیے محفوظ کر سکتے ہیں۔
            </li>
          </ul>
        ) : lang === 'ar' ? (
          <ul className="space-y-2 list-disc list-inside opacity-90">
            <li><strong>الهدف:</strong> جميع المحاضرات ودروس القرآن والكتب مقدمة مجاناً للنفع الديني والإصلاحي الخالص.</li>
            <li><strong>المشاركة:</strong> يُسمح بمشاركة التسجيلات والكتب بأمانة مع الحفاظ على عناوينها الأصلية صدقةً جارية.</li>
            <li><strong>منع التحريف:</strong> لا يُسمح باقتطاع أو تحريف أي تسجيل صوتي أو نصي أو نسبته لغير أهله.</li>
            <li><strong>روابط الأرشيف:</strong> ترتبط الصوتيات بأرشيف Archive.org ومدونتنا الرسمية للتحميل والاستماع دون اتصال.</li>
          </ul>
        ) : (
          <ul className="space-y-2 list-disc list-inside opacity-90 font-sans text-xs sm:text-sm">
            <li><strong>Purpose:</strong> All bayanat, Quran lessons, and Islamic books are provided free of cost solely for religious and spiritual benefit.</li>
            <li><strong>Sharing:</strong> You may freely share recordings and links intact with proper attribution as Sadaqah Jariyah.</li>
            <li><strong>Integrity:</strong> Altering, trimming out of context, or misattributing any audio or written material is strictly prohibited.</li>
            <li><strong>Archive Links:</strong> Audio files are hosted on Archive.org and our official blog for 1-click offline listening.</li>
          </ul>
        )}
      </div>
    </BaseModal>
  );
};

// 10. پرائیویسی پالیسی (Privacy Policy)
export const PrivacyPolicyModal: React.FC<{ isOpen: boolean; onClose: () => void; isDark?: boolean; lang?: AppLanguage }> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
}) => {
  const t = UI_STRINGS[lang];
  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={t.modalPrivacyTitle} isDark={isDark} lang={lang}>
      <div className="space-y-3.5 text-xs sm:text-sm leading-relaxed">
        <div className={`p-3 rounded-xl border border-[#C49A45]/45 flex items-center gap-2.5 ${isDark ? 'bg-[#0c2317]' : 'bg-[#f0faf4]'}`}>
          <ShieldCheck className="w-5 h-5 text-[#065f46] dark:text-[#F5B942] shrink-0" />
          <p className="font-bold text-[#064326] dark:text-[#F5B942]">
            {lang === 'ps'
              ? 'ستاسو د محرمیت بشپړه ساتنه او هیڅ ډول تعقیب نشته'
              : lang === 'ur' || lang === 'fa'
              ? 'آپ کی معلومات کی مکمل حفاظت اور رازداری کی یقین دہانی'
              : lang === 'ar'
              ? 'حماية كاملة لخصوصيتك وعدم جمع أي بيانات شخصية'
              : 'Full Protection of Your Privacy & Zero Tracking'}
          </p>
        </div>

        {lang === 'ps' ? (
          <ul className="space-y-2 list-disc list-inside opacity-90">
            <li><strong>شخصي معلومات نه راټولېږي:</strong> دا اپلیکېشن له کاروونکو څخه هیڅ اعلاناتي معلومات، موقعیت یا پټ معلومات نه راټولوي.</li>
            <li><strong>یوازې محلي ذخیره:</strong> ستاسو د ژبې انتخاب، رنګ (تور/سپین) او د لمونځونو وختونه یوازې ستاسو په موبایل کې خوندي پاتې کېږي.</li>
            <li><strong>له اعلانونو پاک چاپېریال:</strong> دا اپلیکېشن بشپړ غیر تجارتي او له اعلانونو پاک دی.</li>
            <li><strong>اړیکه:</strong> د محرمیت اړوند هرې پوښتنې لپاره د اپلیکېشن دننه رسمی واټساپ له لارې اړیکه نیولی شئ.</li>
          </ul>
        ) : lang === 'ur' || lang === 'fa' ? (
          <ul className="space-y-2 list-disc list-inside opacity-90">
            <li>
              <strong>کوئی ذاتی ڈیٹا اکٹھا نہیں کیا جاتا:</strong> خانقاہ دارالفلاح ایپ صارفین سے کوئی اشتہاری ڈیٹا، لوکیشن ٹریکنگ یا خفیہ معلومات اکٹھی نہیں کرتی۔
            </li>
            <li>
              <strong>مقامی اسٹوریج (Local Storage):</strong> آپ کا تھیم انتخاب (لائٹ/ڈارک)، زبان، محفوظ شدہ نوٹیفیکیشن ای میل، اور اوقاتِ نماز کا کیش صرف آپ کے اپنے موبائل میں محفوظ رہتا ہے۔
            </li>
            <li>
              <strong>اشتہارات سے پاک ماحول:</strong> یہ ایپلیکیشن مکمل طور پر غیر تجارتی اور اشتہارات سے پاک ہے تاکہ سالکین یکسوئی کے ساتھ دینی بیانات سن سکیں۔
            </li>
            <li>
              <strong>رابطہ:</strong> پرائیویسی سے متعلق کسی بھی سوال کے لیے ایپ میں موجود آفیشل واٹس ایپ رابطہ بٹن کے ذریعے رابطہ کیا جا سکتا ہے۔
            </li>
          </ul>
        ) : lang === 'ar' ? (
          <ul className="space-y-2 list-disc list-inside opacity-90">
            <li><strong>عدم جمع البيانات الشخصية:</strong> لا يجمع التطبيق أي بيانات إعلانية أو تتبع للموقع الجغرافي أو معلومات خاصة.</li>
            <li><strong>التخزين المحلي فقط:</strong> تبقى إعدادات اللغة والمظهر والبريد الإلكتروني وأوقات الصلاة محفوظة على جهازك فقط.</li>
            <li><strong>خالٍ تماماً من الإعلانات:</strong> تطبيق غير تجاري ومجاني بالكامل دون أي إعلانات مزعجة.</li>
            <li><strong>التواصل:</strong> يمكنك مراسلتنا في أي وقت عبر رابط الواتساب الرسمي لأي استفسار حول الخصوصية.</li>
          </ul>
        ) : (
          <ul className="space-y-2 list-disc list-inside opacity-90 font-sans text-xs sm:text-sm">
            <li><strong>No Personal Data Collection:</strong> This app does not collect advertising identifiers, location tracking, or personal telemetry.</li>
            <li><strong>Local Storage Only:</strong> Your theme, language selection, notification email, and prayer cache remain strictly on your device.</li>
            <li><strong>Ad-Free Experience:</strong> Completely non-commercial and free from third-party advertisements.</li>
            <li><strong>Contact:</strong> Reach us anytime via the official WhatsApp link inside the app for privacy inquiries.</li>
          </ul>
        )}
      </div>
    </BaseModal>
  );
};

// 13. ایپ سے باہر نکلنے یا ہوم پیج پر جانے کی تصدیق (Double Back Press Exit Choice)
export const ExitAppConfirmModal: React.FC<{
  isOpen: boolean;
  onStayHome: () => void;
  onConfirmExit: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
}> = ({ isOpen, onStayHome, onConfirmExit, isDark = true, lang = DEFAULT_LANGUAGE }) => {
  if (!isOpen) return null;
  const dir = getDir(lang);

  const copy =
    lang === 'ps'
      ? {
          title: 'له اپلیکیشن څخه ووځئ؟',
          desc: 'آیا غواړئ د خانقاه دارالفلاح کور پاڼې (هوم) ته ولاړ شئ او که اپلیکیشن بند کړئ؟',
          homeBtn: 'هوم پاڼې ته لاړ شئ',
          exitBtn: 'ایپ بند کړئ (Exit)',
        }
      : lang === 'ar'
      ? {
          title: 'الخروج من التطبيق؟',
          desc: 'هل ترغب في العودة إلى الصفحة الرئيسية أم الخروج من تطبيق خانقاه دار الفلاح؟',
          homeBtn: 'الذهاب إلى الرئيسية',
          exitBtn: 'خروج من التطبيق',
        }
      : lang === 'en'
      ? {
          title: 'Exit Application?',
          desc: 'Would you like to go to the Khanqah Darul Falah Home Page or exit the app?',
          homeBtn: 'Go to Home Page',
          exitBtn: 'Exit App',
        }
      : {
          title: 'ایپ سے باہر نکلیں یا ہوم پر جائیں؟',
          desc: 'کیا آپ خانقاہ دارالفلاح کے ہوم پیج پر جانا چاہتے ہیں یا ایپ سے باہر نکلنا چاہتے ہیں؟',
          homeBtn: 'ہوم پیج پر جائیں',
          exitBtn: 'ایپ سے باہر نکلیں (Exit)',
        };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
      dir={dir}
      onClick={onStayHome}
    >
      <div
        className={`w-full max-w-sm rounded-2xl border-2 border-[#C49A45] shadow-2xl overflow-hidden transition-colors ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#09150f]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`px-4 py-3 border-b border-[#C49A45]/40 flex items-center justify-between ${
            isDark ? 'bg-[#0c2317]' : 'bg-[#e2f2e9]'
          }`}
        >
          <h3 className="text-base font-extrabold font-lalezar text-[#064326] dark:text-[#F5B942]">
            {copy.title}
          </h3>
          <button
            type="button"
            onClick={onStayHome}
            className="p-1 rounded-lg text-[#C49A45] hover:bg-[#F5B942]/20 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 text-center">
          <p className="text-sm font-medium leading-relaxed opacity-90">{copy.desc}</p>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onStayHome}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#C49A45] hover:brightness-105 text-[#09150f] text-xs font-extrabold border border-[#f0faf4]/40 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              {copy.homeBtn}
            </button>

            <button
              type="button"
              onClick={onConfirmExit}
              className="py-2.5 px-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-extrabold border border-rose-400/50 shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              {copy.exitBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};



