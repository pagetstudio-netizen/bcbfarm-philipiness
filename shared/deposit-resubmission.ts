export const MAX_DEPOSIT_RESUBMISSION_DESCRIPTION_LENGTH = 350;
export const MAX_DEPOSIT_RESUBMISSION_IMAGE_LENGTH = 4_200_000;
export const MAX_DEPOSIT_RESUBMISSION_FILE_SIZE = 3_000_000;

export const RESUBMITTABLE_DEPOSIT_STATUSES = [
  "rejected",
  "failed",
  "cancelled",
  "canceled",
] as const;

export function canResubmitDeposit(status: string): boolean {
  return RESUBMITTABLE_DEPOSIT_STATUSES.includes(
    status.trim().toLowerCase() as (typeof RESUBMITTABLE_DEPOSIT_STATUSES)[number],
  );
}
