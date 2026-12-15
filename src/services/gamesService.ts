import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface GameItem {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  rewardPoints: number;
}

export interface PositiveCard {
  id: string;
  cardType: 'positive' | 'riddle' | 'character' | 'real_life_task';
  titleAr: string;
  titleEn: string;
  contentAr: string;
  contentEn: string;
  answerHint: string;
  rewardPoints: number;
}

export const gamesService = {
  async getGames(): Promise<GameItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase.from('games').select('*').eq('is_active', true);
    return (data || []).map((g) => ({
      id: g.id,
      slug: g.slug,
      titleAr: g.title_ar,
      titleEn: g.title_en,
      descriptionAr: g.description_ar,
      descriptionEn: g.description_en,
      rewardPoints: Number(g.reward_points || 20),
    }));
  },

  async getPositiveCards(): Promise<PositiveCard[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('positive_cards')
      .select('*')
      .order('created_at', { ascending: false });
    return (data || []).map((c) => ({
      id: c.id,
      cardType: c.card_type,
      titleAr: c.title_ar,
      titleEn: c.title_en,
      contentAr: c.content_ar,
      contentEn: c.content_en,
      answerHint: c.answer_hint || '',
      rewardPoints: Number(c.reward_points || 15),
    }));
  },

  async recordAttempt(
    userId: string,
    gameId: string,
    mode: 'daily' | 'free',
    score: number,
    pointsAwarded: number
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    await supabase.from('game_attempts').insert({
      user_id: userId,
      game_id: gameId,
      mode,
      score,
      points_awarded: pointsAwarded,
    });
  },
};
