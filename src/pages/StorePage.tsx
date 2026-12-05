import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Flame,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';
import { StoreItem } from '../types/models';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Shield,
  Crown,
  Flame,
  Clock,
  ScrollText,
  Coins,
};

export const StorePage: React.FC = () => {
  const { user, setUser, lang, t } = useApp();
  const [couponInput, setCouponInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!user) return <Navigate to="/auth?mode=login" replace />;

  const storeItems = dataService.getStoreItems();

  const handleBuy = (item: StoreItem) => {
    const res = dataService.buyStoreItem(user, item);
    if (res.error === 'INSUFFICIENT_TALENTS') {
      setFeedback({
        ok: false,
        text:
          lang === 'ar'
            ? 'وزناتك غير كافية حالياً! اجمع المزيد من القراءة والمراحل.'
            : 'Not enough Talents! Earn more from readings and stages.',
      });
      return;
    }
    if (res.user) {
      setUser(res.user);
      setFeedback({
        ok: true,
        text:
          lang === 'ar'
            ? `تم شراء «${item.nameAr}» بنجاح!`
            : `Purchased "${item.nameEn}" successfully!`,
      });
    }
  };

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = dataService.redeemCoupon(user, couponInput);
    if (res.error === 'INVALID_COUPON') {
      setFeedback({
        ok: false,
        text: lang === 'ar' ? 'الكوبون غير صالح أو منتهي.' : 'Invalid or inactive coupon code.',
      });
      return;
    }
    if (res.error === 'ALREADY_REDEEMED') {
      setFeedback({
        ok: false,
        text: lang === 'ar' ? 'لقد استخدمت هذا الكوبون من قبل.' : 'You already redeemed this coupon.',
      });
      return;
    }
    if (res.user && res.coupon) {
      setUser(res.user);
      setCouponInput('');
      setFeedback({
        ok: true,
        text:
          lang === 'ar'
            ? `تم تفعيل «${res.coupon.labelAr}»: +${res.coupon.talentsBonus} وزنة و +${res.coupon.pointsBonus} نقطة!`
            : `Redeemed "${res.coupon.labelEn}": +${res.coupon.talentsBonus} Talents & +${res.coupon.pointsBonus} pts!`,
      });
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-2.5 sm:px-4 pt-4 sm:pt-5 pb-28 space-y-5 sm:space-y-6">
      {/* Store Header & Coin Pouch */}
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-2xl skeuo-maroon-panel flex items-center justify-center shrink-0">
            <ShoppingBag className="w-7 h-7 text-[#FAE084]" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084] skeuo-emboss-light">
              {t.storeTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#7C6055] dark:text-[#D7C3AE] max-w-xl">
              {t.storeSubtitle}
            </p>
          </div>
        </div>

        <div className="skeuo-leather rounded-2xl px-5 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full skeuo-coin flex items-center justify-center">
            <Coins className="w-5 h-5 text-[#2C1A0E]" />
          </div>
          <div>
            <div className="text-[11px] text-[#E8DCC8] font-bold">{t.yourBalance}</div>
            <div className="text-xl font-black text-[#FAE084]">
              {user.talents} {t.talentsPlural}
            </div>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-extrabold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-900/20 border border-emerald-600/40 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-900/20 border border-rose-600/40 text-rose-800 dark:text-rose-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Store Items */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {storeItems.map((item) => {
          const Icon = ICON_MAP[item.iconName] || Sparkles;
          const ownedCount = item.inventoryKey ? user.inventory[item.inventoryKey] || 0 : 0;
          const canAfford = user.talents >= item.costTalents;

          return (
            <div
              key={item.id}
              className="skeuo-parchment skeuo-stitched rounded-3xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-12 h-12 rounded-2xl skeuo-brass flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6 text-[#2C1A0E]" />
                  </div>
                  <span className="skeuo-inset px-3 py-1 rounded-full text-xs font-extrabold text-[#5C162E] dark:text-[#FAE084]">
                    {t.owned}: {ownedCount}
                  </span>
                </div>

                <div>
                  <h2 className="text-base font-black text-[#3E2723] dark:text-[#F5EBD9]">
                    {lang === 'ar' ? item.nameAr : item.nameEn}
                  </h2>
                  <p className="text-xs text-[#5A3E35] dark:text-[#D7C3AE] mt-1 leading-relaxed">
                    {lang === 'ar' ? item.descAr : item.descEn}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#C9B596]/60 dark:border-[#4C332D]">
                <div className="flex items-center gap-1.5 font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
                  <Coins className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    {item.costTalents} {t.talents}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(item)}
                  className="skeuo-btn skeuo-btn-maroon px-4 py-2 text-xs"
                >
                  {t.buyItem}
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Redeem Promo Coupon («عندي كوبون») */}
      <section className="skeuo-leather skeuo-stitched rounded-3xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl skeuo-brass flex items-center justify-center shrink-0">
              <Ticket className="w-6 h-6 text-[#2C1A0E]" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#FAE084]">{t.redeemCouponTitle}</h2>
              <p className="text-xs text-[#E8DCC8]">
                {lang === 'ar'
                  ? 'أكواد متاحة للتجربة: KETABNA2026 • LENT43 • FAITH100'
                  : 'Try promo codes: KETABNA2026 • LENT43 • FAITH100'}
              </p>
            </div>
          </div>

          <form onSubmit={handleRedeem} className="flex items-center gap-2 flex-1 max-w-md w-full">
            <input
              type="text"
              dir="ltr"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder={t.couponPlaceholder}
              className="flex-1 min-w-0 rounded-xl bg-black/35 border border-[#D4AF37]/40 px-3 sm:px-3.5 py-2.5 text-sm font-bold text-[#FAE084] placeholder:text-[#C9B596]/60 outline-none uppercase"
            />
            <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 sm:px-5 py-2.5 text-xs shrink-0">
              {t.redeemBtn}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
};
