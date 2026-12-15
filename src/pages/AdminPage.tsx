import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus, Shield, Sparkles, Trash2, Upload, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SeasonalTheme, useSeason } from '../contexts/SeasonContext';
import { supabase } from '../lib/supabaseClient';
import { AppRole } from '../services/authService';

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
                className={`skeuo-btn px-3 py-1.5 text-[11px] ${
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
    </main>
  );
};
