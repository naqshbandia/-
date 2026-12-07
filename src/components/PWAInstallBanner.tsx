import React, { useState } from 'react';
import { Download, X, Check, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../utils/usePWAInstall';
import { OFFICIAL_APK_URL } from '../data/appConfig';
import { recordApkDownloadClick, recordPwaInstalledEvent } from '../utils/installStatsService';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  UI_STRINGS,
  getAppExtraStrings,
  getDir,
} from '../data/translations';

interface Props {
  isDark: boolean;
  onNotify?: (msg: string) => void;
  lang?: AppLanguage;
}

export const PWAInstallBanner: React.FC<Props> = ({
  isDark,
  onNotify,
  lang = DEFAULT_LANGUAGE,
}) => {
  const {
    isInstallable,
    isInstalled,
    isNativeApk,
    isPwaStandalone,
    isAndroid,
    isIOS,
    install,
  } = usePWAInstall();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const t = UI_STRINGS[lang];
  const ex = getAppExtraStrings(lang);
  const dir = getDir(lang);

  const showAndroidPwaUpgrade = isPwaStandalone && isAndroid;

  if (isNativeApk || (isInstalled && !showAndroidPwaUpgrade) || isDismissed) {
    return null;
  }

  const handleAPKDownload = () => {
    recordApkDownloadClick();
    if (onNotify) {
      onNotify(t.bannerApkDownloading);
    }
  };

  const handlePWAInstall = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        recordPwaInstalledEvent();
      }
    } else if (isIOS) {
      setShowHelpModal(true);
    } else {
      setShowHelpModal(true);
    }
  };

  return (
    <>
      <div
        className={`w-full px-3 py-2 border-b text-xs font-lalezar transition-all ${
          showAndroidPwaUpgrade
            ? isDark
              ? 'bg-gradient-to-l from-[#03150c] via-[#0c2317] to-[#09150f] border-[#F5B942] text-[#f0faf4]'
              : 'bg-gradient-to-l from-[#f0faf4] via-[#e2f2e9] to-white border-[#C49A45] text-[#064326]'
            : isDark
              ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#f0faf4]'
              : 'bg-[#f0faf4] border-[#C49A45]/30 text-[#064326]'
        }`}
        dir={dir}
      >
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
              alt={t.appName}
              className="w-7 h-7 rounded-xl shadow-xs object-cover shrink-0 border border-[#F5B942]/60"
            />
            {showAndroidPwaUpgrade ? (
              <div className="min-w-0 leading-snug">
                <p className="font-bold text-xs text-[#064326] dark:text-[#F5B942] truncate">
                  {ex.bannerUpgradeTitle}
                </p>
                <p className="text-[11px] opacity-90 truncate">
                  {ex.bannerUpgradeSub}
                </p>
              </div>
            ) : (
              <span className="truncate text-xs font-bold">
                {t.bannerInstallPrompt}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isInstallable && !showAndroidPwaUpgrade && (
              <button
                onClick={handlePWAInstall}
                className="inline-flex px-3 py-1.5 bg-[#064326] hover:bg-[#095c34] text-white font-bold rounded-lg shadow-xs border border-[#F5B942]/75 items-center gap-1 active:scale-95 transition-all text-xs whitespace-nowrap cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#F5B942]" />
                <span>{t.bannerWebApp}</span>
              </button>
            )}

            {/* Direct Archive.org APK Download Link */}
            <a
              href={OFFICIAL_APK_URL}
              download="Khanqah-Darul-Falah.apk"
              onClick={handleAPKDownload}
              className={`px-2.5 py-1.5 font-extrabold rounded-lg shadow-xs flex items-center gap-1 active:scale-95 transition-all text-xs whitespace-nowrap ${
                showAndroidPwaUpgrade || isInstallable
                  ? 'bg-gradient-to-r from-[#F5B942] to-[#F4A944] hover:brightness-105 text-[#09150f]'
                  : 'bg-[#064326] hover:bg-[#095c34] text-white border border-[#F5B942]/65'
              }`}
            >
              <Download
                className={`w-3.5 h-3.5 ${
                  showAndroidPwaUpgrade || isInstallable ? 'text-[#09150f]' : 'text-[#F5B942]'
                }`}
              />
              <span>{showAndroidPwaUpgrade ? ex.bannerUpgradeBtn : t.bannerInstallApk}</span>
            </a>

            <button
              onClick={() => setIsDismissed(true)}
              className="p-1.5 rounded-md opacity-60 hover:opacity-100 hover:bg-black/10 transition-colors cursor-pointer"
              title={t.closeBtn}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Guided Install Instructions Modal */}
      {showHelpModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          dir={dir}
        >
          <div
            className={`w-full max-w-sm rounded-2xl border-2 border-[#F5B942] shadow-2xl p-5 space-y-3.5 ${
              dir === 'ltr' ? 'text-left' : 'text-right'
            } ${
              isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#C49A45]/35 pb-2">
              <div className="flex items-center gap-2">
                <img
                  src={`${import.meta.env.BASE_URL}kdf-logo-v4.webp?v=6`}
                  alt={t.appName}
                  className="w-8 h-8 rounded-xl shadow-xs object-cover"
                />
                <h3 className="font-bold font-lalezar text-base text-[#064326] dark:text-[#F5B942]">
                  {t.bannerModalTitle}
                </h3>
              </div>
              <button
                onClick={() => setShowHelpModal(false)}
                className="p-1 rounded-lg hover:bg-black/10 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#F5B942]/10 border border-[#C49A45]/35 flex items-start gap-2">
                <span className="font-bold text-[#064326] dark:text-[#F5B942] shrink-0">1.</span>
                <span>{t.bannerStep1Text}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F4A944]/10 border border-[#F5B942]/35 flex items-start gap-2">
                <span className="font-bold text-[#C49A45] shrink-0">2.</span>
                <span>
                  {t.bannerStep2Text}{' '}
                  <Share className="w-3 h-3 inline text-[#F5B942] mx-0.5" />
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-[#F5B942]/12 border border-[#F5B942]/40 flex items-start gap-2 text-[#064326] dark:text-[#F5B942]">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{t.bannerStep3Text}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={OFFICIAL_APK_URL}
                download="Khanqah-Darul-Falah.apk"
                onClick={handleAPKDownload}
                className="flex-1 py-2 bg-[#064326] hover:bg-[#095c34] text-white border border-[#F5B942]/70 font-lalezar text-xs rounded-xl shadow-md text-center font-bold"
              >
                {t.bannerDownloadApkBtn}
              </a>
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-2 bg-[#F5B942] text-[#09150f] font-lalezar text-xs rounded-xl font-extrabold cursor-pointer"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
