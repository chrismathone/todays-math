// @vitest-environment node
/**
 * 오늘 영어 «문제 추출» — 쪽마다 찾은 영역(문항 · 같이 쓰는 머리)을 시험지 전체에서 문항으로 묶는다.
 * 한 문항이 단 · 쪽을 넘으면 본문 조각이 여럿이고, [n~m] 머리는 범위의 문항마다 붙는다(읽기는 머리마다 한 번).
 * 기준: 영진고 고1 영어 스캔 8쪽(시험대 run2) — 29문항의 이름 · 조각이 시험대와 같아야 한다.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import {
  englishExtractRegionSchema,
  type EnglishExtractPageRegions,
  type EnglishExtractRegion,
} from "@/contracts/englishExtract.contract";
import { assembleEnglishExam } from "@/lib/english/extract/assemble";

type Spec = Partial<EnglishExtractRegion> &
  Pick<EnglishExtractRegion, "kind"> & { col: 0 | 1; top: number };
const region = ({ col, top, ...rest }: Spec): EnglishExtractRegion => ({
  label: "",
  from: null,
  to: null,
  continues: false,
  lines: null,
  attachedLines: 0,
  box: { left: col ? 510 : 60, top, width: 420, height: 40 },
  ...rest,
});
const page = (
  pageKey: string,
  ...specs: Spec[]
): EnglishExtractPageRegions => ({
  pageKey,
  regions: specs.map(region),
});
const q = (label: string, col: 0 | 1, top: number, more: Partial<Spec> = {}) =>
  ({ kind: "question", label, col, top, ...more }) as Spec;
const g = (
  from: string,
  to: string | null,
  col: 0 | 1,
  top: number,
  more: Partial<Spec> = {},
) => ({ kind: "group", from, to, col, top, ...more }) as Spec;

/** 문항마다 «이름: 머리 조각들 + 본문 조각들»을 «역할@쪽» 으로 */
function shape(pages: EnglishExtractPageRegions[]) {
  const exam = assembleEnglishExam(pages);
  const groups = new Map(exam.groups.map((x) => [x.key, x]));
  return exam.questions.map((question) => ({
    label: question.label,
    parts: [
      ...question.groupKeys.flatMap((key) => groups.get(key)!.parts),
      ...question.parts,
    ].map((part) => `${part.role}@${part.pageKey}`),
  }));
}

describe("assembleEnglishExam", () => {
  it("읽는 차례(왼쪽 단 위→아래, 오른쪽 단 위→아래)로 문항을 세우고 [n~m] 머리를 범위의 문항에 붙인다", () => {
    const exam = assembleEnglishExam([
      // 모델이 차례를 섞어 답해도 단 · 위치로 다시 세운다
      page(
        "p1",
        q("4", 1, 300),
        q("1", 0, 100),
        g("3", "4", 1, 100),
        q("3", 1, 160),
        q("2", 0, 400),
      ),
    ]);
    expect(exam.questions.map((x) => x.label)).toEqual(["1", "2", "3", "4"]);
    expect(exam.groups).toHaveLength(1);
    const [head] = exam.groups;
    expect(head.parts).toEqual([
      {
        pageKey: "p1",
        box: expect.objectContaining({ left: 510, top: 100 }),
        role: "group",
      },
    ]);
    expect(exam.questions.map((x) => x.groupKeys)).toEqual([
      [],
      [],
      [head.key],
      [head.key],
    ]);
  });

  it("단 · 쪽을 넘는 본문은 이어지는 조각으로 같은 문항에 붙는다", () => {
    expect(
      shape([
        page(
          "p1",
          q("5", 0, 100),
          q("6", 0, 700),
          q("", 1, 100, { continues: true }),
          q("7", 1, 400),
          q("8", 1, 800),
        ),
        page("p2", q("8", 0, 100, { continues: true }), q("9", 0, 300)),
      ]),
    ).toEqual([
      { label: "5", parts: ["own@p1"] },
      { label: "6", parts: ["own@p1", "own@p1"] },
      { label: "7", parts: ["own@p1"] },
      { label: "8", parts: ["own@p1", "own@p2"] },
      { label: "9", parts: ["own@p2"] },
    ]);
  });

  it("단을 넘는 공통 지문은 머리의 조각으로 이어지고, 머리는 쪽을 넘어서도 범위의 문항에 붙는다", () => {
    const exam = assembleEnglishExam([
      page(
        "p1",
        q("19", 0, 100),
        g("20", "21", 0, 600),
        g("", null, 1, 100, { continues: true }),
      ),
      page("p2", q("20", 0, 100), q("21", 0, 500)),
    ]);
    expect(exam.groups).toHaveLength(1);
    expect(exam.groups[0].parts.map((x) => `${x.role}@${x.pageKey}`)).toEqual([
      "group@p1",
      "group@p1",
    ]);
    expect(exam.questions.map((x) => [x.label, x.groupKeys.length])).toEqual([
      ["19", 0],
      ["20", 1],
      ["21", 1],
    ]);
  });

  it("범위가 없는 ※ 안내는 뒤따르는 같은 칸의 문항에 다음 머리 전까지 붙고, 서술형 번호는 객관식과 섞이지 않는다", () => {
    expect(
      shape([
        page("p1", g("3", "4", 0, 100), q("3", 0, 150), q("4", 0, 400)),
        page(
          "p2",
          g("서술형 1", null, 0, 100),
          q("서술형 1", 0, 200),
          q("서술형 2", 0, 400),
          q("서술형 3", 1, 100),
        ),
        page("p3", g("서술형 4", null, 0, 100), q("서술형 4", 0, 200)),
      ]),
    ).toEqual([
      { label: "3", parts: ["group@p1", "own@p1"] },
      { label: "4", parts: ["group@p1", "own@p1"] },
      { label: "서술형 1", parts: ["group@p2", "own@p2"] },
      { label: "서술형 2", parts: ["group@p2", "own@p2"] },
      { label: "서술형 3", parts: ["group@p2", "own@p2"] },
      { label: "서술형 4", parts: ["group@p3", "own@p3"] },
    ]);
  });

  it("서술형 칸은 쪽을 넘어 이어진다 — 제목이 없는 다음 쪽에서 모델이 «4» · «5» 라 불러도 «서술형 4» · «서술형 5»", () => {
    // 2026-12-07 실물(live) — 영진고 8쪽은 «서술형» 제목이 7쪽에만 있어 모델이 번호만 답했다
    expect(
      shape([
        page(
          "p7",
          q("24", 0, 100),
          g("서술형 1", null, 0, 300),
          q("서술형 1", 0, 350),
          q("서술형 2", 1, 100),
          q("서술형 3", 1, 500),
        ),
        page("p8", q("4", 0, 100), q("5", 0, 500)),
      ]).slice(1),
    ).toEqual([
      { label: "서술형 1", parts: ["group@p7", "own@p7"] },
      { label: "서술형 2", parts: ["group@p7", "own@p7"] },
      { label: "서술형 3", parts: ["group@p7", "own@p7"] },
      { label: "서술형 4", parts: ["group@p7", "own@p8"] },
      { label: "서술형 5", parts: ["group@p7", "own@p8"] },
    ]);
  });

  it("객관식 뒤에서 번호가 1 로 다시 시작하면 서술형 칸으로 본다 — 머리 범위도 같이", () => {
    expect(
      shape([
        page("p1", q("23", 0, 100), q("24", 0, 400)),
        page("p2", g("1", null, 0, 100), q("1", 0, 150), q("2", 0, 400)),
      ]),
    ).toEqual([
      { label: "23", parts: ["own@p1"] },
      { label: "24", parts: ["own@p1"] },
      { label: "서술형 1", parts: ["group@p2", "own@p2"] },
      { label: "서술형 2", parts: ["group@p2", "own@p2"] },
    ]);
  });

  it("객관식 안의 차례 어긋남(13 다음 12)은 서술형으로 바꾸지 않는다", () => {
    expect(
      shape([
        page(
          "p1",
          q("12", 0, 100),
          q("13", 0, 300),
          q("12", 1, 100),
          q("14", 1, 300),
        ),
      ]).map((x) => x.label),
    ).toEqual(["12", "13", "12", "14"]);
  });

  it("앞에 이을 것이 없는 «이어지는» 조각은 이름 없는 문항으로 남긴다(버리지 않는다)", () => {
    const exam = assembleEnglishExam([
      page("p1", q("", 0, 100, { continues: true }), q("2", 0, 400)),
    ]);
    expect(exam.questions.map((x) => x.label)).toEqual(["", "2"]);
    expect(exam.questions[0].parts).toHaveLength(1);
  });

  it("한 단 지면의 넓은 영역은 가운데가 쪽 오른쪽 반이어도 왼쪽 단으로 본다(위→아래 차례)", () => {
    const wide = (
      label: string,
      top: number,
      left: number,
      width: number,
    ): EnglishExtractRegion => ({
      ...region(q(label, 0, top)),
      box: { left, top, width, height: 40 },
    });
    const exam = assembleEnglishExam([
      {
        pageKey: "p1",
        regions: [
          wide("1", 100, 40, 880),
          wide("2", 300, 200, 760),
          wide("3", 500, 40, 880),
        ],
      },
    ]);
    expect(exam.questions.map((x) => x.label)).toEqual(["1", "2", "3"]);
  });

  it("바로 앞 문항과 같은 번호의 영역은 그 문항의 조각이다 — 한 문항을 둘로 갈라 낸 응답(2026-12-08)", () => {
    // 6번을 두 영역으로 · 서술형 번호 발문과 1) 2) 3) 답 줄을 따로 낸 응답
    expect(
      shape([
        page("p1", q("5", 0, 100), q("6", 0, 300), q("6", 0, 500)),
        page(
          "p2",
          q("서술형 1", 0, 100),
          q("서술형 1", 0, 300),
          q("서술형 2", 1, 100),
        ),
      ]),
    ).toEqual([
      { label: "5", parts: ["own@p1"] },
      { label: "6", parts: ["own@p1", "own@p1"] },
      { label: "서술형 1", parts: ["own@p2", "own@p2"] },
      { label: "서술형 2", parts: ["own@p2"] },
    ]);
    // 번호를 모르는(«») 영역 · 사이에 머리가 낀 같은 번호는 잇지 않는다
    expect(
      shape([
        page(
          "p1",
          q("", 0, 100),
          q("", 0, 300),
          q("7", 1, 100),
          g("7", null, 1, 300),
          q("7", 1, 400),
        ),
      ]).map((x) => x.label),
    ).toEqual(["", "", "7", "7"]);
  });

  it("열쇠는 «쪽 열쇠#영역 차례»로 시험지 안에서 유일하다", () => {
    const exam = assembleEnglishExam([
      page("a:1", q("1", 0, 100), q("1", 0, 400)),
      page("a:2", g("2", "3", 0, 100), q("2", 0, 200), q("3", 0, 400)),
    ]);
    const keys = [...exam.groups, ...exam.questions].map((x) => x.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(exam.questions[0].key).toBe("a:1#0");
    expect(exam.groups[0].key).toBe("a:2#0");
  });

  it("영진고 고1 영어 스캔 8쪽 — 29문항의 이름과 조각이 시험대와 같다", () => {
    const fixture = JSON.parse(
      readFileSync(
        path.resolve(
          __dirname,
          "../fixtures/english-extract/yeongjin-g1-regions.json",
        ),
        "utf8",
      ),
    ) as {
      pages: EnglishExtractPageRegions[];
      expected: { label: string; parts: string[] }[];
    };
    for (const pageRegions of fixture.pages)
      for (const item of pageRegions.regions)
        expect(englishExtractRegionSchema.safeParse(item).success).toBe(true);
    const got = shape(fixture.pages).map((x) => ({
      label: x.label,
      parts: x.parts.map((part) => part.replace("@yj:", "@")),
    }));
    expect(got).toEqual(fixture.expected);
  });
});
