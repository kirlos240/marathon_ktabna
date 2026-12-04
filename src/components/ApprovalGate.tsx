import React, { useState } from 'react';
import { Clock, LogOut, RefreshCw, XCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';

export const ApprovalGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, setUser, lang, logout } = useApp();
  const [checking, setChecking] = useState(false);

  if (!user || user.approvalStatus === 'approved') {
    return <>{children}</>;
  }

  const isRejected = user.approvalStatus === 'rejected';

  const handleRefresh = async () => {
    setChecking(true);
    await dataService.hydrateFromSupabase();
    const fresh = dataService.getAllUsers().find((u) => u.id === user.id) || null;
    setUser(fresh);
    setChecking(false);
  };

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-7 text-center space-y-5">
        <div
          className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center ${
            isRejected ? 'bg-rose-800 text-white' : 'skeuo-brass text-[#2C1A0E]'
          }`}
        >
          {isRejected ? <XCircle className="w-8 h-8" /> : <Clock className="w-8 h-8" />}
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-[#5C162E] dark:text-[#FAE084]">
          {isRejected
            ? lang === 'ar'
              ? 'لم يتم اعتماد الحساب'
              : 'Account Not Approved'
            : lang === 'ar'
              ? 'حسابك بانتظار موافقة الإدارة'
              : 'Awaiting Admin Approval'}
        </h1>

        <p className="text-xs sm:text-sm text-[#5A3E35] dark:text-[#D7C3AE] leading-relaxed">
          {isRejected
            ? lang === 'ar'
              ? 'عذراً، تم رفض طلب انضمامك من الإدارة. تواصل مع خدام عيلة درس الكتاب.'
              : 'Sorry, your registration was declined by the Admin.'
            : lang === 'ar'
              ? 'تم تسجيل بياناتك بنجاح! يراجع الأدمن طلبات المتسابقين الجدد ويعمل Approve لحسابك للدخول إلى المراحل والفرق.'
              : 'Your registration was received! An Admin will review and approve your runner account shortly.'}
        </p>

        <div className="skeuo-leather rounded-2xl p-4 space-y-1">
          <div className="text-[11px] text-[#E8DCC8]">
            {lang === 'ar' ? 'كود اللاعب الخاص بك:' : 'Your Player Code:'}
          </div>
          <div className="text-2xl font-black tracking-widest text-[#FAE084]" dir="ltr">
            {user.playerCode}
          </div>
          <div className="text-xs font-bold text-[#D7C3AE]">{user.name}</div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={checking}
            onClick={handleRefresh}
            className="skeuo-btn skeuo-btn-gold px-5 py-2.5 text-xs sm:text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{lang === 'ar' ? 'تحديث حالة الموافقة' : 'Check Approval Status'}</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="skeuo-btn skeuo-btn-parchment px-5 py-2.5 text-xs sm:text-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تسجيل خروج' : 'Logout'}</span>
          </button>
        </div>
      </div>
    </main>
  );
};
