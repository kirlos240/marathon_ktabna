import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Mail, Sparkles, User as UserIcon } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { authService } from '../services/authService';

export const AuthPage: React.FC = () => {
  const { lang, refreshAuth } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNotice(null);
    try {
      const res =
        tab === 'signup'
          ? await authService.signUpWithEmail(email, password, fullName)
          : await authService.signInWithEmail(email, password);

      if (res.error) {
        setNotice(res.error);
        return;
      }
      if (res.needsEmailConfirmation) {
        setNotice(
          lang === 'ar'
            ? 'تم إنشاء الحساب في Supabase Auth وprofiles وuser_roles! يرجى تأكيد البريد الإلكتروني من رسالتك (أو تعطيل Confirm Email من إعدادات Supabase).'
            : 'Account created! Please check your email to confirm (or disable Confirm Email in Supabase Auth settings).'
        );
        return;
      }
      await refreshAuth();
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-3 sm:px-4 py-8 sm:py-12">
      <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full skeuo-brass p-0.5 mx-auto">
            <img
              src="/logo.png"
              alt="عيلة درس الكتاب"
              className="w-full h-full rounded-full object-cover bg-[#FAF6F0]"
            />
          </div>
          <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {lang === 'ar' ? 'حساب عيلة درس الكتاب' : 'Bible Study Family Account'}
          </h1>
        </div>

        <div className="skeuo-inset rounded-2xl p-1 grid grid-cols-2 gap-1 text-xs font-extrabold">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setNotice(null);
            }}
            className={`py-2.5 rounded-xl cursor-pointer ${
              tab === 'login' ? 'skeuo-btn-maroon text-white' : 'text-[#4A3525] dark:text-[#D7C3AE]'
            }`}
          >
            {lang === 'ar' ? 'تسجيل دخول' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setNotice(null);
            }}
            className={`py-2.5 rounded-xl cursor-pointer ${
              tab === 'signup' ? 'skeuo-btn-maroon text-white' : 'text-[#4A3525] dark:text-[#D7C3AE]'
            }`}
          >
            {lang === 'ar' ? 'حساب جديد' : 'Create Account'}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'signup' && (
            <div className="skeuo-inset rounded-xl flex items-center px-3">
              <UserIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                className="w-full bg-transparent px-3 py-3 text-sm font-bold outline-none"
              />
            </div>
          )}

          <div className="skeuo-inset rounded-xl flex items-center px-3">
            <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full bg-transparent px-3 py-3 text-sm font-bold outline-none"
            />
          </div>

          <div className="skeuo-inset rounded-xl flex items-center px-3">
            <KeyRound className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={lang === 'ar' ? 'كلمة المرور (6+ أحرف)' : 'Password (6+ chars)'}
              className="w-full bg-transparent px-3 py-3 text-sm font-bold outline-none"
            />
          </div>

          {notice && (
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 rounded-xl p-3">
              {notice}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="skeuo-btn skeuo-btn-maroon w-full py-3 text-sm"
          >
            <Sparkles className="w-4 h-4 text-[#FAE084]" />
            <span>
              {loading
                ? lang === 'ar'
                  ? 'جاري التنفيذ...'
                  : 'Processing...'
                : tab === 'signup'
                  ? lang === 'ar'
                    ? 'إنشاء الحساب'
                    : 'Create Account'
                  : lang === 'ar'
                    ? 'دخول'
                    : 'Sign In'}
            </span>
          </button>
        </form>
      </div>
    </main>
  );
};
