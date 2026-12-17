import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  Gamepad2,
  Lock,
  Plus,
  Settings,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminTafsirPanel } from '../components/AdminTafsirPanel';
import { BibleBook, bibleService } from '../services/bibleService';
import { useApp } from '../contexts/AppContext';
import { SeasonalTheme, useSeason } from '../contexts/SeasonContext';
import { supabase } from '../lib/supabaseClient';
import { AppRole } from '../services/authService';
import { phase5Service, RedemptionRequest, RewardItem } from '../services/phase5Service';

type AdminTab = 'overview' | 'members' | 'content' | 'attendance' | 'interactive' | 'reading' | 'audit' | 'settings';

export const AdminPage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const isAr = lang === 'ar';
  const {
    settings,
    updateSettings,
    uploadSeasonalBg,
  } = useSeason();
  const activeSeason = settings.activeSeason;
  const overlayOpacity = settings.overlayOpacity;

  const [tab, setTab] = useState<AdminTab>('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Overview
  const [stats, setStats] = useState({ membersCount: 0, teamsCount: 0, eventsCount: 0, pendingRedemptions: 0, booksCount: 0 });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Reading Status & Super Admin Audit
  const [readingDate, setReadingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [readingSessionId, setReadingSessionId] = useState('genesis:1');
  const [readingRows, setReadingRows] = useState<any[]>([]);
  const [sysAuditRows, setSysAuditRows] = useState<any[]>([]);
  const [sysAuditFilter, setSysAuditFilter] = useState('');

  // Members & Teams & Points
  const [members, setMembers] = useState<any[]>([]);
  const [memberCodes, setMemberCodes] = useState<Record<string, string>>({});
  const [memberFilter, setMemberFilter] = useState<'all' | 'pending'>('all');
  const [inviteModal, setInviteModal] = useState<{ name: string; phone: string; link: string } | null>(null);
  const [pendingInvites, setPendingInvites] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [newTeamNameAr, setNewTeamNameAr] = useState('');
  const [newTeamNameEn, setNewTeamNameEn] = useState('');
  const [ptsUserId, setPtsUserId] = useState('');
  const [ptsWallet, setPtsWallet] = useState<'game_points' | 'spiritual_points'>('game_points');
  const [ptsAmount, setPtsAmount] = useState(10);
  const [ptsReason, setPtsReason] = useState('');

  // Content (Devotionals, Lessons, Daily Assigned Reading)
  const [bibleBooks, setBibleBooks] = useState<BibleBook[]>([]);
  const [assignedBookId, setAssignedBookId] = useState('genesis');
  const [assignedChapter, setAssignedChapter] = useState(1);
  const [assignedNote, setAssignedNote] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [devTitleAr, setDevTitleAr] = useState('');
  const [devVerseRef, setDevVerseRef] = useState('');
  const [devBodyAr, setDevBodyAr] = useState('');
  const [lessonTitleAr, setLessonTitleAr] = useState('');
  const [lessonRef, setLessonRef] = useState('');

  // Attendance & Events
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventsList, setEventsList] = useState<any[]>([]);

  // Interactive (Seasons, Rewards, Redemptions)
  const [seasonTitleAr, setSeasonTitleAr] = useState('');
  const [seasonTitleEn, setSeasonTitleEn] = useState('');
  const [rewards, setRewards] = useState<RewardItem[]>([]);
  const [rewardTitleAr, setRewardTitleAr] = useState('');
  const [rewardCost, setRewardCost] = useState(50);
  const [redemptions, setRedemptions] = useState<RedemptionRequest[]>([]);

  // Settings
  const [siteNameAr, setSiteNameAr] = useState('عيلة درس الكتاب');
  const [siteNameEn, setSiteNameEn] = useState('Bible Study Family');
  const [bannerTextAr, setBannerTextAr] = useState('');
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [enableGames, setEnableGames] = useState(true);
  const [enableChat, setEnableChat] = useState(true);
  const [enableMarathon, setEnableMarathon] = useState(true);
  const [enableRewards, setEnableRewards] = useState(true);

  const isAdmin = authProfile?.role === 'admin' || authProfile?.role === 'super_admin';

  const notify = (msg: string, isErr = false) => {
    if (isErr) {
      setErrorMsg(msg);
      setStatusMsg('');
    } else {
      setStatusMsg(msg);
      setErrorMsg('');
    }
  };

  const loadAll = async () => {
    if (!supabase || !isAdmin) return;
    try {
      const [an, logs, profs, tms, sess, evs, rws, rds, stg, bks, asg, codesRes, invRes, rolesRes] = await Promise.all([
        phase5Service.getAdminAnalytics(),
        supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(15),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('teams').select('*').order('name_ar'),
        supabase.from('attendance_sessions').select('*').order('session_date', { ascending: false }).limit(15),
        supabase.from('events').select('*').order('event_date', { ascending: false }).limit(15),
        phase5Service.getRewards(false),
        phase5Service.getRedemptionRequests(),
        supabase.from('app_settings').select('*').eq('id', 'default').maybeSingle(),
        bibleService.getBooks(),
        bibleService.getAssignedReading(),
        supabase.rpc('admin_get_member_codes'),
        supabase.from('admin_invites').select('id, member_id, expires_at, status, profiles(full_name)').eq('status', 'pending').order('created_at', { ascending: false }),
        supabase.from('user_roles').select('user_id, role'),
      ]);
      if (profs.error) {
        console.error('Failed to load profiles:', profs.error);
        notify(profs.error.message, true);
      }
      const roleMap: Record<string, string> = {};
      for (const r of (rolesRes?.data || []) as any[]) {
        roleMap[r.user_id] = r.role;
      }
      const mergedMembers = (profs.data || []).map((m: any) => ({
        ...m,
        role: roleMap[m.id] || roleMap[m.auth_user_id] || 'member',
      }));
      setPendingInvites((invRes?.data || []) as any[]);
      const codeMap: Record<string, string> = {};
      for (const row of (codesRes.data || []) as any[]) {
        codeMap[row.member_id] = row.access_code;
      }
      setMemberCodes(codeMap);
      setBibleBooks(bks);
      if (asg.bookId) {
        setAssignedBookId(asg.bookId);
        setAssignedChapter(asg.chapterNumber);
        setAssignedNote(asg.note);
      }
      setStats(an);
      setAuditLogs(logs.data || []);
      setMembers(mergedMembers);
      setTeams(tms.data || []);
      setSessions(sess.data || []);
      setEventsList(evs.data || []);
      setRewards(rws);
      setRedemptions(rds);
      if (stg.data) {
        setSiteNameAr(stg.data.site_name_ar || 'عيلة درس الكتاب');
        setSiteNameEn(stg.data.site_name_en || 'Bible Study Family');
        setBannerTextAr(stg.data.banner_text_ar || '');
        setBannerEnabled(Boolean(stg.data.banner_enabled));
        setEnableGames(stg.data.enable_games ?? true);
        setEnableChat(stg.data.enable_chat ?? true);
        setEnableMarathon(stg.data.enable_marathon ?? true);
        setEnableRewards(stg.data.enable_rewards ?? true);
      }
    } catch (e: any) {
      notify(e?.message || 'Load error', true);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [isAdmin]);

  if (!authProfile) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Lock className="w-12 h-12 mx-auto text-[#5C162E] dark:text-[#D4AF37]" />
        <h1 className="text-xl font-bold">{isAr ? 'يرجى تسجيل الدخول أولاً' : 'Please Sign In First'}</h1>
        <Link to="/auth" className="inline-block px-5 py-2.5 rounded-xl bg-[#5C162E] text-white text-sm font-bold">
          {isAr ? 'تسجيل الدخول' : 'Sign In'}
        </Link>
        {inviteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#241418] border border-[#D4AF37] p-5 space-y-3 text-xs">
            <h3 className="font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
              {isAr ? `دعوة ترقية إلى أدمن — ${inviteModal.name}` : `Admin Invite — ${inviteModal.name}`}
            </h3>
            <input readOnly dir="ltr" value={inviteModal.link} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-black/5 dark:bg-black/30 font-mono text-[11px]" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const msg = `مرحباً ${inviteModal.name}، تم ترقيتك لأدمن في منصة عيلة درس الكتاب. أكمل تفعيل حسابك من هنا: ${inviteModal.link}`;
                  try {
                    await navigator.clipboard.writeText(msg);
                  } catch {
                    const ta = document.createElement('textarea');
                    ta.value = msg;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  }
                  notify(isAr ? 'تم نسخ رسالة الدعوة والرابط ✓' : 'Invite message & link copied ✓');
                }}
                className="px-3 py-2 rounded-xl bg-[#5C162E] text-white font-bold"
              >
                {isAr ? 'نسخ رسالة الدعوة' : 'Copy Invite Message'}
              </button>
              {inviteModal.phone && (
                <a
                  href={`https://wa.me/${inviteModal.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً ${inviteModal.name}، تم ترقيتك لأدمن في منصة عيلة درس الكتاب. أكمل تفعيل حسابك من هنا: ${inviteModal.link}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {isAr ? 'إرسال عبر واتساب' : 'Send WhatsApp'}
                </a>
              )}
              <button type="button" onClick={() => setInviteModal(null)} className="px-3 py-2 rounded-xl border border-[#D4AF37]/40 font-bold ms-auto">
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingInvites.length > 0 && tab === 'members' && (
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-4 space-y-2 text-xs">
          <h3 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'دعوات الترقية المعلقة' : 'Pending Admin Invites'}</h3>
          {pendingInvites.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between p-2 rounded-xl bg-[#FAF6F0] dark:bg-black/20">
              <span className="font-bold">{inv.profiles?.full_name || inv.member_id}</span>
              <button
                type="button"
                onClick={async () => {
                  await supabase?.from('admin_invites').update({ status: 'revoked' }).eq('id', inv.id);
                  notify(isAr ? 'تم إلغاء الدعوة' : 'Invite revoked');
                  await loadAll();
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
              >
                {isAr ? 'إلغاء الدعوة' : 'Revoke'}
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <Shield className="w-12 h-12 mx-auto text-rose-500" />
        <h1 className="text-xl font-bold">{isAr ? 'هذه الصفحة للإدارة فقط' : 'Admin Access Only'}</h1>
        {inviteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#241418] border border-[#D4AF37] p-5 space-y-3 text-xs">
            <h3 className="font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
              {isAr ? `دعوة ترقية إلى أدمن — ${inviteModal.name}` : `Admin Invite — ${inviteModal.name}`}
            </h3>
            <input readOnly dir="ltr" value={inviteModal.link} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-black/5 dark:bg-black/30 font-mono text-[11px]" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const msg = `مرحباً ${inviteModal.name}، تم ترقيتك لأدمن في منصة عيلة درس الكتاب. أكمل تفعيل حسابك من هنا: ${inviteModal.link}`;
                  try {
                    await navigator.clipboard.writeText(msg);
                  } catch {
                    const ta = document.createElement('textarea');
                    ta.value = msg;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  }
                  notify(isAr ? 'تم نسخ رسالة الدعوة والرابط ✓' : 'Invite message & link copied ✓');
                }}
                className="px-3 py-2 rounded-xl bg-[#5C162E] text-white font-bold"
              >
                {isAr ? 'نسخ رسالة الدعوة' : 'Copy Invite Message'}
              </button>
              {inviteModal.phone && (
                <a
                  href={`https://wa.me/${inviteModal.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً ${inviteModal.name}، تم ترقيتك لأدمن في منصة عيلة درس الكتاب. أكمل تفعيل حسابك من هنا: ${inviteModal.link}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {isAr ? 'إرسال عبر واتساب' : 'Send WhatsApp'}
                </a>
              )}
              <button type="button" onClick={() => setInviteModal(null)} className="px-3 py-2 rounded-xl border border-[#D4AF37]/40 font-bold ms-auto">
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingInvites.length > 0 && tab === 'members' && (
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-4 space-y-2 text-xs">
          <h3 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'دعوات الترقية المعلقة' : 'Pending Admin Invites'}</h3>
          {pendingInvites.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between p-2 rounded-xl bg-[#FAF6F0] dark:bg-black/20">
              <span className="font-bold">{inv.profiles?.full_name || inv.member_id}</span>
              <button
                type="button"
                onClick={async () => {
                  await supabase?.from('admin_invites').update({ status: 'revoked' }).eq('id', inv.id);
                  notify(isAr ? 'تم إلغاء الدعوة' : 'Invite revoked');
                  await loadAll();
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
              >
                {isAr ? 'إلغاء الدعوة' : 'Revoke'}
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
    );
  }

  const isSuperAdmin = authProfile?.role === 'super_admin';
  const tabs: { id: AdminTab; ar: string; en: string; icon: React.FC<any> }[] = [
    { id: 'overview', ar: 'نظرة عامة', en: 'Overview', icon: BarChart3 },
    { id: 'members', ar: 'الأعضاء والفرق', en: 'Members & Teams', icon: Users },
    { id: 'content', ar: 'المحتوى والتفاسير', en: 'Content & Tafsir', icon: BookOpen },
    { id: 'reading', ar: 'متابعة القراءة', en: 'Reading Status', icon: BookOpen },
    { id: 'attendance', ar: 'الحضور والفعاليات', en: 'Attendance & Events', icon: CalendarCheck },
    { id: 'interactive', ar: 'الألعاب والمكافآت', en: 'Games & Rewards', icon: Gamepad2 },
    ...(isSuperAdmin ? [{ id: 'audit' as AdminTab, ar: 'سجل النظام', en: 'System Audit', icon: Shield }] : []),
    { id: 'settings', ar: 'إعدادات المنصة', en: 'Site Settings', icon: Settings },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6 pb-24">
      <div className="rounded-2xl p-5 bg-gradient-to-r from-[#5C162E] to-[#3B0C1C] text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black">{isAr ? 'مركز التحكم الشامل للإدارة' : 'Admin Control Center'}</h1>
          <p className="text-xs text-white/80">{isAr ? 'تحكم كامل في الأعضاء، المحتوى، التفاسير، الحضور، المكافآت، والمظهر' : 'Full control over members, content, tafsir, attendance, rewards & settings'}</p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37] text-[#FAE084] text-xs font-bold">
          {authProfile.role.toUpperCase()}
        </span>
      </div>

      {statusMsg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">{statusMsg}</div>}
      {errorMsg && <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold">{errorMsg}</div>}

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${active ? 'bg-[#5C162E] text-white shadow' : 'bg-white/80 dark:bg-white/5 text-[#4A3525] dark:text-[#FAF6F0] border border-[#D4AF37]/25'
                }`}
            >
              <Icon className="w-4 h-4" />
              <span>{isAr ? t.ar : t.en}</span>
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: isAr ? 'الأعضاء' : 'Members', val: stats.membersCount },
              { label: isAr ? 'الفرق' : 'Teams', val: stats.teamsCount },
              { label: isAr ? 'الفعاليات' : 'Events', val: stats.eventsCount },
              { label: isAr ? 'طلبات الاستبدال' : 'Pending Rewards', val: stats.pendingRedemptions },
              { label: isAr ? 'أسفار الكتاب' : 'Bible Books', val: stats.booksCount },
            ].map((c) => (
              <div key={c.label} className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-4 text-center">
                <p className="text-2xl font-black text-[#5C162E] dark:text-[#D4AF37]">{c.val}</p>
                <p className="text-xs font-bold text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{c.label}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إرسال إشعار جماعي لجميع الأعضاء' : 'Broadcast Notification'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                await supabase?.from('notifications').insert({ user_id: null, title_ar: notifTitle, title_en: notifTitle, body_ar: notifBody, body_en: notifBody });
                setNotifTitle(''); setNotifBody('');
                notify(isAr ? 'تم إرسال الإشعار للجميع' : 'Notification sent');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isAr ? 'عنوان الإشعار...' : 'Title...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isAr ? 'نص الرسالة...' : 'Message...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إرسال للجميع' : 'Send All'}</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
            <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'سجل التدقيق الأخير' : 'Recent Audit Logs'}</h2>
            <div className="divide-y divide-[#D4AF37]/15 text-xs">
              {auditLogs.map((l) => (
                <div key={l.id} className="py-2 flex items-center justify-between">
                  <span className="font-bold">{l.action}</span>
                  <span className="text-[#4A3525]/60 dark:text-[#FAF6F0]/60">{new Date(l.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إدارة الأعضاء والموافقات' : 'Members & Approvals'}</h2>
              <div className="flex gap-1.5 text-[11px] font-bold">
                <button type="button" onClick={() => setMemberFilter('all')} className={`px-2.5 py-1 rounded-lg ${memberFilter === 'all' ? 'bg-[#5C162E] text-white' : 'bg-black/5 dark:bg-white/10'}`}>
                  {isAr ? `الكل (${members.length})` : `All (${members.length})`}
                </button>
                <button type="button" onClick={() => setMemberFilter('pending')} className={`px-2.5 py-1 rounded-lg ${memberFilter === 'pending' ? 'bg-amber-600 text-white' : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'}`}>
                  {isAr ? `المعلقة (${members.filter((x) => x.approval_status === 'pending').length})` : `Pending (${members.filter((x) => x.approval_status === 'pending').length})`}
                </button>
              </div>
            </div>
            <div className="space-y-2 max-h-[28rem] overflow-y-auto">
              {members
                .filter((m) => memberFilter === 'all' || m.approval_status === 'pending')
                .map((m) => (
                <div key={m.id} className="p-3 rounded-xl bg-[#FAF6F0] dark:bg-black/20 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {m.avatar_url && (
                      <img src={m.avatar_url} alt={m.full_name} className="w-10 h-10 rounded-full object-cover border border-[#D4AF37] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="font-bold truncate">{m.full_name || m.email}</p>
                      <p className="text-[11px] opacity-70 truncate">
                        {m.phone || m.email} · <span className="font-bold">{m.approval_status || 'approved'}</span>
                        {memberCodes[m.id] && (
                          <span className="ms-2 px-1.5 py-0.5 rounded bg-[#5C162E]/10 dark:bg-[#D4AF37]/20 text-[#5C162E] dark:text-[#FAE084] font-mono font-bold">
                            {memberCodes[m.id]}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {memberCodes[m.id] && (
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(memberCodes[m.id]);
                          notify(isAr ? 'تم نسخ الكود' : 'Code copied');
                        }}
                        className="px-2 py-1 rounded-lg bg-[#D4AF37]/20 text-[#5C162E] dark:text-[#FAE084] font-bold text-[11px]"
                      >
                        {isAr ? 'نسخ' : 'Copy'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase?.rpc('admin_reset_member_credentials', { p_member_id: m.id, p_new_password: '' });
                        notify(isAr ? 'تم توليد كود جديد' : 'New code generated');
                        await loadAll();
                      }}
                      className="px-2 py-1 rounded-lg bg-black/10 dark:bg-white/10 font-bold text-[11px]"
                    >
                      {isAr ? 'كود جديد' : 'Reset'}
                    </button>
                    {m.approval_status === 'approved' && (m.role || 'member') === 'member' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const { data: tok, error } = await supabase!.rpc('admin_create_promotion_invite', { p_member_id: m.id });
                          if (error || !tok) {
                            notify(error?.message || 'Error', true);
                            return;
                          }
                          const link = `${window.location.origin}/admin/complete-setup?token=${tok}`;
                          setInviteModal({ name: m.full_name || '', phone: m.phone || '', link });
                          await loadAll();
                        }}
                        className="px-2 py-1 rounded-lg bg-[#5C162E] text-white font-bold text-[11px]"
                      >
                        {isAr ? 'ترقية لأدمن' : 'Promote'}
                      </button>
                    )}
                    {m.approval_status !== 'approved' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase?.from('profiles').update({ approval_status: 'approved' }).eq('id', m.id);
                          await supabase?.rpc('log_audit_event', { p_actor_id: authProfile.id, p_action: 'MEMBER_APPROVED', p_details: { member_id: m.id, name: m.full_name } });
                          notify(isAr ? 'تمت الموافقة على العضو' : 'Member approved');
                          await loadAll();
                        }}
                        className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                      >
                        {isAr ? 'موافقة' : 'Approve'}
                      </button>
                    )}
                    {m.approval_status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await supabase?.from('profiles').update({ approval_status: 'rejected' }).eq('id', m.id);
                          await supabase?.rpc('log_audit_event', { p_actor_id: authProfile.id, p_action: 'MEMBER_REJECTED', p_details: { member_id: m.id, name: m.full_name } });
                          notify(isAr ? 'تم رفض العضو' : 'Member rejected');
                          await loadAll();
                        }}
                        className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
                      >
                        {isAr ? 'رفض' : 'Reject'}
                      </button>
                    )}
                    <select
                      value={m.role || 'member'}
                      onChange={async (e) => {
                        const role = e.target.value as AppRole;
                        await supabase?.from('user_roles').upsert({ user_id: m.id, role });
                        notify(isAr ? 'تم تحديث الصلاحية' : 'Role updated');
                        await loadAll();
                      }}
                      className="px-2 py-1 rounded-lg border border-[#D4AF37]/30 bg-white dark:bg-black/40 font-bold"
                    >
                      <option value="member">member</option>
                      <option value="admin">admin</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إرسال إشعار جماعي لجميع الأعضاء' : 'Broadcast Notification'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                await supabase?.from('notifications').insert({ user_id: null, title_ar: notifTitle, title_en: notifTitle, body_ar: notifBody, body_en: notifBody });
                setNotifTitle(''); setNotifBody('');
                notify(isAr ? 'تم إرسال الإشعار للجميع' : 'Notification sent');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isAr ? 'عنوان الإشعار...' : 'Title...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isAr ? 'نص الرسالة...' : 'Message...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إرسال للجميع' : 'Send All'}</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
              <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إدارة الفرق' : 'Teams'}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newTeamNameAr.trim()) return;
                  await supabase?.from('teams').insert({ id: `team-${Date.now()}`, name_ar: newTeamNameAr, name_en: newTeamNameEn || newTeamNameAr });
                  setNewTeamNameAr('');
                  setNewTeamNameEn('');
                  notify(isAr ? 'تمت إضافة الفريق' : 'Team added');
                  await loadAll();
                }}
                className="flex gap-2"
              >
                <input value={newTeamNameAr} onChange={(e) => setNewTeamNameAr(e.target.value)} placeholder={isAr ? 'اسم الفريق' : 'Team name'} className="flex-1 px-3 py-2 rounded-xl border border-[#D4AF37]/30 text-xs" />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white text-xs font-bold"><Plus className="w-4 h-4" /></button>
              </form>
              <div className="space-y-1.5">
                {teams.map((t) => (
                  <div key={t.id} className="p-2.5 rounded-xl bg-[#FAF6F0] dark:bg-black/20 flex items-center justify-between text-xs font-bold">
                    <span>{isAr ? t.name_ar : t.name_en}</span>
                    <button type="button" onClick={async () => { await supabase?.from('teams').delete().eq('id', t.id); await loadAll(); }} className="text-rose-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إرسال إشعار جماعي لجميع الأعضاء' : 'Broadcast Notification'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                await supabase?.from('notifications').insert({ user_id: null, title_ar: notifTitle, title_en: notifTitle, body_ar: notifBody, body_en: notifBody });
                setNotifTitle(''); setNotifBody('');
                notify(isAr ? 'تم إرسال الإشعار للجميع' : 'Notification sent');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isAr ? 'عنوان الإشعار...' : 'Title...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isAr ? 'نص الرسالة...' : 'Message...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إرسال للجميع' : 'Send All'}</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
              <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'تعديل رصيد النقاط' : 'Adjust Member Points'}</h2>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!ptsUserId) return;
                  await supabase?.from('point_transactions').insert({ user_id: ptsUserId, wallet_type: ptsWallet, amount: ptsAmount, reason: ptsReason || 'Admin adjustment', created_by: authProfile.id });
                  notify(isAr ? 'تم تسجيل تعديل النقاط' : 'Points adjusted');
                  setPtsReason('');
                }}
                className="grid grid-cols-2 gap-2 text-xs"
              >
                <select value={ptsUserId} onChange={(e) => setPtsUserId(e.target.value)} className="col-span-2 px-3 py-2 rounded-xl border border-[#D4AF37]/30">
                  <option value="">{isAr ? 'اختر العضو...' : 'Select member...'}</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.full_name || m.email}</option>)}
                </select>
                <select value={ptsWallet} onChange={(e) => setPtsWallet(e.target.value as any)} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30">
                  <option value="game_points">{isAr ? 'نقاط الألعاب' : 'Game Points'}</option>
                  <option value="spiritual_points">{isAr ? 'النقاط الروحية' : 'Spiritual Points'}</option>
                </select>
                <input type="number" value={ptsAmount} onChange={(e) => setPtsAmount(Number(e.target.value))} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
                <input value={ptsReason} onChange={(e) => setPtsReason(e.target.value)} placeholder={isAr ? 'السبب...' : 'Reason...'} className="col-span-2 px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
                <button type="submit" className="col-span-2 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'تطبيق' : 'Apply'}</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {tab === 'content' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await bibleService.setAssignedReading(assignedBookId, assignedChapter, assignedNote);
              notify(isAr ? 'تم تحديد قراءة اليوم للجميع بنجاح' : 'Daily reading updated for all members');
            }}
            className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs"
          >
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">
              {isAr ? 'تحديد قراءة اليوم للجميع (الإصحاح المقرر)' : 'Assign Daily Reading Chapter'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <select value={assignedBookId} onChange={(e) => setAssignedBookId(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30 font-bold">
                {bibleBooks.map((b) => (
                  <option key={b.id} value={b.id}>{isAr ? b.nameAr : b.nameEn}</option>
                ))}
              </select>
              <input type="number" min={1} value={assignedChapter} onChange={(e) => setAssignedChapter(Math.max(1, Number(e.target.value) || 1))} placeholder={isAr ? 'رقم الإصحاح' : 'Chapter #'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30 font-bold" />
              <input value={assignedNote} onChange={(e) => setAssignedNote(e.target.value)} placeholder={isAr ? 'رسالة تشجيعية اختيارية...' : 'Optional note...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'حفظ وتعميم للجميع' : 'Save & Assign'}</button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await supabase?.from('devotionals').insert({ title_ar: devTitleAr, title_en: devTitleAr, verse_ref: devVerseRef, content_ar: devBodyAr, content_en: devBodyAr, publish_date: new Date().toISOString().slice(0, 10) });
                setDevTitleAr(''); setDevVerseRef(''); setDevBodyAr('');
                notify(isAr ? 'تم نشر التأمل اليومي' : 'Devotional published');
              }}
              className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs"
            >
              <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إضافة التأمل اليومي' : 'Add Daily Devotional'}</h2>
              <input required value={devTitleAr} onChange={(e) => setDevTitleAr(e.target.value)} placeholder={isAr ? 'العنوان' : 'Title'} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input required value={devVerseRef} onChange={(e) => setDevVerseRef(e.target.value)} placeholder={isAr ? 'الشاهد (مثال: يوحنا 3: 16)' : 'Verse Ref'} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <textarea required rows={3} value={devBodyAr} onChange={(e) => setDevBodyAr(e.target.value)} placeholder={isAr ? 'نص التأمل...' : 'Content...'} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="w-full py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'نشر' : 'Publish'}</button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await supabase?.from('lessons').insert({ title_ar: lessonTitleAr, title_en: lessonTitleAr, bible_ref: lessonRef, content_ar: lessonTitleAr });
                setLessonTitleAr(''); setLessonRef('');
                notify(isAr ? 'تمت إضافة الدرس' : 'Lesson added');
              }}
              className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs"
            >
              <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إضافة درس جديد' : 'Add Lesson'}</h2>
              <input required value={lessonTitleAr} onChange={(e) => setLessonTitleAr(e.target.value)} placeholder={isAr ? 'عنوان الدرس' : 'Lesson title'} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={lessonRef} onChange={(e) => setLessonRef(e.target.value)} placeholder={isAr ? 'الشاهد الكتابي' : 'Bible reference'} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="w-full py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'حفظ الدرس' : 'Save Lesson'}</button>
            </form>
          </div>
          <AdminTafsirPanel />
        </div>
      )}

      {tab === 'attendance' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'جلسات الحضور' : 'Attendance Sessions'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!sessionTitle.trim()) return;
                await supabase?.from('attendance_sessions').insert({ title_ar: sessionTitle, title_en: sessionTitle, session_date: new Date().toISOString().slice(0, 10), qr_code: `QR-${Date.now()}` });
                setSessionTitle('');
                notify(isAr ? 'تم فتح جلسة حضور' : 'Session created');
                await loadAll();
              }}
              className="flex gap-2"
            >
              <input value={sessionTitle} onChange={(e) => setSessionTitle(e.target.value)} placeholder={isAr ? 'عنوان الاجتماع...' : 'Session title...'} className="flex-1 px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold"><Plus className="w-4 h-4" /></button>
            </form>
            <div className="space-y-1.5">
              {sessions.map((s) => (
                <div key={s.id} className="p-2.5 rounded-xl bg-[#FAF6F0] dark:bg-black/20 flex items-center justify-between">
                  <span className="font-bold">{s.title_ar} ({s.session_date})</span>
                  <span className="text-[11px] font-mono text-[#5C162E] dark:text-[#D4AF37]">{s.qr_code}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إدارة الفعاليات' : 'Events'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!eventTitle.trim()) return;
                await supabase?.from('events').insert({ title_ar: eventTitle, title_en: eventTitle, event_date: eventDate || new Date().toISOString().slice(0, 10) });
                setEventTitle('');
                notify(isAr ? 'تمت إضافة الفعالية' : 'Event added');
                await loadAll();
              }}
              className="flex gap-2"
            >
              <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder={isAr ? 'اسم الفعالية...' : 'Event title...'} className="flex-1 px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="px-2 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold"><Plus className="w-4 h-4" /></button>
            </form>
            <div className="space-y-1.5">
              {eventsList.map((ev) => (
                <div key={ev.id} className="p-2.5 rounded-xl bg-[#FAF6F0] dark:bg-black/20 flex items-center justify-between font-bold">
                  <span>{ev.title_ar}</span>
                  <button type="button" onClick={async () => { await supabase?.from('events').delete().eq('id', ev.id); await loadAll(); }} className="text-rose-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'interactive' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إرسال إشعار جماعي لجميع الأعضاء' : 'Broadcast Notification'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                await supabase?.from('notifications').insert({ user_id: null, title_ar: notifTitle, title_en: notifTitle, body_ar: notifBody, body_en: notifBody });
                setNotifTitle(''); setNotifBody('');
                notify(isAr ? 'تم إرسال الإشعار للجميع' : 'Notification sent');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isAr ? 'عنوان الإشعار...' : 'Title...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isAr ? 'نص الرسالة...' : 'Message...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إرسال للجميع' : 'Send All'}</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إضافة موسم ماراثون' : 'Create Marathon Season'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await phase5Service.createSeason({
                  titleAr: seasonTitleAr,
                  titleEn: seasonTitleEn || seasonTitleAr,
                  descriptionAr: '',
                  descriptionEn: '',
                  startDate: new Date().toISOString().slice(0, 10),
                  endDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                  isActive: true,
                });
                setSeasonTitleAr(''); setSeasonTitleEn('');
                notify(isAr ? 'تم إنشاء الموسم' : 'Season created');
              }}
              className="flex gap-2"
            >
              <input required value={seasonTitleAr} onChange={(e) => setSeasonTitleAr(e.target.value)} placeholder={isAr ? 'اسم الموسم...' : 'Season title...'} className="flex-1 px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إنشاء' : 'Create'}</button>
            </form>

            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37] pt-3">{isAr ? 'إضافة مكافأة للمتجر' : 'Add Store Reward'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await phase5Service.createReward({
                  titleAr: rewardTitleAr,
                  titleEn: rewardTitleAr,
                  descriptionAr: '',
                  descriptionEn: '',
                  costPoints: rewardCost,
                  walletType: 'game_points',
                  stock: 10,
                  imageUrl: '',
                  isActive: true,
                });
                setRewardTitleAr('');
                notify(isAr ? 'تمت إضافة المكافأة' : 'Reward added');
                await loadAll();
              }}
              className="flex gap-2"
            >
              <input required value={rewardTitleAr} onChange={(e) => setRewardTitleAr(e.target.value)} placeholder={isAr ? 'اسم المكافأة...' : 'Reward title...'} className="flex-1 px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input type="number" value={rewardCost} onChange={(e) => setRewardCost(Number(e.target.value))} className="w-20 px-2 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold"><Plus className="w-4 h-4" /></button>
            </form>
            <div className="space-y-1">
              {rewards.map((r) => <div key={r.id} className="p-2 rounded-xl bg-[#FAF6F0] dark:bg-black/20 font-bold flex justify-between"><span>{isAr ? r.titleAr : r.titleEn}</span><span>{r.costPoints} pts</span></div>)}
            </div>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إرسال إشعار جماعي لجميع الأعضاء' : 'Broadcast Notification'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                await supabase?.from('notifications').insert({ user_id: null, title_ar: notifTitle, title_en: notifTitle, body_ar: notifBody, body_en: notifBody });
                setNotifTitle(''); setNotifBody('');
                notify(isAr ? 'تم إرسال الإشعار للجميع' : 'Notification sent');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isAr ? 'عنوان الإشعار...' : 'Title...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isAr ? 'نص الرسالة...' : 'Message...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إرسال للجميع' : 'Send All'}</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'طلبات استبدال النقاط' : 'Redemption Requests'}</h2>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {redemptions.map((rq) => (
                <div key={rq.id} className="p-3 rounded-xl bg-[#FAF6F0] dark:bg-black/20 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">{rq.memberName} — {isAr ? rq.rewardTitleAr : rq.rewardTitleEn}</p>
                    <p className="text-[11px] opacity-70">{rq.pointsSpent} pts · {rq.status}</p>
                  </div>
                  {rq.status === 'pending' && (
                    <div className="flex gap-1.5">
                      <button type="button" onClick={async () => { await phase5Service.updateRedemptionStatus(rq.id, 'approved'); await loadAll(); }} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">{isAr ? 'قبول' : 'Approve'}</button>
                      <button type="button" onClick={async () => { await phase5Service.updateRedemptionStatus(rq.id, 'rejected'); await loadAll(); }} className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold">{isAr ? 'رفض' : 'Reject'}</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'reading' && (
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">
              {isAr ? 'متابعة قراءة الأعضاء اليومية' : 'Daily Reading Status'}
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="date"
                value={readingDate}
                onChange={(e) => setReadingDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#D4AF37]/30"
              />
              <input
                type="text"
                value={readingSessionId}
                onChange={(e) => setReadingSessionId(e.target.value)}
                placeholder="genesis:1"
                dir="ltr"
                className="px-3 py-1.5 rounded-xl border border-[#D4AF37]/30"
              />
              <button
                type="button"
                onClick={async () => {
                  const { data, error } = await supabase!.rpc('admin_get_reading_status', {
                    p_session_id: readingSessionId,
                    p_date: readingDate,
                  });
                  if (error) notify(error.message, true);
                  else setReadingRows(data || []);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#5C162E] text-white font-bold"
              >
                {isAr ? 'عرض التقرير' : 'Load Report'}
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start">
              <thead>
                <tr className="border-b border-[#D4AF37]/25 text-[#5C162E] dark:text-[#D4AF37]">
                  <th className="py-2 text-start">{isAr ? 'العضو' : 'Member'}</th>
                  <th className="py-2 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-2 text-start">{isAr ? 'مدة القراءة النشطة' : 'Active Duration'}</th>
                  <th className="py-2 text-start">{isAr ? 'أول فتح' : 'First Opened'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/15">
                {readingRows.map((r) => (
                  <tr key={r.user_id}>
                    <td className="py-2 font-bold">{r.full_name}</td>
                    <td className="py-2">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${r.has_read ? 'bg-emerald-500/15 text-emerald-700' : 'bg-rose-500/15 text-rose-700'}`}>
                        {r.has_read ? (isAr ? 'قرأ' : 'Read') : (isAr ? 'لم يقرأ' : 'Unread')}
                      </span>
                    </td>
                    <td className="py-2">{Math.floor((r.total_active_seconds || 0) / 60)}m {(r.total_active_seconds || 0) % 60}s</td>
                    <td className="py-2">{r.first_opened_at ? new Date(r.first_opened_at).toLocaleTimeString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'audit' && isSuperAdmin && (
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">
              {isAr ? 'سجل تدقيق النظام (Super Admin فقط)' : 'System Audit Logs (Super Admin Only)'}
            </h2>
            <div className="flex gap-2">
              <select
                value={sysAuditFilter}
                onChange={(e) => setSysAuditFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[#D4AF37]/30"
              >
                <option value="">{isAr ? 'كل الأحداث' : 'All Events'}</option>
                <option value="SESSION_OPENED">SESSION_OPENED</option>
                <option value="SESSION_RESUMED_NEW_DAY">SESSION_RESUMED_NEW_DAY</option>
                <option value="SESSION_HIDDEN">SESSION_HIDDEN</option>
                <option value="SESSION_CLOSED">SESSION_CLOSED</option>
                <option value="LOGIN_SUCCESS">LOGIN_SUCCESS</option>
                <option value="LOGIN_FAILED">LOGIN_FAILED</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  const { data, error } = await supabase!.rpc('super_admin_get_audit_logs', {
                    p_event_type: sysAuditFilter || null,
                    p_session_id: null,
                    p_limit: 50,
                    p_offset: 0,
                  });
                  if (error) notify(error.message, true);
                  else setSysAuditRows(data || []);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#5C162E] text-white font-bold"
              >
                {isAr ? 'تحديث' : 'Refresh'}
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start">
              <thead>
                <tr className="border-b border-[#D4AF37]/25 text-[#5C162E] dark:text-[#D4AF37]">
                  <th className="py-2 text-start">{isAr ? 'الحدث' : 'Event'}</th>
                  <th className="py-2 text-start">{isAr ? 'المستخدم' : 'User'}</th>
                  <th className="py-2 text-start">{isAr ? 'الجلسة' : 'Session'}</th>
                  <th className="py-2 text-start">{isAr ? 'الوقت' : 'Time'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4AF37]/15">
                {sysAuditRows.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 font-mono font-bold">{l.event_type}</td>
                    <td className="py-2">{l.full_name}</td>
                    <td className="py-2 font-mono">{l.session_id || '—'}</td>
                    <td className="py-2">{new Date(l.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إرسال إشعار جماعي لجميع الأعضاء' : 'Broadcast Notification'}</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!notifTitle.trim()) return;
                await supabase?.from('notifications').insert({ user_id: null, title_ar: notifTitle, title_en: notifTitle, body_ar: notifBody, body_en: notifBody });
                setNotifTitle(''); setNotifBody('');
                notify(isAr ? 'تم إرسال الإشعار للجميع' : 'Notification sent');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-2"
            >
              <input required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder={isAr ? 'عنوان الإشعار...' : 'Title...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <input value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder={isAr ? 'نص الرسالة...' : 'Message...'} className="px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'إرسال للجميع' : 'Send All'}</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'الأجواء الموسمية والخلفية' : 'Seasonal Atmosphere'}</h2>
            <select
              value={activeSeason}
              onChange={(e) => void updateSettings({ activeSeason: e.target.value as SeasonalTheme })}
              className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30 font-bold"
            >
              <option value="regular">{isAr ? 'الأيام العادية' : 'Regular'}</option>
              <option value="christmas">{isAr ? 'عيد الميلاد (مع الثلج)' : 'Christmas (Snow)'}</option>
              <option value="holy_week">{isAr ? 'أسبوع الآلام' : 'Holy Week'}</option>
              <option value="easter">{isAr ? 'عيد القيامة' : 'Easter'}</option>
              <option value="custom">{isAr ? 'خلفية مخصصة' : 'Custom'}</option>
            </select>
            <label className="block font-bold">
              {isAr ? `تعتيم الخلفية: ${Math.round(overlayOpacity * 100)}%` : `Overlay Opacity: ${Math.round(overlayOpacity * 100)}%`}
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={overlayOpacity}
                onChange={(e) => void updateSettings({ overlayOpacity: Number(e.target.value) })}
                className="w-full mt-1"
              />
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  await uploadSeasonalBg(f);
                  notify(isAr ? 'تم رفع الخلفية المخصصة' : 'Custom background uploaded');
                }
              }}
              className="w-full"
            />
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await supabase?.from('app_settings').update({
                site_name_ar: siteNameAr,
                site_name_en: siteNameEn,
                banner_text_ar: bannerTextAr,
                banner_enabled: bannerEnabled,
                enable_games: enableGames,
                enable_chat: enableChat,
                enable_marathon: enableMarathon,
                enable_rewards: enableRewards,
              }).eq('id', 'default');
              notify(isAr ? 'تم حفظ إعدادات المنصة' : 'Site settings saved');
            }}
            className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3"
          >
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'إعدادات المنصة والأقسام' : 'Platform & Module Toggles'}</h2>
            <input value={siteNameAr} onChange={(e) => setSiteNameAr(e.target.value)} placeholder="اسم المنصة (عربي)" className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
            <input value={siteNameEn} onChange={(e) => setSiteNameEn(e.target.value)} placeholder="Site Name (EN)" className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
            <input value={bannerTextAr} onChange={(e) => setBannerTextAr(e.target.value)} placeholder={isAr ? 'نص الإعلان العلوي...' : 'Banner text...'} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30" />
            <div className="grid grid-cols-2 gap-2 font-bold">
              <label className="flex items-center gap-2"><input type="checkbox" checked={bannerEnabled} onChange={(e) => setBannerEnabled(e.target.checked)} /> {isAr ? 'تفعيل الإعلان' : 'Banner'}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={enableGames} onChange={(e) => setEnableGames(e.target.checked)} /> {isAr ? 'الألعاب' : 'Games'}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={enableChat} onChange={(e) => setEnableChat(e.target.checked)} /> {isAr ? 'الدردشة' : 'Chat'}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={enableMarathon} onChange={(e) => setEnableMarathon(e.target.checked)} /> {isAr ? 'الماراثون' : 'Marathon'}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={enableRewards} onChange={(e) => setEnableRewards(e.target.checked)} /> {isAr ? 'المكافآت' : 'Rewards'}</label>
            </div>
            <button type="submit" className="w-full py-2 rounded-xl bg-[#5C162E] text-white font-bold">{isAr ? 'حفظ الإعدادات' : 'Save Settings'}</button>
          </form>
        </div>
      )}
      {inviteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#241418] border border-[#D4AF37] p-5 space-y-3 text-xs">
            <h3 className="font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
              {isAr ? `دعوة ترقية إلى أدمن — ${inviteModal.name}` : `Admin Invite — ${inviteModal.name}`}
            </h3>
            <input readOnly dir="ltr" value={inviteModal.link} className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/40 bg-black/5 dark:bg-black/30 font-mono text-[11px]" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const msg = `مرحباً ${inviteModal.name}، تم ترقيتك لأدمن في منصة عيلة درس الكتاب. أكمل تفعيل حسابك من هنا: ${inviteModal.link}`;
                  try {
                    await navigator.clipboard.writeText(msg);
                  } catch {
                    const ta = document.createElement('textarea');
                    ta.value = msg;
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    document.body.removeChild(ta);
                  }
                  notify(isAr ? 'تم نسخ رسالة الدعوة والرابط ✓' : 'Invite message & link copied ✓');
                }}
                className="px-3 py-2 rounded-xl bg-[#5C162E] text-white font-bold"
              >
                {isAr ? 'نسخ رسالة الدعوة' : 'Copy Invite Message'}
              </button>
              {inviteModal.phone && (
                <a
                  href={`https://wa.me/${inviteModal.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`مرحباً ${inviteModal.name}، تم ترقيتك لأدمن في منصة عيلة درس الكتاب. أكمل تفعيل حسابك من هنا: ${inviteModal.link}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  {isAr ? 'إرسال عبر واتساب' : 'Send WhatsApp'}
                </a>
              )}
              <button type="button" onClick={() => setInviteModal(null)} className="px-3 py-2 rounded-xl border border-[#D4AF37]/40 font-bold ms-auto">
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingInvites.length > 0 && tab === 'members' && (
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-4 space-y-2 text-xs">
          <h3 className="font-bold text-[#5C162E] dark:text-[#D4AF37]">{isAr ? 'دعوات الترقية المعلقة' : 'Pending Admin Invites'}</h3>
          {pendingInvites.map((inv) => (
            <div key={inv.id} className="flex items-center justify-between p-2 rounded-xl bg-[#FAF6F0] dark:bg-black/20">
              <span className="font-bold">{inv.profiles?.full_name || inv.member_id}</span>
              <button
                type="button"
                onClick={async () => {
                  await supabase?.from('admin_invites').update({ status: 'revoked' }).eq('id', inv.id);
                  notify(isAr ? 'تم إلغاء الدعوة' : 'Invite revoked');
                  await loadAll();
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
              >
                {isAr ? 'إلغاء الدعوة' : 'Revoke'}
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
};
