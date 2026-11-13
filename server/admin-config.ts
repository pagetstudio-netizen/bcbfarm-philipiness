export function getAdminPassword(
  env: Record<string, string | undefined>,
): string | undefined {
  return env.ADMIN_PASSWORD || env.ADMIN_PASSWORLD || undefined;
}
