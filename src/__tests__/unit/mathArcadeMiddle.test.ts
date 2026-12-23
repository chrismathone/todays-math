import { beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import katex from "katex";
import { arithmeticV2Definitions } from "@/lib/arithmetic-v2/registry";
import { BLANK_TREE } from "@/lib/concept-blank/sections";
import { answerChoices, latexSignature } from "@/lib/math-arcade/answerChoices";
import { arcadeBoardDeck } from "@/lib/math-arcade/boardCards";
import { getConceptBlankGradeBank } from "@/lib/concept-blank/bank/runtime";
import { EXAMPLE_CONCEPTS } from "@/lib/math-arcade/exampleConcepts";
import { buildArcadePool } from "@/lib/math-arcade/pool";
import { boardStart, pickBoardCards } from "@/lib/math-arcade/board";
import {
  buildArcadeCalcPool,
  calcChapterKey,
} from "@/lib/math-arcade/calcStandard";
import {
  drillEntry,
  judgeDrill,
  pickDrillRound,
  type DrillItem,
} from "@/lib/math-arcade/drill";
import { buildArcadeDrillPool } from "@/lib/math-arcade/drillStandard";
import { drillWhy } from "@/lib/math-arcade/drillWhy";
import {
  entryAnswer,
  entryNext,
  entryStart,
  entrySummary,
  readNumber,
} from "@/lib/math-arcade/entry";
import {
  ARCADE_EXAMPLES,
  exampleItems,
  judgeExample,
} from "@/lib/math-arcade/examples";
import { rainStart, rainTick } from "@/lib/math-arcade/rain";
import { arcadeRng } from "@/lib/math-arcade/rng";
import { updateWeakKinds } from "@/lib/math-arcade/weak";

const chapters = BLANK_TREE.filter((node) =>
  node.grade.startsWith("중"),
).flatMap((node) => node.chapters.map((chapter) => chapter.key));
const pools = new Map<string, DrillItem[]>();
beforeAll(() => {
  for (const key of chapters) pools.set(key, buildArcadeDrillPool(key, 7));
}, 240_000);
const all = () => [...pools.values()].flat();
const renders = (text: string) => {
  for (const match of text.matchAll(/\$([^$]+)\$/g))
    katex.renderToString(match[1]!, { throwOnError: true, strict: false });
};

describe("중등 대단원의 유형 계산", () => {
  it("24개 대단원 전부에 그 단원의 유형이 선다", () => {
    expect(chapters).toHaveLength(24);
    for (const key of chapters) {
      const kinds = new Set(pools.get(key)!.map((item) => item.kind));
      // 연산대장에 «기본 도형» 유형은 평행선의 각 하나뿐이다 — 유형이 늘면 이 수를 올린다
      expect(kinds.size, key).toBeGreaterThanOrEqual(
        key === "중1::5. 기본 도형" ? 1 : 5,
      );
      expect(pools.get(key)!.length, key).toBeGreaterThanOrEqual(10);
    }
  });
  it("중등 유형을 하나도 빠뜨리지 않는다", () => {
    const have = new Set(all().map((item) => item.kind));
    const lost = arithmeticV2Definitions()
      .filter((type) => type.grade.startsWith("중") && !have.has(type.id))
      .map((type) => type.id);
    expect(lost).toEqual([]);
  });
  it("닮음은 «도형의 닮음»과 «닮음의 활용»으로 나뉜다", () => {
    const of = (id: string) =>
      calcChapterKey(arithmeticV2Definitions().find((t) => t.id === id)!);
    expect(of("m2-similarity-perimeter")).toBe("중2::6. 도형의 닮음");
    expect(of("m2-triangle-midsegment")).toBe("중2::7. 닮음의 활용");
    expect(of("m2-same-height-area-ratio")).toBe("중2::5. 도형의 성질");
  });
  it("물음 · 답 칸 · 푸는 길이 모두 있고 수식이 조판된다", () => {
    for (const item of all()) {
      expect(item.lines.length + (item.svg ? 1 : 0), item.id).toBeGreaterThan(
        0,
      );
      expect(item.lines.map((line) => line.text).join(), item.id).not.toMatch(
        /underline|\[그림|undefined|답:/,
      );
      expect(item.why, item.id).not.toBe("");
      for (const text of [
        ...item.lines.map((line) => line.text),
        item.correct,
        item.why,
        ...(item.choices ?? []).map((choice) => `$${choice}$`),
      ])
        renders(text);
      if (item.svg) expect(item.svg).toMatch(/^<svg/);
    }
  });
  it("정답은 맞고, 보기 넷은 값이 서로 다르다", () => {
    for (const item of all()) {
      if (item.answer) {
        const given = item.answer.values.map(([n, d]) =>
          d === "1" ? n : `${n}/${d}`,
        );
        const verdict = judgeDrill(item, given);
        // 소수 답은 분모가 10의 거듭제곱이라 약분 전 꼴일 수 있다 — 소수로 쓰면 맞다
        if (verdict.kind === "form")
          expect(
            judgeDrill(
              item,
              item.answer.values.map(([n, d]) => String(Number(n) / Number(d))),
            ).kind,
            item.id,
          ).toBe("right");
        else expect(verdict.kind, item.id).toBe("right");
        expect(
          judgeDrill(
            item,
            given.map(() => "987654"),
          ).kind,
        ).toBe("wrong");
      } else {
        expect(item.choices, item.id).toHaveLength(4);
        const values = item.choices!.map((each) =>
          // 단위 앞의 괄호는 묶는 표시일 뿐이다
          latexSignature(each.replace(/^\\left\((.+)\\right\)(?=\\,)/, "$1")),
        );
        expect(values, item.choices!.join(" | ")).not.toContain(null);
        expect(new Set(values).size, item.choices!.join(" | ")).toBe(4);
        expect(`$${item.choices![item.answerIndex!]}$`).toBe(item.correct);
      }
    }
  });
  it("중등 유형 전부에 푸는 길이 있다", () => {
    for (const type of arithmeticV2Definitions())
      if (type.grade.startsWith("중")) {
        expect(drillWhy(type.id), type.id).not.toBe("");
        renders(drillWhy(type.id));
      }
  });
  it("같은 씨앗은 같은 재료", () => {
    const key = "중3::5. 삼각비";
    expect(buildArcadeDrillPool(key, 7)).toEqual(pools.get(key));
  });
});

describe("보기 넷", () => {
  it("길이 · 넓이에 음수 보기를 내지 않는다", () => {
    for (const item of all())
      if (item.choices && item.unit)
        expect(item.choices.join(" "), item.id).not.toMatch(/(^| )-/);
    for (let seed = 0; seed < 50; seed++)
      for (const latex of ["22\\pi", "\\sqrt{290}", "2\\sqrt{39}"]) {
        const made = answerChoices(latex, [], arcadeRng(seed), true)!;
        expect(made.choices.join(" ")).not.toContain("-");
        expect(new Set(made.choices.map(latexSignature)).size).toBe(4);
      }
  });
  it("부호와 수를 같이 바꿔도 옛 숫자가 남지 않는다", () => {
    for (let seed = 0; seed < 50; seed++)
      for (const choice of answerChoices("6x", [], arcadeRng(seed))!.choices)
        expect(choice).toMatch(/^-?(3|6|7|12)x$/);
  });
  it("정답 자리와 «가장 많이 닮은 보기»로 답을 고를 수 없다", () => {
    const places = [0, 0, 0, 0];
    for (let seed = 0; seed < 400; seed++) {
      const made = answerChoices("x^{2} + 3x - 10", [], arcadeRng(seed))!;
      places[made.answerIndex]!++;
    }
    for (const count of places) expect(count).toBeGreaterThan(60);
  });
  it("같은 값의 다른 꼴은 같다고 본다", () => {
    expect(latexSignature("(x - 4)(x + 6)")).toBe(
      latexSignature("(x + 6)(x - 4)"),
    );
    expect(latexSignature("x \\ge 3")).not.toBe(latexSignature("x \\gt 3"));
    expect(latexSignature("\\알수없음")).toBeNull();
  });
});

describe("답 읽기", () => {
  const item: DrillItem = {
    id: "a",
    kind: "k",
    label: "",
    lines: [{ text: "물음" }],
    unit: "cm²",
    correct: "",
    why: "",
    answer: { values: [["-3", "4"]] },
  };
  it("분수 · 소수 · 단위 · 여러 가지 빼기 부호를 받는다", () => {
    for (const given of ["-3/4", "−3/4", " - 3 / 4 cm²", "-0.75", "3/-4"])
      expect(judgeDrill(item, [given]).kind, given).toBe("right");
    expect(judgeDrill(item, ["3/4"]).kind).toBe("wrong");
  });
  it("약분 안 한 답 · 못 읽는 답은 틀림이 아니라 다시 쓰게 한다", () => {
    expect(judgeDrill(item, ["-6/8"]).kind).toBe("form");
    expect(judgeDrill(item, ["모름"]).kind).toBe("form");
    expect(readNumber("1/0")).toBeNull();
  });
});

describe("한 판", () => {
  const round = (weak = {}) =>
    pickDrillRound(
      pools.get("중1::2. 정수와 유리수")!.map(drillEntry),
      weak,
      3,
    );
  it("열 문항이 서로 다른 유형이고 약한 유형이 반드시 든다", () => {
    const kinds = round().map((item) => item.kind);
    expect(new Set(kinds).size).toBe(10);
    const absent = pools
      .get("중1::2. 정수와 유리수")!
      .map((item) => item.kind)
      .filter((kind) => !kinds.includes(kind));
    expect(absent.length).toBeGreaterThan(0);
    expect(round({ [absent[0]!]: 2 }).map((item) => item.kind)).toContain(
      absent[0],
    );
  });
  it("모르겠다고 한 유형을 두 문항 뒤에 다른 문항으로 다시 묻는다", () => {
    const pool = pools.get("중1::2. 정수와 유리수")!.map(drillEntry);
    let state = entryStart(round());
    const missed = state.items[0]!;
    state = entryNext(entryAnswer(state, null, 10), pool);
    expect(state.items).toHaveLength(10);
    expect(state.items[2]!.kind).toBe(missed.kind);
    expect(state.items[2]!.id).not.toBe(missed.id);
    expect(entrySummary("drill", state).results).toEqual([
      { kind: missed.kind, label: missed.label, right: false },
    ]);
  });
  it("다시 쓰게 하는 답은 채점하지 않는다", () => {
    const item = drillEntry(all().find((each) => each.answer)!);
    const state = entryAnswer(
      entryStart([item]),
      item.fields.map(() => "가"),
      1,
    );
    expect(state.phase).toBe("asking");
    expect(state.notice).toBeTruthy();
    expect(state.answers).toHaveLength(0);
  });
  it("틀린 유형은 두 번 이어 맞혀야 풀린다", () => {
    let weak = updateWeakKinds({}, [{ kind: "a", right: false }]);
    weak = updateWeakKinds(weak, [{ kind: "a", right: true }]);
    expect(weak).toEqual({ a: 1 });
    expect(updateWeakKinds(weak, [{ kind: "a", right: true }])).toEqual({});
  });
});

describe("예·반례 쓰기", () => {
  it("24개 대단원마다 다섯 문항 이상", () => {
    expect(Object.keys(ARCADE_EXAMPLES).sort()).toEqual([...chapters].sort());
    for (const key of chapters)
      expect(ARCADE_EXAMPLES[key]!.length, key).toBeGreaterThanOrEqual(5);
  });
  it("맞는 예는 맞고 안 되는 답은 틀리다", () => {
    for (const [key, specs] of Object.entries(ARCADE_EXAMPLES))
      for (const spec of specs) {
        renders(spec.ask);
        renders(spec.why);
        for (const [rows, kind] of [
          [spec.eg, "right"],
          [spec.no, "wrong"],
        ] as const)
          for (const row of rows) {
            expect(row, spec.ask).toHaveLength(spec.labels.length);
            expect(
              judgeExample(spec, row).kind,
              `${key} ${spec.ask} ${row}`,
            ).toBe(kind);
          }
      }
  });
  it("초등 단원에는 아직 없다", () => {
    expect(exampleItems("초5::1-2 약수와 배수", "약수와 배수")).toEqual([]);
  });
  it("문항마다 그 단원의 개념 하나가 은행의 뜻 문장으로 붙는다", () => {
    for (const [key, specs] of Object.entries(ARCADE_EXAMPLES)) {
      const { exampleConcepts = [] } = buildArcadePool(
        getConceptBlankGradeBank(key.split("::")[0]!),
        key,
      );
      expect(exampleConcepts, key).toHaveLength(specs.length);
      // «-» 는 알맞은 개념 문장이 은행에 없다고 적어 둔 자리다
      const ids = EXAMPLE_CONCEPTS[key]!.split(" ");
      exampleConcepts.forEach((concept, i) => {
        if (ids[i] === "-") return;
        expect(concept, `${key} ${ids[i]}`).not.toBeNull();
        expect(concept!.text).not.toContain("$$");
      });
    }
  });
});

describe("복습판 · 산성비의 단원 재료", () => {
  it("모든 중등 대단원이 5×5 판을 채우고 첫 아홉 칸에 그 단원 카드가 다 든다", () => {
    for (const key of chapters) {
      const { cards, lead } = arcadeBoardDeck(key);
      expect(cards, key).toHaveLength(25);
      expect(lead, key).toBeGreaterThan(0);
      expect(new Set(cards.map((card) => card.id)).size).toBe(25);
      const own = cards.slice(0, lead).map((card) => card.id);
      const board = boardStart(pickBoardCards(cards, 5, lead), 5, "easy");
      const shown = board.cells.map((cell) => cell!.card.id);
      expect(shown.filter((id) => own.includes(id)).length, key).toBe(
        Math.min(9, lead),
      );
    }
  });
  it("뒤 단원의 카드는 넣지 않는다", () => {
    const names = arcadeBoardDeck("중2::1. 수와 식").cards.map((c) => c.name);
    expect(names).not.toContain("피타고라스 정리");
    expect(names).not.toContain("제곱근");
  });
  it("산성비가 단원의 식만 내리고 보기 넷에 답이 있다", () => {
    const pool = buildArcadeCalcPool("중1::2. 정수와 유리수").filter((item) =>
      Number.isInteger(item.answer),
    );
    expect(pool.length).toBeGreaterThan(70);
    const texts = new Set(pool.map((item) => item.text));
    let state = rainStart("중1", 3, "choice", "easy", pool);
    for (let i = 0; i < 20; i++) {
      state = rainTick(state, 1000);
      for (const { item } of state.drops) {
        expect(texts.has(item.text)).toBe(true);
        expect(new Set(item.choices).size).toBe(4);
        expect(item.choices[item.answerIndex]).toBe(item.answer);
      }
    }
  });
});

describe("독립 검산에서 나온 것 (2026-12-23)", () => {
  const byKind = (key: string, kind: string) =>
    buildArcadeDrillPool(key, 3).filter((item) => item.kind === kind);

  it("평균이 같아도 분산이 같은 다른 자료면 맞다", () => {
    const spec = ARCADE_EXAMPLES["중3::7. 통계"]![4]!;
    expect(judgeExample(spec, ["5/7", "27/7", "31/7"]).kind).toBe("right");
    expect(judgeExample(spec, ["5", "1", "3"]).kind).toBe("wrong");
  });
  it("셈의 오차는 봐주고 큰 수의 1 차이는 가른다", () => {
    const judge = (key: string, at: number, given: string[]) =>
      judgeExample(ARCADE_EXAMPLES[key]![at]!, given).kind;
    expect(judge("중3::7. 통계", 4, ["1001.1", "1003.1", "1005.1"])).toBe(
      "right",
    );
    expect(judge("중2::8. 피타고라스 정리", 4, ["1", "40000", "40000"])).toBe(
      "right",
    );
    expect(judge("중3::3. 이차방정식", 1, ["100000", "2500000001"])).toBe(
      "wrong",
    );
  });
  it("중2 평행이동은 y축 방향만 낸다", () => {
    const items = byKind("중2::4. 함수", "m2-fd-linear-translation");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items)
      expect(item.lines.map((line) => line.text).join()).not.toContain("$x$축");
  });
  it("두 항인 길이는 괄호로 묶고 단위를 붙인다", () => {
    const items = byKind("중1::6. 평면도형", "m1-sector-perimeter");
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.correct).toMatch(/^\$\\left\(.+\\right\)\\,/);
      // 정답만 괄호가 있으면 모양으로 고른다
      for (const each of item.choices!) expect(each).toMatch(/^\\left\(/);
      expect(`$${item.choices![item.answerIndex!]}$`).toBe(item.correct);
    }
  });
  it("그 학년에서 안 쓰는 말이 없다", () => {
    for (const key of Object.keys(ARCADE_EXAMPLES))
      for (const item of buildArcadeDrillPool(key, 3))
        expect(
          [item.label, ...item.lines.map((line) => line.text)].join(" "),
        ).not.toMatch(key.startsWith("중1") ? /대칭이동|함숫값/ : /실근/);
  });
});
