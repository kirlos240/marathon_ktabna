import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export type AppRole = 'member' | 'admin' | 'super_admin';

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

    const [profRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('id, full_name, email').eq('id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
    ]);

    const role = (roleRes.data?.role as AppRole | undefined) || 'member';
    return {
      id: userId,
      fullName: profRes.data?.full_name || fallbackEmail.split('@')[0] || 'Admin',
      email: profRes.data?.email || fallbackEmail,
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
};
