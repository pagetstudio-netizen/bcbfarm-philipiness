export function canAdminReapproveRejectedDeposit(
  actor: { isAdmin: boolean; isSuperAdmin: boolean; isBanned?: boolean } | null | undefined,
): boolean {
  return actor?.isAdmin === true && actor.isSuperAdmin === true && actor.isBanned !== true;
}
