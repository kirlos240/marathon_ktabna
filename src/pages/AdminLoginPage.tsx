import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { authService } from '../services/authService';

const STRONG_PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export const AdminLoginPage: React.FC = () => {
  const { lang, refreshAuth } = useApp();
  const isAr = lang === 'ar';
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'signup' && !STRONG_PASSWORD_RE.test(password)) {
      setErrorMsg(
        isAr
          ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي على حرف كبير وصغير ورقم ورمز خاص'
          : 'Password must be 8+ chars with uppercase, lowercase, number & special char'
      );
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await authService.signInAdminWithEmail(email, password)
          : await authService.signUpAdminWithEmail(email, password, fullName);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      await refreshAuth();
      navigate('/admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-12">
      <div className="rounded-3xl bg-white/95 dark:bg-white/5 border border-[#D4AF37]/30 p-6 space-y-5 shadow-lg">
        <div className="text-center space-y-1">
          <Shield className="w-10 h-10 mx-auto text-[#5C162E] dark:text-[#D4AF37]" />
          <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {isAr ? 'دخول الإدارة (Supabase Auth)' : 'Admin Portal Login'}
          </h1>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-xl ${mode === 'login' ? 'bg-[#5C162E] text-white' : 'bg-black/5 dark:bg-white/10'}`}
          >
            {isAr ? 'تسجيل الدخول' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`py-2 rounded-xl ${mode === 'signup' ? 'bg-[#5C162E] text-white' : 'bg-black/5 dark:bg-white/10'}`}
          >
            {isAr ? 'حساب أدمن جديد' : 'New Admin'}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === 'signup' && (
            <>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
                className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={isAr ? 'رقم التليفون' : 'Phone Number'}
                className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
              />
            </>
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={isAr ? 'البريد الإلكتروني' : 'Email'}
            className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
          />
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isAr ? 'كلمة المرور' : 'Password'}
            className="w-full px-3 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-white dark:bg-black/30"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#5C162E] text-white font-black text-sm hover:bg-[#7A1E3D] disabled:opacity-50"
          >
            {loading ? '...' : mode === 'login' ? (isAr ? 'دخول' : 'Sign In') : (isAr ? 'إنشاء حساب' : 'Create Account')}
          </button>
        </form>
      </div>
    </main>
  );
};
