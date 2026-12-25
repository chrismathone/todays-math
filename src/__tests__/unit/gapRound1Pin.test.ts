/**
 * 중등 보강 1차는 닫혔다(2026-12-25 · 총괄 — 판 5958d2c19). 이 판의 문항은 바꾸지 않는다.
 * 2차부터 공용 함수를 고칠 때 1차의 출력(발문 · 답 · 보기 · 해설 · 난이도 · 그림 · 서술형 단계와 기준)이
 * 글자까지 같은지 지문으로 견준다. 이 시험이 울면 공용 함수의 고침을 1차가 안 밟게 되돌린다 — 지문 파일을 다시 쓰지 않는다.
 */
import { describe, expect, it } from "vitest";

import pinned from "../fixtures/gapRound1Prints.json";
import { gapRound1Prints } from "../helpers/gapRound1";

describe("중등 보강 1차 — 닫힌 판의 출력이 글자까지 같다", () => {
  it("124개(객관식 · 단답 104묶음 · 서술형 20)", () => {
    const now = gapRound1Prints();
    expect(Object.keys(pinned)).toHaveLength(124);
    const moved = Object.entries(pinned as Record<string, string>)
      .filter(([k, v]) => now[k] !== v)
      .map(([k]) => k);
    expect(moved, "1차 문항이 바뀌었다").toEqual([]);
    expect(Object.keys(now).sort()).toEqual(Object.keys(pinned).sort());
  });
});
