"use client";

/**
 * 주문 완료 화면의 클라이언트 조각 — 주문번호 복사(clipboard)·행동 버튼.
 * "주문 상세 보기"는 마이페이지(주문 조회) 명세 부재로 미노출 — TODO(기획 명세 요청).
 */

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Toast, ToastRegion } from "@common-market/ui";

export function CopyOrderNo({ orderNo }: { orderNo: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 3000);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(orderNo);
      setCopied(true);
    } catch {
      // clipboard 미지원 환경 — 조용히 무시(주문번호는 화면에 표시돼 있다)
    }
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <span style={{ fontSize: 15 }}>
        주문번호 <strong className="cm-num">{orderNo}</strong>
      </span>
      <Button variant="tertiary" size="sm" onClick={copy}>
        복사
      </Button>
      <ToastRegion>{copied && <Toast>주문번호를 복사했습니다</Toast>}</ToastRegion>
    </div>
  );
}

export function CompleteActions() {
  const router = useRouter();
  return (
    <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
      <Button variant="primary" size="lg" fullWidth onClick={() => router.push("/products")}>
        쇼핑 계속하기
      </Button>
    </div>
  );
}
