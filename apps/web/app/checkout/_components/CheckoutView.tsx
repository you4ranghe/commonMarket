"use client";

/**
 * 주문서 조립 (order-payment.md, screens/order-payment.md) — C-7.
 *
 * 좌측 입력 블록(주문 상품/배송지/결제수단) + 우측 최종 금액 패널(sticky) 구성(시안 1장).
 * - 진입 재검증(4장): resolveCartLines 서버 액션 재사용 — 주문 불가 항목이 있으면 모달 후 복귀.
 * - 배송지: 게스트 신규 입력 폼(FormField 4장 규칙). 저장 배송지 라디오는 회원 트랙 TODO.
 * - 지역 추가 배송비(7장): 우편번호 입력 즉시 클라이언트에서 재계산 표시 —
 *   core client-safe 서브패스(`/shipping`, `/shipping/region`) 사용.
 * - 결제수단(시안 ③): SelectableCard 단일 선택. 가상계좌는 자리 예약(disabled).
 * - 결제 중(4장): ProgressOverlay 전체 차단. 실패 시 상단 FormBanner(사용자 취소는 배너 생략).
 * - 금액 검증·스냅샷·승인은 전부 서버(placeOrder) — 클라이언트 금액은 표시·대조용(5.3).
 *
 * TODO: 단계 이탈 방지 모달(시안 2장, popstate)·결제 확인 중(결과 유실 5.7)은 실 PG 어댑터
 * 도입 시 함께 구현(목 승인은 동기라 유실이 없다).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { calculateShippingFee } from "@common-market/core/shipping";
import { createRegionClassifier } from "@common-market/core/shipping/region";
import type { MockPaymentOutcome, PaymentMethod } from "@common-market/core";
import {
  Button,
  Checkbox,
  FormBanner,
  FormField,
  Input,
  Modal,
  OptionSelect,
  PolicyNotice,
  ProgressOverlay,
  SelectableCard,
  Skeleton,
  SpecTable,
  StickyActionBar,
  TextLink,
  formatPrice,
} from "@common-market/ui";

import { getCartLines, removeCartLine } from "@/lib/cart-storage";
import { resolveCartLines, type CartLineInput, type CartRowView } from "../../cart/actions";
import { placeOrder, type PlaceOrderResult } from "../actions";

const regionClassifier = createRegionClassifier(); // 도서산간 집합은 택배사 계약 후 주입

const REQUEST_NOTE_OPTIONS = [
  { value: "문 앞에 놓아주세요", label: "문 앞에 놓아주세요" },
  { value: "경비실에 맡겨주세요", label: "경비실에 맡겨주세요" },
  { value: "부재 시 연락 주세요", label: "부재 시 연락 주세요" },
  { value: "__custom__", label: "직접 입력" },
];

interface AddressForm {
  recipient: string;
  phone: string;
  postalCode: string;
  address1: string;
  address2: string;
}

type AddressErrors = Partial<Record<keyof AddressForm, string>>;

function validate(form: AddressForm): AddressErrors {
  const errors: AddressErrors = {};
  if (!form.recipient.trim()) errors.recipient = "받는 분을 입력해 주세요.";
  if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(form.phone.trim()))
    errors.phone = "연락처를 확인해 주세요. (예: 010-1234-5678)";
  if (!/^\d{5}$/.test(form.postalCode.trim())) errors.postalCode = "우편번호는 5자리 숫자입니다.";
  if (!form.address1.trim()) errors.address1 = "주소를 입력해 주세요.";
  return errors;
}

export interface CheckoutPolicyContent {
  returnDeductionNotice: string;
  returnRestrictedNotice: string;
  returnSummary: string;
  shippingFeeRows: { label: string; value: string }[];
}

export interface CheckoutViewProps {
  /** 상품 상세 "바로 구매" 직행 — 장바구니 미경유 단일 상품 (2장 1항) */
  buyNow?: { productId: string; variantId: string; quantity: number };
  /** 목 결제창 결과 시뮬레이션 (`?mockPay=` — 데모용) */
  mockOutcome?: MockPaymentOutcome;
  policyContent: CheckoutPolicyContent;
}

export function CheckoutView({ buyNow, mockOutcome, policyContent }: CheckoutViewProps) {
  const router = useRouter();

  const [rows, setRows] = useState<CartRowView[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailableNames, setUnavailableNames] = useState<string[] | null>(null);

  const [form, setForm] = useState<AddressForm>({
    recipient: "",
    phone: "",
    postalCode: "",
    address1: "",
    address2: "",
  });
  const [errors, setErrors] = useState<AddressErrors>({});
  const [requestNote, setRequestNote] = useState<string | undefined>(undefined);
  const [customNote, setCustomNote] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("CARD");
  const [agree, setAgree] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const bannerRef = useRef<HTMLDivElement>(null);

  // ── 진입 재검증 (4장 로딩(진입)) ──────────────────────────────────
  const loadRows = useCallback(async (): Promise<CartRowView[] | null> => {
    const lines: CartLineInput[] = buyNow
      ? [{ ...buyNow, selected: true }]
      : getCartLines()
          .filter((l) => l.selected)
          .map((l) => ({
            productId: l.productId,
            variantId: l.variantId,
            quantity: l.quantity,
            selected: true,
          }));
    if (lines.length === 0) return null; // 빈 상태 — 진입 불가(4장)
    return resolveCartLines(lines);
  }, [buyNow]);

  useEffect(() => {
    let active = true;
    loadRows().then((resolved) => {
      if (!active) return;
      if (!resolved) {
        router.replace("/cart");
        return;
      }
      const unavailable = resolved.filter((r) => !r.available);
      if (unavailable.length > 0) {
        setUnavailableNames(unavailable.map((r) => r.name));
      }
      setRows(resolved.filter((r) => r.available));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadRows, router]);

  // ── 금액 (지역 추가비는 우편번호 입력 즉시 재계산 — 7장) ─────────────
  const region = useMemo(
    () => regionClassifier.classify(form.postalCode),
    [form.postalCode],
  );
  const summary = useMemo(() => {
    const subtotal = rows.reduce((sum, r) => sum + r.lineTotal, 0);
    const fee = calculateShippingFee(subtotal, region);
    return { subtotal, fee, total: subtotal + fee.total };
  }, [rows, region]);

  const hasReturnRestricted = rows.some((r) => r.returnRestricted);

  const setField = (key: keyof AddressForm) => (value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    // 입력 재개 시 해당 필드 에러 해제(4장 검증 규칙)
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const fieldBlur = (key: keyof AddressForm) => () => {
    setErrors((prev) => ({ ...prev, [key]: validate(form)[key] }));
  };

  // ── 결제하기 ──────────────────────────────────────────────────────
  const onPay = async () => {
    const nextErrors = validate(form);
    if (Object.values(nextErrors).some(Boolean)) {
      setErrors(nextErrors);
      return;
    }
    setPayError(null);
    setPaying(true);

    const note = requestNote === "__custom__" ? customNote.trim() : requestNote;
    const result: PlaceOrderResult = await placeOrder({
      lines: rows.map((r) => ({
        productId: r.productId,
        variantId: r.variantId,
        quantity: r.quantity,
      })),
      shippingAddress: {
        recipient: form.recipient.trim(),
        phone: form.phone.trim(),
        postalCode: form.postalCode.trim(),
        address1: form.address1.trim(),
        address2: form.address2.trim(),
        requestNote: note || undefined,
      },
      method,
      claimedTotal: summary.total,
      mockOutcome,
    });

    if (result.ok) {
      // 주문 완료된 라인은 장바구니에서 제거(cart.md 2장 5항). 바로 구매는 담지 않았으므로 불필요.
      if (!buyNow) {
        for (const r of rows) removeCartLine(r.variantId);
      }
      router.push(`/checkout/complete/${result.orderNo}`);
      return; // 오버레이는 완료 페이지 전환까지 유지
    }

    setPaying(false);
    switch (result.kind) {
      case "UNAVAILABLE_ITEMS":
        setUnavailableNames(result.items.map((i) => i.productName ?? "판매 중지된 상품"));
        break;
      case "AMOUNT_MISMATCH": {
        // 가격 변동(7장 장시간 방치) — 최신 데이터로 갱신 후 안내.
        const refreshed = await loadRows();
        if (refreshed) setRows(refreshed.filter((r) => r.available));
        setPayError("상품 금액이 변경되어 결제를 중단했습니다. 최신 금액을 확인해 주세요.");
        bannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        break;
      }
      case "PAYMENT_FAILED":
        // 사용자 스스로 취소한 경우 배너 생략(4장, 2026-07-07 확정) — 주문서 복귀가 피드백.
        if (!result.userCancelled) {
          setPayError(result.message);
          bannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        break;
      default:
        setPayError(result.message);
        bannerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  // ── 렌더 ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <Skeleton variant="rect" height="120px" />
        <Skeleton variant="rect" height="260px" />
        <Skeleton variant="rect" height="96px" />
      </div>
    );
  }

  const payButton = (
    <Button
      variant="primary"
      size="lg"
      fullWidth
      disabled={!agree || rows.length === 0}
      onClick={onPay}
    >
      {formatPrice(summary.total)} 결제하기
    </Button>
  );

  return (
    <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 480px", minWidth: 320, display: "flex", flexDirection: "column", gap: 16 }}>
        {payError && (
          <div ref={bannerRef}>
            <FormBanner tone="error">{payError}</FormBanner>
          </div>
        )}

        {/* ① 주문 상품 — 읽기 전용, 수정은 장바구니 복귀(시안 ①) */}
        <Block
          title={`주문 상품 (${rows.length})`}
          headerAction={
            !buyNow && (
              <TextLink href="/cart" className="cm-textlink">
                장바구니로 돌아가기
              </TextLink>
            )
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {rows.map((r) => (
              <OrderItemRow key={r.variantId} row={r} />
            ))}
          </div>
        </Block>

        {/* ② 배송지 — 게스트 신규 입력. 저장 배송지 라디오는 회원 트랙 TODO */}
        <Block title="배송지">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: "1 1 180px" }}>
                <FormField label="받는 분" required error={errors.recipient}>
                  <Input
                    value={form.recipient}
                    onChange={(e) => setField("recipient")(e.target.value)}
                    onBlur={fieldBlur("recipient")}
                    autoComplete="name"
                  />
                </FormField>
              </div>
              <div style={{ flex: "1 1 180px" }}>
                <FormField label="연락처" required error={errors.phone}>
                  <Input
                    value={form.phone}
                    onChange={(e) => setField("phone")(e.target.value)}
                    onBlur={fieldBlur("phone")}
                    inputMode="tel"
                    placeholder="010-0000-0000"
                    autoComplete="tel"
                  />
                </FormField>
              </div>
            </div>
            <div style={{ maxWidth: 200 }}>
              <FormField
                label="우편번호"
                required
                error={errors.postalCode}
                help="우편번호 검색(도로명주소 API)은 연동 예정 — 5자리 숫자를 입력해 주세요."
              >
                <Input
                  value={form.postalCode}
                  onChange={(e) => setField("postalCode")(e.target.value)}
                  onBlur={fieldBlur("postalCode")}
                  inputMode="numeric"
                  maxLength={5}
                  autoComplete="postal-code"
                />
              </FormField>
            </div>
            {region !== "STANDARD" && (
              <PolicyNotice tone="info" hideIcon>
                {region === "JEJU" ? "제주" : "도서산간"} 지역은 추가 배송비{" "}
                {formatPrice(summary.fee.surcharge)}이 부과됩니다. (배송 제3조)
              </PolicyNotice>
            )}
            <FormField label="주소" required error={errors.address1}>
              <Input
                value={form.address1}
                onChange={(e) => setField("address1")(e.target.value)}
                onBlur={fieldBlur("address1")}
                autoComplete="street-address"
              />
            </FormField>
            <FormField label="상세주소">
              <Input
                value={form.address2}
                onChange={(e) => setField("address2")(e.target.value)}
              />
            </FormField>
            <OptionSelect
              label="배송 요청사항"
              options={REQUEST_NOTE_OPTIONS}
              value={requestNote}
              onChange={setRequestNote}
              placeholder="배송 요청사항을 선택해 주세요 (선택)"
            />
            {requestNote === "__custom__" && (
              <FormField label="요청사항 직접 입력">
                <Input
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  maxLength={50}
                />
              </FormField>
            )}
          </div>
        </Block>

        {/* ③ 결제수단 — 선택형 타일(시안 ③). 가상계좌는 자리 예약 */}
        <Block title="결제수단">
          <div role="radiogroup" aria-label="결제수단 선택" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <SelectableCard
              name="payment-method"
              value="CARD"
              selected={method === "CARD"}
              onSelect={() => setMethod("CARD")}
              title="카드"
            />
            <SelectableCard
              name="payment-method"
              value="EASY_PAY"
              selected={method === "EASY_PAY"}
              onSelect={() => setMethod("EASY_PAY")}
              title="간편결제"
            />
            <SelectableCard
              name="payment-method"
              value="VIRTUAL_ACCOUNT"
              selected={false}
              onSelect={() => undefined}
              disabled
              title="가상계좌"
              description="준비 중"
            />
          </div>
          {hasReturnRestricted && (
            <div style={{ marginTop: 12 }}>
              <PolicyNotice
                tone="warning"
                action={
                  <TextLink onClick={() => setPolicyModalOpen(true)}>자세히</TextLink>
                }
              >
                {policyContent.returnRestrictedNotice}
              </PolicyNotice>
            </div>
          )}
        </Block>
      </div>

      {/* 최종 금액 패널 (시안 우측 sticky) */}
      <aside
        style={{
          flex: "0 1 360px",
          minWidth: 280,
          position: "sticky",
          top: 24,
          padding: 20,
          borderRadius: 12,
          background: "var(--cm-color-bg-surface, #ffffff)",
          border: "1px solid var(--cm-color-border-default, #e7e5e4)",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <SummaryRow label="상품 합계" value={formatPrice(summary.subtotal)} />
        <SummaryRow
          label="배송비"
          value={summary.fee.isFreeShipping ? "무료" : formatPrice(summary.fee.baseFee)}
        />
        {summary.fee.surcharge > 0 && (
          <SummaryRow
            label={region === "JEJU" ? "제주 추가 배송비" : "도서산간 추가 배송비"}
            value={`+${formatPrice(summary.fee.surcharge)}`}
          />
        )}
        <div style={{ borderTop: "1px solid var(--cm-color-border-default, #e7e5e4)", margin: "4px 0" }} />
        <SummaryRow label="총 결제 금액" value={formatPrice(summary.total)} strong />

        {/* 배송비 공제 사전 고지 — 결제하기 버튼 상단 고정(3장, 반품 제4조 4항 표준 문구) */}
        <div style={{ marginTop: 8 }}>
          <PolicyNotice tone="info" hideIcon>
            {policyContent.returnDeductionNotice}
          </PolicyNotice>
        </div>

        <div style={{ marginTop: 8 }}>
          <Checkbox checked={agree} onCheckedChange={setAgree}>
            구매조건 확인 및 결제 진행 동의
          </Checkbox>
          <div style={{ marginTop: 4 }}>
            <TextLink onClick={() => setPolicyModalOpen(true)}>반품/환불 정책 보기</TextLink>
          </div>
        </div>

        <div style={{ marginTop: 8 }}>{payButton}</div>
      </aside>

      <StickyActionBar summary={{ label: "총 결제 금액", value: formatPrice(summary.total) }}>
        {payButton}
      </StickyActionBar>

      {/* 결제 진행 오버레이 (4장 로딩(결제 중), 시안 8.4장) */}
      <ProgressOverlay
        open={paying}
        title="결제 진행 중입니다"
        description="창을 닫지 말고 잠시만 기다려 주세요"
      />

      {/* 검증 실패 모달 (4장 에러(검증 실패)) — 장바구니 복귀 단일 버튼 */}
      <Modal
        open={unavailableNames !== null}
        title="주문할 수 없는 상품이 있습니다"
        dismissible={false}
        footer={
          <Button variant="primary" onClick={() => router.push(buyNow ? `/products/${buyNow.productId}` : "/cart")}>
            {buyNow ? "상품으로 돌아가기" : "장바구니로 돌아가기"}
          </Button>
        }
      >
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          {(unavailableNames ?? []).map((name, i) => (
            <li key={i} style={{ color: "var(--cm-color-text-error, #B3261E)" }}>
              {name}
            </li>
          ))}
        </ul>
      </Modal>

      {/* 반품/환불 정책 요약 모달 — 정책 페이지 부재로 임시(기획에 정책 화면 명세 요청) */}
      <Modal
        open={policyModalOpen}
        onClose={() => setPolicyModalOpen(false)}
        title="배송·반품/환불 안내"
        footer={
          <Button variant="tertiary" onClick={() => setPolicyModalOpen(false)}>
            닫기
          </Button>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <SpecTable caption="배송비 안내" rows={policyContent.shippingFeeRows} />
          <p style={{ fontSize: 14, lineHeight: 1.7, margin: 0 }}>{policyContent.returnSummary}</p>
          <PolicyNotice tone="info" hideIcon>
            {policyContent.returnDeductionNotice}
          </PolicyNotice>
        </div>
      </Modal>
    </div>
  );
}

/** 블록 카드 (시안: bg.surface + radius.md + spacing.5, 제목 h3) */
function Block({
  title,
  headerAction,
  children,
}: {
  title: string;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        padding: 20,
        borderRadius: 12,
        background: "var(--cm-color-bg-surface, #ffffff)",
        border: "1px solid var(--cm-color-border-default, #e7e5e4)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 12,
        }}
      >
        <h3 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{title}</h3>
        {headerAction}
      </div>
      {children}
    </section>
  );
}

/** 주문 상품 행 — cart 행 축소형(썸네일 64px, 조작 없음 — 시안 ① 규칙) */
function OrderItemRow({ row }: { row: CartRowView }) {
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 8,
          background: "var(--cm-color-bg-surface-alt, #f5f5f4)",
          backgroundImage: row.thumbnailUrl ? `url(${row.thumbnailUrl})` : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          flexShrink: 0,
        }}
        aria-hidden="true"
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{row.name}</p>
        {row.optionText && (
          <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--cm-color-text-secondary, #78716c)" }}>
            {row.optionText}
          </p>
        )}
        <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--cm-color-text-secondary, #78716c)" }}>
          수량 {row.quantity}개
        </p>
      </div>
      <span className="cm-num" style={{ fontSize: 14, fontWeight: 700 }}>
        {formatPrice(row.lineTotal)}
      </span>
    </div>
  );
}

function SummaryRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <span style={{ fontSize: strong ? 15 : 14, fontWeight: strong ? 700 : 400 }}>{label}</span>
      <span className="cm-num" style={{ fontSize: strong ? 18 : 14, fontWeight: strong ? 800 : 500 }}>
        {value}
      </span>
    </div>
  );
}
