// @vitest-environment node
/** HC10207 절댓값 기호를 포함한 방정식의 확장 판(`common1/roots/x07*.ts`) — 차시에서 따로 지킬 것. */
import { describe, expect, it } from "vitest";
import { absKey } from "@/lib/examStudy/families/high/common1/roots/x07";
import { lessonChecks } from "./highExpansionLesson";

lessonChecks(
  "HC10207",
  {
    "기본 객관식": 15,
    "기본 단답형": 19,
    "기본 서술형": 20,
    "응용 객관식": 12,
    "응용 단답형": 28,
    "응용 서술형": 15,
    "심화하 객관식": 10,
    "심화하 단답형": 10,
    "심화하 서술형": 10,
    "심화중 객관식": 10,
    "심화중 단답형": 10,
    "심화중 서술형": 10,
    "심화상 객관식": 10,
    "심화상 단답형": 10,
    "심화상 서술형": 10,
  },
  { name: "판별식 · 근과 계수의 관계", pattern: /판별식|근과 계수/ },
  10,
);

describe("HC10207 같은 문항 막기(검토 19와 공개-42)", () => {
  it("shifted-square-substitution은 치환한 두 값을 같은 배로 늘인 조건을 같은 문항으로 본다", async () => {
    const { x07 } =
      await import("@/lib/examStudy/families/high/common1/roots/x07");
    const twin = x07.more["shifted-square-substitution"].twin as (
      ...a: number[]
    ) => string[];
    expect(twin(1, 6, -4)).toContain(twin(3, 3, -2)[1]);
  });
});

describe("HC10207 «같은 수» 열쇠(absKey)", () => {
  it("실근을 같은 배로 늘이거나 부호를 바꾼 것을 같은 열쇠로 본다", () => {
    expect(absKey([-2, 6])).toBe(absKey([-1, 3]));
    expect(absKey([-2, 6])).toBe(absKey([-6, 2]));
    expect(absKey([1, 3], [-2])).toBe(absKey([-3, -1], [2]));
  });
  it("실근이 다르거나 버린 값이 다르면 다른 열쇠다", () => {
    expect(absKey([1, 3])).not.toBe(absKey([1, 4]));
    expect(absKey([1, 3], [-2])).not.toBe(absKey([1, 3]));
  });
});
