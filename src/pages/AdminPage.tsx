import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Flag,
  Heart,
  KeyRound,
  Lock,
  LogOut,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  Unlock,
  Upload,
  User as UserIcon,
  UserCheck,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SeasonalTheme, useSeason } from '../contexts/SeasonContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { authService } from '../services/authService';
import { dataService } from '../services/dataService';
import {
  AdminPermissionKey,
  AdminPermissions,
  AdminSession,
  QuestionType,
  QuizQuestion,
  Stage,
  StageVisibilityMode,
  TaskItem,
  TeamChatMessage,
  UserRole,
  VerseLine,
} from '../types/models';
import { getScheduledDateStr } from '../utils/dateEngine';
import { decryptForPrimaryAdmin } from '../utils/passwordCrypto';

type AdminTab = 'schedule' | 'stages' | 'customization' | 'teams' | 'players' | 'admins';

const ADMIN_SESSION_KEY = 'mk_admin_session_obj_v1';

const PERMISSION_META: Array<{ key: AdminPermissionKey; labelAr: string; labelEn: string }> = [
  { key: 'schedule', labelAr: 'الجدول وفتح المراحل', labelEn: 'Schedule & Unlocking' },
  { key: 'stages', labelAr: 'المراحل والأصحاحات والأسئلة', labelEn: 'Stages, Chapters & Quiz' },
  { key: 'customization', labelAr: 'الرتب والمتجر والكوبونات', labelEn: 'Ranks, Store & Coupons' },
  { key: 'teams', labelAr: 'الفرق والدردشة', labelEn: 'Teams & Chat' },
  { key: 'players', labelAr: 'موافقة وحذف المتسابقين والمراجعة', labelEn: 'Approvals, Players & Inbox' },
  { key: 'branding', labelAr: 'الشعار والخلفية', labelEn: 'Logo & Background' },
];

const DEFAULT_SUB_PERMS: AdminPermissions = {
  schedule: false,
  stages: true,
  customization: false,
  teams: true,
  players: true,
  branding: false,
};

export const AdminPage: React.FC = () => {
  const { config, setConfig, refreshConfig, stages, refreshStages, lang, t, messages, refreshMessages } =
    useApp();
  const { settings: seasonSettings, updateSettings: updateSeasonSettings, uploadSeasonalBg } =
    useSeason();

  const [session, setSession] = useState<AdminSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
      return raw ? (JSON.parse(raw) as AdminSession) : null;
    } catch {
      return null;
    }
  });
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authGateMode, setAuthGateMode] = useState<'supabase' | 'legacy'>('supabase');
  const [supaAuthTab, setSupaAuthTab] = useState<'login' | 'signup'>('login');
  const [supaEmail, setSupaEmail] = useState('');
  const [supaPassword, setSupaPassword] = useState('');
  const [supaFullName, setSupaFullName] = useState('');
  const [supaNotice, setSupaNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [gateError, setGateError] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('schedule');
  const [toast, setToast] = useState<string | null>(null);

  // Co-Admin Manager state (Primary Admin only)
  const [selectedPromoteUserId, setSelectedPromoteUserId] = useState('');
  const [subDisplayName, setSubDisplayName] = useState('');
  const [subUsername, setSubUsername] = useState('');
  const [subPassword, setSubPassword] = useState('');
  const [subPerms, setSubPerms] = useState<AdminPermissions>(DEFAULT_SUB_PERMS);
  const [lastCreatedCreds, setLastCreatedCreds] = useState<{
    displayName: string;
    username: string;
    password: string;
  } | null>(null);
  const [decryptedSubPasswords, setDecryptedSubPasswords] = useState<Record<string, string>>({});
  const [subResetDrafts, setSubResetDrafts] = useState<Record<string, string>>({});

  // Schedule & Global Controls state
  const [newAdminUser, setNewAdminUser] = useState(config.adminUsername);
  const [newAdminPass, setNewAdminPass] = useState('');

  // Stage Editor state
  const [editingStageId, setEditingStageId] = useState<number>(stages[0]?.id || 1);
  const [editingStage, setEditingStage] = useState<Stage | null>(
    stages[0] ? JSON.parse(JSON.stringify(stages[0])) : null
  );
  const [pasteChapterText, setPasteChapterText] = useState('');
  const [newStageModalOpen, setNewStageModalOpen] = useState(false);
  const [newStageDay, setNewStageDay] = useState((stages[stages.length - 1]?.dayNumber || 0) + 1);
  const [newStageTitleAr, setNewStageTitleAr] = useState('');
  const [newStageTitleEn, setNewStageTitleEn] = useState('');
  const [newStageRefAr, setNewStageRefAr] = useState('');
  const [newStageIsBoss, setNewStageIsBoss] = useState(false);

  const [reports, setReports] = useState(() => dataService.getReports());

  // Customization & Store/Coupons/Tasks state
  const [storeItems, setStoreItems] = useState(() => dataService.getStoreItems());
  const [coupons, setCoupons] = useState(() => dataService.getCoupons());
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponTalents, setNewCouponTalents] = useState(25);
  const [newCouponPoints, setNewCouponPoints] = useState(100);
  const [tasks, setTasks] = useState<TaskItem[]>(() => dataService.getTasks());
  const [newTaskTitleAr, setNewTaskTitleAr] = useState('');
  const [newTaskDescAr, setNewTaskDescAr] = useState('');
  const [newTaskType, setNewTaskType] = useState<'daily' | 'bonus'>('daily');
  const [newTaskCheck, setNewTaskCheck] = useState<TaskItem['checkType']>('reading_count');
  const [newTaskTarget, setNewTaskTarget] = useState(1);
  const [newTaskPts, setNewTaskPts] = useState(80);
  const [newTaskTalents, setNewTaskTalents] = useState(10);

  // Teams & Team Chat state
  const [teams, setTeams] = useState(() => dataService.getTeams());
  const [newTeamNameAr, setNewTeamNameAr] = useState('');
  const [newTeamNameEn, setNewTeamNameEn] = useState('');
  const [newTeamMottoAr, setNewTeamMottoAr] = useState('تشدد وتشجع');
  const [newTeamLogo, setNewTeamLogo] = useState('/logo.png');
  const [chatTeamId, setChatTeamId] = useState(teams[0]?.id || '');
  const [teamMsgs, setTeamMsgs] = useState<TeamChatMessage[]>(() =>
    teams[0] ? dataService.getTeamMessages(teams[0].id) : []
  );
  const [adminChatDraft, setAdminChatDraft] = useState('');

  // Players & Approvals & Inbox state
  const [users, setUsers] = useState(() => dataService.getAllUsers());
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [refreshingPlayers, setRefreshingPlayers] = useState(false);

  const handleRefreshFromCloud = async () => {
    setRefreshingPlayers(true);
    try {
      await dataService.hydrateFromSupabase();
      refreshConfig();
      refreshStages();
      refreshMessages();
      setUsers(dataService.getAllUsers());
      setTeams(dataService.getTeams());
      setReports(dataService.getReports());
    } finally {
      setRefreshingPlayers(false);
    }
  };

  // Auto-sync latest pending players whenever Admin opens Players tab
  useEffect(() => {
    if (session && activeTab === 'players') {
      void handleRefreshFromCloud();
    }
  }, [activeTab, Boolean(session)]);

  // Decrypt Co-Admin passwords strictly for Primary Admin display
  useEffect(() => {
    if (!session?.isPrimary || config.subAdmins.length === 0) {
      setDecryptedSubPasswords({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const entries = await Promise.all(
        config.subAdmins.map(async (s) => {
          const dec = await decryptForPrimaryAdmin(s.encryptedPassword);
          return [s.id, dec] as const;
        })
      );
      if (cancelled) return;
      const map: Record<string, string> = {};
      for (const [id, val] of entries) {
        if (val) map[id] = val;
      }
      setDecryptedSubPasswords(map);
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.isPrimary, config.subAdmins]);

  // Sync admin lists after initial Supabase hydration completes
  useEffect(() => {
    setUsers(dataService.getAllUsers());
    const nextTeams = dataService.getTeams();
    setTeams(nextTeams);
    if (!chatTeamId && nextTeams[0]?.id) {
      setChatTeamId(nextTeams[0].id);
      setTeamMsgs(dataService.getTeamMessages(nextTeams[0].id));
    }
    setReports(dataService.getReports());
    setStoreItems(dataService.getStoreItems());
    setCoupons(dataService.getCoupons());
    setTasks(dataService.getTasks());
  }, [config, stages, chatTeamId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setGateError(false);
    try {
      const authSession = await dataService.authenticateAdminAsync(usernameInput, passwordInput);
      refreshConfig();
      refreshStages();
      setUsers(dataService.getAllUsers());
      if (authSession) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(authSession));
        setSession(authSession);
        setGateError(false);
        const order: Array<'schedule' | 'stages' | 'customization' | 'teams' | 'players'> = [
          'schedule',
          'stages',
          'customization',
          'teams',
          'players',
        ];
        const firstPermitted = order.find((k) =>
          k === 'schedule'
            ? authSession.permissions.schedule || authSession.permissions.branding
            : authSession.permissions[k]
        );
        if (firstPermitted) setActiveTab(firstPermitted);
      } else {
        setGateError(true);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleSupabaseAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);
    setGateError(false);
    setSupaNotice(null);
    try {
      const res =
        supaAuthTab === 'signup'
          ? await authService.signUpAdminWithEmail(supaEmail, supaPassword, supaFullName)
          : await authService.signInAdminWithEmail(supaEmail, supaPassword);

      if (res.error) {
        setSupaNotice(res.error);
        return;
      }
      if (res.needsEmailConfirmation) {
        setSupaNotice(
          lang === 'ar'
            ? 'تم إنشاء الحساب في Authentication وprofiles وuser_roles! يرجى تأكيد الإيميل من رسالتك (أو تعطيل Confirm Email من إعدادات Supabase Auth).'
            : 'Account created in Auth, profiles & user_roles! Please confirm your email (or disable Confirm Email in Supabase Auth settings).'
        );
        return;
      }
      if (res.profile) {
        if (res.profile.role === 'member') {
          setSupaNotice(
            lang === 'ar'
              ? `تم تسجيل الدخول (${res.profile.email}) بدور member. يجب ترقية الدور إلى admin أو super_admin في جدول user_roles للدخول للوحة الإدارة.`
              : `Signed in as member (${res.profile.email}). Promote role to admin or super_admin in user_roles to access /admin.`
          );
          return;
        }
        const isPrimary = res.profile.role === 'super_admin';
        const authSession: AdminSession = {
          isPrimary,
          adminId: res.profile.id,
          displayName: res.profile.fullName,
          username: res.profile.email,
          permissions: {
            schedule: isPrimary || res.profile.role === 'admin',
            stages: true,
            customization: isPrimary,
            teams: true,
            players: true,
            branding: isPrimary,
          },
        };
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(authSession));
        setSession(authSession);
        refreshConfig();
        refreshStages();
        setUsers(dataService.getAllUsers());
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleAdminLogout = () => {
    void authService.signOut();
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setSession(null);
    setUsernameInput('');
    setPasswordInput('');
  };

  const handleSelectStageToEdit = (id: number) => {
    setEditingStageId(id);
    const found = stages.find((s) => s.id === id);
    if (found) setEditingStage(JSON.parse(JSON.stringify(found)));
  };

  const handleSaveStage = () => {
    if (!editingStage) return;
    dataService.updateStage(editingStage);
    refreshStages();
    showToast(
      lang === 'ar' ? `تم حفظ المرحلة ${editingStage.dayNumber}` : `Saved Stage ${editingStage.dayNumber}`
    );
  };

  const handleCreateNewStage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStageTitleAr.trim()) return;
    const dayNum = Number(newStageDay) || stages.length + 1;
    const updatedList = dataService.addStage({
      dayNumber: dayNum,
      visibilityMode: 'auto',
      isBoss: newStageIsBoss,
      bossTitleAr: newStageIsBoss ? `تحدي الزعيم #${dayNum}` : undefined,
      bossTitleEn: newStageIsBoss ? `Boss Challenge #${dayNum}` : undefined,
      titleAr: newStageTitleAr.trim(),
      titleEn: newStageTitleEn.trim() || newStageTitleAr.trim(),
      themeAr: 'تأمل يومي في كلمة الله',
      themeEn: 'Daily Reflection in God’s Word',
      storyAr: `مرحلة اليوم ${dayNum}: ${newStageTitleAr.trim()}`,
      storyEn: `Day ${dayNum}: ${newStageTitleEn.trim() || newStageTitleAr.trim()}`,
      reading: {
        stageId: dayNum,
        referenceAr: newStageRefAr.trim() || 'مزمور 119 : 9',
        referenceEn: newStageRefAr.trim() || 'Psalm 119:9',
        titleAr: newStageTitleAr.trim(),
        titleEn: newStageTitleEn.trim() || newStageTitleAr.trim(),
        verses: [
          {
            number: 1,
            textAr: 'بِمَ يُزَكِّي الشَّابُّ طَرِيقَهُ؟ بِحِفْظِهِ إِيَّاهُ حَسَبَ كَلاَمِكَ.',
            textEn: 'How can a young person stay on the path of purity? By living according to your word.',
          },
        ],
      },
      questions: [
        {
          id: `q-custom-${Date.now()}-1`,
          questionAr: `سؤال المرحلة ${dayNum}`,
          questionEn: `Stage ${dayNum} Question`,
          choicesAr: ['الإجابة الصحيحة', 'اختيار ب', 'اختيار ج'],
          choicesEn: ['Correct Answer', 'Choice B', 'Choice C'],
          correctIndex: 0,
          isWeaknessPoint: true,
          explanationAr: 'أحسنت!',
          explanationEn: 'Well done!',
        },
      ],
      witness: {
        id: `witness-custom-${Date.now()}`,
        stageId: dayNum,
        nameAr: 'شاهد الإيمان',
        nameEn: 'Witness of Faith',
        titleAr: newStageTitleAr.trim(),
        titleEn: newStageTitleEn.trim() || newStageTitleAr.trim(),
        verseRefAr: newStageRefAr.trim() || 'مزمور 119 : 9',
        verseRefEn: newStageRefAr.trim() || 'Psalm 119:9',
        quoteAr: 'سِرَاجٌ لِرِجْلِي كَلاَمُكَ وَنُورٌ لِسَبِيلِي.',
        quoteEn: 'Your word is a lamp for my feet.',
        badgeColor: '#5C162E',
      },
      readingPoints: 35,
      readingTalents: 5,
      basePoints: newStageIsBoss ? 180 : 115,
      baseTalents: newStageIsBoss ? 30 : 15,
    });

    refreshStages();
    const created = updatedList[updatedList.length - 1];
    if (created) {
      setEditingStageId(created.id);
      setEditingStage(JSON.parse(JSON.stringify(created)));
    }
    setNewStageTitleAr('');
    setNewStageTitleEn('');
    setNewStageRefAr('');
    setNewStageIsBoss(false);
    setNewStageDay(dayNum + 1);
    setNewStageModalOpen(false);
    showToast(lang === 'ar' ? 'تمت إضافة المرحلة الجديدة!' : 'New stage added!');
  };

  const handleDeleteStage = (id: number) => {
    const remaining = dataService.deleteStage(id);
    refreshStages();
    if (remaining[0]) {
      setEditingStageId(remaining[0].id);
      setEditingStage(JSON.parse(JSON.stringify(remaining[0])));
    } else {
      setEditingStage(null);
    }
    showToast(lang === 'ar' ? 'تم حذف المرحلة' : 'Stage deleted');
  };

  const handleSplitPasteChapter = () => {
    if (!editingStage || !pasteChapterText.trim()) return;
    const lines = pasteChapterText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const verses: VerseLine[] = lines.map((line, i) => ({
      number: i + 1,
      textAr: line,
      textEn: line,
    }));
    setEditingStage({
      ...editingStage,
      reading: {
        ...editingStage.reading,
        verses,
      },
    });
    setPasteChapterText('');
    showToast(
      lang === 'ar'
        ? `تم تقسيم الأصحاح إلى ${verses.length} آية`
        : `Split chapter into ${verses.length} verses`
    );
  };

  const handleAddQuestion = () => {
    if (!editingStage) return;
    const newQ: QuizQuestion = {
      id: `q-${editingStage.id}-${Date.now()}`,
      questionType: 'mcq',
      questionAr: 'سؤال جديد...',
      questionEn: 'New question...',
      choicesAr: ['الخيار أ', 'الخيار ب', 'الخيار ج'],
      choicesEn: ['Choice A', 'Choice B', 'Choice C'],
      correctIndex: 0,
      correctAnswerAr: '',
      correctAnswerEn: '',
      isWeaknessPoint: false,
      explanationAr: 'الشرح...',
      explanationEn: 'Explanation...',
    };
    setEditingStage({
      ...editingStage,
      questions: [...editingStage.questions, newQ],
    });
  };

  const handleUploadAsset = async (
    file: File | undefined,
    target: 'logo' | 'bg' | 'teamLogo'
  ) => {
    if (!file) return;
    const url = await dataService.uploadAssetFile(file, target);
    if (target === 'logo') {
      setConfig({ ...config, customLogoUrl: url });
      showToast(lang === 'ar' ? 'تم تحديث شعار التطبيق' : 'Updated App Logo');
    } else if (target === 'bg') {
      setConfig({ ...config, customBgUrl: url });
      showToast(lang === 'ar' ? 'تم تحديث الخلفية' : 'Updated App Background');
    } else {
      setNewTeamLogo(url);
    }
  };

  // Live-resolve permissions in case Main Admin updated a Co-Admin while logged in
  const activeSub =
    session && !session.isPrimary
      ? config.subAdmins.find((s) => s.id === session.adminId)
      : null;

  const fallbackAdminUser =
    session && !session.isPrimary && !activeSub
      ? users.find(
          (u) => u.id === session.adminId && u.role === 'admin' && u.approvalStatus !== 'rejected'
        )
      : null;

  const isSessionValid = Boolean(
    session && (session.isPrimary || (activeSub && activeSub.active) || fallbackAdminUser)
  );

  if (!isSessionValid || !session) {
    return (
      <main className="mx-auto max-w-md px-3 sm:px-4 py-8 sm:py-12">
        <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-7 text-center space-y-5">
          <div className="w-16 h-16 rounded-full skeuo-maroon-panel flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-[#FAE084]" />
          </div>
          <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {t.adminGateTitle}
          </h1>
          <p className="text-xs text-[#7C6055] dark:text-[#D7C3AE]">{t.adminGateDesc}</p>

          <div className="skeuo-inset rounded-2xl p-1 grid grid-cols-2 gap-1 text-xs font-extrabold">
            <button
              type="button"
              onClick={() => {
                setAuthGateMode('supabase');
                setGateError(false);
                setSupaNotice(null);
              }}
              className={`py-2 rounded-xl cursor-pointer ${
                authGateMode === 'supabase' ? 'skeuo-btn-maroon text-white' : 'text-[#5A3E35] dark:text-[#D7C3AE]'
              }`}
            >
              {lang === 'ar' ? 'Supabase Auth (إيميل)' : 'Supabase Auth'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthGateMode('legacy');
                setGateError(false);
                setSupaNotice(null);
              }}
              className={`py-2 rounded-xl cursor-pointer ${
                authGateMode === 'legacy' ? 'skeuo-btn-maroon text-white' : 'text-[#5A3E35] dark:text-[#D7C3AE]'
              }`}
            >
              {lang === 'ar' ? 'دخول سريع (Username)' : 'Username Login'}
            </button>
          </div>

          {authGateMode === 'supabase' ? (
            <form onSubmit={handleSupabaseAdminAuth} className="space-y-3">
              <div className="flex justify-center gap-2 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setSupaAuthTab('login')}
                  className={`px-3 py-1 rounded-lg cursor-pointer ${
                    supaAuthTab === 'login' ? 'skeuo-brass text-[#2C1A0E]' : 'opacity-70'
                  }`}
                >
                  {lang === 'ar' ? 'تسجيل دخول' : 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => setSupaAuthTab('signup')}
                  className={`px-3 py-1 rounded-lg cursor-pointer ${
                    supaAuthTab === 'signup' ? 'skeuo-brass text-[#2C1A0E]' : 'opacity-70'
                  }`}
                >
                  {lang === 'ar' ? 'إنشاء حساب أدمن' : 'Sign Up'}
                </button>
              </div>

              {supaAuthTab === 'signup' && (
                <div className="skeuo-inset rounded-xl flex items-center px-3">
                  <UserIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <input
                    type="text"
                    required
                    value={supaFullName}
                    onChange={(e) => setSupaFullName(e.target.value)}
                    placeholder={lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
                    className="w-full min-w-0 bg-transparent px-3 py-3 text-sm font-bold outline-none"
                  />
                </div>
              )}

              <div className="skeuo-inset rounded-xl flex items-center px-3">
                <UserIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <input
                  type="email"
                  required
                  dir="ltr"
                  value={supaEmail}
                  onChange={(e) => setSupaEmail(e.target.value)}
                  placeholder="admin@church.org"
                  className="w-full min-w-0 bg-transparent px-3 py-3 text-sm font-bold outline-none"
                />
              </div>

              <div className="skeuo-inset rounded-xl flex items-center px-3">
                <KeyRound className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <input
                  type="password"
                  required
                  minLength={6}
                  dir="ltr"
                  value={supaPassword}
                  onChange={(e) => setSupaPassword(e.target.value)}
                  placeholder={lang === 'ar' ? 'كلمة المرور (6+ أحرف)' : 'Password (6+ chars)'}
                  className="w-full min-w-0 bg-transparent px-3 py-3 text-sm font-bold outline-none"
                />
              </div>

              {supaNotice && (
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-500/10 rounded-xl p-2.5">
                  {supaNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="skeuo-btn skeuo-btn-maroon w-full py-3 text-sm"
              >
                <Shield className="w-4 h-4 text-[#FAE084]" />
                <span>
                  {verifying
                    ? lang === 'ar'
                      ? 'جاري التنفيذ...'
                      : 'Processing...'
                    : supaAuthTab === 'signup'
                      ? lang === 'ar'
                        ? 'تسجيل حساب جديد'
                        : 'Create Account'
                      : t.adminAccessBtn}
                </span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleUnlock} className="space-y-3">
            <div className="skeuo-inset rounded-xl flex items-center px-3">
              <UserIcon className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <input
                type="text"
                required
                dir="ltr"
                autoCapitalize="none"
                autoCorrect="off"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder={lang === 'ar' ? 'اسم المستخدم (Username)' : 'Admin Username'}
                className="w-full min-w-0 bg-transparent px-3 py-3 text-sm font-bold outline-none"
              />
            </div>

            <div className="skeuo-inset rounded-xl flex items-center px-3">
              <KeyRound className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <input
                type="password"
                required
                dir="ltr"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={lang === 'ar' ? 'كلمة المرور (Password)' : 'Admin Password'}
                className="w-full min-w-0 bg-transparent px-3 py-3 text-sm font-bold outline-none"
              />
            </div>

            {gateError && (
              <p className="text-xs font-bold text-rose-700 dark:text-rose-400">
                {lang === 'ar'
                  ? 'اسم المستخدم أو كلمة المرور غير صحيحة'
                  : 'Invalid username or password'}
              </p>
            )}
              <button
                type="submit"
                disabled={verifying}
                className="skeuo-btn skeuo-btn-maroon w-full py-3 text-sm"
              >
                <Shield className="w-4 h-4 text-[#FAE084]" />
                <span>
                  {verifying
                    ? lang === 'ar'
                      ? 'جاري التحقق...'
                      : 'Verifying...'
                    : t.adminAccessBtn}
                </span>
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  const effectivePerms: AdminPermissions = session.isPrimary
    ? {
        schedule: true,
        stages: true,
        customization: true,
        teams: true,
        players: true,
        branding: true,
      }
    : activeSub
      ? activeSub.permissions
      : session.permissions;

  const pendingUsers = users.filter((u) => u.approvalStatus === 'pending');

  const allAdminTabs: Array<{
    id: AdminTab;
    labelAr: string;
    labelEn: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
    allowed: boolean;
  }> = [
    {
      id: 'schedule',
      labelAr: 'الجدول والتحكم',
      labelEn: 'Schedule & Controls',
      icon: Calendar,
      allowed: effectivePerms.schedule || effectivePerms.branding || session.isPrimary,
    },
    {
      id: 'stages',
      labelAr: 'المراحل والأصحاحات',
      labelEn: 'Stages & Chapters',
      icon: BookOpen,
      allowed: effectivePerms.stages,
    },
    {
      id: 'customization',
      labelAr: 'الرتب والمتجر',
      labelEn: 'Ranks & Store',
      icon: ShoppingBag,
      allowed: effectivePerms.customization,
    },
    {
      id: 'teams',
      labelAr: 'الفرق والدردشة',
      labelEn: 'Teams & Chat',
      icon: MessageCircle,
      allowed: effectivePerms.teams,
    },
    {
      id: 'players',
      labelAr: 'الموافقات والمراجعة',
      labelEn: 'Approvals & Review',
      icon: Users,
      badge: pendingUsers.length,
      allowed: effectivePerms.players,
    },
    {
      id: 'admins',
      labelAr: 'الأدمن والصلاحيات',
      labelEn: 'Co-Admins & Perms',
      icon: Shield,
      badge: config.subAdmins.length,
      allowed: session.isPrimary,
    },
  ];

  const adminTabs = allAdminTabs.filter((tb) => tb.allowed);
  const currentTab: AdminTab = adminTabs.some((tb) => tb.id === activeTab)
    ? activeTab
    : adminTabs[0]?.id || 'schedule';

  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-4 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* Header Banner (No manual Supabase sync button) */}
      <section className="skeuo-maroon-panel skeuo-stitched rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl skeuo-brass flex items-center justify-center">
            <Shield className="w-6 h-6 text-[#2C1A0E]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-[#FAE084]">{t.adminGateTitle}</h1>
              <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-[10px] font-black">
                {session.isPrimary
                  ? lang === 'ar'
                    ? 'الأدمن الأساسي'
                    : 'Primary Admin'
                  : `${lang === 'ar' ? 'أدمن مساعد:' : 'Co-Admin:'} ${session.displayName}`}
              </span>
            </div>
            <p className="text-xs text-[#E8DCC8]">
              {isSupabaseConfigured
                ? lang === 'ar'
                  ? 'متصل بسحابة Supabase تلقائياً'
                  : 'Supabase Cloud Auto-Sync Active'
                : lang === 'ar'
                  ? 'وضع التخزين المحلي التلقائي'
                  : 'Local Storage Mode'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {effectivePerms.stages && (
            <button
              type="button"
              onClick={() => setNewStageModalOpen(true)}
              className="skeuo-btn skeuo-btn-gold px-3.5 py-2 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'إضافة مرحلة جديدة' : 'Add New Stage'}</span>
            </button>
          )}

          {effectivePerms.schedule && (
            <>
              <button
                type="button"
                onClick={() => {
                  dataService.openAllPassedDays(config.marathonStartDate);
                  refreshStages();
                  showToast(lang === 'ar' ? 'تم فتح كل الأيام الماضية' : 'Opened all passed days');
                }}
                className="skeuo-btn skeuo-btn-parchment px-3.5 py-2 text-xs"
              >
                <Unlock className="w-3.5 h-3.5 text-[#5C162E]" />
                <span>{lang === 'ar' ? 'فتح الأيام الماضية' : 'Open Passed Days'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  dataService.unlockAll43Stages();
                  setConfig({ ...config, unlockAllOverride: true });
                  refreshStages();
                  showToast(lang === 'ar' ? 'تم فتح كل المراحل' : 'Unlocked all stages');
                }}
                className="skeuo-btn skeuo-btn-parchment px-3.5 py-2 text-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#5C162E]" />
                <span>{lang === 'ar' ? 'فتح كل المراحل' : 'Unlock All Stages'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleAdminLogout}
            className="skeuo-btn bg-rose-900 text-white border border-rose-500 px-3 py-2 text-xs"
            title={t.navLogout}
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 skeuo-brass px-5 py-2.5 rounded-2xl text-xs font-black text-[#2C1A0E] shadow-2xl">
          {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="skeuo-inset rounded-2xl p-1.5 flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5">
        {adminTabs.map((tab) => {
          const Icon = tab.icon;
          const active = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 whitespace-nowrap sm:flex-1 sm:min-w-[130px] py-2 sm:py-2.5 px-3 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                active ? 'skeuo-btn-maroon text-white' : 'text-[#5A3E35] dark:text-[#D7C3AE]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{lang === 'ar' ? tab.labelAr : tab.labelEn}</span>
              {Boolean(tab.badge) && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#2C1A0E] text-[10px] font-black">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCHEDULE & GLOBAL CONTROLS */}
      {currentTab === 'schedule' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
                <Settings className="w-5 h-5" />
                <span>{lang === 'ar' ? 'تاريخ البداية وكلمة المرور' : 'Start Date & Password'}</span>
              </h2>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-extrabold mb-1">
                    {lang === 'ar' ? 'تاريخ بدء الماراثون (اليوم 1)' : 'Marathon Start Date (Day 1)'}
                  </label>
                  <input
                    type="date"
                    value={config.marathonStartDate}
                    onChange={(e) => {
                      setConfig({ ...config, marathonStartDate: e.target.value });
                      showToast(lang === 'ar' ? 'تم تحديث تاريخ البداية' : 'Start date updated');
                    }}
                    className="w-full skeuo-inset rounded-xl px-3 py-2.5 font-bold outline-none"
                  />
                </div>

                {session.isPrimary && (
                  <div>
                    <label className="block font-extrabold mb-1">
                      {lang === 'ar'
                        ? 'تغيير اسم مستخدم وكلمة مرور الأدمن الأساسي'
                        : 'Primary Admin Username & Password'}
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={newAdminUser}
                        onChange={(e) => setNewAdminUser(e.target.value)}
                        placeholder="Username"
                        className="skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                      />
                      <input
                        type="password"
                        dir="ltr"
                        value={newAdminPass}
                        onChange={(e) => setNewAdminPass(e.target.value)}
                        placeholder={
                          lang === 'ar' ? 'كلمة مرور جديدة (اختياري)' : 'New Password (optional)'
                        }
                        className="skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-[#7C6055] dark:text-[#D7C3AE]">
                        {lang === 'ar'
                          ? 'حساب المالك الأساسي (.env) يظل مفتوحاً دائماً لحمايتك.'
                          : 'Master Owner credentials in .env always remain valid.'}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          if (newAdminUser.trim().length < 3) return;
                          if (newAdminPass.trim().length > 0 && newAdminPass.trim().length < 4) return;
                          await dataService.updatePrimaryAdminCredentials(
                            newAdminUser.trim(),
                            newAdminPass.trim() || undefined
                          );
                          refreshConfig();
                          setNewAdminPass('');
                          showToast(
                            lang === 'ar'
                              ? 'تم حفظ بيانات دخول الأدمن (مشفّرة)'
                              : 'Admin credentials saved (encrypted)'
                          );
                        }}
                        className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs shrink-0"
                      >
                        {lang === 'ar' ? 'حفظ' : 'Save'}
                      </button>
                    </div>
                  </div>
                )}

                <label className="skeuo-inset rounded-xl p-3 flex items-center justify-between cursor-pointer">
                  <span className="font-extrabold">
                    {lang === 'ar' ? 'فتح كل المراحل تلقائياً' : 'Global Unlock All Stages'}
                  </span>
                  <input
                    type="checkbox"
                    checked={config.unlockAllOverride}
                    onChange={(e) =>
                      setConfig({ ...config, unlockAllOverride: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#5C162E]"
                  />
                </label>
              </div>
            </section>

            {/* Upload Custom App Logo & Background */}
            {effectivePerms.branding && (
              <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
                <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
                  <Upload className="w-5 h-5" />
                  <span>{lang === 'ar' ? 'تخصيص الشعار والخلفية' : 'Custom Logo & Background'}</span>
                </h2>

                <div className="space-y-3 text-xs">
                  <div className="skeuo-inset rounded-xl p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold">{lang === 'ar' ? 'شعار التطبيق' : 'App Logo'}</div>
                      <div className="text-[11px] text-[#7C6055]">PNG / JPG</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-xs cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'رفع' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadAsset(e.target.files?.[0], 'logo')}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setConfig({ ...config, customLogoUrl: '/logo.png' })}
                        className="skeuo-btn skeuo-btn-parchment px-2.5 py-1.5 text-[11px]"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="skeuo-inset rounded-xl p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold">
                        {lang === 'ar' ? 'خلفية التطبيق المخصصة' : 'Custom Background'}
                      </div>
                      <div className="text-[11px] text-[#7C6055]">Optional image</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-xs cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'رفع' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleUploadAsset(e.target.files?.[0], 'bg')}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setConfig({ ...config, customBgUrl: '' })}
                        className="skeuo-btn skeuo-btn-parchment px-2.5 py-1.5 text-[11px]"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>

                {/* Seasonal Theme & Atmosphere Manager */}
                <div className="skeuo-inset rounded-2xl p-3.5 space-y-3 text-xs border-t border-[#C9B596]/50">
                  <div className="font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                    <span>
                      {lang === 'ar'
                        ? 'إدارة الأجواء والمواسم الكنسية'
                        : 'Seasonal Theme & Atmosphere Manager'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'christmas', labelAr: '🎄 عيد الميلاد (ثلج)', labelEn: '🎄 Christmas (Snow)' },
                        { id: 'holy_week', labelAr: '🕯️ أسبوع الآلام', labelEn: '🕯️ Holy Week' },
                        { id: 'easter', labelAr: '☀️ عيد القيامة', labelEn: '☀️ Easter' },
                        { id: 'regular', labelAr: '📖 الأيام العادية', labelEn: '📖 Regular' },
                        { id: 'custom', labelAr: '🖼️ مناسبة خاصة', labelEn: '🖼️ Custom' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          void updateSeasonSettings({ activeSeason: item.id as SeasonalTheme });
                          showToast(lang === 'ar' ? 'تم تغيير الموسم النشط' : 'Season updated');
                        }}
                        className={`skeuo-btn px-2.5 py-1.5 text-[11px] ${
                          seasonSettings.activeSeason === item.id
                            ? 'skeuo-btn-maroon text-white'
                            : 'skeuo-btn-parchment'
                        }`}
                      >
                        {lang === 'ar' ? item.labelAr : item.labelEn}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-bold">
                      <span>{lang === 'ar' ? 'تباين الخلفية:' : 'Overlay Opacity:'}</span>
                      <span>{Math.round(seasonSettings.overlayOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={seasonSettings.overlayOpacity}
                      onChange={(e) =>
                        void updateSeasonSettings({ overlayOpacity: Number(e.target.value) })
                      }
                      className="w-full accent-[#5C162E]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar' ? 'رفع خلفية موسمية' : 'Upload Seasonal BG'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const url = await uploadSeasonalBg(file);
                          if (url) {
                            await updateSeasonSettings({
                              activeSeason: 'custom',
                              customBgUrl: url,
                            });
                            showToast(
                              lang === 'ar' ? 'تم رفع الخلفية الموسمية' : 'Seasonal BG uploaded'
                            );
                          }
                        }}
                      />
                    </label>
                    {seasonSettings.customBgUrl && (
                      <button
                        type="button"
                        onClick={() => void updateSeasonSettings({ customBgUrl: '' })}
                        className="skeuo-btn skeuo-btn-parchment px-2.5 py-1.5 text-[11px]"
                      >
                        {lang === 'ar' ? 'إزالة الخلفية' : 'Clear BG'}
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}
          </div>

          {effectivePerms.schedule && (
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar'
                  ? `التحكم في ظهور المراحل (${stages.length} مرحلة)`
                  : `Stage Visibility Controls (${stages.length} stages)`}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pe-1">
                {stages.map((st) => (
                  <div
                    key={st.id}
                    className="skeuo-inset rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-black truncate">
                        {st.dayNumber}. {lang === 'ar' ? st.titleAr : st.titleEn}
                      </div>
                      <div className="text-[10px] text-[#7C6055]">
                        {getScheduledDateStr(config.marathonStartDate, st.dayNumber)}
                      </div>
                    </div>
                    <select
                      value={st.visibilityMode}
                      onChange={(e) => {
                        dataService.setStageVisibility(st.id, e.target.value as StageVisibilityMode);
                        refreshStages();
                      }}
                      className="rounded-lg bg-white/70 dark:bg-[#24161b] border border-[#C9B596] px-2 py-1 text-[11px] font-bold outline-none"
                    >
                      <option value="auto">{lang === 'ar' ? 'تلقائي' : 'Auto'}</option>
                      <option value="open">{lang === 'ar' ? 'مفتوح' : 'Force Open'}</option>
                      <option value="locked">{lang === 'ar' ? 'مقفل' : 'Force Locked'}</option>
                    </select>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: STAGES, CHAPTERS & VERSES BUILDER + REPORTS */}
      {currentTab === 'stages' && effectivePerms.stages && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? 'إدارة المراحل والأصحاح والأسئلة' : 'Stages, Chapters & Questions'}
              </h2>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <select
                  value={editingStageId}
                  onChange={(e) => handleSelectStageToEdit(Number(e.target.value))}
                  className="skeuo-inset rounded-xl px-3 py-2 text-xs font-black outline-none min-w-0 flex-1 sm:flex-none max-w-full"
                >
                  {stages.map((s) => (
                    <option key={s.id} value={s.id} className="dark:bg-[#24161b]">
                      {t.stage} {s.dayNumber}: {lang === 'ar' ? s.titleAr : s.titleEn}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setNewStageModalOpen(true)}
                  className="skeuo-btn skeuo-btn-gold px-3 py-2 text-xs shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'مرحلة جديدة' : 'New'}</span>
                </button>
              </div>
            </div>

            {editingStage ? (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="font-bold block mb-1">
                      {lang === 'ar' ? 'اسم المرحلة (عربي)' : 'Stage Name (AR)'}
                    </label>
                    <input
                      type="text"
                      value={editingStage.titleAr}
                      onChange={(e) =>
                        setEditingStage({
                          ...editingStage,
                          titleAr: e.target.value,
                          reading: { ...editingStage.reading, titleAr: e.target.value },
                        })
                      }
                      className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">
                      {lang === 'ar' ? 'اسم المرحلة (إنجليزي)' : 'Stage Name (EN)'}
                    </label>
                    <input
                      type="text"
                      value={editingStage.titleEn}
                      onChange={(e) =>
                        setEditingStage({
                          ...editingStage,
                          titleEn: e.target.value,
                          reading: { ...editingStage.reading, titleEn: e.target.value },
                        })
                      }
                      className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold block mb-1">
                      {lang === 'ar' ? 'شاهد الأصحاح (عربي)' : 'Chapter Reference (AR)'}
                    </label>
                    <input
                      type="text"
                      value={editingStage.reading.referenceAr}
                      onChange={(e) =>
                        setEditingStage({
                          ...editingStage,
                          reading: { ...editingStage.reading, referenceAr: e.target.value },
                        })
                      }
                      className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="font-bold block mb-1">Day #</label>
                      <input
                        type="number"
                        min={1}
                        value={editingStage.dayNumber}
                        onChange={(e) =>
                          setEditingStage({ ...editingStage, dayNumber: Number(e.target.value) })
                        }
                        className="w-full skeuo-inset rounded-xl px-2 py-2 outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Read Pts</label>
                      <input
                        type="number"
                        value={editingStage.readingPoints}
                        onChange={(e) =>
                          setEditingStage({
                            ...editingStage,
                            readingPoints: Number(e.target.value),
                          })
                        }
                        className="w-full skeuo-inset rounded-xl px-2 py-2 outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">Read Talents</label>
                      <input
                        type="number"
                        value={editingStage.readingTalents}
                        onChange={(e) =>
                          setEditingStage({
                            ...editingStage,
                            readingTalents: Number(e.target.value),
                          })
                        }
                        className="w-full skeuo-inset rounded-xl px-2 py-2 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* DAILY CHAPTER VERSES BUILDER */}
                <div className="skeuo-inset rounded-2xl p-3.5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-[#5C162E] dark:text-[#FAE084]">
                      {lang === 'ar'
                        ? `آيات أصحاح اليوم (${editingStage.reading.verses.length})`
                        : `Daily Chapter Verses (${editingStage.reading.verses.length})`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const nextNum = editingStage.reading.verses.length + 1;
                        setEditingStage({
                          ...editingStage,
                          reading: {
                            ...editingStage.reading,
                            verses: [
                              ...editingStage.reading.verses,
                              { number: nextNum, textAr: '', textEn: '' },
                            ],
                          },
                        });
                      }}
                      className="skeuo-btn skeuo-btn-gold px-3 py-1 text-[11px]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{lang === 'ar' ? 'إضافة آية' : 'Add Verse'}</span>
                    </button>
                  </div>

                  {/* Quick Paste Chapter & Auto-Split */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={pasteChapterText}
                      onChange={(e) => setPasteChapterText(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'أو الصق نص الأصحاح كاملاً (كل سطر = آية) واضغط تقسيم تلقائي...'
                          : 'Or paste full chapter text (1 line per verse) and auto-split...'
                      }
                      className="flex-1 rounded-xl bg-white/70 dark:bg-black/30 p-2 outline-none resize-none"
                    />
                    <button
                      type="button"
                      onClick={handleSplitPasteChapter}
                      className="skeuo-btn skeuo-btn-parchment px-3 py-2 text-[11px] shrink-0"
                    >
                      {lang === 'ar' ? 'تقسيم لآيات' : 'Auto-Split'}
                    </button>
                  </div>

                  <div className="space-y-2 max-h-52 overflow-y-auto pe-1">
                    {editingStage.reading.verses.map((v, vIdx) => (
                      <div key={vIdx} className="flex items-center gap-2">
                        <input
                          type="number"
                          value={v.number}
                          onChange={(e) => {
                            const next = [...editingStage.reading.verses];
                            next[vIdx] = { ...v, number: Number(e.target.value) };
                            setEditingStage({
                              ...editingStage,
                              reading: { ...editingStage.reading, verses: next },
                            });
                          }}
                          className="w-12 rounded-lg bg-white/70 dark:bg-black/30 px-2 py-1.5 text-center font-black outline-none"
                        />
                        <input
                          type="text"
                          value={v.textAr}
                          onChange={(e) => {
                            const next = [...editingStage.reading.verses];
                            next[vIdx] = { ...v, textAr: e.target.value };
                            setEditingStage({
                              ...editingStage,
                              reading: { ...editingStage.reading, verses: next },
                            });
                          }}
                          placeholder="نص الآية بالعربية..."
                          className="flex-1 rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStage({
                              ...editingStage,
                              reading: {
                                ...editingStage.reading,
                                verses: editingStage.reading.verses.filter((_, i) => i !== vIdx),
                              },
                            });
                          }}
                          className="text-rose-600 hover:opacity-80"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* QUESTIONS BUILDER */}
                <div className="text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-[#5C162E] dark:text-[#FAE084]">
                      {lang === 'ar' ? 'الأسئلة (الطوابق)' : 'MCQ Questions'} (
                      {editingStage.questions.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddQuestion}
                      className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{lang === 'ar' ? 'إضافة سؤال' : 'Add Question'}</span>
                    </button>
                  </div>

                  <div className="space-y-3 max-h-[420px] overflow-y-auto pe-1">
                    {editingStage.questions.map((q, qIdx) => {
                      const qType: QuestionType = q.questionType || 'mcq';
                      return (
                        <div key={q.id} className="skeuo-inset rounded-2xl p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black">#{qIdx + 1}</span>
                              <div className="flex items-center gap-1 rounded-xl bg-black/10 dark:bg-black/30 p-0.5">
                                {(
                                  [
                                    { id: 'mcq', labelAr: 'اختياري', labelEn: 'MCQ' },
                                    { id: 'true_false', labelAr: 'صح وخطأ', labelEn: 'True/False' },
                                    { id: 'essay', labelAr: 'مقالي', labelEn: 'Essay' },
                                  ] as const
                                ).map((tp) => (
                                  <button
                                    key={tp.id}
                                    type="button"
                                    onClick={() => {
                                      const next = [...editingStage.questions];
                                      if (tp.id === 'true_false') {
                                        next[qIdx] = {
                                          ...q,
                                          questionType: 'true_false',
                                          choicesAr: ['صح', 'خطأ', ''],
                                          choicesEn: ['True', 'False', ''],
                                          correctIndex: q.correctIndex === 1 ? 1 : 0,
                                        };
                                      } else if (tp.id === 'mcq') {
                                        next[qIdx] = {
                                          ...q,
                                          questionType: 'mcq',
                                          choicesAr:
                                            q.choicesAr[2] || qType === 'mcq'
                                              ? q.choicesAr
                                              : ['الخيار أ', 'الخيار ب', 'الخيار ج'],
                                          choicesEn:
                                            q.choicesEn[2] || qType === 'mcq'
                                              ? q.choicesEn
                                              : ['Choice A', 'Choice B', 'Choice C'],
                                        };
                                      } else {
                                        next[qIdx] = {
                                          ...q,
                                          questionType: 'essay',
                                          correctAnswerAr: q.correctAnswerAr || '',
                                          correctAnswerEn: q.correctAnswerEn || '',
                                        };
                                      }
                                      setEditingStage({ ...editingStage, questions: next });
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-all ${
                                      qType === tp.id
                                        ? 'skeuo-btn-maroon text-white'
                                        : 'text-[#5A3E35] dark:text-[#D7C3AE]'
                                    }`}
                                  >
                                    {lang === 'ar' ? tp.labelAr : tp.labelEn}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <label className="flex items-center gap-1 text-[11px] font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={q.isWeaknessPoint}
                                  onChange={(e) => {
                                    const next = [...editingStage.questions];
                                    next[qIdx] = { ...q, isWeaknessPoint: e.target.checked };
                                    setEditingStage({ ...editingStage, questions: next });
                                  }}
                                />
                                <span>2x Weakness</span>
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingStage({
                                    ...editingStage,
                                    questions: editingStage.questions.filter((_, i) => i !== qIdx),
                                  })
                                }
                                className="text-rose-600 hover:opacity-80"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={q.questionAr}
                            onChange={(e) => {
                              const next = [...editingStage.questions];
                              next[qIdx] = { ...q, questionAr: e.target.value };
                              setEditingStage({ ...editingStage, questions: next });
                            }}
                            placeholder={lang === 'ar' ? 'نص السؤال...' : 'Question text...'}
                            className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 font-bold outline-none"
                          />

                          {qType === 'mcq' && (
                            <div className="space-y-1.5">
                              <div className="text-[10px] font-bold text-[#7C6055]">
                                {lang === 'ar'
                                  ? 'اضغط على الدائرة بجانب الإجابة الصحيحة لتحديدها:'
                                  : 'Click the circle next to the correct choice:'}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                {q.choicesAr.map((ch, cIdx) => {
                                  const isRight = q.correctIndex === cIdx;
                                  return (
                                    <div
                                      key={cIdx}
                                      className={`flex items-center gap-1.5 rounded-lg px-2 py-1 border ${
                                        isRight
                                          ? 'border-emerald-600 bg-emerald-500/15'
                                          : 'border-transparent bg-white/60 dark:bg-black/30'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = [...editingStage.questions];
                                          next[qIdx] = { ...q, correctIndex: cIdx as 0 | 1 | 2 };
                                          setEditingStage({ ...editingStage, questions: next });
                                        }}
                                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border cursor-pointer ${
                                          isRight
                                            ? 'bg-emerald-600 border-emerald-700 text-white'
                                            : 'border-[#9c7a1a] bg-white/50 dark:bg-black/30'
                                        }`}
                                        title={lang === 'ar' ? 'تحديد كإجابة صحيحة' : 'Mark as correct'}
                                      >
                                        {isRight && <Check className="w-3 h-3" />}
                                      </button>
                                      <input
                                        type="text"
                                        value={ch}
                                        onChange={(e) => {
                                          const next = [...editingStage.questions];
                                          const choices = [...q.choicesAr] as [
                                            string,
                                            string,
                                            string,
                                          ];
                                          choices[cIdx] = e.target.value;
                                          next[qIdx] = { ...q, choicesAr: choices };
                                          setEditingStage({ ...editingStage, questions: next });
                                        }}
                                        className="w-full min-w-0 bg-transparent outline-none font-bold"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {qType === 'true_false' && (
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-bold text-[#7C6055]">
                                {lang === 'ar' ? 'الإجابة الصحيحة:' : 'Correct Answer:'}
                              </span>
                              {[
                                { idx: 0 as const, labelAr: '✓ صح', labelEn: '✓ True' },
                                { idx: 1 as const, labelAr: '✗ خطأ', labelEn: '✗ False' },
                              ].map((opt) => (
                                <button
                                  key={opt.idx}
                                  type="button"
                                  onClick={() => {
                                    const next = [...editingStage.questions];
                                    next[qIdx] = {
                                      ...q,
                                      choicesAr: ['صح', 'خطأ', ''],
                                      choicesEn: ['True', 'False', ''],
                                      correctIndex: opt.idx,
                                    };
                                    setEditingStage({ ...editingStage, questions: next });
                                  }}
                                  className={`skeuo-btn px-4 py-1.5 text-xs ${
                                    q.correctIndex === opt.idx
                                      ? 'bg-emerald-700 text-white border border-emerald-500'
                                      : 'skeuo-btn-parchment'
                                  }`}
                                >
                                  {lang === 'ar' ? opt.labelAr : opt.labelEn}
                                </button>
                              ))}
                            </div>
                          )}

                          {qType === 'essay' && (
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-[#7C6055] block">
                                {lang === 'ar'
                                  ? 'الإجابة النموذجية / الكلمات المفتاحية (افصل بـ , لأكثر من إجابة مقبولة):'
                                  : 'Model Answer / Accepted Keywords (comma-separated):'}
                              </label>
                              <input
                                type="text"
                                value={q.correctAnswerAr || ''}
                                onChange={(e) => {
                                  const next = [...editingStage.questions];
                                  next[qIdx] = {
                                    ...q,
                                    correctAnswerAr: e.target.value,
                                    correctAnswerEn: e.target.value,
                                  };
                                  setEditingStage({ ...editingStage, questions: next });
                                }}
                                placeholder={
                                  lang === 'ar'
                                    ? 'مثال: مكتوب، ليس بالخبز وحده يحيا الإنسان'
                                    : 'e.g. It is written, bread alone'
                                }
                                className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none border border-emerald-600/40 font-bold"
                              />
                            </div>
                          )}

                          <input
                            type="text"
                            value={q.explanationAr}
                            onChange={(e) => {
                              const next = [...editingStage.questions];
                              next[qIdx] = { ...q, explanationAr: e.target.value };
                              setEditingStage({ ...editingStage, questions: next });
                            }}
                            placeholder={
                              lang === 'ar'
                                ? 'الشرح أو الشاهد الذي يظهر بعد الإجابة (اختياري)...'
                                : 'Explanation shown after answering...'
                            }
                            className="w-full rounded-lg bg-white/50 dark:bg-black/20 px-2.5 py-1 text-[11px] outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* STAGE WITNESS EDITOR (سحابة الشهود) */}
                <div className="skeuo-inset rounded-2xl p-3.5 space-y-2.5 text-xs">
                  <div className="font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                    <span>
                      {lang === 'ar'
                        ? 'شاهد سحابة الشهود لهذه المرحلة'
                        : 'Stage Cloud of Witnesses Card'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="font-bold block mb-1">
                        {lang === 'ar' ? 'اسم الشاهد (عربي)' : 'Witness Name (AR)'}
                      </label>
                      <input
                        type="text"
                        value={editingStage.witness.nameAr}
                        onChange={(e) =>
                          setEditingStage({
                            ...editingStage,
                            witness: { ...editingStage.witness, nameAr: e.target.value },
                          })
                        }
                        className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 font-bold outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">
                        {lang === 'ar' ? 'اللقب / الوصف' : 'Witness Title / Role'}
                      </label>
                      <input
                        type="text"
                        value={editingStage.witness.titleAr}
                        onChange={(e) =>
                          setEditingStage({
                            ...editingStage,
                            witness: {
                              ...editingStage.witness,
                              titleAr: e.target.value,
                              titleEn: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 font-bold outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="font-bold block mb-1">
                        {lang === 'ar' ? 'الآية / الاقتباس' : 'Witness Quote / Verse'}
                      </label>
                      <input
                        type="text"
                        value={editingStage.witness.quoteAr}
                        onChange={(e) =>
                          setEditingStage({
                            ...editingStage,
                            witness: {
                              ...editingStage.witness,
                              quoteAr: e.target.value,
                              quoteEn: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none"
                      />
                    </div>
                    <div>
                      <label className="font-bold block mb-1">
                        {lang === 'ar' ? 'الشاهد (المرجع)' : 'Verse Reference'}
                      </label>
                      <input
                        type="text"
                        value={editingStage.witness.verseRefAr}
                        onChange={(e) =>
                          setEditingStage({
                            ...editingStage,
                            witness: {
                              ...editingStage.witness,
                              verseRefAr: e.target.value,
                              verseRefEn: e.target.value,
                            },
                          })
                        }
                        className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveStage}
                    className="skeuo-btn skeuo-btn-maroon px-6 py-2.5 text-xs sm:text-sm"
                  >
                    {lang === 'ar' ? 'حفظ تعديلات المرحلة' : 'Save Stage Changes'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteStage(editingStage.id)}
                    className="skeuo-btn bg-rose-800 text-white border border-rose-500 px-4 py-2 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'حذف هذه المرحلة' : 'Delete Stage'}</span>
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#7C6055]">
                {lang === 'ar' ? 'أضف مرحلة جديدة للبدء.' : 'Add a new stage to begin.'}
              </p>
            )}
          </section>

          {/* Question Reports */}
          <section className="lg:col-span-4 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <Flag className="w-5 h-5 text-rose-600" />
              <span>{lang === 'ar' ? 'بلاغات الأسئلة' : 'Question Reports'}</span>
            </h2>
            <div className="space-y-2.5 max-h-[550px] overflow-y-auto">
              {reports.length === 0 ? (
                <p className="text-xs text-[#7C6055]">
                  {lang === 'ar' ? 'لا توجد بلاغات حالياً.' : 'No question reports yet.'}
                </p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="skeuo-inset rounded-xl p-3 text-xs space-y-1.5">
                    <div className="font-black text-[#5C162E] dark:text-[#FAE084]">
                      {t.stage} {r.stageId} • {r.userName} ({r.playerCode})
                    </div>
                    <p className="opacity-80">{r.questionText}</p>
                    <p className="font-bold text-rose-700 dark:text-rose-300">{r.reason}</p>
                    {r.status === 'open' ? (
                      <button
                        type="button"
                        onClick={() => setReports(dataService.resolveReport(r.id))}
                        className="skeuo-btn skeuo-btn-gold px-3 py-1 text-[11px]"
                      >
                        Resolve
                      </button>
                    ) : (
                      <span className="text-[10px] font-black text-emerald-600">Resolved</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: CUSTOMIZATION & STORE/RANKS/COUPONS */}
      {currentTab === 'customization' && effectivePerms.customization && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'تعديل أسماء الرتب' : 'Edit Rank Names'}
            </h2>
            <div className="space-y-2 text-xs">
              {config.ranks.map((rk, idx) => (
                <div key={rk.tier} className="skeuo-inset rounded-xl p-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={rk.nameAr}
                    onChange={(e) => {
                      const next = [...config.ranks];
                      next[idx] = { ...rk, nameAr: e.target.value };
                      setConfig({ ...config, ranks: next });
                    }}
                    className="rounded bg-white/60 dark:bg-black/30 px-2 py-1 outline-none font-bold"
                  />
                  <input
                    type="text"
                    value={rk.nameEn}
                    onChange={(e) => {
                      const next = [...config.ranks];
                      next[idx] = { ...rk, nameEn: e.target.value };
                      setConfig({ ...config, ranks: next });
                    }}
                    className="rounded bg-white/60 dark:bg-black/30 px-2 py-1 outline-none font-bold"
                  />
                  <input
                    type="number"
                    value={rk.minStages}
                    onChange={(e) => {
                      const next = [...config.ranks];
                      next[idx] = { ...rk, minStages: Number(e.target.value) };
                      setConfig({ ...config, ranks: next });
                    }}
                    className="rounded bg-white/60 dark:bg-black/30 px-2 py-1 outline-none font-bold"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <Ticket className="w-5 h-5" />
              <span>{lang === 'ar' ? 'المتجر والكوبونات' : 'Store Items & Coupons'}</span>
            </h2>

            <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
              {storeItems.map((item, idx) => (
                <div key={item.id} className="skeuo-inset rounded-xl p-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={lang === 'ar' ? item.nameAr : item.nameEn}
                    onChange={(e) => {
                      const next = [...storeItems];
                      next[idx] =
                        lang === 'ar'
                          ? { ...item, nameAr: e.target.value }
                          : { ...item, nameEn: e.target.value };
                      setStoreItems(dataService.saveStoreItems(next));
                    }}
                    className="flex-1 bg-transparent font-bold outline-none"
                  />
                  <input
                    type="number"
                    value={item.costTalents}
                    onChange={(e) => {
                      const next = [...storeItems];
                      next[idx] = { ...item, costTalents: Number(e.target.value) };
                      setStoreItems(dataService.saveStoreItems(next));
                    }}
                    className="w-16 rounded bg-white/60 dark:bg-black/30 px-2 py-1 font-black outline-none"
                  />
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newCouponCode.trim()) return;
                const updated = dataService.addCoupon({
                  code: newCouponCode.trim().toUpperCase(),
                  talentsBonus: Number(newCouponTalents) || 25,
                  pointsBonus: Number(newCouponPoints) || 100,
                  labelAr: 'كوبون إداري',
                  labelEn: 'Admin Coupon',
                  active: true,
                });
                setCoupons(updated);
                setNewCouponCode('');
                showToast('Coupon created');
              }}
              className="flex flex-wrap gap-2 text-xs"
            >
              <input
                type="text"
                dir="ltr"
                placeholder="CODE2026"
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value)}
                className="flex-1 skeuo-inset rounded-xl px-3 py-2 uppercase font-bold outline-none"
              />
              <input
                type="number"
                value={newCouponTalents}
                onChange={(e) => setNewCouponTalents(Number(e.target.value))}
                className="w-16 skeuo-inset rounded-xl px-2 py-2 font-bold outline-none"
              />
              <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs">
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {coupons.map((c) => (
                <span
                  key={c.code}
                  className="skeuo-brass px-2.5 py-1 rounded-full text-[11px] font-black"
                >
                  {c.code} (+{c.talentsBonus}T)
                </span>
              ))}
            </div>
          </section>

          {/* DAILY & BONUS TASKS MANAGER */}
          <section className="lg:col-span-2 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4 text-xs">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <ClipboardList className="w-5 h-5" />
              <span>
                {lang === 'ar'
                  ? `إدارة المهام اليومية والإضافية (${tasks.length})`
                  : `Daily & Bonus Tasks Manager (${tasks.length})`}
              </span>
            </h2>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTaskTitleAr.trim()) return;
                const nextTask: TaskItem = {
                  id: `task-${Date.now()}`,
                  type: newTaskType,
                  titleAr: newTaskTitleAr.trim(),
                  titleEn: newTaskTitleAr.trim(),
                  descAr: newTaskDescAr.trim() || newTaskTitleAr.trim(),
                  descEn: newTaskDescAr.trim() || newTaskTitleAr.trim(),
                  rewardPoints: Number(newTaskPts) || 50,
                  rewardTalents: Number(newTaskTalents) || 10,
                  checkType: newTaskCheck,
                  targetCount: Math.max(1, Number(newTaskTarget) || 1),
                };
                const updated = dataService.saveTasks([nextTask, ...tasks]);
                setTasks(updated);
                refreshConfig();
                setNewTaskTitleAr('');
                setNewTaskDescAr('');
                showToast(lang === 'ar' ? 'تمت إضافة المهمة بنجاح' : 'Task added');
              }}
              className="skeuo-inset rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 items-end"
            >
              <div className="lg:col-span-2">
                <label className="font-bold block mb-1">
                  {lang === 'ar' ? 'عنوان المهمة' : 'Task Title'}
                </label>
                <input
                  type="text"
                  required
                  value={newTaskTitleAr}
                  onChange={(e) => setNewTaskTitleAr(e.target.value)}
                  placeholder={lang === 'ar' ? 'مثال: قراءة 3 أصحاحات' : 'Task title...'}
                  className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-2 outline-none font-bold"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">
                  {lang === 'ar' ? 'نوع الشرط' : 'Condition'}
                </label>
                <select
                  value={newTaskCheck}
                  onChange={(e) => setNewTaskCheck(e.target.value as TaskItem['checkType'])}
                  className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2 py-2 outline-none font-bold"
                >
                  <option value="reading_count">{lang === 'ar' ? 'عدد القراءات' : 'Readings'}</option>
                  <option value="stage_count">{lang === 'ar' ? 'عدد المراحل' : 'Stages'}</option>
                  <option value="streak_days">{lang === 'ar' ? 'أيام الاستمرارية' : 'Streak Days'}</option>
                  <option value="witness_count">{lang === 'ar' ? 'الشهود المفتوحة' : 'Witnesses'}</option>
                  <option value="favorite_count">{lang === 'ar' ? 'الآيات المفضلة' : 'Favorites'}</option>
                  <option value="boss_count">{lang === 'ar' ? 'مراحل الزعماء' : 'Boss Stages'}</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <div>
                  <label className="font-bold block mb-1">{lang === 'ar' ? 'الهدف' : 'Target'}</label>
                  <input
                    type="number"
                    min={1}
                    value={newTaskTarget}
                    onChange={(e) => setNewTaskTarget(Number(e.target.value))}
                    className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2 py-2 outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">{lang === 'ar' ? 'نقاط' : 'Pts'}</label>
                  <input
                    type="number"
                    min={0}
                    value={newTaskPts}
                    onChange={(e) => setNewTaskPts(Number(e.target.value))}
                    className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2 py-2 outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">{lang === 'ar' ? 'وزنات' : 'Tal'}</label>
                  <input
                    type="number"
                    min={0}
                    value={newTaskTalents}
                    onChange={(e) => setNewTaskTalents(Number(e.target.value))}
                    className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2 py-2 outline-none font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">{lang === 'ar' ? 'الوصف' : 'Desc'}</label>
                <input
                  type="text"
                  value={newTaskDescAr}
                  onChange={(e) => setNewTaskDescAr(e.target.value)}
                  placeholder={lang === 'ar' ? 'وصف مختصر...' : 'Short description...'}
                  className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-2 outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <select
                  value={newTaskType}
                  onChange={(e) => setNewTaskType(e.target.value as 'daily' | 'bonus')}
                  className="rounded-lg bg-white/70 dark:bg-black/30 px-2 py-2 outline-none font-bold"
                >
                  <option value="daily">{lang === 'ar' ? 'يومية' : 'Daily'}</option>
                  <option value="bonus">{lang === 'ar' ? 'إضافية' : 'Bonus'}</option>
                </select>
                <button type="submit" className="skeuo-btn skeuo-btn-maroon px-3.5 py-2 flex-1">
                  <Plus className="w-3.5 h-3.5 text-[#FAE084]" />
                  <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pe-1">
              {tasks.map((tk, tIdx) => (
                <div key={tk.id} className="skeuo-inset rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={lang === 'ar' ? tk.titleAr : tk.titleEn}
                      onChange={(e) => {
                        const next = [...tasks];
                        next[tIdx] = { ...tk, titleAr: e.target.value, titleEn: e.target.value };
                        setTasks(dataService.saveTasks(next));
                        refreshConfig();
                      }}
                      className="flex-1 bg-transparent font-black outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const updated = dataService.saveTasks(tasks.filter((x) => x.id !== tk.id));
                        setTasks(updated);
                        refreshConfig();
                        showToast(lang === 'ar' ? 'تم حذف المهمة' : 'Task deleted');
                      }}
                      className="text-rose-600 hover:opacity-80 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-black/10 dark:bg-black/30 font-bold">
                      {tk.checkType} ({tk.targetCount})
                    </span>
                    <label className="flex items-center gap-1 font-bold">
                      <span>{lang === 'ar' ? 'هدف:' : 'Target:'}</span>
                      <input
                        type="number"
                        min={1}
                        value={tk.targetCount}
                        onChange={(e) => {
                          const next = [...tasks];
                          next[tIdx] = { ...tk, targetCount: Math.max(1, Number(e.target.value)) };
                          setTasks(dataService.saveTasks(next));
                          refreshConfig();
                        }}
                        className="w-12 rounded bg-white/70 dark:bg-black/30 px-1.5 py-0.5 text-center font-black outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1 font-bold">
                      <span>{lang === 'ar' ? 'نقاط:' : 'Pts:'}</span>
                      <input
                        type="number"
                        min={0}
                        value={tk.rewardPoints}
                        onChange={(e) => {
                          const next = [...tasks];
                          next[tIdx] = { ...tk, rewardPoints: Number(e.target.value) };
                          setTasks(dataService.saveTasks(next));
                          refreshConfig();
                        }}
                        className="w-14 rounded bg-white/70 dark:bg-black/30 px-1.5 py-0.5 text-center font-black outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1 font-bold">
                      <span>{lang === 'ar' ? 'وزنات:' : 'Tal:'}</span>
                      <input
                        type="number"
                        min={0}
                        value={tk.rewardTalents}
                        onChange={(e) => {
                          const next = [...tasks];
                          next[tIdx] = { ...tk, rewardTalents: Number(e.target.value) };
                          setTasks(dataService.saveTasks(next));
                          refreshConfig();
                        }}
                        className="w-12 rounded bg-white/70 dark:bg-black/30 px-1.5 py-0.5 text-center font-black outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: TEAMS & REAL-TIME TEAM CHAT (CREATE + DELETE TEAMS) */}
      {currentTab === 'teams' && effectivePerms.teams && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'إدارة الفرق (إنشاء وحذف)' : 'Manage Teams (Create & Delete)'}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTeamNameAr.trim()) return;
                const updated = dataService.createTeam({
                  nameAr: newTeamNameAr.trim(),
                  nameEn: newTeamNameEn.trim() || newTeamNameAr.trim(),
                  mottoAr: newTeamMottoAr.trim() || 'تشدد وتشجع',
                  mottoEn: 'Be strong and courageous',
                  emblemColor: '#5C162E',
                  logoUrl: newTeamLogo,
                });
                setTeams(updated);
                setNewTeamNameAr('');
                setNewTeamNameEn('');
                showToast(lang === 'ar' ? 'تم إنشاء الفريق' : 'Team created');
              }}
              className="space-y-2.5 text-xs"
            >
              <input
                type="text"
                required
                placeholder="اسم الفريق بالعربية"
                value={newTeamNameAr}
                onChange={(e) => setNewTeamNameAr(e.target.value)}
                className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
              />
              <input
                type="text"
                placeholder="Team Name (English)"
                value={newTeamNameEn}
                onChange={(e) => setNewTeamNameEn(e.target.value)}
                className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
              />
              <input
                type="text"
                placeholder="شعار الفريق النصي (Motto)"
                value={newTeamMottoAr}
                onChange={(e) => setNewTeamMottoAr(e.target.value)}
                className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="skeuo-btn skeuo-btn-parchment px-3 py-2 text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'لوجو الفريق' : 'Team Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadAsset(e.target.files?.[0], 'teamLogo')}
                  />
                </label>
                <button type="submit" className="skeuo-btn skeuo-btn-maroon px-5 py-2 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إنشاء الفرقة' : 'Create Team'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {teams.map((tm) => (
                <div
                  key={tm.id}
                  className="skeuo-inset rounded-xl p-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={tm.logoUrl || '/logo.png'}
                      alt={tm.nameEn}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <span className="font-black">
                      {lang === 'ar' ? tm.nameAr : tm.nameEn}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated = dataService.deleteTeam(tm.id);
                      setTeams(updated);
                      showToast(lang === 'ar' ? 'تم حذف الفرقة' : 'Team deleted');
                    }}
                    className="skeuo-btn bg-rose-800 text-white px-2.5 py-1 text-[11px]"
                    title={lang === 'ar' ? 'حذف الفرقة' : 'Delete Team'}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 flex flex-col h-96">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? 'غرفة دردشة الفريق' : 'Team Chat Room'}
              </h2>
              <select
                value={chatTeamId}
                onChange={(e) => {
                  setChatTeamId(e.target.value);
                  setTeamMsgs(dataService.getTeamMessages(e.target.value));
                }}
                className="skeuo-inset rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id} className="dark:bg-[#24161b]">
                    {lang === 'ar' ? tm.nameAr : tm.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 skeuo-inset rounded-2xl p-3 mb-3 text-xs">
              {teamMsgs.map((m) => (
                <div key={m.id} className="rounded-xl bg-white/60 dark:bg-black/30 p-2">
                  <span className="font-black text-[#5C162E] dark:text-[#FAE084]">
                    {m.userName} ({m.role}):{' '}
                  </span>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!adminChatDraft.trim() || !chatTeamId) return;
                const adminActor = users[0];
                if (!adminActor) return;
                const updated = dataService.sendTeamMessage(
                  { ...adminActor, name: 'Admin', role: 'admin' },
                  chatTeamId,
                  adminChatDraft
                );
                setTeamMsgs(updated);
                setAdminChatDraft('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={adminChatDraft}
                onChange={(e) => setAdminChatDraft(e.target.value)}
                placeholder={lang === 'ar' ? 'رسالة إدارية للفريق...' : 'Admin message to team...'}
                className="flex-1 skeuo-inset rounded-xl px-3 py-2 text-xs outline-none"
              />
              <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs">
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 5: PLAYER APPROVALS, DELETION, VERSE REVIEWS & INBOX */}
      {currentTab === 'players' && effectivePerms.players && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Players + Approve / Reject / Delete */}
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                  {lang === 'ar'
                    ? `المتسابقون والموافقات (${pendingUsers.length} بانتظار Approve)`
                    : `Players & Approvals (${pendingUsers.length} pending)`}
                </h2>
                <button
                  type="button"
                  disabled={refreshingPlayers}
                  onClick={handleRefreshFromCloud}
                  className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px]"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingPlayers ? 'animate-spin' : ''}`} />
                  <span>{lang === 'ar' ? 'تحديث' : 'Refresh'}</span>
                </button>
              </div>

              {users.length === 0 ? (
                <div className="skeuo-inset rounded-2xl p-6 text-center text-xs font-bold text-[#7C6055]">
                  {lang === 'ar'
                    ? 'لا يوجد متسابقون مسجلون حتى الآن. اضغط «تحديث» عند تسجيل متسابق جديد.'
                    : 'No registered runners yet. Click Refresh when a new runner signs up.'}
                </div>
              ) : (
              <div className="space-y-2.5 max-h-[460px] overflow-y-auto pe-1">
                {users.map((u) => (
                  <div key={u.id} className="skeuo-inset rounded-2xl p-3 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-black">
                          {u.name} ({u.playerCode})
                        </span>
                        <span
                          className={`ms-2 px-2 py-0.5 rounded-full text-[10px] font-black ${
                            u.approvalStatus === 'approved'
                              ? 'bg-emerald-700/20 text-emerald-700 dark:text-emerald-300'
                              : u.approvalStatus === 'rejected'
                                ? 'bg-rose-700/20 text-rose-700 dark:text-rose-300'
                                : 'bg-amber-600/25 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {u.approvalStatus}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {u.approvalStatus !== 'approved' && (
                          <button
                            type="button"
                            onClick={() => {
                              setUsers(
                                dataService.adminAdjustUser(u.id, { approvalStatus: 'approved' })
                              );
                              showToast(lang === 'ar' ? `تم اعتماد ${u.name}` : `Approved ${u.name}`);
                            }}
                            className="skeuo-btn bg-emerald-700 text-white px-2.5 py-1 text-[11px]"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}
                        {u.approvalStatus === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setUsers(
                                dataService.adminAdjustUser(u.id, { approvalStatus: 'rejected' })
                              );
                            }}
                            className="skeuo-btn bg-amber-700 text-white px-2.5 py-1 text-[11px]"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        )}
                        {session.isPrimary && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPromoteUserId(u.id);
                              setSubDisplayName(u.name);
                              setSubUsername(u.playerCode.toLowerCase());
                              setSubPassword('');
                              setActiveTab('admins');
                            }}
                            className="skeuo-btn skeuo-btn-gold px-2.5 py-1 text-[10px]"
                            title={lang === 'ar' ? 'ترقية كأدمن مساعد' : 'Promote to Co-Admin'}
                          >
                            <Shield className="w-3 h-3" />
                            <span>{lang === 'ar' ? 'اجعله أدمن' : 'Make Admin'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setUsers(dataService.deleteUser(u.id));
                            showToast(lang === 'ar' ? 'تم حذف المتسابق' : 'Player removed');
                          }}
                          className="skeuo-btn bg-rose-800 text-white px-2.5 py-1 text-[11px]"
                          title={lang === 'ar' ? 'حذف المتسابق' : 'Delete Player'}
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <select
                          value={u.role}
                          onChange={(e) =>
                            setUsers(
                              dataService.adminAdjustUser(u.id, { role: e.target.value as UserRole })
                            )
                          }
                          className="rounded bg-white/70 dark:bg-black/30 px-2 py-1 font-bold outline-none"
                        >
                          <option value="player">Player</option>
                          <option value="moderator">Moderator</option>
                          <option value="admin">Admin</option>
                        </select>
                        <select
                          value={u.teamId}
                          onChange={(e) =>
                            setUsers(dataService.adminAdjustUser(u.id, { teamId: e.target.value }))
                          }
                          className="rounded bg-white/70 dark:bg-black/30 px-2 py-1 font-bold outline-none"
                        >
                          <option value="">{lang === 'ar' ? '— بدون فريق —' : '— No Team —'}</option>
                          {teams.map((tm) => (
                            <option key={tm.id} value={tm.id}>
                              {lang === 'ar' ? tm.nameAr : tm.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setUsers(dataService.adminAdjustUser(u.id, { points: u.points + 50 }))
                          }
                          className="skeuo-btn skeuo-btn-gold px-2.5 py-1 text-[10px]"
                        >
                          +50 Pts ({u.points})
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setUsers(dataService.adminAdjustUser(u.id, { talents: u.talents + 20 }))
                          }
                          className="skeuo-btn skeuo-btn-maroon px-2.5 py-1 text-[10px]"
                        >
                          +20T ({u.talents})
                        </button>
                      </div>
                    </div>

                    {stages.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#C9B596]/40 dark:border-[#4C332D]/60">
                        <span className="text-[10px] font-bold text-[#7C6055]">
                          {lang === 'ar' ? 'سحابة الشهود:' : 'Witnesses:'}
                        </span>
                        {stages.map((st) => {
                          const hasW = u.unlockedWitnesses.includes(st.id);
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => {
                                const nextW = hasW
                                  ? u.unlockedWitnesses.filter((w) => w !== st.id)
                                  : [...u.unlockedWitnesses, st.id];
                                setUsers(
                                  dataService.adminAdjustUser(u.id, { unlockedWitnesses: nextW })
                                );
                              }}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black cursor-pointer border ${
                                hasW
                                  ? 'skeuo-brass text-[#2C1A0E] border-[#8d6b10]'
                                  : 'bg-black/10 dark:bg-black/30 text-[#7C6055] border-transparent'
                              }`}
                              title={lang === 'ar' ? st.witness.nameAr : st.witness.nameEn}
                            >
                              {hasW ? '✓ ' : '+ '}
                              {lang === 'ar' ? st.witness.nameAr : st.witness.nameEn} (#{st.dayNumber})
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              )}
            </section>

            {/* Support Inbox */}
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                <span>{lang === 'ar' ? 'رسائل المتسابقين' : 'Player Support Inbox'}</span>
              </h2>
              <div className="space-y-3 max-h-[460px] overflow-y-auto pe-1">
                {messages.map((m) => (
                  <div key={m.id} className="skeuo-inset rounded-2xl p-3 text-xs space-y-1.5">
                    <div className="font-black text-[#5C162E] dark:text-[#FAE084]">
                      {m.userName} ({m.playerCode}) — {m.subject}
                    </div>
                    <p>{m.body}</p>
                    {m.reply ? (
                      <div className="text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{m.reply}</span>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[m.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="Reply..."
                          className="flex-1 rounded bg-white/70 dark:bg-black/30 px-2.5 py-1 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const d = replyDrafts[m.id];
                            if (!d?.trim()) return;
                            dataService.replyToMessage(m.id, d.trim());
                            refreshMessages();
                          }}
                          className="skeuo-btn skeuo-btn-maroon px-3 py-1 text-[11px]"
                        >
                          Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Review Runner Chosen Verses («مراجعة الآيات التي اختارها المتسابقون») */}
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-600" />
              <span>
                {lang === 'ar'
                  ? 'مراجعة الآيات التي اختارها المتسابقون من الأصحاحات'
                  : 'Review Verses Selected by Runners'}
              </span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto">
              {users.flatMap((u) =>
                u.favorites.map((fav) => (
                  <div key={fav.id} className="skeuo-inset rounded-2xl p-3 text-xs space-y-1">
                    <div className="font-black text-[#5C162E] dark:text-[#FAE084] flex items-center justify-between">
                      <span>
                        {u.name} ({u.playerCode})
                      </span>
                      <span>
                        {t.stage} {fav.stageId} • {fav.referenceAr} ({fav.verseNumber})
                      </span>
                    </div>
                    <p className="font-scripture text-sm">«{fav.textAr}»</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 6: CO-ADMINS & GRANULAR PERMISSIONS (PRIMARY ADMIN ONLY) */}
      {currentTab === 'admins' && session.isPrimary && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-5 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4 text-xs">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span>
                {lang === 'ar' ? 'إضافة أو ترقية أدمن مساعد' : 'Add or Promote Co-Admin'}
              </span>
            </h2>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const plainInputPass = subPassword.trim();
                const res = await dataService.addOrPromoteSubAdmin({
                  linkedUserId: selectedPromoteUserId || undefined,
                  displayName: subDisplayName,
                  username: subUsername,
                  password: plainInputPass,
                  permissions: subPerms,
                });
                if (res.error === 'INVALID_FIELDS') {
                  showToast(
                    lang === 'ar'
                      ? 'أدخل الاسم واسم المستخدم وكلمة المرور (4 أحرف على الأقل)'
                      : 'Fill name, username, and password (4+ chars)'
                  );
                  return;
                }
                if (res.error === 'USERNAME_TAKEN') {
                  showToast(lang === 'ar' ? 'اسم المستخدم مستخدم بالفعل' : 'Username already exists');
                  return;
                }
                setLastCreatedCreds(
                  res.created
                    ? {
                        displayName: res.created.displayName,
                        username: res.created.username,
                        password:
                          plainInputPass ||
                          (lang === 'ar' ? '(نفس كلمة مرور المتسابق)' : '(Same runner password)'),
                      }
                    : null
                );
                refreshConfig();
                setUsers(dataService.getAllUsers());
                setSelectedPromoteUserId('');
                setSubDisplayName('');
                setSubUsername('');
                setSubPassword('');
                setSubPerms(DEFAULT_SUB_PERMS);
                showToast(
                  lang === 'ar' ? 'تمت إضافة الأدمن المساعد بصلاحياته!' : 'Co-Admin added!'
                );
              }}
              className="space-y-3"
            >
              <div>
                <label className="font-extrabold block mb-1">
                  {lang === 'ar'
                    ? 'اختر متسابقاً لترقيته (أو اتركه فارغاً لحساب مستقل)'
                    : 'Promote Existing Runner (or leave empty for standalone)'}
                </label>
                <select
                  value={selectedPromoteUserId}
                  onChange={(e) => {
                    const uid = e.target.value;
                    setSelectedPromoteUserId(uid);
                    const picked = users.find((x) => x.id === uid);
                    if (picked) {
                      setSubDisplayName(picked.name);
                      setSubUsername(picked.playerCode.toLowerCase());
                      setSubPassword('');
                    }
                  }}
                  className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                >
                  <option value="" className="dark:bg-[#24161b]">
                    {lang === 'ar' ? '— حساب أدمن مستقل جديد —' : '— New Standalone Co-Admin —'}
                  </option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id} className="dark:bg-[#24161b]">
                      {u.name} ({u.playerCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-extrabold block mb-1">
                  {lang === 'ar' ? 'الاسم الظاهر للأدمن' : 'Display Name'}
                </label>
                <input
                  type="text"
                  required
                  value={subDisplayName}
                  onChange={(e) => setSubDisplayName(e.target.value)}
                  placeholder={lang === 'ar' ? 'مثال: خادم مينا' : 'e.g. Servant Mina'}
                  className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="font-extrabold block mb-1">Username</label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    autoCapitalize="none"
                    autoCorrect="off"
                    value={subUsername}
                    onChange={(e) => setSubUsername(e.target.value)}
                    placeholder="mina_admin"
                    className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="font-extrabold block mb-1">Password</label>
                  <input
                    type="password"
                    required={!selectedPromoteUserId}
                    minLength={4}
                    dir="ltr"
                    value={subPassword}
                    onChange={(e) => setSubPassword(e.target.value)}
                    placeholder={
                      selectedPromoteUserId
                        ? lang === 'ar'
                          ? 'اتركه فارغاً للإبقاء على كلمة المرور'
                          : 'Leave empty to keep existing'
                        : '••••'
                    }
                    className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                  />
                </div>
              </div>

              <div className="skeuo-inset rounded-2xl p-3 space-y-2">
                <div className="font-black text-[#5C162E] dark:text-[#FAE084]">
                  {lang === 'ar' ? 'تحديد الصلاحيات (Permissions):' : 'Grant Permissions:'}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {PERMISSION_META.map((pm) => (
                    <label key={pm.key} className="flex items-center gap-2 cursor-pointer font-bold">
                      <input
                        type="checkbox"
                        checked={subPerms[pm.key]}
                        onChange={(e) =>
                          setSubPerms((prev) => ({ ...prev, [pm.key]: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#5C162E]"
                      />
                      <span>{lang === 'ar' ? pm.labelAr : pm.labelEn}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button type="submit" className="skeuo-btn skeuo-btn-maroon w-full py-2.5 text-xs">
                <Plus className="w-4 h-4 text-[#FAE084]" />
                <span>{lang === 'ar' ? 'إضافة الأدمن بالصلاحيات' : 'Save Co-Admin'}</span>
              </button>

              {lastCreatedCreds && (
                <div className="rounded-2xl bg-emerald-700/15 border border-emerald-600/40 p-3 space-y-1 text-xs">
                  <div className="font-black text-emerald-800 dark:text-emerald-300">
                    {lang === 'ar'
                      ? `تم حفظ بيانات دخول ${lastCreatedCreds.displayName}:`
                      : `Created Co-Admin credentials:`}
                  </div>
                  <div className="font-bold" dir="ltr">
                    Username: <code>{lastCreatedCreds.username}</code> • Password:{' '}
                    <code>{lastCreatedCreds.password}</code>
                  </div>
                </div>
              )}
            </form>
          </section>

          <section className="lg:col-span-7 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4 text-xs">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar'
                ? `قائمة الأدمن المساعدين (${config.subAdmins.length})`
                : `Co-Admins List (${config.subAdmins.length})`}
            </h2>

            {config.subAdmins.length === 0 ? (
              <div className="skeuo-inset rounded-2xl p-6 text-center text-[#7C6055] font-bold">
                {lang === 'ar'
                  ? 'لا يوجد أدمن مساعدون حالياً. يمكنك إضافة أي مستخدم أو حساب جديد من اليمين والتحكم في صلاحياته.'
                  : 'No co-admins yet. Add or promote one on the left and configure their permissions.'}
              </div>
            ) : (
              <div className="space-y-3 max-h-[560px] overflow-y-auto pe-1">
                {config.subAdmins.map((sub) => (
                  <div key={sub.id} className="skeuo-inset rounded-2xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
                          {sub.displayName}
                        </div>
                        <div className="text-[11px] font-bold text-[#7C6055] break-all" dir="ltr">
                          @{sub.username} • pass:{' '}
                          {decryptedSubPasswords[sub.id]
                            ? decryptedSubPasswords[sub.id]
                            : lang === 'ar'
                              ? '🔐 مشفّر (عيّن كلمة مرور لإظهارها)'
                              : '🔐 Encrypted (set password to view)'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            dataService.updateSubAdmin(sub.id, { active: !sub.active });
                            refreshConfig();
                          }}
                          className={`skeuo-btn px-3 py-1 text-[11px] ${
                            sub.active ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
                          }`}
                        >
                          {sub.active
                            ? lang === 'ar'
                              ? 'مفعّل'
                              : 'Active'
                            : lang === 'ar'
                              ? 'موقوف'
                              : 'Paused'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            dataService.removeSubAdmin(sub.id);
                            refreshConfig();
                            setUsers(dataService.getAllUsers());
                            showToast(lang === 'ar' ? 'تمت إزالة الأدمن المساعد' : 'Co-Admin removed');
                          }}
                          className="skeuo-btn bg-rose-800 text-white px-2.5 py-1 text-[11px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[#C9B596]/50 dark:border-[#4C332D]">
                      {PERMISSION_META.map((pm) => (
                        <label key={pm.key} className="flex items-center gap-2 cursor-pointer font-bold">
                          <input
                            type="checkbox"
                            checked={sub.permissions[pm.key]}
                            onChange={(e) => {
                              dataService.updateSubAdmin(sub.id, {
                                permissions: {
                                  ...sub.permissions,
                                  [pm.key]: e.target.checked,
                                },
                              });
                              refreshConfig();
                            }}
                            className="w-3.5 h-3.5 accent-[#5C162E]"
                          />
                          <span>{lang === 'ar' ? pm.labelAr : pm.labelEn}</span>
                        </label>
                      ))}
                    </div>

                    {!decryptedSubPasswords[sub.id] && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C9B596]/40 dark:border-[#4C332D]/60">
                        <input
                          type="password"
                          dir="ltr"
                          minLength={4}
                          value={subResetDrafts[sub.id] || ''}
                          onChange={(e) =>
                            setSubResetDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                          }
                          placeholder={
                            lang === 'ar'
                              ? 'تعيين كلمة مرور جديدة (4+ أحرف)'
                              : 'Set new password (4+ chars)'
                          }
                          className="flex-1 min-w-[140px] rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 text-[11px] font-bold outline-none"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const draft = (subResetDrafts[sub.id] || '').trim();
                            if (draft.length < 4) return;
                            await dataService.updateSubAdminPassword(sub.id, draft);
                            refreshConfig();
                            setSubResetDrafts((prev) => ({ ...prev, [sub.id]: '' }));
                            showToast(
                              lang === 'ar' ? 'تم تحديث كلمة المرور وتشفيرها' : 'Password updated'
                            );
                          }}
                          className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px]"
                        >
                          {lang === 'ar' ? 'حفظ وإظهار' : 'Save'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ADD NEW STAGE MODAL */}
      {newStageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75">
          <form
            onSubmit={handleCreateNewStage}
            className="skeuo-parchment skeuo-stitched w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 space-y-4 text-xs"
          >
            <h3 className="text-lg font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'إضافة مرحلة جديدة' : 'Add New Stage'}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold block mb-1">
                  {lang === 'ar' ? 'رقم اليوم/المرحلة' : 'Day Number'}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newStageDay}
                  onChange={(e) => setNewStageDay(Number(e.target.value))}
                  className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                />
              </div>
              <label className="flex items-center gap-2 pt-5 font-black cursor-pointer">
                <input
                  type="checkbox"
                  checked={newStageIsBoss}
                  onChange={(e) => setNewStageIsBoss(e.target.checked)}
                />
                <span>{lang === 'ar' ? 'مرحلة زعيم (Boss)' : 'Boss Stage'}</span>
              </label>
            </div>
            <div>
              <label className="font-bold block mb-1">
                {lang === 'ar' ? 'اسم المرحلة (عربي)' : 'Stage Name (AR)'}
              </label>
              <input
                type="text"
                required
                value={newStageTitleAr}
                onChange={(e) => setNewStageTitleAr(e.target.value)}
                placeholder="مثال: شفاء المولود أعمى"
                className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">
                {lang === 'ar' ? 'اسم المرحلة (إنجليزي)' : 'Stage Name (EN)'}
              </label>
              <input
                type="text"
                value={newStageTitleEn}
                onChange={(e) => setNewStageTitleEn(e.target.value)}
                placeholder="e.g. Healing the Blind Man"
                className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">
                {lang === 'ar' ? 'شاهد الأصحاح' : 'Chapter Reference'}
              </label>
              <input
                type="text"
                value={newStageRefAr}
                onChange={(e) => setNewStageRefAr(e.target.value)}
                placeholder="مثال: يوحنا 9 : 1 - 12"
                className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewStageModalOpen(false)}
                className="skeuo-btn skeuo-btn-parchment px-4 py-2"
              >
                {t.close}
              </button>
              <button type="submit" className="skeuo-btn skeuo-btn-maroon px-5 py-2">
                <Check className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إضافة المرحلة' : 'Create Stage'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
