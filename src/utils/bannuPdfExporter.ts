import {
  BANNU_PERMANENT_CALENDAR,
  type BannuMonthSchedule,
} from '../data/bannuPermanentCalendar';
import { SHARE_APP_FOOTER_TEXT } from '../data/appConfig';
import { getAndroidBridge } from './nativeAutoSilent';
import { emitDownloadPopup } from './downloadHelper';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  getAppExtraStrings,
  pickLocalizedText,
} from '../data/translations';

const A4_WIDTH = 1240;
const A4_HEIGHT = 1754;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function buildMultiPageA4PdfFromJpegs(
  pages: Array<{ jpegBytes: Uint8Array; imgW: number; imgH: number }>
): Blob {
  const encoder = new TextEncoder();
  const pageW = 595.28;
  const pageH = 841.89;
  const contentStream = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);

  const chunks: BlobPart[] = [];
  let offset = 0;
  const offsets: number[] = [0];

  const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer => {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    return copy.buffer;
  };

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(toArrayBuffer(b));
    offset += b.length;
  };

  const pushBytes = (b: Uint8Array) => {
    chunks.push(toArrayBuffer(b));
    offset += b.length;
  };

  pushStr('%PDF-1.4\n');
  pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const kidRefs = pages.map((_, idx) => `${3 + idx * 3} 0 R`).join(' ');
  offsets[2] = offset;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kidRefs}] /Count ${pages.length} >>\nendobj\n`);

  pages.forEach((page, idx) => {
    const pageObjNum = 3 + idx * 3;
    const imgObjNum = 4 + idx * 3;
    const contentObjNum = 5 + idx * 3;

    offsets[pageObjNum] = offset;
    pushStr(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 ${imgObjNum} 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );

    offsets[imgObjNum] = offset;
    pushStr(
      `${imgObjNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.imgW} /Height ${page.imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(page.jpegBytes);
    pushStr('\nendstream\nendobj\n');

    offsets[contentObjNum] = offset;
    pushStr(`${contentObjNum} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream\nendobj\n');
  });

  const totalObjs = 3 + pages.length * 3;
  const xrefOffset = offset;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function buildA4PdfFromJpeg(
  jpegBytes: Uint8Array,
  imgW: number,
  imgH: number
): Blob {
  return buildMultiPageA4PdfFromJpegs([{ jpegBytes, imgW, imgH }]);
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x4000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function wrapRtlWords(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitAndDrawRtlBoxText(
  ctx: CanvasRenderingContext2D,
  text: string,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number
) {
  const padX = 16;
  const padY = 12;
  const maxTextW = boxW - padX * 2;
  const maxTextH = boxH - padY * 2;

  let chosenFontSize = 14;
  let chosenLines: string[] = [];
  let chosenLineHeight = 22;

  for (const size of [16.5, 15.5, 14.5, 13.5, 12.5, 11.5]) {
    ctx.font = `bold ${size}px Tajawal, "Noto Sans Arabic", sans-serif`;
    const wrapped = wrapRtlWords(ctx, text, maxTextW);
    const lineHeight = Math.round(size * 1.48);
    const totalH = wrapped.length * lineHeight;
    const allLinesFitW = wrapped.every((l) => ctx.measureText(l).width <= maxTextW);
    chosenFontSize = size;
    chosenLines = wrapped;
    chosenLineHeight = lineHeight;
    if (allLinesFitW && totalH <= maxTextH) {
      break;
    }
  }

  ctx.font = `bold ${chosenFontSize}px Tajawal, "Noto Sans Arabic", sans-serif`;
  ctx.fillStyle = '#422006';
  ctx.textAlign = 'right';
  ctx.direction = 'rtl';

  const blockH = chosenLines.length * chosenLineHeight;
  const startY =
    boxY + Math.max(padY, (boxH - blockH) / 2) + chosenFontSize * 0.92;
  const textRightX = boxX + boxW - padX;

  chosenLines.forEach((line, idx) => {
    ctx.fillText(line, textRightX, startY + idx * chosenLineHeight, maxTextW);
  });
}

async function renderBannuMonthCanvas(
  monthSchedule: BannuMonthSchedule
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {}
  }

  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH;
  canvas.height = A4_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Crisp paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, A4_WIDTH, A4_HEIGHT);

  // Subtle decorative outer border
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 22, 22, A4_WIDTH - 44, A4_HEIGHT - 44, 18);
  ctx.stroke();

  const innerX = 40;
  const innerW = A4_WIDTH - 80; // 1160px

  // Header Area (Top 200px — strictly partitioned into 3 non-overlapping zones)
  // 1) Top-right yellow precaution card (width 424px -> x: 776..1200)
  const noteW = 424;
  const noteH = 136;
  const noteX = innerX + innerW - noteW;
  const noteY = 38;
  ctx.fillStyle = '#fef9c3';
  drawRoundedRect(ctx, noteX, noteY, noteW, noteH, 12);
  ctx.fill();
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 2;
  ctx.stroke();

  const precautionText =
    'صبح صادق کا درست وقت ختم سحر کے تحت درج کیا گیا ہے۔ جبکہ انتہائے سحر و تہجد کے وقت احتیاطی ۵ منٹ کا الگ کالم بڑھا دیا گیا۔ نیز مغرب کے تحت ۲ منٹ مع احتیاط درج کئے گئے ہیں لہٰذا مزید تاخیر کی ضرورت نہیں ہے۔';
  fitAndDrawRtlBoxText(ctx, precautionText, noteX, noteY, noteW, noteH);

  // 2) Top-center Bismillah, Ayah & Indigo-Gold Month Oval (strictly inside x: 350..765)
  const centerHeaderX = 562;
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px "Noto Sans Arabic", Tajawal, sans-serif';
  ctx.fillText('بِسْمِ اللہِ الرَّحْمٰنِ الرَّحِیْمِ', centerHeaderX, 68, 390);
  ctx.font = 'bold 15.5px "Noto Sans Arabic", Tajawal, sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('إِنَّ الصَّلَاةَ كَانَتْ عَلَى الْمُؤْمِنِينَ كِتَابًا مَّوْقُوتًا', centerHeaderX, 99, 390);

  const badgeW = 236;
  const badgeH = 54;
  const badgeX = centerHeaderX - badgeW / 2;
  const badgeY = 118;
  ctx.fillStyle = '#312e81';
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 27);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText(monthSchedule.urduName, centerHeaderX, badgeY + 38, badgeW - 24);

  // 3) Top-left Chart Title (x: 40..345)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 21px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('دائمی نقشہ اوقات نماز و روزہ', innerX + 10, 80, 295);
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 36px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('بنوں و مضافات', innerX + 10, 136, 295);

  // Table Geometry
  const tableTop = 200;
  const headerH = 54;
  const rowCount = monthSchedule.days.length;
  const footerTop = 1608;
  const availableRowsH = footerTop - (tableTop + headerH) - 16;
  const rowH = Math.floor(availableRowsH / Math.max(29, rowCount));

  // Columns RTL order (drawn left-to-right on canvas, so c=0 is left edge = عشاء, c=9 is right edge = تاریخ)
  const colDefs = [
    { key: 'isha', label: 'عشاء', w: 120, hdrBg: '#be185d', hdrTxt: '#ffffff', cellBg: '#e0f2fe', cellTxt: '#0f172a' },
    { key: 'maghrib', label: 'مغرب', w: 118, hdrBg: '#0284c7', hdrTxt: '#ffffff', cellBg: '#ffffff', cellTxt: '#0f172a' },
    { key: 'asrHanafi', label: 'عصر حنفی', w: 120, hdrBg: '#15803d', hdrTxt: '#ffffff', cellBg: '#fef9c3', cellTxt: '#0f172a' },
    { key: 'asrShafi', label: 'عصر شافعی', w: 120, hdrBg: '#7e22ce', hdrTxt: '#ffffff', cellBg: '#ffffff', cellTxt: '#0f172a' },
    { key: 'dhuhr', label: 'ظہر', w: 118, hdrBg: '#1e293b', hdrTxt: '#ffffff', cellBg: '#dc2626', cellTxt: '#ffffff' },
    { key: 'ishraq', label: 'اشراق', w: 118, hdrBg: '#facc15', hdrTxt: '#1f2937', cellBg: '#fefce8', cellTxt: '#0f172a' },
    { key: 'sunrise', label: 'طلوع آفتاب', w: 122, hdrBg: '#ea580c', hdrTxt: '#ffffff', cellBg: '#ffffff', cellTxt: '#0f172a' },
    { key: 'fajr', label: 'فجر', w: 116, hdrBg: '#0ea5e9', hdrTxt: '#ffffff', cellBg: '#f0f9ff', cellTxt: '#0f172a' },
    { key: 'seharEnd', label: 'انتہائے سحر', w: 128, hdrBg: '#312e81', hdrTxt: '#ffffff', cellBg: '#ffffff', cellTxt: '#0f172a' },
    { key: 'day', label: 'تاریخ', w: 80, hdrBg: '#15803d', hdrTxt: '#ffffff', cellBg: '#16a34a', cellTxt: '#ffffff' },
  ] as const;

  let curX = innerX;
  for (const col of colDefs) {
    ctx.fillStyle = col.hdrBg;
    ctx.fillRect(curX, tableTop, col.w, headerH);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(curX, tableTop, col.w, headerH);

    ctx.textAlign = 'center';
    ctx.direction = 'rtl';
    ctx.fillStyle = col.hdrTxt;
    ctx.font = 'bold 19px Tajawal, "Noto Sans Arabic", sans-serif';
    ctx.fillText(col.label, curX + col.w / 2, tableTop + 34);
    curX += col.w;
  }

  // Rows
  monthSchedule.days.forEach((row, rIdx) => {
    const ry = tableTop + headerH + rIdx * rowH;
    let x = innerX;
    for (const col of colDefs) {
      ctx.fillStyle = col.cellBg;
      ctx.fillRect(x, ry, col.w, rowH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, ry, col.w, rowH);

      const rawVal = row[col.key as keyof typeof row];
      ctx.textAlign = 'center';
      ctx.direction = 'ltr';
      ctx.fillStyle = col.cellTxt;
      ctx.font =
        col.key === 'dhuhr' || col.key === 'day'
          ? 'bold 23px sans-serif'
          : 'bold 22px sans-serif';
      ctx.fillText(String(rawVal), x + col.w / 2, ry + rowH * 0.68);
      x += col.w;
    }
  });

  // Footer Attribution (3 clean non-overlapping zones + گڑھی شیر احمد بنوں)
  const footerH = 104;
  ctx.fillStyle = '#f0fdf4';
  drawRoundedRect(ctx, innerX, footerTop, innerW, footerH, 14);
  ctx.fill();
  ctx.strokeStyle = '#16a34a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.direction = 'rtl';

  // Right: Publisher & Madrasah
  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 18px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('ناشر: مفتی شاہد سلیم', innerX + innerW - 20, footerTop + 37);
  ctx.fillStyle = '#166534';
  ctx.font = 'bold 24px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('مدرسہ عربیہ قاسم العلوم، بنوں', innerX + innerW - 20, footerTop + 76);

  // Center: 2-line wrapped verification text so it never touches left or right text
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 17px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('دارالافتاء دارالعلوم کراچی', A4_WIDTH / 2 - 12, footerTop + 42);
  ctx.fillText('اور فقہی مجلس بنوں سے تصدیق شدہ', A4_WIDTH / 2 - 12, footerTop + 74);

  // Left: Location & Compiler
  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 23px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('گڑھی شیر احمد بنوں', innerX + 20, footerTop + 41);
  ctx.fillStyle = '#475569';
  ctx.font = 'bold 17px Tajawal, "Noto Sans Arabic", sans-serif';
  ctx.fillText('مرتب کنندہ: حضرت مولانا عبدالودود قریشی', innerX + 20, footerTop + 77);

  return canvas;
}

export async function generateBannuMonthPdfBlob(
  monthSchedule: BannuMonthSchedule
): Promise<{ blob: Blob; fileName: string }> {
  const canvas = await renderBannuMonthCanvas(monthSchedule);
  const jpgBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('JPG encode failed'))),
      'image/jpeg',
      0.93
    );
  });
  const buf = await jpgBlob.arrayBuffer();
  const pdfBlob = buildA4PdfFromJpeg(
    new Uint8Array(buf),
    canvas.width,
    canvas.height
  );
  const slug = monthSchedule.englishName.toLowerCase();
  return {
    blob: pdfBlob,
    fileName: `Bannu-Namaz-Timetable-${slug}.pdf`,
  };
}

async function triggerWebBlobDownload(blob: Blob, fileName: string) {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '';
  const isIOS = /iphone|ipad|ipod/.test(ua);
  if (isIOS && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], fileName, { type: 'application/pdf' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: fileName });
        return;
      }
    } catch {}
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.setAttribute('download', fileName);
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try {
      document.body.removeChild(a);
    } catch {}
    URL.revokeObjectURL(url);
  }, 60000);
}

export async function downloadBannuMonthPdf(
  monthSchedule: BannuMonthSchedule,
  onNotify?: (msg: string) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const monthLabel = pickLocalizedText(lang, monthSchedule.urduName, monthSchedule.englishName);
  const titleLabel = `${monthLabel} — ${ex.dlTimetableLabel}`;
  try {
    const { blob, fileName } = await generateBannuMonthPdfBlob(monthSchedule);
    const bridge = getAndroidBridge();

    if (
      bridge &&
      typeof bridge.saveBase64FileToDownloads === 'function' &&
      blob.size <= 12 * 1024 * 1024
    ) {
      const ab = await blob.arrayBuffer();
      const base64 = uint8ToBase64(new Uint8Array(ab));
      const ok = bridge.saveBase64FileToDownloads(base64, fileName, 'application/pdf');
      if (ok) {
        onNotify?.(`${ex.bannuDownloadMonthDone} ${monthLabel}`);
        emitDownloadPopup({
          status: 'success',
          title: titleLabel,
          fileName,
          category: 'timetable',
          message: ex.dlPopupSavedNote,
        });
        return true;
      }
    }

    await triggerWebBlobDownload(blob, fileName);
    onNotify?.(`${ex.bannuDownloadMonthDone} ${monthLabel}`);
    emitDownloadPopup({
      status: 'success',
      title: titleLabel,
      fileName,
      category: 'timetable',
      message: ex.dlPopupSavedNote,
    });
    return true;
  } catch {
    onNotify?.(ex.bannuPdfError);
    emitDownloadPopup({
      status: 'error',
      title: titleLabel,
      category: 'timetable',
      message: ex.dlPopupFallbackErrorNote,
    });
    return false;
  }
}

export async function shareBannuMonthPdfOnWhatsApp(
  monthSchedule: BannuMonthSchedule,
  onNotify?: (msg: string) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const monthLabel = pickLocalizedText(lang, monthSchedule.urduName, monthSchedule.englishName);
  const { blob, fileName } = await generateBannuMonthPdfBlob(monthSchedule);
  const shareText = `🕌 *دائمی نقشہ اوقات نماز و روزہ — بنوں و مضافات (${monthSchedule.urduName})*\nمدرسہ عربیہ قاسم العلوم، بنوں\nگڑھی شیر احمد بنوں\n\n${SHARE_APP_FOOTER_TEXT}`;

  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.shareBase64File === 'function') {
    const ab = await blob.arrayBuffer();
    const base64 = uint8ToBase64(new Uint8Array(ab));
    const ok = bridge.shareBase64File(base64, fileName, 'application/pdf', shareText);
    if (ok) {
      onNotify?.(`${monthLabel} PDF Ready`);
      return true;
    }
  }

  try {
    const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare({ files: [pdfFile] }))
    ) {
      await navigator.share({
        title: `${ex.bannuModalTitle} — ${monthLabel}`,
        text: shareText,
        files: [pdfFile],
      });
      onNotify?.(`${monthLabel} PDF Shared`);
      return true;
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return false;
    }
  }

  await triggerWebBlobDownload(blob, fileName);
  const waUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareText}\n\n(${monthLabel} PDF downloaded — attach here to send)`
  )}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  onNotify?.(`${ex.bannuDownloadMonthDone} ${monthLabel}`);
  return true;
}

export async function generateAllBannuMonthsPdfBlob(
  onProgress?: (completed: number, total: number) => void
): Promise<{ blob: Blob; fileName: string }> {
  const total = BANNU_PERMANENT_CALENDAR.length;
  const pages: Array<{ jpegBytes: Uint8Array; imgW: number; imgH: number }> = [];

  for (let i = 0; i < total; i++) {
    const monthSchedule = BANNU_PERMANENT_CALENDAR[i];
    const canvas = await renderBannuMonthCanvas(monthSchedule);
    const jpgBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('JPG encode failed'))),
        'image/jpeg',
        0.87
      );
    });
    const buf = await jpgBlob.arrayBuffer();
    pages.push({
      jpegBytes: new Uint8Array(buf),
      imgW: canvas.width,
      imgH: canvas.height,
    });
    onProgress?.(i + 1, total);
  }

  const pdfBlob = buildMultiPageA4PdfFromJpegs(pages);
  return {
    blob: pdfBlob,
    fileName: 'Bannu-Namaz-Timetable-Complete-12-Months.pdf',
  };
}

export async function downloadAllBannuMonthsPdf(
  onNotify?: (msg: string) => void,
  onProgress?: (completed: number, total: number) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const titleLabel = ex.dlTimetableLabel;
  try {
    const { blob, fileName } = await generateAllBannuMonthsPdfBlob(onProgress);
    const bridge = getAndroidBridge();

    if (
      bridge &&
      typeof bridge.saveBase64FileToDownloads === 'function' &&
      blob.size <= 12 * 1024 * 1024
    ) {
      const ab = await blob.arrayBuffer();
      const base64 = uint8ToBase64(new Uint8Array(ab));
      const ok = bridge.saveBase64FileToDownloads(base64, fileName, 'application/pdf');
      if (ok) {
        onNotify?.(ex.bannuDownloadAllDone);
        emitDownloadPopup({
          status: 'success',
          title: titleLabel,
          fileName,
          category: 'timetable',
          message: ex.dlPopupSavedNote,
        });
        return true;
      }
    }

    await triggerWebBlobDownload(blob, fileName);
    onNotify?.(ex.bannuDownloadAllDone);
    emitDownloadPopup({
      status: 'success',
      title: titleLabel,
      fileName,
      category: 'timetable',
      message: ex.dlPopupSavedNote,
    });
    return true;
  } catch {
    onNotify?.(ex.bannuPdfError);
    emitDownloadPopup({
      status: 'error',
      title: titleLabel,
      category: 'timetable',
      message: ex.dlPopupFallbackErrorNote,
    });
    return false;
  }
}

export async function shareAllBannuMonthsPdfOnWhatsApp(
  onNotify?: (msg: string) => void,
  onProgress?: (completed: number, total: number) => void,
  lang: AppLanguage = DEFAULT_LANGUAGE
): Promise<boolean> {
  const ex = getAppExtraStrings(lang);
  const { blob, fileName } = await generateAllBannuMonthsPdfBlob(onProgress);
  const shareText =
    `🕌 *مکمل 12 مہینوں کا دائمی نقشہ اوقات نماز و روزہ — بنوں و مضافات (جنوری تا دسمبر)*\nمدرسہ عربیہ قاسم العلوم، بنوں\nگڑھی شیر احمد بنوں\n\n${SHARE_APP_FOOTER_TEXT}`;

  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.shareBase64File === 'function') {
    const ab = await blob.arrayBuffer();
    const base64 = uint8ToBase64(new Uint8Array(ab));
    const ok = bridge.shareBase64File(base64, fileName, 'application/pdf', shareText);
    if (ok) {
      onNotify?.(ex.bannuDownloadAllDone);
      return true;
    }
  }

  try {
    const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      (!navigator.canShare || navigator.canShare({ files: [pdfFile] }))
    ) {
      await navigator.share({
        title: ex.bannuModalTitle,
        text: shareText,
        files: [pdfFile],
      });
      onNotify?.(ex.bannuDownloadAllDone);
      return true;
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return false;
    }
  }

  await triggerWebBlobDownload(blob, fileName);
  const waUrl = `https://wa.me/?text=${encodeURIComponent(
    `${shareText}\n\n(Complete 12-Month Bannu PDF downloaded — attach here to send)`
  )}`;
  window.open(waUrl, '_blank', 'noopener,noreferrer');
  onNotify?.(ex.bannuDownloadAllDone);
  return true;
}

