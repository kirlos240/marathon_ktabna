import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export type ResourceType = 'pdf' | 'word' | 'audio' | 'podcast' | 'youtube' | 'book';

export interface ResourceItem {
  id: string;
  resourceType: ResourceType;
  category: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  url: string;
  createdAt: string;
}

export const resourceService = {
  async getResources(): Promise<ResourceItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('resources')
      .select('*')
      .order('created_at', { ascending: false });
    return (data || []).map((r) => ({
      id: r.id,
      resourceType: r.resource_type as ResourceType,
      category: r.category,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      descriptionAr: r.description_ar,
      descriptionEn: r.description_en,
      url: r.url,
      createdAt: r.created_at,
    }));
  },

  async uploadFileToLibrary(file: File): Promise<string | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const ext = (file.name.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '') || 'bin';
    const path = `files/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
    const { error } = await supabase.storage
      .from('library-resources')
      .upload(path, file, { upsert: true });
    if (error) return null;
    const { data } = supabase.storage.from('library-resources').getPublicUrl(path);
    return data?.publicUrl || null;
  },

  async createResource(payload: Omit<ResourceItem, 'id' | 'createdAt'>): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('resources').insert({
      resource_type: payload.resourceType,
      category: payload.category,
      title_ar: payload.titleAr,
      title_en: payload.titleEn,
      description_ar: payload.descriptionAr,
      description_en: payload.descriptionEn,
      url: payload.url,
    });
  },

  async deleteResource(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('resources').delete().eq('id', id);
  },
};
