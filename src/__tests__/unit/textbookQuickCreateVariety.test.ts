// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { TextbookActivity } from "@/contracts/textbookSemantic.contract";
import {
  selectLessonProblems,
  textbookVarietyKeys,
  verifiedExamplePairKey,
  type LessonProblem,
} from "@/lib/textbook/server/quickCreate/variety";

function row(
  id: string,
  content: string,
  extra: Partial<LessonProblem> = {},
): LessonProblem {
  return {
    id,
    unitId: "unit",
    content,
    familyKey: null,
    difficulty: "기본",
    problemType: "개념",
    questionType: "단답형",
    answer: "3",
    solution: "풀이",
    ...extra,
  };
}
function select(
  rows: readonly LessonProblem[],
  activities: TextbookActivity[],
  count: number,
  difficulties = ["기본", "응용"],
) {
  return selectLessonProblems({
    rows,
    activities,
    problemCountPerUnit: count,
    difficulties,
  });
}
const ids = (plan: ReturnType<typeof select>) =>
  plan.selected.map((entries) => entries.map(({ row }) => row.id));
const tierList = (plan: ReturnType<typeof select>) =>
  plan.selected.map((entries) => entries.map(({ row }) => row.difficulty));
const stem = (content: string) =>
  textbookVarietyKeys(row("p", content)).stemKey;
const aliasUnit = "82399e51-340d-4165-b016-3e941e65f810";
const canonical = "mid:3-1|이차방정식의 풀이|06";
const alias = "mid:중3|이차방정식의 풀이::중3|인수분해";

describe("textbook variety evidence", () => {
  it("uses reviewed per-unit aliases to block repeats but never to manufacture a pair", () => {
    const a = row("a", "인수분해하여 풀어라.", {
      unitId: aliasUnit,
      familyKey: canonical,
    });
    const b = row("b", "두 근을 구하시오.", {
      unitId: aliasUnit,
      familyKey: alias,
    });
    expect(textbookVarietyKeys(a).familyId).toEqual(
      textbookVarietyKeys(b).familyId,
    );
    expect(verifiedExamplePairKey(a)).not.toEqual(verifiedExamplePairKey(b));
    expect(ids(select([a, b], ["practice"], 2))).toEqual([["a"]]);
    expect(ids(select([a, b], ["workedExamples"], 2))).toEqual([[]]);
    expect(
      ids(
        select(
          [a, b].map((item) => ({ ...item, unitId: "other" })),
          ["practice"],
          2,
        ),
      ),
    ).toEqual([["a", "b"]]);
    expect(textbookVarietyKeys({ ...a, unitId: "other" }).stemKey).not.toBe(
      textbookVarietyKeys(a).stemKey,
    );
  });

  it.each([
    [
      "사과 $12$개를 $3$명에게 똑같이 나눕니다.",
      "사과 20개를 5명에게 똑같이 나눕니다.",
    ],
    ["$x+3=7$ 의 해를 구하시오.", "$x + 14 = 29$ 의 해를 구하시오."],
    ["$3$과 $5$의 합", "$4$와 $7$의 합"],
    ["$2.5 \\times 3.45$의 값은?", " 4.75 × 6.2의 값은? "],
    ["$\\frac{1}{4}+\\frac{2}{4}$", "$\\dfrac{2}{7} + \\dfrac{3}{7}$"],
    ["$3/4 - 1/3$", "$5/6 - 7/9$"],
    ["$3/4 - 1/3$", "$\\frac{5}{6} - \\frac{7}{9}$"],
    ["$x^{2}+4$", "$x^2+5$"],
    [
      "$3x=12$에서 $x$의 값은?",
      "$4x=20$에서 $x$의 값은?\n① 1\n② 2\n③ 3\n④ 4\n⑤ 5",
    ],
  ])("recognizes a change of values in %s", (a, b) => {
    expect(stem(a)).toBe(stem(b));
  });

  it.each([
    ["$2x+3$", "$2+x^3$"],
    ["$x^2+4$", "$x^3+5$"],
    ["$8 - 3$", "$3 - 8$"],
    ["$8 \\div 4$", "$4 \\div 8$"],
    ["2차방정식을 풀어라.", "3차방정식을 풀어라."],
    ["$\\sqrt[3]{8}$", "$\\sqrt[4]{16}$"],
    ["$3-x$", "$x-3$"],
    ["$x-3$", "$x+3$"],
    ["$(2+3)\\times4$", "$2+3\\times4$"],
    ["$\\frac{x}{2}$", "$\\frac{2}{x}$"],
    ["$\\frac{1}{4}+\\frac{2}{4}$", "$\\frac{1}{4}+\\frac{2}{5}$"],
    ["$1/3$", "$3/1$"],
    ["$1/3 - 1/4$", "$1/4 - 1/3$"],
    ["$\\frac{2}{5} \\div \\frac{1}{4}$", "$\\frac{1}{4} \\div \\frac{2}{5}$"],
    ["$12$ 이상", "$15$ 초과"],
    ["$3$개씩 나눕니다.", "$4$명에게 나눕니다."],
    [
      "옳은 것을 고르시오. ① $x+3$ ② $x-3$",
      "옳은 것을 고르시오. ① $x-3$ ② $x+3$",
    ],
  ])("retains the structure and meaning of %s", (a, b) => {
    expect(stem(a)).not.toBe(stem(b));
  });

  it("keeps independent missing keys and figure conditions, blocking repeated visible questions and ids", () => {
    const content = "그림에서 직각을 찾으시오.";
    const inputs = [
      row("a", content, { figureSvg: "<svg>A</svg>" }),
      row("b", content, { familyKey: " ", figureSvg: "<svg>B</svg>" }),
      row("c", content, {
        familyKey: "solo:c",
        figureUrls: ["/figures/C.png"],
      }),
      row("d", content, { familyKey: null, figureUrls: ["/figures/D.png"] }),
      row("e", content, { familyKey: "elem:other", figureSvg: "<svg>A</svg>" }),
      row("f", content, { familyKey: "", figureUrls: ["/figures/D.png"] }),
      row("a", "같은 아이디의 다른 내용", { familyKey: "elem:x" }),
    ];
    expect(ids(select(inputs, ["practice"], 7))).toEqual([
      ["a", "b", "c", "d"],
    ]);
  });
});

describe("selectLessonProblems", () => {
  it("shares both constraints across activities and never fills a shortage with numeric siblings", () => {
    const rows = [
      row("a", "원의 반지름이 $4$일 때 넓이는?", { familyKey: "elem:circle" }),
      row("b", "원의 둘레를 구하시오.", {
        familyKey: " elem:circle ",
        difficulty: "응용",
      }),
      row("c", "원의 반지름이 $7$일 때 넓이는?", { familyKey: "elem:area" }),
      row("d", "원의 반지름이 $8$일 때 넓이는?", { familyKey: null }),
      row("e", "지름으로 반지름을 구하시오.", { difficulty: "응용" }),
    ];
    const plan = select(rows, ["practice", "review", "assessment"], 4);
    expect(plan.remaining).toBe(1);
    expect(plan.blocked).toContain(true);
    const picked = plan.selected
      .flat()
      .map(({ row }) => textbookVarietyKeys(row));
    expect(new Set(picked.map((item) => item.stemKey)).size).toBe(3);
    expect(new Set(picked.map((item) => item.familyId)).size).toBe(3);
    expect(ids(plan).flat()).toEqual(expect.arrayContaining(["b", "e"]));
  });

  it("uses an adjacent verified pair once, charges both seats, and locks both of its stems", () => {
    const pair = { familyKey: "mid:one" };
    const rows = [
      row("a", "$x+3=7$", pair),
      row("b", "$x-3=7$", pair),
      row("c", "$x+5=9$", { ...pair, solution: null }),
      row("d", "$x-5=12$"),
      row("e", "$x+6=13$"),
      row("f", "$2x=8$"),
    ];
    const plan = select(rows, ["workedExamples", "practice"], 6);
    expect(ids(plan)).toEqual([["a", "b"], ["f"]]);
    expect(plan.selected[0]).toMatchObject([
      { pair: 0, example: true },
      { pair: 0, example: false },
    ]);
    expect(plan.remaining).toBe(3);
    expect(plan.blocked).toEqual([false, true]);
    const alternate = select(
      rows.map((r) => ({ ...r, solution: "풀이" })),
      ["workedExamples", "practice"],
      6,
    );
    expect(ids(alternate)[0]).toEqual(["a", "c"]);
    expect(ids(alternate)[1].sort()).toEqual(["d", "f"]);
  });

  it("does not pair missing solutions, equal texts, mismatched formats, types, tiers or unverified families", () => {
    const first = row("first", "$x+3=7$", { familyKey: "mid:balance" });
    for (const change of [
      { solution: " " },
      { content: "  $x+3=7$ " },
      { questionType: "서술형" },
      { problemType: "활용" },
      { difficulty: "응용" },
      { familyKey: "mid:other" },
      { id: "first" },
      { unitId: "other" },
    ]) {
      const other = { ...first, id: "other", content: "$x+4=12$", ...change };
      expect(select([first, other], ["workedExamples"], 2).remaining).toBe(2);
    }
    for (const familyKey of [null, "", "solo:p", "book:one", "mid: "])
      expect(verifiedExamplePairKey({ ...first, familyKey })).toBeNull();
  });

  it("preserves the only descriptive pair and puts an actual word problem into reasoning", () => {
    const pair = { familyKey: "mid:proof", questionType: "서술형" };
    const rows = [
      row("a", "$x+3=7$의 풀이를 설명하세요.", pair),
      row("b", "$x+4=12$의 풀이를 설명하세요.", pair),
      row("c", "각의 크기를 설명하세요.", { questionType: "서술형" }),
      row("d", "거리와 시간으로 속력을 구하시오.", { problemType: "활용" }),
      row("e", "단위를 쓰시오."),
    ];
    const plan = select(
      rows,
      ["workedExamples", "practice", "reasoning", "written"],
      5,
    );
    expect(ids(plan)).toEqual([["a", "b"], ["e"], ["d"], ["c"]]);
    expect(plan.quota).toEqual([2, 1, 1, 1]);
  });

  it("moves an earlier pair when it took the only family eligible for writing", () => {
    const pair = { familyKey: "mid:proof", questionType: "서술형" };
    const alt = { familyKey: "mid:angle" };
    const rows = [
      row("a", "풀이 $3$", pair),
      row("b", "풀이 $4$", pair),
      row("c", "각 $30$", alt),
      row("d", "각 $60$", alt),
      row("e", "속력", { problemType: "활용" }),
    ];
    expect(
      ids(select(rows, ["workedExamples", "reasoning", "written"], 4)),
    ).toEqual([["c", "d"], ["e"], ["a"]]);
  });

  it("reserves the second complete pair before generic activities split it into a single", () => {
    const rows = ["넓이", "길이"].flatMap((name) =>
      [1, 2].map((n) => row(name + n, name + n, { familyKey: "mid:" + name })),
    );
    const plan = select(
      [...rows, row("c", "높이")],
      ["workedExamples", "practice", "review"],
      12,
    );
    expect(ids(plan)).toEqual([
      ["넓이1", "넓이2", "길이1", "길이2"],
      ["c"],
      [],
    ]);
    expect(plan.remaining).toBe(7);
  });

  it("can move a conflicting stem within the pair itself", () => {
    const pair = { familyKey: "mid:geometry" };
    const rows = [
      row("a", "넓이 $3$", pair),
      row("b", "높이 $4$", pair),
      row("c", "둘레 $5$", pair),
      row("d", "넓이 $6$", { questionType: "서술형" }),
    ];
    expect(ids(select(rows, ["workedExamples", "written"], 3))).toEqual([
      ["b", "c"],
      ["d"],
    ]);
  });

  it("can split shared stems between two pairs when the first two members of either pair conflict", () => {
    const rows = [
      row("a1", "넓이 3", { familyKey: "mid:a" }),
      row("a2", "둘레 4", { familyKey: "mid:a" }),
      row("a3", "각도 5", { familyKey: "mid:a" }),
      row("b1", "넓이 6", { familyKey: "mid:b" }),
      row("b2", "둘레 7", { familyKey: "mid:b" }),
      row("b3", "높이 8", { familyKey: "mid:b" }),
    ];
    const plan = select(rows, ["workedExamples"], 4);
    expect(plan.remaining).toBe(0);
    const picked = plan.selected
      .flat()
      .map(({ row }) => textbookVarietyKeys(row));
    expect(new Set(picked.map((item) => item.familyId)).size).toBe(2);
    expect(new Set(picked.map((item) => item.stemKey)).size).toBe(4);
  });

  it("matches the largest feasible practice set on every three-family, three-stem graph", () => {
    const options = [..."가나다"].flatMap((familyKey) =>
      [..."산강들"].map((stem) => row(familyKey + stem, stem, { familyKey })),
    );
    function maximum(pool: LessonProblem[]): number {
      if (!pool.length) return 0;
      const [head, ...rest] = pool;
      return Math.max(
        maximum(rest),
        1 +
          maximum(
            rest.filter(
              (other) =>
                head.familyKey !== other.familyKey &&
                head.content !== other.content,
            ),
          ),
      );
    }
    for (let mask = 0; mask < 2 ** options.length; mask++) {
      const pool = options.filter((_, i) => mask & (1 << i));
      const plan = select(pool, ["practice"], 3);
      expect(plan.selected[0].length, String(mask)).toBe(maximum(pool));
    }
  });

  it("does not let earlier unrelated picks hide a family/stem reassignment", () => {
    const rows = [
      ...[..."가나다라마바사아자차카타파하"].map((name) => row(name, name)),
      row("a", "가로", { familyKey: "mid:a" }),
      row("b", "세로", { familyKey: "mid:a" }),
      row("c", "가로", { familyKey: "mid:c" }),
    ];
    const plan = select(rows, ["practice"], 16);
    expect(plan.remaining).toBe(0);
    expect(plan.searchLimited).toBe(false);
    expect(ids(plan).flat()).toEqual(expect.arrayContaining(["b", "c"]));
  });

  it("does not spend the repair budget on interchangeable numeric siblings", () => {
    // Three families and three stems, but only two can be selected together.
    const rows = Array.from({ length: 300 }, (_, n) => [
      row("a" + n, "길이 " + n, { familyKey: "mid:a" }),
      row("b" + n, "길이 " + n, { familyKey: "mid:b" }),
      row("c" + n, "높이 " + n, { familyKey: "mid:c" }),
      row("d" + n, "너비 " + n, { familyKey: "mid:c" }),
    ]).flat();
    const plan = select(rows, ["practice"], 3);
    expect(plan.remaining).toBe(1);
    expect(plan.blocked).toEqual([true]);
    expect(plan.searchLimited).toBe(false);
  });

  it("checks the real format even if a choice row carries a written label", () => {
    const rows = [
      row("a", "가장 큰 수는?\n① 1\n② 2\n③ 3\n④ 4\n⑤ 5", {
        questionType: "서술형",
        answer: "⑤",
      }),
      row("b", "이유를 쓰시오.", { questionType: null, problemType: "서술형" }),
    ];
    const plan = select(rows, ["written"], 2);
    expect(ids(plan)).toEqual([["b"]]);
    expect(plan.remaining).toBe(1);
  });

  it("reassigns a written source to keep the sole application and a separate practice item", () => {
    const rows = [
      row("a", "두 수의 차를 설명하시오.", {
        familyKey: "mid:a",
        questionType: "서술형",
      }),
      row("b", "사과의 개수를 구하시오.", {
        familyKey: "mid:a",
        problemType: "활용",
      }),
      row("c", "다른 수의 합을 설명하시오.", { questionType: "서술형" }),
      row("d", "다른 수의 합을 설명하시오.", { familyKey: "mid:dupe" }),
      row("e", "곱을 구하시오."),
    ];
    const plan = select(rows, ["practice", "reasoning", "written"], 3);
    expect(ids(plan)).toEqual([["e"], ["b"], ["c"]]);
    expect(plan.remaining).toBe(0);
  });

  it("prefers an actual application over a higher-tier descriptive fallback even when both activities have a free seat", () => {
    const rows = [
      row("a", "비용을 구하시오.", {
        familyKey: "mid:cost",
        difficulty: "응용",
        problemType: "활용",
      }),
      row("b", "비용을 설명하시오.", {
        familyKey: "mid:cost",
        difficulty: "심화상",
        questionType: "서술형",
      }),
      row("c", "속력을 설명하시오.", {
        difficulty: "심화중",
        questionType: "서술형",
      }),
      row("d", "둘레를 설명하시오.", {
        difficulty: "심화하",
        questionType: "서술형",
      }),
    ];
    const difficulties = ["응용", "심화하", "심화중", "심화상"];
    expect(
      ids(select(rows, ["reasoning", "written"], 2, difficulties)),
    ).toEqual([["a"], ["c"]]);
    expect(ids(select(rows.slice(2), ["reasoning"], 1, difficulties))).toEqual([
      ["c"],
    ]);
  });

  it("spreads scarce singles across requested activities before giving any activity seconds", () => {
    const rows = [
      row("a", "설명", { questionType: "서술형" }),
      row("b", "증명", { questionType: "서술형" }),
      row("c", "거리", { problemType: "활용" }),
      row("d", "높이", { problemType: "활용" }),
    ];
    const plan = select(
      rows,
      ["practice", "reasoning", "review", "written"],
      8,
    );
    expect(plan.selected.map((entries) => entries.length)).toEqual([
      1, 1, 1, 1,
    ]);
    expect(plan.selected[1][0].row.problemType).toBe("활용");
    expect(plan.selected[3][0].row.questionType).toBe("서술형");
    expect(plan.remaining).toBe(4);
  });

  it("preserves the shared quota, whole pairs and redistribution for all lesson sizes", () => {
    const rows = [..."가나다라마바사아자차카타파하"].flatMap((word, i) => [
      row(word + "a", word + " 값 1", { familyKey: "elem:" + word }),
      row(word + "b", word + " 값 2", { familyKey: "elem:" + word }),
      row(word + "c", word + " 까닭을 쓰시오.", { questionType: "서술형" }),
      row(word + "d", word + " 몇 개인지 구하시오.", {
        problemType: "활용",
        difficulty: i % 2 ? "기본" : "응용",
      }),
    ]);
    const activities: TextbookActivity[] = [
      "basicCheck",
      "workedExamples",
      "practice",
      "reasoning",
      "review",
      "assessment",
      "written",
    ];
    for (let count = 8; count <= 30; count++) {
      const plan = select(rows, activities, count);
      expect(plan.remaining).toBe(0);
      expect(plan.selected.every((entries) => entries.length > 0)).toBe(true);
      const all = plan.selected.flat();
      expect(all).toHaveLength(count);
      expect(new Set(all.map((item) => item.row.id)).size).toBe(count);
      const nonConfirmations = all.filter((item) => item.example !== false);
      expect(
        new Set(
          nonConfirmations.map(
            (item) => textbookVarietyKeys(item.row).familyId,
          ),
        ).size,
      ).toBe(nonConfirmations.length);
      expect(
        new Set(
          nonConfirmations.map((item) => textbookVarietyKeys(item.row).stemKey),
        ).size,
      ).toBe(nonConfirmations.length);
      const examples = plan.selected[1];
      expect(examples.length % 2).toBe(0);
      for (let i = 0; i < examples.length; i += 2) {
        expect(examples[i].example).toBe(true);
        expect(examples[i + 1]).toMatchObject({
          example: false,
          pair: examples[i].pair,
        });
        expect(verifiedExamplePairKey(examples[i].row)).toBe(
          verifiedExamplePairKey(examples[i + 1].row),
        );
      }
    }
  });
});

describe("서술형의 교재 핵심 개념 분산", () => {
  const high = (id: string, content: string, method: string) =>
    row(id, content, {
      problemType: "서술형",
      questionType: "서술형",
      difficulty: "심화상",
      familyKey: "reasoning:reasoning-m3-" + method,
    });
  const first = high("first", "부호를 바꾸어도 성립하는 구간", "sign-audit"); // c10
  const some = high("some", "가장 큰 두 수의 합", "largest-pair"); // c9+c10
  const other = high("other", "사라진 합 추론", "erased-sum"); // c4
  const last = high("last", "음의 제곱근에 관한 또 다른 추론", "erased-sum");
  const sign = high("sign", "제곱근을 벗겨도 되는 구간", "sign-audit");
  it("같은 난도에 새로운 개념이 있으면 중복 개념을 미루고 부족할 때는 기존 개념도 쓴다", () => {
    const rows = [first, some, other, last, sign];
    const before = structuredClone(rows);
    expect(ids(select(rows, ["written"], 2, ["심화상"]))).toEqual([
      ["first", "other"],
    ]);
    const all = select(rows, ["written"], 4, ["심화상"]);
    expect(ids(all)).toEqual([["first", "other", "some"]]);
    expect(all.remaining).toBe(1);
    expect(rows).toEqual(before);
  });
  it("여러 활동 사이에서 개념 편중을 줄이고 개념을 모르는 문항의 우선순위는 그대로 둔다", () => {
    const plan = select([first, some, other], ["written", "practice"], 2, [
      "심화상",
    ]);
    expect(new Set(ids(plan).flat())).toEqual(new Set(["first", "other"]));
    const unlinked = high("unlinked", "별도 검토된 기존 문항", "unlisted");
    expect(
      ids(select([first, unlinked, some, other], ["written"], 3, ["심화상"])),
    ).toEqual([["first", "unlinked", "other"]]);
  });
  it("개념을 넓히려고 난도·활동·발문 중복 제약을 어기지 않는다", () => {
    const clash = { ...other, content: first.content };
    const lower = { ...other, id: "lower", difficulty: "심화중" };
    const plan = select([first, some, clash, lower], ["written"], 3, [
      "심화상",
    ]);
    expect(ids(plan)).toEqual([["first", "some"]]);
    expect(plan.remaining).toBe(1);
    const preferred = select([first, some, lower], ["written"], 2, [
      "심화중",
      "심화상",
    ]);
    expect(ids(preferred)).toEqual([["first", "lower"]]);
  });
});

describe("stage-aware difficulty", () => {
  const challenge = ["응용", "심화하", "심화중", "심화상"];
  const rows = ["연산", "기본", ...challenge].flatMap((difficulty) =>
    [..."가나다라마바사아"].map((word) =>
      row(word + difficulty, word + difficulty, { difficulty }),
    ),
  );

  it("covers available tiers in a code-sorted pool without borrowing from other levels", () => {
    expect(tierList(select(rows, ["practice"], 4))).toEqual([
      ["기본", "응용", "기본", "응용"],
    ]);
    expect(tierList(select(rows, ["practice"], 8, challenge))).toEqual([
      [
        "심화하",
        "심화중",
        "심화상",
        "응용",
        "심화하",
        "심화중",
        "심화상",
        "응용",
      ],
    ]);
    expect(
      tierList(select(rows, ["basicCheck", "assessment"], 2, challenge)),
    ).toEqual([["응용"], ["심화상"]]);
    expect(tierList(select(rows, ["reasoning"], 1, challenge))).toEqual([[]]);
    expect(
      tierList(
        select(
          rows.filter((r) => r.difficulty === "기본"),
          ["practice"],
          2,
          challenge,
        ),
      ),
    ).toEqual([[]]);
    expect(tierList(select(rows, ["practice"], 2, ["연산", "기본"]))).toEqual([
      ["연산", "기본"],
    ]);
  });

  it("balances sparse and mixed stages with a stable bank-order tie break", () => {
    const mixed = rows.map((item) => ({
      ...item,
      questionType: "서술형",
      problemType: "활용",
    }));
    const plan = select(
      mixed,
      ["practice", "review", "reasoning", "written"],
      4,
      challenge,
    );
    expect(new Set(tierList(plan).flat())).toEqual(new Set(challenge));
    expect(ids(plan)).toEqual(
      ids(
        select(
          mixed,
          ["practice", "review", "reasoning", "written"],
          4,
          challenge,
        ),
      ),
    );
    const sparse = mixed.filter(
      (r) => r.difficulty === "응용" || r.id === "가심화중",
    );
    expect(tierList(select(sparse, ["practice"], 4, challenge))).toEqual([
      ["심화중", "응용", "응용", "응용"],
    ]);
  });

  it("chooses the distinct lower-tier family when it preserves a higher-tier choice", () => {
    const rows = [
      row("a", "각의 크기", { familyKey: "mid:both" }),
      row("b", "직선의 기울기", { familyKey: "mid:one" }),
      row("c", "각의 합", { familyKey: "mid:both", difficulty: "응용" }),
    ];
    expect(tierList(select(rows, ["practice"], 2))).toEqual([["기본", "응용"]]);
  });
});
