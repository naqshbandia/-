import React, { useMemo, useState } from 'react';
import {
  Code2,
  Copy,
  Check,
  Download,
  ExternalLink,
  X,
  FileCode,
  Sparkles,
} from 'lucide-react';
import { BayanItem } from '../data/bayanatData';
import { BookItem, NewsPosterItem } from '../utils/archiveService';
import { BLOGGER_HOME_URL } from '../data/appConfig';
import {
  generateBloggerStandaloneHtml,
  wrapHtmlForBloggerXmlTheme,
} from '../utils/bloggerTemplateExporter';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getDir,
  getAppExtraStrings,
} from '../data/translations';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  isDark: boolean;
  lang?: AppLanguage;
  bayanat: BayanItem[];
  books: BookItem[];
  posters: NewsPosterItem[];
  tickerMessage?: string;
  onNotify?: (msg: string) => void;
}

export const BloggerTemplateModal: React.FC<Props> = ({
  isOpen,
  onClose,
  isDark,
  lang = DEFAULT_LANGUAGE,
  bayanat,
  books,
  posters,
  tickerMessage,
  onNotify,
}) => {
  const dir = getDir(lang);
  const ex = getAppExtraStrings(lang);
  const [activeTab, setActiveTab] = useState<'html' | 'xml'>('html');
  const [copied, setCopied] = useState(false);

  const standaloneHtml = useMemo(() => {
    if (!isOpen) return '';
    return generateBloggerStandaloneHtml({ bayanat, books, posters, tickerMessage });
  }, [isOpen, bayanat, books, posters, tickerMessage]);

  const xmlTheme = useMemo(() => {
    if (!isOpen || !standaloneHtml) return '';
    return wrapHtmlForBloggerXmlTheme(standaloneHtml);
  }, [isOpen, standaloneHtml]);

  if (!isOpen) return null;

  const currentCode = activeTab === 'html' ? standaloneHtml : xmlTheme;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      onNotify?.(ex.bloggerCopiedBtn);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = currentCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      onNotify?.(ex.bloggerCopiedBtn);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadFile = () => {
    const fileName =
      activeTab === 'html'
        ? 'khanqah-blogger-template.html'
        : 'khanqah-blogger-theme.xml';
    const mime = activeTab === 'html' ? 'text/html;charset=utf-8' : 'application/xml;charset=utf-8';
    const blob = new Blob([currentCode], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch {}
      URL.revokeObjectURL(url);
    }, 60000);
    onNotify?.(`${ex.dlCompletedMemory} ${fileName}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs"
      dir={dir}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border-2 border-[#F5B942] shadow-2xl overflow-hidden ${
          isDark ? 'bg-[#09150f] text-[#f0faf4]' : 'bg-[#f0faf4] text-[#064326]'
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-[#064326] via-[#03150c] to-[#09150f] text-white px-4 py-3.5 border-b border-[#F5B942]/45 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#F5B942]/20 border border-[#F5B942]/60 flex items-center justify-center shrink-0">
              <Code2 className="w-5 h-5 text-[#F5B942]" />
            </div>
            <div className="min-w-0">
              <h3 className="font-lalezar font-bold text-base sm:text-lg text-[#F5B942] truncate">
                {ex.bloggerModalTitle}
              </h3>
              <p className="text-[11px] text-[#f0faf4]/85 truncate">
                {ex.bloggerModalSub}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f0faf4] cursor-pointer shrink-0"
            aria-label={ex.dlPopupClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Format Switcher Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl p-1 bg-black/15 border border-[#C49A45]/35 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('html')}
                className={`px-3 py-1.5 rounded-lg text-xs font-lalezar font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === 'html'
                    ? 'bg-[#F5B942] text-[#09150f] shadow-xs'
                    : 'text-[#C49A45] hover:text-[#F5B942]'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>{ex.bloggerTabHtml}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('xml')}
                className={`px-3 py-1.5 rounded-lg text-xs font-lalezar font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === 'xml'
                    ? 'bg-[#F5B942] text-[#09150f] shadow-xs'
                    : 'text-[#C49A45] hover:text-[#F5B942]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{ex.bloggerTabXml}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#F5B942] to-[#F4A944] hover:brightness-105 text-[#09150f] font-lalezar text-xs font-extrabold flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? ex.bloggerCopiedBtn : ex.bloggerCopyBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadFile}
                className="px-3 py-2 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#F5B942]/70 font-lalezar text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#F5B942]" />
                <span>{activeTab === 'html' ? ex.bloggerDownloadHtmlBtn : ex.bloggerDownloadXmlBtn}</span>
              </button>
            </div>
          </div>

          {/* Code Viewer */}
          <div className="relative rounded-xl border border-[#C49A45]/50 bg-[#03150c] overflow-hidden">
            <textarea
              readOnly
              dir="ltr"
              value={currentCode}
              onClick={(e) => (e.target as HTMLTextAreaElement).select()}
              className="w-full h-56 sm:h-64 p-3 bg-transparent text-[#F5B942] font-mono text-[11px] leading-relaxed resize-none outline-none"
            />
          </div>

          {/* Instructions */}
          <div
            className={`rounded-xl p-3.5 border space-y-1.5 text-xs leading-relaxed ${
              isDark ? 'bg-[#0c2317] border-[#C49A45]/35' : 'bg-white border-[#C49A45]/35'
            }`}
          >
            <h4 className="font-lalezar font-bold text-sm text-[#F5B942]">
              {ex.bloggerStepsTitle}
            </h4>
            <p>{ex.bloggerStep1}</p>
            <p>{ex.bloggerStep2}</p>
            <p>{ex.bloggerStep3}</p>
            <p className="text-[#C49A45] dark:text-[#F5B942] font-bold">{ex.bloggerStep4}</p>
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-4 py-3 border-t flex items-center justify-between gap-2 shrink-0 ${
            isDark ? 'bg-[#03150c] border-[#C49A45]/35' : 'bg-[#e2f2e9] border-[#C49A45]/35'
          }`}
        >
          <a
            href={BLOGGER_HOME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-[#064326] hover:bg-[#095c34] text-white border border-[#C49A45]/50 font-lalezar text-xs font-bold flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#F5B942]" />
            <span>{ex.bloggerOpenSiteBtn}</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#F5B942] text-[#09150f] font-lalezar text-xs font-extrabold cursor-pointer"
          >
            {ex.dlPopupClose}
          </button>
        </div>
      </div>
    </div>
  );
};
