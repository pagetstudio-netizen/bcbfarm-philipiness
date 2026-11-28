export const SESSION_IDLE_TIMEOUT_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_IDLE_TIMEOUT_SECONDS = SESSION_IDLE_TIMEOUT_MS / 1000;

export function getSessionPolicy(isProduction: boolean) {
  return {
    rolling: true,
    storeTtlSeconds: SESSION_IDLE_TIMEOUT_SECONDS,
    cookie: {
      secure: isProduction,
      httpOnly: true,
      maxAge: SESSION_IDLE_TIMEOUT_MS,
      sameSite: isProduction ? "none" as const : "lax" as const,
    },
  };
}
