/**
 * 교재 칸 판(글 폭 81mm)에서 «너무 커서 빠지는» 엔진 그림을 **엔진에서** 줄인다 (리드 2026-12-17 ② · 원장님 «너무 큰 그림은 억지로 넣지마»).
 *
 * 그림의 교재 인쇄 폭은 라벨 글자에서 거꾸로 정한다(`textbookSvgFigureWidthMm` — 라벨 대문자 2.46mm). 그래서 엔진이
 * 라벨을 그림에 비해 작게 그렸거나(띠그래프 9) 오른쪽에 빈 자리를 남기면(원그래프 범례 뒤 · 240 폭 고정) 그림이 칸 글 폭
 * 81mm 를 넘고, 칸 판의 고르기(`textbookFigureOverflow`)가 그 문항을 뺀다. 2026-12-17 운영 전수에서 초6 1-5-1 띠그래프 216 ·
 * 1-5-3 원그래프 228 · 1-5-5 228 이 **소단원째 0** 이 됐다 — 빼기 전에 엔진이 고칠 몫이다.
 *
 * 묶음마다 까닭(보고서 `docs/planning/tracks/reports/textbook-figure-oversize-20261217.md` §4):
 * - 원그래프(옛 꼴) — (a) viewBox 여백. 원 · 범례는 61mm 인데 폭을 240 으로 박아 오른쪽 70 단위가 비었다.
 * - 띠그래프(옛 꼴) — (b) 라벨이 작다. 글자 9 를 2.46mm 로 키우면 240 폭이 96mm.
 * - 점 모눈(초3 1-2-2 · 1-2-3 · 1-2-5) — (a)+(b). 둘레 여백 13 ~ 16 단위 · 라벨 11(초등 그림 라벨의 대표 크기는 13).
 *
 * 이 시험은 **적재기가 실제로 부르는 문형 생성기**(`generateElementaryForm`)의 그림을 그려 교재 폭을 잰다 —
 * 손으로 만든 스펙만 재면 문형이 쓰는 조각 수 · 이름 길이를 놓친다.
 */
import { describe, expect, it } from "vitest";

import {
  elementaryUnits,
  generateElementaryForm,
  listedForms,
} from "@/lib/elementary/generate";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import {
  TEXTBOOK_SLOT_TEXT_MM,
  textbookFigureOverflow,
} from "@/lib/textbook/render/figurePlacement";
import { textbookSvgFigureWidthMm } from "@/lib/textbook/render/figureWidth";

/** 적재 계획의 씨앗 바닥(`load-engine-problems` 의 `seedBase + v * 1009`)을 몇 개만. */
const SEEDS = [20260827, 20260827 + 1009, 20260827 + 2018, 20261836, 20266881];

type FigureSpec = NonNullable<
  ReturnType<typeof generateElementaryForm>["figureSpec"]
>;

function specsOf(
  grade: string,
  sectionPrefix: string,
  kind?: string,
): Map<string, FigureSpec> {
  const unit = elementaryUnits().find(
    (u) => u.grade === grade && u.section.startsWith(sectionPrefix),
  );
  expect(unit, `${grade} ${sectionPrefix}`).toBeTruthy();
  const specs = new Map<string, FigureSpec>();
  for (const form of listedForms(unit!)) {
    for (const seed of SEEDS) {
      let spec: ReturnType<typeof generateElementaryForm>["figureSpec"];
      try {
        spec = generateElementaryForm(unit!, seed, form.id).figureSpec;
      } catch {
        continue; // 씨앗 하나로 한 문항뿐인 문형 — 적재기도 «있는 만큼» 낸다.
      }
      if (spec && (!kind || spec.kind === kind))
        specs.set(JSON.stringify(spec), spec);
    }
  }
  return specs;
}

async function widestOver(specs: Map<string, FigureSpec>): Promise<string[]> {
  const over: string[] = [];
  const list = [...specs.values()];
  // 엔진은 그림마다 python 을 띄운다 — 넷씩.
  for (let i = 0; i < list.length; i += 4) {
    const drawn = await Promise.all(
      list.slice(i, i + 4).map((spec) => renderFigureSpec(spec)),
    );
    drawn.forEach((r, j) => {
      const spec = list[i + j]!;
      if (!r.ok) {
        over.push(`${spec.kind}: 그리기 실패 — ${r.error}`);
        return;
      }
      const width = textbookSvgFigureWidthMm(r.svg);
      const overflow = textbookFigureOverflow({
        figureSvg: r.svg,
        figureUrls: [],
        figureSourceMm: [],
        choiceFigureIndex: [],
      });
      if (width === null || overflow !== null)
        over.push(
          `${spec.kind} ${width?.toFixed(1)}mm — ${JSON.stringify(spec).slice(0, 160)}`,
        );
    });
  }
  return over;
}

describe("[교재 칸 판] 엔진 그림이 칸 글 폭(81mm) 안에 든다 — 빼기 전에 엔진이 고칠 묶음", () => {
  it.each([
    ["초6", "1-5-1"],
    ["초6", "1-5-3"],
    ["초6", "1-5-5"],
  ])(
    "%s %s 띠 · 원그래프 — 모든 문형의 그림",
    async (grade, section) => {
      const specs = specsOf(grade, section);
      expect(specs.size).toBeGreaterThan(5);
      expect(
        await widestOver(specs),
        `칸 글 폭 ${TEXTBOOK_SLOT_TEXT_MM}mm 를 넘는 그림`,
      ).toEqual([]);
    },
    120_000,
  );

  it.each([
    ["초3", "1-2-2"],
    ["초3", "1-2-3"],
    ["초3", "1-2-5"],
  ])(
    "%s %s 점 모눈 — 모든 문형의 그림",
    async (grade, section) => {
      const specs = specsOf(grade, section);
      expect(specs.size).toBeGreaterThan(5);
      expect(
        await widestOver(specs),
        `칸 글 폭 ${TEXTBOOK_SLOT_TEXT_MM}mm 를 넘는 그림`,
      ).toEqual([]);
    },
    120_000,
  );

  it.each([
    ["1-2-2", "protractor"],
    ["2-5-2", "lineChart"],
  ])(
    "초4 %s %s — 모든 문형의 그림",
    async (section, kind) => {
      const specs = specsOf("초4", section, kind);
      expect(specs.size).toBeGreaterThan(0);
      expect(await widestOver(specs)).toEqual([]);
    },
    120_000,
  );
});
