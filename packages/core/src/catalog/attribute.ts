/**
 * 카테고리별 유연 속성 — `docs/planning/specs/product-attributes.md` 3.2장.
 *
 * 속성 정의(이름·타입·허용값·적용 카테고리)는 관리자 데이터로 관리한다.
 * 새 속성 추가 = 데이터 추가 (스키마 마이그레이션 없음 — 문서 서두 요구사항).
 * 상품의 속성 값은 JSON(코드 → 값)으로 저장한다.
 */

export type AttributeType = "TEXT" | "SELECT" | "MULTI_SELECT" | "NUMBER" | "BOOLEAN";

export interface AttributeDefinition {
  id: string;
  /** 안정 식별자 (예: "target-animal") — 상품 JSON 값의 키 */
  code: string;
  name: string;
  type: AttributeType;
  /** SELECT/MULTI_SELECT의 허용값 목록 */
  allowedValues?: string[];
  /** NUMBER의 단위 표기 (예: "ml", "매") */
  unit?: string;
  /** 목록 필터 노출 여부 (3.2장 — 초기 필터: 대상 동물, 카테고리, 가격대) */
  isFilterable: boolean;
  /** 상세 "상품 정보" 표 렌더링 순서 (4장 규칙 4) */
  sortOrder: number;
  /**
   * 삭제 대신 비활성화 — 기존 상품의 저장값은 보존하고 표시만 중단한다 (5장 예외 케이스).
   */
  isActive: boolean;
}

/** 속성 ↔ 카테고리 바인딩. 카테고리 이동 시 기존 값은 보존된다 (5장). */
export interface CategoryAttributeBinding {
  categoryId: string;
  attributeDefinitionId: string;
  isRequired: boolean;
}

/** 상품에 저장되는 속성 값 (JSON). 키는 AttributeDefinition.code. */
export type AttributeValue = string | string[] | number | boolean;
export type ProductAttributeValues = Record<string, AttributeValue>;

export type AttributeValidationResult =
  | { ok: true }
  | { ok: false; error: string };

/** 속성 정의에 대한 값 검증 — 관리자 상품 등록 폼(E7-1)에서 사용. */
export function validateAttributeValue(
  def: Pick<AttributeDefinition, "code" | "type" | "allowedValues">,
  value: AttributeValue,
): AttributeValidationResult {
  switch (def.type) {
    case "TEXT":
      if (typeof value !== "string") return fail(def.code, "문자열이어야 합니다");
      return { ok: true };
    case "NUMBER":
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return fail(def.code, "숫자여야 합니다");
      }
      return { ok: true };
    case "BOOLEAN":
      if (typeof value !== "boolean") return fail(def.code, "불리언이어야 합니다");
      return { ok: true };
    case "SELECT": {
      if (typeof value !== "string") return fail(def.code, "단일 선택 값이어야 합니다");
      if (def.allowedValues && !def.allowedValues.includes(value)) {
        return fail(def.code, `허용되지 않은 값입니다: ${value}`);
      }
      return { ok: true };
    }
    case "MULTI_SELECT": {
      if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) {
        return fail(def.code, "문자열 배열이어야 합니다");
      }
      if (def.allowedValues) {
        const invalid = value.filter((v) => !def.allowedValues!.includes(v));
        if (invalid.length > 0) {
          return fail(def.code, `허용되지 않은 값입니다: ${invalid.join(", ")}`);
        }
      }
      return { ok: true };
    }
  }
}

function fail(code: string, message: string): AttributeValidationResult {
  return { ok: false, error: `속성 '${code}': ${message}` };
}
