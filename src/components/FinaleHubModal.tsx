import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import { Award, Crown, Download, Sparkles, Trophy, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';

export const FinaleHubModal: React.FC = () => {
  const { user, config, finaleModalOpen, setFinaleModalOpen, lang, t } = useApp();
  const [downloading, setDownloading] = useState(false);

  if (!finaleModalOpen || !user) return null;

  const effectiveRank = user.finisherRank || 3;
  const isTop10 = effectiveRank <= 10;
  const completedCount = Object.keys(user.completedStages).length;
  const leaderboard = dataService.getLeaderboard();
  const logoSrc = config.customLogoUrl || '/logo.png';

  const handleDownloadPdfCertificate = async () => {
    setDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1400;
      canvas.height = 980;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const bg = ctx.createLinearGradient(0, 0, 1400, 980);
      bg.addColorStop(0, '#5C162E');
      bg.addColorStop(1, '#2B1810');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1400, 980);

      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 14;
      ctx.strokeRect(38, 38, 1324, 904);

      const paper = ctx.createLinearGradient(75, 75, 1325, 905);
      paper.addColorStop(0, '#FBF7EF');
      paper.addColorStop(1, '#E8DAC1');
      ctx.fillStyle = paper;
      ctx.beginPath();
      ctx.roundRect(75, 75, 1250, 830, 30);
      ctx.fill();

      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = logoSrc;
      });

      if (img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(700, 185, 76, 0, Math.PI * 2);
        ctx.fillStyle = '#D4AF37';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(700, 185, 70, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, 630, 115, 140, 140);
        ctx.restore();
      }

      ctx.textAlign = 'center';
      ctx.fillStyle = '#5C162E';
      ctx.font = 'bold 46px Cairo, sans-serif';
      ctx.fillText(
        lang === 'ar' ? 'شهادة إتمام ماراثون كتابنا' : 'Our Bible Marathon Certificate',
        700,
        320
      );

      ctx.fillStyle = '#7C6055';
      ctx.font = 'bold 28px Cairo, sans-serif';
      ctx.fillText(
        lang === 'ar'
          ? 'تمنح عيلة درس الكتاب هذه الشهادة تقديراً للمتسابق الأمين'
          : 'Bible Study Family awards this certificate to',
        700,
        380
      );

      ctx.fillStyle = '#2D1B15';
      ctx.font = 'bold 56px Cairo, sans-serif';
      ctx.fillText(user.name, 700, 470);

      ctx.fillStyle = '#8C2A4B';
      ctx.font = 'bold 28px Cairo, sans-serif';
      ctx.fillText(
        `${user.playerCode} • ${user.points} ${t.points} • ${completedCount}/43 ${t.completedStages}`,
        700,
        535
      );

      ctx.fillStyle = '#3E2723';
      ctx.font = 'italic 30px Amiri, Cairo, serif';
      ctx.fillText(
        lang === 'ar'
          ? '«كُنْ أَمِيناً إِلَى الْمَوْتِ فَسَأُعْطِيكَ إِكْلِيلَ الْحَيَاةِ» (رؤيا 2: 10)'
          : '"Be faithful, even to the point of death, and I will give you the crown of life."',
        700,
        625
      );

      if (isTop10) {
        ctx.beginPath();
        ctx.arc(1140, 740, 90, 0, Math.PI * 2);
        ctx.fillStyle = '#D4AF37';
        ctx.fill();
        ctx.strokeStyle = '#5C162E';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.fillStyle = '#2C1A0E';
        ctx.font = 'bold 24px Cairo, sans-serif';
        ctx.fillText(lang === 'ar' ? 'شهادة التميّز' : 'DISTINCTION', 1140, 732);
        ctx.font = 'bold 28px Cairo, sans-serif';
        ctx.fillText(`#${effectiveRank} / 10`, 1140, 768);
      }

      ctx.fillStyle = '#7C6055';
      ctx.font = 'bold 24px Cairo, sans-serif';
      ctx.fillText(`${t.appFamily} — ${new Date().toLocaleDateString()}`, 700, 845);

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [1400, 980],
      });
      pdf.addImage(imgData, 'PNG', 0, 0, 1400, 980);
      pdf.save(`certificate-${user.playerCode}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/75 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-3xl max-h-[92dvh] rounded-[2rem] p-4 sm:p-7 overflow-y-auto relative space-y-5 sm:space-y-6">
        <div className="flex justify-end -mb-6">
          <button
            type="button"
            onClick={() => setFinaleModalOpen(false)}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 relative z-10"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full skeuo-brass flex items-center justify-center mx-auto">
            <Crown className="w-8 h-8 text-[#2C1A0E]" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {t.finaleTitle}
          </h2>
        </div>

        <div className="skeuo-maroon-panel rounded-3xl p-4 shadow-2xl">
          <div className="skeuo-parchment skeuo-stitched rounded-2xl p-6 text-center space-y-3">
            <div className="w-16 h-16 rounded-full skeuo-brass p-0.5 mx-auto">
              <img
                src={logoSrc}
                alt={t.appFamily}
                className="w-full h-full rounded-full object-cover bg-[#F5EFE6]"
              />
            </div>

            <div className="text-xs font-black text-[#5C162E] dark:text-[#FAE084]">
              {t.appFamily} • {t.appName}
            </div>
            <h3 className="text-2xl font-black text-[#2D1B15] dark:text-[#F5EBD9]">
              {user.name}
            </h3>
            <p className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE]">
              {user.playerCode} • {user.points} {t.points} • {completedCount}/43 {t.completedStages}
            </p>

            {isTop10 && (
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full skeuo-brass text-xs font-black text-[#2C1A0E] shadow">
                <Award className="w-4 h-4" />
                <span>
                  {t.distinctionSeal} (#{effectiveRank})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdfCertificate}
            className="skeuo-btn skeuo-btn-gold px-6 py-3 text-sm"
          >
            <Download className="w-4 h-4" />
            <span>{t.downloadPdfCert}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="skeuo-inset rounded-2xl p-4 space-y-2">
            <h4 className="font-black text-sm text-[#5C162E] dark:text-[#FAE084] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              <span>{t.journeyRecap}</span>
            </h4>
            <ul className="text-xs space-y-1.5 font-bold text-[#3E2723] dark:text-[#E8DCC8]">
              <li>
                {t.completedStages}: {completedCount} / 43
              </li>
              <li>
                {t.witnessesSection}: {user.unlockedWitnesses.length} / 43
              </li>
              <li>
                {t.favoritesSection}: {user.favorites.length}
              </li>
              <li>
                {t.dailyStreakLabel}: {user.dailyStreak}
              </li>
            </ul>
          </div>

          <div className="skeuo-inset rounded-2xl p-4 space-y-2">
            <h4 className="font-black text-sm text-[#5C162E] dark:text-[#FAE084] flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#D4AF37]" />
              <span>{t.hallOfFame}</span>
            </h4>
            <div className="space-y-1.5">
              {leaderboard.slice(0, 4).map((entry, idx) => (
                <div key={entry.id} className="flex items-center justify-between text-xs font-bold">
                  <span>
                    #{idx + 1} {entry.name}
                  </span>
                  <span className="text-[#5C162E] dark:text-[#FAE084]">
                    {entry.points} {t.points}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
