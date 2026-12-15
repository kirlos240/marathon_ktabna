import { supabase } from '../lib/supabaseClient';

function db() {
  if (!supabase) throw new Error('Supabase not configured');
  return supabase;
}

export interface MarathonSeason {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface MarathonStage {
  id: string;
  seasonId: string;
  stageOrder: number;
  titleAr: string;
  titleEn: string;
  challengeType: 'daily' | 'weekly' | 'milestone';
  bookId: string | null;
  chapter: number | null;
  pointsReward: number;
  isUnlocked: boolean;
}

export interface RewardItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  costPoints: number;
  walletType: 'game_points' | 'spiritual_points';
  stock: number;
  imageUrl: string;
  isActive: boolean;
}

export interface RedemptionRequest {
  id: string;
  userId: string;
  rewardId: string;
  pointsSpent: number;
  walletType: 'game_points' | 'spiritual_points';
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string;
  createdAt: string;
  rewardTitleAr?: string;
  rewardTitleEn?: string;
  memberName?: string;
}

export interface UserStreak {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  freezeCount: number;
  lastActivityDate: string | null;
}

export interface CoachingPath {
  id: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  category: string;
  totalSteps: number;
}

export interface AppNotification {
  id: string;
  userId: string | null;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export const phase5Service = {
  async getSeasons(): Promise<MarathonSeason[]> {
    const { data } = await db().from('marathon_seasons').select('*').order('start_date', { ascending: false });
    return (data || []).map((r: any) => ({
      id: r.id,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      descriptionAr: r.description_ar || '',
      descriptionEn: r.description_en || '',
      startDate: r.start_date,
      endDate: r.end_date,
      isActive: r.is_active,
    }));
  },

  async createSeason(payload: Omit<MarathonSeason, 'id'>): Promise<void> {
    const { error } = await db().from('marathon_seasons').insert({
      title_ar: payload.titleAr,
      title_en: payload.titleEn,
      description_ar: payload.descriptionAr,
      description_en: payload.descriptionEn,
      start_date: payload.startDate,
      end_date: payload.endDate,
      is_active: payload.isActive,
    });
    if (error) throw error;
  },

  async setActiveSeason(seasonId: string): Promise<void> {
    await db().from('marathon_seasons').update({ is_active: false }).neq('id', seasonId);
    const { error } = await db().from('marathon_seasons').update({ is_active: true }).eq('id', seasonId);
    if (error) throw error;
  },

  async getStages(seasonId: string): Promise<MarathonStage[]> {
    const { data } = await db().from('marathon_stages').select('*').eq('season_id', seasonId).order('stage_order');
    return (data || []).map((r: any) => ({
      id: r.id,
      seasonId: r.season_id,
      stageOrder: r.stage_order,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      challengeType: r.challenge_type,
      bookId: r.book_id,
      chapter: r.chapter,
      pointsReward: r.points_reward,
      isUnlocked: r.is_unlocked,
    }));
  },

  async completeStage(userId: string, seasonId: string, stageId: string, points: number): Promise<void> {
    const { error } = await db().from('marathon_progress').upsert({
      user_id: userId,
      season_id: seasonId,
      stage_id: stageId,
      score: points,
    }, { onConflict: 'user_id,stage_id' });
    if (error) throw error;
  },

  async getCompletedStageIds(userId: string, seasonId: string): Promise<string[]> {
    const { data } = await db().from('marathon_progress').select('stage_id').eq('user_id', userId).eq('season_id', seasonId);
    return (data || []).map((r: any) => r.stage_id);
  },

  async getMarathonLeaderboard(seasonId: string): Promise<{ userId: string; name: string; totalScore: number }[]> {
    const { data } = await db()
      .from('marathon_progress')
      .select('user_id, score, profiles(full_name)')
      .eq('season_id', seasonId);
    const map = new Map<string, { userId: string; name: string; totalScore: number }>();
    for (const row of (data || []) as any[]) {
      const prev = map.get(row.user_id) || {
        userId: row.user_id,
        name: row.profiles?.full_name || 'Member',
        totalScore: 0,
      };
      prev.totalScore += row.score || 0;
      map.set(row.user_id, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.totalScore - a.totalScore).slice(0, 20);
  },

  async getRewards(onlyActive = true): Promise<RewardItem[]> {
    let q = db().from('rewards').select('*').order('cost_points');
    if (onlyActive) q = q.eq('is_active', true);
    const { data } = await q;
    return (data || []).map((r: any) => ({
      id: r.id,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      descriptionAr: r.description_ar || '',
      descriptionEn: r.description_en || '',
      costPoints: r.cost_points,
      walletType: r.wallet_type,
      stock: r.stock,
      imageUrl: r.image_url || '',
      isActive: r.is_active,
    }));
  },

  async createReward(payload: Omit<RewardItem, 'id'>): Promise<void> {
    const { error } = await db().from('rewards').insert({
      title_ar: payload.titleAr,
      title_en: payload.titleEn,
      description_ar: payload.descriptionAr,
      description_en: payload.descriptionEn,
      cost_points: payload.costPoints,
      wallet_type: payload.walletType,
      stock: payload.stock,
      image_url: payload.imageUrl,
      is_active: payload.isActive,
    });
    if (error) throw error;
  },

  async redeemReward(rewardId: string): Promise<string> {
    const { data, error } = await db().rpc('redeem_reward', { p_reward_id: rewardId });
    if (error) throw error;
    return data as string;
  },

  async getRedemptionRequests(userId?: string): Promise<RedemptionRequest[]> {
    let q = db().from('redemption_requests').select('*, rewards(title_ar, title_en), profiles(full_name)').order('created_at', { ascending: false });
    if (userId) q = q.eq('user_id', userId);
    const { data } = await q;
    return (data || []).map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      rewardId: r.reward_id,
      pointsSpent: r.points_spent,
      walletType: r.wallet_type,
      status: r.status,
      adminNote: r.admin_note || '',
      createdAt: r.created_at,
      rewardTitleAr: r.rewards?.title_ar,
      rewardTitleEn: r.rewards?.title_en,
      memberName: r.profiles?.full_name,
    }));
  },

  async updateRedemptionStatus(id: string, status: 'approved' | 'rejected', adminNote = ''): Promise<void> {
    const { error } = await db()
      .from('redemption_requests')
      .update({ status, admin_note: adminNote, reviewed_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
  },

  async getUserStreak(userId: string): Promise<UserStreak> {
    const { data } = await db().from('user_streaks').select('*').eq('user_id', userId).maybeSingle();
    if (!data) {
      return { userId, currentStreak: 0, longestStreak: 0, freezeCount: 1, lastActivityDate: null };
    }
    return {
      userId: data.user_id,
      currentStreak: data.current_streak,
      longestStreak: data.longest_streak,
      freezeCount: data.freeze_count,
      lastActivityDate: data.last_activity_date,
    };
  },

  async useStreakFreeze(userId: string): Promise<void> {
    const streak = await this.getUserStreak(userId);
    if (streak.freezeCount <= 0) throw new Error('No freezes remaining');
    const { error } = await db().from('user_streaks').upsert({
      user_id: userId,
      current_streak: streak.currentStreak,
      longest_streak: streak.longestStreak,
      freeze_count: streak.freezeCount - 1,
      last_activity_date: new Date().toISOString().slice(0, 10),
    });
    if (error) throw error;
  },

  async getCoachingPaths(): Promise<CoachingPath[]> {
    const { data } = await db().from('coaching_paths').select('*').eq('is_active', true);
    return (data || []).map((r: any) => ({
      id: r.id,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      descriptionAr: r.description_ar || '',
      descriptionEn: r.description_en || '',
      category: r.category,
      totalSteps: r.total_steps,
    }));
  },

  async getNotifications(): Promise<AppNotification[]> {
    const { data } = await db().from('notifications').select('*').order('created_at', { ascending: false }).limit(20);
    return (data || []).map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      bodyAr: r.body_ar || '',
      bodyEn: r.body_en || '',
      link: r.link || '',
      isRead: r.is_read,
      createdAt: r.created_at,
    }));
  },

  async markNotificationRead(id: string): Promise<void> {
    await db().from('notifications').update({ is_read: true }).eq('id', id);
  },

  async getAdminAnalytics(): Promise<{
    membersCount: number;
    teamsCount: number;
    eventsCount: number;
    pendingRedemptions: number;
    booksCount: number;
  }> {
    const [m, t, e, r, b] = await Promise.all([
      db().from('profiles').select('id', { count: 'exact', head: true }),
      db().from('teams').select('id', { count: 'exact', head: true }),
      db().from('events').select('id', { count: 'exact', head: true }),
      db().from('redemption_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      db().from('bible_books').select('id', { count: 'exact', head: true }),
    ]);
    return {
      membersCount: m.count || 0,
      teamsCount: t.count || 0,
      eventsCount: e.count || 0,
      pendingRedemptions: r.count || 0,
      booksCount: b.count || 0,
    };
  },
};
