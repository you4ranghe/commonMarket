/**
 * 로그인 (signup-login.md) — 스캐폴드.
 *
 * ⚠️ TODO(C-4/Phase3): FormField/Input/PasswordInput/Checkbox(기존 U-1) + 로그인 액션.
 *    회원 도메인(core member: 로그인 잠금·이메일/비밀번호 정책)과 인증(AuthToken TTL) 연결은
 *    이메일 발송 인프라 결정(core README 요청사항) 후 Phase 3.
 */

export default function LoginPage() {
  return (
    <main style={{ maxWidth: 420, margin: "0 auto", padding: "48px 20px 120px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 12 }}>로그인</h1>
      <p style={{ color: "#78716c", fontSize: 14 }}>
        스캐폴드 — 폼 조립은 C-4 (FormField·Input·PasswordInput).
      </p>
    </main>
  );
}
