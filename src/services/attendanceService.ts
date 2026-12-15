import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface AttendanceSession {
  id: string;
  titleAr: string;
  titleEn: string;
  sessionDate: string;
  qrCodeToken: string;
  isActive: boolean;
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  userId: string;
  method: 'qr' | 'manual';
  createdAt: string;
}

export interface FollowUpTask {
  id: string;
  memberId: string;
  reason: string;
  status: 'open' | 'contacted' | 'resolved';
  notes: string;
}

export const attendanceService = {
  async getSessions(): Promise<AttendanceSession[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('attendance_sessions')
      .select('*')
      .order('session_date', { ascending: false });
    return (data || []).map((s) => ({
      id: s.id,
      titleAr: s.title_ar,
      titleEn: s.title_en,
      sessionDate: s.session_date,
      qrCodeToken: s.qr_code_token,
      isActive: Boolean(s.is_active),
    }));
  },

  async createSession(titleAr: string, sessionDate: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const token = `BSF-${Date.now().toString(36).toUpperCase()}`;
    await supabase.from('attendance_sessions').insert({
      title_ar: titleAr.trim(),
      title_en: titleAr.trim(),
      session_date: sessionDate,
      qr_code_token: token,
      is_active: true,
    });
  },

  async getRecords(sessionId: string): Promise<AttendanceRecord[]> {
    if (!isSupabaseConfigured || !supabase || !sessionId) return [];
    const { data } = await supabase
      .from('attendance_records')
      .select('*')
      .eq('session_id', sessionId);
    return (data || []).map((r) => ({
      id: r.id,
      sessionId: r.session_id,
      userId: r.user_id,
      method: r.method,
      createdAt: r.created_at,
    }));
  },

  async markAttendance(
    sessionId: string,
    userId: string,
    method: 'qr' | 'manual'
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !sessionId || !userId) return;
    await supabase.from('attendance_records').upsert(
      { session_id: sessionId, user_id: userId, method },
      { onConflict: 'session_id,user_id' }
    );
  },

  async getFollowUps(): Promise<FollowUpTask[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('follow_up_tasks')
      .select('*')
      .order('created_at', { ascending: false });
    return (data || []).map((f) => ({
      id: f.id,
      memberId: f.member_id,
      reason: f.reason,
      status: f.status,
      notes: f.notes,
    }));
  },

  async createFollowUp(memberId: string, reason: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !memberId) return;
    await supabase.from('follow_up_tasks').insert({
      member_id: memberId,
      reason: reason.trim() || 'غياب متكرر',
      status: 'open',
    });
  },

  async updateFollowUpStatus(id: string, status: FollowUpTask['status']): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.from('follow_up_tasks').update({ status }).eq('id', id);
  },

  exportCsv(filename: string, headers: string[], rows: string[][]): void {
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },
};
