import {
  AdminMessage,
  AppConfig,
  CouponCode,
  LeaderboardEntry,
  QuestionReport,
  RankConfig,
  Stage,
  StoreItem,
  TaskItem,
  Team,
  TeamChatMessage,
} from '../types/models';
import { DEFAULT_MARATHON_START_DATE } from '../utils/dateEngine';

export const DEFAULT_RANKS: RankConfig[] = [
  { tier: 1, minStages: 0, nameAr: 'برونزي', nameEn: 'Bronze Runner', color: '#A97142' },
  { tier: 2, minStages: 8, nameAr: 'فضي', nameEn: 'Silver Runner', color: '#94A3B8' },
  { tier: 3, minStages: 18, nameAr: 'ذهبي', nameEn: 'Golden Warrior', color: '#D4AF37' },
  { tier: 4, minStages: 30, nameAr: 'ابن النور', nameEn: 'Child of Light', color: '#F2D56F' },
  { tier: 5, minStages: 43, nameAr: 'حامل إكليل الحياة', nameEn: 'Crown Bearer', color: '#5C162E' },
];

export const DEFAULT_APP_CONFIG: AppConfig = {
  marathonStartDate: DEFAULT_MARATHON_START_DATE,
  adminUsername: import.meta.env.VITE_ADMIN_USERNAME || 'kirlos',
  adminPassword: import.meta.env.VITE_ADMIN_PASSWORD || 'ADMIN43',
  customLogoUrl: '/logo.png',
  customBgUrl: '',
  unlockAllOverride: false,
  ranks: DEFAULT_RANKS,
  statLabels: {
    knowledgeAr: 'المعرفة',
    knowledgeEn: 'Knowledge',
    speedAr: 'السرعة',
    speedEn: 'Speed',
    wisdomAr: 'الحكمة',
    wisdomEn: 'Wisdom',
    consistencyAr: 'الثبات',
    consistencyEn: 'Consistency',
  },
  subAdmins: [],
};

// Empty by default: Admin creates teams from the Dashboard
export const TEAMS: Team[] = [];

export const STORE_ITEMS: StoreItem[] = [
  {
    id: 'item-shield-of-faith',
    inventoryKey: 'shieldOfFaithItem',
    category: 'protection',
    nameAr: 'ترس الإيمان',
    nameEn: 'Shield of Faith',
    descAr: 'يصد محاولة سرقة واحدة في تحدي «ساحة السرقة» بصناديق الكنز.',
    descEn: 'Blocks 1 steal attempt during the Steal Arena Treasure Chest challenge.',
    costTalents: 25,
    iconName: 'Shield',
  },
  {
    id: 'item-helmet-of-salvation',
    inventoryKey: 'helmetOfSalvationItem',
    category: 'protection',
    nameAr: 'خوذة الخلاص',
    nameEn: 'Helmet of Salvation',
    descAr: 'تحوّل صندوق «ظلام» تلقائياً إلى «صندوق فاضي» وتحمي نقاطك.',
    descEn: 'Automatically turns a Darkness chest into an Empty chest, saving your wager.',
    costTalents: 30,
    iconName: 'Crown',
  },
  {
    id: 'item-streak-protector',
    inventoryKey: 'streakProtector',
    category: 'protection',
    nameAr: 'حافظ الاستمرارية',
    nameEn: 'Streak Protector',
    descAr: 'يحفظ مكافأة الاستمرارية اليومية (+5% حتى +40%) عند فوات يوم.',
    descEn: 'Preserves your Daily Consistency streak bonus if you miss a day.',
    costTalents: 25,
    iconName: 'Flame',
  },
  {
    id: 'item-time-freeze',
    inventoryKey: 'timeFreeze',
    category: 'powerup',
    nameAr: 'ساعة التجميد الذهبية',
    nameEn: 'Golden Time Freeze',
    descAr: 'توقف المؤقت الميكانيكي لمدة 10 ثوانٍ أثناء أي سؤال صعب.',
    descEn: 'Freezes the mechanical quiz timer for 10 seconds during a tough question.',
    costTalents: 15,
    iconName: 'Clock',
  },
  {
    id: 'item-hint-scroll',
    inventoryKey: 'hintScroll',
    category: 'powerup',
    nameAr: 'درج الإرشاد',
    nameEn: 'Scroll of Guidance',
    descAr: 'يحذف خياراً خاطئاً من السؤال الحالي لتسهيل الإجابة.',
    descEn: 'Eliminates one incorrect choice from the current question.',
    costTalents: 12,
    iconName: 'ScrollText',
  },
  {
    id: 'item-talent-booster',
    inventoryKey: 'talentBooster',
    category: 'powerup',
    nameAr: 'بركة مضاعفة الوزنات',
    nameEn: 'Talent Multiplier Blessing',
    descAr: 'يزيد الوزنات المكتسبة في المرحلة القادمة بنسبة +50%.',
    descEn: 'Boosts Talents earned in your next stage by +50%.',
    costTalents: 35,
    iconName: 'Coins',
  },
];

export const TASKS: TaskItem[] = [
  {
    id: 'task-read-1',
    type: 'daily',
    titleAr: 'سراج لرجلي — القراءة الأولى',
    titleEn: 'Lamp to My Feet — First Reading',
    descAr: 'اقرأ أصحاح اليوم واستلم مكافأة القراءة مرة واحدة على الأقل.',
    descEn: 'Read Today’s Chapter and claim the reading reward at least once.',
    rewardPoints: 80,
    rewardTalents: 10,
    checkType: 'reading_count',
    targetCount: 1,
  },
  {
    id: 'task-stages-5',
    type: 'daily',
    titleAr: 'ثبات الخمس مراحل',
    titleEn: 'Five-Stage Steadfastness',
    descAr: 'أكمل 5 مراحل على خريطة الماراثون.',
    descEn: 'Complete 5 stages on the Marathon map.',
    rewardPoints: 200,
    rewardTalents: 25,
    checkType: 'stage_count',
    targetCount: 5,
  },
  {
    id: 'task-streak-3',
    type: 'daily',
    titleAr: 'شعلة الثلاثة أيام',
    titleEn: 'Three-Day Flame',
    descAr: 'حافظ على استمرارية يومية لمدة 3 أيام متواصلة.',
    descEn: 'Maintain a Daily Consistency streak of 3 days.',
    rewardPoints: 150,
    rewardTalents: 20,
    checkType: 'streak_days',
    targetCount: 3,
  },
  {
    id: 'task-witness-5',
    type: 'bonus',
    titleAr: 'رفيق الشهود',
    titleEn: 'Companion of Witnesses',
    descAr: 'افتح 5 شهود في سحابة الشهود بتحقيق 80% فأكثر.',
    descEn: 'Unlock 5 Witnesses in the Cloud of Witnesses by scoring 80%+.',
    rewardPoints: 300,
    rewardTalents: 35,
    checkType: 'witness_count',
    targetCount: 5,
  },
  {
    id: 'task-fav-3',
    type: 'bonus',
    titleAr: 'حافظ الكلمة في القلب',
    titleEn: 'Keeper of the Word',
    descAr: 'احفظ 3 آيات في المفضلة أثناء قراءة الأصحاحات.',
    descEn: 'Bookmark 3 verses to Favorites while reading chapters.',
    rewardPoints: 120,
    rewardTalents: 15,
    checkType: 'favorite_count',
    targetCount: 3,
  },
  {
    id: 'task-boss-2',
    type: 'bonus',
    titleAr: 'قاهر تحديات الزعماء',
    titleEn: 'Conqueror of Bosses',
    descAr: 'أكمل مرحلتي زعماء (المراحل المضاعفة للعدد 5).',
    descEn: 'Complete 2 Boss Challenge stages (multiples of 5).',
    rewardPoints: 350,
    rewardTalents: 40,
    checkType: 'boss_count',
    targetCount: 2,
  },
];

export const COUPONS: CouponCode[] = [
  {
    code: 'KETABNA2026',
    talentsBonus: 40,
    pointsBonus: 150,
    labelAr: 'هدية افتتاح ماراثون كتابنا',
    labelEn: 'Our Bible Marathon Opening Gift',
    active: true,
  },
  {
    code: 'LENT43',
    talentsBonus: 30,
    pointsBonus: 100,
    labelAr: 'بركة رحلة الـ 43 يوماً',
    labelEn: '43-Day Lent Blessing',
    active: true,
  },
  {
    code: 'FAITH100',
    talentsBonus: 50,
    pointsBonus: 200,
    labelAr: 'كوبون تشجيع الخدام والمتسابقين',
    labelEn: 'Runners & Servants Encouragement Coupon',
    active: true,
  },
];

// Clean slate: Admin adds all stages dynamically
export const INITIAL_STAGES: Stage[] = [];
export const INITIAL_LEADERBOARD: LeaderboardEntry[] = [];
export const INITIAL_MESSAGES: AdminMessage[] = [];
export const INITIAL_TEAM_MESSAGES: TeamChatMessage[] = [];
export const INITIAL_REPORTS: QuestionReport[] = [];

export function getRankForStages(
  completedCount: number,
  ranks: RankConfig[],
  _lang: 'ar' | 'en'
): RankConfig {
  const sorted = [...ranks].sort((a, b) => b.minStages - a.minStages);
  const matched = sorted.find((r) => completedCount >= r.minStages) || ranks[0];
  return matched;
}
