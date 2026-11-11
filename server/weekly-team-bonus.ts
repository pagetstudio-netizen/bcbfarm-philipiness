import { createHash } from "node:crypto";
import {
  isWeeklyTeamBonusDay,
  type WeeklyTeamBonusDay,
} from "@shared/weekly-team-bonus";

export { isWeeklyTeamBonusDay, type WeeklyTeamBonusDay } from "@shared/weekly-team-bonus";

export interface WeeklyTeamBonusRecipient {
  userId: number;
  fullName: string;
  investmentAmount: number;
  bonusAmount: number;
}

export interface WeeklyTeamBonusPurchase {
  sponsorId: number;
  sponsorName: string;
  purchasePrice: number;
}

export interface WeeklyTeamBonusSnapshot {
  periodStart: string;
  periodEnd: string;
  day: WeeklyTeamBonusDay;
  percent: number;
  recipients: WeeklyTeamBonusRecipient[];
  recipientCount: number;
  totalInvestment: number;
  totalBonus: number;
  snapshotHash: string;
}

export class WeeklyTeamBonusConflictError extends Error {
  readonly code = "TEAM_BONUS_CONFLICT";
}

export class WeeklyTeamBonusWrongDayError extends Error {
  readonly code = "TEAM_BONUS_WRONG_DAY";
}

export function calculateWeeklyTeamBonusAmount(investmentAmount: number, percent: number): number {
  if (!Number.isFinite(investmentAmount) || investmentAmount <= 0) return 0;
  if (!Number.isFinite(percent) || percent <= 0 || percent > 100) return 0;
  return Math.round(investmentAmount * percent) / 100;
}

export function createWeeklyTeamBonusSnapshot(input: {
  periodStart: Date;
  periodEnd: Date;
  day: WeeklyTeamBonusDay;
  percent: number;
  purchases: WeeklyTeamBonusPurchase[];
}): WeeklyTeamBonusSnapshot {
  const grouped = new Map<number, { fullName: string; investmentAmount: number }>();

  for (const purchase of input.purchases) {
    const purchasePrice = Number(purchase.purchasePrice);
    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) continue;
    const current = grouped.get(purchase.sponsorId) ?? {
      fullName: purchase.sponsorName,
      investmentAmount: 0,
    };
    current.investmentAmount += purchasePrice;
    grouped.set(purchase.sponsorId, current);
  }

  const recipients = Array.from(grouped.entries())
    .map(([userId, recipient]) => ({
      userId,
      fullName: recipient.fullName,
      investmentAmount: recipient.investmentAmount,
      bonusAmount: calculateWeeklyTeamBonusAmount(recipient.investmentAmount, input.percent),
    }))
    .filter((recipient) => recipient.bonusAmount > 0)
    .sort((a, b) => a.fullName.localeCompare(b.fullName) || a.userId - b.userId);

  const periodStart = input.periodStart.toISOString();
  const periodEnd = input.periodEnd.toISOString();
  const totalInvestment = recipients.reduce((total, recipient) => total + recipient.investmentAmount, 0);
  const totalBonus = Number(recipients.reduce((total, recipient) => total + recipient.bonusAmount, 0).toFixed(2));
  const snapshotHash = createHash("sha256")
    .update(JSON.stringify({
      periodStart,
      periodEnd,
      day: input.day,
      percent: input.percent,
      recipients: recipients.map(({ userId, investmentAmount, bonusAmount }) => [
        userId,
        investmentAmount,
        bonusAmount,
      ]),
    }))
    .digest("hex");

  return {
    periodStart,
    periodEnd,
    day: input.day,
    percent: input.percent,
    recipients,
    recipientCount: recipients.length,
    totalInvestment,
    totalBonus,
    snapshotHash,
  };
}
