/**
 * 번호표가 없거나 틀린 영역의 대체 길 — 모델이 준 대략 상자(쪽 0~1000)를 쪽의 단 · 글줄에 맞춘다. 영어 지면은 글줄로
 * 짜여 있으니 «글줄 사이 틈»에서만 자른다. 시험대 `step2-seg/snap.mts`(2026-12-07)를 옮겼다 — 상수는 그대로.
 *  · 가로: 영역은 늘 자기 단의 폭 전체(단 테두리 · 가운데 줄 안쪽 ±7칸)
 *  · 세로: 붙어 있는 두 영역의 경계는 모델 경계 ±1.2줄 안에서 «가장 넓은 틈» — 문항 경계는 넓은 틈에 있다.
 *          홀로 선 위 · 아래 끝도 같은 규칙으로. 단의 마지막 영역은 이어지는 글줄(틈 < 2.2줄)을 아래로 더 품는다.
 *  · 영역 사이에 모델이 비운 글줄(«<서술형 평가>» 같은 것)은 누구에게도 주지 않는다.
 * 순수 함수다 — 쪽의 짜임(`pageLayout`)을 받는다.
 */
import type { EnglishExtractBox } from "@/contracts/englishExtract.contract";

import type { EnglishExtractLayout, Span } from "./lines";

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

/** 영역 아래 여유 — 다음 글줄까지의 틈, 그 단에 테두리 아랫면이 있으면 그 선까지의 틈 중 작은 쪽(`segment.ts` 도 쓴다) */
export function belowRoom(
  gap: number,
  floor: number | null | undefined,
  lastBottom: number,
): number {
  return floor != null && floor > lastBottom
    ? Math.min(gap, floor - lastBottom)
    : gap;
}

export function snapEnglishRegions(
  layout: Pick<EnglishExtractLayout, "W" | "H" | "columns" | "lines"> &
    Partial<Pick<EnglishExtractLayout, "floors">>,
  boxes: readonly EnglishExtractBox[],
): EnglishExtractBox[] {
  const { W, H, columns: cols } = layout;
  // 얇은 것은 테두리 — 높이 10칸 미만은 뺀다
  const allLines: Span[][] = cols.map((_, ci) =>
    layout.lines
      .filter((l) => l.col === ci && l.y1 - l.y0 >= 10)
      .map((l) => ({ a: l.y0, b: l.y1 })),
  );
  const pitch = allLines.map((ls) => {
    const d = ls
      .slice(1)
      .map((l, k) => l.a - ls[k].a)
      .filter((v) => v > 15 && v < 90);
    return median(d) || 36;
  });
  const out: EnglishExtractBox[] = boxes.map((b) => ({ ...b }));
  const px = boxes.map((b) => ({
    x: ((b.left + b.width / 2) * W) / 1000,
    top: (b.top * H) / 1000,
    bot: ((b.top + b.height) * H) / 1000,
  }));
  cols.forEach((col, ci) => {
    const lines = allLines[ci];
    const lh = pitch[ci];
    const mine = px
      .map((p, i) => ({ ...p, i }))
      .filter(
        (p) =>
          p.x >= col.x0 - 20 &&
          p.x < col.x1 + 20 &&
          (cols.length === 1 ||
            (ci === 0 ? p.x < cols[1].x0 : p.x >= cols[0].x1)),
      )
      .sort((a, b) => a.top - b.top);
    if (!mine.length) return;
    // 틈 k = 줄 k-1 과 줄 k 사이(k=0 은 첫 줄 위, k=n 은 끝 줄 아래). 크기와 가운데.
    const gaps = lines
      .map((l, k) => ({ k, a: k ? lines[k - 1].b : l.a - 200, b: l.a }))
      .concat([
        {
          k: lines.length,
          a: lines.length ? lines[lines.length - 1].b : 0,
          b: (lines.length ? lines[lines.length - 1].b : 0) + 200,
        },
      ]);
    const bestGap = (y: number) => {
      // 틈의 «범위»가 모델 경계 ±1.2줄에 걸치면 후보 — 넓은 틈의 가운데는 멀어도 끝은 가깝다(15번 «15. [2.6점]» 줄을 잃던 자리)
      const near = gaps.filter(
        (g) => g.b >= y - 1.2 * lh && g.a <= y + 1.2 * lh,
      );
      if (!near.length)
        return gaps.reduce((p, g) =>
          Math.abs((g.a + g.b) / 2 - y) < Math.abs((p.a + p.b) / 2 - y) ? g : p,
        ).k;
      return near.reduce((p, g) => {
        const sp = Math.min(p.b - p.a, 200),
          sg = Math.min(g.b - g.a, 200);
        return sg > sp + 2 ||
          (Math.abs(sg - sp) <= 2 &&
            Math.abs((g.a + g.b) / 2 - y) < Math.abs((p.a + p.b) / 2 - y))
          ? g
          : p;
      }).k;
    };
    // 영역마다 [첫 줄, 끝 줄+1)
    const range = mine.map((m) => ({
      i: m.i,
      s: bestGap(m.top),
      e: bestGap(m.bot),
    }));
    for (let r = 0; r + 1 < range.length; r++) {
      const A = mine[r],
        B = mine[r + 1];
      if (B.top - A.bot < 1.5 * lh) {
        const k = bestGap((A.bot + B.top) / 2);
        range[r].e = k;
        range[r + 1].s = k;
      }
    }
    // 단의 마지막 영역은 이어지는 글줄을 품는다(꼬리말 앞까지 — 쪽 높이 93% 아래는 안 본다)
    const last = range[range.length - 1];
    while (
      last.e < lines.length &&
      lines[last.e].a - lines[last.e - 1]?.b < 2.2 * lh &&
      lines[last.e].b < H * 0.93
    )
      last.e++;
    for (const r of range) {
      if (r.e <= r.s) continue; // 글줄이 없으면 모델 상자 그대로
      const first = lines[r.s],
        end = lines[r.e - 1];
      const above = r.s > 0 ? first.a - lines[r.s - 1].b : 40;
      const below = belowRoom(
        r.e < lines.length ? lines[r.e].a - end.b : 40,
        layout.floors?.[ci],
        end.b,
      );
      const y0 = Math.max(0, first.a - Math.min(12, Math.floor(above / 2)));
      const y1 = Math.min(H, end.b + Math.min(12, Math.floor(below / 2)));
      // 글자가 테두리 · 가운데 줄에 닿아 있다 — 줄까지 품는다(옆 단 글자까지는 안 간다)
      const x0 = Math.max(0, col.x0 - 7),
        x1 = Math.min(W, col.x1 + 7);
      out[r.i] = {
        left: (x0 * 1000) / W,
        top: (y0 * 1000) / H,
        width: ((x1 - x0) * 1000) / W,
        height: ((y1 - y0) * 1000) / H,
      };
    }
  });
  return out;
}
