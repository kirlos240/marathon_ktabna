import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Flag,
  KeyRound,
  Lock,
  MessageCircle,
  MessageSquare,
  Plus,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  Unlock,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { dataService } from '../services/dataService';
import {
  QuizQuestion,
  Stage,
  StageVisibilityMode,
  TeamChatMessage,
  UserRole,
} from '../types/models';
import { getScheduledDateStr } from '../utils/dateEngine';

type AdminTab = 'schedule' | 'stages' | 'customization' | 'teams' | 'players';

export const AdminPage: React.FC = () => {
  const { config, setConfig, stages, refreshStages, lang, t, messages, refreshMessages } =
    useApp();

  const [authorized, setAuthorized] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [gateError, setGateError] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('schedule');
  const [toast, setToast] = useState<string | null>(null);

  // Schedule & Global Controls state
  const [newAdminPass, setNewAdminPass] = useState(config.adminPassword);

  // Stage Editor state
  const [editingStageId, setEditingStageId] = useState(1);
  const [editingStage, setEditingStage] = useState<Stage>(() => stages[0]);
  const [reports, setReports] = useState(() => dataService.getReports());

  // Customization & Store/Coupons state
  const [storeItems, setStoreItems] = useState(() => dataService.getStoreItems());
  const [coupons, setCoupons] = useState(() => dataService.getCoupons());
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponTalents, setNewCouponTalents] = useState(25);
  const [newCouponPoints, setNewCouponPoints] = useState(100);

  // Teams & Team Chat state
  const [teams, setTeams] = useState(() => dataService.getTeams());
  const [newTeamNameAr, setNewTeamNameAr] = useState('');
  const [newTeamNameEn, setNewTeamNameEn] = useState('');
  const [newTeamLogo, setNewTeamLogo] = useState('/logo.png');
  const [chatTeamId, setChatTeamId] = useState(teams[0]?.id || 'team-lions');
  const [teamMsgs, setTeamMsgs] = useState<TeamChatMessage[]>(() =>
    dataService.getTeamMessages(teams[0]?.id || 'team-lions')
  );
  const [adminChatDraft, setAdminChatDraft] = useState('');

  // Players & Inbox state
  const [users, setUsers] = useState(() => dataService.getAllUsers());
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === config.adminPassword) {
      setAuthorized(true);
      setGateError(false);
    } else {
      setGateError(true);
    }
  };

  const handleSelectStageToEdit = (id: number) => {
    setEditingStageId(id);
    const found = stages.find((s) => s.id === id);
    if (found) setEditingStage(JSON.parse(JSON.stringify(found)));
  };

  const handleSaveStage = () => {
    dataService.updateStage(editingStage);
    refreshStages();
    showToast(lang === 'ar' ? `تم حفظ المرحلة ${editingStage.id}` : `Saved Stage ${editingStage.id}`);
  };

  const handleAddQuestion = () => {
    const newQ: QuizQuestion = {
      id: `q-${editingStage.id}-${Date.now()}`,
      questionAr: 'سؤال جديد...',
      questionEn: 'New question...',
      choicesAr: ['الخيار أ', 'الخيار ب', 'الخيار ج'],
      choicesEn: ['Choice A', 'Choice B', 'Choice C'],
      correctIndex: 0,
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

  if (!authorized) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-7 text-center space-y-5">
          <div className="w-16 h-16 rounded-full skeuo-maroon-panel flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-[#FAE084]" />
          </div>
          <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {t.adminGateTitle}
          </h1>
          <p className="text-xs text-[#7C6055] dark:text-[#D7C3AE]">{t.adminGateDesc}</p>

          <form onSubmit={handleUnlock} className="space-y-3">
            <div className="skeuo-inset rounded-xl flex items-center px-3">
              <KeyRound className="w-4 h-4 text-[#D4AF37]" />
              <input
                type="password"
                dir="ltr"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="ADMIN43"
                className="w-full bg-transparent px-3 py-3 text-sm font-bold outline-none"
              />
            </div>
            {gateError && (
              <p className="text-xs font-bold text-rose-700 dark:text-rose-400">
                {lang === 'ar' ? 'كلمة المرور غير صحيحة' : 'Incorrect password'}
              </p>
            )}
            <button type="submit" className="skeuo-btn skeuo-btn-maroon w-full py-3 text-sm">
              <Shield className="w-4 h-4 text-[#FAE084]" />
              <span>{t.adminAccessBtn}</span>
            </button>
          </form>
        </div>
      </main>
    );
  }

  const adminTabs: Array<{ id: AdminTab; labelAr: string; labelEn: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'schedule', labelAr: 'الجدول والتحكم', labelEn: 'Schedule & Controls', icon: Calendar },
    { id: 'stages', labelAr: 'المراحل والبلاغات', labelEn: '43 Stages & Reports', icon: BookOpen },
    { id: 'customization', labelAr: 'الرتب والمتجر', labelEn: 'Ranks & Store', icon: ShoppingBag },
    { id: 'teams', labelAr: 'الفرق والدردشة', labelEn: 'Teams & Chat', icon: MessageCircle },
    { id: 'players', labelAr: 'المتسابقون والرسائل', labelEn: 'Players & Inbox', icon: Users },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      {/* Header Banner */}
      <section className="skeuo-maroon-panel skeuo-stitched rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl skeuo-brass flex items-center justify-center">
            <Shield className="w-6 h-6 text-[#2C1A0E]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#FAE084]">{t.adminGateTitle}</h1>
            <p className="text-xs text-[#E8DCC8]">
              {isSupabaseConfigured
                ? 'Supabase Connected (Live Cloud + Storage)'
                : 'Local Fallback Mode (Set VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY for Cloud)'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              dataService.openAllPassedDays(config.marathonStartDate);
              refreshStages();
              showToast(lang === 'ar' ? 'تم فتح كل الأيام الماضية' : 'Opened all passed days');
            }}
            className="skeuo-btn skeuo-btn-gold px-3.5 py-2 text-xs"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'فتح كل الأيام الماضية' : 'Open All Passed Days'}</span>
          </button>

          <button
            type="button"
            onClick={async () => {
              const res = await dataService.pushAllLocalToSupabase();
              if (res.ok) {
                showToast(
                  lang === 'ar'
                    ? 'تمت مزامنة كل البيانات مع Supabase بنجاح!'
                    : 'Synced all data to Supabase!'
                );
              } else {
                showToast(
                  lang === 'ar'
                    ? 'أضف مفاتيح Supabase في ملف .env أولاً'
                    : 'Add Supabase keys in .env first'
                );
              }
            }}
            className="skeuo-btn skeuo-btn-wood px-3.5 py-2 text-xs"
          >
            <Upload className="w-3.5 h-3.5 text-[#FAE084]" />
            <span>{lang === 'ar' ? 'مزامنة مع Supabase' : 'Sync to Supabase'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              dataService.unlockAll43Stages();
              setConfig({ ...config, unlockAllOverride: true });
              refreshStages();
              showToast(lang === 'ar' ? 'تم فتح الـ 43 مرحلة بالكامل' : 'Unlocked all 43 stages');
            }}
            className="skeuo-btn skeuo-btn-parchment px-3.5 py-2 text-xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5C162E]" />
            <span>{lang === 'ar' ? 'فتح كل الـ 43 مرحلة' : 'Unlock All 43 Stages'}</span>
          </button>
        </div>
      </section>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 skeuo-brass px-5 py-2.5 rounded-2xl text-xs font-black text-[#2C1A0E] shadow-2xl">
          {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="skeuo-inset rounded-2xl p-1.5 flex flex-wrap gap-1.5">
        {adminTabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                active ? 'skeuo-btn-maroon text-white' : 'text-[#5A3E35] dark:text-[#D7C3AE]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{lang === 'ar' ? tab.labelAr : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCHEDULE & GLOBAL CONTROLS */}
      {activeTab === 'schedule' && (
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

                <div>
                  <label className="block font-extrabold mb-1">
                    {lang === 'ar' ? 'تغيير كلمة مرور الإدارة' : 'Change Admin Password'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={newAdminPass}
                      onChange={(e) => setNewAdminPass(e.target.value)}
                      className="flex-1 skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setConfig({ ...config, adminPassword: newAdminPass });
                        showToast(lang === 'ar' ? 'تم حفظ كلمة المرور' : 'Password saved');
                      }}
                      className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs"
                    >
                      {lang === 'ar' ? 'حفظ' : 'Save'}
                    </button>
                  </div>
                </div>

                <label className="skeuo-inset rounded-xl p-3 flex items-center justify-between cursor-pointer">
                  <span className="font-extrabold">
                    {lang === 'ar' ? 'تجاوز الفتح الكلي للـ 43 مرحلة' : 'Global Unlock All 43 Stages'}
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
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
                <Upload className="w-5 h-5" />
                <span>
                  {lang === 'ar'
                    ? 'تخصيص الشعار والخلفية (Supabase Storage)'
                    : 'Custom App Logo & Background'}
                </span>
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
            </section>
          </div>

          {/* Per-Stage Visibility Matrix */}
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar'
                ? 'التحكم في ظهور كل مرحلة (تلقائي بالتاريخ / مفتوح / مقفل)'
                : 'Per-Stage Visibility (Auto by Date / Force Open / Force Locked)'}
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
                      {getScheduledDateStr(config.marathonStartDate, st.id)}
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
        </div>
      )}

      {/* TAB 2: 43 STAGES & CHAPTERS EDITOR + REPORTS */}
      {activeTab === 'stages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? 'محرر المراحل والأسئلة والإصحاحات' : '43 Stages & Questions Editor'}
              </h2>
              <select
                value={editingStageId}
                onChange={(e) => handleSelectStageToEdit(Number(e.target.value))}
                className="skeuo-inset rounded-xl px-3 py-2 text-xs font-black outline-none"
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id} className="dark:bg-[#24161b]">
                    {t.stage} {s.dayNumber}: {lang === 'ar' ? s.titleAr : s.titleEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold block mb-1">Title (AR)</label>
                <input
                  type="text"
                  value={editingStage.titleAr}
                  onChange={(e) => setEditingStage({ ...editingStage, titleAr: e.target.value })}
                  className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Title (EN)</label>
                <input
                  type="text"
                  value={editingStage.titleEn}
                  onChange={(e) => setEditingStage({ ...editingStage, titleEn: e.target.value })}
                  className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="font-bold block mb-1">Chapter Reference (AR)</label>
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
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold block mb-1">Reading Pts</label>
                  <input
                    type="number"
                    value={editingStage.readingPoints}
                    onChange={(e) =>
                      setEditingStage({ ...editingStage, readingPoints: Number(e.target.value) })
                    }
                    className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Reading Talents</label>
                  <input
                    type="number"
                    value={editingStage.readingTalents}
                    onChange={(e) =>
                      setEditingStage({ ...editingStage, readingTalents: Number(e.target.value) })
                    }
                    className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="font-bold block mb-1">Intro Story (AR)</label>
              <textarea
                rows={2}
                value={editingStage.storyAr}
                onChange={(e) => setEditingStage({ ...editingStage, storyAr: e.target.value })}
                className="w-full skeuo-inset rounded-xl p-2.5 outline-none"
              />
            </div>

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

              <div className="space-y-3 max-h-80 overflow-y-auto pe-1">
                {editingStage.questions.map((q, qIdx) => (
                  <div key={q.id} className="skeuo-inset rounded-2xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black">#{qIdx + 1}</span>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 text-[11px] font-bold">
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
                          onClick={() => {
                            setEditingStage({
                              ...editingStage,
                              questions: editingStage.questions.filter((_, i) => i !== qIdx),
                            });
                          }}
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
                      className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none"
                    />

                    <div className="grid grid-cols-3 gap-1.5">
                      {q.choicesAr.map((ch, cIdx) => (
                        <input
                          key={cIdx}
                          type="text"
                          value={ch}
                          onChange={(e) => {
                            const next = [...editingStage.questions];
                            const choices = [...q.choicesAr] as [string, string, string];
                            choices[cIdx] = e.target.value;
                            next[qIdx] = { ...q, choicesAr: choices };
                            setEditingStage({ ...editingStage, questions: next });
                          }}
                          className={`rounded-lg px-2 py-1 outline-none border ${
                            q.correctIndex === cIdx
                              ? 'border-emerald-600 bg-emerald-500/15'
                              : 'border-transparent bg-white/60 dark:bg-black/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveStage}
              className="skeuo-btn skeuo-btn-maroon px-6 py-2.5 text-xs sm:text-sm"
            >
              {lang === 'ar' ? 'حفظ تعديلات المرحلة' : 'Save Stage Changes'}
            </button>
          </section>

          {/* Question Reports («بلاغات الأسئلة») */}
          <section className="lg:col-span-4 skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <Flag className="w-5 h-5 text-rose-600" />
              <span>{lang === 'ar' ? 'بلاغات الأسئلة' : 'Question Reports'}</span>
            </h2>
            <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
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
      {activeTab === 'customization' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'تعديل أسماء الرتب والمحاور الأربعة' : 'Edit Rank Names & 4 Stat Axes'}
            </h2>
            <div className="space-y-2 text-xs">
              {config.ranks.map((rk, idx) => (
                <div key={rk.tier} className="skeuo-inset rounded-xl p-2.5 grid grid-cols-3 gap-2">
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
              <span>{lang === 'ar' ? 'المتجر والكوبونات' : 'Store Items & Promo Coupons'}</span>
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
                <span key={c.code} className="skeuo-brass px-2.5 py-1 rounded-full text-[11px] font-black">
                  {c.code} (+{c.talentsBonus}T)
                </span>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: TEAMS & REAL-TIME TEAM CHAT */}
      {activeTab === 'teams' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'إنشاء فريق بشعار مخصص' : 'Create Team with Custom Logo'}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTeamNameAr.trim()) return;
                const updated = dataService.createTeam({
                  nameAr: newTeamNameAr.trim(),
                  nameEn: newTeamNameEn.trim() || newTeamNameAr.trim(),
                  mottoAr: 'تشدد وتشجع',
                  mottoEn: 'Be strong and courageous',
                  emblemColor: '#5C162E',
                  logoUrl: newTeamLogo,
                });
                setTeams(updated);
                setNewTeamNameAr('');
                setNewTeamNameEn('');
                showToast('Team created');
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
              <div className="flex items-center justify-between gap-2">
                <label className="skeuo-btn skeuo-btn-parchment px-3 py-2 text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'شعار الفريق' : 'Team Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleUploadAsset(e.target.files?.[0], 'teamLogo')}
                  />
                </label>
                <button type="submit" className="skeuo-btn skeuo-btn-maroon px-5 py-2 text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'إنشاء الفريق' : 'Create Team'}</span>
                </button>
              </div>
            </form>

            <div className="space-y-2 max-h-52 overflow-y-auto">
              {teams.map((tm) => (
                <div key={tm.id} className="skeuo-inset rounded-xl p-2.5 flex items-center gap-3 text-xs">
                  <img
                    src={tm.logoUrl || '/logo.png'}
                    alt={tm.nameEn}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span className="font-black">
                    {lang === 'ar' ? tm.nameAr : tm.nameEn}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Real-Time Team Chat Moderation */}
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
                if (!adminChatDraft.trim()) return;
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

      {/* TAB 5: PLAYERS & INBOX */}
      {activeTab === 'players' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'إدارة المتسابقين والأدوار والنقاط' : 'Players, Roles & Points'}
            </h2>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pe-1">
              {users.map((u) => (
                <div key={u.id} className="skeuo-inset rounded-2xl p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-black">
                      {u.name} ({u.playerCode})
                    </span>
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
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={u.teamId}
                      onChange={(e) =>
                        setUsers(dataService.adminAdjustUser(u.id, { teamId: e.target.value }))
                      }
                      className="rounded bg-white/70 dark:bg-black/30 px-2 py-1 font-bold outline-none"
                    >
                      {teams.map((tm) => (
                        <option key={tm.id} value={tm.id}>
                          {lang === 'ar' ? tm.nameAr : tm.nameEn}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setUsers(dataService.adminAdjustUser(u.id, { points: u.points + 50 }))
                        }
                        className="skeuo-btn skeuo-btn-gold px-2.5 py-1 text-[10px]"
                      >
                        +50 Pts
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setUsers(dataService.adminAdjustUser(u.id, { talents: u.talents + 20 }))
                        }
                        className="skeuo-btn skeuo-btn-maroon px-2.5 py-1 text-[10px]"
                      >
                        +20 Talents
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <MessageSquare className="w-5 h-5" />
              <span>{lang === 'ar' ? 'رسائل المتسابقين' : 'Player Support Inbox'}</span>
            </h2>
            <div className="space-y-3 max-h-96 overflow-y-auto pe-1">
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
      )}
    </main>
  );
};
