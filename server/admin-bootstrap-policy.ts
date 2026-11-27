const DEVELOPMENT_ADMIN_PHONE_FALLBACK = "99935673";

export function resolveAdminBootstrapPhone(
  configuredPhone: string | undefined,
  nodeEnvironment: string | undefined,
): string | undefined {
  const normalizedPhone = configuredPhone?.trim();
  if (normalizedPhone) return normalizedPhone;
  return nodeEnvironment === "development"
    ? DEVELOPMENT_ADMIN_PHONE_FALLBACK
    : undefined;
}

export function mayProvisionExistingAdmin(
  account: { isAdmin: boolean; isSuperAdmin: boolean },
): boolean {
  return account.isAdmin || account.isSuperAdmin;
}
