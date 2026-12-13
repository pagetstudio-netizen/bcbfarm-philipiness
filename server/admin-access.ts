function normalizePath(path: string): string {
  const pathname = path.split("?")[0] || "/";
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

export const ADMIN_PIN_VERIFICATION_TTL_MS = 8 * 60 * 60 * 1000;

export function hasAdminPinVerification(
  user: { id: number; isAdminPasswordRequired: boolean | null | undefined },
  session: { adminPinVerifiedForUserId?: number; adminPinVerifiedAt?: number },
  now = Date.now(),
): boolean {
  if (user.isAdminPasswordRequired === false) return true;
  const verifiedAt = session.adminPinVerifiedAt;
  return session.adminPinVerifiedForUserId === user.id &&
    Number.isFinite(verifiedAt) &&
    (verifiedAt as number) <= now &&
    now - (verifiedAt as number) <= ADMIN_PIN_VERIFICATION_TTL_MS;
}

export function canNonSuperAdminAccessAdminRoute(method: string, path: string): boolean {
  const normalizedMethod = method.toUpperCase();
  const normalizedPath = normalizePath(path);

  const allowedRoutes: Array<[string, RegExp]> = [
    ["GET", /^\/api\/admin\/stats$/],
    ["PATCH", /^\/api\/admin\/tasks\/\d+$/],
    ["DELETE", /^\/api\/admin\/tasks\/\d+$/],
    ["GET", /^\/api\/admin\/deposits$/],
    ["GET", /^\/api\/admin\/deposits\/\d+\/claudepay\/support-info$/],
    ["POST", /^\/api\/admin\/deposits\/\d+\/(?:approve|reject|drimpay\/status|clapay\/status)$/],
    ["GET", /^\/api\/admin\/withdrawals$/],
    ["GET", /^\/api\/admin\/withdrawals\/\d+\/claudepay\/support-info$/],
    ["POST", /^\/api\/admin\/withdrawals\/\d+\/(?:approve|reject|inpay|drimpay(?:\/status)?|clapay(?:\/status)?|ppaypros(?:\/status)?)$/],
    ["GET", /^\/api\/admin\/withdrawal-proofs$/],
    ["POST", /^\/api\/admin\/withdrawal-proofs\/\d+\/(?:approve|reject)$/],
    ["GET", /^\/api\/admin\/users$/],
    ["GET", /^\/api\/admin\/users\/\d+\/(?:team|products|withdrawal-wallet)$/],
    ["PUT", /^\/api\/admin\/users\/\d+\/withdrawal-wallet$/],
    ["POST", /^\/api\/admin\/users\/\d+\/fortune-wheel-spins$/],
    ["POST", /^\/api\/admin\/users\/\d+\/(?:balance|password|toggle-ban|toggle-withdrawal|toggle-promoter|toggle-must-invite|assign-product|revoke-product|toggle-banker)$/],
    ["GET", /^\/api\/admin\/products\/all$/],
    ["POST", /^\/api\/admin\/products$/],
    ["POST", /^\/api\/admin\/products\/bulk-activity$/],
    ["PATCH", /^\/api\/admin\/products\/\d+$/],
    ["DELETE", /^\/api\/admin\/products\/\d+$/],
    ["GET", /^\/api\/admin\/payment-numbers(?:\/statistics)?$/],
    ["POST", /^\/api\/admin\/payment-numbers$/],
    ["PUT", /^\/api\/admin\/payment-numbers\/\d+$/],
    ["DELETE", /^\/api\/admin\/payment-numbers\/\d+$/],
    ["GET", /^\/api\/admin\/countries$/],
    ["POST", /^\/api\/admin\/countries$/],
    ["PUT", /^\/api\/admin\/countries\/\d+$/],
    ["DELETE", /^\/api\/admin\/countries\/\d+$/],
    ["GET", /^\/api\/admin\/gift-codes$/],
    ["POST", /^\/api\/admin\/gift-codes$/],
    ["DELETE", /^\/api\/admin\/gift-codes\/\d+$/],
    ["GET", /^\/api\/admin\/announcements$/],
    ["POST", /^\/api\/admin\/announcements$/],
    ["PUT", /^\/api\/admin\/announcements\/[a-zA-Z0-9-]+$/],
    ["DELETE", /^\/api\/admin\/announcements\/[a-zA-Z0-9-]+$/],
    ["GET", /^\/api\/admin\/blocked-ips$/],
    ["POST", /^\/api\/admin\/blocked-ips$/],
    ["DELETE", /^\/api\/admin\/blocked-ips\/[^/]+$/],
  ];

  return allowedRoutes.some(
    ([allowedMethod, pathPattern]) => normalizedMethod === allowedMethod && pathPattern.test(normalizedPath),
  );
}

export function canNonSuperAdminAccessBankerRoute(method: string, path: string): boolean {
  const normalizedMethod = method.toUpperCase();
  const normalizedPath = normalizePath(path);

  if (normalizedMethod === "GET" && normalizedPath === "/api/banker/withdrawals") {
    return true;
  }

  return normalizedMethod === "POST" &&
    /^\/api\/banker\/withdrawals\/\d+\/(?:approve|reject)$/.test(normalizedPath);
}

export function canAccessBankerRoute(
  user: { isAdmin: boolean; isSuperAdmin: boolean; isBanker: boolean },
  method: string,
  path: string,
): boolean {
  if (!user.isAdmin && !user.isBanker) return false;
  const normalizedMethod = method.toUpperCase();
  const normalizedPath = normalizePath(path);
  const isKnownBankerRoute =
    (normalizedMethod === "GET" && /^\/api\/banker\/(?:deposits|withdrawals|users)$/.test(normalizedPath)) ||
    (normalizedMethod === "POST" && /^\/api\/banker\/(?:deposits|withdrawals)\/\d+\/(?:approve|reject)$/.test(normalizedPath));
  if (!isKnownBankerRoute) return false;
  if (user.isSuperAdmin || user.isBanker) return true;
  return canNonSuperAdminAccessBankerRoute(method, path);
}
