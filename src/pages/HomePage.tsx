import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FolderOpen, GraduationCap, Heart, Sparkles, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const HomePage: React.FC = () => {
  const { lang, authProfile, currentMember } = useApp();
  const isLoggedIn = Boolean(authProfile || currentMember);

  const modules = [
    {
      to: '/devotion',
      icon: Sun,
      titleAr: 'التأمل اليومي وحائط الصلاة',
      titleEn: 'Daily Devotion & Prayer Wall',
      descAr: 'الآية اليومية، خطة القراءة، يوميات الامتنان الخاصة، وطلبات الصلاة.',
      descEn: 'Daily verse, reading plan, private gratitude journal, and prayer wall.',
    },
    {
      to: '/bible',
      icon: BookOpen,
      titleAr: 'الكتاب المقدس والشخصيات',
      titleEn: 'Bible Reader & Characters',
      descAr: 'قارئ تفاعلي مع التظليل والملاحظات والشخصيات الكتابية وشخصية الأسبوع.',
      descEn: 'Interactive reader with highlights, notes, and Bible characters.',
    },
    {
      to: '/lessons',
      icon: GraduationCap,
      titleAr: 'مكتبة تحضير الدروس',
      titleEn: 'Lesson Preparation',
      descAr: 'موضوعات الدروس مرتبطة بالشواهد الكتابية ونظام الأسئلة المجهولة.',
      descEn: 'Organized study lessons linked to Scripture and anonymous Q&A.',
    },
    {
      to: '/library',
      icon: FolderOpen,
      titleAr: 'مكتبة الموارد والوسائط',
      titleEn: 'Resource & Media Library',
      descAr: 'ملفات PDF، Word، صوتيات، بودكاست، فيديوهات يوتيوب، وكتب مقترحة.',
      descEn: 'PDFs, Word docs, audio, podcasts, YouTube links, and books.',
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-3 sm:px-4 py-6 sm:py-10 space-y-8">
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-6 sm:p-10 text-center space-y-5">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full skeuo-brass p-1 mx-auto overflow-hidden shadow-lg">
          <img
            src="/logo.png"
            alt="عيلة درس الكتاب"
            className="w-full h-full rounded-full object-cover bg-[#FAF6F0]"
          />
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full skeuo-brass text-xs font-black">
          <Sparkles className="w-4 h-4" />
          <span>{lang === 'ar' ? 'أهلاً بك في بيتك الروحي' : 'Welcome to Your Spiritual Home'}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-[#5C162E] dark:text-[#FAE084]">
          {lang === 'ar' ? 'عيلة درس الكتاب' : 'Bible Study Family'}
        </h1>

        <p className="text-sm sm:text-base text-[#4A3525] dark:text-[#D7C3AE] max-w-2xl mx-auto leading-relaxed">
          {lang === 'ar'
            ? 'منصة متكاملة للنمو الروحي، قراءة الكتاب المقدس، التأملات اليومية، تحضير الدروس، ومكتبة الموارد الكنسية.'
            : 'An integrated platform for spiritual growth, Bible reading, daily devotionals, lesson preparation, and church media resources.'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/devotion" className="skeuo-btn skeuo-btn-maroon px-6 py-3 text-sm">
            <Heart className="w-4 h-4 text-[#FAE084]" />
            <span>{lang === 'ar' ? 'ابدأ تأمل اليوم' : 'Start Today’s Devotion'}</span>
          </Link>
          {!isLoggedIn ? (
            <Link to="/auth" className="skeuo-btn skeuo-btn-gold px-6 py-3 text-sm">
              <span>{lang === 'ar' ? 'تسجيل دخول / حساب جديد' : 'Sign In / Create Account'}</span>
            </Link>
          ) : (
            <Link
              to={authProfile?.role === 'admin' || authProfile?.role === 'super_admin' ? '/admin' : '/bible'}
              className="skeuo-btn skeuo-btn-gold px-6 py-3 text-sm"
            >
              <span>
                {authProfile?.role === 'admin' || authProfile?.role === 'super_admin'
                  ? lang === 'ar' ? 'لوحة الإدارة' : 'Admin Dashboard'
                  : lang === 'ar' ? 'متابعة قراءة الكتاب' : 'Continue Reading'}
              </span>
            </Link>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.to}
              to={m.to}
              className="skeuo-parchment skeuo-stitched rounded-3xl p-6 flex items-start gap-4 hover:scale-[1.01] transition-transform"
            >
              <div className="w-12 h-12 rounded-2xl skeuo-maroon-panel flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6 text-[#FAE084]" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-black text-[#5C162E] dark:text-[#FAE084]">
                  {lang === 'ar' ? m.titleAr : m.titleEn}
                </h2>
                <p className="text-xs sm:text-sm text-[#4A3525] dark:text-[#D7C3AE] leading-relaxed">
                  {lang === 'ar' ? m.descAr : m.descEn}
                </p>
              </div>
            </Link>
          );
        })}
      </section>
    </main>
  );
};
