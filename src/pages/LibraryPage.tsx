import React, { useEffect, useState } from 'react';
import {
  Book,
  ExternalLink,
  FileText,
  Headphones,
  Plus,
  Search,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabaseClient';
import { ResourceItem, resourceService, ResourceType } from '../services/resourceService';

export const LibraryPage: React.FC = () => {
  const { lang } = useApp();
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | ResourceType>('all');

  const [newTitleAr, setNewTitleAr] = useState('');
  const [newType, setNewType] = useState<ResourceType>('pdf');
  const [newUrl, setNewUrl] = useState('');
  const [newDescAr, setNewDescAr] = useState('');

  const loadResources = async () => {
    setItems(await resourceService.getResources());
  };

  useEffect(() => {
    void supabase?.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id || '';
      if (uid && supabase) {
        const { data: roleRow } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', uid)
          .maybeSingle();
        setIsAdmin(roleRow?.role === 'admin' || roleRow?.role === 'super_admin');
      }
    });
    void loadResources();
  }, []);

  const filtered = items.filter((it) => {
    const matchesType = filterType === 'all' || it.resourceType === filterType;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      it.titleAr.toLowerCase().includes(q) ||
      it.titleEn.toLowerCase().includes(q) ||
      it.descriptionAr.toLowerCase().includes(q);
    return matchesType && matchesSearch;
  });

  const getIcon = (tp: ResourceType) => {
    if (tp === 'youtube') return Video;
    if (tp === 'audio' || tp === 'podcast') return Headphones;
    if (tp === 'book') return Book;
    return FileText;
  };

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28 space-y-6">
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {lang === 'ar' ? 'مكتبة الموارد والوسائط' : 'Resource & Media Library'}
          </h1>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <div className="skeuo-inset rounded-xl flex items-center px-3 flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#7C6055] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'بحث في المكتبة...' : 'Search library...'}
                className="w-full bg-transparent px-2 py-2 text-xs outline-none"
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'all' | ResourceType)}
              className="skeuo-inset rounded-xl px-3 py-2 text-xs font-black outline-none"
            >
              <option value="all">{lang === 'ar' ? 'الكل' : 'All'}</option>
              <option value="pdf">PDF</option>
              <option value="word">Word</option>
              <option value="audio">Audio</option>
              <option value="podcast">Podcast</option>
              <option value="youtube">YouTube</option>
              <option value="book">{lang === 'ar' ? 'كتاب' : 'Book'}</option>
            </select>
          </div>
        </div>

        {isAdmin && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTitleAr.trim() || !newUrl.trim()) return;
              await resourceService.createResource({
                resourceType: newType,
                category: 'general',
                titleAr: newTitleAr.trim(),
                titleEn: newTitleAr.trim(),
                descriptionAr: newDescAr.trim(),
                descriptionEn: newDescAr.trim(),
                url: newUrl.trim(),
              });
              setNewTitleAr('');
              setNewUrl('');
              setNewDescAr('');
              await loadResources();
            }}
            className="skeuo-inset rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-xs items-end"
          >
            <input
              type="text"
              required
              value={newTitleAr}
              onChange={(e) => setNewTitleAr(e.target.value)}
              placeholder={lang === 'ar' ? 'عنوان المورد' : 'Title'}
              className="rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-2 outline-none font-bold"
            />
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as ResourceType)}
              className="rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-2 outline-none font-bold"
            >
              <option value="pdf">PDF</option>
              <option value="word">Word</option>
              <option value="audio">Audio</option>
              <option value="podcast">Podcast</option>
              <option value="youtube">YouTube</option>
              <option value="book">Book</option>
            </select>
            <input
              type="text"
              required
              dir="ltr"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://..."
              className="rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-2 outline-none"
            />
            <label className="skeuo-btn skeuo-btn-parchment px-3 py-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'رفع ملف' : 'Upload File'}</span>
              <input
                type="file"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const uploadedUrl = await resourceService.uploadFileToLibrary(file);
                  if (uploadedUrl) setNewUrl(uploadedUrl);
                }}
              />
            </label>
            <button type="submit" className="skeuo-btn skeuo-btn-maroon px-4 py-2">
              <Plus className="w-3.5 h-3.5 text-[#FAE084]" />
              <span>{lang === 'ar' ? 'إضافة للمكتبة' : 'Add Resource'}</span>
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const Icon = getIcon(item.resourceType);
            return (
              <div
                key={item.id}
                className="skeuo-inset rounded-2xl p-4 flex flex-col justify-between gap-3 text-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase inline-flex items-center gap-1">
                      <Icon className="w-3 h-3" />
                      {item.resourceType}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={async () => {
                          await resourceService.deleteResource(item.id);
                          await loadResources();
                        }}
                        className="text-rose-600 hover:opacity-80"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <h2 className="text-sm font-black text-[#5C162E] dark:text-[#FAE084]">
                    {lang === 'ar' ? item.titleAr : item.titleEn}
                  </h2>
                  <p className="opacity-85 leading-relaxed">
                    {lang === 'ar' ? item.descriptionAr : item.descriptionEn}
                  </p>
                </div>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'فتح المورد' : 'Open Resource'}</span>
                </a>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
};
