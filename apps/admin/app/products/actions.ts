"use server";

/**
 * 상품 등록/수정 서버 액션 (C-6).
 *
 * 검증은 core `validateAdminProductInput`(리포지토리 내부)이 담당하고, 여기는
 * 포트 호출 + 캐시 무효화만 한다. in-memory 반영이므로 서버 재시작 시 초기화 —
 * Phase 3 후반 Prisma 어댑터로 lib/admin-catalog.ts만 교체하면 그대로 동작한다.
 *
 * TODO(별도 트랙): 관리자 인증 도입 시 액션 진입부에서 세션 검증.
 */

import { revalidatePath } from "next/cache";

import type { AdminProductInput, AdminWriteResult } from "@common-market/core";

import { getAdminCatalogRepository } from "@/lib/admin-catalog";

export async function createProductAction(input: AdminProductInput): Promise<AdminWriteResult> {
  const result = await getAdminCatalogRepository().createProduct(input);
  if (result.ok) {
    revalidatePath("/products");
    revalidatePath("/");
  }
  return result;
}

export async function updateProductAction(
  productId: string,
  input: AdminProductInput,
): Promise<AdminWriteResult> {
  const result = await getAdminCatalogRepository().updateProduct(productId, input);
  if (result.ok) {
    revalidatePath("/products");
    revalidatePath(`/products/${productId}`);
    revalidatePath("/");
  }
  return result;
}
