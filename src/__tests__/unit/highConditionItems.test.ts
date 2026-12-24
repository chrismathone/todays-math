// @vitest-environment node
/** 이차부등식의 해의 조건 · 제한된 범위 · 실근의 부호 · 실근의 위치(HC10228~)의 유형 구조, 지면의 흠, 메타데이터를 지킨다.
 * 문항 전수 검산은 `highItems.test.ts`가 맡는다. */
import { inspect } from "node:util";
import { describe, expect, it } from "vitest";
import { getConceptBlankCoreGradeBank } from "@/lib/concept-blank/bank/runtime";
import {
  HIGH_LESSON_SPECS,
  highItemFamilies,
} from "@/lib/examStudy/families/high";
import {
  givenAnswer,
  looseDiscriminant,
  needlessParens,
} from "@/lib/examStudy/families/high/common1/roots/wording";
import { E, put, rat, val, type Q } from "@/lib/examStudy/families/high/check";
import { conditionLessons } from "@/lib/examStudy/families/high/common1/conditions";
import {
  Qn,
  qNum,
  readIneq,
  signFault,
  tri,
  type Coefs,
  type RootSigns,
} from "@/lib/examStudy/families/high/common1/conditions/check";
import { itemKeysOf } from "../helpers/rootSignItemKey";
import { positionKeyOf, type Mode } from "../helpers/rootPositionItemKey";
import { conditionFaults, conditionsOf, parseRange } from "../helpers/rootPositionConditions";
import { after } from "@/lib/examStudy/families/high/common1/conditions/kit";
import {
  HIGH_CONCEPTS,
  highLesson,
} from "@/lib/examStudy/families/reasoning/high/curriculum";

const codes = conditionLessons.map((l) => l.lesson);
/**
 * 차시의 문항 수. HC10232 만 실제 수로 고정한다(독립 검토 2026-12-24 · 조정자 결정 «(다)»): 기준을 지키는 짜임이 없는
 * 유형을 빼고 빈자리를 새 유형으로 채우지 않았다 — 방정식과 부등식 단원은 더 늘리지 않고, 공개 도구도 차시당 150 을 요구하지 않는다.
 */
const itemCount = (lesson: string) => (lesson === "HC10232" ? 110 : 150);
/**
 * 차시의 유형 수. HC10232 는 두 번째 독립 검토(2026-12-25 · 총괄 결정 10)로 f(p)<0 하나만 쓰는 묶음과 세 조건 묶음의
 * 기본 단답형 · 서술형 문항을 열 개씩으로 줄였다 — 유형은 그대로 스물넷이고, 그 넷은 문항이 다섯보다 적다.
 */
const typeCount = (lesson: string) => (lesson === "HC10232" ? 24 : 30);
/** HC10232 에서 문항이 다섯이 아닌 유형(총괄 결정 10 — 남긴 문항은 글자까지 그대로, 새 문항으로 채우지 않았다) */
const HC10232_SHORT: Record<string, number> = {
  "between-p-quadratic-integer-count": 3,
  "both-less-than-p-distinct-integer-count": 2,
  "both-greater-than-p-written": 3,
  "between-p-auto-real-written": 2,
};
/** HC10232 의 난도 · 형식 칸마다의 유형 수(심화상 단답형은 비어 있다) */
const HC10232_TYPES: Record<string, number> = {
  "기본 객관식": 2,
  "기본 단답형": 2,
  "기본 서술형": 2,
  "응용 객관식": 2,
  "응용 단답형": 1,
  "응용 서술형": 2,
  "심화하 객관식": 2,
  "심화하 단답형": 1,
  "심화하 서술형": 1,
  "심화중 객관식": 2,
  "심화중 단답형": 2,
  "심화중 서술형": 2,
  "심화상 객관식": 2,
  "심화상 서술형": 1,
};
const families = highItemFamilies().filter((f) =>
  codes.includes(f.high.lesson),
);
const itemsOf = (f: (typeof families)[number]) =>
  Array.from(
    { length: f.paramDomain.kind === "finite" ? f.paramDomain.size : 0 },
    (_, v) => f.generate(0, v),
  );
/** 인쇄되면 안 되는 기계 표기. 수식 안만 본다. */
const MACHINE: readonly (readonly [name: string, at: RegExp])[] = [
  ["문자 하나에 괄호", /(?<![a-zA-Z])\([a-zA-Z]\)/],
  ["0에서 뺌", /(?<![\d.])0-[a-zA-Z(\\]/],
  ["0의 제곱", /(?<![\d.])0\^2/],
  ["0을 더함", /[+-]0(?![\d.])/],
  ["겹친 부호", /[+-][+-]/],
  ["계수 1", /(?<![\d.^_{,])1(?=[a-zA-Z(])/],
  ["괄호 없는 음수의 곱", /\\times -/],
  ["괄호 없는 음수를 더함", /\+-/],
  ["빈 묶음", /\(\)|\{\}/],
  // 단항식끼리의 곱을 이어 붙인 것: k·4k 가 k4k 로 찍힌다
  ["문자 사이에 끼인 수", /(?<![\\a-zA-Z])[a-z]\d+[a-z]/],
];
/** 한 수식 안에서 등호로 이은 두 변이 글자까지 같은 것: k^2-1=k^2-1=0 */
const repeated = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) => {
    const sides = math.split("=").map((s) => s.replace(/\s/g, ""));
    return sides.some((s, i) => i > 0 && s && s === sides[i - 1]) ? [math] : [];
  });
const machine = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].flatMap(([, math]) =>
    MACHINE.filter(([, at]) => at.test(math)).map(([k]) => `${k}: ${math}`),
  );
const textOf = (item: ReturnType<(typeof families)[number]["generate"]>) =>
  [
    item.content,
    item.answer,
    item.solution,
    JSON.stringify(item.rubric ?? "").replaceAll("\\\\", "\\"),
  ].join("\n");
/**
 * 발문의 이차식마다의 같은 문항 열쇠: 이차항의 계수 A 가 문자에 따르지 않으면 D/A^2 을 문자의 이차식으로 보아 그 최고차 계수와 판별식,
 * A=αk+β 이면 k 를 옮겨 A=αk 로 놓은 D/α^2 의 세 계수(일차항은 부호를 뗀다 — k→-k 와 양변에 -1).
 */
function quadKeys() {
  const four = val(E("4"));
  const out: { f: (typeof families)[number]; v: number; math: string; key: string }[] = [];
  for (const f of families)
    for (const [v, item] of itemsOf(f).entries()) {
      const body = item.content.split("①")[0];
      for (const [, whole] of body.matchAll(/\$([^$\n]*x\^2[^$\n]*)\$/g)) {
        const math = whole.replace(/^(?:y|[fg]\(x\))=/, "");
        const vars = new Set(math.replace(/\\[a-zA-Z]+/g, "").match(/[a-z]/g) ?? []);
        const letter = [...vars].find((c) => c !== "x");
        if (!letter || [...vars].some((c) => c !== "x" && c !== letter)) continue;
        try {
          const poly = /[<>]|\\le|\\ge/.test(math) ? readIneq(math).f : E(math.replace(/^.*=/, ""));
          const [A, B, C] = tri(poly);
          const at = (s: typeof A, k: Q) => val(put(s, letter, rat(k)));
          const fit = (d: (t: Q) => Q) => {
            const [d0, d1, d2] = [d(Qn(0)), d(Qn(1)), d(Qn(2))];
            const c2 = d2.sub(d1.mul(Qn(2))).add(d0).div(Qn(2));
            return [c2, d1.sub(d0).sub(c2), d0] as const;
          };
          const a0 = at(A, Qn(0));
          const alpha = at(A, Qn(1)).sub(a0);
          if (!at(A, Qn(2)).sub(at(A, Qn(1))).eq(alpha)) continue;
          let key: string;
          if (alpha.eq(Qn(0))) {
            const D = (k: Q) => at(B, k).mul(at(B, k)).sub(four.mul(a0).mul(at(C, k))).div(a0.mul(a0));
            const [c2, c1, c0] = fit(D);
            key = !c2.eq(Qn(0)) ? `q ${c2} ${c1.mul(c1).sub(four.mul(c2).mul(c0)).div(c2.mul(c2))}` : `l ${c1}`;
          } else {
            // s=αk+β 일 때 A=s. D(s)/α^2 의 계수
            const kOf = (s: Q) => s.sub(a0).div(alpha);
            const D = (s: Q) =>
              at(B, kOf(s)).mul(at(B, kOf(s))).sub(four.mul(s).mul(at(C, kOf(s)))).div(alpha.mul(alpha));
            const [d2, d1, d0] = fit((u: Q) => D(u.mul(alpha)));
            const abs1 = d1.cmp(Qn(0)) < 0 ? d1.neg() : d1;
            key = `t ${d2} ${abs1} ${d0}`;
          }
          out.push({ f, v, math, key });
        } catch {
          continue;
        }
      }
    }
  return out;
}
const specOf = (key: string) =>
  conditionLessons.flatMap((l) => l.specs).find((s) => s.key === key)!;
/** 판별식의 열쇠(quadKeys)로 같은 문항을 가리는 차시. 범위가 붙은 차시는 rangeKeys 로 가린다. */
const BY_DISCRIMINANT = new Set(["HC10228"]);
/** k 에 대한 이차 이하의 식 c0 + c1 k + c2 k^2 */
type K3 = [number, number, number];
const fitK = (s: Parameters<typeof put>[0]): K3 => {
  const [v0, v1, v2] = [0, 1, 2].map((k) => qNum(val(put(s, "k", rat(Qn(k))))));
  const c2 = (v2 - 2 * v1 + v0) / 2;
  return [v0, v1 - v0 - c2, c2];
};
/** p(k+t) */
const shiftK = ([c0, c1, c2]: K3, t: number): K3 => [c0 + c1 * t + c2 * t * t, c1 + 2 * c2 * t, c2];
const FLIP: Record<string, string> = { "\\ge": "\\le", "\\le": "\\ge", ">": "<", "<": ">" };
/** HC10229 에서 열쇠로 잰 문항들 */
function rangeKeys() {
  const out: { f: (typeof families)[number]; v: number; key: string; loose: string }[] = [];
  for (const f of families) {
    if (f.high.lesson !== "HC10229") continue;
    for (const [v, item] of itemsOf(f).entries()) {
      const body = item.content.split("①")[0];
      const key = rangeKeyOf(body);
      if (key) out.push({ f, v, key, loose: rangeKeyOf(body, true)! });
    }
  }
  return out;
}
/**
 * HC10229 의 같은 문항 열쇠(리드 2026-12-23: «x와 k를 각각 평행이동하고 부호를 바꾸고 양변에 배수를 곱해 같아지면 같은 문항»).
 * 수로 적힌 범위가 붙은 이차부등식 하나를 읽어, 범위의 한 끝을 0 으로 옮기고(x 평행이동 · x→-x 는 다른 끝에서 거꾸로 재어
 * 작은 쪽을 고른다), 이차항의 계수로 나누고(배수 · 부호 — 부등호도 같이 뒤집는다), k 를 옮겨 일차항의 k 없는 부분(없으면
 * 상수항의 k 일차 부분이나 k 상수 부분)을 지우고, k 의 부호를 맞춘다. 범위가 여럿이면 모두 같은 끝에서 잰다.
 * 이차항의 계수에 k 가 있는 문항, 이차식이 둘 이상이거나 x · k 밖의 문자가 있는 문항은 재지 않는다(undefined).
 */
function rangeKeyOf(body: string, loose = false): string | undefined {
  /** loose 이면 부등식의 등호를 가리지 않는다(< 와 ≤ 를 같게) */
  const lo = (r: string) => (!loose ? r : r === "<" ? "\\le" : r === ">" ? "\\ge" : r);
  // 범위: a≤x≤b, a<x<b, x≥a, x<b 등. 끝은 정수나 분수(\dfrac). 끝없는 쪽은 null
  const NUM = String.raw`-?(?:\d+|\\dfrac\{\d+\}\{\d+\})`;
  const num = (s: string) => {
    const m = s.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
    return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(s);
  };
  const rangeRe = new RegExp(String.raw`\$(?:(${NUM})(\\le |<))?x(?:(\\le |<|\\ge |>)(${NUM}))?\$`, "g");
  let ranges = [...body.matchAll(rangeRe)]
    .filter(([, a, , , b]) => a !== undefined || b !== undefined)
    .map(([, a, r1, r2, b]): [number | null, string, number | null, string] =>
      a !== undefined
        ? [num(a), r1!, b === undefined ? null : num(b), r2 ?? ""]
        : r2 === "\\ge " || r2 === ">"
          ? [num(b!), r2 === ">" ? "<" : "\\le ", null, ""]
          : [null, "", num(b!), r2!],
    );
  // 정수 x 만 보는 문항은 범위를 정수의 닫힌 끝으로 고친다(x>1 과 x≥2, x≤-9/4 와 x≤-3 은 같은 범위다).
  const ints = /모든 정수 \$x\$/.test(body);
  if (ints)
    ranges = ranges.map(([p, pr, q, qr]) => [
      p === null ? null : pr === "<" ? Math.floor(p) + 1 : Math.ceil(p),
      p === null ? "" : "\\le ",
      q === null ? null : qr === "<" ? Math.ceil(q) - 1 : Math.floor(q),
      q === null ? "" : "\\le ",
    ]);
  if (!ranges.length) return undefined;
  // 재는 식: 이차식 하나 · (x-r)×이차식 · 두 이차함수의 그래프의 위아래(앞의 식에서 뒤의 식을 뺀다)
  const prod = body.match(/\$\(x([+-]\d+)\)\(([^()$]*x\^2[^()$]*)\)(\\le |\\ge |<|>)0\$/);
  const graphs = [...body.matchAll(/\$y=([^$\n]*x\^2[^$\n]*)\$/g)].map(([, m]) => m);
  let math: string;
  if (prod) math = `${prod[2]}${prod[3]}0`;
  else if (graphs.length === 2 && /그래프보다/.test(body)) {
    const rel = /항상 아래쪽/.test(body)
      ? "<"
      : /위쪽에 있는 부분이 없/.test(body)
        ? "\\le "
        : /항상 위쪽/.test(body)
          ? ">"
          : /아래쪽에 있는 부분이 없/.test(body)
            ? "\\ge "
            : undefined;
    if (!rel) return undefined;
    math = `${graphs[0]}-(${graphs[1]})${rel}0`;
  } else {
    const ineqs = [...body.matchAll(/\$([^$\n]*x\^2[^$\n]*)\$/g)].map(([, m]) => m);
    if (ineqs.length !== 1) return undefined;
    math = ineqs[0];
  }
  if (/[a-jl-wyz|]/.test(math.replace(/\\[a-zA-Z]+/g, ""))) return undefined;
  let read, As, Bs, Cs;
  try {
    read = readIneq(math);
    [As, Bs, Cs] = tri(read.f);
  } catch {
    return undefined; // 치환한 사차식 등은 재지 않는다
  }
  const [A, a1, a2] = fitK(As);
  const round = (x: number) => String(Math.round(x * 1e6) / 1e6 + 0);
  const los = ranges.map((r) => r[0]);
  const his = ranges.map((r) => r[2]);
  // 닫힌 범위의 길이(x 의 배율을 맞출 때 쓴다). 반직선이 섞이면 null
  const span = los.every((x) => x !== null) && his.every((x) => x !== null)
    ? Math.max(...(his as number[])) - Math.min(...(los as number[]))
    : null;
  if (a2 === 0 && a1 !== 0) {
    // 이차항의 계수가 αk+β 이고 일차항 · 상수항에 k 가 없으면(재검토 2026-12-24: kx²-8x-24>0 (-2≤x≤0) 와 kx²-6x-9≥0 (-1≤x≤0) 은
    // x=2y 로 같다) 식은 «x² 의 k 배 + 일차식»의 묶음이다. k 의 일차 치환 · 양변의 배수가 그 묶음을 바꾸지 않으므로,
    // 범위를 [0, 1] 로 옮긴 좌표에서 x² 의 근(x=0)과 일차식의 근의 자리, 일차식을 오르는 쪽으로 맞춘 부등호만 남긴다.
    const [Bk, Ck] = [fitK(Bs), fitK(Cs)];
    if (prod || !span || Bk[1] || Bk[2] || Ck[1] || Ck[2] || !Bk[0]) return undefined;
    const [lo0, hi0] = [Math.min(...(los as number[])), Math.max(...(his as number[]))];
    const keys = [1, -1].map((s) => {
      const y = (x: number) => (s > 0 ? x - lo0 : hi0 - x) / span;
      const rel = lo(Bk[0] * s < 0 ? FLIP[read.rel] : read.rel);
      const spans = ranges
        .map(([p, pr, q, qr]) => (s > 0 ? [round(y(p!)), pr, qr, round(y(q!))] : [round(y(q!)), qr, pr, round(y(p!))]).join(":"))
        .sort();
      return ["문자", spans.join(","), rel, round(y(0)), round(y(-Ck[0] / Bk[0]))].join(" ");
    });
    return keys.sort()[0];
  }
  if (a1 !== 0 || a2 !== 0) return undefined;
  const [B, C] = [fitK(Bs), fitK(Cs)];
  const root = prod ? -Number(prod[1]) : null;
  // 정수 x 에서 축에 가장 가까운 정수가 범위에 들면 범위는 답에 쓰이지 않는다. 그때는 범위 없이 이차식의 꼴만 잰다.
  if (ints && root === null && B[1] === 0 && B[2] === 0) {
    const nearest = Math.round(-B[0] / (2 * A));
    if (ranges.every(([p, , q]) => (p === null || p <= nearest) && (q === null || nearest <= q))) {
      const b = Math.abs((B[0] + 2 * A * nearest) / A);
      const c = C.map((x) => x / A);
      const rel = lo(A < 0 ? FLIP[read.rel] : read.rel);
      return ["범위없음", rel, b, Math.abs(c[1]), c[2]].map((x) => String(typeof x === "number" ? Math.round(x * 1e6) / 1e6 + 0 : x)).join(" ");
    }
  }
  const ends: [number, number][] = [];
  if (los.every((x) => x !== null)) ends.push([Math.min(...(los as number[])), 1]);
  if (his.every((x) => x !== null)) ends.push([Math.max(...(his as number[])), -1]);
  // 닫힌 범위는 x 의 배율도 맞춘다(재검토 2026-12-24: x=2y 로 같아지는 짝). 범위의 길이를 1 로 놓는다.
  const L = span ?? 1;
  const keys = ends.map(([x0, s]) => {
    let b = B.map((c, j) => (s * (c + (j === 0 ? 2 * A * x0 : 0))) / A / L) as K3;
    let c = C.map((cc, j) => (cc + B[j] * x0 + (j === 0 ? A * x0 * x0 : 0)) / A / (L * L)) as K3;
    const t = b[1] !== 0 ? -b[0] / b[1] : c[2] !== 0 ? -c[1] / (2 * c[2]) : c[1] !== 0 ? -c[0] / c[1] : 0;
    b = shiftK(b, t);
    c = shiftK(c, t);
    if ((b[1] !== 0 ? b[1] : c[1]) < 0) {
      b = [b[0], -b[1], b[2]];
      c = [c[0], -c[1], c[2]];
    }
    // k 의 배율: k 를 λk 로 바꾸어 첫 k 의 계수를 1 로 놓는다(양변의 배수와 함께 «배율만 다른 짝»을 잡는다).
    const lam = b[1] !== 0 ? 1 / b[1] : c[1] !== 0 ? 1 / Math.abs(c[1]) : c[2] !== 0 ? 1 / Math.sqrt(Math.abs(c[2])) : 1;
    b = [b[0], b[1] * lam, b[2] * lam * lam];
    c = [c[0], c[1] * lam, c[2] * lam * lam];
    const at = (x: number | null) => (x === null ? "∞" : round((s * (x - x0)) / L));
    const spans = ranges
      .map(([p, pr, q, qr]) => (s > 0 ? [at(p), pr, qr, at(q)] : [at(q), qr, pr, at(p)]).join(":"))
      .sort();
    // (x-r)×이차식은 x→-x 에서 일차식의 부호가 바뀌므로 부등호도 뒤집는다. 일차식의 근도 옮긴 자리로 적는다.
    const rel0 = A < 0 ? FLIP[read.rel] : read.rel;
    const rel = lo(root !== null && s < 0 ? FLIP[rel0] : rel0);
    const r = root === null ? [] : [`근 ${round((s * (root - x0)) / L)}`];
    return [spans.join(","), rel, ...r, ...[...b, ...c].map((n) => String(Math.round(n * 1e6) / 1e6 + 0))].join(" ");
  });
  return keys.sort()[0];
}

describe("값은 맞아도 지면에 남는 흠", () => {
  it("서술형의 부분 점수는 만점의 내용이 아니라 덜 한 상태를 적는다", () => {
    const unfinished =
      /으나|지 않았|지 않고|지 못했|못했다|하나(?:에서)?만|만 바르게|일부만|하나라도|가운데 하나를|한쪽만/;
    let count = 0;
    for (const { specs } of conditionLessons)
      for (const s of specs.filter((t) => t.format === "서술형"))
        for (const a of s.args)
          for (const step of s.make(...a).steps)
            if (typeof step !== "string") {
              count += 1;
              expect(step[1], s.key).toMatch(unfinished);
              expect(step[3], s.key).not.toBe(step[0]);
              expect(step[2], s.key).not.toBe(step[0]);
            }
    expect(count).toBeGreaterThanOrEqual(2 * 5 * 6 * codes.length);
  });
  it("해설과 채점 기준에 쓰지 않는 말과 뒤 차시의 도구가 없다", () => {
    const words = [
      "필요충분조건",
      "필요조건",
      "충분조건",
      "대우",
      "가우스",
      "산술평균",
      "기하평균",
      "\\sqrt{\\sqrt",
    ];
    // 해의 조건과 제한된 범위 차시는 연립이차부등식을 쓰지 않는다.
    const early = ["연립부등식", "연립이차부등식"];
    for (const f of families)
      for (const item of itemsOf(f)) {
        const text = textOf(item);
        for (const word of words)
          expect(text, `${f.id} ${word}`).not.toContain(word);
        if (f.high.lesson <= "HC10229")
          for (const word of early)
            expect(text, `${f.id} ${word}`).not.toContain(word);
        // 물음표와 번호 매김은 발문에만 있다.
        expect(text.replace(item.content, ""), f.id).not.toContain("?");
      }
  });
  it("발문 · 보기 · 해설 · 채점 기준에 기계 표기와 군더더기 괄호가 없다", () => {
    for (const [bad, n] of [
      ["$\\dfrac{D}{4}=1k^2-3k$", 1],
      ["$x^2+-2x$", 2],
      ["$4\\times -3$", 1],
      ["$2(k)$", 1],
      ["$\\dfrac{D}{4}=(k+3)^2-k4k$", 1],
      ["$(k+3)^2-4k^2$, $2k(k+1)$, $\\dfrac{1}{2}x$", 0],
      ["$f(1)=4$, $x^2-(a+1)x$", 0],
    ] as const)
      expect(machine(bad), bad).toHaveLength(n);
    let count = 0;
    for (const f of families)
      for (const item of itemsOf(f)) {
        count += 1;
        const text = textOf(item);
        expect(machine(text), f.id).toEqual([]);
        // 조사 고침은 «이라는»을 다루지 않는다. 받침 없이 읽히는 수 뒤에는 «라는»이다.
        expect(text, f.id).not.toMatch(/\$-?\d*[2459]\$이라는/);
        expect(needlessParens(text), f.id).toEqual([]);
        expect(looseDiscriminant(item.content), f.id).toEqual([]);
        expect(givenAnswer(item.content, item.answer), f.id).toEqual([]);
      }
    expect(count).toBe(codes.reduce((s, c) => s + itemCount(c), 0));
  });
  it("해설에 같은 식을 «곧»이나 등호로 되풀이하지 않는다", () => {
    expect(repeated("$\\dfrac{D}{4}=k^2-1=k^2-1=0$, $k^2-1=0$")).toHaveLength(1);
    for (const f of families)
      for (const item of itemsOf(f)) {
        expect(
          textOf(item).match(/\$([^$\n]+)\$, 곧 \$\1\$/)?.[0],
          f.id,
        ).toBeUndefined();
        expect(repeated(textOf(item)), f.id).toEqual([]);
      }
  });
  it("수 뒤의 조사는 분수면 분자를 끝에 읽는다", () => {
    expect([2, 3, -4, 10, 1.5, 0.75, 1.25, 4 / 3].map((v) => after(v))).toEqual(
      ["가", "이", "가", "이", "이", "이", "가", "가"],
    );
  });
});

describe("이차부등식의 조건의 유형", () => {
  it("차시마다 서른 유형이고 제목 · 전략 · 발문의 뼈대가 다른 차시와도 겹치지 않는다", () => {
    for (const { lesson, specs } of conditionLessons) {
      expect(specs.length, lesson).toBe(typeCount(lesson));
      for (const s of specs)
        expect(s.args.length, `${lesson} ${s.key}`).toBe(lesson === "HC10232" ? (HC10232_SHORT[s.key] ?? 5) : 5);
    }
    const seen = new Map<string, string>();
    for (const { lesson, specs } of HIGH_LESSON_SPECS)
      for (const s of specs) {
        const prompts = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
        for (const k of new Set([
          `제목 ${s.title}`,
          `전략 ${s.plan}`,
          ...prompts.map((t) => `발문 ${t.replace(/\d+|\s|[+-]/g, "")}`),
        ])) {
          if (codes.includes(lesson))
            expect(seen.get(k), `${lesson} ${s.key} · ${k}`).toBeUndefined();
          seen.set(k, `${lesson} ${s.key}`);
        }
      }
  });
  it("난도와 문항 형식의 열다섯 조합에 두 유형씩 있다", () => {
    for (const { lesson, specs } of conditionLessons) {
      const cells = new Map<string, number>();
      for (const s of specs)
        cells.set(
          `${s.difficulty} ${s.format}`,
          (cells.get(`${s.difficulty} ${s.format}`) ?? 0) + 1,
        );
      if (lesson === "HC10232") {
        expect(Object.fromEntries(cells), lesson).toEqual(HC10232_TYPES);
        continue;
      }
      expect(cells.size, lesson).toBe(15);
      for (const [cell, n] of cells) expect(n, `${lesson} ${cell}`).toBe(2);
    }
  });
  it("개념 · 선수 개념 · 성취기준 · 능력 영역이 등록부에 있다", () => {
    const known = new Set([
      ...HIGH_CONCEPTS.map((c) => c.id),
      ...(["중1", "중2", "중3"] as const).flatMap((g) =>
        getConceptBlankCoreGradeBank(g).concepts.map((c) => c.id),
      ),
    ]);
    const abilities = new Map<string, Set<string>>();
    const used = new Set<string>();
    for (const f of families) {
      const { lesson, concepts, standards, spec } = f.high;
      expect(concepts.length, f.id).toBeGreaterThan(0);
      expect(spec.pre.length, f.id).toBeGreaterThan(0);
      for (const id of [...concepts, ...spec.pre])
        expect(known.has(id), `${f.id} ${id}`).toBe(true);
      for (const id of concepts) used.add(id);
      for (const id of spec.pre) {
        expect(concepts, f.id).not.toContain(id);
        const m = /^h1-(\d\d)-(\d\d)-/.exec(id);
        if (m) expect(`HC1${m[1]}${m[2]}` < lesson, `${f.id} ${id}`).toBe(true);
      }
      expect(standards).toEqual(
        expect.arrayContaining([...highLesson(lesson).standards]),
      );
      abilities.set(
        lesson,
        (abilities.get(lesson) ?? new Set()).add(spec.ability),
      );
    }
    for (const [lesson, set] of abilities) expect(set.size, lesson).toBe(4);
    for (const code of codes) {
      const head = `h1-${code.slice(3, 5)}-${code.slice(5)}-`;
      for (const c of HIGH_CONCEPTS)
        if (c.id.startsWith(head)) expect(used.has(c.id), c.id).toBe(true);
    }
  });
  it("객관식은 한 유형 안에서 정답의 자리와 값이 겹치지 않고, 차시의 정답 번호가 고르다", () => {
    const marks = new Map<string, Map<string, number>>();
    for (const f of families.filter((g) => g.formats[0] === "객관식")) {
      const items = itemsOf(f);
      const values = items.map((i) => {
        const options = [...i.content.matchAll(/([①②③④⑤]) (.+)/g)];
        expect(options, f.id).toHaveLength(5);
        expect(new Set(options.map((o) => o[2])).size, f.id).toBe(5);
        return options.find((o) => o[1] === i.answer.trim())?.[2];
      });
      const own = items.map((i) => i.answer);
      expect(new Set(own).size, `${f.id} ${own}`).toBe(5);
      expect(new Set(values).size, `${f.id} ${values}`).toBe(5);
      const tally = marks.get(f.high.lesson) ?? new Map<string, number>();
      for (const m of own) tally.set(m, (tally.get(m) ?? 0) + 1);
      marks.set(f.high.lesson, tally);
    }
    for (const [lesson, tally] of marks)
      for (const [m, n] of tally) {
        expect(n, `${lesson} ${m}`).toBeGreaterThanOrEqual(7);
        expect(n, `${lesson} ${m}`).toBeLessThanOrEqual(13);
      }
  });
  it("<보기>형은 한 유형 안에서 다섯 문항이 서로 다른 조합을 답으로 한다", () => {
    for (const f of families.filter((g) => g.formats[0] === "객관식"))
      for (const item of itemsOf(f)) {
        if (!item.content.includes("<보기>")) continue;
        const chosen = itemsOf(f).map((i) => {
          const line = [...i.content.matchAll(/([①②③④⑤]) (.+)/g)].find(
            (o) => o[1] === i.answer.trim(),
          );
          return line?.[2];
        });
        expect(new Set(chosen).size, f.id).toBe(5);
        break;
      }
  });
  it("x와 문자를 평행이동하고 양변에 배수를 곱해 같아지는 이차식을 두 문항이 쓰지 않는다", () => {
    // 열쇠: 이차항의 계수 A 가 문자에 따르지 않으면 D/A^2 을 문자의 이차식으로 보아 그 최고차 계수와 판별식,
    // A=αk+β 이면 k 를 옮겨 A=αk 로 놓은 D/α^2 의 세 계수(일차항은 부호를 뗀다 — k→-k 와 양변에 -1).
    // 둘 다 x · 문자의 평행이동, x→-x, 문자의 부호, 양변의 배수에 변하지 않는다.
    // 같은 물음을 하는 유형끼리 견준다. «해가 없다»와 «모든 실수에서 성립한다»는 같은 물음이다. 나머지는 유형마다.
    const ASKS: Record<string, string> = {
      "letter-leading-single-solution-value": "one",
      "single-solution-three-cases-written": "one",
      "single-solution-with-sign-of-k": "one",
      "all-real-range-end-sum": "all",
      "all-real-strict-range-written": "all",
      "no-solution-integer-count": "all",
      "letter-leading-excluded-integer-count": "all",
      "letter-leading-all-real-range-written": "all",
      "no-solution-letter-leading-range-written": "all",
      "no-solution-letter-leading-extreme-value": "all",
    };
    const owner = new Map<string, string>();
    const clash: string[] = [];
    for (const { f, v, math, key: k } of quadKeys()) {
      if (!BY_DISCRIMINANT.has(f.high.lesson)) continue;
      const who = `${f.high.spec.key}#${v + 1} ${math}`;
      const key = `${f.high.lesson} ${ASKS[f.high.spec.key] ?? f.high.spec.key} ${k}`;
      const seen = owner.get(key);
      if (seen && !seen.startsWith(`${f.high.spec.key}#${v + 1} `)) clash.push(`${seen} = ${who}`);
      else owner.set(key, who);
    }
    expect(clash).toEqual([]);
  });
  it("묻는 것이 다른 유형 사이에서도 같은 열쇠의 이차식은 검토에서 받아들인 짝만 쓴다", () => {
    // 리드 검토(4a4d5dc4d)가 «묻는 것이 다르다»로 받아들인 짝. 이 밖의 짝(해가 하나 ↔ 해가 없음, 해가 없음 ↔ 해를 가짐)은 같은 문항으로 본다.
    const accepted = new Set([
      "all-real-range-end-sum#4 judge-discriminant-range-statements#3",
      "no-solution-integer-count#2 judge-discriminant-range-statements#4",
      "all-real-range-end-sum#1 judge-discriminant-range-statements#5",
      "all-real-range-end-sum#2 judge-discriminant-range-statements#1",
      "single-solution-with-sign-of-k#1 judge-discriminant-range-statements#2",
      "letter-leading-single-solution-value#1 no-solution-letter-leading-range-written#1",
      "letter-leading-single-solution-value#2 no-solution-letter-leading-range-written#2",
    ].map((p) => p.split(" ").sort().join(" ")));
    const owner = new Map<string, string>();
    const clash: string[] = [];
    const used = new Set<string>();
    for (const { f, v, key: k } of quadKeys()) {
      if (!BY_DISCRIMINANT.has(f.high.lesson)) continue;
      const who = `${f.high.spec.key}#${v + 1}`;
      const key = `${f.high.lesson} ${k}`;
      const seen = owner.get(key);
      if (!seen) owner.set(key, who);
      else if (seen.split("#")[0] !== f.high.spec.key) {
        const pair = [seen, who].sort().join(" ");
        if (accepted.has(pair)) used.add(pair);
        else clash.push(pair);
      }
    }
    expect(clash).toEqual([]);
    // 받아들인 짝이 실제로 있는지도 본다 — 문항을 바꾸어 짝이 사라지면 목록에서 지운다.
    expect([...accepted].filter((p) => !used.has(p))).toEqual([]);
  });
  it("HC10229: 범위와 이차식을 함께 평행이동 · 부호 · 배수로 맞추어 같아지는 두 문항이 한 유형에 없다", () => {
    // 열쇠가 같은 문항을 실제로 잡는지: x 평행이동 · x→-x · k 평행이동 · k 부호 · 양변의 배수로 만든 짝은 같고, 범위를 바꾼 것은 다르다.
    const base = rangeKeyOf("$-1\\le x\\le 2$인 모든 실수 $x$에 대하여 이차부등식 $x^2-2x+k\\ge 0$");
    expect(base).toBeTruthy();
    for (const same of [
      "$0\\le x\\le 3$인 모든 실수 $x$에 대하여 이차부등식 $x^2-4x+k\\ge 0$", // x→x+1 (상수는 k 가 흡수)
      "$-2\\le x\\le 1$인 모든 실수 $x$에 대하여 이차부등식 $x^2+2x+k\\ge 0$", // x→-x
      "$-1\\le x\\le 2$인 모든 실수 $x$에 대하여 이차부등식 $-2x^2+4x-2k\\le 0$", // 양변에 -2
      "$-1\\le x\\le 2$인 모든 실수 $x$에 대하여 이차부등식 $x^2-2x-k+3\\ge 0$", // k→-k+3
    ])
      expect(rangeKeyOf(same), same).toBe(base);
    expect(rangeKeyOf("$-1\\le x\\le 3$인 모든 실수 $x$에 대하여 이차부등식 $x^2-2x+k\\ge 0$")).not.toBe(base);
    expect(rangeKeyOf("$x\\ge 1$인 모든 실수 $x$에 대하여 이차부등식 $x^2-2kx+3\\ge 0$")).toBe(
      rangeKeyOf("$x\\le -1$인 모든 실수 $x$에 대하여 이차부등식 $x^2+2kx+3\\ge 0$"),
    );
    // 재검토(2026-12-24)가 찾은 네 짝 — 열쇠가 못 잡던 까닭: 분수 끝을 못 읽음 · 정수 범위를 닫힌 끝으로 안 고침 ·
    // 곱 (x-r)(…) 과 두 그래프의 위아래를 안 읽음 · 범위가 답에 안 쓰이는 정수 문항 · 등호만 다른 짝.
    for (const [p, q, isLoose] of [
      [
        "$-5\\le x\\le 0$인 모든 실수 $x$에 대하여 부등식 $(x+2)(x^2-2kx+k^2-1)\\le 0$이",
        "$-4\\le x\\le 1$인 모든 실수 $x$에 대하여 부등식 $(x+2)(x^2+2kx+k^2-1)\\ge 0$이",
        false,
      ],
      [
        "$x\\le -\\dfrac{9}{4}$인 모든 정수 $x$에 대하여 이차부등식 $3x^2+14x+k\\ge 0$이",
        "$x>1$인 모든 정수 $x$에 대하여 이차부등식 $3x^2-8x+k\\ge 0$이",
        false,
      ],
      [
        "$x<\\dfrac{5}{2}$인 모든 정수 $x$에 대하여 이차부등식 $2x^2-3x+k\\ge 0$이",
        "$x\\ge -1$인 모든 정수 $x$에 대하여 이차부등식 $-2x^2+7x+k\\le 0$이",
        false,
      ],
      [
        "$-3\\le x\\le 2$에서 이차함수 $y=x^2-2x+k$의 그래프가 이차함수 $y=3x^2+2x+1$의 그래프보다 위쪽에 있는 부분이 없도록",
        "$0\\le x\\le 5$에서 이차함수 $y=2x^2+3x+k$의 그래프가 이차함수 $y=4x^2-5x+3$의 그래프보다 항상 아래쪽에 있도록",
        true,
      ],
      // 두 번째 재검토(2026-12-24): x=2y 로 놓으면 등호만 다른 짝 — 이차항의 계수가 k 인 꼴과, 같은 일을 이차항의 계수가 수인 꼴에서.
      [
        "부등식 $kx^2-8x-24>0$을 만족시키는 $x$가 $-2\\le x\\le 0$인 범위에 적어도 하나 있도록",
        "부등식 $kx^2-6x-9\\ge 0$을 만족시키는 $x$가 $-1\\le x\\le 0$인 범위에 적어도 하나 있도록",
        true,
      ],
      [
        "$0\\le x\\le 2$인 모든 실수 $x$에 대하여 이차부등식 $x^2-2kx+3\\ge 0$이",
        "$0\\le x\\le 1$인 모든 실수 $x$에 대하여 이차부등식 $4x^2-8kx+3\\ge 0$이",
        false,
      ],
    ] as const) {
      expect(rangeKeyOf(p, isLoose), p).toBeTruthy();
      expect(rangeKeyOf(p, isLoose), q).toBe(rangeKeyOf(q, isLoose));
    }
    // 정수 x 라도 축에 가장 가까운 정수가 범위 밖이면 범위를 견준다.
    expect(rangeKeyOf("$x>1$인 모든 정수 $x$에 대하여 이차부등식 $3x^2-8x+k\\ge 0$이")).not.toBe(
      rangeKeyOf("$x>0$인 모든 정수 $x$에 대하여 이차부등식 $3x^2-8x+k\\ge 0$이"),
    );
    const keys = rangeKeys();
    // 열쇠가 재는 유형의 수. 그래프와 직선의 위아래 · f(x)로 적은 식 · 문자 계수 · 치환 · 절댓값 · 두 식의 유형과
    // 범위의 끝이 k 로 움직이는 유형(2026-12-24 에 상수항이 k 의 이차식인 유형을 0≤x≤k 로 바꾸어 12)은 재지 않는다
    // (그 유형들은 유형 안에서 인자가 바뀌는 자리가 달라 손으로 견주었다). 줄면 열쇠가 문항을 놓치기 시작한 것이다.
    // 재검토(2026-12-24) 뒤 두 이차함수의 그래프의 위아래와 (x-r)×이차식을 재어 14, 두 번째 재검토 뒤 이차항의 계수가 k 이고
    // 일차항 · 상수항이 수인 꼴을 재어 15.
    expect(new Set(keys.map((k) => k.f.high.spec.key)).size).toBe(15);
    const owner = new Map<string, string>();
    const clash: string[] = [];
    // 한 유형 안에서는 부등식의 등호만 다른 것도 같은 문항으로 본다(재검토 2026-12-24: «상수와 등호만 다르다»).
    // 범위의 끝이 열렸는지 닫혔는지는 그대로 견준다.
    for (const { f, v, loose } of keys) {
      const who = `${f.high.spec.key}#${v + 1}`;
      const k = `${f.high.spec.key} ${loose}`;
      const seen = owner.get(k);
      if (seen) clash.push(`${seen} = ${who}`);
      else owner.set(k, who);
    }
    expect(clash).toEqual([]);
  });
  it("HC10229: 묻는 것이 다른 유형 사이에서도 같은 열쇠의 문항이 없다", () => {
    const owner = new Map<string, string>();
    const clash: string[] = [];
    for (const { f, v, key } of rangeKeys()) {
      const who = `${f.high.spec.key}#${v + 1}`;
      const seen = owner.get(key);
      if (!seen) owner.set(key, who);
      else if (seen.split("#")[0] !== f.high.spec.key) clash.push(`${seen} = ${who}`);
    }
    expect(clash).toEqual([]);
  });
  it("HC10229: x의 범위를 지워도 답이 그대로인 문항은 한 유형에 둘을 넘지 않는다", () => {
    // 총괄 결정(2026-12-24): 범위 문항인데 범위를 지워도 같은 답이면 범위가 놀고 있다. 유형마다 둘까지만 둔다.
    // 범위 끝의 자리를 ±40 으로 넓혀 검산을 다시 돌린다. 닫힌 범위는 [아래 끝, 위 끝] 짝, 반직선은 [끝] 하나(방향은 발문에서 읽는다).
    // 끝이 k 로 움직이는 유형 · 정수 x 만 보는 유형 · 일차식의 근이 범위 안이어야 하는 유형은 범위를 지우면 물음이 없어져 재지 않는다.
    const W = 40;
    const ENDS: Record<string, readonly (readonly number[])[]> = {
      "closed-range-bound-by-constant": [[0, 1]],
      "linear-coefficient-endpoints-integer-count": [[0, 1]],
      "has-solution-closed-range-integer-minimum": [[1, 2]],
      "downward-closed-range-written": [[0, 1]],
      "parabola-below-line-on-range-written": [[0, 1]],
      "open-range-endpoint-extreme": [[0, 1]],
      "parabola-below-parabola-on-range": [[0, 1]],
      "both-signs-on-range-integer-count": [[1, 2]],
      "parabola-below-line-slope-written": [[0, 1]],
      "has-solution-endpoints-or-written": [[1, 2]],
      "letter-leading-fixed-axis-range-ends": [[0, 1]],
      "graph-between-two-lines-written": [[0, 1]],
      "two-variables-max-below-min-extreme": [[2, 3], [4, 5]],
      "letter-leading-has-solution-closed-range-written": [[1, 2]],
      "line-through-origin-between-parabolas-written": [[0, 1]],
      "substitution-quadratic-in-quadratic-written": [[0, 1]],
      "absolute-split-range-minimum": [[0, 1]],
      "half-line-constant-minimum": [[0]],
      "half-line-no-solution-maximum": [[1]],
      "half-line-moving-axis-written": [[0]],
      "letter-leading-half-line-moving-axis-minimum": [[0]],
    };
    const txt = (a: unknown) => (typeof a === "object" ? inspect(a, { depth: 20 }) : JSON.stringify(a));
    const lesson = conditionLessons.find((l) => l.lesson === "HC10229")!;
    const measured: string[] = [];
    const over: string[] = [];
    for (const s of lesson.specs) {
      const ends = ENDS[s.key];
      if (!ends) continue;
      measured.push(s.key);
      const same: number[] = [];
      s.args.forEach((a, i) => {
        const c = s.make(...(a as never[]));
        const p = typeof s.prompt === "string" ? s.prompt : s.prompt[c.form ?? 0];
        const wide = [...c.slots];
        for (const e of ends) {
          if (e.length === 2) [wide[e[0]], wide[e[1]]] = [-W, W];
          else {
            let j = 0;
            const filled = p.replace(/@/g, () => (j++ === e[0] ? "@@" : "#"));
            wide[e[0]] = /x\\ge @@|x>@@/.test(filled) ? -W : W;
          }
        }
        const run = (slots: readonly unknown[]) =>
          txt(s.check(slots.map(String), c.form ?? 0, [], undefined as never).answer);
        const r0 = run(c.slots);
        let r1 = "throw";
        try {
          r1 = run(wide);
        } catch {
          /* 넓힌 범위에서 검산이 서지 않으면 답이 바뀐 것으로 본다. */
        }
        if (r0 === r1) same.push(i + 1);
      });
      if (same.length > 2) over.push(`${s.key}: #${same.join(" #")}`);
    }
    // 재는 유형이 빠지면 이 시험이 헛돈다
    expect(measured.length).toBe(Object.keys(ENDS).length);
    expect(over).toEqual([]);
  });
  it("다른 유형과 같은 이차식을 발문에 쓰지 않는다", () => {
    const owner = new Map<string, string>();
    for (const f of families)
      for (const item of itemsOf(f))
        for (const [, math] of item.content.matchAll(/\$([^$\n]*x\^2[^$\n]*)\$/g)) {
          // 미정계수만 적은 식(x^2+ax+b 등)은 같은 식이 아니다.
          if (/[a-jl-wyz]/.test(math.replace(/\\[a-zA-Z]+/g, ""))) continue;
          const key = math.replace(/\s/g, "");
          const seen = owner.get(key);
          if (seen) expect(seen, key).toBe(f.id);
          owner.set(key, f.id);
        }
  });
});

describe("채점 기준의 대안대로 하면 정답이 나오고 오류대로 하면 정답이 나오지 않는다", () => {
  it("HC10228 서술형: 오류로 적은 풀이를 따라 계산하면 답이 달라진다", () => {
    // 두 이차항 계수 경우: «D>0»으로 거꾸로 세우면 판별식의 범위가 정답과 겹치지 않는다.
    const two = specOf("two-zero-leading-cases-range-written");
    for (const [m, n] of two.args as [number, number][]) {
      // 1/4 D = (k-m)^2-(k-m)(k-n) = (k-m)(n-m), 정답은 k=m 쪽 끝을 포함한 반직선
      const sign = n - m;
      const wrong = (k: number) => (k - m) * sign > 0 && (k - m) * (k - n) > 0;
      const right = (k: number) => k === m || ((k - m) * sign < 0 && (k - m) * (k - n) > 0);
      const probes = [m - 3, m - 1, m, m + 1, m + 3];
      expect(probes.some((k) => wrong(k) !== right(k) && k !== m), `${m} ${n}`).toBe(true);
    }
    // 계수를 거꾸로 찾는 유형: 두 근의 부호를 바꾸어 읽으면 a+b가 달라진다.
    const coef = specOf("coefficients-from-k-range-written");
    for (const [, h, p, q] of coef.args as [number, number, number, number][]) {
      const right = 2 * h - p - q + (p * q + h * h);
      const wrong = 2 * h + p + q + (p * q + h * h);
      expect(wrong, `${h} ${p} ${q}`).not.toBe(right);
    }
    // 두 계수의 곱: 꼭짓점이 늘 범위 밖이다(안이면 «모든 실수에서 0 이상»이 놀게 된다). 꼭짓점의 값은 정답과 다르다.
    const prod = specOf("product-of-coefficients-maximum-written");
    for (const [s, t] of prod.args as [number, number][]) {
      // b = t - s^2 - s a, ab = -s a^2 + (t - s^2) a, D = a^2 + 4 s a - 4 (t - s^2) <= 0
      const lo = -2 * s - 2 * Math.sqrt(t);
      const hi = -2 * s + 2 * Math.sqrt(t);
      const ab = (a: number) => -s * a * a + (t - s * s) * a;
      const top = (t - s * s) / (2 * s);
      const inside = top > lo && top < hi;
      expect(inside, `꼭짓점이 범위 안: ${s} ${t}`).toBe(false);
      const best = inside ? ab(top) : Math.max(ab(lo), ab(hi));
      expect(prod.make(s, t).answer, `${s} ${t}`).toContain(
        Number.isInteger(best) ? String(best) : "dfrac",
      );
      const error = inside ? Math.max(ab(lo), ab(hi)) : ab(top);
      expect(Math.abs(error - best), `${s} ${t}`).toBeGreaterThan(1e-9);
    }
  });
  it("HC10229 서술형: 범위 안의 꼭짓점을 빠뜨리거나 한 끝만 보면 답이 달라진다", () => {
    // 촘촘한 격자에서 직접 잰 극값(풀이의 공식을 쓰지 않는다)
    const grid = (a: number, b: number, h: (x: number) => number) => {
      const vs = Array.from({ length: 6001 }, (_, i) => h(a + ((b - a) * i) / 6000));
      return [Math.min(...vs), Math.max(...vs)];
    };
    const r6 = (n: number) => Math.round(n * 1e6) / 1e6;
    // 원점을 지나는 직선이 두 포물선 사이: x^2+dx+e ≤ kx ≤ x^2+βx+γ (0<a≤x≤b) 는 k ≥ max(f/x), k ≤ min(g/x)
    const line = specOf("line-through-origin-between-parabolas-written");
    for (const [a, b, d, e, beta, gam] of line.args as number[][]) {
      const L = r6(grid(a, b, (x) => (x * x + d * x + e) / x)[1]);
      const U = r6(grid(a, b, (x) => (x * x + beta * x + gam) / x)[0]);
      expect(line.make(a, b, d, e, beta, gam).answer, `${a} ${b}`).toContain(`${L}\\le k\\le ${U}`);
      // 오류: 아래쪽 포물선을 한 끝에서만 본다 · 위쪽 포물선을 양 끝에서만 본다
      const ends = [a, b].map((x) => (x * x + d * x + e) / x);
      expect(Math.min(...ends), `${a} ${b}`).not.toBe(L);
      const gEnds = Math.min(...[a, b].map((x) => (x * x + beta * x + gam) / x));
      if (Math.sqrt(gam) > a && Math.sqrt(gam) < b) expect(r6(gEnds), `${a} ${b}`).not.toBe(U);
    }
    // 치환: t = x^2+px 의 범위를 잘못 잡는 세 길(양 끝의 값만 · 아래 끝만 · t 의 범위를 안 봄) 가운데 하나는 답을 바꾼다
    const sub = specOf("substitution-quadratic-in-quadratic-written");
    for (const [form, a, b, p, q] of sub.args as number[][]) {
      const t = (x: number) => x * x + p * x;
      const low = r6(-grid(a, b, (x) => t(x) * t(x) + q * t(x))[0]);
      const ans = sub.make(form, a, b, p, q).answer;
      if (Number.isInteger(low)) expect(ans, `${a} ${b}`).toContain(`k${form ? ">" : "\\ge "}${low}`);
      const [t0, t1] = [t(a), t(b)].sort((m, n) => m - n);
      const tLo = grid(a, b, t)[0];
      const g = (s: number) => s * s + q * s;
      const wrongs = [
        r6(-grid(t0, t1, g)[0]),
        r6(-grid(tLo, Math.max(tLo, -q / 2) + 50, g)[0]),
        r6(q * q / 4),
      ];
      expect(wrongs.some((w) => w !== low), `${a} ${b}`).toBe(true);
    }
  });
  it("HC10228 역수 계수 유형: 오답의 해설대로 다시 풀면 그 오답이 나온다", () => {
    // 해가 p ≤ x ≤ q 인 ax^2+bx+c ≥ 0 에서 a=-1 로 두면 b=p+q, c=-pq. 정수 x 마다 부호만 정확히 본다(p=pn/pd, pd>0).
    const s = specOf("reciprocal-coefficients-integer-sum");
    const xs = Array.from({ length: 121 }, (_, i) => i - 60);
    const sign = (v: number) => Math.sign(v);
    for (const a of s.args as number[][]) {
      const [form, pn, pd, qn, qd] = a;
      const strict = form === 0;
      // 바른 식 cx^2-bx+a = -(px+1)(qx+1)
      const right = (x: number) => -sign((pn * x + pd) * (qn * x + qd));
      const holds = (g: (x: number) => number, rel: "<" | "<=" | ">=" | ">") => (x: number) =>
        rel === "<" ? g(x) < 0 : rel === "<=" ? g(x) <= 0 : rel === ">=" ? g(x) >= 0 : g(x) > 0;
      const relOf = (flip: boolean) => (strict !== flip ? "<" : ">=") as "<" | ">=";
      const flipped = (flip: boolean) => (strict ? (flip ? "<=" : "<") : flip ? ">" : ">=") as "<" | "<=" | ">=" | ">";
      const sumBy = (ok: (x: number) => boolean) => xs.filter(ok).reduce((t, x) => t + x, 0);
      const mirror = (x: number) => right(-x);
      const cases: readonly (readonly [RegExp, () => number])[] = [
        [/대신 \$bx\$로 계산하여/, () => sumBy(holds(mirror, relOf(false)))],
        [/대신 \$bx\$로 계산하고/, () => sumBy(holds(mirror, flipped(true)))],
        [/^등호가/, () => sumBy(holds(right, flipped(true)))],
        [/처음 해/, () => sumBy((x) => (pd * x - pn) * (qd * x - qn) <= 0)],
        [/역수를 구하면서/, () => sumBy(holds(mirror, relOf(false)))],
        [/역수를 취하지 않고/, () => sumBy((x) => (pd * x + pn) * (qd * x + qn) <= 0)],
        [/개수를/, () => xs.filter(holds(right, relOf(false))).length],
      ];
      const made = s.make(...a);
      expect(made.answer, `${a}`).toBe(`$${sumBy(holds(right, relOf(false)))}$`);
      for (const [shown, why] of made.wrong as [string, string][]) {
        const hit = cases.find(([re]) => re.test(why));
        expect(hit, `${a} ${why}`).toBeTruthy();
        expect(String(hit![1]()), `${a} ${why}`).toBe(String(shown));
        const empty = /합을 \$0\$으로/.test(why);
        if (empty) expect(String(shown), `${a} ${why}`).toBe("0");
      }
    }
  });
  it("HC10228 응용: 꼭짓점이 범위의 끝보다 위이면 오류는 거꾸로 푼 범위로 적는다", () => {
    const s = specOf("letter-leading-all-real-range-written");
    for (const a of s.args) {
      const c = s.make(...a);
      const rows = c.steps.filter((st) => typeof st !== "string") as unknown as string[][];
      const err = rows.at(-1)![3];
      expect(err.includes(c.answer.replaceAll("$", "")), `${a} ${err}`).toBe(false);
    }
  });
});

/* ── HC10231 재검토(2026-12-24): 같은 문항 열쇠 · 조건을 틀리게 읽은 풀이 ── */

/** 열쇠와 조건 읽기를 재는 차시 */
const ROOT_LESSONS = ["HC10231"];
const fillPrompt = (s: ReturnType<typeof specOf>, c: { slots: readonly unknown[]; form?: number }) => {
  let p = typeof s.prompt === "string" ? s.prompt : s.prompt[c.form ?? 0];
  for (const x of c.slots) p = p.replace("@", String(x));
  return p;
};
const answerText = (a: unknown) => (typeof a === "object" ? inspect(a, { depth: 20 }) : JSON.stringify(a));
/** 근의 부호를 학생이 흔히 틀리는 방식으로 읽는다. 묶음 안의 읽기 가운데 하나라도 답을 바꾸면 «답이 바뀐다». */
const z0 = Qn(0);
const sgn = (q: Q) => q.cmp(z0);
const bySP = (p: number, s: number, double: boolean): RootSigns => {
  if (double) return { kind: "roots", signs: [s], double: true, abs: 0 };
  if (p < 0) return { kind: "roots", signs: [-1, 1], double: false, abs: s };
  if (p === 0) return { kind: "roots", signs: [0, s].sort((x, y) => x - y), double: false, abs: 0 };
  return { kind: "roots", signs: [s, s], double: false, abs: 0 };
};
const isQuad = (c: Coefs) => !c[0].eq(z0);
const sumSign = (c: Coefs) => sgn(c[1].neg().div(c[0]));
const prodSign = (c: Coefs) => sgn(c[2].div(c[0]));
type Fault = (c: Coefs, r: RootSigns) => RootSigns;
const FAULTS: Record<string, Fault[]> = {
  // 판별식의 등호: 중근을 «실근 없음»으로, 또는 «서로 다른 두 근»으로 읽는다
  판별식의등호: [
    (c, r) => (isQuad(c) && r.kind === "roots" && r.double ? { kind: "none" } : r),
    (c, r) => (isQuad(c) && r.kind === "roots" && r.double ? bySP(1, r.signs[0], false) : r),
  ],
  // 판별식을 빼고 합과 곱의 부호로만 읽는다(합이 0 이면 부호가 다른 두 근으로)
  판별식없음: [
    (c, r) =>
      isQuad(c) && r.kind === "none"
        ? sumSign(c) !== 0
          ? bySP(prodSign(c), sumSign(c), false)
          : { kind: "roots", signs: [-1, 1], double: false, abs: 0 }
        : r,
  ],
  // 두 근의 합의 부호를 거꾸로 본다: 부호가 같으면 두 근의 부호를, 다르면 절댓값이 큰 쪽을, 한 근이 0 이면 다른 근의 부호를
  합의부호: [
    (c, r) => {
      if (!isQuad(c) || r.kind !== "roots") return r;
      const p = prodSign(c);
      if (p > 0) return bySP(1, -sumSign(c), r.double);
      if (p < 0) return { ...r, abs: -r.abs };
      return sumSign(c) !== 0 ? bySP(0, -sumSign(c), false) : r;
    },
  ],
  // 두 근의 곱이 0 이어도 같은 부호로, 또는 서로 다른 부호로 본다(곱의 등호)
  곱의등호: [
    (c, r) => (isQuad(c) && r.kind === "roots" && prodSign(c) === 0 && sumSign(c) !== 0 ? bySP(1, sumSign(c), false) : r),
    (c, r) => (isQuad(c) && r.kind === "roots" && prodSign(c) === 0 && sumSign(c) !== 0 ? bySP(-1, sumSign(c), false) : r),
  ],
  // 두 근의 곱을 보지 않고 합의 부호로 두 근을 읽는다
  곱없음: [
    (c, r) => (isQuad(c) && r.kind === "roots" && prodSign(c) < 0 && sumSign(c) !== 0 ? bySP(1, sumSign(c), false) : r),
  ],
  // 이차항의 계수가 음수인데 나누지 않고 -B, C 의 부호를 그대로 합과 곱의 부호로 본다
  이차항의계수: [
    (c, r) => (isQuad(c) && sgn(c[0]) < 0 && r.kind === "roots" ? bySP(-prodSign(c), -sumSign(c), r.double) : r),
  ],
};
/**
 * 틀린 읽기가 닿아도 답이 그대로인 까닭이 «조건이 놀아서»가 아닌 유형 · 읽기. 문항을 바꾸어 답이 바뀌게 되면 지운다(아래 시험이 운다).
 */
const IMPLIED: Record<string, string> = {
  "opposite-signs-larger-abs-range 판별식의등호": "두 근의 곱이 음수이면 판별식이 저절로 양수여서 중근인 k 는 답 근처에 없다.",
  "opposite-signs-larger-abs-written 판별식없음": "두 근의 곱이 음수이면 판별식이 저절로 양수이다.",
  "letter-leading-opposite-signs-larger-count 판별식없음": "두 근의 곱이 음수이면 판별식이 저절로 양수이다.",
  "square-sum-opposite-signs-written 판별식없음": "두 근의 곱이 음수이면 판별식이 저절로 양수이다.",
  "square-sum-opposite-signs-written 합의부호": "두 근의 제곱의 합은 어느 근의 절댓값이 큰지와 상관이 없다.",
  "same-sign-without-sum-count 합의부호": "두 근의 부호가 같은지만 묻는 유형이라 합의 조건을 쓰지 않는다(유형의 뜻).",
  "equal-abs-opposite-signs-value 합의부호": "답의 k 에서 두 근의 합이 0 이라 합의 부호를 거꾸로 보아도 같다 — 조건은 «합이 0»이다.",
  "equal-abs-opposite-signs-value 곱의등호": "두 근의 합이 0 이면 판별식이 두 근의 곱의 -4배라, «두 실근»과 «곱이 음수»가 같은 조건이다.",
  "equal-abs-opposite-signs-value 곱없음": "두 근의 합이 0 이면 판별식이 두 근의 곱의 -4배라, «두 실근»과 «곱이 음수»가 같은 조건이다.",
  "judge-sign-claims 판별식의등호": "거짓인 ㄷ에 적힌 개수는 판별식을 뺀 개수라, 중근을 빼고 센 개수와도 달라 거짓으로 남는다.",
  "quartic-no-real-root-integer-count 판별식의등호":
    "음수인 중근은 «실근 없음»으로 읽어도 x 의 실근이 없다. 판별식의 등호를 틀린 풀이(둘째 경우를 D>0 · 첫째 경우를 D≤0)는 make 가 막는다.",
  "opposite-signs-abs-sum-value-written 합의부호": "부호가 다른 두 근의 절댓값의 합은 두 근의 차의 절댓값이라 어느 근이 큰지와 상관이 없다.",
  "exactly-one-positive-root-integer-count 판별식의등호":
    "«서로 다른 두 실근»이 중근을 빼므로 중근을 «실근 없음»으로 읽든 «서로 다른 두 근»으로 읽든 «하나뿐»이 아니다. 중근을 한 근으로 센 풀이는 make 가 막는다(dk≠0).",
  "exactly-one-positive-root-integer-count 판별식없음": "곱이 음수이면 판별식이 양수이고, 곱이 0 이면 판별식이 합의 제곱이다.",
  "letter-leading-exactly-one-positive-root-range 판별식없음": "두 근의 곱이 음수이면 판별식이 저절로 양수이다.",
  "abs-ratio-opposite-signs-value-written 합의부호":
    "검산이 두 근을 직접 구해 절댓값의 비를 재므로 이 읽기가 닿지 않는다. 합의 부호로 후보를 고르는 실수는 make 가 다른 후보의 합의 부호가 반대인 것으로 막는다.",
  "judge-quartic-root-count-claims 판별식없음":
    "판별식이 음수인 k 를 같은 부호의 두 근으로 읽어도 실근은 0개나 4개라 ㄴ · ㄷ이 그대로이고, ㄱ의 k 에서는 판별식이 음수가 아니다.",
  "judge-quartic-root-count-claims 곱없음":
    "ㄷ의 최댓값은 양수인 중근이 정하도록 지었고(곱이 음수인 범위는 그 아래), ㄱ의 k 에서는 곱이 음수가 아니다.",
  "judge-quartic-root-count-claims 곱의등호": "ㄴ이 거짓인 문항은 곱이 0 인 k 의 다른 근이 음수라 곱의 등호를 어떻게 읽어도 세 실근이 되지 않는다.",
};
/** 문항의 열쇠에 더하는, k 를 담지 않은 수 칸 */
const KEY_SLOTS: Record<string, number[]> = { "abs-ratio-opposite-signs-value-written": [1] };
/** 같은 물음이라 문항을 서로 견주는 짝 유형 */
const PAIRED: Record<string, string> = {
  "both-same-sign-range": "both-same-sign-range-written",
  "opposite-signs-larger-abs-range": "opposite-signs-larger-abs-written",
  "either-equation-both-negative-integer-count": "only-one-equation-both-positive-integer-count",
};

describe("실근의 부호: 같은 문항과 노는 조건", () => {
  it("열쇠는 k 의 일차 치환 · x 의 배율과 부호 · 양변의 배수로 같아지는 방정식을 같게 본다", () => {
    const base = itemKeysOf("$x^2-2(k-1)x+k+5=0$");
    expect(base).toHaveLength(1);
    for (const same of [
      "$x^2+2(k-1)x+k+5=0$", // x→-x
      "$x^2-2kx+k+6=0$", // k→k+1
      "$x^2+2(k+1)x-k+5=0$", // k→-k
      "$4x^2-4(k-1)x+k+5=0$", // x→2x (양변 4배는 아님)
      "$x^2-2(2k-1)x+2k+5=0$", // k→2k
      "$-3x^2+6(k-1)x-3k-15=0$", // 양변 -3배
    ])
      expect(itemKeysOf(same), same).toEqual(base);
    expect(itemKeysOf("$x^2-2(k-1)x+k+6=0$")).not.toEqual(base);
    // x^2 · |x| 의 치환에서는 x→-x 가 없다
    expect(itemKeysOf("$x^4-2(k-1)x^2+k+5=0$")).not.toEqual(itemKeysOf("$x^4+2(k-1)x^2+k+5=0$"));
    // 두 방정식이면 «문항» 열쇠(첫째)는 k 의 치환을 함께, x 와 배수는 따로 맞춘다.
    const two = itemKeysOf("$x^2-2kx+k+2=0$, $x^2+kx-k+3=0$");
    expect(two).toHaveLength(3);
    expect(itemKeysOf("$x^2+2(k+1)x+k+3=0$, $2x^2+2(k+1)x-2k+4=0$")[0]).toBe(two[0]); // k→-k-1, 둘째 식 양변 2배
    expect(itemKeysOf("$x^2-2kx+k+2=0$, $x^2+(k+1)x-k+2=0$")[0]).not.toBe(two[0]); // 둘째 식만 k 를 옮김
    // 방정식마다의 열쇠(둘째부터)는 k 를 옮기지 않는다 — 같은 k 에서 같은 방정식을 두 문항이 쓰지 않게
    expect(itemKeysOf("$x^2+kx-k+3=0$, $x^2-6x+k=0$")).toContain(two[2]);
  });
  it("한 유형(과 짝 유형) 안에서 같은 열쇠의 문항이 없다", () => {
    const clash: string[] = [];
    let measured = 0;
    for (const lesson of conditionLessons.filter((l) => ROOT_LESSONS.includes(l.lesson))) {
      const owner = new Map<string, string>();
      for (const s of lesson.specs) {
        // 짝의 두 유형이 같은 이름을 갖게 한다(앞 판은 앞 유형에 짝의 이름을, 짝에 앞 유형의 이름을 주어 서로 견주지 않았다).
        const group = PAIRED[s.key] ? s.key : (Object.entries(PAIRED).find(([, b]) => b === s.key)?.[0] ?? s.key);
        s.args.forEach((a, i) => {
          const c = s.make(...(a as never[]));
          const body = fillPrompt(s, c).split("①")[0].split("<보기>")[0];
          const keys = itemKeysOf(body);
          if (keys.length) measured++;
          const extra = (KEY_SLOTS[s.key] ?? []).map((j) => String(c.slots[j])).join(",");
          for (const k of keys) {
            const key = `${group} ${k} ${extra}`;
            const who = `${s.key}#${i + 1}`;
            const seen = owner.get(key);
            if (seen && seen !== who) clash.push(`${seen} = ${who} (${k.slice(0, 40)})`);
            else owner.set(key, who);
          }
        });
      }
    }
    expect(measured).toBe(150 * ROOT_LESSONS.length);
    expect(clash).toEqual([]);
  });
  it("판별식의 등호 · 판별식 · 합의 부호 · 곱의 부호 · 이차항의 계수의 부호를 틀리게 읽으면 답이 바뀐다", () => {
    const same: string[] = [];
    const used = new Set<string>();
    const touched = new Map<string, number>();
    for (const lesson of conditionLessons.filter((l) => ROOT_LESSONS.includes(l.lesson)))
      for (const s of lesson.specs)
        for (const [name, reads] of Object.entries(FAULTS)) {
          const hold: number[] = [];
          s.args.forEach((a, i) => {
            const c = s.make(...(a as never[]));
            const run = () => answerText(s.check(c.slots.map(String), c.form ?? 0, [], undefined as never).answer);
            const right = run();
            let hit = false;
            let moved = false;
            try {
              for (const f of reads) {
                signFault.f = f;
                signFault.hit = false;
                let wrong = "검산이 서지 않음";
                try {
                  wrong = run();
                } catch {
                  /* 틀린 읽기로 검산이 서지 않으면 답이 바뀐 것으로 본다 */
                }
                if (signFault.hit) {
                  hit = true;
                  if (wrong !== right) moved = true;
                }
              }
            } finally {
              signFault.f = null;
            }
            if (hit) touched.set(name, (touched.get(name) ?? 0) + 1);
            if (hit && !moved) hold.push(i + 1);
          });
          if (!hold.length) continue;
          const k = `${s.key} ${name}`;
          if (IMPLIED[k]) used.add(k);
          else same.push(`${k}: #${hold.join(" #")}`);
        }
    expect(same).toEqual([]);
    // 까닭을 적어 둔 것이 실제로 쓰이는지 — 문항을 바꾸어 답이 바뀌게 되면 목록에서 지운다.
    expect(Object.keys(IMPLIED).filter((k) => !used.has(k))).toEqual([]);
    // 읽기마다 닿은 문항이 있어야 이 시험이 헛돌지 않는다.
    for (const name of Object.keys(FAULTS)) expect(touched.get(name) ?? 0, name).toBeGreaterThan(5);
  });
});

/* ── HC10232 첫 독립 검토(2026-12-24): 같은 문항 열쇠 · 노는 조건 · 끝값 두 개로 정해지는 보기 ── */

const POS = conditionLessons.find((l) => l.lesson === "HC10232");
/** 차시마다 열쇠를 읽는 방식 */
const modeOf = (lesson: string): Mode => (lesson === "HC10231" ? "sign" : "range");
/** 조건을 빼거나 등호를 바꾸는 자가 닿지 않는 유형과 그 까닭 */
const NO_CONDITIONS: Record<string, string> = {
  "judge-position-claims": "<보기>의 참 · 거짓을 가리는 유형이라 답이 조건의 범위가 아니다. 거짓 보기는 조건 하나를 빠뜨린 범위로 지었다.",
};
const cases32 = () =>
  (POS?.specs ?? []).flatMap((s) =>
    s.args.map((a, i) => {
      const c = s.make(...(a as never[]));
      return { s, i, c, body: fillPrompt(s, c) };
    }),
  );
const NUM32 = /-?\\dfrac\{\d+\}\{\d+\}|-?\d+/g;
const numOf32 = (t: string) => {
  const m = t.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(t);
};

describe.runIf(POS)("실근의 위치(HC10232): 같은 문항 · 노는 조건 · 보기", () => {
  it("열쇠는 x^2+bx 를 한 문자로 읽고, «모든 실수 k 에 대하여»의 k 를 경계로 읽지 않는다", () => {
    const q = (f: string) => `$x$에 대한 사차방정식 $${f}=0$이 서로 다른 네 실근을 갖도록`;
    const base = positionKeyOf(q("(x^2-2x)^2-2(k+4)(x^2-2x)-3k-8"), "position");
    expect(base).toBeDefined();
    expect(positionKeyOf(q("(x^2+2x)^2-2(k+4)(x^2+2x)-3k-8"), "position")).toBe(base); // x→-x
    expect(positionKeyOf(q("(x^2-2x)^2-2(k+3)(x^2-2x)-3k-5"), "position")).toBe(base); // k→k-1
    expect(positionKeyOf(q("(x^2-2x)^2-2(k+4)(x^2-2x)-3k-9"), "position")).not.toBe(base);
    const all = (f: string) => `모든 실수 $k$에 대하여 $x$에 대한 이차방정식 $${f}=0$의 두 근 사이에 실수 $a$가 있도록`;
    expect(positionKeyOf(all("x^2-2(k+2)x-k^2-2k-5"), "position")).toBe(positionKeyOf(all("x^2+2(k+2)x-k^2-2k-5"), "position"));
  });
  it("두 번째 독립 검토(2026-12-25)가 짚은 옛 짝 셋을 열쇠가 같은 문항으로 읽는다", () => {
    // x 의 부호와 k 의 일차 치환을 함께: 옛 71 에 x→-x, k→-k-3 을 넣으면 옛 75 의 식이고, 두 근의 제곱의 합 25 도 같다.
    const vieta = (f: string, p: number, dir: "크" | "작", sum: number) =>
      `$x$에 대한 이차방정식 $${f}=0$의 두 근 $\\alpha$, $\\beta$가 모두 $${p}$보다 ${dir}고 $\\alpha^2+\\beta^2=${sum}$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.`;
    const old71 = positionKeyOf(vieta("x^2-(3k+2)x-3k+3", -2, "작", 25), "position");
    expect(old71).toBeDefined();
    expect(positionKeyOf(vieta("x^2-(3k+7)x+3k+12", 2, "크", 25), "position")).toBe(old71);
    expect(positionKeyOf(vieta("x^2-(3k+7)x+3k+12", 2, "크", 26), "position")).not.toBe(old71);
    // 두 문자의 식의 배율: 옛 76 과 78 은 x, k 를 함께 옮기고 늘이면 같은 식이다.
    const all = (f: string) => `모든 실수 $k$에 대하여 $x$에 대한 이차방정식 $${f}=0$의 두 근 사이에 실수 $a$가 있도록 하는 $a$의 값의 범위는?`;
    const old76 = positionKeyOf(all("x^2-2(2k+5)x-2k^2-4k-11"), "position");
    expect(old76).toBeDefined();
    expect(positionKeyOf(all("x^2-(4k+3)x-2k^2-12k-18"), "position")).toBe(old76);
    // 상수항만 바꾼 식은 같은 배율로 맞대어지므로 같은 문항이다. k^2 의 계수를 바꾸면 두 문자의 이차형식이 달라진다.
    expect(positionKeyOf(all("x^2-2(2k+5)x-2k^2-4k-12"), "position")).toBe(old76);
    expect(positionKeyOf(all("x^2-2(2k+5)x-3k^2-4k-11"), "position")).not.toBe(old76);
    // 이웃 차시 HC10231 의 사차방정식: 옛 66 의 x^2-2x=t 를 t+1 로 옮기면 HC10231 의 t=x^2 사차방정식과 같다.
    const four = (f: string, ask: string) => `$x$에 대한 사차방정식 $${f}=0$이 서로 다른 네 실근을 갖도록 하는 ${ask}`;
    const old66 = positionKeyOf(four("(x^2-2x)^2-(k+15)(x^2-2x)-6k-26", "정수 $k$의 개수를 구하시오."), "position");
    expect(old66).toBeDefined();
    expect(positionKeyOf(four("x^4-2kx^2-4k+12", "실수 $k$의 값의 범위는?"), "sign")).toBe(old66);
    expect(positionKeyOf(four("x^4-2kx^2-4k+13", "실수 $k$의 값의 범위는?"), "sign")).not.toBe(old66);
  });
  /** 발문의 이차식에서 k 에 n/d 를 넣은 x 의 세 계수 */
  const coefsAt = (eq: string, n: number, d = 1) => tri(put(E(eq), "k", rat(Qn(n, d)))).map((s) => qNum(val(s)));
  it("한 근은 두 수 사이 · 다른 근은 바깥인 문항의 이차식은 k 의 식으로 인수분해되지 않는다", () => {
    // 판별식이 k 의 완전제곱식이면 두 근이 k 의 일차식이라 함숫값의 부호를 정하지 않고 풀린다(옛 39 — x^2+2kx-2k-1=(x-1)(x+2k+1)).
    const square = (eq: string) => {
      const D = (k: number) => {
        const [a, b, c] = coefsAt(eq, k);
        return b * b - 4 * a * c;
      };
      const [d0, d1, d2] = [D(0), D(1), D(2)];
      const c2 = (d2 - 2 * d1 + d0) / 2;
      const c1 = d1 - d0 - c2;
      expect(D(3), eq).toBeCloseTo(d0 + 3 * c1 + 9 * c2, 9);
      return Math.abs(c1 * c1 - 4 * c2 * d0) < 1e-9;
    };
    expect(square("x^2+2kx-2k-1")).toBe(true);
    const s = POS!.specs.find((t) => t.key === "one-root-between-other-beyond-range")!;
    for (const [i, a] of s.args.entries()) expect(square(String(s.make(...(a as never[])).slots[0])), `${s.key}#${i + 1}`).toBe(false);
  });
  it("문자가 든 이차항의 계수 문항은 계수가 음수인 경우에도 답이 있어, 양수인 경우만 세우면 정답이 아니다", () => {
    // 흔한 실수는 아래로 볼록한 경우만 세우는 것이다 — 옛 61 은 음수인 경우가 비어 있어 그렇게 풀어도 정답이었다.
    // 음수인 경우에만 답이 있는 문항(62)은 양수인 경우만 세우면 답이 비므로 이 흠이 없다(붙임 나-6).
    const negative = (eq: string, p: number) => {
      for (let n = -320; n <= 320; n++) {
        const [a, b, c] = coefsAt(eq, n, 8);
        if (a < 0 && a * p * p + b * p + c > 0) return true;
      }
      return false;
    };
    expect(negative("(k-3)x^2-(k-2)x+k-4", 1)).toBe(false);
    const s = POS!.specs.find((t) => t.key === "letter-leading-between-p-range")!;
    for (const [i, a] of s.args.entries()) {
      const c = s.make(...(a as never[]));
      expect(negative(String(c.slots[0]), qNum(val(E(String(c.slots[1]))))), `${s.key}#${i + 1}`).toBe(true);
    }
  });
  it("근과 계수의 관계로 구한 k 가운데 버린 값의 허용 풀이는 실제로 어긋나는 조건만 적는다", () => {
    const s = POS!.specs.find((t) => t.key === "vieta-value-then-position-written")!;
    for (const [i, a] of s.args.entries()) {
      const who = `${s.key}#${i + 1}`;
      const c = s.make(...(a as never[]));
      const body = fillPrompt(s, c);
      const eq = body.match(/이차방정식 \$([^$]+)=0\$/)![1];
      const [, pText, dir] = body.match(/모두 \$(-?\d+)\$보다 (크|작)고/)!;
      const [p, sign] = [Number(pText), dir === "크" ? 1 : -1];
      const fits = (r: number) => (sign > 0 ? r > p : r < p);
      const criteria = c.steps.filter((t) => typeof t !== "string") as readonly (readonly string[])[];
      const [c1, c2, c3] = criteria;
      // 기준 3: 버린 k 에서 f(p) 와 축을 발문의 식으로 다시 셈한다.
      const w = Number(c3[2].match(/^\$k=(-?\d+)\$일 때/)![1]);
      const [A, B, C] = coefsAt(eq, w);
      const v = A * p * p + B * p + C;
      const ax = -B / (2 * A);
      const [valueFails, axisFails] = [v <= 0, sign > 0 ? ax <= p : ax >= p];
      expect(valueFails || axisFails, who).toBe(true);
      expect(c3[2].includes("양수가 아니"), who).toBe(valueFails);
      expect(c3[2].includes("축 $x="), who).toBe(axisFails);
      if (valueFails) expect(c3[2], who).toContain(`$f(${p})=${v}$이 양수가 아니`);
      if (axisFails) expect(numOf32(c3[2].match(/축 \$x=([^$]+)\$/)![1]), who).toBeCloseTo(ax, 9);
      // 두 값을 모두 답한 실수는 기준 3 에서만 깎는다 — 다른 기준의 흔한 오류는 버린 k 를 말하지 않는다.
      expect(c3[3], who).toContain("이 기준에서만 깎는다");
      expect([c1[3], c2[3]].some((t) => t.includes(`k=${w}`)), who).toBe(false);
      // 기준 2 흔한 오류: 바른 k 의 두 근을 부호를 바꾸어 읽은 수는 정말 위치에 맞지 않는다.
      const g = Number(c.answer.match(/^\$k=(-?\d+)\$$/)![1]);
      expect(c2[3], who).toContain(`$k=${g}$도 뺐다`);
      const flipped = [...c2[3].matchAll(/\$x=(-?\d+)\$/g)].map((m) => Number(m[1]));
      const [ga, gb, gc] = coefsAt(eq, g);
      const roots = [1, -1].map((t) => (-gb + t * Math.sqrt(gb * gb - 4 * ga * gc)) / (2 * ga));
      expect(roots.every(fits), who).toBe(true);
      expect(flipped.sort((x, y) => x - y), who).toEqual(roots.map((r) => -r).sort((x, y) => x - y));
      expect(flipped.every(fits), who).toBe(false);
    }
  });
  it("문항마다 열쇠가 있고, 이 차시 안 · 앞 차시(HC10228 · HC10229 · HC10231)와 같은 열쇠가 없다", () => {
    // HC10230 은 이 가지의 conditionLessons 에 없다 — main 의 행으로 따로 대 보았고(겹침 0), 합친 뒤에는 이 시험이 함께 잰다.
    const owner = new Map<string, string>();
    for (const l of conditionLessons)
      if (l.lesson !== "HC10232")
        for (const s of l.specs)
          s.args.forEach((a, i) => {
            const k = positionKeyOf(fillPrompt(s, s.make(...(a as never[]))), modeOf(l.lesson));
            if (k) owner.set(k, `${l.lesson} ${s.key}#${i + 1}`);
          });
    const clash: string[] = [];
    const unread: string[] = [];
    for (const { s, i, body } of cases32()) {
      const k = positionKeyOf(body, "position");
      const who = `${s.key}#${i + 1}`;
      if (!k) {
        if (!NO_CONDITIONS[s.key]) unread.push(who);
        continue;
      }
      if (owner.has(k)) clash.push(`${owner.get(k)} = ${who}`);
      else owner.set(k, `HC10232 ${who}`);
    }
    expect(unread).toEqual([]);
    expect(clash).toEqual([]);
  });
  it("조건 하나를 빼거나 등호를 바꾸면 답이 바뀌고, 필요 없는 조건은 해설이 까닭을 적는다", () => {
    const faults: string[] = [];
    let measured = 0;
    for (const { s, i, c } of cases32()) {
      if (NO_CONDITIONS[s.key]) continue;
      expect(conditionsOf[s.key], s.key).toBeDefined();
      measured++;
      const solution = (c.steps as unknown[]).flat().join(" ");
      for (const f of conditionFaults(s.key, c.slots.map(String), c.form ?? 0, c.answer, solution)) faults.push(`${s.key}#${i + 1} ${f}`);
    }
    expect(measured).toBe(110 - 5);
    expect(faults).toEqual([]);
  });
  it("범위를 고르는 객관식은 끝값 두 개를 넣어 보는 것만으로 정답이 정해지지 않는다", () => {
    const decided: string[] = [];
    let measured = 0;
    for (const { s, i, c } of cases32()) {
      if (s.format !== "객관식" || NO_CONDITIONS[s.key] || !c.wrong) continue;
      const letter = s.key === "all-k-between-a-range" ? "a" : "k";
      const read = (t: string) => parseRange(letter === "a" ? t.replace(/(?<![\\a-zA-Z])a(?![a-zA-Z])/g, "k") : t);
      const right = read(c.answer);
      const wrongs = c.wrong.map(([t]) => read(String(t)));
      const ends = [...new Set([c.answer, ...c.wrong.map(([t]) => String(t))].flatMap((t) => [...t.matchAll(NUM32)].map((m) => numOf32(m[0]))))].sort((x, y) => x - y);
      const probes = [ends[0] - 1, ...ends, ends[ends.length - 1] + 1, ...ends.slice(1).map((e, j) => (e + ends[j]) / 2)];
      measured++;
      const agree = (w: (k: number) => boolean, v: number) => w(v) === right(v);
      let found = false;
      for (let x = 0; x < probes.length && !found; x++)
        for (let y = x; y < probes.length && !found; y++)
          if (!wrongs.some((w) => agree(w, probes[x]) && agree(w, probes[y]))) found = true;
      if (found) decided.push(`${s.key}#${i + 1}`);
    }
    expect(measured).toBeGreaterThan(30);
    expect(decided).toEqual([]);
  });
});
