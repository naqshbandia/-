/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Headphones,
  BookOpen,
  Clock,
  BellOff,
  ShieldCheck,
  WifiOff,
  Globe,
  Search,
  Bell,
  Sparkles,
} from 'lucide-react';
import { BaseModal } from './Modals';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  pickLocalizedText,
} from '../data/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isDark?: boolean;
  lang?: AppLanguage;
}

export const AppFeaturesModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isDark = true,
  lang = DEFAULT_LANGUAGE,
}) => {
  const features = [
    {
      icon: Headphones,
      titleUr: 'اصلاحی بیانات اور آڈیو لائبریری',
      titleEn: 'Islahi Bayanat & Audio Library',
      descUr: 'شیخ صاحب کے تمام ہفتہ وار بیانات، دروسِ قرآن اور مجالسِ ذکر کی فوری اسٹریمنگ اور 1-کلک MP3 ڈاؤنلوڈ۔',
      descEn: 'Stream all weekly Bayanat, Dars-e-Quran, and spiritual gatherings with 1-click MP3 download.',
    },
    {
      icon: BookOpen,
      titleUr: 'اسلامی اردو کتب لائبریری',
      titleEn: 'Islamic Urdu Books Library',
      descUr: 'ایپ کے اندر ہی کتابیں پڑھنے (PDF ریڈر) اور آف لائن محفوظ کرنے کی سہولت۔',
      descEn: 'Read Islamic books directly inside the app with PDF viewing and download support.',
    },
    {
      icon: Clock,
      titleUr: 'دائمی اوقاتِ نماز اور جماعت شیڈول',
      titleEn: 'Permanent Prayer & Jamaat Timetable',
      descUr: 'بنوں و مضافات کا مکمل 12 ماہ کا دائمی نقشہ اور دنیا بھر کے شہروں کے درست اوقاتِ نماز۔',
      descEn: 'Complete 12-month permanent Bannu timetable plus accurate GPS prayer times worldwide.',
    },
    {
      icon: BellOff,
      titleUr: 'مسجد آٹو سائلنٹ سسٹم',
      titleEn: 'Automatic Masjid Silent Mode',
      descUr: 'نماز کے اوقات میں موبائل خودکار طور پر سائلنٹ ہو کر نماز کے بعد واپس نارمل ہو جاتا ہے۔',
      descEn: 'Automatically silences your phone during prayer times and restores ringer afterwards.',
    },
    {
      icon: ShieldCheck,
      titleUr: 'سیف موبائل (حفاظتی فیچر)',
      titleEn: 'Safe Mobile Protection',
      descUr: 'خاندان اور بچوں کے محفوظ و بامقصد موبائل استعمال کے لیے خصوصی رہنمائی اور حفاظتی ٹولز۔',
      descEn: 'Smart protection and guidance tools for safe, distraction-free mobile usage.',
    },
    {
      icon: WifiOff,
      titleUr: 'مکمل آف لائن موڈ',
      titleEn: 'Smart Offline Mode',
      descUr: 'انٹرنیٹ نہ ہونے پر بھی اوقاتِ نماز، محفوظ شدہ بیانات، کتب اور اعلانات تک فوری رسائی۔',
      descEn: 'Access prayer times, saved Bayanat, books, and cached updates even without internet.',
    },
    {
      icon: Globe,
      titleUr: '14 عالمی و علاقائی زبانیں',
      titleEn: '14 Global & Regional Languages',
      descUr: 'اردو، پشتو، انگلش، عربی اور فارسی سمیت 14 زبانوں میں مکمل ترجمہ اور درست سمت (RTL/LTR)۔',
      descEn: 'Full localized interface across 14 languages including Urdu, Pashto, English, and Arabic.',
    },
    {
      icon: Search,
      titleUr: 'اسمارٹ یونیفائیڈ سرچ اور لائیو اعلانات',
      titleEn: 'Smart Search & Live Announcements',
      descUr: 'ایک کلک میں تمام بیانات، کتب اور اعلانات تلاش کریں اور خانقاہ کی تازہ ترین خبروں سے باخبر رہیں۔',
      descEn: 'Search across all Bayanat, books, and announcements instantly with live Khanqah updates.',
    },
  ];

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={pickLocalizedText(lang, 'ایپ کی خصوصیات', 'App Features')}
      isDark={isDark}
      lang={lang}
    >
      <div className="space-y-3">
        <div
          className={`p-3 rounded-2xl border flex items-center gap-2.5 text-xs font-bold ${
            isDark
              ? 'bg-[#0c2317] border-[#C49A45]/45 text-[#F5B942]'
              : 'bg-[#ecfdf5] border-[#C49A45]/40 text-[#064326]'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#F5B942] shrink-0" />
          <span>
            {pickLocalizedText(
              lang,
              'خانقاہ دارالفلاح ایپ کی تمام جدید اور دینی خصوصیات ایک نظر میں:',
              'Explore all spiritual and smart features built into Khanqah Darul Falah App:'
            )}
          </span>
        </div>

        <div className="space-y-2">
          {features.map((feat, idx) => {
            const IconComp = feat.icon;
            return (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex items-start gap-3 ${
                  isDark
                    ? 'bg-[#0c2317]/80 border-[#C49A45]/30'
                    : 'bg-white border-[#C49A45]/25'
                }`}
              >
                <span className="w-9 h-9 rounded-xl bg-[#064326] text-[#F5B942] border border-[#C49A45]/50 flex items-center justify-center shrink-0 mt-0.5">
                  <IconComp className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h4 className="text-xs sm:text-sm font-extrabold text-[#064326] dark:text-[#F5B942]">
                    {pickLocalizedText(lang, feat.titleUr, feat.titleEn)}
                  </h4>
                  <p className="text-[11.5px] leading-relaxed opacity-85 font-sans">
                    {pickLocalizedText(lang, feat.descUr, feat.descEn)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] opacity-75">
          <Bell className="w-3.5 h-3.5 text-[#F5B942]" />
          <span>
            {pickLocalizedText(
              lang,
              'تیار کردہ: ابو حماد گرافکس (Abu-Hamad Grfx)',
              'Developed by: Abu-Hamad Grfx'
            )}
          </span>
        </div>
      </div>
    </BaseModal>
  );
};
