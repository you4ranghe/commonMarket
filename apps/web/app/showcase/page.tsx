"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  CartItemRow,
  Checkbox,
  FormBanner,
  FormField,
  Input,
  Modal,
  PasswordInput,
  ProgressOverlay,
  QuantityStepper,
  SelectableCard,
  Skeleton,
  SkeletonText,
  StatusPanel,
  StickyActionBar,
  TextLink,
  Toast,
  ToastRegion,
  formatPrice,
} from "@common-market/ui";

const sectionStyle: React.CSSProperties = {
  marginBottom: 48,
};

const headingStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 700,
  marginBottom: 16,
  paddingBottom: 8,
  borderBottom: "1px solid #e7e5e4",
};

const rowStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: 12,
  alignItems: "center",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={sectionStyle}>
      <h2 style={headingStyle}>{title}</h2>
      {children}
    </section>
  );
}

export default function ShowcasePage() {
  const [qty, setQty] = useState(2);
  const [cartQty, setCartQty] = useState(1);
  const [checked, setChecked] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [address, setAddress] = useState("home");
  const [payMethod, setPayMethod] = useState("card");
  const [modalOpen, setModalOpen] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const fireToast = () => {
    setShowToast(true);
    window.setTimeout(() => setShowToast(false), 3000);
  };

  const openOverlay = () => {
    setOverlayOpen(true);
    window.setTimeout(() => setOverlayOpen(false), 2500);
  };

  return (
    <main style={{ maxWidth: 960, margin: "0 auto", padding: "40px 20px 120px" }}>
      <header style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>common market UI 미리보기</h1>
        <p style={{ color: "#78716c", marginTop: 8 }}>
          packages/ui 공용 컴포넌트 쇼케이스 — 디자인 토큰 v0.3 기반 (임시 페이지, 화면 구현 시 교체)
        </p>
      </header>

      <Section title="버튼 (Button)">
        <div style={rowStyle}>
          <Button variant="primary">구매하기</Button>
          <Button variant="secondary">장바구니 담기</Button>
          <Button variant="tertiary">취소</Button>
          <Button variant="primary" loading>
            결제하기
          </Button>
          <Button variant="primary" disabled>
            품절
          </Button>
          <Button variant="primary" size="sm">
            작은 버튼
          </Button>
          <Button variant="primary" size="lg">
            큰 CTA
          </Button>
          <TextLink href="#">텍스트 링크</TextLink>
        </div>
      </Section>

      <Section title="뱃지 (Badge)">
        <div style={rowStyle}>
          <Badge variant="dog" />
          <Badge variant="cat" />
          <Badge variant="all" />
          <Badge variant="soldout" />
          <Badge variant="stopped" />
          <Badge variant="priceChanged" />
          <Badge variant="freeShipping" />
          <Badge variant="returnRestricted" />
          <Badge variant="neutral">기본 배송지</Badge>
        </div>
      </Section>

      <Section title="폼 (FormField / Input / Checkbox)">
        <div style={{ display: "grid", gap: 16, maxWidth: 420 }}>
          <FormField label="이메일" required help="로그인에 사용할 이메일을 입력해주세요.">
            <Input type="email" placeholder="you@example.com" />
          </FormField>
          <FormField label="이메일" required error="이미 가입된 이메일입니다.">
            <Input type="email" defaultValue="dup@example.com" />
          </FormField>
          <FormField label="비밀번호" required help="8자 이상, 영문·숫자 조합">
            <PasswordInput placeholder="비밀번호" />
          </FormField>
          <FormBanner tone="error" action={<Button variant="secondary" size="sm">다시 시도</Button>}>
            일시적인 오류로 로그인에 실패했습니다.
          </FormBanner>
          <Checkbox checked={agreed} onCheckedChange={setAgreed}>
            (필수) 이용약관에 동의합니다
          </Checkbox>
        </div>
      </Section>

      <Section title="수량 스테퍼 (QuantityStepper)">
        <div style={rowStyle}>
          <QuantityStepper
            value={qty}
            onDecrement={() => setQty((v) => Math.max(1, v - 1))}
            onIncrement={() => setQty((v) => Math.min(99, v + 1))}
            onInputChange={(raw) => {
              const n = Number(raw);
              if (raw !== "" && Number.isFinite(n)) setQty(n);
            }}
            onInputBlur={() => setQty((v) => Math.min(99, Math.max(1, v || 1)))}
          />
          <QuantityStepper value={1} disabled />
          <QuantityStepper value={3} loading />
        </div>
      </Section>

      <Section title="장바구니 행 (CartItemRow)">
        <div style={{ display: "grid", gap: 8 }}>
          <CartItemRow
            name="논슬립 강아지 하네스"
            optionText="사이즈 M / 오렌지"
            animal="dog"
            unitPrice={24900}
            quantity={cartQty}
            lineTotal={24900 * cartQty}
            checked={checked}
            onCheckedChange={setChecked}
            onDecrement={() => setCartQty((v) => Math.max(1, v - 1))}
            onIncrement={() => setCartQty((v) => Math.min(99, v + 1))}
            onRemove={fireToast}
          />
          <CartItemRow
            status="soldout"
            name="고양이 터널 장난감"
            optionText="단일 옵션"
            animal="cat"
            unitPrice={12800}
            quantity={1}
            lineTotal={12800}
            checked={false}
            onRemove={fireToast}
          />
          <CartItemRow
            status="priceChanged"
            name="반려동물 방석 (도넛형)"
            optionText="라지 / 베이지"
            animal="all"
            unitPrice={35900}
            previousUnitPrice={32900}
            quantity={1}
            lineTotal={35900}
            checked
            onRemove={fireToast}
          />
        </div>
      </Section>

      <Section title="선택 카드 (SelectableCard) — 배송지/결제수단">
        <div style={{ display: "grid", gap: 8, maxWidth: 480 }}>
          <SelectableCard
            name="address"
            value="home"
            selected={address === "home"}
            onSelect={setAddress}
            title="집"
            badge={<Badge variant="neutral">기본 배송지</Badge>}
            description="김주은 · 010-1234-5678 · 서울시 어딘가구 어딘가로 12"
          />
          <SelectableCard
            name="address"
            value="office"
            selected={address === "office"}
            onSelect={setAddress}
            title="회사"
            description="김주은 · 010-1234-5678 · 서울시 어딘가구 회사로 34"
          />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <div style={{ flex: 1 }}>
              <SelectableCard
                name="pay"
                value="card"
                selected={payMethod === "card"}
                onSelect={setPayMethod}
                title="카드"
              />
            </div>
            <div style={{ flex: 1 }}>
              <SelectableCard
                name="pay"
                value="transfer"
                selected={payMethod === "transfer"}
                onSelect={setPayMethod}
                title="계좌이체"
              />
            </div>
          </div>
        </div>
      </Section>

      <Section title="상태 패널 (StatusPanel)">
        <div style={{ display: "grid", gap: 24 }}>
          <StatusPanel
            tone="neutral"
            title="장바구니가 비어 있어요"
            description="반려동물을 위한 상품을 담아보세요."
            actions={<Button variant="primary">쇼핑 계속하기</Button>}
          />
          <StatusPanel
            tone="success"
            title="주문이 완료되었습니다"
            description="결제 완료 후 1~2영업일 내 발송되며, 발송 시 송장번호를 안내드립니다."
            actions={
              <>
                <Button variant="secondary">주문 상세 보기</Button>
                <Button variant="tertiary">쇼핑 계속하기</Button>
              </>
            }
          >
            <p className="cm-num" style={{ color: "#78716c" }}>
              주문번호 20260708-000123
            </p>
          </StatusPanel>
        </div>
      </Section>

      <Section title="스켈레톤 (Skeleton)">
        <div style={{ display: "grid", gap: 12, maxWidth: 420 }}>
          <div style={{ display: "flex", gap: 12 }}>
            <Skeleton width="80px" height="80px" />
            <div style={{ flex: 1 }}>
              <SkeletonText lines={3} />
            </div>
          </div>
        </div>
      </Section>

      <Section title="오버레이 (Modal / ProgressOverlay / Toast)">
        <div style={rowStyle}>
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            모달 열기
          </Button>
          <Button variant="secondary" onClick={openOverlay}>
            결제 오버레이 (2.5초)
          </Button>
          <Button variant="secondary" onClick={fireToast}>
            토스트 띄우기
          </Button>
        </div>
      </Section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="페이지를 나가시겠어요?"
        footer={
          <>
            <Button variant="tertiary" onClick={() => setModalOpen(false)}>
              계속 작성
            </Button>
            <Button variant="primary" onClick={() => setModalOpen(false)}>
              나가기
            </Button>
          </>
        }
      >
        <p>입력하신 주문 정보가 저장되지 않습니다.</p>
      </Modal>

      <ProgressOverlay open={overlayOpen} title="결제를 진행하고 있어요" description="잠시만 기다려주세요. 창을 닫지 마세요." />

      <ToastRegion>
        {showToast && <Toast actionLabel="실행 취소" onAction={() => setShowToast(false)}>처리되었습니다.</Toast>}
      </ToastRegion>

      <StickyActionBar summary={{ label: "총 결제 예정 금액", value: formatPrice(24900 * cartQty + 35900) }}>
        <Button variant="primary" size="lg" fullWidth onClick={openOverlay}>
          {formatPrice(24900 * cartQty + 35900)} 결제하기
        </Button>
      </StickyActionBar>
    </main>
  );
}
