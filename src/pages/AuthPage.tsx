import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, Clock, KeyRound, Lock, LogOut, Phone, RefreshCw, Shield, User, XCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { authService } from '../services/authService';

export const AuthPage: React.FC = () => {
  const { lang, currentMember, setCurrentMember, refreshMember, signOutMember } = useApp();
  const isAr = lang === 'ar';
  const navigate = useNavigate();

  const [mode, setMode] = useState<'code' | 'register'>('code');
  const [accessCode, setAccessCode] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    if (file) {
      setPhotoPreview(URL.createObjectURL(file));
      setErrorMsg('');
    } else {
      setPhotoPreview('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      if (mode === 'code') {
        if (!accessCode.trim() || !password) {
          setErrorMsg(isAr ? 'يرجى إدخال كود الدخول وكلمة المرور' : 'Please enter access code and password');
          return;
        }
        const session = await authService.loginMemberByCode(accessCode, password);
        setCurrentMember(session);
        if (session.approvalStatus === 'approved') navigate('/');
        return;
      }

      if (!fullName.trim() || !phone.trim()) {
        setErrorMsg(isAr ? 'يرجى إدخال الاسم الكامل ورقم الواتساب' : 'Please enter full name and WhatsApp number');
        return;
      }
      if (!photoFile) {
        setErrorMsg(isAr ? 'يرجى رفع صورة شخصية لإتمام التسجيل' : 'Please upload a personal photo to complete registration');
        return;
      }
      const session = await authService.loginOrRegisterMember(phone, fullName, photoFile, password);
      setCurrentMember(session);
      if (session.approvalStatus === 'approved') {
        navigate('/');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || (isAr ? 'حدث خطأ أثناء العملية' : 'Operation failed'));
    } finally {
      setLoading(false);
    }
  };

  if (currentMember) {
    return (
      <main className="max-w-md mx-auto px-4 py-12">
        <div className="rounded-3xl bg-white/95 dark:bg-white/5 border border-[#D4AF37]/30 p-6 text-center space-y-4 shadow-lg">
          {currentMember.avatarUrl && (
            <img
              src={currentMember.avatarUrl}
              alt={currentMember.fullName}
              className="w-24 h-24 rounded-full object-cover mx-auto border-2 border-[#D4AF37]"
            />
          )}
          <div>
            <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">{currentMember.fullName}</h1>
            <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{currentMember.phone}</p>
          </div>

          {currentMember.approvalStatus === 'pending' && (
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 space-y-1">
              <Clock className="w-6 h-6 text-amber-600 mx-auto" />
              <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                {isAr ? 'حسابك في انتظار موافقة الأدمن' : 'Your account is pending admin approval'}
              </p>
              <p className="text-xs opacity-80">
                {isAr ? 'ستتمكن من استخدام جميع الميزات فور موافقة الإدارة.' : 'You will access all features once approved.'}
              </p>
            </div>
          )}

          {currentMember.approvalStatus === 'rejected' && (
            <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 space-y-1">
              <XCircle className="w-6 h-6 text-rose-600 mx-auto" />
              <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                {isAr ? 'تم رفض طلب الانضمام' : 'Your registration request was rejected'}
              </p>
            </div>
          )}

          {currentMember.approvalStatus === 'approved' && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 space-y-1">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto" />
              <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                {isAr ? 'حسابك مفعّل!' : 'Your account is approved!'}
              </p>
            </div>
          )}

          <div className="flex gap-2 justify-center pt-2">
            <button
              type="button"
              onClick={() => void refreshMember()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#5C162E] text-white text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{isAr ? 'تحديث الحالة' : 'Refresh Status'}</span>
            </button>
            <button
              type="button"
              onClick={signOutMember}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D4AF37]/40 text-xs font-bold"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-md mx-auto px-4 py-10 space-y-4">
      <div className="rounded-3xl bg-white/95 dark:bg-white/5 border border-[#D4AF37]/30 p-6 space-y-5 shadow-lg">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {isAr ? 'دخول / تسجيل الأعضاء' : 'Member Sign In / Register'}
          </h1>
          <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">
            {isAr ? 'بدون إيميل أو باسورد — بالاسم ورقم الواتساب والصورة الشخصية' : 'No email or password needed — Name, WhatsApp & Photo'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => { setMode('code'); setErrorMsg(''); }}
            className={`py-2 rounded-xl ${mode === 'code' ? 'bg-[#5C162E] text-white' : 'bg-black/5 dark:bg-white/10'}`}
          >
            {isAr ? 'دخول بالكود' : 'Code Login'}
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErrorMsg(''); }}
            className={`py-2 rounded-xl ${mode === 'register' ? 'bg-[#5C162E] text-white' : 'bg-black/5 dark:bg-white/10'}`}
          >
            {isAr ? 'تسجيل عضو جديد' : 'New Member'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {mode === 'code' ? (
            <>
              <div className="space-y-1">
                <label className="font-bold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#D4AF37]" />
                  <span>{isAr ? 'كود الدخول' : 'Access Code'}</span>
                </label>
                <input
                  type="text"
                  required
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="BSF-XXXXXX"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30 outline-none uppercase"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#D4AF37]" />
                  <span>{isAr ? 'كلمة المرور' : 'Password'}</span>
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#5C162E] text-white font-black text-sm hover:bg-[#7A1E3D] disabled:opacity-50"
              >
                {loading ? (isAr ? 'جاري الدخول...' : 'Signing In...') : (isAr ? 'دخول' : 'Sign In')}
              </button>
            </>
          ) : (
            <>
          <div className="space-y-1">
            <label className="font-bold flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#D4AF37]" />
              <span>{isAr ? 'الاسم الكامل' : 'Full Name'}</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isAr ? 'اكتب اسمك ثلاثي...' : 'Full name...'}
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30 outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#D4AF37]" />
              <span>{isAr ? 'رقم التليفون (واتساب)' : 'Phone Number (WhatsApp)'}</span>
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01xxxxxxxxx"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30 outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="font-bold flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#D4AF37]" />
              <span>{isAr ? 'الصورة الشخصية (إجبارية)' : 'Personal Photo (Required)'}</span>
            </label>
            <div className="flex items-center gap-3">
              {photoPreview && (
                <img src={photoPreview} alt="Preview" className="w-16 h-16 rounded-full object-cover border-2 border-[#D4AF37] shrink-0" />
              )}
              <label className="flex-1 min-h-[44px] flex flex-col items-center justify-center px-3 py-2 rounded-xl border border-dashed border-[#D4AF37] text-center cursor-pointer font-bold hover:bg-[#D4AF37]/10 touch-manipulation">
                {photoFile ? (
                  <>
                    <span className="text-emerald-700 dark:text-emerald-300 text-xs">
                      {isAr ? 'تم اختيار الصورة بنجاح' : 'Photo selected successfully'}
                    </span>
                    <span className="text-[11px] opacity-75 underline mt-0.5">
                      {isAr ? 'تغيير الصورة' : 'Change Photo'}
                    </span>
                  </>
                ) : (
                  <>
                    <span>{isAr ? 'اختيار صورة شخصية' : 'Choose Personal Photo'}</span>
                    <span className="text-[10px] opacity-65 font-normal" dir="ltr">JPG / PNG / WebP</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
              </label>
            </div>
            {!photoFile && (
              <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                {isAr ? 'يرجى رفع صورة شخصية لإتمام التسجيل' : 'Please upload a personal photo to complete registration'}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="font-bold flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#D4AF37]" />
              <span>{isAr ? 'كلمة المرور (للدخول السريع لاحقاً)' : 'Password (for quick login)'}</span>
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !photoFile}
            className="w-full py-3 rounded-xl bg-[#5C162E] text-white font-black text-sm hover:bg-[#7A1E3D] disabled:opacity-50"
          >
            {loading ? (isAr ? 'جاري التسجيل...' : 'Submitting...') : (isAr ? 'دخول / تسجيل' : 'Sign In / Register')}
          </button>
            </>
          )}
        </form>
      </div>

      <div className="text-center">
        <Link
          to="/admin/login"
          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4A3525]/60 dark:text-[#FAF6F0]/60 hover:text-[#5C162E]"
        >
          <Shield className="w-3 h-3" />
          <span>{isAr ? 'دخول الإدارة' : 'Admin Login'}</span>
        </Link>
      </div>
    </main>
  );
};
