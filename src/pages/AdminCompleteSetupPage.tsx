import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Shield, XCircle } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabaseClient';

const STRONG_PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export const AdminCompleteSetupPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { lang, refreshAuth } = useApp();
  const isAr = lang === 'ar';
  const navigate = useNavigate();

  const [memberInfo, setMemberInfo] = useState<{ fullName: string; phone: string; avatarUrl: string } | null>(null);
  const [verifyError, setVerifyError] = useState('');
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const verify = async () => {
      if (!token || !supabase) {
        setVerifyError(isAr ? 'رابط الدعوة غير صالح' : 'Invalid invite link');
        setLoading(false);
        return;
      }
      const { data, error } = await supabase.rpc('verify_admin_invite', { p_token: token });
      if (error || !data) {
        setVerifyError(error?.message || (isAr ? 'الدعوة منتهية أو مستخدمة بالفعل' : 'Invite expired or already used'));
      } else {
        setMemberInfo({
          fullName: data.full_name || '',
          phone: data.phone || '',
          avatarUrl: data.avatar_url || '',
        });
      }
      setLoading(false);
    };
    void verify();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!STRONG_PASSWORD_RE.test(password)) {
      setSubmitError(
        isAr
          ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وصغير ورقم ورمز خاص'
          : 'Password must be 8+ chars with uppercase, lowercase, number & special char'
      );
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError(isAr ? 'كلمتا المرور غير متطابقتين' : 'Passwords do not match');
      return;
    }
    if (!supabase) return;

    setSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: memberInfo?.fullName || '' } },
      });
      if (error) throw error;
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setSubmitError(isAr ? 'هذا البريد الإلكتروني مسجل مسبقاً؛ يرجى استخدام بريد آخر.' : 'This email is already registered; please use another email.');
        return;
      }
      if (!data.session) {
        setSubmitError(isAr ? 'تم إنشاء الحساب، يرجى تأكيد البريد الإلكتروني ثم تسجيل الدخول' : 'Account created; please confirm email then sign in');
        return;
      }
      const { error: compErr } = await supabase.rpc('complete_admin_invite', {
        p_token: token,
        p_email: email.trim(),
      });
      if (compErr) throw compErr;
      await refreshAuth();
      navigate('/admin');
    } catch (err: any) {
      setSubmitError(err?.message || 'Setup failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <main className="max-w-md mx-auto px-4 py-16 text-center text-sm">{isAr ? 'جاري التحقق من الدعوة...' : 'Verifying invite...'}</main>;
  }

  if (verifyError || !memberInfo) {
    return (
      <main className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
        <XCircle className="w-12 h-12 mx-auto text-rose-500" />
        <h1 className="text-lg font-bold text-rose-600">{verifyError}</h1>
      </main>
    );
  }

  return (
    <main className="max-w-md mx-auto px-4 py-10">
      <div className="rounded-3xl bg-white/95 dark:bg-white/5 border border-[#D4AF37]/30 p-6 space-y-5 shadow-lg">
        <div className="text-center space-y-2">
          {memberInfo.avatarUrl ? (
            <img src={memberInfo.avatarUrl} alt={memberInfo.fullName} className="w-20 h-20 rounded-full object-cover mx-auto border-2 border-[#D4AF37]" />
          ) : (
            <Shield className="w-10 h-10 mx-auto text-[#5C162E] dark:text-[#D4AF37]" />
          )}
          <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">{memberInfo.fullName}</h1>
          <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">
            {memberInfo.phone} · {isAr ? 'إكمال تفعيل حساب الإدارة' : 'Complete Admin Setup'}
          </p>
        </div>

        {submitError && (
          <div className="p-3 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isAr ? 'البريد الإلكتروني للأدمن' : 'Admin Email'}
            className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isAr ? 'كلمة مرور قوية' : 'Strong Password'}
            className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
          />
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
            className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#5C162E] text-white font-black text-sm hover:bg-[#7A1E3D] disabled:opacity-50"
          >
            {submitting ? '...' : (isAr ? 'تفعيل حساب الأدمن' : 'Activate Admin Account')}
          </button>
        </form>
      </div>
    </main>
  );
};
