/**
 * 기출분석 — 단원 표기 정리(`canonicalTopic`). 측정 보고서 §3 «처치 2»: 저장된 분석(Gemini)과
 * 새 분석(Claude)의 단원 이름이 한 벌이어야 학교 경향 집계가 갈리지 않는다.
 */
import { describe, expect, it } from "vitest";

import {
  canonicalTopic,
  EXAM_NOTATION_RULES,
  UNKNOWN_TOPIC,
} from "@/lib/exam-analysis/unitName";

describe("canonicalTopic", () => {
  it("가운데 칸은 소단원이 속한 «소단원 분류 목록»의 머리 이름으로(«수학 단원 분류표» 이름이 아니라)", () => {
    expect(
      canonicalTopic("중1 수학 > 문자와 식 > 일차식의 계산", { grade: "중1" }),
    ).toBe("중1 수학 > 문자의 사용과 식 > 일차식의 계산");
    expect(
      canonicalTopic("중1 수학 > 좌표평면과 그래프 > 정비례", { grade: "중1" }),
    ).toBe("중1 수학 > 좌표와 그래프 > 정비례");
  });

  it("시험지 학년을 모르면 과목 칸의 학년으로 찾는다", () => {
    expect(canonicalTopic("중1 수학 > 문자와 식 > 일차식의 계산")).toBe(
      "중1 수학 > 문자의 사용과 식 > 일차식의 계산",
    );
  });

  it("소단원이 교육과정 자료에 없으면 가운데 칸을 짐작해 바꾸지 않는다", () => {
    expect(
      canonicalTopic("중1 수학 > 문자와 식 > 없는 소단원", { grade: "중1" }),
    ).toBe("중1 수학 > 문자와 식 > 없는 소단원");
  });

  it("다른 학년의 소단원 이름으로 바꾸지 않는다", () => {
    // «일차식의 계산»은 중1 의 소단원 — 중3 시험지에서는 정할 수 없다
    expect(
      canonicalTopic("중3 수학 > 문자와 식 > 일차식의 계산", { grade: "중3" }),
    ).toBe("중3 수학 > 문자와 식 > 일차식의 계산");
  });

  it("과목 칸의 학년 괄호를 뗀다 — «기하(고2)» → «기하»", () => {
    expect(
      canonicalTopic("기하(고2) > 이차곡선 > 포물선")?.startsWith("기하 > "),
    ).toBe(true);
    expect(
      canonicalTopic("공통수학1 (고1) > 다항식 > 다항식의 연산", {
        grade: "고1",
      }),
    ).toBe("공통수학1 > 다항식 > 다항식의 연산");
  });

  it("학년이 아닌 괄호는 그대로 둔다 — «수학(상)»", () => {
    expect(canonicalTopic("수학(상) > 다항식 > 다항식의 연산")).toBe(
      "수학(상) > 다항식 > 다항식의 연산",
    );
  });

  it("빈칸 · 로마 숫자 · 붙여 쓴 과목명을 지시문 예시의 꼴로", () => {
    expect(canonicalTopic("중1수학>소인수분해>최대공약수")).toBe(
      "중1 수학 > 소인수분해 > 최대공약수",
    );
    expect(canonicalTopic("미적분Ⅱ  >  수열의 극한 >  급수")).toBe(
      "미적분II > 수열의 극한 > 급수",
    );
    expect(canonicalTopic("확률과통계 > 확률 > 조건부 확률")).toBe(
      "확률과 통계 > 확률 > 조건부 확률",
    );
  });

  it("UNKNOWN · 모름은 한 꼴로", () => {
    expect(canonicalTopic("UNKNOWN")).toBe(UNKNOWN_TOPIC);
    expect(canonicalTopic("unknown")).toBe(UNKNOWN_TOPIC);
    expect(canonicalTopic("중2 수학 > UNKNOWN")).toBe(UNKNOWN_TOPIC);
    expect(canonicalTopic("모름")).toBe(UNKNOWN_TOPIC);
  });

  it("글이 아니거나 비면 null", () => {
    expect(canonicalTopic(null)).toBeNull();
    expect(canonicalTopic(3)).toBeNull();
    expect(canonicalTopic("   ")).toBeNull();
  });

  it("이미 정본이면 그대로 — 두 번 돌려도 같다", () => {
    const once = canonicalTopic("중1 수학 > 문자와 식 > 일차식의 계산", {
      grade: "중1",
    });
    expect(canonicalTopic(once, { grade: "중1" })).toBe(once);
    expect(
      canonicalTopic("중2 수학 > 일차함수 > 일차함수", { grade: "중2" }),
    ).toBe(
      canonicalTopic(
        canonicalTopic("중2 수학 > 일차함수 > 일차함수", { grade: "중2" }),
        { grade: "중2" },
      ),
    );
  });
});

describe("EXAM_NOTATION_RULES", () => {
  it("측정 원형의 표기 규칙 문단 그대로 — 가운데 칸 규칙과 인쇄된 번호 규칙", () => {
    expect(
      EXAM_NOTATION_RULES.startsWith(
        "\n\n## 표기 규칙 (반드시 지킬 것)\n1. topic 은",
      ),
    ).toBe(true);
    expect(EXAM_NOTATION_RULES).toContain("«서답형»을 «서술형»으로 바꾸거나");
  });
});
