import React, { useEffect, useState } from 'react';
import { Camera, Compass, Flame, Lock, Save, Snowflake, User } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabaseClient';
import { authService } from '../services/authService';
import { CoachingPath, phase5Service, UserStreak } from '../services/phase5Service';

export const ProfilePage: React.FC = () => {
  const { lang, authProfile, currentMember, setCurrentMember } = useApp();
  const isAr = lang === 'ar';
  const activeId = currentMember?.id || authProfile?.id;

  const [streak, setStreak] = useState<UserStreak | null>(null);
  const [paths, setPaths] = useState<CoachingPath[]>([]);

  const [fullName, setFullName] = useState(currentMember?.fullName || authProfile?.fullName || '');
  const [phone, setPhone] = useState(currentMember?.phone || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState(currentMember?.avatarUrl || '');
  const [profileMsg, setProfileMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (activeId) {
      phase5Service.getUserStreak(activeId).then(setStreak);
    }
    phase5Service.getCoachingPaths().then(setPaths);
  }, [activeId]);

  useEffect(() => {
    if (currentMember) {
      setFullName(currentMember.fullName);
      setPhone(currentMember.phone);
      setPhotoPreview(currentMember.avatarUrl);
    }
  }, [currentMember]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !supabase) return;
    setProfileMsg('');
    setSavingProfile(true);
    try {
      let avatarUrl = currentMember.avatarUrl;
      if (photoFile) {
        avatarUrl = await authService.uploadMemberAvatar(currentMember.id, photoFile);
      }
      const { data, error } = await supabase.rpc('update_member_profile', {
        p_member_id: currentMember.id,
        p_full_name: fullName.trim(),
        p_phone: phone.trim(),
        p_avatar_url: avatarUrl,
      });
      if (error) throw error;
      setCurrentMember({
        id: data.id,
        phone: data.phone,
        fullName: data.full_name,
        avatarUrl: data.avatar_url || avatarUrl,
        approvalStatus: data.approval_status,
      });
      setPhotoFile(null);
      setProfileMsg(isAr ? 'تم حفظ التعديلات بنجاح ✓' : 'Profile updated ✓');
    } catch (err: any) {
      setProfileMsg(err?.message || 'Error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !supabase) return;
    setPwMsg('');
    setSavingPw(true);
    try {
      const { error } = await supabase.rpc('change_member_password', {
        p_member_id: currentMember.id,
        p_current_password: currentPw,
        p_new_password: newPw,
      });
      if (error) throw error;
      setCurrentPw('');
      setNewPw('');
      setPwMsg(isAr ? 'تم تغيير كلمة المرور بنجاح ✓' : 'Password changed ✓');
    } catch (err: any) {
      setPwMsg(err?.message || 'Error');
    } finally {
      setSavingPw(false);
    }
  };

  const handleFreeze = async () => {
    if (!activeId) return;
    await phase5Service.useStreakFreeze(activeId);
    const updated = await phase5Service.getUserStreak(activeId);
    setStreak(updated);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 pb-24">
      <div className="rounded-2xl p-6 bg-gradient-to-r from-[#5C162E] to-[#3B0C1C] text-white shadow-lg flex items-center gap-4">
        {photoPreview ? (
          <img src={photoPreview} alt={fullName} className="w-16 h-16 rounded-full object-cover border-2 border-[#D4AF37]" />
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center">
            <User className="w-8 h-8 text-[#D4AF37]" />
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold">{fullName || (isAr ? 'عضو العيلة' : 'Family Member')}</h1>
          <p className="text-white/80 text-sm">{phone || authProfile?.email}</p>
        </div>
      </div>

      {currentMember && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <form onSubmit={handleSaveProfile} className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>{isAr ? 'تعديل بياناتي الشخصية' : 'Edit My Profile'}</span>
            </h2>
            {profileMsg && <p className="font-bold text-emerald-700 dark:text-emerald-300">{profileMsg}</p>}
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
              className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30"
            />
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={isAr ? 'رقم التليفون / واتساب' : 'Phone'}
              className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30"
            />
            <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-[#D4AF37] cursor-pointer font-bold">
              <Camera className="w-4 h-4" />
              <span>{photoFile ? (isAr ? 'تم اختيار الصورة الجديدة' : 'New photo selected') : (isAr ? 'تغيير الصورة الشخصية' : 'Change Photo')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setPhotoFile(f);
                  if (f) setPhotoPreview(URL.createObjectURL(f));
                }}
                className="hidden"
              />
            </label>
            <button type="submit" disabled={savingProfile} className="w-full py-2.5 rounded-xl bg-[#5C162E] text-white font-bold inline-flex items-center justify-center gap-1.5">
              <Save className="w-4 h-4" />
              <span>{savingProfile ? '...' : (isAr ? 'حفظ التعديلات' : 'Save Changes')}</span>
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
              <Lock className="w-4 h-4" />
              <span>{isAr ? 'تغيير كلمة المرور' : 'Change Password'}</span>
            </h2>
            {pwMsg && <p className="font-bold text-emerald-700 dark:text-emerald-300">{pwMsg}</p>}
            <input
              type="password"
              required
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              placeholder={isAr ? 'كلمة المرور الحالية' : 'Current Password'}
              className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30"
            />
            <input
              type="password"
              required
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder={isAr ? 'كلمة المرور الجديدة (6 أحرف على الأقل)' : 'New Password (min 6 chars)'}
              className="w-full px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30"
            />
            <button type="submit" disabled={savingPw} className="w-full py-2.5 rounded-xl bg-[#5C162E] text-white font-bold">
              {savingPw ? '...' : (isAr ? 'تحديث كلمة المرور' : 'Update Password')}
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
          <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <span>{isAr ? 'الاستمرارية اليومية (Streak)' : 'Daily Streak'}</span>
          </h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-black text-[#5C162E] dark:text-[#D4AF37]">{streak?.currentStreak || 0} {isAr ? 'يوم' : 'days'}</p>
              <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">
                {isAr ? `أطول سلسلة: ${streak?.longestStreak || 0} يوم` : `Longest: ${streak?.longestStreak || 0} days`}
              </p>
            </div>
            <button
              onClick={handleFreeze}
              disabled={!streak || streak.freezeCount <= 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 text-xs font-bold disabled:opacity-40"
            >
              <Snowflake className="w-4 h-4" />
              <span>{isAr ? `تجميد (${streak?.freezeCount ?? 0})` : `Freeze (${streak?.freezeCount ?? 0})`}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
          <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
            <Compass className="w-5 h-5" />
            <span>{isAr ? 'مسارات النمو الشخصي' : 'Coaching & Growth Paths'}</span>
          </h2>
          {paths.length === 0 ? (
            <p className="text-sm text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{isAr ? 'لا توجد مسارات مضافة بعد.' : 'No coaching paths yet.'}</p>
          ) : (
            <div className="space-y-2">
              {paths.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#FAF6F0] dark:bg-white/5 border border-[#D4AF37]/15">
                  <p className="font-bold text-sm text-[#4A3525] dark:text-[#FAF6F0]">{isAr ? p.titleAr : p.titleEn}</p>
                  <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{isAr ? p.descriptionAr : p.descriptionEn}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
