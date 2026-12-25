/**
 * HC20303 의 «식에 원소를 넣은 줄»(`putIn`)이 등호 양쪽에서 같은 값인가. 재검토에서 «|x+1|+1» 에 0 을 넣은 줄이
 * «|1|1=2» 로 깨졌다 — 닫는 절댓값 기호 뒤의 «+» 까지 지웠다. 이 차시의 식 만들기를 쓰는 유형의 식을 모두 모아,
 * 넣은 줄의 왼쪽을 제품의 읽개가 아닌 따로 짠 셈으로 계산해 오른쪽 값과 견준다.
 */
import { describe, expect, it } from "vitest";
import { courseLessonSpecs } from "@/lib/examStudy/families/high/course";
import {
  dropX,
  putIn,
} from "@/lib/examStudy/families/high/common2/HC20303/kit";
import type { HighCourse } from "@/lib/examStudy/families/reasoning/high/curriculum";

/** «|a|-3», «2\times (-3)», «(-2)^2» 를 셈한다(절댓값은 겹치지 않는다). */
function evaluate(text: string): number {
  let open = true;
  let js = "";
  // «-3^2» 는 −(3²) 이다 — 거듭제곱을 먼저 Math.pow 로 묶는다
  const flat = text
    .replace(/\\times/g, "*")
    .replace(/(\d+|\([^()]*\))\^(\d)/g, "Math.pow($1,$2)");
  for (const c of flat) {
    if (c === "|") {
      js += open ? "Math.abs(" : ")";
      open = !open;
    } else js += c;
  }
  if (!/^[\d\s()+\-*.,Mathbspow]*$/.test(js))
    throw Error(`읽지 못하는 글: ${text}`);
  return Function(`"use strict"; return (${js});`)() as number;
}

function formulas(): string[] {
  const lesson = courseLessonSpecs("공통수학2" as HighCourse).find(
    (l) => l.lesson === "HC20303",
  )!;
  const out = new Set<string>([
    "|x+1|+1",
    "|x-2|-2",
    "|x+1|",
    "|x|+1",
    "|x^2-4|-2",
    "x^2-4x",
    "-x+3",
    "2x-1",
    "|2x+1|-3",
  ]);
  for (const s of lesson.specs)
    for (const args of s.more?.each?.() ?? [])
      for (const a of args as unknown[])
        if (typeof a === "string" && /x/.test(a) && !/,/.test(a)) out.add(a);
  return [...out];
}

describe("HC20303 putIn", () => {
  it("0 을 넣을 때 닫는 절댓값 뒤의 부호를 지우지 않는다", () => {
    expect(dropX("|x+1|+1")).toBe("|1|+1");
    expect(dropX("|x-2|-2")).toBe("|-2|-2");
    expect(dropX("|x+1|")).toBe("|1|");
    expect(dropX("|x|+1")).toBe("1");
    expect(putIn("|x+1|+1", 0).line).toBe("$|1|+1=2$");
  });

  it("식 만들기를 쓰는 유형의 식마다 넣은 줄의 양쪽이 같다", () => {
    const list = formulas();
    expect(list.length).toBeGreaterThan(9);
    for (const f of list)
      for (let x = -5; x <= 5; x++) {
        let line: string;
        try {
          line = putIn(f, x).line;
        } catch {
          continue; // 정수가 아닌 값은 이 식에서 쓰지 않는다
        }
        const body = line.replace(/^\$|\$$/g, "");
        const [left, right] = body.split("=");
        const value = Number(right ?? left);
        expect(evaluate(left!), `${f} 에 ${x}: ${line}`).toBe(value);
      }
  });
});
