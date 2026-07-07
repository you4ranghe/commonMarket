import { describe, expect, it } from "vitest";

import { validateAttributeValue } from "./attribute";
import {
  canEditOptionAxes,
  deriveSaleStatus,
  isOrderable,
  validateOptionAxes,
} from "./product";

describe("판매 상태 자동 전환 (product-attributes.md 4장 규칙 1)", () => {
  it("모든 활성 variant 재고 0이면 품절", () => {
    expect(
      deriveSaleStatus("ON_SALE", [
        { stock: 0, isActive: true },
        { stock: 0, isActive: true },
      ]),
    ).toBe("SOLD_OUT");
  });

  it("하나라도 재고가 있으면 판매중", () => {
    expect(
      deriveSaleStatus("SOLD_OUT", [
        { stock: 0, isActive: true },
        { stock: 3, isActive: true },
      ]),
    ).toBe("ON_SALE");
  });

  it("비활성 variant의 재고는 무시한다", () => {
    expect(
      deriveSaleStatus("ON_SALE", [
        { stock: 100, isActive: false },
        { stock: 0, isActive: true },
      ]),
    ).toBe("SOLD_OUT");
  });

  it("판매중지는 재고와 무관하게 유지 (관리자 수동 상태)", () => {
    expect(deriveSaleStatus("SUSPENDED", [{ stock: 10, isActive: true }])).toBe("SUSPENDED");
  });
});

describe("옵션 축 규칙 (product-attributes.md 3.3장·5장)", () => {
  it("최대 2축까지 허용", () => {
    expect(() => validateOptionAxes(["size", "color"])).not.toThrow();
    expect(() => validateOptionAxes(["size", "color", "pack"])).toThrow(RangeError);
    expect(() => validateOptionAxes(["size", "size"])).toThrow(RangeError);
  });

  it("옵션 축 편집은 판매중지 상태에서만", () => {
    expect(canEditOptionAxes("SUSPENDED")).toBe(true);
    expect(canEditOptionAxes("ON_SALE")).toBe(false);
    expect(canEditOptionAxes("SOLD_OUT")).toBe(false);
  });
});

describe("주문 가능 여부 (cart.md 5장 / order-payment.md 5.1)", () => {
  it("판매중 + 활성 + 재고 있음일 때만 가능", () => {
    expect(isOrderable("ON_SALE", { stock: 1, isActive: true })).toBe(true);
    expect(isOrderable("ON_SALE", { stock: 0, isActive: true })).toBe(false);
    expect(isOrderable("ON_SALE", { stock: 5, isActive: false })).toBe(false);
    expect(isOrderable("SUSPENDED", { stock: 5, isActive: true })).toBe(false);
    expect(isOrderable("SOLD_OUT", { stock: 5, isActive: true })).toBe(false);
  });
});

describe("유연 속성 값 검증 (product-attributes.md 3.2장)", () => {
  const targetAnimal = {
    code: "target-animal",
    type: "SELECT" as const,
    allowedValues: ["강아지", "고양이", "공용"],
  };

  it("SELECT: 허용값만 통과", () => {
    expect(validateAttributeValue(targetAnimal, "강아지").ok).toBe(true);
    expect(validateAttributeValue(targetAnimal, "햄스터").ok).toBe(false);
    expect(validateAttributeValue(targetAnimal, 3).ok).toBe(false);
  });

  it("MULTI_SELECT: 배열 + 허용값 검사", () => {
    const material = {
      code: "material",
      type: "MULTI_SELECT" as const,
      allowedValues: ["면", "폴리에스터", "천연고무"],
    };
    expect(validateAttributeValue(material, ["면", "천연고무"]).ok).toBe(true);
    expect(validateAttributeValue(material, ["면", "철"]).ok).toBe(false);
    expect(validateAttributeValue(material, "면").ok).toBe(false);
  });

  it("NUMBER / BOOLEAN / TEXT 타입 검사", () => {
    expect(validateAttributeValue({ code: "volume", type: "NUMBER" }, 500).ok).toBe(true);
    expect(validateAttributeValue({ code: "volume", type: "NUMBER" }, "500").ok).toBe(false);
    expect(validateAttributeValue({ code: "squeaky", type: "BOOLEAN" }, true).ok).toBe(true);
    expect(validateAttributeValue({ code: "cert-no", type: "TEXT" }, "KC-123").ok).toBe(true);
  });
});
