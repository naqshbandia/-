import { OFFICIAL_APK_URL } from '../data/appConfig';

export interface FolderHtmlPreset {
  slug: string;
  archiveId: string;
  title: string;
}

export const AUDIO_FOLDER_HTML_PRESETS: FolderHtmlPreset[] = [
  {
    slug: 'ramzan-ul-mubarak-masail',
    archiveId: '20260220_20260220_0620',
    title: 'رمضان المبارک کے اہم مسائل',
  },
  {
    slug: 'telawat-hamd-naat',
    archiveId: '20251018_20251018_0949',
    title: 'تلاوت، حمد و نعت شریف',
  },
  {
    slug: 'noor-e-nisbat',
    archiveId: 'noor-e-nisbat',
    title: 'نورِ نسبت (سلوک کے آسان طریقے)',
  },
  {
    slug: 'sulook-ila-allah',
    archiveId: '20250918_20250918_0142',
    title: 'سلوک الی اللہ',
  },
  {
    slug: 'haftawar-zikr-majalis',
    archiveId: '13-2024_202510',
    title: 'ہفتہ وار مجلسِ ذکر بیانات',
  },
  {
    slug: 'islahi-majalis',
    archiveId: '22-2017_202509',
    title: 'اصلاحی مجالس',
  },
  {
    slug: 'mehman-ulama-bayanat',
    archiveId: '2_20250901',
    title: 'خانقاہ دارالفلاح میں مہمان علماء کرام کے بیانات',
  },
  {
    slug: 'dars-e-quran-darulhuda',
    archiveId: '001_20251018',
    title: 'درسِ قرآن جامعہ عربیہ دارالہدیٰ میراخیل بنوں',
  },
  {
    slug: 'dars-e-quran-masjid-islamuddin',
    archiveId: '143_20251113',
    title: 'درسِ قرآن مسجد اسلام دین نہرغوڑہ',
  },
  {
    slug: 'dastar-e-fazilat-2026',
    archiveId: '20260205_20260205_1013',
    title: 'خانقاہ و مدرسہ دارالفلاح 2026 دوسرا جلسہ',
  },
  {
    slug: 'shukook-o-shubahat-izala',
    archiveId: 'wa-0112_202511',
    title: 'شکوک و شبہات کا ازالہ',
  },
  {
    slug: 'seerat-un-nabi-dars',
    archiveId: '1-2_20250901',
    title: 'سیرت النبی ﷺ درس نمبر 1-2',
  },
];

export function getFolderHtmlSlug(archiveId: string): string {
  const preset = AUDIO_FOLDER_HTML_PRESETS.find((p) => p.archiveId === archiveId);
  if (preset) return preset.slug;
  return archiveId.replace(/[^a-zA-Z0-9_-]+/g, '-').toLowerCase() || 'khanqah-folder';
}

function escapeHtmlAttr(val: string): string {
  return String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsString(val: string): string {
  return JSON.stringify(String(val || ''));
}

/**
 * Exact shared stylesheet from Ramzan ul Mubarak ki Aham Masail.html
 */
function getRamzanStyleCss(isEmbedded = false, isCombined = false): string {
  const bodyCss = isCombined
    ? `margin: 0;
            padding: 10px 6px 24px 6px;
            background: transparent;`
    : `margin: 0;
            padding: 0;
            background: transparent;`;

  const categoryBoxCss = isEmbedded
    ? `max-width: 100%;
            width: 100%;
            margin: 0 auto;`
    : isCombined
    ? `max-width: 340px;
            width: 100%;
            margin: 0 auto 24px auto;`
    : `max-width: 340px;
            width: 100%;
            margin: 0 auto;`;

  return `
        body {
            ${bodyCss}
        }

        .category-box {
            background: transparent;
            overflow: visible;
            font-family: 'Noto Sans Arabic', 'Tajawal', 'DM Sans', 'Segoe UI', Tahoma, sans-serif;
            ${categoryBoxCss}
            direction: rtl;
        }

        /* سرچ بار */
        .search-container {
            margin-bottom: 10px;
            position: relative;
            display: flex;
            align-items: center;
        }

        .search-input {
            width: 100%;
            padding: 8px 34px 8px 12px;
            border: 1.5px solid #C49A45;
            border-radius: 25px;
            font-size: 12px;
            outline: none;
            text-align: right;
            background: #f0faf4;
            color: #064326;
            box-shadow: 0 2px 6px rgba(69, 48, 34, 0.12);
            transition: all 0.3s ease;
            box-sizing: border-box;
        }

        .search-input:focus {
            border-color: #F5B942;
            box-shadow: 0 0 8px rgba(245, 185, 66, 0.35);
            background: #ffffff;
        }

        .search-icon {
            position: absolute;
            right: 12px;
            font-size: 13px;
            color: #C49A45;
            pointer-events: none;
        }

        /* ہیڈر */
        .cat-header {
            background: linear-gradient(135deg, #09150f 0%, #064326 50%, #09150f 100%);
            color: #F5B942;
            padding: 10px 12px;
            display: flex;
            flex-direction: row-reverse;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 6px;
            font-weight: bold;
            border-bottom: 3px solid #F5B942;
            border-radius: 12px 12px 4px 4px;
            font-size: 12px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
        }

        .header-title-wrap {
            display: flex;
            align-items: center;
            gap: 6px;
            direction: rtl;
        }

        .cat-count {
            background: rgba(245, 185, 66, 0.16);
            border: 1px solid #F5B942;
            color: #f0faf4;
            font-size: 10px;
            padding: 1px 7px;
            border-radius: 12px;
            display: none;
            align-items: center;
            justify-content: center;
        }

        .download-all-btn {
            background: linear-gradient(135deg, #F5B942, #C49A45);
            color: #09150f;
            border: 1px solid rgba(255, 248, 236, 0.65);
            padding: 5px 10px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 10.5px;
            font-weight: bold;
            text-decoration: none;
            display: none;
            align-items: center;
            gap: 4px;
            box-shadow: 0 2px 5px rgba(0, 0, 0, 0.22);
            transition: transform 0.2s ease, filter 0.2s ease;
        }

        .download-all-btn:hover {
            filter: brightness(1.08);
            transform: scale(1.03);
        }

        /* آڈیو کارڈ */
        .audio-item {
            padding: 10px;
            margin-top: 8px;
            background: linear-gradient(180deg, #f0faf4 0%, #e2f2e9 100%);
            text-align: right;
            position: relative;
            border: 1.5px solid #C49A45;
            border-radius: 12px;
            box-shadow: 0 3px 8px rgba(69, 48, 34, 0.12);
            overflow: hidden;
            transition: transform 0.3s ease, box-shadow 0.3s ease, border-color 0.25s ease;
        }

        .audio-item:hover {
            border-color: #F5B942;
            box-shadow: 0 6px 14px rgba(196, 154, 69, 0.24);
        }

        .audio-item > * {
            position: relative;
            z-index: 2;
        }

        /* چلتے وقت گھومنے والی شاہی سنہری و براؤن چمکدار لکیر */
        .audio-item.is-playing {
            border-color: transparent;
            transform: translateY(-1px);
            box-shadow: 0 0 14px rgba(245, 185, 66, 0.72), 0 0 26px rgba(196, 154, 69, 0.45);
            animation: cardOuterGlow 1.6s ease-in-out infinite alternate;
        }

        .audio-item.is-playing::before {
            content: "";
            position: absolute;
            inset: -60%;
            background-color: #F5B942;
            background: conic-gradient(
                from 0deg,
                #064326,
                #F5B942,
                #F4A944,
                #f0faf4,
                #C49A45,
                #064326,
                #F5B942,
                #09150f
            );
            animation: rotateShineBorder 2.4s linear infinite;
            z-index: 0;
        }

        .audio-item.is-playing::after {
            content: "";
            position: absolute;
            inset: 3px;
            background: linear-gradient(180deg, #FFFFFF 0%, #f0faf4 100%);
            border-radius: 9.5px;
            z-index: 1;
            box-shadow:
                inset 8px 0 16px -6px rgba(245, 185, 66, 0.85),
                inset -8px 0 16px -6px rgba(244, 169, 68, 0.75);
            animation: sideShimmer 1.4s ease-in-out infinite alternate;
        }

        @keyframes rotateShineBorder {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }

        @keyframes cardOuterGlow {
            0% {
                box-shadow: 0 0 10px rgba(245, 185, 66, 0.55), 0 0 18px rgba(196, 154, 69, 0.35);
            }
            100% {
                box-shadow: 0 0 18px rgba(245, 185, 66, 0.95), 0 0 32px rgba(244, 169, 68, 0.65);
            }
        }

        @keyframes sideShimmer {
            0% {
                box-shadow:
                    inset 6px 0 12px -5px rgba(245, 185, 66, 0.55),
                    inset -6px 0 12px -5px rgba(196, 154, 69, 0.45);
            }
            100% {
                box-shadow:
                    inset 12px 0 20px -4px rgba(245, 185, 66, 0.95),
                    inset -12px 0 20px -4px rgba(244, 169, 68, 0.85);
            }
        }

        .title-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
        }

        .title-left {
            display: flex;
            align-items: center;
            flex: 1;
        }

        .bayan-num {
            background: linear-gradient(135deg, #F5B942, #C49A45);
            color: #09150f;
            min-width: 22px;
            height: 22px;
            padding: 0 4px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            font-size: 10.5px;
            font-weight: bold;
            margin-left: 7px;
            border: 1.5px solid #064326;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
            flex-shrink: 0;
            box-sizing: border-box;
        }

        .audio-title {
            font-size: 12.5px;
            font-weight: bold;
            color: #064326;
            line-height: 1.45;
        }

        .new-label {
            background: linear-gradient(90deg, #ff0000, #d40000);
            color: white;
            font-size: 9px;
            padding: 1px 5px;
            border-radius: 4px;
            margin-left: 5px;
            font-weight: bold;
            animation: blinker 1s linear infinite;
            display: inline-block;
            vertical-align: middle;
        }

        @keyframes blinker { 50% { opacity: 0.2; } }

        .playing-badge {
            display: none;
            align-items: flex-end;
            gap: 2px;
            height: 14px;
            padding: 2px 5px;
            background: #064326;
            border-radius: 6px;
            border: 1px solid #F5B942;
            flex-shrink: 0;
        }

        .audio-item.is-playing .playing-badge {
            display: inline-flex;
        }

        .eq-bar {
            width: 2.5px;
            background: #F5B942;
            border-radius: 2px;
            animation: eqBounce 0.6s ease-in-out infinite alternate;
        }
        .eq-bar:nth-child(2) { animation-delay: 0.2s; }
        .eq-bar:nth-child(3) { animation-delay: 0.4s; }

        @keyframes eqBounce {
            0% { height: 3px; }
            100% { height: 11px; }
        }

        .player-bg {
            background: linear-gradient(90deg, #064326, #F5B942, #064326);
            background-size: 200% 100%;
            padding: 2.5px;
            border-radius: 9px;
            margin-top: 7px;
            border: 1px solid #f0faf4;
            position: relative;
            z-index: 2;
            direction: ltr;
            box-shadow: 0 2px 5px rgba(0, 0, 0, 0.14);
        }

        .audio-item.is-playing .player-bg {
            background: linear-gradient(90deg, #064326, #F5B942, #F4A944, #f0faf4, #064326);
            background-size: 300% 100%;
            animation: playerShine 2s linear infinite;
            box-shadow: 0 0 10px rgba(245, 185, 66, 0.85);
        }

        @keyframes playerShine {
            0% { background-position: 0% 50%; }
            100% { background-position: 300% 50%; }
        }

        audio {
            width: 100%;
            height: 32px;
            display: block;
            border-radius: 7px;
        }

        .spinner {
            position: absolute;
            top: 50%;
            left: 9%;
            transform: translate(-50%, -50%);
            width: 20px;
            height: 20px;
            border: 2.5px solid rgba(255, 255, 255, 0.35);
            border-radius: 50%;
            border-top-color: #F5B942;
            animation: spin 0.9s linear infinite;
            display: none;
            z-index: 10;
            pointer-events: none;
        }

        @keyframes spin {
            to { transform: translate(-50%, -50%) rotate(360deg); }
        }

        /* بٹن رو: ڈاؤن لوڈ، واٹس ایپ اور کمنٹ */
        .action-row {
            display: flex;
            gap: 6px;
            margin-top: 7px;
        }

        .action-btn {
            flex: 1;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 6px 8px;
            border-radius: 8px;
            font-size: 11px;
            font-weight: bold;
            cursor: pointer;
            text-decoration: none;
            border: none;
            position: relative;
            overflow: hidden;
            transition: transform 0.2s ease, filter 0.2s ease;
            font-family: inherit;
        }

        .action-btn:hover {
            filter: brightness(1.07);
            transform: translateY(-1px);
        }

        .dl-btn {
            background: linear-gradient(135deg, #09150f, #064326);
            color: #f0faf4;
            border: 1px solid #F5B942;
            box-shadow: 0 2px 5px rgba(69, 48, 34, 0.24);
        }

        .dl-progress {
            position: absolute;
            top: 0;
            right: 0;
            bottom: 0;
            width: 0%;
            background: linear-gradient(90deg, rgba(245, 185, 66, 0.45), rgba(244, 169, 68, 0.78));
            transition: width 0.15s linear;
            z-index: 0;
        }

        .dl-text {
            position: relative;
            z-index: 1;
            display: inline-flex;
            align-items: center;
            gap: 4px;
        }

        .wa-btn {
            background: linear-gradient(135deg, #25d366, #128c7e);
            color: #ffffff;
            border: 1px solid #0e6f63;
            box-shadow: 0 2px 5px rgba(18, 140, 126, 0.22);
        }

        .cmt-btn {
            background: linear-gradient(135deg, #F5B942, #C49A45);
            color: #09150f;
            border: 1px solid #f0faf4;
            box-shadow: 0 2px 5px rgba(196, 154, 69, 0.28);
        }

        .meta-row {
            display: flex;
            justify-content: space-between;
            font-size: 9.5px;
            color: #064326;
            margin-top: 6px;
            padding: 0 4px;
            direction: ltr;
            align-items: center;
        }

        .maqam-text {
            color: #8c2d19;
            font-weight: bold;
            font-size: 10px;
            direction: rtl;
        }

        /* پیجینیشن بار (Next / Back) */
        .pagination-bar {
            display: none;
            align-items: center;
            justify-content: space-between;
            gap: 6px;
            margin-top: 10px;
            padding: 8px 10px;
            background: linear-gradient(135deg, #09150f 0%, #064326 100%);
            border: 1.5px solid #F5B942;
            border-radius: 12px;
            box-shadow: 0 3px 8px rgba(0, 0, 0, 0.22);
        }

        .page-btn {
            background: linear-gradient(135deg, #F5B942, #C49A45);
            color: #09150f;
            border: 1px solid rgba(255, 248, 236, 0.55);
            padding: 6px 15px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: bold;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 4px;
            transition: transform 0.2s ease, opacity 0.2s ease, filter 0.2s ease;
            font-family: inherit;
        }

        .page-btn:hover:not(:disabled) {
            transform: scale(1.04);
            filter: brightness(1.08);
        }

        .page-btn:disabled {
            opacity: 0.42;
            cursor: not-allowed;
            filter: grayscale(40%);
        }

        .page-info {
            color: #f0faf4;
            font-size: 11px;
            font-weight: bold;
            text-align: center;
            direction: ltr;
        }

        .empty-msg {
            text-align: center;
            padding: 18px 10px;
            color: #064326;
            font-size: 12px;
            background: #f0faf4;
            border: 1px dashed #C49A45;
            border-radius: 10px;
            margin-top: 6px;
        }
`;
}

/**
 * Generates an exact copy of the user's .category-box widget block (Ramzan ul Mubarak ki Aham Masail.html)
 * that can be embedded in the app or exported as standalone / combined HTML files.
 */
export interface FallbackFolderTrack {
  name: string;
  title?: string;
  size?: string;
  mtime?: string;
}

export function generateCategoryBoxBlockHtml(config: {
  archiveId: string;
  title: string;
  itemsPerPage?: number;
  defaultMaqam?: string;
  includeFolderNameInFile?: boolean;
  embedId?: string;
  fallbackTracks?: FallbackFolderTrack[];
}): string {
  const jsArchiveId = escapeJsString(config.archiveId);
  const jsTitle = escapeJsString(config.title);
  const itemsPerPage = config.itemsPerPage ?? 6;
  const jsMaqam = escapeJsString(config.defaultMaqam || 'پاکستان');
  const includeFolderName = config.includeFolderNameInFile ?? true;
  const jsEmbedId = escapeJsString(config.embedId || '');
  const jsFallbackTracks = JSON.stringify(config.fallbackTracks || []).replace(/<\/script>/gi, '<\\/script>');

  return `    <div class="category-box">

        <!-- سرچ بار -->
        <div class="search-container">
            <span class="search-icon">🔍</span>
            <input type="text" class="search-input" placeholder="بیان یا نعت تلاش کریں...">
        </div>

        <!-- ہیڈر -->
        <div class="cat-header">
            <div class="header-title-wrap">
                <span class="cat-title">LOADING...</span>
                <span class="cat-count">0</span>
            </div>
            <a href="#" class="download-all-btn" title="پورا فولڈر ZIP فائل میں ڈاؤن لوڈ کریں">⬇️ Download All</a>
        </div>

        <!-- آڈیو فہرست -->
        <div class="bayan-list-container">
            <div class="empty-msg">لوڈنگ ہو رہی ہے...</div>
        </div>

        <!-- پیجینیشن (Next / Back) -->
        <div class="pagination-bar">
            <button type="button" class="page-btn prev-btn">→ Back</button>
            <span class="page-info">Page 1 / 1</span>
            <button type="button" class="page-btn next-btn">Next ←</button>
        </div>

        <script>
            (function () {
                // ==========================================================
                // صرف یہاں تبدیلیاں کریں
                // ==========================================================
                const CONFIG = {
                    archiveID: ${jsArchiveId}, // آرکائیو فولڈر ID
                    title: ${jsTitle},              // باکس کا عنوان
                    itemsPerPage: ${itemsPerPage},                                // ایک صفحے پر کتنے بیانات دکھائیں
                    defaultMaqam: ${jsMaqam},                         // اگر نام میں [مقام] نہ ہو
                    includeFolderNameInFile: ${includeFolderName}                    // ڈاؤن لوڈ فائل کے نام میں فولڈر کا نام شامل ہو؟
                };
                // ==========================================================

                const EMBED_ID = ${jsEmbedId};
                const FALLBACK_TRACKS = ${jsFallbackTracks};
                const root = document.currentScript.closest('.category-box');
                const titleEl = root.querySelector('.cat-title');
                const countEl = root.querySelector('.cat-count');
                const downloadAllBtn = root.querySelector('.download-all-btn');
                const searchInput = root.querySelector('.search-input');
                const listContainer = root.querySelector('.bayan-list-container');
                const paginationBar = root.querySelector('.pagination-bar');
                const prevBtn = root.querySelector('.prev-btn');
                const nextBtn = root.querySelector('.next-btn');
                const pageInfo = root.querySelector('.page-info');

                titleEl.textContent = CONFIG.title;

                let bayanFiles = [];
                let filteredFiles = [];
                let currentPage = 1;
                const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

                function notifyParentHeight() {
                    if (!EMBED_ID || window.parent === window) return;
                    try {
                        const h = Math.max(root.scrollHeight, document.body.scrollHeight, document.documentElement.scrollHeight);
                        window.parent.postMessage({ type: 'kdf-iframe-height', id: EMBED_ID, height: h + 8 }, '*');
                    } catch (e) {}
                }

                if (EMBED_ID && window.parent !== window) {
                    try {
                        const ro = new ResizeObserver(notifyParentHeight);
                        ro.observe(root);
                    } catch (e) {}
                    window.addEventListener('message', function (ev) {
                        const d = ev.data;
                        if (!d || typeof d !== 'object') return;
                        if (d.type === 'kdf-pause-all' && d.exceptId !== EMBED_ID) {
                            root.querySelectorAll('.q-player').forEach(function (p) {
                                if (!p.paused) p.pause();
                            });
                            root.querySelectorAll('.audio-item').forEach(function (el) {
                                el.classList.remove('is-playing');
                            });
                        } else if (d.type === 'kdf-search' && typeof d.query === 'string') {
                            searchInput.value = d.query;
                            const query = d.query.trim().toLowerCase();
                            filteredFiles = bayanFiles.filter(function (f) {
                                return (f.title || f.name).toLowerCase().includes(query);
                            });
                            currentPage = 1;
                            updateView();
                        }
                    });
                }

                function escapeHTML(str) {
                    return String(str)
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;")
                        .replace(/"/g, "&quot;")
                        .replace(/'/g, "&#39;");
                }

                async function loadList() {
                    try {
                        const res = await fetch(\`https://archive.org/metadata/\${encodeURIComponent(CONFIG.archiveID)}\`);
                        if (!res.ok) throw new Error("Network error");
                        const data = await res.json();

                        if (data && Array.isArray(data.files)) {
                            bayanFiles = data.files.filter(f => {
                                const n = (f.name || '').toLowerCase();
                                return n.endsWith('.mp3') && !n.endsWith('_64kb.mp3');
                            });
                            bayanFiles.sort((a, b) => (Number(b.mtime) || 0) - (Number(a.mtime) || 0));
                            filteredFiles = [...bayanFiles];

                            countEl.textContent = bayanFiles.length;
                            countEl.style.display = 'inline-flex';

                            if (bayanFiles.length > 0) {
                                const mp3Formats = [...new Set(bayanFiles.map(f => f.format).filter(Boolean))];
                                const formatPart = mp3Formats.length > 0
                                    ? \`formats=\${encodeURIComponent(mp3Formats.join(','))}&\`
                                    : '';
                                const safeZipName = (CONFIG.title || CONFIG.archiveID).replace(/[\\\\/:*?"<>|]+/g, '-').trim() + '.zip';
                                const fullZipUrl = \`https://archive.org/compress/\${encodeURIComponent(CONFIG.archiveID)}/\${formatPart}file=/\${encodeURIComponent(safeZipName)}\`;
                                downloadAllBtn.href = fullZipUrl;
                                downloadAllBtn.setAttribute('download', safeZipName);
                                downloadAllBtn.style.display = 'inline-flex';
                            }

                            currentPage = 1;
                            updateView();
                        } else {
                            listContainer.innerHTML = \`<div class="empty-msg">اس فولڈر میں کوئی آڈیو فائل موجود نہیں ہے۔</div>\`;
                            paginationBar.style.display = 'none';
                            notifyParentHeight();
                        }
                    } catch (e) {
                        if (Array.isArray(FALLBACK_TRACKS) && FALLBACK_TRACKS.length > 0) {
                            bayanFiles = [...FALLBACK_TRACKS];
                            bayanFiles.sort((a, b) => (Number(b.mtime) || 0) - (Number(a.mtime) || 0));
                            filteredFiles = [...bayanFiles];
                            countEl.textContent = bayanFiles.length;
                            countEl.style.display = 'inline-flex';
                            currentPage = 1;
                            updateView();
                        } else {
                            listContainer.innerHTML = \`<div class="empty-msg">آف لائن موڈ — تازہ بیانات دیکھنے کے لیے انٹرنیٹ آن کر کے ریفریش کریں۔</div>\`;
                            paginationBar.style.display = 'none';
                            notifyParentHeight();
                        }
                    }
                }

                downloadAllBtn.addEventListener('click', () => {
                    const origText = downloadAllBtn.textContent;
                    downloadAllBtn.textContent = "⏳ ZIP تیار ہو رہا ہے...";
                    setTimeout(() => {
                        downloadAllBtn.textContent = origText;
                    }, 4000);
                });

                function updateView() {
                    const totalItems = filteredFiles.length;
                    const totalPages = Math.max(1, Math.ceil(totalItems / CONFIG.itemsPerPage));

                    if (currentPage > totalPages) currentPage = totalPages;
                    if (currentPage < 1) currentPage = 1;

                    if (totalPages <= 1) {
                        paginationBar.style.display = 'none';
                    } else {
                        paginationBar.style.display = 'flex';
                        pageInfo.textContent = \`Page \${currentPage} / \${totalPages}\`;
                        prevBtn.disabled = (currentPage === 1);
                        nextBtn.disabled = (currentPage === totalPages);
                    }

                    const startIndex = (currentPage - 1) * CONFIG.itemsPerPage;
                    const pageFiles = filteredFiles.slice(startIndex, startIndex + CONFIG.itemsPerPage);
                    render(pageFiles, startIndex);
                    notifyParentHeight();
                }

                // براہِ راست فائل ڈاؤن لوڈ (بغیر کسی نئے ٹیب میں کھلے)
                function startDirectDownload(btn, url, fileName) {
                    if (btn.dataset.downloading === "true") return;
                    btn.dataset.downloading = "true";

                    const labelEl = btn.querySelector('.dl-text');
                    const progressFill = btn.querySelector('.dl-progress');
                    const originalHTML = labelEl.innerHTML;

                    labelEl.textContent = "⏳ شروع ہو رہا ہے...";
                    progressFill.style.width = "0%";

                    if (window.Android && typeof window.Android.downloadRemoteFileToDownloads === "function") {
                        try {
                            const queued = window.Android.downloadRemoteFileToDownloads(url, fileName, "audio/mpeg", fileName);
                            if (queued) {
                                labelEl.textContent = "✅ ڈاؤنلوڈ شروع!";
                                progressFill.style.width = "100%";
                                setTimeout(() => {
                                    labelEl.innerHTML = originalHTML;
                                    progressFill.style.width = "0%";
                                    btn.dataset.downloading = "false";
                                }, 2500);
                                return;
                            }
                        } catch {}
                    }

                    const xhr = new XMLHttpRequest();
                    xhr.open("GET", url, true);
                    xhr.responseType = "blob";

                    xhr.onprogress = function (event) {
                        if (event.lengthComputable && event.total > 0) {
                            const percent = Math.round((event.loaded / event.total) * 100);
                            labelEl.textContent = \`⏳ \${percent}% ڈاؤنلوڈ...\`;
                            progressFill.style.width = percent + "%";
                        } else {
                            const mb = (event.loaded / (1024 * 1024)).toFixed(1);
                            labelEl.textContent = \`⏳ \${mb} MB...\`;
                        }
                    };

                    xhr.onload = function () {
                        if (xhr.status >= 200 && xhr.status < 300) {
                            const blob = xhr.response;
                            const blobUrl = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.style.display = "none";
                            a.href = blobUrl;
                            a.download = fileName;
                            document.body.appendChild(a);
                            a.click();
                            setTimeout(() => {
                                try { document.body.removeChild(a); } catch {}
                                URL.revokeObjectURL(blobUrl);
                            }, 60000);

                            progressFill.style.width = "100%";
                            labelEl.textContent = "✅ ڈاؤنلوڈ مکمل!";
                            setTimeout(() => {
                                labelEl.innerHTML = originalHTML;
                                progressFill.style.width = "0%";
                                btn.dataset.downloading = "false";
                            }, 3000);
                        } else {
                            fallbackDownload();
                        }
                    };

                    xhr.onerror = function () {
                        fallbackDownload();
                    };

                    function fallbackDownload() {
                        const a = document.createElement("a");
                        a.href = url;
                        a.setAttribute("download", fileName);
                        a.target = "_blank";
                        a.rel = "noopener noreferrer";
                        a.style.display = "none";
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);

                        labelEl.textContent = "⬇️ ڈاؤنلوڈ...";
                        progressFill.style.width = "0%";
                        setTimeout(() => {
                            labelEl.innerHTML = originalHTML;
                            btn.dataset.downloading = "false";
                        }, 2500);
                    }

                    xhr.send();
                }

                function render(files, startIndex) {
                    if (!files.length) {
                        listContainer.innerHTML = \`<div class="empty-msg">کوئی آڈیو نہیں ملی۔</div>\`;
                        return;
                    }

                    let html = '';
                    const pageUrl = (window.location.href && window.location.href.startsWith('http')) ? window.location.href : '';
                    const safeFolderPrefix = CONFIG.title.replace(/[\\\\/:*?"<>|]/g, '').trim();

                    files.forEach((file, index) => {
                        const safePath = file.name.split('/').map(encodeURIComponent).join('/');
                        const url = \`https://archive.org/download/\${encodeURIComponent(CONFIG.archiveID)}/\${safePath}\`;
                        const size = file.size ? (Number(file.size) / (1024 * 1024)).toFixed(1) + " MB" : "---";
                        const date = file.mtime ? new Date(parseInt(file.mtime, 10) * 1000).toLocaleDateString("en-GB") : "Recent";

                        let rawTitle = file.title || file.name.split('/').pop().replace(/\\.mp3$/i, '');

                        let maqam = CONFIG.defaultMaqam;
                        const match = rawTitle.match(/\\[(.*?)\\]/);
                        if (match) {
                            maqam = match[1];
                            rawTitle = rawTitle.replace(match[0], '').trim();
                        }

                        const cleanTrackName = rawTitle ? rawTitle.replace(/[\\\\/:*?"<>|]/g, '').trim() : 'audio';
                        const cleanFileName = (CONFIG.includeFolderNameInFile && safeFolderPrefix)
                            ? \`\${safeFolderPrefix} - \${cleanTrackName}.mp3\`
                            : \`\${cleanTrackName}.mp3\`;

                        const mtimeMs = (parseInt(file.mtime || '0', 10) || 0) * 1000;
                        const isWithin7Days = mtimeMs > 0 && (Date.now() - mtimeMs) >= -86400000 && (Date.now() - mtimeMs) <= SEVEN_DAYS_MS;
                        const isNew = isWithin7Days ? '<span class="new-label">NEW</span> ' : '';

                        let waText = \`🎙️ *\${rawTitle}*\\n📂 فولڈر: \${CONFIG.title}\\n📍 مقام: \${maqam}\\n\\n🎧 آڈیو سنیں یا ڈاؤن لوڈ کریں:\\n\${url}\`;
                        if (pageUrl) {
                            waText += \`\\n\\n🌐 ویب پیج:\\n\${pageUrl}\`;
                        }
                        waText += \`\\n\\n📲 *خانقاہ دارالفلاح آفیشل ایپ ڈاؤنلوڈ لنک:*\\n${OFFICIAL_APK_URL}\`;
                        const waLink = \`https://api.whatsapp.com/send?text=\${encodeURIComponent(waText)}\`;

                        const commentItemKey = \`\${CONFIG.archiveID}__\${file.name}\`;
                        const commentBtnHtml = (EMBED_ID && window.parent !== window)
                            ? \`<button type="button" class="action-btn cmt-btn" data-comment-id="\${escapeHTML(commentItemKey)}" data-comment-title="\${escapeHTML(rawTitle)}">💬 کمنٹ</button>\`
                            : '';

                        html += \`
                            <div class="audio-item">
                                <div class="title-row">
                                    <div class="title-left">
                                        <span class="bayan-num">\${startIndex + index + 1}</span>
                                        <span class="audio-title">\${isNew}\${escapeHTML(rawTitle)}</span>
                                    </div>
                                    <span class="playing-badge" title="چل رہا ہے">
                                        <span class="eq-bar"></span>
                                        <span class="eq-bar"></span>
                                        <span class="eq-bar"></span>
                                    </span>
                                </div>

                                <div class="player-bg">
                                    <div class="spinner"></div>
                                    <audio class="q-player" controls preload="none">
                                        <source src="\${url}" type="audio/mpeg">
                                    </audio>
                                </div>

                                <div class="action-row">
                                    <button type="button" class="action-btn dl-btn" data-url="\${escapeHTML(url)}" data-filename="\${escapeHTML(cleanFileName)}">
                                        <span class="dl-progress"></span>
                                        <span class="dl-text">⬇️ ڈاؤن لوڈ</span>
                                    </button>
                                    <a href="\${escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="action-btn wa-btn">
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.08c-.25.7-1.44 1.34-2 1.43-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.65-3.06-1.32-5.06-4.41-5.21-4.61-.15-.2-1.24-1.65-1.24-3.15s.78-2.24 1.06-2.55c.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.61.86 2.11.94 2.26.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.36 2.45 1.51.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.4-.25.68-.15.28.1 1.77.84 2.07.99.3.15.51.23.58.35.08.13.08.73-.17 1.43Z"/>
                                        </svg>
                                        <span>واٹس ایپ شیئر</span>
                                    </a>
                                    \${commentBtnHtml}
                                </div>

                                <div class="meta-row">
                                    <span>\${size}</span>
                                    <span class="maqam-text">📍 \${escapeHTML(maqam)}</span>
                                    <span>\${date}</span>
                                </div>
                            </div>\`;
                    });
                    listContainer.innerHTML = html;

                    listContainer.querySelectorAll('.audio-item').forEach((card) => {
                        const audio = card.querySelector('.q-player');
                        const spinner = card.querySelector('.spinner');
                        const dlBtn = card.querySelector('.dl-btn');
                        const cmtBtn = card.querySelector('.cmt-btn');

                        dlBtn.addEventListener('click', () => {
                            startDirectDownload(dlBtn, dlBtn.dataset.url, dlBtn.dataset.filename);
                        });

                        if (cmtBtn) {
                            cmtBtn.addEventListener('click', () => {
                                try {
                                    window.parent.postMessage({
                                        type: 'kdf-open-comments',
                                        id: EMBED_ID,
                                        rawItemId: cmtBtn.dataset.commentId || '',
                                        itemTitle: cmtBtn.dataset.commentTitle || CONFIG.title
                                    }, '*');
                                } catch (e) {}
                            });
                        }

                        audio.addEventListener('play', () => {
                            document.querySelectorAll('.q-player').forEach(p => {
                                if (p !== audio && !p.paused) p.pause();
                            });
                            document.querySelectorAll('.audio-item').forEach(el => {
                                if (el !== card) el.classList.remove('is-playing');
                            });
                            card.classList.add('is-playing');
                            if (audio.readyState < 3 && spinner) spinner.style.display = 'block';
                            if (EMBED_ID && window.parent !== window) {
                                try {
                                    window.parent.postMessage({ type: 'kdf-audio-play', id: EMBED_ID }, '*');
                                } catch (e) {}
                            }
                        });

                        audio.addEventListener('playing', () => {
                            if (spinner) spinner.style.display = 'none';
                            card.classList.add('is-playing');
                        });

                        audio.addEventListener('canplay', () => {
                            if (spinner) spinner.style.display = 'none';
                        });

                        audio.addEventListener('waiting', () => {
                            if (spinner) spinner.style.display = 'block';
                        });

                        audio.addEventListener('pause', () => {
                            if (spinner) spinner.style.display = 'none';
                            card.classList.remove('is-playing');
                        });

                        audio.addEventListener('ended', () => {
                            if (spinner) spinner.style.display = 'none';
                            card.classList.remove('is-playing');
                        });
                    });
                }

                // سرچ ایونٹ
                searchInput.addEventListener('input', () => {
                    const query = searchInput.value.trim().toLowerCase();
                    filteredFiles = bayanFiles.filter(f =>
                        (f.title || f.name).toLowerCase().includes(query)
                    );
                    currentPage = 1;
                    updateView();
                });

                // پیجینیشن ایونٹس
                prevBtn.addEventListener('click', () => {
                    if (currentPage > 1) {
                        currentPage--;
                        updateView();
                        if (!EMBED_ID) {
                            root.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                    }
                });

                nextBtn.addEventListener('click', () => {
                    const totalPages = Math.ceil(filteredFiles.length / CONFIG.itemsPerPage);
                    if (currentPage < totalPages) {
                        currentPage++;
                        updateView();
                        if (!EMBED_ID) {
                            root.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                    }
                });

                loadList();
                notifyParentHeight();
            })();
        </script>
    </div>`;
}

/**
 * Generates a single-folder standalone or embedded HTML file matching Ramzan ul Mubarak ki Aham Masail.html.
 */
export function generateFolderWidgetHtml(config: {
  archiveId: string;
  title: string;
  itemsPerPage?: number;
  defaultMaqam?: string;
  embedId?: string;
  fallbackTracks?: FallbackFolderTrack[];
}): string {
  const safeTitle = escapeHtmlAttr(config.title);
  const isEmbedded = Boolean(config.embedId);
  const boxHtml = generateCategoryBoxBlockHtml(config);
  return `<!DOCTYPE html>
<html lang="ur" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitle} — خانقاہ دارالفلاح</title>
    <style>${getRamzanStyleCss(isEmbedded, false)}</style>
</head>
<body>
${boxHtml}
</body>
</html>`;
}

/**
 * Generates ONE unified HTML file containing ALL Archive folders repeated one below the other
 * using the exact Ramzan ul Mubarak ki Aham Masail.html .category-box structure.
 */
export function generateCombinedAllFoldersHtml(
  folders: Array<{ archiveId: string; title: string }>,
  pageTitle = 'خانقاہ دارالفلاح — تمام آڈیو فولڈرز'
): string {
  const safeTitle = escapeHtmlAttr(pageTitle);
  const blocks = folders
    .map((f, idx) => {
      return `    <!-- فولڈر نمبر ${idx + 1}: ${escapeHtmlAttr(f.title)} (${escapeHtmlAttr(f.archiveId)}) -->\n${generateCategoryBoxBlockHtml(
        {
          archiveId: f.archiveId,
          title: f.title,
          itemsPerPage: 6,
        }
      )}`;
    })
    .join('\n\n');

  return `<!DOCTYPE html>
<html lang="ur" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${safeTitle}</title>
    <style>${getRamzanStyleCss(false, true)}</style>
</head>
<body>
${blocks}
</body>
</html>`;
}

export function downloadFolderHtmlFile(
  archiveId: string,
  title: string,
  onNotify?: (msg: string) => void
) {
  const html = generateFolderWidgetHtml({ archiveId, title });
  const slug = getFolderHtmlSlug(archiveId);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  if (onNotify) {
    onNotify(`فولڈر "${title}" کی HTML فائل (${slug}.html) محفوظ ہو گئی!`);
  }
}

export function downloadCombinedAllFoldersHtml(
  folders: Array<{ archiveId: string; title: string }>,
  onNotify?: (msg: string) => void
) {
  const list =
    folders.length > 0
      ? folders
      : AUDIO_FOLDER_HTML_PRESETS.map((p) => ({ archiveId: p.archiveId, title: p.title }));
  const html = generateCombinedAllFoldersHtml(list);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'khanqah-all-audio-folders.html';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  if (onNotify) {
    onNotify(`تمام ${list.length} فولڈرز کی مکمل یکجا HTML فائل (khanqah-all-audio-folders.html) ڈاؤنلوڈ ہو گئی!`);
  }
}
