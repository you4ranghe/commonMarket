/**
 * 회원 도메인 타입 — `docs/planning/specs/signup-login.md` 5·6장.
 */

export type UserStatus = "PENDING" | "ACTIVE" | "LOCKED" | "WITHDRAWN";

export interface Member {
  id: string;
  /** 유일 키 — 소문자 정규화 저장 (5장) */
  email: string;
  /** 해시만 저장 — 평문 저장 금지 (5장) */
  passwordHash: string;
  name: string;
  status: UserStatus;
  /** 동의한 약관 버전 + 동의 일시 기록 (5장) */
  agreedTermsVersion: string;
  agreedAt: Date;
  marketingOptIn: boolean;
  createdAt: Date;
  lastLoginAt?: Date;
  /** 탈퇴 시각 — 거래기록은 법정 보존기간(5년) 유지 (5장) */
  withdrawnAt?: Date;
}

/** 인증 토큰 유효기간 — 인증 24시간 / 재설정 1시간, 1회용 (5장). */
export type AuthTokenType = "EMAIL_VERIFICATION" | "PASSWORD_RESET";

export interface AuthTokenConfig {
  ttlHours: Record<AuthTokenType, number>;
  /** 인증 메일 재발송 쿨다운 (초) — 3장 화면 요소 */
  resendCooldownSeconds: number;
}

export const DEFAULT_AUTH_TOKEN_CONFIG: AuthTokenConfig = {
  ttlHours: {
    EMAIL_VERIFICATION: 24,
    PASSWORD_RESET: 1,
  },
  resendCooldownSeconds: 60,
};

export function isTokenExpired(
  issuedAt: Date,
  now: Date,
  type: AuthTokenType,
  config: AuthTokenConfig = DEFAULT_AUTH_TOKEN_CONFIG,
): boolean {
  return now.getTime() - issuedAt.getTime() >= config.ttlHours[type] * 60 * 60_000;
}
