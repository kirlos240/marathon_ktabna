import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import { compressAvatarToWebP } from '../utils/imageCompressor';

export type AppRole = 'member' | 'admin' | 'super_admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface MemberSession {
  id: string;
  phone: string;
  fullName: string;
  avatarUrl: string;
  approvalStatus: ApprovalStatus;
}

export interface AuthProfile {
  id: string;
  fullName: string;
  email: string;
  role: AppRole;
}

export interface AuthResult {
  profile?: AuthProfile;
  needsEmailConfirmation?: boolean;
  error?: string;
}

export const authService = {
  async fetchProfileAndRole(userId: string, fallbackEmail = ''): Promise<AuthProfile | null> {
    if (!isSupabaseConfigured || !supabase) return null;

    const { data: profByAuth } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .or(`auth_user_id.eq.${userId},id.eq.${userId}`)
      .limit(1)
      .maybeSingle();

    let prof = profByAuth;
    if (!prof && fallbackEmail) {
      const { data: profByEmail } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .ilike('email', fallbackEmail.trim())
        .limit(1)
        .maybeSingle();
      prof = profByEmail;
    }

    const ids = Array.from(new Set([userId, prof?.id].filter(Boolean) as string[]));
    const { data: roleRows } = await supabase
      .from('user_roles')
      .select('role')
      .in('user_id', ids);

    const roles = (roleRows || []).map((r: any) => r.role as AppRole);
    const role: AppRole = roles.includes('super_admin')
      ? 'super_admin'
      : roles.includes('admin')
      ? 'admin'
      : 'member';

    return {
      id: prof?.id || userId,
      fullName: prof?.full_name || fallbackEmail.split('@')[0] || 'Admin',
      email: prof?.email || fallbackEmail,
      role,
    };
  },

  async signUpWithEmail(
    email: string,
    password: string,
    fullName: string
  ): Promise<AuthResult> {
    return this.signUpAdminWithEmail(email, password, fullName);
  },

  async signInWithEmail(email: string, password: string): Promise<AuthResult> {
    return this.signInAdminWithEmail(email, password);
  },

  async signUpAdminWithEmail(
    email: string,
    password: string,
    fullName: string
  ): Promise<AuthResult> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'SUPABASE_NOT_CONFIGURED' };
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: password.trim(),
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    if (error) {
      return { error: error.message };
    }
    if (!data.user) {
      return { error: 'SIGNUP_FAILED' };
    }
    // If email confirmation is enabled in Supabase Auth, session will be null
    if (!data.session) {
      return { needsEmailConfirmation: true };
    }
    const profile = await this.fetchProfileAndRole(data.user.id, data.user.email || email);
    return { profile: profile || undefined };
  },

  async signInAdminWithEmail(email: string, password: string): Promise<AuthResult> {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'SUPABASE_NOT_CONFIGURED' };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: password.trim(),
    });
    if (error) {
      return { error: error.message };
    }
    if (!data.user) {
      return { error: 'LOGIN_FAILED' };
    }
    const profile = await this.fetchProfileAndRole(data.user.id, data.user.email || email);
    return { profile: profile || undefined };
  },

  async signOut(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signOut();
  },

  normalizePhone(phone: string): string {
    return phone.replace(/[^0-9+]/g, '').trim();
  },

  async uploadMemberAvatar(memberKey: string, file: File): Promise<string> {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured');
    const webpBlob = await compressAvatarToWebP(file, 400, 0.8);
    const safeKey = memberKey.replace(/[^a-zA-Z0-9_-]/g, '') || `m-${Date.now()}`;
    const path = `${safeKey}/avatar.webp`;
    const { error } = await supabase.storage.from('avatars').upload(path, webpBlob, {
      contentType: 'image/webp',
      upsert: true,
    });
    if (error) throw error;
    const { data } = supabase.storage.from('avatars').getPublicUrl(path);
    return `${data.publicUrl}?t=${Date.now()}`;
  },

  async loginOrRegisterMember(
    phone: string,
    fullName: string,
    avatarFile?: File | null,
    password = ''
  ): Promise<MemberSession> {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured');
    const cleanPhone = this.normalizePhone(phone);
    if (!cleanPhone) throw new Error('رقم التليفون مطلوب');

    let avatarUrl = '';
    if (avatarFile) {
      avatarUrl = await this.uploadMemberAvatar(cleanPhone, avatarFile);
    }

    const { data, error } = await supabase.rpc('login_or_register_member', {
      p_phone: cleanPhone,
      p_full_name: fullName.trim(),
      p_avatar_url: avatarUrl,
      p_password: password.trim(),
    });
    if (error) throw error;

    return {
      id: data.id,
      phone: data.phone,
      fullName: data.full_name,
      avatarUrl: data.avatar_url || '',
      approvalStatus: (data.approval_status || 'pending') as ApprovalStatus,
    };
  },

  async loginMemberByCode(code: string, password: string): Promise<MemberSession> {
    if (!isSupabaseConfigured || !supabase) throw new Error('Supabase not configured');
    const { data, error } = await supabase.rpc('login_member_by_code', {
      p_code: code.trim(),
      p_password: password,
    });
    if (error) throw error;
    return {
      id: data.id,
      phone: data.phone || '',
      fullName: data.full_name,
      avatarUrl: data.avatar_url || '',
      approvalStatus: (data.approval_status || 'pending') as ApprovalStatus,
    };
  },

  async refreshMemberStatus(memberId: string): Promise<MemberSession | null> {
    if (!isSupabaseConfigured || !supabase || !memberId) return null;
    const { data } = await supabase
      .from('profiles')
      .select('id, phone, full_name, avatar_url, approval_status')
      .eq('id', memberId)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      phone: data.phone || '',
      fullName: data.full_name || '',
      avatarUrl: data.avatar_url || '',
      approvalStatus: (data.approval_status || 'pending') as ApprovalStatus,
    };
  },
};
