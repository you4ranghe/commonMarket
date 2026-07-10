"use server";

/**
 * 주문 상태 변경 서버 액션 (C-6).
 * 전이 검증은 core state-machine(transition)이 담당 — 허용되지 않은 전이는 거절된다.
 * UI는 허용 전이 버튼만 노출하지만, 액션은 이를 신뢰하지 않고 다시 검증한다.
 */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ORDER_STATUSES, type OrderStatus } from "@common-market/core";

import { changeOrderStatus } from "@/lib/orders";

export async function changeOrderStatusAction(formData: FormData): Promise<void> {
  const orderId = String(formData.get("orderId") ?? "");
  const rawTo = String(formData.get("to") ?? "");
  const to = ORDER_STATUSES.find((s) => s === rawTo) as OrderStatus | undefined;

  if (!orderId || !to) {
    redirect(`/orders?error=${encodeURIComponent("잘못된 요청입니다")}`);
  }

  const result = changeOrderStatus(orderId, to);
  revalidatePath("/orders");
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/");

  if (!result.ok) {
    redirect(`/orders/${orderId}?error=${encodeURIComponent(result.error)}`);
  }
  redirect(`/orders/${orderId}`);
}
