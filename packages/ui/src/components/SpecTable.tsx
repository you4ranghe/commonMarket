/**
 * SpecTable — 2열 속성 표 (product-detail 시안: 상품 정보·배송비 표 공용).
 * 속성명 셀 label/text.secondary/bg.surfaceAlt, 값 셀 bodySm/text.body. 행 구분선 border.default.
 *
 * 프레젠테이션 전용: rows(속성명/값)는 소비 측이 순서대로 주입(product-attributes 4장 정의 순서).
 * 값은 ReactNode 허용 — KC 인증번호 병기·무료배송 뱃지 등 조합 표기 가능. 하드코딩 없음.
 */
import type { ReactNode } from "react";

export interface SpecRow {
  label: ReactNode;
  value: ReactNode;
}

export interface SpecTableProps {
  rows: SpecRow[];
  /** 표 설명(스크린리더용) — 예: "상품 정보", "배송비 안내" */
  caption?: string;
  className?: string;
}

export function SpecTable({ rows, caption, className }: SpecTableProps) {
  return (
    <table className={className ? `cm-spec-table ${className}` : "cm-spec-table"}>
      {caption && <caption className="cm-visually-hidden">{caption}</caption>}
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="cm-spec-table__row">
            <th scope="row" className="cm-spec-table__label">
              {row.label}
            </th>
            <td className="cm-spec-table__value">{row.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
