// @vitest-environment node
/**
 * 보기마다 그림인 객관식(`HighCase.choiceFigures`) — 본보기 «다음 중 함수의 그래프인 것은?»(시험용 · 유형 목록 밖).
 * 보기 글은 «[그림]», 그림과 정답 번호가 함께 놓이고, 검산은 그림을 다시 읽어 조건을 만족하는 그림이 하나뿐이고 그것이
 * 정답 번호인지 본다. 보기 그림의 내용은 같은 문항 열쇠에 들어간다. 이 칸이 없는 문항은 바뀌지 않는다.
 */
import { describe, expect, it } from "vitest";
import type { ExamStudyDraft } from "@/contracts/examStudy.contract";
import { choiceTwin, highItemFamilies } from "@/lib/examStudy/families/high";
import { createHighItemFamily } from "@/lib/examStudy/families/high/family";
import { choiceFigureKey } from "@/lib/examStudy/families/high/figureKey";
import { lookAt, Taken } from "@/lib/examStudy/families/high/more";
import { plot } from "@/lib/examStudy/families/high/plot";
import { contentDigest } from "@/lib/examStudy/identity";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { planChoiceFigures } from "@/lib/problem/choiceFigureIndex";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { mutations } from "../../../scripts/qa/high-items/mutations";
import {
  choiceFigureSample,
  isFunctionGraph,
  SAMPLE_FIGURES,
  SAMPLE_LESSON,
} from "../helpers/highChoiceFigureSample";

const LESSON = SAMPLE_LESSON;
const family = (figures = SAMPLE_FIGURES) =>
  createHighItemFamily(LESSON, choiceFigureSample(figures));
const errorsOf = (draft: ExamStudyDraft, f = family()) =>
  f.verify(draft).errors;
const LINE = plot({
  equal: true,
  reach: [
    [-3, -3],
    [3, 3],
  ],
  curves: [{ c: [1, 0], on: [-3, 3] }],
});

describe("보기마다 그림인 객관식", () => {
  it("판정은 그림에서 다시 읽는다 — 다섯 가운데 함수의 그래프는 하나", () => {
    expect(SAMPLE_FIGURES.map(isFunctionGraph)).toEqual([
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(isFunctionGraph(LINE)).toBe(true);
  });

  it("보기 글은 «[그림]»이고, 정답 그림이 정답 번호 자리에 선다 · 지면이 그림을 번호 칸에 넣는 꼴이다", () => {
    const f = family();
    const d = f.generate(0, 0);
    const { choices } = parseProblemContent(d.content);
    expect(choices).toEqual(Array(5).fill("[그림]"));
    expect(planChoiceFigures(5, [1, 2, 3, 4, 5], choices)).not.toBeNull();
    const at = (CHOICE_MARKS as readonly string[]).indexOf(d.answer);
    expect(at).toBeGreaterThanOrEqual(0);
    expect(d.choiceFigureSpecs).toHaveLength(5);
    expect(d.choiceFigureSpecs![at]).toEqual(SAMPLE_FIGURES[0]);
    // 나머지는 오답의 차례대로
    expect(d.choiceFigureSpecs!.filter((_, i) => i !== at)).toEqual(
      SAMPLE_FIGURES.slice(1),
    );
    expect(f.verify(d)).toMatchObject({ valid: true });
  });

  it("그림과 정답 번호가 따로 움직이면 검산에서 막힌다", () => {
    const d = family().generate(0, 0);
    const at = (CHOICE_MARKS as readonly string[]).indexOf(d.answer);
    const other = (at + 1) % 5;
    // 정답 번호만 옮긴다
    expect(errorsOf({ ...d, answer: CHOICE_MARKS[other]! })[0]).toMatch(
      "정답 번호와 조건을 만족하는 보기 그림이 다릅니다",
    );
    // 그림만 맞바꾼다
    const swapped = [...d.choiceFigureSpecs!];
    [swapped[at], swapped[other]] = [swapped[other]!, swapped[at]!];
    expect(errorsOf({ ...d, choiceFigureSpecs: swapped })).not.toEqual([]);
    // 그림을 빼면 유형과 맞지 않는다
    expect(errorsOf({ ...d, choiceFigureSpecs: undefined })[0]).toMatch(
      "보기 그림이 유형과 맞지 않습니다",
    );
  });

  it("조건을 만족하는 그림이 둘이거나, 같은 그림이 있거나, 그림이 검사에 걸리면 막힌다", () => {
    const two = family([...SAMPLE_FIGURES.slice(0, 4), LINE]);
    expect(errorsOf(two.generate(0, 0), two)[0]).toMatch(
      "조건을 만족하는 보기 그림이 2개입니다",
    );
    const twin = family([...SAMPLE_FIGURES.slice(0, 4), SAMPLE_FIGURES[1]!]);
    expect(errorsOf(twin.generate(0, 0), twin)[0]).toMatch(
      "보기 그림 가운데 같은 것이 있습니다",
    );
    // 점 하나가 더 찍힌 그림 — 판정이 읽은 것(점 없음)과 그림이 다르다
    const dotted = plot({
      equal: true,
      reach: [
        [-3, -3],
        [3, 3],
      ],
      circles: [{ center: [0, 0], r: 2 }],
      dots: [{ at: [1, 1] }],
    });
    const faulty = family([...SAMPLE_FIGURES.slice(0, 4), dotted]);
    expect(errorsOf(faulty.generate(0, 0), faulty)[0]).toMatch(
      "보기 그림이 조건과 다릅니다",
    );
  });

  it("보기 그림의 내용이 같은 문항 열쇠 · 출제의 내용 지문 · 조건에 들어간다", () => {
    const a = choiceFigureSample();
    const b = choiceFigureSample([...SAMPLE_FIGURES.slice(0, 4), LINE]);
    const [la, lb] = [lookAt(a, [])!, lookAt(b, [])!];
    expect(la.stem).toBe(lb.stem);
    const t = new Taken();
    t.add(la);
    expect(t.has(lb)).toBe(false);
    // 오답 그림의 차례만 바꾸면 같은 문항이다
    const c = choiceFigureSample([
      SAMPLE_FIGURES[0]!,
      ...SAMPLE_FIGURES.slice(1).reverse(),
    ]);
    expect(t.has(lookAt(c, [])!)).toBe(true);
    const [da, db] = [
      family().generate(0, 0),
      family([...SAMPLE_FIGURES.slice(0, 4), LINE]).generate(0, 0),
    ];
    expect(contentDigest(da)).not.toBe(contentDigest(db));
    expect(da.parameters).not.toEqual(db.parameters);
    // 크기 · 보이는 범위만 다른 그림은 같은 내용이다
    const wide = plot({
      equal: true,
      reach: [
        [-4, -4],
        [4, 4],
      ],
      circles: [{ center: [0, 0], r: 2 }],
    });
    expect(choiceFigureKey(wide)).toBe(choiceFigureKey(SAMPLE_FIGURES[1]));
  });

  it("같은 보기 · 같은 정답의 열쇠는 «[그림]»이나 정답의 이름이 아니라 그림으로 갈린다", () => {
    const other = [LINE, ...SAMPLE_FIGURES.slice(1)];
    const twin = (figures: typeof SAMPLE_FIGURES) =>
      choiceTwin(family(figures).generate(0, 0));
    expect(twin(SAMPLE_FIGURES)).toBe(twin(SAMPLE_FIGURES));
    expect(twin(SAMPLE_FIGURES)).not.toBe(twin(other));
    const answer = (figures: typeof SAMPLE_FIGURES) => {
      const s = choiceFigureSample(figures);
      return lookAt(s, s.args[0])!.answer;
    };
    expect(answer(SAMPLE_FIGURES)).toBe(choiceFigureKey(SAMPLE_FIGURES[0]));
    expect(answer(other)).toBe(choiceFigureKey(LINE));
  });

  it("변조 검사는 보기 그림이 다섯 다 다르면 «값이 같은 보기»라 하지 않고, 같은 그림이 있으면 잡는다", () => {
    const f = family();
    const d = f.generate(0, 0);
    const run = (draft: ExamStudyDraft) => mutations(f, [draft]);
    expect(run(d)).not.toContain("값이 같은 보기");
    const same = d.choiceFigureSpecs!.map((x, i, all) =>
      i === 4 ? all[3] : x,
    );
    expect(run({ ...d, choiceFigureSpecs: same })).toContain("값이 같은 보기");
  });

  it("이 칸이 없는 공개한 객관식은 보기 그림 칸 · 조건의 그림 지문이 없다", () => {
    let n = 0;
    for (const f of highItemFamilies()) {
      if (f.formats[0] !== "객관식") continue;
      const d = f.generate(0, 0);
      expect("choiceFigureSpecs" in d).toBe(false);
      expect("figures" in d.parameters).toBe(false);
      n++;
    }
    expect(n).toBeGreaterThan(100);
  });
});
