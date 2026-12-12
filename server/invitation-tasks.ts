export const INVITATION_TASK_KEY_PREFIX = "invite_level1_";

const CFA_PER_PHP = 10;

export const INVITATION_TASK_CFA_REWARDS = [
  { taskKey: "invite_level1_3", requiredInvites: 3, rewardCfa: 500 },
  { taskKey: "invite_level1_5", requiredInvites: 5, rewardCfa: 1200 },
  { taskKey: "invite_level1_10", requiredInvites: 10, rewardCfa: 2500 },
  { taskKey: "invite_level1_30", requiredInvites: 30, rewardCfa: 6500 },
  { taskKey: "invite_level1_100", requiredInvites: 100, rewardCfa: 15000 },
];

export const INVITATION_TASK_DEFAULTS = INVITATION_TASK_CFA_REWARDS.map((tier, index) => ({
  taskKey: tier.taskKey,
  name: tier.taskKey,
  requiredInvites: tier.requiredInvites,
  reward: tier.rewardCfa / CFA_PER_PHP,
  description: `Invite ${tier.requiredInvites} people to invest`,
  sortOrder: 101 + index,
  isActive: true,
}));

export interface ReferralProductPurchase {
  userId: number;
  purchaseProductType: string | null;
  productType: string;
  purchasePrice: number | string | null;
  productPrice: number | string;
  isFree: boolean;
  assignedByAdmin: boolean;
}

export function countQualifiedDirectReferrals(
  referrals: Array<{ id: number; hasDeposited: boolean }>,
  approvedDepositUserIds: number[],
  productPurchases: ReferralProductPurchase[],
): number {
  const depositedIds = new Set([
    ...referrals.filter(referral => referral.hasDeposited).map(referral => referral.id),
    ...approvedDepositUserIds,
  ]);
  const purchasedIds = new Set(
    productPurchases
      .filter(purchase => {
        const productType = purchase.purchaseProductType ?? purchase.productType;
        const price = Number(purchase.purchasePrice ?? purchase.productPrice);
        return productType === "stable"
          && !purchase.isFree
          && !purchase.assignedByAdmin
          && Number.isFinite(price)
          && price > 0;
      })
      .map(purchase => purchase.userId),
  );

  return new Set(
    referrals
      .filter(referral => depositedIds.has(referral.id) && purchasedIds.has(referral.id))
      .map(referral => referral.id),
  ).size;
}
