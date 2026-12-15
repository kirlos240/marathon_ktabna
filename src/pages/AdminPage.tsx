import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminTafsirPanel } from '../components/AdminTafsirPanel';
import { Lock, Plus, Shield, Sparkles, Trash2, Upload, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SeasonalTheme, useSeason } from '../contexts/SeasonContext';
import { supabase } from '../lib/supabaseClient';
import { AppRole } from '../services/authService';
import {
  AttendanceRecord,
  AttendanceSession,
  attendanceService,
  FollowUpTask,
} from '../services/attendanceService';
import { AdminNoteItem, AdminTaskItem, eventsService } from '../services/eventsService';

interface MemberRow {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
}

interface TeamRow {
  id: string;
  nameAr: string;
  nameEn: string;
}

export const AdminPage: React.FC = () => {
  const { lang, authProfile, authLoading } = useApp();
  const { settings: seasonSettings, updateSettings: updateSeasonSettings, uploadSeasonalBg } =
    useSeason();

  const [members, setMembers] = useState<MemberRow[]>([]);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [newTeamName, setNewTeamName] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [adminTab, setAdminTab] = useState<'overview' | 'spiritual' | 'games' | 'operations'>(
    'overview'
  );

  // Phase 2 Admin Controls
  const [devTitleAr, setDevTitleAr] = useState('');
  const [devVerseRef, setDevVerseRef] = useState('');
  const [devVerseText, setDevVerseText] = useState('');
  const [devContentAr, setDevContentAr] = useState('');
  const [charNameAr, setCharNameAr] = useState('');
  const [charStoryAr, setCharStoryAr] = useState('');
  const [charactersList, setCharactersList] = useState<
    Array<{ id: string; nameAr: string; isWeek: boolean }>
  >([]);
  const [lessonTitleAr, setLessonTitleAr] = useState('');
  const [lessonContentAr, setLessonContentAr] = useState('');
  const [lessonsList, setLessonsList] = useState<Array<{ id: string; titleAr: string }>>([]);

  // Phase 3 Admin Controls
  const [adjMemberId, setAdjMemberId] = useState('');
  const [adjWallet, setAdjWallet] = useState<'game' | 'spiritual'>('game');
  const [adjAmount, setAdjAmount] = useState(20);
  const [adjReason, setAdjReason] = useState('');
  const [cardsList, setCardsList] = useState<Array<{ id: string; titleAr: string }>>([]);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardContent, setNewCardContent] = useState('');

  // Phase 4 Admin Controls
  const [eventsList, setEventsList] = useState<Array<{ id: string; titleAr: string }>>([]);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventLoc, setNewEventLoc] = useState('');

  // Phase 4 Admin Operations State
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [followUps, setFollowUps] = useState<FollowUpTask[]>([]);
  const [adminTasks, setAdminTasks] = useState<AdminTaskItem[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [adminNotes, setAdminNotes] = useState<AdminNoteItem[]>([]);
  const [newNoteText, setNewNoteText] = useState('');

  const isAdmin = authProfile?.role === 'admin' || authProfile?.role === 'super_admin';
  const isSuperAdmin = authProfile?.role === 'super_admin';

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const loadAdminData = async () => {
    if (!supabase || !isAdmin) return;
    const [profRes, roleRes, teamRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email').order('created_at', { ascending: false }),
      supabase.from('user_roles').select('user_id, role'),
      supabase.from('teams').select('id, name_ar, name_en').order('created_at', { ascending: false }),
    ]);

    const roleMap = new Map<string, AppRole>();
    for (const r of roleRes.data || []) {
      roleMap.set(String(r.user_id), r.role as AppRole);
    }

    setMembers(
      (profRes.data || []).map((p) => ({
        id: String(p.id),
        fullName: String(p.full_name || ''),
        email: String(p.email || ''),
        role: roleMap.get(String(p.id)) || 'member',
      }))
    );

    setTeams(
      (teamRes.data || []).map((t) => ({
        id: String(t.id),
        nameAr: String(t.name_ar),
        nameEn: String(t.name_en),
      }))
    );

    const [sessList, fuList, taskList, noteList, chRes, lsRes, cdRes, evRes] = await Promise.all([
      attendanceService.getSessions(),
      attendanceService.getFollowUps(),
      eventsService.getAdminTasks(),
      eventsService.getAdminNotes(),
      supabase.from('bible_characters').select('id, name_ar, is_character_of_week'),
      supabase.from('lessons').select('id, title_ar').order('created_at', { ascending: false }),
      supabase.from('positive_cards').select('id, title_ar').order('created_at', { ascending: false }),
      supabase.from('events').select('id, title_ar').order('event_date', { ascending: true }),
    ]);
    setCharactersList(
      (chRes.data || []).map((c) => ({
        id: String(c.id),
        nameAr: String(c.name_ar),
        isWeek: Boolean(c.is_character_of_week),
      }))
    );
    setLessonsList(
      (lsRes.data || []).map((l) => ({ id: String(l.id), titleAr: String(l.title_ar) }))
    );
    setCardsList((cdRes.data || []).map((c) => ({ id: String(c.id), titleAr: String(c.title_ar) })));
    setEventsList((evRes.data || []).map((e) => ({ id: String(e.id), titleAr: String(e.title_ar) })));
    setSessions(sessList);
    if (!activeSessionId && sessList[0]?.id) {
      setActiveSessionId(sessList[0].id);
      setRecords(await attendanceService.getRecords(sessList[0].id));
    } else if (activeSessionId) {
      setRecords(await attendanceService.getRecords(activeSessionId));
    }
    setFollowUps(fuList);
    setAdminTasks(taskList);
    setAdminNotes(noteList);
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin]);

  if (authLoading) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 text-center text-sm font-bold">
        {lang === 'ar' ? 'جاري التحقق من الصلاحيات...' : 'Checking permissions...'}
      </main>
    );
  }

  if (!authProfile || !isAdmin) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="skeuo-parchment skeuo-stitched rounded-[2rem] p-7 text-center space-y-4">
          <div className="w-16 h-16 rounded-full skeuo-maroon-panel flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7 text-[#FAE084]" />
          </div>
          <h1 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {lang === 'ar' ? 'مساحة الإدارة المحمية' : 'Protected Admin Workspace'}
          </h1>
          <p className="text-xs text-[#4A3525] dark:text-[#D7C3AE]">
            {authProfile
              ? lang === 'ar'
                ? `أنت مسجل حالياً بدور (${authProfile.role}). يلزم دور admin أو super_admin للدخول.`
                : `Signed in as (${authProfile.role}). Admin or Super Admin role required.`
              : lang === 'ar'
                ? 'سجّل الدخول بحساب Admin أو Super Admin عبر Supabase Auth.'
                : 'Sign in with an Admin or Super Admin account.'}
          </p>
          {!authProfile && (
            <Link to="/auth" className="skeuo-btn skeuo-btn-maroon px-6 py-2.5 text-xs">
              {lang === 'ar' ? 'الذهاب لتسجيل الدخول' : 'Go to Sign In'}
            </Link>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-4 py-6 space-y-6">
      <section className="skeuo-maroon-panel skeuo-stitched rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl skeuo-brass flex items-center justify-center">
            <Shield className="w-6 h-6 text-[#2C1A0E]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-[#FAE084]">
              {lang === 'ar' ? 'لوحة إدارة عيلة درس الكتاب' : 'Bible Study Family Admin'}
            </h1>
            <p className="text-xs text-[#E8DCC8]">
              {authProfile.fullName} • {authProfile.role}
            </p>
          </div>
        </div>
      </section>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 skeuo-brass px-5 py-2.5 rounded-2xl text-xs font-black shadow-2xl">
          {toast}
        </div>
      )}

      {/* Admin Workspace Tabs */}
      <div className="skeuo-inset rounded-2xl p-1.5 flex overflow-x-auto no-scrollbar gap-1.5 text-xs font-black">
        {(
          [
            { id: 'overview', labelAr: 'المواسم والفرق والأعضاء', labelEn: 'Seasons, Teams & Roles' },
            { id: 'spiritual', labelAr: 'التأملات والشخصيات والدروس', labelEn: 'Devotions, Characters & Lessons' },
            { id: 'games', labelAr: 'الألعاب والبطاقات والنقاط', labelEn: 'Games, Cards & Points' },
            { id: 'operations', labelAr: 'الحضور والفعاليات والمهام', labelEn: 'Attendance, Events & Tasks' },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setAdminTab(tb.id)}
            className={`shrink-0 sm:flex-1 py-2.5 px-3 rounded-xl cursor-pointer ${adminTab === tb.id ? 'skeuo-btn-maroon text-white' : ''
              }`}
          >
            {lang === 'ar' ? tb.labelAr : tb.labelEn}
          </button>
        ))}
      </div>

      {adminTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Seasonal Theme & Atmosphere Manager */}
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4 text-xs">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                <span>
                  {lang === 'ar'
                    ? 'إدارة الأجواء والمواسم الكنسية'
                    : 'Seasonal Theme & Atmosphere Manager'}
                </span>
              </h2>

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
                    disabled={!isSuperAdmin}
                    onClick={() => {
                      void updateSeasonSettings({ activeSeason: item.id as SeasonalTheme });
                      showToast(lang === 'ar' ? 'تم تحديث الموسم' : 'Season updated');
                    }}
                    className={`skeuo-btn px-3 py-1.5 text-[11px] ${seasonSettings.activeSeason === item.id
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
                  disabled={!isSuperAdmin}
                  value={seasonSettings.overlayOpacity}
                  onChange={(e) =>
                    void updateSeasonSettings({ overlayOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-[#5C162E]"
                />
              </div>

              {isSuperAdmin && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="skeuo-btn skeuo-btn-gold px-3.5 py-2 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'رفع خلفية موسمية' : 'Upload Seasonal BG'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadSeasonalBg(file);
                        if (url) {
                          await updateSeasonSettings({ activeSeason: 'custom', customBgUrl: url });
                          showToast(lang === 'ar' ? 'تم رفع الخلفية الموسمية' : 'Background uploaded');
                        }
                      }}
                    />
                  </label>
                  {seasonSettings.customBgUrl && (
                    <button
                      type="button"
                      onClick={() => void updateSeasonSettings({ customBgUrl: '' })}
                      className="skeuo-btn skeuo-btn-parchment px-3 py-2"
                    >
                      {lang === 'ar' ? 'إزالة الخلفية' : 'Clear BG'}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Teams Manager */}
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4 text-xs">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
                <Users className="w-5 h-5" />
                <span>{lang === 'ar' ? 'إدارة الفرق' : 'Teams Management'}</span>
              </h2>

              {isSuperAdmin && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newTeamName.trim() || !supabase) return;
                    await supabase.from('teams').insert({
                      id: `team-${Date.now()}`,
                      name_ar: newTeamName.trim(),
                      name_en: newTeamName.trim(),
                    });
                    setNewTeamName('');
                    await loadAdminData();
                    showToast(lang === 'ar' ? 'تم إنشاء الفريق' : 'Team created');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    required
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم الفريق الجديد...' : 'New team name...'}
                    className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none font-bold"
                  />
                  <button type="submit" className="skeuo-btn skeuo-btn-maroon px-4 py-2">
                    <Plus className="w-3.5 h-3.5 text-[#FAE084]" />
                    <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                  </button>
                </form>
              )}

              <div className="space-y-2 max-h-52 overflow-y-auto">
                {teams.map((tm) => (
                  <div key={tm.id} className="skeuo-inset rounded-xl p-2.5 flex items-center justify-between">
                    <span className="font-black">{lang === 'ar' ? tm.nameAr : tm.nameEn}</span>
                    {isSuperAdmin && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!supabase) return;
                          await supabase.from('teams').delete().eq('id', tm.id);
                          await loadAdminData();
                        }}
                        className="text-rose-600 hover:opacity-80"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Members & Roles */}
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4 text-xs">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? `الأعضاء والأدوار (${members.length})` : `Members & Roles (${members.length})`}
            </h2>

            <div className="space-y-2 max-h-96 overflow-y-auto">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="skeuo-inset rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-black text-sm">{m.fullName || m.email}</div>
                    <div className="opacity-75" dir="ltr">
                      {m.email}
                    </div>
                  </div>

                  <select
                    disabled={!isSuperAdmin}
                    value={m.role}
                    onChange={async (e) => {
                      if (!supabase) return;
                      const nextRole = e.target.value as AppRole;
                      await supabase
                        .from('user_roles')
                        .upsert({ user_id: m.id, role: nextRole }, { onConflict: 'user_id' });
                      await loadAdminData();
                      showToast(lang === 'ar' ? 'تم تحديث الدور' : 'Role updated');
                    }}
                    className="rounded-xl bg-white/70 dark:bg-black/30 px-3 py-1.5 font-black outline-none"
                  >
                    <option value="member">member</option>
                    <option value="admin">admin</option>
                    <option value="super_admin">super_admin</option>
                  </select>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {adminTab === 'spiritual' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'نشر تأمل يومي جديد' : 'Publish Daily Devotional'}
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supabase || !devTitleAr.trim()) return;
                await supabase.from('devotionals').upsert(
                  {
                    devotion_date: new Date().toISOString().slice(0, 10),
                    title_ar: devTitleAr.trim(),
                    title_en: devTitleAr.trim(),
                    verse_ref_ar: devVerseRef.trim(),
                    verse_ref_en: devVerseRef.trim(),
                    verse_text_ar: devVerseText.trim(),
                    verse_text_en: devVerseText.trim(),
                    content_ar: devContentAr.trim(),
                    content_en: devContentAr.trim(),
                  },
                  { onConflict: 'devotion_date' }
                );
                setDevTitleAr('');
                setDevVerseRef('');
                setDevVerseText('');
                setDevContentAr('');
                showToast(lang === 'ar' ? 'تم حفظ التأمل اليومي' : 'Devotional saved');
              }}
              className="space-y-2"
            >
              <input type="text" required value={devTitleAr} onChange={(e) => setDevTitleAr(e.target.value)} placeholder={lang === 'ar' ? 'عنوان التأمل' : 'Title'} className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none font-bold" />
              <input type="text" required value={devVerseRef} onChange={(e) => setDevVerseRef(e.target.value)} placeholder={lang === 'ar' ? 'شاهد الآية' : 'Verse ref'} className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none" />
              <input type="text" required value={devVerseText} onChange={(e) => setDevVerseText(e.target.value)} placeholder={lang === 'ar' ? 'نص الآية' : 'Verse text'} className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none" />
              <textarea rows={2} required value={devContentAr} onChange={(e) => setDevContentAr(e.target.value)} placeholder={lang === 'ar' ? 'نص التأمل' : 'Reflection'} className="w-full skeuo-inset rounded-xl p-3 outline-none resize-none" />
              <button type="submit" className="skeuo-btn skeuo-btn-maroon w-full py-2">{lang === 'ar' ? 'حفظ التأمل' : 'Save Devotional'}</button>
            </form>
          </section>

          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'الشخصيات الكتابية والدروس' : 'Characters & Lessons'}
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supabase || !charNameAr.trim()) return;
                await supabase.from('bible_characters').insert({
                  name_ar: charNameAr.trim(),
                  name_en: charNameAr.trim(),
                  story_ar: charStoryAr.trim(),
                  story_en: charStoryAr.trim(),
                });
                setCharNameAr('');
                setCharStoryAr('');
                await loadAdminData();
              }}
              className="flex gap-2"
            >
              <input type="text" required value={charNameAr} onChange={(e) => setCharNameAr(e.target.value)} placeholder={lang === 'ar' ? 'اسم الشخصية...' : 'Character name...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none font-bold" />
              <input type="text" value={charStoryAr} onChange={(e) => setCharStoryAr(e.target.value)} placeholder={lang === 'ar' ? 'نبذة...' : 'Story...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none" />
              <button type="submit" className="skeuo-btn skeuo-btn-gold px-3 py-2">{lang === 'ar' ? 'إضافة' : 'Add'}</button>
            </form>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {charactersList.map((c) => (
                <div key={c.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                  <span className="font-bold">{c.nameAr}</span>
                  <button type="button" onClick={async () => { await supabase?.from('bible_characters').delete().eq('id', c.id); await loadAdminData(); }} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supabase || !lessonTitleAr.trim()) return;
                await supabase.from('lessons').insert({
                  title_ar: lessonTitleAr.trim(),
                  title_en: lessonTitleAr.trim(),
                  content_ar: lessonContentAr.trim(),
                  content_en: lessonContentAr.trim(),
                });
                setLessonTitleAr('');
                setLessonContentAr('');
                await loadAdminData();
              }}
              className="flex gap-2 pt-2"
            >
              <input type="text" required value={lessonTitleAr} onChange={(e) => setLessonTitleAr(e.target.value)} placeholder={lang === 'ar' ? 'عنوان الدرس...' : 'Lesson title...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none font-bold" />
              <input type="text" value={lessonContentAr} onChange={(e) => setLessonContentAr(e.target.value)} placeholder={lang === 'ar' ? 'محتوى...' : 'Content...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none" />
              <button type="submit" className="skeuo-btn skeuo-btn-maroon px-3 py-2">{lang === 'ar' ? 'إضافة درس' : 'Add Lesson'}</button>
            </form>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {lessonsList.map((l) => (
                <div key={l.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                  <span className="font-bold">{l.titleAr}</span>
                  <button type="button" onClick={async () => { await supabase?.from('lessons').delete().eq('id', l.id); await loadAdminData(); }} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {adminTab === 'games' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'تعديل نقاط الأعضاء يدوياً (مع سجل Audit)' : 'Manual Point Adjustment'}
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supabase || !adjMemberId) return;
                await supabase.rpc('award_points', {
                  p_user_id: adjMemberId,
                  p_wallet_type: adjWallet,
                  p_amount: Number(adjAmount) || 0,
                  p_reason: adjReason.trim() || 'Admin manual adjustment',
                });
                setAdjReason('');
                showToast(lang === 'ar' ? 'تم تعديل النقاط وتسجيلها' : 'Points adjusted');
              }}
              className="space-y-2"
            >
              <select required value={adjMemberId} onChange={(e) => setAdjMemberId(e.target.value)} className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none">
                <option value="">{lang === 'ar' ? '— اختر العضو —' : '— Select Member —'}</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName || m.email}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={adjWallet} onChange={(e) => setAdjWallet(e.target.value as 'game' | 'spiritual')} className="skeuo-inset rounded-xl px-3 py-2 font-bold outline-none">
                  <option value="game">{lang === 'ar' ? 'نقاط الألعاب' : 'Game Points'}</option>
                  <option value="spiritual">{lang === 'ar' ? 'النقاط الروحية' : 'Spiritual Points'}</option>
                </select>
                <input type="number" value={adjAmount} onChange={(e) => setAdjAmount(Number(e.target.value))} className="skeuo-inset rounded-xl px-3 py-2 font-bold outline-none" />
              </div>
              <input type="text" required value={adjReason} onChange={(e) => setAdjReason(e.target.value)} placeholder={lang === 'ar' ? 'السبب (مطلوب للتوثيق)...' : 'Reason...'} className="w-full skeuo-inset rounded-xl px-3 py-2 outline-none" />
              <button type="submit" className="skeuo-btn skeuo-btn-maroon w-full py-2">{lang === 'ar' ? 'تطبيق التعديل' : 'Apply Adjustment'}</button>
            </form>
          </section>

          <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? 'إدارة البطاقات الإيجابية والفوازير' : 'Positive Cards Manager'}
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supabase || !newCardTitle.trim()) return;
                await supabase.from('positive_cards').insert({
                  card_type: 'positive',
                  title_ar: newCardTitle.trim(),
                  title_en: newCardTitle.trim(),
                  content_ar: newCardContent.trim(),
                  content_en: newCardContent.trim(),
                });
                setNewCardTitle('');
                setNewCardContent('');
                await loadAdminData();
              }}
              className="flex gap-2"
            >
              <input type="text" required value={newCardTitle} onChange={(e) => setNewCardTitle(e.target.value)} placeholder={lang === 'ar' ? 'العنوان...' : 'Title...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none font-bold" />
              <input type="text" required value={newCardContent} onChange={(e) => setNewCardContent(e.target.value)} placeholder={lang === 'ar' ? 'النص...' : 'Content...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none" />
              <button type="submit" className="skeuo-btn skeuo-btn-gold px-3 py-2">{lang === 'ar' ? 'إضافة' : 'Add'}</button>
            </form>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {cardsList.map((c) => (
                <div key={c.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                  <span className="font-bold">{c.titleAr}</span>
                  <button type="button" onClick={async () => { await supabase?.from('positive_cards').delete().eq('id', c.id); await loadAdminData(); }} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {adminTab === 'operations' && (
        <>
          {/* Phase 4: Attendance, Follow-Up, Tasks & Private Admin Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                  {lang === 'ar' ? 'الحضور (QR / يدوي) والتصدير' : 'Attendance & CSV Export'}
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    attendanceService.exportCsv(
                      'members-attendance.csv',
                      ['Name', 'Email', 'Role', 'Present'],
                      members.map((m) => [
                        m.fullName,
                        m.email,
                        m.role,
                        records.some((r) => r.userId === m.id) ? 'Yes' : 'No',
                      ])
                    )
                  }
                  className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px]"
                >
                  {lang === 'ar' ? 'تصدير CSV' : 'Export CSV'}
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newSessionTitle.trim()) return;
                  await attendanceService.createSession(
                    newSessionTitle,
                    new Date().toISOString().slice(0, 10)
                  );
                  setNewSessionTitle('');
                  await loadAdminData();
                  showToast(lang === 'ar' ? 'تم إنشاء جلسة الحضور' : 'Session created');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  required
                  value={newSessionTitle}
                  onChange={(e) => setNewSessionTitle(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسم الاجتماع / الجلسة...' : 'Session title...'}
                  className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none font-bold"
                />
                <button type="submit" className="skeuo-btn skeuo-btn-maroon px-4 py-2">
                  {lang === 'ar' ? 'جلسة جديدة' : 'New Session'}
                </button>
              </form>

              {sessions.length > 0 && (
                <select
                  value={activeSessionId}
                  onChange={async (e) => {
                    setActiveSessionId(e.target.value);
                    setRecords(await attendanceService.getRecords(e.target.value));
                  }}
                  className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.titleAr} ({s.sessionDate}) — QR: {s.qrCodeToken}
                    </option>
                  ))}
                </select>
              )}

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {members.map((m) => {
                  const present = records.some((r) => r.userId === m.id);
                  return (
                    <div key={m.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                      <span className="font-bold">{m.fullName || m.email}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={!activeSessionId || present}
                          onClick={async () => {
                            await attendanceService.markAttendance(activeSessionId, m.id, 'manual');
                            await loadAdminData();
                          }}
                          className={`skeuo-btn px-2.5 py-1 text-[10px] ${present ? 'bg-emerald-700 text-white' : 'skeuo-btn-gold'
                            }`}
                        >
                          {present ? '✓ حاضر' : 'تسجيل حضور'}
                        </button>
                        {!present && (
                          <button
                            type="button"
                            onClick={async () => {
                              await attendanceService.createFollowUp(m.id, 'غياب عن الاجتماع');
                              await loadAdminData();
                              showToast(lang === 'ar' ? 'تمت إضافته للافتقاد' : 'Added to follow-up');
                            }}
                            className="skeuo-btn skeuo-btn-parchment px-2 py-1 text-[10px]"
                          >
                            افتقاد
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? 'الافتقاد، مهام الخدام، والملاحظات الخاصة' : 'Follow-Up, Tasks & Notes'}
              </h2>

              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {followUps.map((f) => (
                  <div key={f.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                    <span className="font-bold">{f.reason}</span>
                    <select
                      value={f.status}
                      onChange={async (e) => {
                        await attendanceService.updateFollowUpStatus(
                          f.id,
                          e.target.value as FollowUpTask['status']
                        );
                        await loadAdminData();
                      }}
                      className="rounded bg-white/70 dark:bg-black/30 px-2 py-0.5 font-bold"
                    >
                      <option value="open">open</option>
                      <option value="contacted">contacted</option>
                      <option value="resolved">resolved</option>
                    </select>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await eventsService.addAdminTask(newTaskTitle);
                  setNewTaskTitle('');
                  await loadAdminData();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={lang === 'ar' ? 'مهمة جديدة للخدام...' : 'New admin task...'}
                  className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none"
                />
                <button type="submit" className="skeuo-btn skeuo-btn-gold px-3 py-2">
                  {lang === 'ar' ? 'إضافة مهمة' : 'Add Task'}
                </button>
              </form>

              <div className="space-y-1 max-h-24 overflow-y-auto">
                {adminTasks.map((t) => (
                  <div key={t.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                    <span className="font-bold">{t.title}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await eventsService.updateAdminTask(t.id, t.status === 'done' ? 'todo' : 'done');
                        await loadAdminData();
                      }}
                      className="skeuo-btn skeuo-btn-parchment px-2 py-0.5 text-[10px]"
                    >
                      {t.status}
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!authProfile) return;
                  await eventsService.addAdminNote(authProfile.id, newNoteText);
                  setNewNoteText('');
                  await loadAdminData();
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder={lang === 'ar' ? 'ملاحظة إدارية خاصة...' : 'Private admin note...'}
                  className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none"
                />
                <button type="submit" className="skeuo-btn skeuo-btn-maroon px-3 py-2">
                  {lang === 'ar' ? 'حفظ' : 'Save'}
                </button>
              </form>

              <div className="space-y-1 max-h-24 overflow-y-auto">
                {adminNotes.map((n) => (
                  <div key={n.id} className="skeuo-inset rounded-xl p-2 font-bold">
                    🔒 {n.noteText}
                  </div>
                ))}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newEventTitle.trim()) return;
                  await eventsService.createEvent({
                    titleAr: newEventTitle,
                    descriptionAr: newEventTitle,
                    eventDate: new Date(Date.now() + 7 * 86400000).toISOString(),
                    location: newEventLoc,
                    capacity: 100,
                  });
                  setNewEventTitle('');
                  setNewEventLoc('');
                  await loadAdminData();
                  showToast(lang === 'ar' ? 'تمت إضافة الفعالية' : 'Event created');
                }}
                className="flex gap-2 pt-2 border-t border-[#C9B596]/40"
              >
                <input type="text" required value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder={lang === 'ar' ? 'فعالية جديدة...' : 'New event...'} className="flex-1 skeuo-inset rounded-xl px-3 py-2 outline-none" />
                <input type="text" value={newEventLoc} onChange={(e) => setNewEventLoc(e.target.value)} placeholder={lang === 'ar' ? 'المكان...' : 'Location...'} className="w-28 skeuo-inset rounded-xl px-2 py-2 outline-none" />
                <button type="submit" className="skeuo-btn skeuo-btn-gold px-3 py-2">{lang === 'ar' ? 'إضافة' : 'Add'}</button>
              </form>
              <div className="space-y-1 max-h-20 overflow-y-auto">
                {eventsList.map((ev) => (
                  <div key={ev.id} className="skeuo-inset rounded-xl p-2 flex items-center justify-between">
                    <span className="font-bold">{ev.titleAr}</span>
                    <button type="button" onClick={async () => { await supabase?.from('events').delete().eq('id', ev.id); await loadAdminData(); }} className="text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </div>
            </section>
          </div>
      <AdminTafsirPanel />
      </>
      )}
    </main >
  );
};
