import React, { useEffect, useState } from 'react';
import { Gift, Sparkles, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { phase5Service, RewardItem, RedemptionRequest } from '../services/phase5Service';

export const RewardsPage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const isAr = lang === 'ar';

  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [requests, setRequests] = useState<RedemptionRequest[]>([]);
  const [message, setMessage] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rw, rq] = await Promise.all([
        phase5Service.getRewards(true),
        authProfile?.id ? phase5Service.getRedemptionRequests(authProfile.id) : Promise.resolve([]),
      ]);
      setRewards(rw);
      setRequests(rq);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authProfile?.id]);

  const handleRedeem = async (reward: RewardItem) => {
    setMessage('');
    try {
      await phase5Service.redeemReward(reward.id);
      setMessage(isAr ? 'تم إرسال طلب الاستبدال بنجاح!' : 'Redemption request submitted!');
      await loadData();
    } catch (err: any) {
      setMessage(err?.message || (isAr ? 'تعذر إتمام الاستبدال' : 'Redemption failed'));
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl p-6 bg-gradient-to-r from-[#5C162E] to-[#3B0C1C] text-white shadow-lg">
        <div className="flex items-center gap-2 text-[#D4AF37] text-sm font-semibold mb-1">
          <Gift className="w-4 h-4" />
          <span>{isAr ? 'متجر المكافآت' : 'Rewards Store'}</span>
        </div>
        <h1 className="text-2xl font-bold">{isAr ? 'استبدل نقاطك بمكافآت روحية وعينية' : 'Redeem Your Points'}</h1>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37] text-sm font-semibold text-[#4A3525] dark:text-[#FAF6F0]">
          {message}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">{isAr ? 'جاري التحميل...' : 'Loading...'}</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {rewards.map((rw) => (
            <div key={rw.id} className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 flex flex-col justify-between gap-4 shadow-sm">
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#D4AF37]/20 text-[#5C162E] dark:text-[#D4AF37]">
                    {rw.walletType === 'game_points' ? (isAr ? 'نقاط الألعاب' : 'Game Pts') : (isAr ? 'النقاط الروحية' : 'Spiritual Pts')}
                  </span>
                  <span className="text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{isAr ? `المتاح: ${rw.stock}` : `Stock: ${rw.stock}`}</span>
                </div>
                <h3 className="text-lg font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? rw.titleAr : rw.titleEn}</h3>
                <p className="text-sm text-[#4A3525]/80 dark:text-[#FAF6F0]/80 mt-1">{isAr ? rw.descriptionAr : rw.descriptionEn}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#D4AF37]/15">
                <span className="font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  {rw.costPoints}
                </span>
                <button
                  onClick={() => handleRedeem(rw)}
                  disabled={!authProfile || rw.stock <= 0}
                  className="px-4 py-2 rounded-xl bg-[#5C162E] text-white text-xs font-bold hover:bg-[#7A1E3D] disabled:opacity-50"
                >
                  {isAr ? 'استبدال' : 'Redeem'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {requests.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'طلباتي السابقة' : 'My Redemption Requests'}</h2>
          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 divide-y divide-[#D4AF37]/15">
            {requests.map((rq) => (
              <div key={rq.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <p className="font-bold text-[#4A3525] dark:text-[#FAF6F0]">{isAr ? rq.rewardTitleAr : rq.rewardTitleEn}</p>
                  <p className="text-xs text-[#4A3525]/60 dark:text-[#FAF6F0]/60">{rq.pointsSpent} {isAr ? 'نقطة' : 'pts'}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold">
                  {rq.status === 'pending' && <><Clock className="w-4 h-4 text-amber-500" /> {isAr ? 'قيد المراجعة' : 'Pending'}</>}
                  {rq.status === 'approved' && <><CheckCircle2 className="w-4 h-4 text-emerald-500" /> {isAr ? 'مقبول' : 'Approved'}</>}
                  {rq.status === 'rejected' && <><XCircle className="w-4 h-4 text-rose-500" /> {isAr ? 'مرفوض' : 'Rejected'}</>}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
