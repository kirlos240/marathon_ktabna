import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User as UserIcon,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { authService } from '../services/authService';
import { dataService } from '../services/dataService';

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { config, setUser, setOnboardingOpen, lang, t } = useApp();

  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'signup';
  const [authTab, setAuthTab] = useState<'signup' | 'login'>(initialMode);

  // Signup fields
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const teams = dataService.getTeams();
  const [teamId, setTeamId] = useState(teams[0]?.id || '');

  // Login fields — both methods clearly on the same tactile card
  const [loginName, setLoginName] = useState('');
  const [loginWhatsapp, setLoginWhatsapp] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [playerCodeInput, setPlayerCodeInput] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const logoSrc = config.customLogoUrl || '/logo.png';

  useEffect(() => {
    if (!teamId && teams[0]?.id) {
      setTeamId(teams[0].id);
    }
  }, [teams, teamId]);

  useEffect(() => {
    const mode = searchParams.get('mode');
    if (mode === 'login' || mode === 'signup') setAuthTab(mode);
  }, [searchParams]);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || password.trim().length < 6) {
      setErrorMsg(
        lang === 'ar'
          ? 'برجاء إدخال البريد الإلكتروني وكلمة مرور لا تقل عن 6 أحرف.'
          : 'Please enter a valid Email and Password (min 6 chars).'
      );
      return;
    }

    const authRes = await authService.signUpWithEmail(email, password, name);
    if (authRes.error) {
      setErrorMsg(authRes.error);
      return;
    }

    const res = await dataService.signUp({ name, whatsapp, email, password, teamId });
    if (res.error === 'INVALID_FIELDS') {
      setErrorMsg(
        lang === 'ar'
          ? 'برجاء إدخال الاسم والواتساب وكلمة مرور لا تقل عن 6 أحرف.'
          : 'Please enter Name, WhatsApp, and Password (min 6 chars).'
      );
      return;
    }
    if (res.error === 'ALREADY_EXISTS') {
      setErrorMsg(
        lang === 'ar'
          ? 'هذا المتسابق مسجل بالفعل! سجّل دخولك بالأسفل أو بكود اللاعب.'
          : 'Runner already exists! Login with credentials or Player Code.'
      );
      return;
    }
    if (res.user) {
      setUser(res.user);
      setGeneratedCode(res.user.playerCode);
    }
  };

  const handleCredsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const found = await dataService.loginWithCredentialsAsync(
      loginName,
      loginWhatsapp,
      loginPassword
    );
    if (!found) {
      setErrorMsg(
        lang === 'ar'
          ? 'بيانات الدخول غير صحيحة. تأكد من الاسم والواتساب وكلمة المرور.'
          : 'Invalid credentials. Check Name, WhatsApp, and Password.'
      );
      return;
    }
    setUser(found);
    if (!found.onboardingSeen) setOnboardingOpen(true);
    navigate('/map');
  };

  const handleCodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const found = await dataService.loginWithPlayerCodeAsync(playerCodeInput);
    if (!found) {
      setErrorMsg(
        lang === 'ar'
          ? 'كود اللاعب غير موجود. تأكد من الكود المكون من 6 أحرف.'
          : 'Player Code not found.'
      );
      return;
    }
    setUser(found);
    if (!found.onboardingSeen) setOnboardingOpen(true);
    navigate('/map');
  };

  return (
    <main className="mx-auto max-w-xl px-3 sm:px-4 py-5 sm:py-8">
      <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-4 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-full skeuo-brass p-0.5 mb-3">
            <img
              src={logoSrc}
              alt={t.appFamily}
              className="w-full h-full rounded-full object-cover bg-[#F5EFE6]"
            />
          </div>
          <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084] skeuo-emboss-light">
            {t.authTitle}
          </h1>
        </div>

        {generatedCode ? (
          <div className="skeuo-leather skeuo-stitched rounded-2xl p-6 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#FAE084] mx-auto" />
            <h2 className="text-xl font-black text-[#FAE084]">{t.codeGeneratedTitle}</h2>
            <p className="text-sm text-[#E8DCC8]">{t.codeGeneratedDesc}</p>
            <p className="text-xs font-bold text-amber-300 bg-black/30 rounded-xl px-3 py-2">
              {lang === 'ar'
                ? 'ملاحظة: حسابك الآن في انتظار موافقة الأدمن (Approve) لتبدأ السباق.'
                : 'Note: Your account is now pending Admin approval before entering the race.'}
            </p>
            <div className="skeuo-brass rounded-2xl py-4 px-5 flex items-center justify-center gap-3">
              <span className="text-2xl font-black tracking-widest text-[#2C1A0E]" dir="ltr">
                {generatedCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedCode);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 2000);
                }}
                className="skeuo-btn skeuo-btn-maroon px-3 py-1.5 text-xs"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedCode ? t.copied : 'Copy'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setOnboardingOpen(true);
                navigate('/map');
              }}
              className="skeuo-btn skeuo-btn-gold w-full py-3.5 text-[15px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>{t.ctaContinue}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="skeuo-inset rounded-2xl p-1 grid grid-cols-2 gap-1 mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setErrorMsg(null);
                }}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer ${
                  authTab === 'signup'
                    ? 'skeuo-btn-maroon text-white'
                    : 'text-[#5A3E35] dark:text-[#D7C3AE]'
                }`}
              >
                {t.signupTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setErrorMsg(null);
                }}
                className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer ${
                  authTab === 'login'
                    ? 'skeuo-btn-maroon text-white'
                    : 'text-[#5A3E35] dark:text-[#D7C3AE]'
                }`}
              >
                {t.loginTab}
              </button>
            </div>

            {errorMsg && (
              <div className="mb-4 rounded-xl bg-rose-900/15 border border-rose-700/40 px-4 py-2.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                {errorMsg}
              </div>
            )}

            {authTab === 'signup' ? (
              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold mb-1.5">{t.fullName}</label>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <UserIcon className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1.5">{t.whatsapp}</label>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <Phone className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                      placeholder="01xxxxxxxxx"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1.5">{t.email}</label>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <Mail className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1.5">{t.password}</label>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <Lock className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold mb-1.5">{t.chooseTeam}</label>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <Users className="w-4 h-4 text-[#7C6055]" />
                    <select
                      value={teamId}
                      onChange={(e) => setTeamId(e.target.value)}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none dark:bg-[#140b0e]"
                    >
                      {teams.length === 0 ? (
                        <option value="">
                          {lang === 'ar'
                            ? '— سيتم تعيين الفريق من الإدارة لاحقاً —'
                            : '— Team will be assigned by Admin —'}
                        </option>
                      ) : (
                        teams.map((tm) => (
                          <option key={tm.id} value={tm.id}>
                            {lang === 'ar' ? tm.nameAr : tm.nameEn}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>

                <button type="submit" className="skeuo-btn skeuo-btn-maroon w-full py-3.5 text-sm">
                  <Sparkles className="w-4 h-4 text-[#FAE084]" />
                  <span>{t.submitSignup}</span>
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                {/* Method 1: Unique Player Code alone */}
                <form
                  onSubmit={handleCodeLogin}
                  className="skeuo-leather rounded-2xl p-4 space-y-3"
                >
                  <div className="text-xs font-black text-[#FAE084] flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4" />
                    <span>{t.loginMethodCode}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      required
                      dir="ltr"
                      maxLength={6}
                      value={playerCodeInput}
                      onChange={(e) => setPlayerCodeInput(e.target.value.toUpperCase())}
                      placeholder="K7M2OX"
                      className="flex-1 min-w-0 rounded-xl bg-black/35 border border-[#D4AF37]/40 px-3 py-2.5 text-base font-black tracking-widest uppercase text-[#FAE084] outline-none"
                    />
                    <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 sm:px-5 py-2.5 text-xs shrink-0">
                      {t.ctaLogin}
                    </button>
                  </div>
                </form>

                {/* Method 2: Name + WhatsApp + Password */}
                <form onSubmit={handleCredsLogin} className="space-y-3">
                  <div className="text-xs font-black text-[#5C162E] dark:text-[#FAE084]">
                    {t.loginMethodCreds}
                  </div>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <UserIcon className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="text"
                      required
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder={t.fullName}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <Phone className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={loginWhatsapp}
                      onChange={(e) => setLoginWhatsapp(e.target.value)}
                      placeholder={t.whatsapp}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                  <div className="skeuo-inset rounded-xl flex items-center px-3">
                    <Lock className="w-4 h-4 text-[#7C6055]" />
                    <input
                      type="password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={t.password}
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                  <button type="submit" className="skeuo-btn skeuo-btn-maroon w-full py-3 text-sm">
                    {t.submitLogin}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
};
