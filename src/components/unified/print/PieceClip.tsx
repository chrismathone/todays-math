import type { ReactElement } from "react";
import { columnContentWidth } from "./geometry";
import type { FlowPiece, PrintOptions } from "./types";

/**
 * 오늘 영어 «문제 이어 싣기» — 한 문항의 `[from, to)` 구간만 보이게 자른다(클립 + 끌어올리기).
 *
 * 문항 블록을 통째로 그린 뒤 `to - from` 높이의 창으로 덮고 `from` 만큼 끌어올린다. 단 폭이 같으므로 글이 앞 조각과 똑같이 흐르고,
 * 자르는 선은 측정 때 잰 글줄 사이(`flowMeasure.ts`)라 글자가 반쯤 잘리지 않는다.
 * 앞 조각이 번호 머리 · 발문을 보이고, 뒷 조각은 그 아래부터라 **번호는 한 번만** 보인다(«계속» 표지 없음 — 실제 시험지처럼).
 *
 * 쪼개진 문항은 같은 글이 조각마다 한 번씩 그려지므로, 화면 읽기 도구에는 첫 조각만 읽히게 뒷 조각(`from > 0`)을 숨긴다.
 */
export function PieceClip({
  piece,
  width,
  children,
}: {
  piece: FlowPiece;
  /** 축소(`piece.scale < 1`)할 때 확대 전 폭을 고정한다 — 줄이 다시 흐르지 않게. */
  width: number;
  children: ReactElement;
}) {
  return (
    <div
      data-flow-piece=""
      aria-hidden={piece.from > 0 || undefined}
      style={piece.scale < 1 ? { zoom: piece.scale, width } : undefined}
    >
      <div style={{ height: piece.to - piece.from, overflow: "hidden" }}>
        <div style={{ marginTop: -piece.from }}>{children}</div>
      </div>
    </div>
  );
}

/**
 * 템플릿의 문항 한 개(`renderItem`)를 이 단의 몫(`piece`)만 보이게 감싼다. 몫이 없으면(통째) 그대로다.
 * 키는 같은 문항의 두 조각이 한 쪽에 함께 나올 때(2단) 겹치지 않게 문항 id + 차례로 새로 단다.
 */
export function clipToPiece(
  node: ReactElement,
  piece: FlowPiece | undefined,
  key: string,
  options: PrintOptions,
): ReactElement {
  if (!piece) return node;
  return (
    <PieceClip
      key={key}
      piece={piece}
      width={columnContentWidth(
        options.template,
        options.columns,
        options.marginPreset,
        options.solvingArea,
      )}
    >
      {node}
    </PieceClip>
  );
}
