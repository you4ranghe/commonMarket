import { describe, expect, it } from "vitest";

import {
  evaluateLoginFailure,
  isLoginLocked,
  normalizeEmail,
  validatePassword,
} from "./policy";
import { isTokenExpired } from "./member";

describe("이메일 정규화 (signup-login.md 5장)", () => {
  it("소문자 정규화 + 공백 제거", () => {
    expect(normalizeEmail("  User@Example.COM ")).toBe("user@example.com");
  });
});

describe("비밀번호 정책 (최소 8자, 2종 이상)", () => {
  it("영문+숫자 8자 통과", () => {
    expect(validatePassword("abcd1234").ok).toBe(true);
  });

  it("영문+특수문자 통과", () => {
    expect(validatePassword("abcdefg!").ok).toBe(true);
  });

  it("8자 미만 거부", () => {
    const r = validatePassword("ab12");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("TOO_SHORT");
  });

  it("1종만 사용 시 거부", () => {
    const r = validatePassword("abcdefgh");
    expect(r.ok).toBe(false);
    expect(r.errors).toContain("NOT_ENOUGH_CLASSES");
  });
});

describe("로그인 잠금 (연속 실패 5회 → 10분)", () => {
  const now = new Date("2026-07-07T10:00:00+09:00");

  it("4회까지는 잠그지 않는다", () => {
    expect(evaluateLoginFailure(4, now).locked).toBe(false);
  });

  it("5회째에 10분 잠금", () => {
    const r = evaluateLoginFailure(5, now);
    expect(r.locked).toBe(true);
    expect(r.lockedUntil).toEqual(new Date("2026-07-07T10:10:00+09:00"));
  });

  it("잠금 시간 경과 후 해제", () => {
    const lockedUntil = new Date("2026-07-07T10:10:00+09:00");
    expect(isLoginLocked(lockedUntil, new Date("2026-07-07T10:09:59+09:00"))).toBe(true);
    expect(isLoginLocked(lockedUntil, new Date("2026-07-07T10:10:00+09:00"))).toBe(false);
    expect(isLoginLocked(null, now)).toBe(false);
  });
});

describe("인증 토큰 유효기간 (인증 24시간 / 재설정 1시간)", () => {
  const issuedAt = new Date("2026-07-07T00:00:00+09:00");

  it("이메일 인증 토큰 24시간", () => {
    expect(isTokenExpired(issuedAt, new Date("2026-07-07T23:59:00+09:00"), "EMAIL_VERIFICATION")).toBe(false);
    expect(isTokenExpired(issuedAt, new Date("2026-07-08T00:00:00+09:00"), "EMAIL_VERIFICATION")).toBe(true);
  });

  it("비밀번호 재설정 토큰 1시간", () => {
    expect(isTokenExpired(issuedAt, new Date("2026-07-07T00:59:00+09:00"), "PASSWORD_RESET")).toBe(false);
    expect(isTokenExpired(issuedAt, new Date("2026-07-07T01:00:00+09:00"), "PASSWORD_RESET")).toBe(true);
  });
});
