/**
 * 회원 정책 규칙 — `docs/planning/specs/signup-login.md` 5장 도메인 규칙.
 */

/** 이메일 정규화 — 대소문자 무시 비교를 위해 저장 시 소문자로 (5장). */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

export interface PasswordPolicy {
  minLength: number;
  /** 영문·숫자·특수문자 중 요구되는 종류 수 */
  requiredClassCount: number;
}

export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  requiredClassCount: 2,
};

export type PasswordValidationError = "TOO_SHORT" | "NOT_ENOUGH_CLASSES";

export interface PasswordValidationResult {
  ok: boolean;
  errors: PasswordValidationError[];
}

/** 비밀번호 정책: 최소 8자, 영문·숫자·특수문자 중 2종 이상 (5장). */
export function validatePassword(
  password: string,
  policy: PasswordPolicy = DEFAULT_PASSWORD_POLICY,
): PasswordValidationResult {
  const errors: PasswordValidationError[] = [];
  if (password.length < policy.minLength) {
    errors.push("TOO_SHORT");
  }
  const classes = [/[a-zA-Z]/, /[0-9]/, /[^a-zA-Z0-9]/];
  const classCount = classes.filter((re) => re.test(password)).length;
  if (classCount < policy.requiredClassCount) {
    errors.push("NOT_ENOUGH_CLASSES");
  }
  return { ok: errors.length === 0, errors };
}

export interface LoginLockConfig {
  /** 연속 실패 허용 횟수 — 도달 시 잠금 (5장: 5회) */
  maxFailures: number;
  /** 잠금 시간 (분) — 5장: 10분 */
  lockMinutes: number;
}

export const DEFAULT_LOGIN_LOCK_CONFIG: LoginLockConfig = {
  maxFailures: 5,
  lockMinutes: 10,
};

/** 로그인 실패 누적 결과 — 잠금 도달 시 잠금 해제 시각을 반환. */
export function evaluateLoginFailure(
  newFailureCount: number,
  now: Date,
  config: LoginLockConfig = DEFAULT_LOGIN_LOCK_CONFIG,
): { locked: boolean; lockedUntil?: Date } {
  if (newFailureCount >= config.maxFailures) {
    return {
      locked: true,
      lockedUntil: new Date(now.getTime() + config.lockMinutes * 60_000),
    };
  }
  return { locked: false };
}

export function isLoginLocked(lockedUntil: Date | null | undefined, now: Date): boolean {
  return lockedUntil != null && now.getTime() < lockedUntil.getTime();
}
