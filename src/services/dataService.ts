import {
  COUPONS,
  DEFAULT_APP_CONFIG,
  INITIAL_LEADERBOARD,
  INITIAL_MESSAGES,
  INITIAL_REPORTS,
  INITIAL_STAGES,
  INITIAL_TEAM_MESSAGES,
  STORE_ITEMS,
  TASKS,
  TEAMS,
} from '../data/mockData';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  AdminMessage,
  AdminPermissions,
  AdminSession,
  AppConfig,
  ApprovalStatus,
  ChestOutcomeType,
  ChestResult,
  CouponCode,
  FavoriteVerse,
  InventoryItemKey,
  Language,
  LeaderboardEntry,
  QuestionReport,
  Stage,
  StageVisibilityMode,
  StoreItem,
  SubAdminAccount,
  TaskItem,
  Team,
  TeamChatMessage,
  ThemeMode,
  User,
  UserRole,
} from '../types/models';
import { getTodayLocalStr, isStageDateReached } from '../utils/dateEngine';
import {
  encryptForPrimaryAdmin,
  hashPassword,
  isHashedPassword,
  verifyPassword,
} from '../utils/passwordCrypto';

const KEYS = {
  USERS: 'mk2_users_v1',
  CURRENT_USER_ID: 'mk2_current_user_v1',
  THEME: 'mk2_theme_v1',
  LANG: 'mk2_lang_v1',
  CONFIG: 'mk2_config_v1',
  STAGES: 'mk2_stages_v1',
  STORE: 'mk2_store_v1',
  TEAMS: 'mk2_teams_v1',
  COUPONS: 'mk2_coupons_v1',
  REPORTS: 'mk2_reports_v1',
  MESSAGES: 'mk2_admin_msgs_v1',
  TEAM_CHAT: 'mk2_team_chat_v1',
  PREVIEW_ALL: 'mk2_preview_all_v1',
  FINISHER_COUNT: 'mk2_finisher_count_v1',
  CLEAN_SLATE_DONE: 'mk2_clean_slate_v2',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write failed', err);
  }
}

/**
 * PostgrestFilterBuilder in @supabase/supabase-js is lazy and ONLY executes fetch()
 * when .then() or await is invoked. Every background mutation MUST go through execBg().
 */
function execBg(
  label: string,
  builder: PromiseLike<{ error: { message: string } | null }>
): void {
  void builder.then(
    ({ error }) => {
      if (error) {
        console.warn(`Supabase [${label}] error:`, error.message);
      }
    },
    (err) => {
      console.warn(`Supabase [${label}] rejected:`, err);
    }
  );
}

function runCleanSlateMigration(): void {
  try {
    if (localStorage.getItem(KEYS.CLEAN_SLATE_DONE) === '1') return;
    if (localStorage.getItem(KEYS.CURRENT_USER_ID) === 'user-demo-k7m2ox') {
      localStorage.removeItem(KEYS.CURRENT_USER_ID);
    }
    const oldUsers = safeRead<User[] | null>(KEYS.USERS, null);
    if (oldUsers) {
      safeWrite(
        KEYS.USERS,
        oldUsers.filter((u) => u.id !== 'user-demo-k7m2ox')
      );
    }
    const oldMsgs = safeRead<AdminMessage[] | null>(KEYS.MESSAGES, null);
    if (oldMsgs) {
      safeWrite(
        KEYS.MESSAGES,
        oldMsgs.filter((m) => m.id !== 'msg-seed-1')
      );
    }
    const oldTeamChat = safeRead<TeamChatMessage[] | null>(KEYS.TEAM_CHAT, null);
    if (oldTeamChat) {
      safeWrite(
        KEYS.TEAM_CHAT,
        oldTeamChat.filter((m) => m.id !== 'tmsg-1' && m.id !== 'tmsg-2')
      );
    }
    localStorage.setItem(KEYS.CLEAN_SLATE_DONE, '1');
  } catch {
    // ignore
  }
}

runCleanSlateMigration();

function mapUserFromDb(row: Record<string, unknown>): User {
  const rawAbilities = (row.warrior_abilities as Record<string, unknown>) || {};
  return {
    id: String(row.id),
    playerCode: String(row.player_code),
    name: String(row.name),
    whatsapp: String(row.whatsapp),
    email: String(row.email || ''),
    password: String(row.password),
    role: (row.role as UserRole) || 'player',
    approvalStatus: (row.approval_status as ApprovalStatus) || 'approved',
    teamId: row.team_id ? String(row.team_id) : '',
    points: Number(row.points ?? 50),
    talents: Number(row.talents ?? 20),
    currentStage: Number(row.current_stage ?? 1),
    dailyStreak: Number(row.daily_streak ?? 0),
    answerStreak: Number(row.answer_streak ?? 0),
    lastCompletedDate: row.last_completed_date ? String(row.last_completed_date) : null,
    warriorAbilities: {
      shieldOfFaith: Number(rawAbilities.shieldOfFaith ?? 1),
      swordOfSpirit: Number(rawAbilities.swordOfSpirit ?? 1),
      beltOfTruth: Number(rawAbilities.beltOfTruth ?? 1),
      helmetOfSalvation: Number(rawAbilities.helmetOfSalvation ?? 1),
    },
    warriorStats: (row.warrior_stats as User['warriorStats']) || {
      knowledge: 25,
      speed: 25,
      wisdom: 25,
      consistency: 25,
    },
    unlockedWitnesses: (row.unlocked_witnesses as number[]) || [],
    completedStages: (row.completed_stages as User['completedStages']) || {},
    claimedReadings: (row.claimed_readings as number[]) || [],
    claimedTasks: (row.claimed_tasks as string[]) || [],
    redeemedCoupons: (row.redeemed_coupons as string[]) || [],
    inventory: (row.inventory as User['inventory']) || {
      shieldOfFaithItem: 0,
      helmetOfSalvationItem: 0,
      streakProtector: 0,
      timeFreeze: 1,
      hintScroll: 1,
      talentBooster: 0,
    },
    favorites: (row.favorites as FavoriteVerse[]) || [],
    finisherRank: row.finisher_rank != null ? Number(row.finisher_rank) : null,
    onboardingSeen: Boolean(row.onboarding_seen),
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

/**
 * Dual-mode Data Service:
 * Uses Supabase (@supabase/supabase-js) when VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
 * are provided, while keeping instant localStorage state + graceful fallback when running offline/unconfigured.
 */
export const dataService = {
  async hydrateFromSupabase(): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) return false;
    try {
      const [cfgRes, teamsRes, stagesRes, storeRes, couponsRes, usersRes, msgsRes, repRes, chatRes] =
        await Promise.all([
          supabase.from('app_config').select('*').eq('id', 'default').maybeSingle(),
          supabase.from('teams').select('*'),
          supabase.from('stages').select('*').order('id', { ascending: true }),
          supabase.from('store_items').select('*'),
          supabase.from('coupons').select('*'),
          supabase.from('users').select('*'),
          supabase.from('admin_messages').select('*').order('created_at', { ascending: false }),
          supabase.from('question_reports').select('*').order('created_at', { ascending: false }),
          supabase.from('team_messages').select('*').order('created_at', { ascending: true }),
        ]);

      if (cfgRes.data) {
        const d = cfgRes.data;
        const current = this.getConfig();
        const remoteSubs = Array.isArray(d.sub_admins) ? (d.sub_admins as SubAdminAccount[]) : [];
        const mergedMap = new Map<string, SubAdminAccount>();
        for (const s of current.subAdmins) mergedMap.set(s.username.toLowerCase(), s);
        for (const s of remoteSubs) mergedMap.set(s.username.toLowerCase(), s);

        const rawStatNames =
          d.stat_names && typeof d.stat_names === 'object'
            ? ({ ...(d.stat_names as Record<string, unknown>) } as Record<string, unknown>)
            : {};
        const remoteTasks = Array.isArray(rawStatNames.__tasks)
          ? (rawStatNames.__tasks as TaskItem[])
          : undefined;
        delete rawStatNames.__tasks;

        safeWrite(KEYS.CONFIG, {
          ...current,
          marathonStartDate: d.marathon_start_date || current.marathonStartDate,
          adminUsername: d.admin_username || current.adminUsername,
          adminPassword: d.admin_password || current.adminPassword,
          customLogoUrl: d.custom_logo_url || current.customLogoUrl,
          customBgUrl: d.custom_bg_url ?? current.customBgUrl,
          unlockAllOverride: Boolean(d.unlock_all_override),
          ranks: Array.isArray(d.rank_names) && d.rank_names.length ? d.rank_names : current.ranks,
          statLabels:
            Object.keys(rawStatNames).length > 0
              ? (rawStatNames as unknown as AppConfig['statLabels'])
              : current.statLabels,
          subAdmins: Array.from(mergedMap.values()),
          tasks: remoteTasks ?? current.tasks,
        });
      }

      if (!teamsRes.error && Array.isArray(teamsRes.data)) {
        safeWrite(
          KEYS.TEAMS,
          teamsRes.data.map((r) => ({
            id: r.id,
            nameAr: r.name_ar,
            nameEn: r.name_en,
            mottoAr: r.motto_ar || '',
            mottoEn: r.motto_en || '',
            emblemColor: r.emblem_color || '#5C162E',
            logoUrl: r.logo_url || '/logo.png',
          }))
        );
      }

      if (!stagesRes.error && Array.isArray(stagesRes.data)) {
        safeWrite(
          KEYS.STAGES,
          stagesRes.data.map((r) => ({
            id: r.id,
            dayNumber: r.day_number,
            visibilityMode: r.visibility_mode || 'auto',
            isBoss: Boolean(r.is_boss),
            bossTitleAr: r.boss_title_ar || undefined,
            bossTitleEn: r.boss_title_en || undefined,
            titleAr: r.title_ar,
            titleEn: r.title_en,
            themeAr: r.theme_ar,
            themeEn: r.theme_en,
            storyAr: r.story_ar,
            storyEn: r.story_en,
            reading: r.reading,
            questions: r.questions,
            witness: r.witness,
            readingPoints: r.reading_points ?? 35,
            readingTalents: r.reading_talents ?? 5,
            basePoints: r.base_points ?? 110,
            baseTalents: r.base_talents ?? 15,
          }))
        );
      }

      if (storeRes.data && storeRes.data.length > 0) {
        safeWrite(
          KEYS.STORE,
          storeRes.data.map((r) => ({
            id: r.id,
            inventoryKey: r.inventory_key,
            category: r.category,
            nameAr: r.name_ar,
            nameEn: r.name_en,
            descAr: r.desc_ar,
            descEn: r.desc_en,
            costTalents: r.cost_talents,
            iconName: r.icon_name,
          }))
        );
      }

      if (couponsRes.data && couponsRes.data.length > 0) {
        safeWrite(
          KEYS.COUPONS,
          couponsRes.data.map((r) => ({
            code: r.code,
            talentsBonus: r.talents_bonus,
            pointsBonus: r.points_bonus,
            labelAr: r.label_ar,
            labelEn: r.label_en,
            active: Boolean(r.active),
          }))
        );
      }

      if (!usersRes.error && Array.isArray(usersRes.data)) {
        const regularUsers = (usersRes.data as Array<Record<string, unknown>>)
          .filter((r) => !String(r.id).startsWith('subadmin-'))
          .map(mapUserFromDb);
        safeWrite(KEYS.USERS, regularUsers);

        // Also reconstruct any Co-Admin records embedded in users.warrior_abilities (works even before sub_admins column migration)
        const cfgNow = this.getConfig();
        const mergedSubs = new Map<string, SubAdminAccount>();
        for (const s of cfgNow.subAdmins) mergedSubs.set(s.username.trim().toLowerCase(), s);

        for (const rawRow of usersRes.data as Array<Record<string, unknown>>) {
          const wa = (rawRow.warrior_abilities as Record<string, unknown>) || {};
          if (wa.__subAdmin === true && typeof wa.__subUsername === 'string' && rawRow.role === 'admin') {
            const subObj: SubAdminAccount = {
              id: String(wa.__subId || rawRow.id),
              linkedUserId: wa.__subLinked ? String(rawRow.id) : undefined,
              displayName: String(rawRow.name),
              username: String(wa.__subUsername).trim(),
              password: String(rawRow.password),
              encryptedPassword:
                typeof wa.__subEncPass === 'string' && wa.__subEncPass
                  ? wa.__subEncPass
                  : undefined,
              active: wa.__subActive !== false,
              permissions: (wa.__subPerms as AdminPermissions) || {
                schedule: false,
                stages: true,
                customization: false,
                teams: true,
                players: true,
                branding: false,
              },
              createdAt: String(rawRow.created_at || new Date().toISOString()),
            };
            mergedSubs.set(subObj.username.toLowerCase(), subObj);
          }
        }
        safeWrite(KEYS.CONFIG, { ...cfgNow, subAdmins: Array.from(mergedSubs.values()) });
      }

      if (msgsRes.data) {
        safeWrite(
          KEYS.MESSAGES,
          msgsRes.data.map((r) => ({
            id: r.id,
            userId: r.user_id,
            userName: r.user_name,
            playerCode: r.player_code,
            subject: r.subject,
            body: r.body,
            reply: r.reply || undefined,
            status: r.status,
            createdAt: r.created_at,
          }))
        );
      }

      if (repRes.data) {
        safeWrite(
          KEYS.REPORTS,
          repRes.data.map((r) => ({
            id: r.id,
            stageId: r.stage_id,
            questionId: r.question_id,
            questionText: r.question_text,
            userId: r.user_id,
            userName: r.user_name,
            playerCode: r.player_code,
            reason: r.reason,
            status: r.status,
            createdAt: r.created_at,
          }))
        );
      }

      if (!chatRes.error && Array.isArray(chatRes.data)) {
        safeWrite(
          KEYS.TEAM_CHAT,
          chatRes.data.map((r) => ({
            id: r.id,
            teamId: r.team_id,
            userId: r.user_id,
            userName: r.user_name,
            playerCode: r.player_code,
            role: r.role,
            text: r.text,
            createdAt: r.created_at,
          }))
        );
      }

      return true;
    } catch (err) {
      console.warn('Supabase hydration warning:', err);
      return false;
    }
  },

  async pushAllLocalToSupabase(): Promise<{ ok: boolean; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
    }
    try {
      const cfg = this.getConfig();
      const teams = this.getTeams();
      const stages = this.getStages();
      const store = this.getStoreItems();
      const coupons = this.getCoupons();
      const users = this.getAllUsers();

      await supabase.from('app_config').upsert({
        id: 'default',
        marathon_start_date: cfg.marathonStartDate,
        admin_username: cfg.adminUsername,
        admin_password: cfg.adminPassword,
        custom_logo_url: cfg.customLogoUrl,
        custom_bg_url: cfg.customBgUrl,
        unlock_all_override: cfg.unlockAllOverride,
        rank_names: cfg.ranks,
        stat_names: cfg.statLabels,
        sub_admins: cfg.subAdmins,
      });

      await supabase.from('teams').upsert(
        teams.map((tm) => ({
          id: tm.id,
          name_ar: tm.nameAr,
          name_en: tm.nameEn,
          motto_ar: tm.mottoAr,
          motto_en: tm.mottoEn,
          emblem_color: tm.emblemColor,
          logo_url: tm.logoUrl,
        }))
      );

      await supabase.from('stages').upsert(
        stages.map((s) => ({
          id: s.id,
          day_number: s.dayNumber,
          visibility_mode: s.visibilityMode,
          is_boss: s.isBoss,
          boss_title_ar: s.bossTitleAr,
          boss_title_en: s.bossTitleEn,
          title_ar: s.titleAr,
          title_en: s.titleEn,
          theme_ar: s.themeAr,
          theme_en: s.themeEn,
          story_ar: s.storyAr,
          story_en: s.storyEn,
          reading: s.reading,
          questions: s.questions,
          witness: s.witness,
          reading_points: s.readingPoints,
          reading_talents: s.readingTalents,
          base_points: s.basePoints,
          base_talents: s.baseTalents,
        }))
      );

      await supabase.from('store_items').upsert(
        store.map((it) => ({
          id: it.id,
          inventory_key: it.inventoryKey,
          category: it.category,
          name_ar: it.nameAr,
          name_en: it.nameEn,
          desc_ar: it.descAr,
          desc_en: it.descEn,
          cost_talents: it.costTalents,
          icon_name: it.iconName,
        }))
      );

      await supabase.from('coupons').upsert(
        coupons.map((c) => ({
          code: c.code,
          talents_bonus: c.talentsBonus,
          points_bonus: c.pointsBonus,
          label_ar: c.labelAr,
          label_en: c.labelEn,
          active: c.active,
        }))
      );

      await supabase.from('users').upsert(
        users.map((u) => ({
          id: u.id,
          player_code: u.playerCode,
          name: u.name,
          whatsapp: u.whatsapp,
          email: u.email,
          password: u.password,
          role: u.role,
          approval_status: u.approvalStatus,
          team_id: u.teamId,
          points: u.points,
          talents: u.talents,
          current_stage: u.currentStage,
          daily_streak: u.dailyStreak,
          answer_streak: u.answerStreak,
          last_completed_date: u.lastCompletedDate,
          warrior_abilities: u.warriorAbilities,
          warrior_stats: u.warriorStats,
          unlocked_witnesses: u.unlockedWitnesses,
          completed_stages: u.completedStages,
          claimed_readings: u.claimedReadings,
          claimed_tasks: u.claimedTasks,
          redeemed_coupons: u.redeemedCoupons,
          inventory: u.inventory,
          favorites: u.favorites,
          finisher_rank: u.finisherRank,
          onboarding_seen: u.onboardingSeen,
        }))
      );

      return { ok: true };
    } catch (err) {
      return { ok: false, error: String(err) };
    }
  },
  // Preferences
  getTheme(): ThemeMode {
    return localStorage.getItem(KEYS.THEME) === 'dark' ? 'dark' : 'light';
  },
  setTheme(theme: ThemeMode): void {
    localStorage.setItem(KEYS.THEME, theme);
  },
  getLanguage(): Language {
    return localStorage.getItem(KEYS.LANG) === 'en' ? 'en' : 'ar';
  },
  setLanguage(lang: Language): void {
    localStorage.setItem(KEYS.LANG, lang);
  },
  getPreviewUnlockAll(): boolean {
    return safeRead<boolean>(KEYS.PREVIEW_ALL, false);
  },
  setPreviewUnlockAll(val: boolean): void {
    safeWrite(KEYS.PREVIEW_ALL, val);
  },

  // AppConfig
  getConfig(): AppConfig {
    const cfg = safeRead<Partial<AppConfig> | null>(KEYS.CONFIG, null);
    if (!cfg) {
      safeWrite(KEYS.CONFIG, DEFAULT_APP_CONFIG);
      return DEFAULT_APP_CONFIG;
    }
    return {
      ...DEFAULT_APP_CONFIG,
      ...cfg,
      subAdmins: Array.isArray(cfg.subAdmins) ? cfg.subAdmins : [],
    };
  },
  authenticateAdmin(username: string, password: string): AdminSession | null {
    const cfg = this.getConfig();
    const u = username.trim().toLowerCase();
    const p = password.trim();
    if (!u || !p) return null;

    const allPermissions: AdminPermissions = {
      schedule: true,
      stages: true,
      customization: true,
      teams: true,
      players: true,
      branding: true,
    };

    const envUser = (import.meta.env.VITE_ADMIN_USERNAME as string | undefined) || 'kirlos';
    const envPass = (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || 'ADMIN43';
    const matchesOwner = u === envUser.trim().toLowerCase() && p === envPass.trim();
    const matchesPrimaryConfig =
      u === cfg.adminUsername.trim().toLowerCase() && p === cfg.adminPassword.trim();

    if (matchesOwner || matchesPrimaryConfig) {
      return {
        isPrimary: true,
        adminId: 'primary-owner',
        displayName: cfg.adminUsername || envUser,
        username: u,
        permissions: allPermissions,
      };
    }

    const sub = cfg.subAdmins.find(
      (s) => s.active && s.username.trim().toLowerCase() === u && s.password.trim() === p
    );
    if (sub) {
      return {
        isPrimary: false,
        adminId: sub.id,
        displayName: sub.displayName,
        username: sub.username,
        permissions: sub.permissions,
      };
    }

    // Fallback: also allow any User with role === 'admin' (e.g. promoted via role dropdown) using name or playerCode
    const adminUser = this.getAllUsers().find(
      (usr) =>
        usr.role === 'admin' &&
        usr.approvalStatus !== 'rejected' &&
        (usr.playerCode.trim().toLowerCase() === u || usr.name.trim().toLowerCase() === u) &&
        usr.password.trim() === p
    );
    if (adminUser) {
      return {
        isPrimary: false,
        adminId: adminUser.id,
        displayName: adminUser.name,
        username: adminUser.playerCode,
        permissions: {
          schedule: false,
          stages: true,
          customization: false,
          teams: true,
          players: true,
          branding: false,
        },
      };
    }

    return null;
  },
  async authenticateAdminAsync(username: string, password: string): Promise<AdminSession | null> {
    await this.hydrateFromSupabase();
    const cfg = this.getConfig();
    const u = username.trim().toLowerCase();
    const p = password.trim();
    if (!u || !p) return null;

    const allPermissions: AdminPermissions = {
      schedule: true,
      stages: true,
      customization: true,
      teams: true,
      players: true,
      branding: true,
    };

    const envUser = (import.meta.env.VITE_ADMIN_USERNAME as string | undefined) || 'kirlos';
    const envPass = (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined) || 'ADMIN43';
    const matchesOwner = u === envUser.trim().toLowerCase() && p === envPass.trim();
    const matchesPrimaryConfig =
      u === cfg.adminUsername.trim().toLowerCase() &&
      (await verifyPassword(p, cfg.adminPassword));

    if (matchesOwner || matchesPrimaryConfig) {
      // Auto-upgrade legacy plaintext primary admin password to PBKDF2 hash
      if (matchesPrimaryConfig && !isHashedPassword(cfg.adminPassword)) {
        const hashed = await hashPassword(p);
        this.saveConfig({ ...cfg, adminPassword: hashed });
      }
      return {
        isPrimary: true,
        adminId: 'primary-owner',
        displayName: cfg.adminUsername || envUser,
        username: u,
        permissions: allPermissions,
      };
    }

    for (const sub of cfg.subAdmins) {
      if (sub.active && sub.username.trim().toLowerCase() === u) {
        const ok = await verifyPassword(p, sub.password);
        if (ok) {
          if (!isHashedPassword(sub.password)) {
            const hashed = await hashPassword(p);
            this.updateSubAdmin(sub.id, { password: hashed });
          }
          return {
            isPrimary: false,
            adminId: sub.id,
            displayName: sub.displayName,
            username: sub.username,
            permissions: sub.permissions,
          };
        }
      }
    }

    for (const usr of this.getAllUsers()) {
      if (
        usr.role === 'admin' &&
        usr.approvalStatus !== 'rejected' &&
        (usr.playerCode.trim().toLowerCase() === u || usr.name.trim().toLowerCase() === u)
      ) {
        const ok = await verifyPassword(p, usr.password);
        if (ok) {
          if (!isHashedPassword(usr.password)) {
            const hashed = await hashPassword(p);
            this.updateUser({ ...usr, password: hashed });
          }
          return {
            isPrimary: false,
            adminId: usr.id,
            displayName: usr.name,
            username: usr.playerCode,
            permissions: {
              schedule: false,
              stages: true,
              customization: false,
              teams: true,
              players: true,
              branding: false,
            },
          };
        }
      }
    }

    return null;
  },
  async updatePrimaryAdminCredentials(
    username: string,
    newPlainPassword?: string
  ): Promise<AppConfig> {
    const cfg = this.getConfig();
    const nextUsername = username.trim() || cfg.adminUsername;
    const nextPassword =
      newPlainPassword && newPlainPassword.trim().length >= 4
        ? await hashPassword(newPlainPassword.trim())
        : cfg.adminPassword;
    return this.saveConfig({
      ...cfg,
      adminUsername: nextUsername,
      adminPassword: nextPassword,
    });
  },
  syncSubAdminToUsersTable(sub: SubAdminAccount): void {
    if (!isSupabaseConfigured || !supabase) return;
    const targetId = sub.linkedUserId || sub.id;
    const existing = this.getAllUsers().find((u) => u.id === targetId);
    const baseAbilities = existing?.warriorAbilities || {
      shieldOfFaith: 1,
      swordOfSpirit: 1,
      beltOfTruth: 1,
      helmetOfSalvation: 1,
    };
    const dbRow = {
      id: targetId,
      player_code: existing?.playerCode || this.generatePlayerCode(this.getAllUsers()),
      name: sub.displayName.trim(),
      whatsapp: existing?.whatsapp || '0000000000',
      email: existing?.email || '',
      password: sub.password.trim(),
      role: 'admin',
      approval_status: sub.active ? 'approved' : 'rejected',
      team_id: existing?.teamId || null,
      warrior_abilities: {
        ...baseAbilities,
        __subAdmin: true,
        __subId: sub.id,
        __subLinked: Boolean(sub.linkedUserId),
        __subUsername: sub.username.trim(),
        __subActive: sub.active,
        __subPerms: sub.permissions,
        __subEncPass: sub.encryptedPassword || '',
      },
    };
    void supabase
      .from('users')
      .upsert(dbRow)
      .then(({ error }) => {
        if (error) {
          console.warn('Co-Admin Supabase users sync warning:', error.message);
        }
      });
  },
  saveConfig(cfg: AppConfig): AppConfig {
    safeWrite(KEYS.CONFIG, cfg);
    if (isSupabaseConfigured && supabase) {
      const basePayload = {
        id: 'default',
        marathon_start_date: cfg.marathonStartDate,
        admin_username: cfg.adminUsername,
        admin_password: cfg.adminPassword,
        custom_logo_url: cfg.customLogoUrl,
        custom_bg_url: cfg.customBgUrl,
        unlock_all_override: cfg.unlockAllOverride,
        rank_names: cfg.ranks,
        stat_names: cfg.tasks ? { ...cfg.statLabels, __tasks: cfg.tasks } : cfg.statLabels,
      };
      void supabase
        .from('app_config')
        .upsert({ ...basePayload, sub_admins: cfg.subAdmins })
        .then(({ error }) => {
          if (error) {
            execBg('app_config_fallback', supabase!.from('app_config').upsert(basePayload));
          }
        });
    }
    return cfg;
  },
  async addOrPromoteSubAdmin(payload: {
    linkedUserId?: string;
    displayName: string;
    username: string;
    password: string;
    permissions: AdminPermissions;
  }): Promise<{ config: AppConfig; created?: SubAdminAccount; error?: string }> {
    const cfg = this.getConfig();
    const uname = payload.username.trim().toLowerCase();
    const existingLinked = payload.linkedUserId
      ? this.getAllUsers().find((u) => u.id === payload.linkedUserId)
      : undefined;

    const rawPass = payload.password.trim();
    if (!uname || !payload.displayName.trim() || (!existingLinked && rawPass.length < 4)) {
      return { config: cfg, error: 'INVALID_FIELDS' };
    }
    if (rawPass.length > 0 && rawPass.length < 4) {
      return { config: cfg, error: 'INVALID_FIELDS' };
    }
    if (
      uname === cfg.adminUsername.trim().toLowerCase() ||
      cfg.subAdmins.some((s) => s.username.trim().toLowerCase() === uname)
    ) {
      return { config: cfg, error: 'USERNAME_TAKEN' };
    }

    const hashedPassword =
      rawPass.length >= 4
        ? await hashPassword(rawPass)
        : existingLinked!.password;
    const encryptedPassword =
      rawPass.length >= 4 ? await encryptForPrimaryAdmin(rawPass) : undefined;

    const newSub: SubAdminAccount = {
      id: `subadmin-${Date.now()}`,
      linkedUserId: payload.linkedUserId || undefined,
      displayName: payload.displayName.trim(),
      username: payload.username.trim(),
      password: hashedPassword,
      encryptedPassword,
      active: true,
      permissions: payload.permissions,
      createdAt: new Date().toISOString(),
    };
    if (payload.linkedUserId) {
      this.adminAdjustUser(payload.linkedUserId, { role: 'admin', approvalStatus: 'approved' });
    }
    this.syncSubAdminToUsersTable(newSub);
    const updated = this.saveConfig({
      ...cfg,
      subAdmins: [newSub, ...cfg.subAdmins],
    });
    return { config: updated, created: newSub };
  },
  updateSubAdmin(subId: string, patch: Partial<SubAdminAccount>): AppConfig {
    const cfg = this.getConfig();
    const nextSubs = cfg.subAdmins.map((s) => (s.id === subId ? { ...s, ...patch } : s));
    const updatedSub = nextSubs.find((s) => s.id === subId);
    if (updatedSub) this.syncSubAdminToUsersTable(updatedSub);
    return this.saveConfig({ ...cfg, subAdmins: nextSubs });
  },
  async updateSubAdminPassword(subId: string, newPlainPassword: string): Promise<AppConfig> {
    const clean = newPlainPassword.trim();
    if (clean.length < 4) return this.getConfig();
    const [hashed, enc] = await Promise.all([
      hashPassword(clean),
      encryptForPrimaryAdmin(clean),
    ]);
    return this.updateSubAdmin(subId, { password: hashed, encryptedPassword: enc });
  },
  removeSubAdmin(subId: string): AppConfig {
    const cfg = this.getConfig();
    const target = cfg.subAdmins.find((s) => s.id === subId);
    if (target?.linkedUserId) {
      const linked = this.getAllUsers().find((u) => u.id === target.linkedUserId);
      if (linked) {
        this.updateUser({ ...linked, role: 'player' });
      } else {
        this.adminAdjustUser(target.linkedUserId, { role: 'player' });
      }
    } else if (target && isSupabaseConfigured && supabase) {
      execBg('delete_subadmin', supabase.from('users').delete().eq('id', target.id));
    }
    return this.saveConfig({
      ...cfg,
      subAdmins: cfg.subAdmins.filter((s) => s.id !== subId),
    });
  },

  // Asset Upload (Supabase Storage or local DataURL fallback)
  async uploadAssetFile(file: File, folder: string): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const path = `${folder}/${Date.now()}-${file.name.replace(/\s+/g, '_')}`;
      const { error } = await supabase.storage.from('marathon-assets').upload(path, file, {
        upsert: true,
      });
      if (!error) {
        const { data } = supabase.storage.from('marathon-assets').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('File read failed'));
      reader.readAsDataURL(file);
    });
  },

  // Stages
  getStages(): Stage[] {
    const stored = safeRead<Stage[] | null>(KEYS.STAGES, null);
    if (!stored) {
      safeWrite(KEYS.STAGES, INITIAL_STAGES);
      return INITIAL_STAGES;
    }
    return [...stored].sort((a, b) => a.dayNumber - b.dayNumber);
  },
  addStage(newStage: Omit<Stage, 'id'> & { id?: number }): Stage[] {
    const current = this.getStages();
    const maxId = current.reduce((m, s) => Math.max(m, s.id), 0);
    const id = newStage.id || maxId + 1;
    const stageToAdd: Stage = { ...newStage, id };
    const updated = [...current, stageToAdd].sort((a, b) => a.dayNumber - b.dayNumber);
    this.saveStages(updated);
    return updated;
  },
  deleteStage(stageId: number): Stage[] {
    const updated = this.getStages().filter((s) => s.id !== stageId);
    safeWrite(KEYS.STAGES, updated);
    if (isSupabaseConfigured && supabase) {
      execBg('delete_stage', supabase.from('stages').delete().eq('id', stageId));
    }
    return updated;
  },
  saveStages(stages: Stage[]): Stage[] {
    safeWrite(KEYS.STAGES, stages);
    if (isSupabaseConfigured && supabase && stages.length > 0) {
      execBg(
        'save_stages',
        supabase.from('stages').upsert(
          stages.map((s) => ({
            id: s.id,
            day_number: s.dayNumber,
            visibility_mode: s.visibilityMode,
            is_boss: s.isBoss,
            boss_title_ar: s.bossTitleAr,
            boss_title_en: s.bossTitleEn,
            title_ar: s.titleAr,
            title_en: s.titleEn,
            theme_ar: s.themeAr,
            theme_en: s.themeEn,
            story_ar: s.storyAr,
            story_en: s.storyEn,
            reading: s.reading,
            questions: s.questions,
            witness: s.witness,
            reading_points: s.readingPoints,
            reading_talents: s.readingTalents,
            base_points: s.basePoints,
            base_talents: s.baseTalents,
          }))
        )
      );
    }
    return stages;
  },
  updateStage(updated: Stage): Stage[] {
    const list = this.getStages().map((s) => (s.id === updated.id ? updated : s));
    safeWrite(KEYS.STAGES, list);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'update_stage',
        supabase.from('stages').upsert({
          id: updated.id,
          day_number: updated.dayNumber,
          visibility_mode: updated.visibilityMode,
          is_boss: updated.isBoss,
          boss_title_ar: updated.bossTitleAr,
          boss_title_en: updated.bossTitleEn,
          title_ar: updated.titleAr,
          title_en: updated.titleEn,
          theme_ar: updated.themeAr,
          theme_en: updated.themeEn,
          story_ar: updated.storyAr,
          story_en: updated.storyEn,
          reading: updated.reading,
          questions: updated.questions,
          witness: updated.witness,
          reading_points: updated.readingPoints,
          reading_talents: updated.readingTalents,
          base_points: updated.basePoints,
          base_talents: updated.baseTalents,
        })
      );
    }
    return list;
  },
  setStageVisibility(stageId: number, mode: StageVisibilityMode): Stage[] {
    const list = this.getStages().map((s) =>
      s.id === stageId ? { ...s, visibilityMode: mode } : s
    );
    return this.saveStages(list);
  },
  openAllPassedDays(startDateStr: string): Stage[] {
    const list = this.getStages().map((s) =>
      isStageDateReached(startDateStr, s.id) ? { ...s, visibilityMode: 'open' as const } : s
    );
    return this.saveStages(list);
  },
  unlockAll43Stages(): Stage[] {
    const list = this.getStages().map((s) => ({ ...s, visibilityMode: 'open' as const }));
    const cfg = this.getConfig();
    this.saveConfig({ ...cfg, unlockAllOverride: true });
    return this.saveStages(list);
  },
  getStageById(id: number): Stage | undefined {
    return this.getStages().find((s) => s.id === id);
  },

  // Teams
  getTeams(): Team[] {
    const stored = safeRead<Team[] | null>(KEYS.TEAMS, null);
    if (!stored) {
      safeWrite(KEYS.TEAMS, TEAMS);
      return TEAMS;
    }
    return stored;
  },
  saveTeams(teams: Team[]): Team[] {
    safeWrite(KEYS.TEAMS, teams);
    return teams;
  },
  createTeam(team: Omit<Team, 'id'>): Team[] {
    const next: Team = { ...team, id: `team-${Date.now()}` };
    const updated = [...this.getTeams(), next];
    this.saveTeams(updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'create_team',
        supabase.from('teams').upsert({
          id: next.id,
          name_ar: next.nameAr,
          name_en: next.nameEn,
          motto_ar: next.mottoAr,
          motto_en: next.mottoEn,
          emblem_color: next.emblemColor,
          logo_url: next.logoUrl,
        })
      );
    }
    return updated;
  },
  deleteTeam(teamId: string): Team[] {
    const updated = this.getTeams().filter((t) => t.id !== teamId);
    this.saveTeams(updated);
    if (isSupabaseConfigured && supabase) {
      execBg('delete_team', supabase.from('teams').delete().eq('id', teamId));
    }
    return updated;
  },

  // Store & Coupons
  getStoreItems(): StoreItem[] {
    const stored = safeRead<StoreItem[] | null>(KEYS.STORE, null);
    if (!stored) {
      safeWrite(KEYS.STORE, STORE_ITEMS);
      return STORE_ITEMS;
    }
    return stored;
  },
  saveStoreItems(items: StoreItem[]): StoreItem[] {
    safeWrite(KEYS.STORE, items);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'save_store_items',
        supabase.from('store_items').upsert(
          items.map((it) => ({
            id: it.id,
            inventory_key: it.inventoryKey,
            category: it.category,
            name_ar: it.nameAr,
            name_en: it.nameEn,
            desc_ar: it.descAr,
            desc_en: it.descEn,
            cost_talents: it.costTalents,
            icon_name: it.iconName,
          }))
        )
      );
    }
    return items;
  },
  getTasks(): TaskItem[] {
    const cfg = this.getConfig();
    return Array.isArray(cfg.tasks) ? cfg.tasks : TASKS;
  },
  saveTasks(tasks: TaskItem[]): TaskItem[] {
    const cfg = this.getConfig();
    this.saveConfig({ ...cfg, tasks });
    return tasks;
  },
  getCoupons(): CouponCode[] {
    const stored = safeRead<CouponCode[] | null>(KEYS.COUPONS, null);
    if (!stored) {
      safeWrite(KEYS.COUPONS, COUPONS);
      return COUPONS;
    }
    return stored;
  },
  addCoupon(coupon: CouponCode): CouponCode[] {
    const list = this.getCoupons();
    const updated = [coupon, ...list.filter((c) => c.code !== coupon.code)];
    safeWrite(KEYS.COUPONS, updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'add_coupon',
        supabase.from('coupons').upsert({
          code: coupon.code,
          talents_bonus: coupon.talentsBonus,
          points_bonus: coupon.pointsBonus,
          label_ar: coupon.labelAr,
          label_en: coupon.labelEn,
          active: coupon.active,
        })
      );
    }
    return updated;
  },

  // Users & Auth
  getAllUsers(): User[] {
    const users = safeRead<User[] | null>(KEYS.USERS, null);
    if (!users) {
      safeWrite(KEYS.USERS, []);
      return [];
    }
    return users;
  },
  saveAllUsers(users: User[]): void {
    safeWrite(KEYS.USERS, users);
  },
  getCurrentUser(): User | null {
    const id = localStorage.getItem(KEYS.CURRENT_USER_ID);
    if (!id) return null;
    return this.getAllUsers().find((u) => u.id === id) || null;
  },
  setCurrentUserId(userId: string | null): void {
    if (userId) {
      localStorage.setItem(KEYS.CURRENT_USER_ID, userId);
    } else {
      localStorage.removeItem(KEYS.CURRENT_USER_ID);
    }
  },
  async upsertUserToSupabase(updated: User): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const payload = {
      id: updated.id,
      player_code: updated.playerCode,
      name: updated.name,
      whatsapp: updated.whatsapp,
      email: updated.email,
      password: updated.password,
      role: updated.role,
      approval_status: updated.approvalStatus,
      team_id: updated.teamId || null,
      points: updated.points,
      talents: updated.talents,
      current_stage: updated.currentStage,
      daily_streak: updated.dailyStreak,
      answer_streak: updated.answerStreak,
      last_completed_date: updated.lastCompletedDate,
      warrior_abilities: updated.warriorAbilities,
      warrior_stats: updated.warriorStats,
      unlocked_witnesses: updated.unlockedWitnesses,
      completed_stages: updated.completedStages,
      claimed_readings: updated.claimedReadings,
      claimed_tasks: updated.claimedTasks,
      redeemed_coupons: updated.redeemedCoupons,
      inventory: updated.inventory,
      favorites: updated.favorites,
      finisher_rank: updated.finisherRank,
      onboarding_seen: updated.onboardingSeen,
    };
    const { error } = await supabase.from('users').upsert(payload);
    if (error && payload.team_id !== null) {
      // Fallback if team_id references a removed team
      await supabase.from('users').upsert({ ...payload, team_id: null });
    }
  },
  updateUser(updated: User): User {
    const users = this.getAllUsers();
    const idx = users.findIndex((u) => u.id === updated.id);
    if (idx >= 0) {
      users[idx] = updated;
    } else {
      users.push(updated);
    }
    this.saveAllUsers(users);
    void this.upsertUserToSupabase(updated);
    return updated;
  },

  // Unique 6-character Player Code (e.g., K7M2OX)
  generatePlayerCode(existingUsers: User[]): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const existingCodes = new Set(existingUsers.map((u) => u.playerCode.toUpperCase()));
    let code = '';
    do {
      code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join(
        ''
      );
    } while (existingCodes.has(code));
    return code;
  },

  async signUp(payload: {
    name: string;
    whatsapp: string;
    email: string;
    password: string;
    teamId: string;
  }): Promise<{ user?: User; error?: string }> {
    const users = this.getAllUsers();
    const trimmedName = payload.name.trim();
    const trimmedWa = payload.whatsapp.trim();
    if (!trimmedName || !trimmedWa || payload.password.trim().length < 4) {
      return { error: 'INVALID_FIELDS' };
    }
    const duplicate = users.find(
      (u) => u.whatsapp === trimmedWa && u.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicate) {
      return { error: 'ALREADY_EXISTS' };
    }

    const hashedPassword = await hashPassword(payload.password);
    const playerCode = this.generatePlayerCode(users);
    const newUser: User = {
      id: `user-${Date.now()}`,
      playerCode,
      name: trimmedName,
      whatsapp: trimmedWa,
      email: payload.email.trim(),
      password: hashedPassword,
      role: 'player',
      approvalStatus: 'pending',
      teamId: payload.teamId || this.getTeams()[0]?.id || '',
      points: 50,
      talents: 20,
      currentStage: 1,
      dailyStreak: 0,
      answerStreak: 0,
      lastCompletedDate: null,
      warriorAbilities: {
        shieldOfFaith: 1,
        swordOfSpirit: 1,
        beltOfTruth: 1,
        helmetOfSalvation: 1,
      },
      warriorStats: {
        knowledge: 25,
        speed: 25,
        wisdom: 25,
        consistency: 25,
      },
      unlockedWitnesses: [],
      completedStages: {},
      claimedReadings: [],
      claimedTasks: [],
      redeemedCoupons: [],
      inventory: {
        shieldOfFaithItem: 0,
        helmetOfSalvationItem: 0,
        streakProtector: 0,
        timeFreeze: 1,
        hintScroll: 1,
        talentBooster: 0,
      },
      favorites: [],
      finisherRank: null,
      onboardingSeen: false,
      createdAt: new Date().toISOString(),
    };

    const updatedUsers = [...users, newUser];
    this.saveAllUsers(updatedUsers);
    await this.upsertUserToSupabase(newUser);
    this.setCurrentUserId(newUser.id);
    return { user: newUser };
  },

  async loginWithCredentialsAsync(name: string, whatsapp: string, password: string): Promise<User | null> {
    const matchUser = async (list: User[]): Promise<User | null> => {
      const candidate = list.find(
        (u) =>
          u.name.trim().toLowerCase() === name.trim().toLowerCase() &&
          u.whatsapp.trim() === whatsapp.trim()
      );
      if (!candidate) return null;
      const ok = await verifyPassword(password, candidate.password);
      if (!ok) return null;
      if (!isHashedPassword(candidate.password)) {
        const upgraded = this.updateUser({
          ...candidate,
          password: await hashPassword(password),
        });
        this.setCurrentUserId(upgraded.id);
        return upgraded;
      }
      this.setCurrentUserId(candidate.id);
      return candidate;
    };

    const localFound = await matchUser(this.getAllUsers());
    if (localFound) return localFound;
    await this.hydrateFromSupabase();
    return matchUser(this.getAllUsers());
  },

  loginWithPlayerCode(playerCode: string): User | null {
    const users = this.getAllUsers();
    const normalized = playerCode.trim().toUpperCase();
    const found = users.find((u) => u.playerCode.toUpperCase() === normalized);
    if (found) {
      this.setCurrentUserId(found.id);
      return found;
    }
    return null;
  },

  async loginWithPlayerCodeAsync(playerCode: string): Promise<User | null> {
    const localFound = this.loginWithPlayerCode(playerCode);
    if (localFound) return localFound;
    await this.hydrateFromSupabase();
    return this.loginWithPlayerCode(playerCode);
  },

  logout(): void {
    this.setCurrentUserId(null);
  },

  // Leaderboard
  getLeaderboard(): LeaderboardEntry[] {
    const users = this.getAllUsers().filter((u) => !u.id.startsWith('subadmin-'));
    const userEntries: LeaderboardEntry[] = users.map((u) => ({
      id: u.id,
      name: u.name,
      playerCode: u.playerCode,
      teamId: u.teamId,
      points: u.points,
      talents: u.talents,
      completedCount: Object.keys(u.completedStages).length,
      dailyStreak: u.dailyStreak,
      finisherRank: u.finisherRank,
    }));
    return [...INITIAL_LEADERBOARD, ...userEntries].sort((a, b) => b.points - a.points);
  },

  getTeamLeaderboard(): Array<{
    team: Team;
    totalPoints: number;
    memberCount: number;
    avgCompleted: number;
  }> {
    const entries = this.getLeaderboard();
    return this.getTeams()
      .map((team) => {
        const members = entries.filter((e) => e.teamId === team.id);
        const totalPoints = members.reduce((sum, m) => sum + m.points, 0);
        const avgCompleted = members.length
          ? Math.round(members.reduce((sum, m) => sum + m.completedCount, 0) / members.length)
          : 0;
        return { team, totalPoints, memberCount: members.length, avgCompleted };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints);
  },

  // Gameplay Actions
  claimReading(user: User, stageId: number): User {
    if (user.claimedReadings.includes(stageId)) return user;
    const stage = this.getStageById(stageId);
    const rPts = stage?.readingPoints ?? 35;
    const rTal = stage?.readingTalents ?? 5;

    const updated: User = {
      ...user,
      points: user.points + rPts,
      talents: user.talents + rTal,
      claimedReadings: [...user.claimedReadings, stageId],
      warriorStats: {
        ...user.warriorStats,
        wisdom: Math.min(100, user.warriorStats.wisdom + 3),
      },
    };
    return this.updateUser(updated);
  },

  toggleFavoriteVerse(user: User, verse: Omit<FavoriteVerse, 'id' | 'savedAt'>): User {
    const exists = user.favorites.find(
      (f) => f.stageId === verse.stageId && f.verseNumber === verse.verseNumber
    );
    const updatedFavs = exists
      ? user.favorites.filter((f) => f.id !== exists.id)
      : [
        {
          ...verse,
          id: `fav-${verse.stageId}-${verse.verseNumber}-${Date.now()}`,
          savedAt: new Date().toISOString(),
        },
        ...user.favorites,
      ];
    return this.updateUser({ ...user, favorites: updatedFavs });
  },

  completeStage(
    user: User,
    payload: {
      stageId: number;
      correctCount: number;
      totalQuestions: number;
      rawPoints: number;
      avgSpeedRatio: number; // 0..1
      newAnswerStreak: number;
      usedTalentBooster: boolean;
    }
  ): {
    updatedUser: User;
    pointsAwarded: number;
    talentsAwarded: number;
    witnessJustUnlocked: boolean;
    percentage: number;
  } {
    const stage = this.getStageById(payload.stageId)!;
    const percentage = Math.round((payload.correctCount / payload.totalQuestions) * 100);
    const todayStr = getTodayLocalStr();

    let nextDailyStreak = user.dailyStreak;
    const updatedInventory = { ...user.inventory };

    if (user.lastCompletedDate !== todayStr) {
      if (!user.lastCompletedDate) {
        nextDailyStreak = 1;
      } else {
        const diffDays = Math.round(
          (new Date(todayStr).getTime() - new Date(user.lastCompletedDate).getTime()) / 86400000
        );
        if (diffDays <= 1) {
          nextDailyStreak = user.dailyStreak + 1;
        } else if (updatedInventory.streakProtector > 0) {
          updatedInventory.streakProtector -= 1;
          nextDailyStreak = user.dailyStreak + 1;
        } else {
          nextDailyStreak = 1;
        }
      }
    }

    const dailyBonusPct = Math.min(nextDailyStreak * 5, 40);
    const totalPointsAwarded = Math.round(payload.rawPoints * (1 + dailyBonusPct / 100));

    let talentsAwarded = Math.round(stage.baseTalents * Math.max(0.4, percentage / 100));
    if (payload.usedTalentBooster) {
      talentsAwarded = Math.round(talentsAwarded * 1.5);
      if (updatedInventory.talentBooster > 0) {
        updatedInventory.talentBooster -= 1;
      }
    }

    let witnessJustUnlocked = false;
    const nextWitnesses = [...user.unlockedWitnesses];
    if (percentage >= 80 && !nextWitnesses.includes(payload.stageId)) {
      nextWitnesses.push(payload.stageId);
      witnessJustUnlocked = true;
    }

    const prevCompletion = user.completedStages[payload.stageId];
    const nextCompletedStages = {
      ...user.completedStages,
      [payload.stageId]: {
        stageId: payload.stageId,
        score: Math.max(prevCompletion?.score || 0, payload.correctCount),
        maxScore: payload.totalQuestions,
        percentage: Math.max(prevCompletion?.percentage || 0, percentage),
        pointsEarned: totalPointsAwarded,
        talentsEarned: talentsAwarded,
        completedAt: new Date().toISOString(),
      },
    };

    const nextStage = Math.min(43, Math.max(user.currentStage, payload.stageId + 1));

    // Update 4-axis Warrior Radar Stats
    const nextStats = {
      knowledge: Math.min(100, Math.round(user.warriorStats.knowledge * 0.7 + percentage * 0.35)),
      speed: Math.min(
        100,
        Math.round(user.warriorStats.speed * 0.7 + payload.avgSpeedRatio * 100 * 0.35)
      ),
      wisdom: Math.min(100, user.warriorStats.wisdom + (percentage >= 80 ? 4 : 2)),
      consistency: Math.min(100, 20 + nextDailyStreak * 10),
    };

    let finisherRank = user.finisherRank;
    if (Object.keys(nextCompletedStages).length >= 43 && !finisherRank) {
      const currentFinishers = safeRead<number>(KEYS.FINISHER_COUNT, 2);
      const assignedRank = currentFinishers + 1;
      safeWrite(KEYS.FINISHER_COUNT, assignedRank);
      finisherRank = assignedRank;
    }

    const updatedUser = this.updateUser({
      ...user,
      points: user.points + totalPointsAwarded,
      talents: user.talents + talentsAwarded,
      currentStage: nextStage,
      dailyStreak: nextDailyStreak,
      answerStreak: payload.newAnswerStreak,
      lastCompletedDate: todayStr,
      warriorStats: nextStats,
      inventory: updatedInventory,
      unlockedWitnesses: nextWitnesses,
      completedStages: nextCompletedStages,
      finisherRank,
    });

    return {
      updatedUser,
      pointsAwarded: totalPointsAwarded,
      talentsAwarded,
      witnessJustUnlocked,
      percentage,
    };
  },

  consumeInventoryItem(user: User, key: InventoryItemKey): User {
    if ((user.inventory[key] || 0) <= 0) return user;
    return this.updateUser({
      ...user,
      inventory: {
        ...user.inventory,
        [key]: user.inventory[key] - 1,
      },
    });
  },

  // Boss 3 Treasure Chests (wager points, Helmet turns Darkness -> Empty, Steal Arena + Shield of Faith)
  playTreasureChest(
    user: User,
    wagerPoints: number,
    chosenOutcome: ChestOutcomeType,
    stealArenaActive: boolean
  ): { updatedUser: User; result: ChestResult } {
    const safeWager = Math.max(20, Math.min(wagerPoints, Math.max(20, user.points)));
    let effectiveOutcome = chosenOutcome;
    let helmetUsed = false;
    let stealBlocked = false;
    let stolenAmount = 0;

    const nextInventory = { ...user.inventory };

    if (effectiveOutcome === 'darkness' && (nextInventory.helmetOfSalvationItem || 0) > 0) {
      nextInventory.helmetOfSalvationItem -= 1;
      effectiveOutcome = 'empty';
      helmetUsed = true;
    }

    let netPointsChange = 0;
    let netTalentsChange = 0;

    if (effectiveOutcome === 'light') {
      netPointsChange = safeWager; // 2x total return -> +safeWager net
      netTalentsChange = stealArenaActive ? 25 : 15;
    } else if (effectiveOutcome === 'empty') {
      netPointsChange = 0;
    } else {
      netPointsChange = -Math.ceil(safeWager * 0.5);
    }

    // Steal Arena event (50% chance rival attempts a steal)
    if (stealArenaActive) {
      const rivalStrikes = Math.random() < 0.65;
      if (rivalStrikes) {
        if ((nextInventory.shieldOfFaithItem || 0) > 0) {
          nextInventory.shieldOfFaithItem -= 1;
          stealBlocked = true;
        } else {
          stolenAmount = 40;
          netPointsChange -= stolenAmount;
        }
      }
    }

    const updatedUser = this.updateUser({
      ...user,
      points: Math.max(0, user.points + netPointsChange),
      talents: user.talents + netTalentsChange,
      inventory: nextInventory,
    });

    return {
      updatedUser,
      result: {
        outcome: effectiveOutcome,
        wager: safeWager,
        netPointsChange,
        netTalentsChange,
        shieldUsed: helmetUsed,
        stealBlocked,
        stolenAmount,
      },
    };
  },

  buyStoreItem(user: User, item: StoreItem): { user?: User; error?: string } {
    if (user.talents < item.costTalents) {
      return { error: 'INSUFFICIENT_TALENTS' };
    }
    if (!item.inventoryKey) return { error: 'INVALID_ITEM' };

    const updatedUser = this.updateUser({
      ...user,
      talents: user.talents - item.costTalents,
      inventory: {
        ...user.inventory,
        [item.inventoryKey]: (user.inventory[item.inventoryKey] || 0) + 1,
      },
    });
    return { user: updatedUser };
  },

  redeemCoupon(
    user: User,
    rawCode: string
  ): { user?: User; coupon?: CouponCode; error?: string } {
    const code = rawCode.trim().toUpperCase();
    const coupon = this.getCoupons().find((c) => c.code.toUpperCase() === code && c.active);
    if (!coupon) return { error: 'INVALID_COUPON' };
    if (user.redeemedCoupons.includes(coupon.code)) return { error: 'ALREADY_REDEEMED' };

    const updatedUser = this.updateUser({
      ...user,
      talents: user.talents + coupon.talentsBonus,
      points: user.points + coupon.pointsBonus,
      redeemedCoupons: [...user.redeemedCoupons, coupon.code],
    });
    return { user: updatedUser, coupon };
  },

  getTaskProgress(user: User, task: TaskItem): { current: number; completed: boolean } {
    let current = 0;
    switch (task.checkType) {
      case 'reading_count':
        current = user.claimedReadings.length;
        break;
      case 'stage_count':
        current = Object.keys(user.completedStages).length;
        break;
      case 'streak_days':
        current = user.dailyStreak;
        break;
      case 'witness_count':
        current = user.unlockedWitnesses.length;
        break;
      case 'favorite_count':
        current = user.favorites.length;
        break;
      case 'boss_count':
        current = Object.keys(user.completedStages).filter((id) => Number(id) % 5 === 0).length;
        break;
    }
    return {
      current: Math.min(current, task.targetCount),
      completed: current >= task.targetCount,
    };
  },

  claimTask(user: User, task: TaskItem): User {
    if (user.claimedTasks.includes(task.id)) return user;
    const prog = this.getTaskProgress(user, task);
    if (!prog.completed) return user;
    return this.updateUser({
      ...user,
      points: user.points + task.rewardPoints,
      talents: user.talents + task.rewardTalents,
      claimedTasks: [...user.claimedTasks, task.id],
    });
  },

  // Question Reports
  getReports(): QuestionReport[] {
    return safeRead<QuestionReport[]>(KEYS.REPORTS, INITIAL_REPORTS);
  },
  submitQuestionReport(payload: Omit<QuestionReport, 'id' | 'status' | 'createdAt'>): QuestionReport[] {
    const list = this.getReports();
    const next: QuestionReport = {
      ...payload,
      id: `rep-${Date.now()}`,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    const updated = [next, ...list];
    safeWrite(KEYS.REPORTS, updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'submit_question_report',
        supabase.from('question_reports').upsert({
          id: next.id,
          stage_id: next.stageId,
          question_id: next.questionId,
          question_text: next.questionText,
          user_id: next.userId,
          user_name: next.userName,
          player_code: next.playerCode,
          reason: next.reason,
          status: next.status,
        })
      );
    }
    return updated;
  },
  resolveReport(reportId: string): QuestionReport[] {
    const updated = this.getReports().map((r) =>
      r.id === reportId ? { ...r, status: 'resolved' as const } : r
    );
    safeWrite(KEYS.REPORTS, updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'resolve_report',
        supabase.from('question_reports').update({ status: 'resolved' }).eq('id', reportId)
      );
    }
    return updated;
  },

  // Admin Support Messages
  getMessages(): AdminMessage[] {
    const msgs = safeRead<AdminMessage[] | null>(KEYS.MESSAGES, null);
    if (!msgs) {
      safeWrite(KEYS.MESSAGES, INITIAL_MESSAGES);
      return INITIAL_MESSAGES;
    }
    return msgs;
  },
  sendMessageToAdmin(user: User, subject: string, body: string): AdminMessage[] {
    const list = this.getMessages();
    const next: AdminMessage = {
      id: `msg-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      playerCode: user.playerCode,
      subject: subject.trim(),
      body: body.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    const updated = [next, ...list];
    safeWrite(KEYS.MESSAGES, updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'send_admin_message',
        supabase.from('admin_messages').upsert({
          id: next.id,
          user_id: next.userId,
          user_name: next.userName,
          player_code: next.playerCode,
          subject: next.subject,
          body: next.body,
          status: next.status,
        })
      );
    }
    return updated;
  },
  replyToMessage(messageId: string, reply: string): AdminMessage[] {
    const updated = this.getMessages().map((m) =>
      m.id === messageId ? { ...m, reply, status: 'replied' as const } : m
    );
    safeWrite(KEYS.MESSAGES, updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'reply_admin_message',
        supabase
          .from('admin_messages')
          .update({ reply, status: 'replied' })
          .eq('id', messageId)
      );
    }
    return updated;
  },

  // Real-Time Team Chat
  getTeamMessages(teamId: string): TeamChatMessage[] {
    const all = safeRead<TeamChatMessage[] | null>(KEYS.TEAM_CHAT, null);
    const list = all || INITIAL_TEAM_MESSAGES;
    if (!all) safeWrite(KEYS.TEAM_CHAT, INITIAL_TEAM_MESSAGES);
    return list.filter((m) => m.teamId === teamId);
  },
  sendTeamMessage(user: User, teamId: string, text: string): TeamChatMessage[] {
    const all = safeRead<TeamChatMessage[]>(KEYS.TEAM_CHAT, INITIAL_TEAM_MESSAGES);
    const next: TeamChatMessage = {
      id: `tmsg-${Date.now()}`,
      teamId,
      userId: user.id,
      userName: user.name,
      playerCode: user.playerCode,
      role: user.role,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    const updated = [...all, next];
    safeWrite(KEYS.TEAM_CHAT, updated);
    if (isSupabaseConfigured && supabase) {
      execBg(
        'send_team_message',
        supabase.from('team_messages').insert({
          id: next.id,
          team_id: next.teamId,
          user_id: next.userId,
          user_name: next.userName,
          player_code: next.playerCode,
          role: next.role,
          text: next.text,
        })
      );
    }
    return updated.filter((m) => m.teamId === teamId);
  },
  subscribeToTeamChat(teamId: string, onNewMsg: (msg: TeamChatMessage) => void): () => void {
    if (!isSupabaseConfigured || !supabase) return () => { };
    const channel = supabase
      .channel(`team-chat-${teamId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'team_messages', filter: `team_id=eq.${teamId}` },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          onNewMsg({
            id: String(row.id),
            teamId: String(row.team_id),
            userId: String(row.user_id),
            userName: String(row.user_name),
            playerCode: String(row.player_code),
            role: (row.role as UserRole) || 'player',
            text: String(row.text),
            createdAt: String(row.created_at),
          });
        }
      )
      .subscribe();
    return () => {
      void supabase?.removeChannel(channel);
    };
  },

  // Admin player adjustments & approvals & deletions
  adminAdjustUser(
    userId: string,
    patch: {
      points?: number;
      talents?: number;
      role?: UserRole;
      teamId?: string;
      approvalStatus?: ApprovalStatus;
      unlockedWitnesses?: number[];
    }
  ): User[] {
    const users = this.getAllUsers().map((u) =>
      u.id === userId ? { ...u, ...patch } : u
    );
    this.saveAllUsers(users);
    if (isSupabaseConfigured && supabase) {
      const dbPatch: Record<string, unknown> = {};
      if (patch.points !== undefined) dbPatch.points = patch.points;
      if (patch.talents !== undefined) dbPatch.talents = patch.talents;
      if (patch.role !== undefined) dbPatch.role = patch.role;
      if (patch.teamId !== undefined) dbPatch.team_id = patch.teamId || null;
      if (patch.approvalStatus !== undefined) dbPatch.approval_status = patch.approvalStatus;
      if (patch.unlockedWitnesses !== undefined) {
        dbPatch.unlocked_witnesses = patch.unlockedWitnesses;
      }
      execBg('admin_adjust_user', supabase.from('users').update(dbPatch).eq('id', userId));
    }
    return users;
  },
  deleteUser(userId: string): User[] {
    const users = this.getAllUsers().filter((u) => u.id !== userId);
    this.saveAllUsers(users);
    if (localStorage.getItem(KEYS.CURRENT_USER_ID) === userId) {
      this.setCurrentUserId(null);
    }
    if (isSupabaseConfigured && supabase) {
      execBg('delete_user', supabase.from('users').delete().eq('id', userId));
    }
    return users;
  },
  saveSelectedFavoriteVerses(user: User, verses: Omit<FavoriteVerse, 'id' | 'savedAt'>[]): User {
    const existingKeys = new Set(user.favorites.map((f) => `${f.stageId}:${f.verseNumber}`));
    const toAdd: FavoriteVerse[] = verses
      .filter((v) => !existingKeys.has(`${v.stageId}:${v.verseNumber}`))
      .map((v) => ({
        ...v,
        id: `fav-${v.stageId}-${v.verseNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        savedAt: new Date().toISOString(),
      }));
    return this.updateUser({ ...user, favorites: [...toAdd, ...user.favorites] });
  },
};
