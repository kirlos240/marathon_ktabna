import React, { useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  verseText: string;
  reference: string;
  stageNumber: number;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  isOpen,
  onClose,
  verseText,
  reference,
}) => {
  const { lang } = useApp();
  const [downloading, setDownloading] = useState(false);
  const logoSrc = '/logo.png';
  const meetingLogoSrc = '/meeting-logo.jpg';
  const appName = lang === 'ar' ? 'عيلة درس الكتاب' : 'Bible Study Family';
  const appFamily = lang === 'ar' ? 'عيلة درس الكتاب' : 'Bible Study Family';

  if (!isOpen) return null;

  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(img);
      img.src = src;
    });

  const drawCircularLogo = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    cx: number,
    cy: number,
    outerR: number,
    innerR: number
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = '#D4AF37';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();
    if (img.complete && img.naturalWidth > 0) {
      ctx.drawImage(img, cx - innerR, cy - innerR, innerR * 2, innerR * 2);
    }
    ctx.restore();
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Rich Maroon & Parchment Skeuomorphic Background
      const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1080);
      bgGrad.addColorStop(0, '#5C162E');
      bgGrad.addColorStop(0.5, '#3E2723');
      bgGrad.addColorStop(1, '#2B1519');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1080, 1080);

      // Outer Gold Beveled Frame
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 14;
      ctx.strokeRect(42, 42, 996, 996);

      // Inner Parchment Card
      const cardGrad = ctx.createLinearGradient(80, 80, 1000, 1000);
      cardGrad.addColorStop(0, '#FBF7EF');
      cardGrad.addColorStop(1, '#EADCC4');
      ctx.fillStyle = cardGrad;
      ctx.beginPath();
      ctx.roundRect(80, 80, 920, 920, 36);
      ctx.fill();

      ctx.strokeStyle = '#B89F78';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Load and draw both circular logos (Bible Study Family + Youth Meeting)
      const [bibleImg, meetingImg] = await Promise.all([
        loadImg(logoSrc),
        loadImg(meetingLogoSrc),
      ]);

      drawCircularLogo(ctx, bibleImg, 445, 205, 82, 74);
      drawCircularLogo(ctx, meetingImg, 635, 205, 82, 74);

      // Header Label
      ctx.fillStyle = '#5C162E';
      ctx.font = 'bold 34px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(appName, 540, 345);

      // Divider
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(280, 375);
      ctx.lineTo(800, 375);
      ctx.stroke();

      // Verse Text
      ctx.fillStyle = '#2D1B15';
      ctx.font = 'bold 40px Amiri, Cairo, serif';
      ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
      const lines = wrapTextLines(ctx, `« ${verseText} »`, 780);
      let y = 465;
      for (const line of lines.slice(0, 6)) {
        ctx.fillText(line, 540, y);
        y += 64;
      }

      // Reference Pill
      ctx.fillStyle = '#5C162E';
      ctx.beginPath();
      ctx.roundRect(330, Math.max(y + 20, 790), 420, 62, 31);
      ctx.fill();
      ctx.fillStyle = '#FAE084';
      ctx.font = 'bold 28px Cairo, sans-serif';
      ctx.fillText(reference, 540, Math.max(y + 60, 830));

      // Footer attribution
      ctx.fillStyle = '#7C6055';
      ctx.font = '600 24px Cairo, sans-serif';
      ctx.fillText(appFamily, 540, 945);

      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'marathon-ketabna-verse.png';
      link.href = url;
      link.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl p-4 sm:p-6 relative">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2 min-w-0">
            <Share2 className="w-5 h-5 text-[#5C162E] dark:text-[#FAE084] shrink-0" />
            <h3 className="text-base sm:text-lg font-black text-[#5C162E] dark:text-[#FAE084] truncate">
              {lang === 'ar' ? 'مشاركة الآية' : 'Share Verse'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 shrink-0"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Skeuomorphic Card Preview */}
        <div className="skeuo-maroon-panel rounded-2xl p-4 shadow-2xl">
          <div className="skeuo-parchment skeuo-stitched rounded-2xl p-6 text-center space-y-4">
            <div className="flex items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-full skeuo-brass p-0.5">
                <img
                  src={logoSrc}
                  alt={appFamily}
                  className="w-full h-full rounded-full object-cover bg-white"
                />
              </div>
              <div className="w-16 h-16 rounded-full skeuo-brass p-0.5">
                <img
                  src={meetingLogoSrc}
                  alt="اجتماع شباب كنيسة مارمينا"
                  className="w-full h-full rounded-full object-cover bg-white"
                />
              </div>
            </div>

            <div className="text-xs font-black uppercase tracking-wider text-[#5C162E] dark:text-[#FAE084]">
              {appName}
            </div>

            <p className="font-scripture text-xl sm:text-2xl font-bold leading-relaxed text-[#2D1B15] dark:text-[#F5EBD9]">
              «{verseText}»
            </p>

            <div className="inline-block skeuo-maroon-panel px-4 py-1.5 rounded-full text-xs font-extrabold text-[#FAE084]">
              {reference}
            </div>

            <div className="text-[11px] font-semibold text-[#7C6055] dark:text-[#D7C3AE] pt-1">
              {appFamily}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="skeuo-btn skeuo-btn-parchment px-4 py-2.5 text-xs"
          >
            {lang === 'ar' ? 'إغلاق' : 'Close'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="skeuo-btn skeuo-btn-gold px-5 py-2.5 text-xs sm:text-sm"
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تحميل PNG' : 'Download PNG'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
