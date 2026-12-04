import { StageVisibilityMode } from '../types/models';

export const DEFAULT_MARATHON_START_DATE = '2026-11-25';

export function getScheduledDateStr(startDateStr: string, stageNumber: number): string {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + (stageNumber - 1));
  return dt.toISOString().slice(0, 10);
}

export function getTodayLocalStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isStageDateReached(startDateStr: string, stageNumber: number): boolean {
  const scheduled = getScheduledDateStr(startDateStr, stageNumber);
  const today = getTodayLocalStr();
  return scheduled <= today;
}

export function isStageUnlockedBySchedule(params: {
  startDateStr: string;
  stageNumber: number;
  visibilityMode: StageVisibilityMode;
  unlockAllOverride: boolean;
  previewUnlockAll: boolean;
}): boolean {
  if (params.previewUnlockAll || params.unlockAllOverride) return true;
  if (params.visibilityMode === 'open') return true;
  if (params.visibilityMode === 'locked') return false;
  return isStageDateReached(params.startDateStr, params.stageNumber);
}

export function getCountdownToStage(startDateStr: string, stageNumber: number): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
} {
  const scheduled = getScheduledDateStr(startDateStr, stageNumber);
  const [y, m, d] = scheduled.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds, totalMs: diff };
}
