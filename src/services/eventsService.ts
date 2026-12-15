import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface EventItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  eventDate: string;
  location: string;
  capacity: number;
  registeredCount: number;
  isRegistered: boolean;
}

export interface EventPhoto {
  id: string;
  photoUrl: string;
  caption: string;
}

export interface AdminTaskItem {
  id: string;
  title: string;
  status: 'todo' | 'in_progress' | 'done';
}

export interface AdminNoteItem {
  id: string;
  noteText: string;
  createdAt: string;
}

export const eventsService = {
  async getEvents(currentUserId?: string): Promise<EventItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const [evRes, regRes] = await Promise.all([
      supabase.from('events').select('*').order('event_date', { ascending: true }),
      supabase.from('event_registrations').select('event_id, user_id'),
    ]);
    const regs = regRes.data || [];
    return (evRes.data || []).map((e) => {
      const evRegs = regs.filter((r) => r.event_id === e.id);
      return {
        id: e.id,
        titleAr: e.title_ar,
        titleEn: e.title_en,
        descriptionAr: e.description_ar,
        descriptionEn: e.description_en,
        eventDate: e.event_date,
        location: e.location,
        capacity: Number(e.capacity || 100),
        registeredCount: evRegs.length,
        isRegistered: Boolean(currentUserId && evRegs.some((r) => r.user_id === currentUserId)),
      };
    });
  },

  async toggleRsvp(eventId: string, userId: string, currentlyRegistered: boolean): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    if (currentlyRegistered) {
      await supabase
        .from('event_registrations')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', userId);
    } else {
      await supabase.from('event_registrations').insert({ event_id: eventId, user_id: userId });
    }
  },

  async createEvent(payload: {
    titleAr: string;
    descriptionAr: string;
    eventDate: string;
    location: string;
    capacity: number;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('events').insert({
      title_ar: payload.titleAr.trim(),
      title_en: payload.titleAr.trim(),
      description_ar: payload.descriptionAr.trim(),
      description_en: payload.descriptionAr.trim(),
      event_date: payload.eventDate,
      location: payload.location.trim(),
      capacity: payload.capacity || 100,
    });
  },

  async getPhotos(): Promise<EventPhoto[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('event_photos')
      .select('id, photo_url, caption')
      .order('created_at', { ascending: false })
      .limit(24);
    return (data || []).map((p) => ({
      id: p.id,
      photoUrl: p.photo_url,
      caption: p.caption,
    }));
  },

  async getAdminTasks(): Promise<AdminTaskItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('admin_tasks')
      .select('id, title, status')
      .order('created_at', { ascending: false });
    return (data || []).map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
    }));
  },

  async addAdminTask(title: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !title.trim()) return;
    await supabase.from('admin_tasks').insert({ title: title.trim(), status: 'todo' });
  },

  async updateAdminTask(id: string, status: AdminTaskItem['status']): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('admin_tasks').update({ status }).eq('id', id);
  },

  async getAdminNotes(): Promise<AdminNoteItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('admin_notes')
      .select('id, note_text, created_at')
      .order('created_at', { ascending: false });
    return (data || []).map((n) => ({
      id: n.id,
      noteText: n.note_text,
      createdAt: n.created_at,
    }));
  },

  async addAdminNote(authorId: string, noteText: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !noteText.trim()) return;
    await supabase.from('admin_notes').insert({ author_id: authorId, note_text: noteText.trim() });
  },
};
