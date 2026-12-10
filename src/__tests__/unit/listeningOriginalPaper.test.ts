// @vitest-environment node
/**
 * 원본 연습 세트(D-166) — 문제지 한 문항 상자 안의 보기 꼴 가리기 · 그림 자를 자리 · 잉크 재기.
 * 글자와 좌표는 모두 지어낸 것이다(원본 문제지 글을 싣지 않는다).
 */
import { describe, expect, it } from "vitest";
import {
  findPictureCuts,
  inkBox,
  nonTextInkBox,
  planPaperQuestion,
  type PaperText,
} from "@/lib/english/listening/originalPaper";

const text = (str: string, x: number, y: number, width = str.length * 5) => ({
  str,
  x,
  y,
  width,
  height: 9,
});
const box = (number: number, y: number, height: number) => ({
  number,
  x: 30,
  y,
  width: 330,
  height,
});

describe("문항 상자 안의 보기 꼴", () => {
  it("번호와 글이 한 조각인 보기는 글 보기다 — 두 줄로 흘러도 잇고, 점선 줄은 줄인다", () => {
    const items: PaperText[] = [
      text("3. 짧은 대화 뒤 두 사람이 고른 것을", 32, 110),
      text("고르시오.", 40, 122),
      text("① 연두 공책", 40, 136),
      text("② 붉은 연필", 200, 136),
      text("③ 아주 긴 보기 글이 다음", 40, 150),
      text("줄로 이어진다", 52, 162),
      text("④ 7:05 p.m. ………… east door", 40, 176),
      text("⑤ 하늘색 가방", 40, 190),
    ];
    expect(planPaperQuestion(box(3, 100, 100), items)).toEqual({
      number: 3,
      choices: {
        kind: "text",
        texts: [
          "연두 공책",
          "붉은 연필",
          "아주 긴 보기 글이 다음 줄로 이어진다",
          "7:05 p.m. … east door",
          "하늘색 가방",
        ],
      },
      figure: null,
    });
  });

  it("글 보기 위에 발문과 떨어진 자리가 있으면 그 자리를 발문 그림 후보로 낸다", () => {
    const items: PaperText[] = [
      text("8. 들은 뒤 안내문 빈칸 자리의 것을 고르시오.", 32, 410),
      text("Riverside Garden Walk", 90, 440),
      text("(A)        (B)", 80, 520),
      text("① 9 a.m. …… gate", 40, 540),
      text("② 10 a.m. …… hall", 40, 554),
      text("③ 11 a.m. …… gate", 40, 568),
      text("④ 1 p.m. …… hall", 40, 582),
      text("⑤ 2 p.m. …… lake", 40, 596),
    ];
    const plan = planPaperQuestion(box(8, 400, 205), items);
    expect(plan.choices).toMatchObject({ kind: "text" });
    // 발문 끝 줄 아래 1pt ~ 첫 보기 줄 위 1pt.
    expect(plan.figure).toEqual({
      x: 30,
      y: expect.closeTo(413, 0),
      width: 330,
      height: expect.closeTo(530 - 413, 0),
    });
  });

  it("번호만 한 줄이고 그 아래가 넓으면 그림 보기다 — 번호 아래 자리와 번호 가운데를 낸다", () => {
    const items: PaperText[] = [
      text("1. 들은 뒤 내일 하늘 그림을 고르시오.", 32, 110),
      ...[60, 125, 190, 255, 320].map((x, k) => text("①②③④⑤"[k], x, 128, 9)),
    ];
    const plan = planPaperQuestion(box(1, 100, 110), items);
    expect(plan.figure).toBeNull();
    expect(plan.choices).toEqual({
      kind: "pictures",
      region: {
        x: 30,
        y: expect.closeTo(131, 0),
        width: 330,
        height: expect.closeTo(79, 0),
      },
      centers: [64.5, 129.5, 194.5, 259.5, 324.5],
    });
  });

  it("번호만 한 줄이 상자 바닥에 있으면 그림 한 장 + 소리 보기(번호만)다", () => {
    const items: PaperText[] = [
      text("6. 그림 장면에 맞는 짧은 대화를 고르시오.", 32, 410),
      ...[60, 125, 190, 255, 320].map((x, k) => text("①②③④⑤"[k], x, 585, 9)),
    ];
    const plan = planPaperQuestion(box(6, 400, 190), items);
    expect(plan.choices).toEqual({ kind: "labels", why: "spoken" });
    expect(plan.figure).toMatchObject({ x: 30, width: 330 });
    expect(plan.figure!.y).toBeCloseTo(413, 0);
    expect(plan.figure!.y + plan.figure!.height).toBeCloseTo(575, 0);
  });

  it("번호만 한 줄이 발문 바로 아래면 그림 없는 소리 보기다", () => {
    const items: PaperText[] = [
      text("10. 다섯 대화 가운데 어색한 것을 고르시오.", 32, 710),
      ...[60, 125, 190, 255, 320].map((x, k) => text("①②③④⑤"[k], x, 727, 9)),
    ];
    expect(planPaperQuestion(box(10, 700, 34), items)).toEqual({
      number: 10,
      choices: { kind: "labels", why: "spoken" },
      figure: null,
    });
  });

  it("번호만 여러 줄(표 안의 번호)이면 번호 보기이고 발문 아래 전체가 그림 후보다", () => {
    const items: PaperText[] = [
      text("12. 표를 보며 들은 뒤 고를 것을 고르시오.", 32, 110),
      text("Lamp", 150, 126),
      ...[0, 1, 2, 3, 4].flatMap((k) => [
        text("①②③④⑤"[k], 40, 142 + k * 14, 9),
        text(`Model ${k}`, 70, 142 + k * 14),
        text(`$${10 + k}`, 250, 142 + k * 14),
      ]),
    ];
    const plan = planPaperQuestion(box(12, 100, 125), items);
    expect(plan.choices).toEqual({ kind: "labels", why: "table" });
    expect(plan.figure!.y).toBeCloseTo(113, 0);
    expect(plan.figure!.y + plan.figure!.height).toBeCloseTo(225, 0);
  });

  it("묶음 안내 뒤 제 발문이 «시오»로 끝나지 않아도 안내의 끝 줄이 발문 끝이다", () => {
    const items: PaperText[] = [
      text("[19-20] 두 물음 — 이어질 말로 맞는 것을 고르시오.", 32, 410),
      text("19. Girl: ____________", 32, 428),
      ...[0, 1, 2, 3, 4].map((k) =>
        text(`${"①②③④⑤"[k]} Sure thing ${k}.`, 40, 446 + k * 14),
      ),
    ];
    const plan = planPaperQuestion(box(19, 400, 120), items);
    expect(plan.choices).toMatchObject({ kind: "text" });
    // 후보에는 답 줄이 든다 — 글자가 아닌 잉크가 없으면 도구가 그림으로 보지 않는다.
    expect(plan.figure!.y).toBeCloseTo(413, 0);
  });

  it("번호 다섯을 못 찾거나 빈 보기가 있으면 번호 보기로 내리고 까닭을 단다", () => {
    const missing = planPaperQuestion(box(4, 100, 80), [
      text("4. 들은 뒤 고르시오.", 32, 110),
      text("① 가  ② 나  ③ 다  ④ 라", 40, 126),
    ]);
    expect(missing.choices).toEqual({ kind: "labels", why: "unreadable" });
    expect(missing.figure).not.toBeNull();
    const empty = planPaperQuestion(box(5, 100, 80), [
      text("5. 들은 뒤 고르시오.", 32, 110),
      text("① 가  ② 나  ③   ④ 라  ⑤ 마", 40, 126),
    ]);
    expect(empty.choices).toEqual({ kind: "labels", why: "unreadable" });
  });

  it("발문 안의 동그라미 숫자는 보기 번호로 세지 않는다 — 보기는 발문 끝 줄 아래에서만 찾는다", () => {
    const plan = planPaperQuestion(box(7, 100, 80), [
      text("7. 들은 뒤 ①과 ② 가운데 고르시오.", 32, 110),
      text("① 가  ② 나  ③ 다  ④ 라  ⑤ 마", 40, 126),
    ]);
    expect(plan.choices).toEqual({
      kind: "text",
      texts: ["가", "나", "다", "라", "마"],
    });
  });
});

describe("그림 보기를 나눌 자리", () => {
  // 열마다 잉크가 있나(true) — 그림 다섯이 빈 열로 떨어져 있다.
  const columns = (blocks: Array<[number, number]>, width = 100) =>
    Array.from({ length: width }, (_, x) =>
      blocks.some(([a, b]) => x >= a && x < b),
    );
  it("이웃 번호 가운데 사이에서 가운데에 가장 가까운 빈 열을 자른다", () => {
    const ink = columns([
      [2, 16],
      [22, 36],
      [44, 58],
      [63, 78],
      [84, 98],
    ]);
    expect(findPictureCuts(ink, [9, 29, 51, 70, 91])).toEqual([19, 40, 60, 81]);
  });
  it("그림이 가운데에서 비켜 있어도 빈 열을 따라간다", () => {
    const ink = columns([
      [2, 26],
      [28, 36],
      [44, 58],
      [63, 78],
      [84, 98],
    ]);
    expect(findPictureCuts(ink, [9, 29, 51, 70, 91])).toEqual([27, 40, 60, 81]);
  });
  it("두 그림이 붙어 빈 열이 없으면 나누지 못한다(null)", () => {
    const ink = columns([
      [2, 16],
      [22, 58],
      [63, 78],
      [84, 98],
    ]);
    expect(findPictureCuts(ink, [9, 29, 51, 70, 91])).toBeNull();
  });
});

describe("잉크 재기", () => {
  // 0 = 검정, 255 = 흰색. 10 × 10.
  const canvas = (paint: Array<[number, number, number, number]>) => {
    const gray = new Uint8Array(100).fill(255);
    for (const [x0, y0, x1, y1] of paint)
      for (let y = y0; y < y1; y += 1)
        for (let x = x0; x < x1; x += 1) gray[y * 10 + x] = 0;
    return gray;
  };
  it("잉크 상자는 모든 잉크를 감싼다 · 잉크가 없으면 null", () => {
    expect(
      inkBox(
        canvas([
          [2, 3, 4, 5],
          [7, 1, 8, 9],
        ]),
        10,
        10,
      ),
    ).toEqual({
      x: 2,
      y: 1,
      width: 6,
      height: 8,
    });
    expect(inkBox(canvas([]), 10, 10)).toBeNull();
  });
  it("글자 상자 밖의 잉크만 그림으로 센다 — 높이 · 점 수 문턱을 넘어야 한다", () => {
    const gray = canvas([
      [1, 1, 5, 2], // 글자
      [1, 4, 9, 9], // 그림(테두리 · 사진)
    ]);
    expect(
      nonTextInkBox(gray, 10, 10, [{ x: 0, y: 0, width: 6, height: 3 }], {
        minHeight: 3,
        minPixels: 10,
      }),
    ).toEqual({ x: 1, y: 4, width: 8, height: 5 });
    // 가로줄 하나(답 줄 밑줄)는 높이가 모자라 그림이 아니다.
    expect(
      nonTextInkBox(canvas([[0, 5, 10, 6]]), 10, 10, [], {
        minHeight: 3,
        minPixels: 5,
      }),
    ).toBeNull();
    // 글자 상자 안의 잉크뿐이면 그림이 아니다.
    expect(
      nonTextInkBox(
        canvas([[1, 1, 5, 2]]),
        10,
        10,
        [{ x: 0, y: 0, width: 6, height: 3 }],
        {
          minHeight: 1,
          minPixels: 1,
        },
      ),
    ).toBeNull();
  });
});
