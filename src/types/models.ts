export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'player' | 'moderator' | 'admin';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type StageVisibilityMode = 'auto' | 'open' | 'locked';

export type WarriorAbilityKey =
  | 'shieldOfFaith'
  | 'swordOfSpirit'
  | 'beltOfTruth'
  | 'helmetOfSalvation';

export interface WarriorAbilities {
  shieldOfFaith: number;
  swordOfSpirit: number;
  beltOfTruth: number;
  helmetOfSalvation: number;
}

export interface WarriorRadarStats {
  knowledge: number; // المعرفة (0..100)
  speed: number; // السرعة (0..100)
  wisdom: number; // الحكمة (0..100)
  consistency: number; // الثبات (0..100)
}

export type InventoryItemKey =
  | 'shieldOfFaithItem' // ترس الإيمان: blocks 1 steal attempt
  | 'helmetOfSalvationItem' // خوذة الخلاص: turns Darkness chest into Empty chest
  | 'streakProtector' // حافظ الاستمرارية
  | 'timeFreeze' // ساعة التجميد
  | 'hintScroll' // درج الإرشاد
  | 'talentBooster'; // بركة الوزنات

export type InventoryItems = Record<InventoryItemKey, number>;

export interface FavoriteVerse {
  id: string;
  stageId: number;
  referenceAr: string;
  referenceEn: string;
  verseNumber: number;
  textAr: string;
  textEn: string;
  savedAt: string;
}

export interface StageCompletion {
  stageId: number;
  score: number;
  maxScore: number;
  percentage: number;
  pointsEarned: number;
  talentsEarned: number;
  completedAt: string;
}

export interface User {
  id: string;
  playerCode: string; // 6-char code e.g. K7M2OX
  name: string;
  whatsapp: string;
  email: string;
  password: string;
  role: UserRole;
  approvalStatus: ApprovalStatus;
  teamId: string;
  points: number;
  talents: number; // «وزنات»
  currentStage: number;
  dailyStreak: number;
  answerStreak: number;
  lastCompletedDate: string | null;
  warriorAbilities: WarriorAbilities;
  warriorStats: WarriorRadarStats;
  unlockedWitnesses: number[];
  completedStages: Record<number, StageCompletion>;
  claimedReadings: number[];
  claimedTasks: string[];
  redeemedCoupons: string[];
  inventory: InventoryItems;
  favorites: FavoriteVerse[];
  finisherRank: number | null;
  onboardingSeen: boolean;
  createdAt: string;
}

export interface VerseLine {
  number: number;
  textAr: string;
  textEn: string;
}

export interface DailyReading {
  stageId: number;
  referenceAr: string;
  referenceEn: string;
  titleAr: string;
  titleEn: string;
  verses: VerseLine[];
}

export type QuestionType = 'mcq' | 'true_false' | 'essay';

export interface QuizQuestion {
  id: string;
  questionType?: QuestionType;
  questionAr: string;
  questionEn: string;
  choicesAr: [string, string, string];
  choicesEn: [string, string, string];
  correctIndex: 0 | 1 | 2;
  correctAnswerAr?: string;
  correctAnswerEn?: string;
  isWeaknessPoint: boolean;
  explanationAr: string;
  explanationEn: string;
}

export interface WitnessCompanion {
  id: string;
  stageId: number;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  verseRefAr: string;
  verseRefEn: string;
  quoteAr: string;
  quoteEn: string;
  badgeColor: string;
}

export interface Stage {
  id: number;
  dayNumber: number;
  visibilityMode: StageVisibilityMode;
  isBoss: boolean;
  bossTitleAr?: string;
  bossTitleEn?: string;
  titleAr: string;
  titleEn: string;
  themeAr: string;
  themeEn: string;
  storyAr: string;
  storyEn: string;
  reading: DailyReading;
  questions: QuizQuestion[];
  witness: WitnessCompanion;
  readingPoints: number;
  readingTalents: number;
  basePoints: number;
  baseTalents: number;
}

export interface StoreItem {
  id: string;
  inventoryKey?: InventoryItemKey;
  category: 'protection' | 'powerup';
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  costTalents: number;
  iconName: string;
}

export interface Team {
  id: string;
  nameAr: string;
  nameEn: string;
  mottoAr: string;
  mottoEn: string;
  emblemColor: string;
  logoUrl?: string;
}

export interface TeamChatMessage {
  id: string;
  teamId: string;
  userId: string;
  userName: string;
  playerCode: string;
  role: UserRole;
  text: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  playerCode: string;
  teamId: string;
  points: number;
  talents: number;
  completedCount: number;
  dailyStreak: number;
  finisherRank: number | null;
}

export interface TaskItem {
  id: string;
  type: 'daily' | 'bonus';
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  rewardPoints: number;
  rewardTalents: number;
  checkType:
    | 'reading_count'
    | 'stage_count'
    | 'streak_days'
    | 'witness_count'
    | 'favorite_count'
    | 'boss_count';
  targetCount: number;
}

export interface CouponCode {
  code: string;
  talentsBonus: number;
  pointsBonus: number;
  labelAr: string;
  labelEn: string;
  active: boolean;
}

export interface QuestionReport {
  id: string;
  stageId: number;
  questionId: string;
  questionText: string;
  userId: string;
  userName: string;
  playerCode: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface AdminMessage {
  id: string;
  userId: string;
  userName: string;
  playerCode: string;
  subject: string;
  body: string;
  reply?: string;
  status: 'open' | 'replied';
  createdAt: string;
}

export interface RankConfig {
  tier: number;
  minStages: number;
  nameAr: string;
  nameEn: string;
  color: string;
}

export interface StatLabelsConfig {
  knowledgeAr: string;
  knowledgeEn: string;
  speedAr: string;
  speedEn: string;
  wisdomAr: string;
  wisdomEn: string;
  consistencyAr: string;
  consistencyEn: string;
}

export type AdminPermissionKey =
  | 'schedule'
  | 'stages'
  | 'customization'
  | 'teams'
  | 'players'
  | 'branding';

export type AdminPermissions = Record<AdminPermissionKey, boolean>;

export interface SubAdminAccount {
  id: string;
  linkedUserId?: string;
  displayName: string;
  username: string;
  password: string;
  encryptedPassword?: string;
  active: boolean;
  permissions: AdminPermissions;
  createdAt: string;
}

export interface AdminSession {
  isPrimary: boolean;
  adminId: string;
  displayName: string;
  username: string;
  permissions: AdminPermissions;
}

export interface AppConfig {
  marathonStartDate: string; // Default '2026-11-25'
  adminUsername: string;
  adminPassword: string;
  customLogoUrl: string;
  customBgUrl: string;
  unlockAllOverride: boolean;
  ranks: RankConfig[];
  statLabels: StatLabelsConfig;
  subAdmins: SubAdminAccount[];
  tasks?: TaskItem[];
}

export type ChestOutcomeType = 'light' | 'empty' | 'darkness';

export interface ChestResult {
  outcome: ChestOutcomeType;
  wager: number;
  netPointsChange: number;
  netTalentsChange: number;
  shieldUsed: boolean;
  stealBlocked?: boolean;
  stolenAmount?: number;
}
