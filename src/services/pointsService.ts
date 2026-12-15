import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface PointWallet {
  userId: string;
  gamePoints: number;
  spiritualPoints: number;
}

export interface PointTransaction {
  id: string;
  walletType: 'game' | 'spiritual';
  amount: number;
  reason: string;
  createdAt: string;
}

export interface WeeklyLeaderEntry {
  userId: string;
  fullName: string;
  gamePoints: number;
  spiritualPoints: number;
}

export const pointsService = {
  async getMyWallet(userId: string): Promise<PointWallet> {
    if (!isSupabaseConfigured || !supabase || !userId) {
      return { userId, gamePoints: 0, spiritualPoints: 0 };
    }
    const { data } = await supabase
      .from('point_wallets')
      .select('user_id, game_points, spiritual_points')
      .eq('user_id', userId)
      .maybeSingle();
    return {
      userId,
      gamePoints: Number(data?.game_points || 0),
      spiritualPoints: Number(data?.spiritual_points || 0),
    };
  },

  async getMyTransactions(userId: string): Promise<PointTransaction[]> {
    if (!isSupabaseConfigured || !supabase || !userId) return [];
    const { data } = await supabase
      .from('point_transactions')
      .select('id, wallet_type, amount, reason, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);
    return (data || []).map((r) => ({
      id: r.id,
      walletType: r.wallet_type,
      amount: r.amount,
      reason: r.reason,
      createdAt: r.created_at,
    }));
  },

  async awardPoints(
    userId: string,
    walletType: 'game' | 'spiritual',
    amount: number,
    reason: string
  ): Promise<string | null> {
    if (!isSupabaseConfigured || !supabase || !userId) return 'Not configured';
    const { error } = await supabase.rpc('award_points', {
      p_user_id: userId,
      p_wallet_type: walletType,
      p_amount: amount,
      p_reason: reason,
    });
    return error ? error.message : null;
  },

  async getLeaderboard(): Promise<WeeklyLeaderEntry[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const [walletsRes, profRes] = await Promise.all([
      supabase
        .from('point_wallets')
        .select('user_id, game_points, spiritual_points')
        .order('game_points', { ascending: false })
        .limit(20),
      supabase.from('profiles').select('id, full_name'),
    ]);
    const nameMap = new Map<string, string>();
    for (const p of profRes.data || []) {
      nameMap.set(String(p.id), String(p.full_name || 'عضو'));
    }
    return (walletsRes.data || []).map((w) => ({
      userId: String(w.user_id),
      fullName: nameMap.get(String(w.user_id)) || 'عضو',
      gamePoints: Number(w.game_points || 0),
      spiritualPoints: Number(w.spiritual_points || 0),
    }));
  },
};
