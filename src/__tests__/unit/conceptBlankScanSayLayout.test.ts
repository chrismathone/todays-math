/**
 * 사진 위 빨간 글(말)은 밑줄 · 번호 · 학생 글줄 · 다른 말과 겹치지 않는다.
 * 원장님 2026-12-05 «서지원 10번 보면 첨삭과 밑줄이 겹치는데 해결할 것 · 앞으로도 이런 일 없게 좀 더 고도화».
 * 그 말은 한 줄에 안 든다고 두 줄로 접혔고, 윗줄을 위로 쌓아 바로 위 밑줄 친 글줄을 덮었다.
 * 폭 어림도 실제 Gaegu 보다 12% 넓어 한 줄에 드는 말이었다.
 */
import { describe, expect, it } from "vitest";
import {
  penY,
  placeScanNotes,
  type ScanPenRow,
} from "@/lib/concept-blank/scan/penPlace";
import {
  layoutScanPenSays,
  layoutScanSay,
  SCAN_SAY_LEAD_MM,
  SCAN_SAY_MIN_MM,
  scanBadgeShape,
  scanSayCorners,
  scanSayHits,
  scanSayWidth,
  scanUnderlineShape,
  type ScanInkShape,
} from "@/lib/concept-blank/scan/sayLayout";

describe("the width of the red handwriting (Gaegu Bold, measured in Chromium)", () => {
  it("counts the 2,350 common syllables at 0.82 of the size and others wider, for the device's fallback font", () => {
    expect(scanSayWidth("가나", 5)).toBeCloseTo(8.2);
    expect(scanSayWidth("1 2", 5)).toBeCloseTo((0.43 + 0.42 + 0.53) * 5);
    // «똠»은 KS X 1001 밖 — Gaegu 에 없다
    expect(scanSayWidth("똠", 10)).toBeGreaterThan(scanSayWidth("가", 10));
  });

  it("measures the note that was folded on 서지원 10번 as one line at 5.4 mm in that spot", () => {
    const say =
      "x좌표 0은 양수·음수 중 무엇인지, 점이 어디에 있는지 생각해 보세요.";
    // Chromium 이 그 글꼴로 잰 폭은 27.08 글자 크기 — 어림은 그보다 좁으면 안 되고 크게 넓지도 않다
    expect(scanSayWidth(say, 1)).toBeGreaterThanOrEqual(27.08);
    expect(scanSayWidth(say, 1)).toBeLessThan(28.6);
    expect(layoutScanSay(say, { width: 157.3, size: 6.4 }, 2)).toEqual({
      size: 5.4,
      lines: [say],
    });
  });
});

// 2026-12-04 서지원 2쪽 10번 — 운영에 저장된 자리 그대로(좌표만)
const Q10 = {
  say: "x좌표 0은 양수·음수 중 무엇인지, 점이 어디에 있는지 생각해 보세요.",
  place: {
    say: {
      x: 37.45476021733995,
      size: 6.4,
      slope: 0.002,
      width: 157.31585164186154,
      baseline: 255.74115318744055,
    },
    badge: { x: 154.6115569871919, y: 245.8712260578594 },
    underline: [
      {
        x0: 42.95543316485005,
        x1: 151.1115569871919,
        y0: 248.0549138102147,
        y1: 248.2712260578594,
      },
    ],
  },
  boxBottom: 278.48,
};

describe("laying out the notes of a page", () => {
  it("keeps 서지원 10번 on its own empty row, below the underlined row", () => {
    const drawn = [
      ...Q10.place.underline.map(scanUnderlineShape),
      scanBadgeShape(Q10.place.badge),
    ];
    const [layout] = layoutScanPenSays(
      [{ text: Q10.say, spot: Q10.place.say, boxBottom: Q10.boxBottom }],
      drawn,
    );
    expect(layout!.lines).toEqual([Q10.say]);
    expect(layout!.size).toBeGreaterThanOrEqual(SCAN_SAY_MIN_MM);
    for (const shape of drawn)
      expect(scanSayHits(Q10.place.say, layout!, shape)).toBe(false);
  });

  it("never grows a note upward — a second line goes onto the next printed rule, and only inside the box", () => {
    const say =
      "x좌표가 0인 점은 어느 축 위에 있고 어느 사분면에도 속하지 않는지 그 까닭까지 문장으로 써 보세요.";
    const spot = { ...Q10.place.say };
    const [two] = layoutScanPenSays(
      [{ text: say, spot, boxBottom: Q10.boxBottom }],
      [],
    );
    expect(two!.lines).toHaveLength(2);
    expect(two!.lines.join(" ")).toBe(say);
    expect(two!.size).toBeGreaterThanOrEqual(SCAN_SAY_MIN_MM);
    // 덩이의 위 끝은 한 줄짜리와 같다 — 둘째 줄은 아래로
    const top = (layout: typeof two) =>
      Math.min(...scanSayCorners({ ...spot, layout: layout! }).map((p) => p.y));
    expect(top(two)).toBeCloseTo(
      top({ size: two!.size, lines: [two!.lines[0]] }),
      5,
    );
    // 칸 끝 가까이면 둘째 줄이 다음 문항으로 넘어간다 — 한 줄로 줄인다
    const [nearEnd] = layoutScanPenSays(
      [{ text: say, spot, boxBottom: spot.baseline + 2 }],
      [],
    );
    expect(nearEnd!.lines).toEqual([say]);
    expect(nearEnd!.size).toBeLessThan(SCAN_SAY_MIN_MM);
    // 아래 줄에 이미 그린 것(다른 말의 밑줄)이 있어도 한 줄로
    const [blocked] = layoutScanPenSays(
      [{ text: say, spot, boxBottom: Q10.boxBottom }],
      [
        scanUnderlineShape({
          x0: 60,
          y0: spot.baseline + SCAN_SAY_LEAD_MM - 1,
          x1: 120,
          y1: spot.baseline + SCAN_SAY_LEAD_MM - 1,
        }),
      ],
    );
    expect(blocked!.lines).toHaveLength(1);
  });

  it("does not let two notes of a page cover each other", () => {
    const say =
      "이 문장을 두 줄에 걸쳐 쓸 만큼 길게 만들어서 다음 줄의 말과 부딪히는지 보는 말입니다.";
    const first = { ...Q10.place.say, width: 90 };
    const second = { ...first, baseline: first.baseline + SCAN_SAY_LEAD_MM };
    const [a, b] = layoutScanPenSays(
      [
        { text: say, spot: first, boxBottom: Q10.boxBottom },
        { text: "짧은 말입니다.", spot: second, boxBottom: Q10.boxBottom },
      ],
      [],
    );
    const shapeA: ScanInkShape = {
      points: scanSayCorners({ ...first, layout: a! }),
      pad: 0,
    };
    expect(scanSayHits(second, b!, shapeA)).toBe(false);
  });
});

/** 지면 칸 하나의 글줄들 — 인쇄 줄 간격 7.94 · 기울기 slope · 앞의 글줄에 잉크, 끝에 여백 띠 */
function sheetRows(
  count: number,
  inks: readonly ([number, number] | null)[],
  slope: number,
) {
  const box = { x: 13, y: 200, width: 184, height: 0 };
  const pitch = 7.94;
  const first = box.y + 6.9;
  const rules = Array.from({ length: count }, (_, k) => first + k * pitch);
  box.height = rules.at(-1)! - box.y - 1;
  const edges = [rules[0] - pitch, ...rules, rules.at(-1)! + 5.9];
  const rows: ScanPenRow[] = edges.slice(0, -1).map((c, i) => ({
    top: { c, slope },
    bottom: { c: edges[i + 1], slope },
    ink: inks[i] ?? null,
    ...(i === count ? { margin: true as const } : {}),
  }));
  return { box, rows };
}

describe("the grader decides one line or two — the screen does not have to guess", () => {
  it("writes «shrink to one line» into the spot when no free row is left under the only empty row", () => {
    const say = SAYS[3];
    const { box, rows } = sheetRows(3, [[16, 190], [16, 190], null], 0);
    const [place] = placeScanNotes({
      box,
      rows,
      text: "인용글",
      notes: [{ quote: "인용글", say }],
    });
    const spot = place!.say!;
    expect(spot.size).toBeLessThan(SCAN_SAY_MIN_MM);
    expect(layoutScanSay(say, spot, 2).lines).toEqual([say]);
  });

  it("takes the row under it too when a note needs two lines", () => {
    const say = SAYS[3];
    const { box, rows } = sheetRows(4, [[16, 190], null, null, null], 0);
    const places = placeScanNotes({
      box,
      rows,
      text: "인용글 둘째글",
      notes: [
        { quote: "인용글", say },
        { quote: "둘째글", say: SAYS[0] },
      ],
    });
    const [first, second] = places.map((p) => p!.say!);
    expect(layoutScanSay(say, first, 2).lines).toHaveLength(2);
    // 둘째 말은 첫 말의 둘째 줄 자리(바로 아래 빈 줄)를 건너뛴다
    expect(second.baseline - first.baseline).toBeGreaterThan(
      SCAN_SAY_LEAD_MM * 1.5,
    );
  });
});

const SAYS = [
  "짝을 지은 차례를 넣어 보세요.",
  "x좌표 0은 양수·음수 중 무엇인지, 점이 어디에 있는지 생각해 보세요.",
  "두 좌표축이 좌표평면을 나눈 네 부분이 무엇인지 그 까닭까지 이어서 써 보세요.",
  "양변에 무엇을 더했는지, 해가 무엇인지, 그 해가 왜 맞는지를 문장 세 개로 차례대로 써 보세요.",
];

describe("every placement the grader can make keeps the notes clear of each other, the underlines and the student's rows", () => {
  const cases: string[] = [];
  for (const count of [2, 3, 4, 5])
    for (let written = 1; written <= count; written++)
      for (const end of [70, 120, 190])
        for (const slope of [-0.02, 0, 0.015])
          for (let notes = 1; notes <= 3; notes++)
            for (let pick = 0; pick < SAYS.length; pick++)
              // stray: 글 아래 빈 줄 사이에 짧은 획(동그라미 끝자락) — 빈 줄로 치지 않는 줄
              for (const stray of written + 1 < count ? [false, true] : [false])
                cases.push(
                  JSON.stringify({
                    count,
                    written,
                    end,
                    slope,
                    notes,
                    pick,
                    stray,
                  }),
                );

  it(`holds for ${cases.length} sheets`, () => {
    let twoLine = 0;
    let shrunk = 0;
    for (const key of cases) {
      const { count, written, end, slope, notes, pick, stray } =
        JSON.parse(key);
      const inks = Array.from({ length: count }, (_, i) =>
        i < written
          ? ([16, i === written - 1 ? end : 190] as [number, number])
          : stray && i === written + 1
            ? ([60, 72] as [number, number])
            : null,
      );
      const { box, rows } = sheetRows(count, inks, slope);
      const quotes = Array.from({ length: notes }, (_, k) => `인용${k}번째글`);
      const says = quotes.map((_, k) => SAYS[(pick + k) % SAYS.length]);
      const places = placeScanNotes({
        box,
        rows,
        text: quotes.join(" "),
        notes: quotes.map((quote, k) => ({ quote, say: says[k] })),
      });
      const drawn = places.flatMap((p) => [
        ...p!.underline.map(scanUnderlineShape),
        scanBadgeShape(p!.badge),
      ]);
      const layouts = layoutScanPenSays(
        places.map((p, k) => ({
          text: says[k],
          spot: p!.say,
          boxBottom: box.y + box.height,
        })),
        drawn,
      );
      // 학생 글줄 — 잉크를 센 띠(인쇄 줄에서 0.8mm 안쪽)
      const ink: ScanInkShape[] = rows.flatMap((r) =>
        r.ink && !r.margin
          ? [
              {
                points: [
                  { x: r.ink[0], y: penY(r.top, box.x, r.ink[0]) + 0.8 },
                  { x: r.ink[1], y: penY(r.top, box.x, r.ink[1]) + 0.8 },
                  { x: r.ink[1], y: penY(r.bottom, box.x, r.ink[1]) - 0.8 },
                  { x: r.ink[0], y: penY(r.bottom, box.x, r.ink[0]) - 0.8 },
                ],
                pad: 0,
              },
            ]
          : [],
      );
      const marginBottom = rows.at(-1)!.bottom;
      const blocks: ScanInkShape[] = [];
      places.forEach((place, k) => {
        const spot = place!.say;
        const layout = layouts[k];
        if (!spot || !layout) return;
        const where = `${key} 말 ${k}`;
        expect(layout.lines.join(" "), where).toBe(says[k]);
        expect(layout.size, where).toBeGreaterThan(1);
        // 빈 줄이 말마다 둘씩 남아 있으면 말은 줄지 않는다 — 작아지는 것은 칸이 글씨로 찬 때뿐
        if (!stray && count - written >= 2 * notes)
          expect(layout.size, where).toBeGreaterThanOrEqual(SCAN_SAY_MIN_MM);
        if (layout.lines.length > 1) twoLine++;
        if (layout.size < SCAN_SAY_MIN_MM) shrunk++;
        for (const shape of [...drawn, ...ink, ...blocks])
          expect(scanSayHits(spot, layout, shape), where).toBe(false);
        // 칸 오른쪽 끝 · 여백 띠 아래(문항 사이 점선)를 넘지 않는다
        const corners = scanSayCorners({ ...spot, layout });
        expect(Math.max(...corners.map((p) => p.x)), where).toBeLessThanOrEqual(
          box.x + box.width,
        );
        for (let line = 0; line < layout.lines.length; line++) {
          const x = spot.x + 6.2;
          const baseline =
            spot.baseline + line * SCAN_SAY_LEAD_MM + spot.slope * 6.2;
          expect(baseline, where).toBeLessThanOrEqual(
            penY(marginBottom, box.x, x) + 0.01,
          );
        }
        blocks.push({ points: corners, pad: 0 });
      });
    }
    // 이 표본이 두 줄 · 줄인 한 줄을 실제로 지나간다(헛돌지 않는다)
    expect(twoLine).toBeGreaterThan(0);
    expect(shrunk).toBeGreaterThan(0);
  });
});
