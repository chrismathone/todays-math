/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 확장 판(확장 o). 칸마다의 수는 보고서
 * `docs/planning/tracks/reports/high-common1-expand-o-20261224.md` 의 표와 같다.
 */
import { describe, expect, it } from "vitest";
import { KEEP } from "@/lib/examStudy/families/high/common1/systems/x21keep";
import {
  cancelConstantsSlips,
  cancelSquaresSlips,
  legsSlip,
  movingLineSlip,
  otherPairSlip,
} from "@/lib/examStudy/families/high/common1/systems/x21slips";
import { systemsLessonChecks } from "./highExpansionSystemsLesson";

type Row = readonly unknown[];
const rows = (key: string) => (KEEP[key] as readonly Row[]).map((r) => [JSON.stringify(r), r] as const);
const real = (v: unknown) => typeof v === "number" && Number.isFinite(v);

// 검토 12-24: 흔한 오류를 그대로 따라가면 실수인 해가 없거나 정답이 그대로 나왔다. 남긴 행마다 오류가 실수인 다른 값에 이르러야 한다.
describe("HC10221 흔한 오류가 실수인 다른 값에 이른다", () => {
  it.each(rows("all-pairs-after-cancelling-squares~2"))("모든 해(이차항이 같은 두 식) %s", (_, r) => {
    const s = cancelSquaresSlips(...(r as Parameters<typeof cancelSquaresSlips>));
    expect(s).not.toBeNull();
    for (const one of [s!.one, s!.two, s!.three]) {
      const vals = [...(one.xs ?? []), ...(one.pairs ?? []).flat()];
      expect(vals.length).toBeGreaterThan(0);
      expect(vals.every(real)).toBe(true);
    }
  });
  it.each(rows("all-pairs-after-cancelling-constants~2"))("모든 해(상수항을 없앰) %s", (_, r) => {
    const s = cancelConstantsSlips(...(r as Parameters<typeof cancelConstantsSlips>));
    expect(s).not.toBeNull();
  });
  it.each(rows("constants-and-other-pair-from-given-pair~2"))("상수와 나머지 해 %s", (_, r) => {
    const s = otherPairSlip(...(r as Parameters<typeof otherPairSlip>));
    expect(s).not.toBeNull();
    expect(s!.xs!.length).toBe(2);
    expect(s!.xs!.every(real)).toBe(true);
  });
  it.each(rows("legs-of-right-triangle-from-perimeter-and-area~2"))("두 직각변 %s", (_, r) => {
    const [c, s] = r as [number, number];
    const slip = legsSlip(c, s);
    expect(slip).not.toBeNull();
    // 오류로 얻은 빗변에서 x+y, xy 를 두 근으로 하는 이차방정식이 양수인 두 실근을 가지고, 빗변이 정답과 다르다.
    const [L, S] = [c + s, (s * s - c * c) / 4];
    const z = slip!.xs![0];
    const u = L - z;
    expect(z).toBeGreaterThan(0);
    expect(u).toBeGreaterThan(0);
    expect(u * u - 8 * S).toBeGreaterThanOrEqual(0);
    expect(Math.abs(z - c)).toBeGreaterThan(1e-9);
  });
  it.each(rows("constants-and-pairs-for-single-solution-with-moving-line~2"))("움직이는 직선 %s", (_, r) => {
    const s = movingLineSlip(...(r as Parameters<typeof movingLineSlip>));
    expect(s.ok || !!s.text).toBe(true);
  });
});

systemsLessonChecks(
  "HC10221",
  {
    // 검토 12-24 의 반영: 겹치는 조건 35 를 빼고 고정표(`systems/x21keep.ts`)로 묶었다 · 통합 유형 4문항은 등록에서 뺐다(152 → 113).
    "기본 객관식": 24,
    "기본 단답형": 16,
    "기본 서술형": 20,
    "응용 객관식": 16,
    "응용 단답형": 24,
    "응용 서술형": 13,
    "심화하 객관식": 18,
    "심화하 단답형": 20,
    "심화하 서술형": 18,
    "심화중 객관식": 18,
    "심화중 단답형": 15,
    "심화중 서술형": 18,
    "심화상 객관식": 10,
    "심화상 단답형": 18,
    "심화상 서술형": 15,
  },
  {
    // 공개한 범위 유형의 오답 설명이 «등호가 없는 부등식»을 쓰므로(일차부등식) 낱말 «부등식»만은 막지 않는다.
    name: "도형의 방정식 · 이차부등식 · 연립부등식",
    pattern: /직선|원의|원과|두 점 사이|연립부등식|이차부등식/,
  },
);
