interface RateWindow {
  startedAt: number;
  count: number;
}

const REGISTRATION_SUBMISSION_LIMIT = 10;
const REGISTRATION_SUBMISSION_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_SUBMISSION_LIMIT = 10;
const LOGIN_SUBMISSION_WINDOW_MS = 10 * 60 * 1000;

export class AuthSubmissionRateLimiter {
  private readonly registrationWindows = new Map<string, RateWindow>();
  private readonly loginWindows = new Map<string, RateWindow>();
  private readonly now: () => number;

  constructor(options: { now?: () => number } = {}) {
    this.now = options.now || Date.now;
  }

  recordRegistrationSubmission(clientKey: string) {
    return this.checkRate(
      this.registrationWindows,
      clientKey,
      REGISTRATION_SUBMISSION_LIMIT,
      REGISTRATION_SUBMISSION_WINDOW_MS,
    );
  }

  recordLoginSubmission(clientKey: string) {
    return this.checkRate(
      this.loginWindows,
      clientKey,
      LOGIN_SUBMISSION_LIMIT,
      LOGIN_SUBMISSION_WINDOW_MS,
    );
  }

  private checkRate(
    windows: Map<string, RateWindow>,
    key: string,
    limit: number,
    windowMs: number,
  ) {
    const now = this.now();
    for (const [windowKey, value] of Array.from(windows.entries())) {
      if (value.startedAt + windowMs <= now) windows.delete(windowKey);
    }

    const current = windows.get(key);
    if (!current || current.startedAt + windowMs <= now) {
      windows.set(key, { startedAt: now, count: 1 });
      return { allowed: true, retryAfterSeconds: 0 };
    }

    if (current.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((current.startedAt + windowMs - now) / 1000)),
      };
    }

    current.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export const authSubmissionRateLimiter = new AuthSubmissionRateLimiter();
