"use client";

/**
 * 상품 등록/수정 폼 (C-6). 검증은 서버(core validateAdminProductInput)가 담당하고,
 * 이 폼은 입력 수집·오류 표시만 한다 — 도메인 규칙을 클라이언트에 두지 않는다.
 *
 * core import는 **타입 전용**(import type) — 값 import 시 배럴이 node:crypto를
 * 끌고 와 클라이언트 번들이 깨진다 (apps/web C-4와 동일 규칙).
 *
 * 범위(C-6 1차 슬라이스):
 *  - 신규 등록: 옵션 축 없는 단일 variant 상품만 (판매가=variant가, 재고 입력)
 *  - 수정: 정형 필드·속성 + variant별 가격/정가/재고/활성 편집 (옵션 축 자체는 읽기 전용)
 *  - TODO(Phase3 후반): 옵션 축 편집기(축 추가·variant 조합 생성) — canEditOptionAxes 규칙 연동
 */

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type {
  AdminProductDetail,
  AdminProductInput,
  AdminSaleStatusInput,
  AdminWriteResult,
  AttributeValue,
  Category,
  CategoryAttributeView,
} from "@common-market/core";
import { Button, Checkbox, FormBanner, FormField, Input } from "@common-market/ui";

interface VariantDraft {
  id?: string;
  options: Record<string, string>;
  price: string;
  listPrice: string;
  stock: string;
  isActive: boolean;
}

export interface ProductFormProps {
  categories: Category[];
  /** 소분류 categoryId → 바인딩된 속성 정의 (폼 필드 구성용) */
  attributesByCategory: Record<string, CategoryAttributeView[]>;
  /** 옵션 축 코드 → 표기명 */
  axisLabels: Record<string, string>;
  /** 수정 모드면 기존 상품, 신규면 null */
  initial: AdminProductDetail | null;
  action: (input: AdminProductInput) => Promise<AdminWriteResult>;
}

export function ProductForm({
  categories,
  attributesByCategory,
  axisLabels,
  initial,
  action,
}: ProductFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errors, setErrors] = useState<string[]>([]);

  const leafCategories = useMemo(() => {
    const parents = new Map(
      categories.filter((c) => c.parentId === null).map((c) => [c.id, c.name]),
    );
    return categories
      .filter((c) => c.parentId !== null)
      .map((c) => ({ ...c, pathName: `${parents.get(c.parentId!) ?? ""} > ${c.name}` }))
      .sort((a, b) => a.pathName.localeCompare(b.pathName));
  }, [categories]);

  const [name, setName] = useState(initial?.name ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? leafCategories[0]?.id ?? "");
  const [status, setStatus] = useState<AdminSaleStatusInput>(
    initial?.status === "SUSPENDED" ? "SUSPENDED" : "ON_SALE",
  );
  const [listPrice, setListPrice] = useState(initial ? String(initial.listPrice) : "");
  const [salePrice, setSalePrice] = useState(initial ? String(initial.salePrice) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [imagesText, setImagesText] = useState(initial?.images.join("\n") ?? "");
  const [returnRestricted, setReturnRestricted] = useState(initial?.isReturnRestricted ?? false);

  // 속성 값 — 입력은 문자열/불리언로 보관, 제출 시 타입 변환
  const [attrValues, setAttrValues] = useState<Record<string, string | boolean>>(() => {
    const init: Record<string, string | boolean> = {};
    for (const [code, value] of Object.entries(initial?.attributes ?? {})) {
      init[code] = typeof value === "boolean" ? value : Array.isArray(value) ? value.join(", ") : String(value);
    }
    return init;
  });

  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (!initial) {
      return [{ options: {}, price: "", listPrice: "", stock: "", isActive: true }];
    }
    return initial.variants.map((v) => ({
      id: v.id,
      options: v.options,
      price: String(v.price),
      listPrice: v.listPrice !== undefined ? String(v.listPrice) : "",
      stock: String(v.stock),
      isActive: v.isActive,
    }));
  });

  const optionAxes = initial?.optionAxes ?? [];
  const categoryAttrs = attributesByCategory[categoryId] ?? [];

  function setAttr(code: string, value: string | boolean) {
    setAttrValues((prev) => ({ ...prev, [code]: value }));
  }

  function setVariantField(index: number, patch: Partial<VariantDraft>) {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  }

  function buildInput(): AdminProductInput {
    const attributes: Record<string, AttributeValue> = {};
    for (const { definition } of categoryAttrs) {
      const raw = attrValues[definition.code];
      if (raw === undefined || raw === "") continue;
      switch (definition.type) {
        case "NUMBER":
          attributes[definition.code] = Number(raw);
          break;
        case "BOOLEAN":
          attributes[definition.code] = raw === true || raw === "true";
          break;
        case "MULTI_SELECT":
          attributes[definition.code] = String(raw)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          break;
        default:
          attributes[definition.code] = String(raw);
      }
    }

    // 신규(축 없음)는 판매가를 variant 가격으로 사용
    const inputVariants = variants.map((v) => ({
      ...(v.id ? { id: v.id } : {}),
      options: v.options,
      price: initial ? Number(v.price) : Number(salePrice),
      ...(v.listPrice !== "" ? { listPrice: Number(v.listPrice) } : {}),
      stock: Number(v.stock),
      isActive: v.isActive,
    }));

    return {
      name,
      categoryId,
      listPrice: Number(listPrice),
      salePrice: Number(salePrice),
      description,
      images: imagesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      isReturnRestricted: returnRestricted,
      attributes,
      optionAxes,
      variants: inputVariants,
      status,
    };
  }

  function handleSubmit() {
    startTransition(async () => {
      const result = await action(buildInput());
      if (result.ok) {
        router.push("/products");
        router.refresh();
      } else {
        setErrors(result.errors);
      }
    });
  }

  return (
    <form
      className="adm-form"
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
    >
      {errors.length > 0 && (
        <FormBanner tone="error">
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </FormBanner>
      )}

      <FormField label="상품명" required>
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
      </FormField>

      <div className="adm-form__row">
        <FormField label="카테고리" required fieldId="pf-category">
          <select
            id="pf-category"
            className="adm-select"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            style={{ width: "100%" }}
          >
            {leafCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.pathName}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="판매 상태"
          fieldId="pf-status"
          help="품절은 재고에서 자동 파생되므로 직접 선택하지 않습니다"
        >
          <select
            id="pf-status"
            className="adm-select"
            value={status}
            onChange={(e) => setStatus(e.target.value as AdminSaleStatusInput)}
            style={{ width: "100%" }}
          >
            <option value="ON_SALE">판매중</option>
            <option value="SUSPENDED">판매중지</option>
          </select>
        </FormField>
      </div>

      <div className="adm-form__row">
        <FormField label="정가 (원)" required>
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            value={listPrice}
            onChange={(e) => setListPrice(e.target.value)}
          />
        </FormField>
        <FormField label="판매가 (원)" required help="정가 이하만 허용됩니다">
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            value={salePrice}
            onChange={(e) => setSalePrice(e.target.value)}
          />
        </FormField>
      </div>

      <FormField label="이미지 URL" required help="한 줄에 하나씩, 최소 1장" fieldId="pf-images">
        <textarea
          id="pf-images"
          className="adm-textarea"
          value={imagesText}
          onChange={(e) => setImagesText(e.target.value)}
          rows={3}
        />
      </FormField>

      <FormField label="상품 설명" fieldId="pf-description">
        <textarea
          id="pf-description"
          className="adm-textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />
      </FormField>

      <Checkbox checked={returnRestricted} onCheckedChange={setReturnRestricted}>
        반품 제한 품목 (위생·미용 등 — 상세·주문서에 고지 노출)
      </Checkbox>

      <h2 className="adm-form__section">카테고리 속성</h2>
      {categoryAttrs.length === 0 && (
        <p className="adm-count">이 카테고리에 정의된 속성이 없습니다.</p>
      )}
      {categoryAttrs.map(({ definition, isRequired }) => {
        const raw = attrValues[definition.code];
        if (definition.type === "SELECT") {
          const fieldId = `pf-attr-${definition.code}`;
          return (
            <FormField key={definition.code} label={definition.name} required={isRequired} fieldId={fieldId}>
              <select
                id={fieldId}
                className="adm-select"
                value={typeof raw === "string" ? raw : ""}
                onChange={(e) => setAttr(definition.code, e.target.value)}
                style={{ width: "100%" }}
              >
                <option value="">선택 안 함</option>
                {(definition.allowedValues ?? []).map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </FormField>
          );
        }
        if (definition.type === "BOOLEAN") {
          return (
            <Checkbox
              key={definition.code}
              checked={raw === true || raw === "true"}
              onCheckedChange={(checked) => setAttr(definition.code, checked)}
            >
              {definition.name}
            </Checkbox>
          );
        }
        return (
          <FormField
            key={definition.code}
            label={definition.unit ? `${definition.name} (${definition.unit})` : definition.name}
            required={isRequired}
            help={definition.type === "MULTI_SELECT" ? "쉼표로 구분해 입력" : undefined}
          >
            <Input
              type={definition.type === "NUMBER" ? "number" : "text"}
              value={typeof raw === "string" ? raw : ""}
              onChange={(e) => setAttr(definition.code, e.target.value)}
            />
          </FormField>
        );
      })}

      <h2 className="adm-form__section">재고 · 옵션</h2>
      {!initial ? (
        <FormField label="재고 수량" required help="옵션 축 상품 등록은 Phase 3 후반 지원 예정 — 신규 등록은 단일 상품만">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            value={variants[0]?.stock ?? ""}
            onChange={(e) => setVariantField(0, { stock: e.target.value })}
          />
        </FormField>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>옵션</th>
                <th className="num">판매가</th>
                <th className="num">정가</th>
                <th className="num">재고</th>
                <th>활성</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((variant, i) => (
                <tr key={variant.id ?? i}>
                  <td>
                    {optionAxes.length === 0
                      ? "단일 상품"
                      : optionAxes
                          .map((axis) => `${axisLabels[axis] ?? axis} ${variant.options[axis] ?? "-"}`)
                          .join(" / ")}
                  </td>
                  <td className="num">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={variant.price}
                      onChange={(e) => setVariantField(i, { price: e.target.value })}
                      aria-label={`variant ${i + 1} 판매가`}
                      style={{ width: 110 }}
                    />
                  </td>
                  <td className="num">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={variant.listPrice}
                      onChange={(e) => setVariantField(i, { listPrice: e.target.value })}
                      placeholder="없음"
                      aria-label={`variant ${i + 1} 정가`}
                      style={{ width: 110 }}
                    />
                  </td>
                  <td className="num">
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      value={variant.stock}
                      onChange={(e) => setVariantField(i, { stock: e.target.value })}
                      aria-label={`variant ${i + 1} 재고`}
                      style={{ width: 90 }}
                    />
                  </td>
                  <td>
                    <Checkbox
                      checked={variant.isActive}
                      onCheckedChange={(checked) => setVariantField(i, { isActive: checked })}
                      aria-label={`variant ${i + 1} 활성`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="adm-form__actions">
        <Link href="/products" className="cm-btn cm-btn--tertiary">
          <span className="cm-btn__label">취소</span>
        </Link>
        <Button type="submit" loading={pending}>
          {initial ? "저장" : "등록"}
        </Button>
      </div>
    </form>
  );
}
