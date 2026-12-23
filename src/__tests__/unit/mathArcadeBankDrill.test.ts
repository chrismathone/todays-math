import { describe, expect, it } from "vitest";
import { BLANK_TREE } from "@/lib/concept-blank/sections";
import {
  bankAnswer,
  bankDrillItem,
  type BankDrillRow,
} from "@/lib/math-arcade/bankDrill";
import { BANK_DRILL_CODES } from "@/lib/math-arcade/bankDrillCodes";
import {
  drillEntry,
  judgeDrill,
  pickDrillRound,
  type DrillItem,
} from "@/lib/math-arcade/drill";

const row = (over: Partial<BankDrillRow> = {}): BankDrillRow => ({
  problemCode: "J10105-A01-048",
  familyKey: "mid:1-1|최대공약수와 최소공배수|04",
  difficulty: "응용",
  actualFormat: "short_answer",
  content:
    "공책 $92$권을 똑같이 나누어 줄 때, 한 학생이 받는 공책의 개수를 구하시오.",
  answer: "$4$개",
  solution: "최대공약수는 $23$이다.\n따라서 $4$개이다.",
  figureSvg: null,
  figureUrls: [],
  ...over,
});

describe("문제은행 문항을 유형 계산으로", () => {
  it.each([
    ["$-9$", "-9", "1", ""],
    ["$0.25$", "025", "100", ""],
    ["$-\\dfrac{9}{4}$", "-9", "4", ""],
    ["$12\\,\\mathrm{cm}^2$", "12", "1", "cm²"],
    ["$12\\,\\mathrm{cm^2}$", "12", "1", "cm²"],
    ["$30^\\circ$", "30", "1", "°"],
    ["$5$분 후", "5", "1", "분 후"],
  ])("%s 의 값과 단위를 읽는다", (raw, n, d, unit) => {
    expect(bankAnswer(raw)).toEqual({ answer: { values: [[n, d]] }, unit });
  });
  it.each([
    "$2x-11$",
    "$9\\pi$",
    "①",
    "$3$, $5$",
    "$x=9$",
    "제$2$사분면",
    "$\\dfrac{6}{8}$",
  ])("수 하나가 아닌 답 %s 는 받지 않는다", (raw) =>
    expect(bankAnswer(raw)).toBeNull(),
  );
  it("본문 · 정답 · 풀이를 그대로 옮기고 말끝만 해요체로 바꾼다", () => {
    expect(bankDrillItem(row())).toMatchObject({
      id: "bank:J10105-A01-048",
      label: "최대공약수와 최소공배수",
      unit: "개",
      correct: "$4$개",
      why: "최대공약수는 $23$이다. 따라서 $4$개이다.",
    });
    expect(bankDrillItem(row())!.lines[0]!.text).toMatch(/구하세요\.$/);
  });
  it.each<[string, Partial<BankDrillRow>]>([
    ["심화", { difficulty: "심화하" }],
    ["객관식", { actualFormat: "multiple_choice" }],
    ["풀이 없음", { solution: null }],
    ["그림을 말하는데 그림 없음", { content: "그림에서 $x$의 값을 구하시오." }],
    ["그림 파일", { figureUrls: ["/figures/a.png"] }],
    ["표", { content: "(변량 | 도수)\n합을 구하시오." }],
    ["꼴이 답인 물음", { content: "$\\dfrac{1}{4}$을 소수로 나타내시오." }],
    ["중등 엔진이 아닌 것", { familyKey: "reasoning:a" }],
  ])("%s 문항은 싣지 않는다", (_, over) => {
    expect(bankDrillItem(row(over))).toBeNull();
  });
  it("단위를 붙여 써도, 띄어 써도 맞다", () => {
    const item = bankDrillItem(row({ answer: "$5$분 후" }))!;
    for (const given of ["5", "5분 후", "5 분후"])
      expect(judgeDrill(item, [given]).kind).toBe("right");
    expect(judgeDrill(item, ["6"]).kind).toBe("wrong");
  });
  it("24개 대단원 모두에 서로 다른 문항이 여섯 넘게 있다", () => {
    const chapters = BLANK_TREE.filter((node) =>
      node.grade.startsWith("중"),
    ).flatMap((node) => node.chapters.map((chapter) => chapter.key));
    expect(Object.keys(BANK_DRILL_CODES).sort()).toEqual(chapters.sort());
    for (const codes of Object.values(BANK_DRILL_CODES)) {
      const list = codes.split(" ");
      expect(new Set(list).size).toBe(list.length);
      expect(list.length).toBeGreaterThan(6);
    }
  });
});

describe("한 판에 섞기", () => {
  const item = (kind: string, i: number): DrillItem => ({
    id: `${kind}:${i}`,
    kind,
    label: kind,
    lines: [{ text: "물음" }],
    answer: { values: [[String(i), "1"]] },
    unit: "",
    correct: `$${i}$`,
    why: "까닭",
  });
  const pool = (calc: number, bank: number) =>
    [
      ...Array.from({ length: calc }, (_, k) => `calc-${k}`),
      ...Array.from({ length: bank }, (_, k) => `bank:${k}`),
    ].flatMap((kind) => [1, 2, 3].map((i) => drillEntry(item(kind, i))));
  const fromBank = (kinds: string[]) =>
    kinds.map((kind) => kind.startsWith("bank:"));
  it("연산 여섯 다음에 문제은행 넷", () => {
    const kinds = pickDrillRound(pool(20, 20), {}, 1).map((each) => each.kind);
    expect(fromBank(kinds)).toEqual([
      ...Array<boolean>(6).fill(false),
      ...Array<boolean>(4).fill(true),
    ]);
    expect(new Set(kinds).size).toBe(10);
  });
  it("연산 유형이 하나뿐인 단원은 문제은행이 채운다", () => {
    const kinds = pickDrillRound(pool(1, 20), {}, 1).map((each) => each.kind);
    expect(fromBank(kinds).filter(Boolean)).toHaveLength(8);
  });
  it("문제은행을 못 읽으면 연산만으로 열 문항", () => {
    expect(pickDrillRound(pool(20, 0), {}, 1)).toHaveLength(10);
  });
  it("약한 문제은행 유형이 반드시 든다", () => {
    const kinds = pickDrillRound(pool(20, 20), { "bank:7": 2 }, 1).map(
      (each) => each.kind,
    );
    expect(kinds).toContain("bank:7");
  });
});
