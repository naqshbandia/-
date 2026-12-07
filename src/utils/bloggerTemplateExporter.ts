import { BAYANAT_DATABASE, BayanItem } from '../data/bayanatData';
import {
  SHEIKH_TITLE_BANNER_URL,
  OFFICIAL_APK_URL,
  BLOGGER_HOME_URL,
  GOLD_LIBRARY_URL,
  OFFICIAL_WHATSAPP_LINKS,
  WHATSAPP_DIRECT_CHAT_URL,
} from '../data/appConfig';
import { BANNU_PERMANENT_CALENDAR } from '../data/bannuPermanentCalendar';
import { ARCHIVE_COLLECTIONS, BookItem, NewsPosterItem } from './archiveService';

export interface BloggerExportInput {
  bayanat?: BayanItem[];
  books?: BookItem[];
  posters?: NewsPosterItem[];
  tickerMessage?: string;
}

function safeJsonForHtml(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function generateBloggerStandaloneHtml(input: BloggerExportInput = {}): string {
  const bayanat = input.bayanat && input.bayanat.length > 0 ? input.bayanat : BAYANAT_DATABASE;
  const books = input.books || [];
  const posters = input.posters || [];
  const ticker =
    input.tickerMessage ||
    'خانقاہ دارالفلاح میں ہفتہ وار مجلسِ ذکر و اصلاحی بیان باقاعدگی سے منعقد ہوتا ہے — آفیشل ایپ اور بیانات سب سے زیادہ شیئر کریں۔';

  const foldersData = Object.entries(ARCHIVE_COLLECTIONS).map(([id, meta]) => {
    const items = bayanat.filter((b) => b.collectionId === id);
    return {
      id,
      title: meta.title,
      urdu: meta.urdu,
      category: meta.category,
      count: items.length,
    };
  });

  // Compact tracks array for fast standalone Blogger initial load + live Archive.org sync updates
  const compactTracks = bayanat.map((b) => ({
    id: b.id,
    c: b.collectionId,
    t: b.title || b.urduTitle,
    u: b.urduTitle || b.title,
    url: b.audioUrl,
    fn: b.filename,
    sz: b.size || '',
  }));

  const compactBooks = books.map((b) => ({
    id: b.id,
    t: b.title || b.urduTitle,
    u: b.urduTitle || b.title,
    pdf: b.pdfUrl,
    cov: b.coverUrl || '',
    fn: b.filename,
  }));

  const compactPosters = posters.map((p) => ({
    id: p.id,
    t: p.title,
    img: p.imageUrl,
    fn: p.filename,
  }));

  const bannuCompact = BANNU_PERMANENT_CALENDAR.map((m) => ({
    id: m.month,
    u: m.urduName,
    e: m.englishName,
    days: m.days,
  }));

  const waLinks = OFFICIAL_WHATSAPP_LINKS.map((w) => ({
    title: w.title,
    sub: w.subTitle,
    url: w.url,
    type: w.type,
  }));

  return `<!DOCTYPE html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
  <meta name="theme-color" content="#09150f" />
  <title>خانقاہ دارالفلاح — Khanqah Darul Falah Official Portal</title>
  <meta name="description" content="Khanqah Darul Falah (خانقاہ دارالفلاح) — Hazrat Maulana Peer Muhammad Jamshed Naqshbandi Mujaddidi (D.B.). Bayanat, Islamic Books, Bannu Prayer Timetable & WhatsApp Links." />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&family=Noto+Sans+Arabic:wght@500;700;800&family=Tajawal:wght@500;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #09150f;
      --surface: #0c2317;
      --surface-2: #03150c;
      --brown: #064326;
      --gold: #F5B942;
      --gold-ant: #C49A45;
      --orange-gold: #F4A944;
      --text: #f0faf4;
      --muted: #e2f2e9;
      --border: rgba(196, 154, 69, 0.35);
    }
    body.kdf-light {
      --bg: #f0faf4;
      --surface: #FFFFFF;
      --surface-2: #e2f2e9;
      --text: #064326;
      --muted: #065f46;
      --border: rgba(196, 154, 69, 0.45);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--text);
      font-family: 'Tajawal', 'Noto Sans Arabic', 'DM Sans', system-ui, sans-serif;
      min-height: 100vh;
      overflow-x: hidden;
    }
    a { color: inherit; text-decoration: none; }
    button { font-family: inherit; cursor: pointer; }

    /* Top Navbar */
    .kdf-header {
      position: sticky;
      top: 0;
      z-index: 60;
      background: linear-gradient(90deg, #03150c 0%, #064326 50%, #09150f 100%);
      border-bottom: 2px solid var(--gold);
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
      padding: 10px 14px;
    }
    .kdf-header-inner {
      max-width: 1120px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .kdf-brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .kdf-logo-badge {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: linear-gradient(135deg, var(--gold), var(--gold-ant));
      color: #09150f;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 800;
      font-size: 18px;
      box-shadow: 0 4px 12px rgba(245,185,66,0.3);
      flex-shrink: 0;
    }
    .kdf-brand-title {
      font-size: 17px;
      font-weight: 800;
      color: var(--gold);
      line-height: 1.2;
      margin: 0;
    }
    .kdf-brand-sub {
      font-size: 11px;
      color: #f0faf4;
      opacity: 0.85;
      margin: 0;
    }
    .kdf-nav-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .kdf-pill-btn {
      background: rgba(255,255,255,0.08);
      color: #f0faf4;
      border: 1px solid rgba(245,185,66,0.45);
      border-radius: 10px;
      padding: 6px 10px;
      font-size: 12px;
      font-weight: 700;
      transition: all 0.2s;
    }
    .kdf-pill-btn:hover, .kdf-pill-btn.active {
      background: var(--gold);
      color: #09150f;
      border-color: var(--gold);
    }
    .kdf-select-lang {
      background: #064326;
      color: #f0faf4;
      border: 1px solid var(--gold);
      border-radius: 10px;
      padding: 6px 8px;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
    }

    /* Main Container */
    .kdf-wrap {
      max-width: 1120px;
      margin: 0 auto;
      padding: 14px 14px 110px;
    }

    /* Banner */
    .kdf-banner {
      border-radius: 22px;
      overflow: hidden;
      border: 2px solid var(--gold);
      background: linear-gradient(135deg, #03150c 0%, #064326 50%, #09150f 100%);
      box-shadow: 0 14px 35px rgba(0,0,0,0.35);
      margin-bottom: 14px;
      position: relative;
      text-align: center;
    }
    .kdf-banner img {
      width: 100%;
      max-height: 220px;
      object-fit: cover;
      display: block;
    }

    /* Ticker */
    .kdf-ticker {
      display: flex;
      align-items: center;
      gap: 10px;
      background: var(--surface);
      border: 1.5px solid var(--gold-ant);
      border-radius: 14px;
      padding: 8px 12px;
      margin-bottom: 14px;
      overflow: hidden;
    }
    .kdf-ticker-badge {
      background: linear-gradient(90deg, var(--gold), var(--orange-gold));
      color: #09150f;
      font-weight: 800;
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 8px;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .kdf-ticker-text {
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      color: var(--text);
    }

    /* Crystal Clock & Prayer Bar */
    .kdf-clock-card {
      background: linear-gradient(145deg, var(--surface), var(--surface-2));
      border: 2px solid var(--gold);
      border-radius: 20px;
      padding: 16px;
      margin-bottom: 16px;
      box-shadow: 0 10px 28px rgba(0,0,0,0.28);
    }
    .kdf-clock-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 12px;
      margin-bottom: 12px;
    }
    .kdf-time-big {
      font-family: 'DM Sans', monospace;
      font-size: 30px;
      font-weight: 700;
      color: var(--gold);
      letter-spacing: 0.5px;
      direction: ltr;
    }
    .kdf-date-sub {
      font-size: 12px;
      color: var(--muted);
      margin-top: 2px;
    }
    .kdf-bannu-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: 8px;
    }
    .kdf-prayer-chip {
      background: rgba(0,0,0,0.22);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 8px 6px;
      text-align: center;
    }
    body.kdf-light .kdf-prayer-chip { background: #f0faf4; }
    .kdf-prayer-chip .lbl { font-size: 11px; color: var(--gold); font-weight: 700; }
    .kdf-prayer-chip .val { font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 700; margin-top: 2px; direction: ltr; }

    /* Search & Quick Actions */
    .kdf-search-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .kdf-input {
      flex: 1;
      min-width: 210px;
      background: var(--surface);
      color: var(--text);
      border: 1.5px solid var(--border);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 14px;
      font-family: inherit;
      outline: none;
    }
    .kdf-input:focus { border-color: var(--gold); }
    .kdf-gold-btn {
      background: linear-gradient(90deg, var(--gold), var(--orange-gold));
      color: #09150f;
      border: none;
      border-radius: 12px;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 800;
      box-shadow: 0 4px 12px rgba(245,185,66,0.28);
    }
    .kdf-brown-btn {
      background: var(--brown);
      color: #f0faf4;
      border: 1px solid var(--gold);
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 13px;
      font-weight: 700;
    }

    /* Section Headings */
    .kdf-sec-title {
      font-size: 19px;
      font-weight: 800;
      color: var(--gold);
      margin: 18px 0 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    body.kdf-light .kdf-sec-title { color: #064326; }

    /* Folders Grid */
    .kdf-folders-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }
    .kdf-folder-card {
      background: var(--surface);
      border: 1.5px solid var(--border);
      border-radius: 16px;
      padding: 14px;
      text-align: start;
      transition: all 0.2s;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .kdf-folder-card:hover, .kdf-folder-card.active {
      border-color: var(--gold);
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(245,185,66,0.18);
    }
    .kdf-folder-name { font-size: 15px; font-weight: 800; color: var(--gold); }
    body.kdf-light .kdf-folder-name { color: #064326; }
    .kdf-folder-meta { font-size: 12px; color: var(--muted); }

    /* Track Rows */
    .kdf-tracks-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .kdf-track-row {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 11px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .kdf-track-title {
      font-size: 14px;
      font-weight: 700;
      flex: 1;
      min-width: 190px;
    }
    .kdf-track-btns {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .kdf-mini-btn {
      padding: 6px 12px;
      border-radius: 9px;
      font-size: 12px;
      font-weight: 700;
      border: 1px solid var(--border);
      background: var(--brown);
      color: #f0faf4;
    }
    .kdf-mini-btn.play {
      background: var(--gold);
      color: #09150f;
      border-color: var(--gold);
      font-weight: 800;
    }

    /* Sticky Player */
    .kdf-player-bar {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 70;
      background: linear-gradient(90deg, #03150c, #03150c);
      border-top: 2px solid var(--gold);
      padding: 8px 14px;
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      box-shadow: 0 -8px 24px rgba(0,0,0,0.45);
    }
    .kdf-player-bar.open { display: flex; }
    .kdf-player-bar audio { height: 34px; max-width: 360px; flex: 1; }

    /* Modal Backdrop */
    .kdf-modal-bg {
      position: fixed;
      inset: 0;
      z-index: 90;
      background: rgba(0,0,0,0.78);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 14px;
    }
    .kdf-modal-bg.open { display: flex; }
    .kdf-modal-box {
      width: 100%;
      max-width: 900px;
      max-height: 90vh;
      background: var(--bg);
      border: 2px solid var(--gold);
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .kdf-modal-hdr {
      background: var(--brown);
      padding: 12px 16px;
      border-bottom: 1.5px solid var(--gold);
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #f0faf4;
    }
    .kdf-modal-body {
      padding: 14px;
      overflow: auto;
      flex: 1;
    }
    .kdf-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      text-align: center;
    }
    .kdf-table th {
      background: #064326;
      color: #F5B942;
      padding: 8px 6px;
      border: 1px solid rgba(245,185,66,0.35);
      white-space: nowrap;
    }
    .kdf-table td {
      padding: 6px;
      border: 1px solid rgba(196,154,69,0.25);
      font-family: 'DM Sans', sans-serif;
    }

    /* Floating WhatsApp & Social Launcher (Right Bottom) */
    .kdf-fab-wrap {
      position: fixed;
      right: 16px;
      bottom: 76px;
      z-index: 80;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }
    .kdf-fab-menu {
      display: none;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
    }
    .kdf-fab-menu.open { display: flex; }
    .kdf-fab-item {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #09150f;
      color: #f0faf4;
      border: 1.5px solid var(--gold);
      padding: 8px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      box-shadow: 0 8px 20px rgba(0,0,0,0.45);
    }
    .kdf-fab-main {
      width: 56px;
      height: 56px;
      border-radius: 999px;
      background: linear-gradient(135deg, #25D366, #128C7E);
      border: 2.5px solid var(--gold);
      color: #FFFFFF;
      font-size: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 28px rgba(0,0,0,0.5);
    }
    .kdf-wa-drawer {
      display: none;
      position: fixed;
      right: 16px;
      bottom: 146px;
      z-index: 85;
      width: 280px;
      max-width: calc(100vw - 32px);
      background: #09150f;
      border: 2px solid var(--gold);
      border-radius: 16px;
      padding: 12px;
      box-shadow: 0 14px 36px rgba(0,0,0,0.6);
    }
    .kdf-wa-drawer.open { display: block; }
    .kdf-wa-drawer a {
      display: block;
      padding: 8px 10px;
      border-radius: 10px;
      background: #03150c;
      border: 1px solid rgba(245,185,66,0.3);
      margin-bottom: 6px;
      font-size: 12px;
      font-weight: 700;
      color: #f0faf4;
    }
    .kdf-wa-drawer a:hover { border-color: var(--gold); color: var(--gold); }
  </style>
</head>
<body>
  <header class="kdf-header">
    <div class="kdf-header-inner">
      <div class="kdf-brand">
        <div class="kdf-logo-badge">🕌</div>
        <div>
          <h1 class="kdf-brand-title" id="kdfAppTitle">خانقاہ دارالفلاح</h1>
          <p class="kdf-brand-sub" id="kdfAppSub">شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندی مجددی (دامت برکاتہم)</p>
        </div>
      </div>

      <div class="kdf-nav-actions">
        <select id="kdfLangSelect" class="kdf-select-lang" aria-label="Language">
          <option value="ur">اردو</option>
          <option value="en">English</option>
          <option value="ps">پښتو</option>
          <option value="ar">العربية</option>
        </select>
        <button type="button" class="kdf-pill-btn" id="kdfThemeBtn">☀️ / 🌙</button>
        <button type="button" class="kdf-pill-btn" id="kdfOpenBannuBtn">📅 12-Month Timetable</button>
        <a href="${OFFICIAL_APK_URL}" download class="kdf-pill-btn" id="kdfApkBtn">📲 APK App</a>
      </div>
    </div>
  </header>

  <main class="kdf-wrap">
    <div class="kdf-banner">
      <img src="${SHEIKH_TITLE_BANNER_URL}" alt="Khanqah Darul Falah Banner" />
    </div>

    <div class="kdf-ticker">
      <span class="kdf-ticker-badge" id="kdfTickerBadge">تازہ ترین اعلان</span>
      <span class="kdf-ticker-text">${ticker.replace(/</g, '&lt;')}</span>
    </div>

    <section class="kdf-clock-card">
      <div class="kdf-clock-top">
        <div>
          <div class="kdf-time-big" id="kdfLiveClock">--:--:--</div>
          <div class="kdf-date-sub" id="kdfLiveDates">...</div>
        </div>
        <button type="button" class="kdf-gold-btn" id="kdfOpenBannuBtn2">
          📅 بنوں دائمی نقشہ اوقات نماز (12 مہینے)
        </button>
      </div>
      <div class="kdf-bannu-grid" id="kdfTodayPrayers"></div>
    </section>

    <div class="kdf-search-row">
      <input type="text" id="kdfSearchInput" class="kdf-input" placeholder="بیانات، کتب یا فولڈر تلاش کریں..." />
      <button type="button" class="kdf-brown-btn" id="kdfSyncArchiveBtn">🔄 Archive Sync</button>
    </div>

    <h2 class="kdf-sec-title" id="kdfFoldersHeading">📂 آفیشل آڈیو فولڈرز</h2>
    <div class="kdf-folders-grid" id="kdfFoldersGrid"></div>

    <h2 class="kdf-sec-title">
      <span id="kdfTracksHeading">🎙️ بیانات و دروسِ قرآن</span>
      <span id="kdfTrackCountBadge" style="font-size:12px;color:var(--muted)"></span>
    </h2>
    <div class="kdf-tracks-list" id="kdfTracksList"></div>

    <div id="kdfBooksSection" style="display:none">
      <h2 class="kdf-sec-title" id="kdfBooksHeading">📚 اسلامی کتب لائبریری</h2>
      <div class="kdf-folders-grid" id="kdfBooksGrid"></div>
    </div>

    <div id="kdfPostersSection" style="display:none">
      <h2 class="kdf-sec-title" id="kdfPostersHeading">📰 اعلانات و اشتہارات</h2>
      <div class="kdf-folders-grid" id="kdfPostersGrid"></div>
    </div>
  </main>

  <!-- Sticky Audio Player -->
  <div class="kdf-player-bar" id="kdfPlayerBar">
    <div style="min-width:140px;max-width:300px;overflow:hidden">
      <div id="kdfPlayerTitle" style="font-size:13px;font-weight:800;color:var(--gold);white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>
    </div>
    <audio id="kdfAudioEl" controls autoplay></audio>
    <button type="button" class="kdf-mini-btn" id="kdfPlayerClose">✕</button>
  </div>

  <!-- 12-Month Bannu Timetable Modal -->
  <div class="kdf-modal-bg" id="kdfBannuModal">
    <div class="kdf-modal-box">
      <div class="kdf-modal-hdr">
        <strong id="kdfBannuModalTitle">دائمی نقشہ اوقات نماز و روزہ — بنوں (12 مہینے)</strong>
        <button type="button" class="kdf-mini-btn" id="kdfCloseBannuModal">✕</button>
      </div>
      <div class="kdf-modal-body">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px" id="kdfBannuMonthTabs"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
          <button type="button" class="kdf-gold-btn" id="kdfDownloadCsvBtn">⬇️ Download Month (CSV / Excel)</button>
          <button type="button" class="kdf-brown-btn" id="kdfDownloadAllCsvBtn">⬇️ Download All 12 Months</button>
        </div>
        <div style="overflow-x:auto">
          <table class="kdf-table" id="kdfBannuTable"></table>
        </div>
      </div>
    </div>
  </div>

  <!-- Floating Bottom-Right WhatsApp & Social Launcher -->
  <div class="kdf-wa-drawer" id="kdfWaDrawer">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;color:var(--gold);font-weight:800;font-size:13px">
      <span id="kdfWaDrawerTitle">💬 واٹس ایپ گروپس اور چینل</span>
      <button type="button" class="kdf-mini-btn" id="kdfCloseWaDrawer">✕</button>
    </div>
    <div id="kdfWaDrawerList"></div>
  </div>

  <div class="kdf-fab-wrap">
    <div class="kdf-fab-menu" id="kdfFabMenu">
      <a href="https://youtube.com/@khanqahdarulfalah" target="_blank" rel="noopener noreferrer" class="kdf-fab-item" id="kdfFabYt">▶️ YouTube</a>
      <a href="https://www.facebook.com/share/17bS278h3Z/" target="_blank" rel="noopener noreferrer" class="kdf-fab-item" id="kdfFabFb">📘 Facebook</a>
      <a href="${BLOGGER_HOME_URL}" target="_blank" rel="noopener noreferrer" class="kdf-fab-item" id="kdfFabWeb">🌐 Website</a>
      <a href="https://whatsapp.com/channel/0029VaHFtAKDDmFU33nD360K" target="_blank" rel="noopener noreferrer" class="kdf-fab-item" id="kdfFabCh">📢 WhatsApp Channel</a>
      <button type="button" class="kdf-fab-item" id="kdfFabWaBtn">👥 WhatsApp Groups</button>
      <a href="${WHATSAPP_DIRECT_CHAT_URL}" target="_blank" rel="noopener noreferrer" class="kdf-fab-item" id="kdfFabDirect">💬 Direct WhatsApp</a>
    </div>
    <button type="button" class="kdf-fab-main" id="kdfFabMain" aria-label="WhatsApp & Social Menu">💬</button>
  </div>

  <script type="text/javascript">//<![CDATA[
  (function(){
    var FOLDERS = ${safeJsonForHtml(foldersData)};
    var TRACKS = ${safeJsonForHtml(compactTracks)};
    var BOOKS = ${safeJsonForHtml(compactBooks)};
    var POSTERS = ${safeJsonForHtml(compactPosters)};
    var BANNU = ${safeJsonForHtml(bannuCompact)};
    var WA_LINKS = ${safeJsonForHtml(waLinks)};

    var state = {
      lang: localStorage.getItem('kdf_bl_lang') || 'ur',
      folder: 'ALL',
      query: '',
      bannuMonth: new Date().getMonth() + 1
    };

    var I18N = {
      ur: {
        dir: 'rtl',
        title: 'خانقاہ دارالفلاح',
        sub: 'شیخ الحدیث حضرت مولانا پیر محمد جمشید نقشبندی مجددی (دامت برکاتہم)',
        ticker: 'تازہ ترین اعلان',
        bannuBtn: '📅 بنوں دائمی نقشہ اوقات نماز (12 مہینے)',
        foldersHeading: '📂 آفیشل آڈیو فولڈرز',
        tracksHeading: '🎙️ بیانات و دروسِ قرآن',
        booksHeading: '📚 اسلامی کتب لائبریری',
        postersHeading: '📰 اعلانات و اشتہارات',
        allFolders: 'تمام بیانات',
        listen: '▶️ سنیں',
        download: '⬇️ ڈاؤنلوڈ',
        downloading: '⏳ ڈاؤنلوڈ...',
        saved: '✅ محفوظ ہو گیا!',
        readPdf: '📖 پڑھیں',
        searchPh: 'بیانات، کتب یا فولڈر تلاش کریں...',
        waDrawer: '💬 واٹس ایپ گروپس اور چینل',
        bannuTitle: 'دائمی نقشہ اوقات نماز و روزہ — بنوں (12 مہینے)',
        cols: ['تاریخ','انتہائے سحر','فجر','طلوع','اشراق','ظہر','عصر شافعی','عصر حنفی','مغرب','عشاء'],
        pLabels: ['انتہائے سحر','فجر','طلوع آفتاب','اشراق','ظہر','عصر حنفی','مغرب','عشاء'],
        waGroups: '👥 واٹس ایپ گروپس',
        waChannel: '📢 واٹس ایپ چینل',
        website: '🌐 ویب سائٹ'
      },
      en: {
        dir: 'ltr',
        title: 'Khanqah Darul Falah',
        sub: 'Hazrat Maulana Peer Muhammad Jamshed Naqshbandi Mujaddidi (D.B.)',
        ticker: 'Latest Announcement',
        bannuBtn: '📅 12-Month Bannu Prayer Chart',
        foldersHeading: '📂 Official Audio Collections',
        tracksHeading: '🎙️ Bayanat & Dars-e-Quran',
        booksHeading: '📚 Islamic Books Library',
        postersHeading: '📰 News & Posters',
        allFolders: 'All Bayanat',
        listen: '▶️ Listen',
        download: '⬇️ Download',
        downloading: '⏳ Saving...',
        saved: '✅ Saved!',
        readPdf: '📖 Read PDF',
        searchPh: 'Search bayanat, books or folders...',
        waDrawer: '💬 Official WhatsApp Groups & Channel',
        bannuTitle: 'Permanent Prayer Timetable — Bannu (12 Months)',
        cols: ['Date','Sehar End','Fajr','Sunrise','Ishraq','Dhuhr','Asr (S)','Asr (H)','Maghrib','Isha'],
        pLabels: ['Sehar End','Fajr','Sunrise','Ishraq','Dhuhr','Asr','Maghrib','Isha'],
        waGroups: '👥 WhatsApp Groups',
        waChannel: '📢 WhatsApp Channel',
        website: '🌐 Website'
      },
      ps: {
        dir: 'rtl',
        title: 'خانقاہ دارالفلاح',
        sub: 'حضرت مولانا پیر محمد جمشید نقشبندی مجددی (دامت برکاتہم)',
        ticker: 'تازه اعلان',
        bannuBtn: '📅 د بنو ۱۲ میاشتنی د لمانځه مهالویش',
        foldersHeading: '📂 آفیشل آډیو فولډرونه',
        tracksHeading: '🎙️ بیانات او درس قرآن',
        booksHeading: '📚 اسلامي کتابونه',
        postersHeading: '📰 اعلانونه',
        allFolders: 'ټول بیانات',
        listen: '▶️ واورئ',
        download: '⬇️ ډاونلوډ',
        downloading: '⏳ ډاونلوډ...',
        saved: '✅ خوندي شو!',
        readPdf: '📖 لوستل',
        searchPh: 'بیانات یا کتابونه ولټوئ...',
        waDrawer: '💬 واټس اپ ګروپونه او چینل',
        bannuTitle: 'دائمي نقشه اوقات نماز — بنوں (۱۲ میاشتې)',
        cols: ['تاریخ','سحر','سهار','لمر ختو','اشراق','ماسپښین','عصر شافعی','عصر حنفی','ماښام','ماخوستن'],
        pLabels: ['سحر','سهار','لمر ختو','اشراق','ماسپښین','مازیګر','ماښام','ماخوستن'],
        waGroups: '👥 واټس اپ ګروپونه',
        waChannel: '📢 واټس اپ چینل',
        website: '🌐 ویب پاڼه'
      },
      ar: {
        dir: 'rtl',
        title: 'خانقاه دار الفلاح',
        sub: 'الشيخ مولانا بير محمد جمشيد النقشبندي المجددي',
        ticker: 'أحدث إعلان',
        bannuBtn: '📅 جدول أوقات الصلاة لبنو (12 شهراً)',
        foldersHeading: '📂 المجموعات الصوتية الرسمية',
        tracksHeading: '🎙️ المحاضرات ودروس القرآن',
        booksHeading: '📚 مكتبة الكتب الإسلامية',
        postersHeading: '📰 الإعلانات والملصقات',
        allFolders: 'جميع المحاضرات',
        listen: '▶️ استماع',
        download: '⬇️ تحميل',
        downloading: '⏳ جاري...',
        saved: '✅ تم الحفظ!',
        readPdf: '📖 قراءة',
        searchPh: 'ابحث عن محاضرة أو كتاب...',
        waDrawer: '💬 مجموعات وقناة واتساب',
        bannuTitle: 'جدول أوقات الصلاة الدائم — بنو (12 شهراً)',
        cols: ['التاريخ','السحور','الفجر','الشروق','الإشراق','الظهر','العصر ش','العصر ح','المغرب','العشاء'],
        pLabels: ['السحور','الفجر','الشروق','الإشراق','الظهر','العصر','المغرب','العشاء'],
        waGroups: '👥 مجموعات واتساب',
        waChannel: '📢 قناة واتساب',
        website: '🌐 الموقع'
      }
    };

    function T() { return I18N[state.lang] || I18N.ur; }
    function isRtlLang() { return T().dir === 'rtl'; }

    function downloadBlobDirect(url, filename, btn) {
      var prevText = btn ? btn.textContent : '';
      if (btn) btn.textContent = T().downloading;
      fetch(url, { mode: 'cors' }).then(function(r){
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.blob();
      }).then(function(blob){
        var bUrl = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = bUrl;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(function(){
          try { document.body.removeChild(a); } catch(e){}
          URL.revokeObjectURL(bUrl);
        }, 60000);
        if (btn) {
          btn.textContent = T().saved;
          setTimeout(function(){ btn.textContent = prevText; }, 2500);
        }
      }).catch(function(){
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        try { document.body.removeChild(a); } catch(e){}
        if (btn) btn.textContent = prevText;
      });
    }

    function applyTranslations() {
      var dict = T();
      document.documentElement.dir = dict.dir;
      document.documentElement.lang = state.lang;
      document.getElementById('kdfAppTitle').textContent = dict.title;
      document.getElementById('kdfAppSub').textContent = dict.sub;
      document.getElementById('kdfTickerBadge').textContent = dict.ticker;
      document.getElementById('kdfOpenBannuBtn').textContent = dict.bannuBtn;
      document.getElementById('kdfOpenBannuBtn2').textContent = dict.bannuBtn;
      document.getElementById('kdfFoldersHeading').textContent = dict.foldersHeading;
      document.getElementById('kdfTracksHeading').textContent = dict.tracksHeading;
      document.getElementById('kdfBooksHeading').textContent = dict.booksHeading;
      document.getElementById('kdfPostersHeading').textContent = dict.postersHeading;
      document.getElementById('kdfSearchInput').placeholder = dict.searchPh;
      document.getElementById('kdfWaDrawerTitle').textContent = dict.waDrawer;
      document.getElementById('kdfBannuModalTitle').textContent = dict.bannuTitle;
      document.getElementById('kdfFabWaBtn').textContent = dict.waGroups;
      document.getElementById('kdfFabCh').textContent = dict.waChannel;
      document.getElementById('kdfFabWeb').textContent = dict.website;
      renderTodayPrayers();
      renderFolders();
      renderTracks();
      renderBooksAndPosters();
      renderBannuTable();
    }

    function updateClock() {
      var now = new Date();
      var hh = String(now.getHours()).padStart(2,'0');
      var mm = String(now.getMinutes()).padStart(2,'0');
      var ss = String(now.getSeconds()).padStart(2,'0');
      document.getElementById('kdfLiveClock').textContent = hh + ':' + mm + ':' + ss;
      try {
        var loc = isRtlLang() ? 'ur-PK' : 'en-US';
        var greg = now.toLocaleDateString(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        var hijri = new Intl.DateTimeFormat(loc + '-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
        document.getElementById('kdfLiveDates').textContent = hijri + ' • ' + greg;
      } catch(e) {}
    }

    function renderTodayPrayers() {
      var now = new Date();
      var m = BANNU.find(function(x){ return x.id === now.getMonth() + 1; }) || BANNU[0];
      if (!m) return;
      var dayRow = m.days.find(function(d){ return d.day === now.getDate(); }) || m.days[0];
      if (!dayRow) return;
      var labels = T().pLabels;
      var vals = [dayRow.seharEnd, dayRow.fajr, dayRow.sunrise, dayRow.ishraq, dayRow.dhuhr, dayRow.asrHanafi, dayRow.maghrib, dayRow.isha];
      var html = '';
      for (var i = 0; i < labels.length; i++) {
        html += '<div class="kdf-prayer-chip"><div class="lbl">' + labels[i] + '</div><div class="val">' + vals[i] + '</div></div>';
      }
      document.getElementById('kdfTodayPrayers').innerHTML = html;
    }

    function renderFolders() {
      var dict = T();
      var grid = document.getElementById('kdfFoldersGrid');
      var html = '<button type="button" class="kdf-folder-card ' + (state.folder === 'ALL' ? 'active' : '') + '" data-fid="ALL"><span class="kdf-folder-name">📁 ' + dict.allFolders + '</span><span class="kdf-folder-meta">' + TRACKS.length + '</span></button>';
      FOLDERS.forEach(function(f){
        var name = isRtlLang() ? (f.urdu || f.title) : (f.title || f.urdu);
        var cnt = TRACKS.filter(function(t){ return t.c === f.id; }).length;
        html += '<button type="button" class="kdf-folder-card ' + (state.folder === f.id ? 'active' : '') + '" data-fid="' + f.id + '"><span class="kdf-folder-name">📂 ' + name + '</span><span class="kdf-folder-meta">' + cnt + ' MP3</span></button>';
      });
      grid.innerHTML = html;
      grid.querySelectorAll('.kdf-folder-card').forEach(function(btn){
        btn.addEventListener('click', function(){
          state.folder = btn.getAttribute('data-fid') || 'ALL';
          renderFolders();
          renderTracks();
        });
      });
    }

    function renderTracks() {
      var q = state.query.toLowerCase().trim();
      var dict = T();
      var list = TRACKS.filter(function(tr){
        if (state.folder !== 'ALL' && tr.c !== state.folder) return false;
        if (!q) return true;
        return (tr.u + ' ' + tr.t).toLowerCase().indexOf(q) !== -1;
      });
      document.getElementById('kdfTrackCountBadge').textContent = '(' + list.length + ')';
      var container = document.getElementById('kdfTracksList');
      var slice = list.slice(0, 80);
      var html = '';
      slice.forEach(function(tr, idx){
        var title = isRtlLang() ? (tr.u || tr.t) : (tr.t || tr.u);
        var fname = (tr.fn || title).replace(/[\\\\/:*?"<>|]/g, '_') + '.mp3';
        html += '<div class="kdf-track-row"><div class="kdf-track-title">' + (idx + 1) + '. ' + title + '</div><div class="kdf-track-btns"><button type="button" class="kdf-mini-btn play" data-url="' + tr.url + '" data-title="' + title.replace(/"/g, '&quot;') + '">' + dict.listen + '</button><button type="button" class="kdf-mini-btn dl" data-url="' + tr.url + '" data-fn="' + fname.replace(/"/g, '&quot;') + '">' + dict.download + '</button></div></div>';
      });
      container.innerHTML = html || '<div class="kdf-track-row">No bayanat matched.</div>';
      container.querySelectorAll('.kdf-mini-btn.play').forEach(function(btn){
        btn.addEventListener('click', function(){
          var audioEl = document.getElementById('kdfAudioEl');
          document.getElementById('kdfPlayerTitle').textContent = btn.getAttribute('data-title');
          audioEl.src = btn.getAttribute('data-url');
          document.getElementById('kdfPlayerBar').classList.add('open');
          audioEl.play().catch(function(){});
        });
      });
      container.querySelectorAll('.kdf-mini-btn.dl').forEach(function(btn){
        btn.addEventListener('click', function(){
          downloadBlobDirect(btn.getAttribute('data-url'), btn.getAttribute('data-fn'), btn);
        });
      });
    }

    function renderBooksAndPosters() {
      var dict = T();
      if (BOOKS.length > 0) {
        document.getElementById('kdfBooksSection').style.display = 'block';
        var bHtml = '';
        BOOKS.forEach(function(bk){
          var title = isRtlLang() ? (bk.u || bk.t) : (bk.t || bk.u);
          bHtml += '<div class="kdf-folder-card"><div class="kdf-folder-name">📖 ' + title + '</div><div style="display:flex;gap:6px;margin-top:6px"><a href="' + bk.pdf + '" target="_blank" rel="noopener noreferrer" class="kdf-mini-btn play">' + dict.readPdf + '</a><button type="button" class="kdf-mini-btn bk-dl" data-url="' + bk.pdf + '" data-fn="' + (bk.fn || 'book.pdf') + '">' + dict.download + '</button></div></div>';
        });
        var bGrid = document.getElementById('kdfBooksGrid');
        bGrid.innerHTML = bHtml;
        bGrid.querySelectorAll('.bk-dl').forEach(function(btn){
          btn.addEventListener('click', function(){ downloadBlobDirect(btn.getAttribute('data-url'), btn.getAttribute('data-fn'), btn); });
        });
      }
      if (POSTERS.length > 0) {
        document.getElementById('kdfPostersSection').style.display = 'block';
        var pHtml = '';
        POSTERS.forEach(function(p){
          pHtml += '<div class="kdf-folder-card"><img src="' + p.img + '" alt="' + p.t + '" style="width:100%;height:140px;object-fit:cover;border-radius:10px" /><div class="kdf-folder-name" style="font-size:13px">' + p.t + '</div></div>';
        });
        document.getElementById('kdfPostersGrid').innerHTML = pHtml;
      }
    }

    function renderBannuTable() {
      var dict = T();
      var tabsHtml = '';
      BANNU.forEach(function(m){
        var label = isRtlLang() ? m.u : m.e;
        tabsHtml += '<button type="button" class="kdf-pill-btn ' + (state.bannuMonth === m.id ? 'active' : '') + '" data-mid="' + m.id + '">' + label + '</button>';
      });
      var tabsEl = document.getElementById('kdfBannuMonthTabs');
      tabsEl.innerHTML = tabsHtml;
      tabsEl.querySelectorAll('button').forEach(function(b){
        b.addEventListener('click', function(){
          state.bannuMonth = Number(b.getAttribute('data-mid'));
          renderBannuTable();
        });
      });

      var month = BANNU.find(function(x){ return x.id === state.bannuMonth; }) || BANNU[0];
      if (!month) return;
      var thHtml = '<tr>' + dict.cols.map(function(c){ return '<th>' + c + '</th>'; }).join('') + '</tr>';
      var rowsHtml = month.days.map(function(d){
        return '<tr><td>' + d.day + '</td><td>' + d.seharEnd + '</td><td>' + d.fajr + '</td><td>' + d.sunrise + '</td><td>' + d.ishraq + '</td><td>' + d.dhuhr + '</td><td>' + d.asrShafi + '</td><td>' + d.asrHanafi + '</td><td>' + d.maghrib + '</td><td>' + d.isha + '</td></tr>';
      }).join('');
      document.getElementById('kdfBannuTable').innerHTML = '<thead>' + thHtml + '</thead><tbody>' + rowsHtml + '</tbody>';
    }

    function downloadCsv(monthsToExport, filename) {
      var rows = ['Month,Day,SeharEnd,Fajr,Sunrise,Ishraq,Dhuhr,AsrShafi,AsrHanafi,Maghrib,Isha'];
      monthsToExport.forEach(function(m){
        m.days.forEach(function(d){
          rows.push([m.e, d.day, d.seharEnd, d.fajr, d.sunrise, d.ishraq, d.dhuhr, d.asrShafi, d.asrHanafi, d.maghrib, d.isha].join(','));
        });
      });
      var blob = new Blob([rows.join('\\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function(){ try { document.body.removeChild(a); } catch(e){} URL.revokeObjectURL(url); }, 60000);
    }

    // Live Archive Sync for folders
    function syncArchiveFolders() {
      var btn = document.getElementById('kdfSyncArchiveBtn');
      btn.textContent = '⏳ Syncing...';
      Promise.all(FOLDERS.map(function(f){
        return fetch('https://archive.org/metadata/' + encodeURIComponent(f.id))
          .then(function(r){ return r.json(); })
          .then(function(data){
            if (!data || !Array.isArray(data.files)) return;
            data.files.forEach(function(file){
              if (!file.name || !/\\.mp3$/i.test(file.name)) return;
              var url = 'https://archive.org/download/' + encodeURIComponent(f.id) + '/' + file.name.split('/').map(encodeURIComponent).join('/');
              var exists = TRACKS.some(function(t){ return t.url === url; });
              if (!exists) {
                var cleanTitle = (file.title || file.name.replace(/\\.mp3$/i, '')).trim();
                TRACKS.unshift({ id: f.id + '_' + file.name, c: f.id, t: cleanTitle, u: cleanTitle, url: url, fn: file.name, sz: file.size || '' });
              }
            });
          }).catch(function(){});
      })).then(function(){
        btn.textContent = '✅ Synced';
        renderFolders();
        renderTracks();
      });
    }

    // Populate WA drawer links
    var waHtml = '';
    WA_LINKS.forEach(function(w){
      waHtml += '<a href="' + w.url + '" target="_blank" rel="noopener noreferrer">' + (isRtlLang() ? w.title : w.sub) + '</a>';
    });
    document.getElementById('kdfWaDrawerList').innerHTML = waHtml;

    // Bind events
    var langSel = document.getElementById('kdfLangSelect');
    langSel.value = state.lang;
    langSel.addEventListener('change', function(){
      state.lang = langSel.value;
      localStorage.setItem('kdf_bl_lang', state.lang);
      applyTranslations();
    });
    document.getElementById('kdfThemeBtn').addEventListener('click', function(){
      document.body.classList.toggle('kdf-light');
    });
    document.getElementById('kdfSearchInput').addEventListener('input', function(e){
      state.query = e.target.value || '';
      renderTracks();
    });
    document.getElementById('kdfSyncArchiveBtn').addEventListener('click', syncArchiveFolders);
    document.getElementById('kdfPlayerClose').addEventListener('click', function(){
      var a = document.getElementById('kdfAudioEl');
      a.pause();
      document.getElementById('kdfPlayerBar').classList.remove('open');
    });
    document.getElementById('kdfOpenBannuBtn').addEventListener('click', function(){
      document.getElementById('kdfBannuModal').classList.add('open');
    });
    document.getElementById('kdfOpenBannuBtn2').addEventListener('click', function(){
      document.getElementById('kdfBannuModal').classList.add('open');
    });
    document.getElementById('kdfCloseBannuModal').addEventListener('click', function(){
      document.getElementById('kdfBannuModal').classList.remove('open');
    });
    document.getElementById('kdfDownloadCsvBtn').addEventListener('click', function(){
      var m = BANNU.find(function(x){ return x.id === state.bannuMonth; }) || BANNU[0];
      downloadCsv([m], 'Bannu-Timetable-' + m.e + '.csv');
    });
    document.getElementById('kdfDownloadAllCsvBtn').addEventListener('click', function(){
      downloadCsv(BANNU, 'Bannu-Timetable-All-12-Months.csv');
    });
    document.getElementById('kdfFabMain').addEventListener('click', function(){
      document.getElementById('kdfFabMenu').classList.toggle('open');
      document.getElementById('kdfWaDrawer').classList.remove('open');
    });
    document.getElementById('kdfFabWaBtn').addEventListener('click', function(){
      document.getElementById('kdfWaDrawer').classList.toggle('open');
    });
    document.getElementById('kdfCloseWaDrawer').addEventListener('click', function(){
      document.getElementById('kdfWaDrawer').classList.remove('open');
    });

    updateClock();
    setInterval(updateClock, 1000);
    applyTranslations();
  })();
  //]]></script>
</body>
</html>`;
}

export function wrapHtmlForBloggerXmlTheme(standaloneHtml: string): string {
  const styleMatch = standaloneHtml.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
  const bodyMatch = standaloneHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

  const cssContent = (styleMatch ? styleMatch[1] : '').replace(/\]\]>/g, ']]]]><![CDATA[>');
  const bodyContent = (bodyMatch ? bodyMatch[1] : standaloneHtml).trim();

  return `<?xml version="1.0" encoding="UTF-8" ?>
<!DOCTYPE html>
<html b:css='false' b:defaultwidgetversion='2' b:layoutsVersion='3' b:responsive='true' expr:dir='data:blog.languageDirection' lang='ur' xmlns='http://www.w3.org/1999/xhtml' xmlns:b='http://www.google.com/2005/gml/b' xmlns:data='http://www.google.com/2005/gml/data' xmlns:expr='http://www.google.com/2005/gml/expr'>
<head>
  <meta charset='UTF-8'/>
  <meta content='width=device-width, initial-scale=1.0, maximum-scale=5.0' name='viewport'/>
  <meta content='#09150f' name='theme-color'/>
  <title><data:blog.pageTitle/></title>
  <link href='https://fonts.googleapis.com' rel='preconnect'/>
  <link crossorigin='' href='https://fonts.gstatic.com' rel='preconnect'/>
  <link href='https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&amp;family=Noto+Sans+Arabic:wght@500;700;800&amp;family=Tajawal:wght@500;700;800&amp;display=swap' rel='stylesheet'/>
  <b:skin><![CDATA[
${cssContent}
  ]]></b:skin>
</head>
<body>
  <div style='display:none'>
    <b:section id='main-blogger-section' showaddelement='no'/>
  </div>
${bodyContent}
</body>
</html>`;
}
