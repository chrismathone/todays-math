/**
 * 오답의 까닭과 채점 기준을 «적힌 대로 따라 하면 그 값이 나오는가»로 계산해 보는 검사. 시험이 부른다.
 *
 * - <보기>형: 까닭에 적힌 «ㄴ을 옳다고 보았다» · «ㄷ을 옳지 않다고 보았다»만으로 정답의 조합을 고치면
 *   그 보기의 조합이 나와야 한다. 정답과 같은 판단은 적지 않는다.
 * - 값이나 범위의 보기: 정답과 다른 수(범위면 끝값, 목록이면 처음과 끝)마다, 까닭에 적힌 계산 하나가
 *   그 수를 내야 한다. «낸다»는 «계산식 = 그 수» 이거나, 문자에 그 수를 넣으면 등식이 성립하거나
 *   부등식의 양변이 같아지는 것이다. 보기를 그대로 옮겨 적은 «$x\le -6$» 은 계산이 아니다.
 *   끝값이 모두 같고 등호나 방향만 다르면 까닭이 그것을 말해야 한다.
 * - 채점 기준: «잦은 오류»에 적힌 결과가 정답과 같으면 안 된다.
 */
import {
  E,
  answerKey,
  minus,
  put,
  rat,
  same,
  val,
  type Sum,
} from "../../check";
import { fitJosa } from "../../spec";
import { fillText } from "./check";

const REL = /\\leq?(?![a-zA-Z])|\\geq?(?![a-zA-Z])|\\ne(?![a-zA-Z])|<|>|=/;
const RELS = new RegExp(REL.source, "g");
const LABELS = ["ㄱ", "ㄴ", "ㄷ", "ㄹ"] as const;

const clean = (tex: string) =>
  tex
    .replace(/\\left|\\right|\\,|\\;/g, "")
    // 소수 «2.15» 는 분수로 읽는다.
    .replace(
      /(\d+)\.(\d+)/g,
      (_, a: string, b: string) =>
        `\\dfrac{${a}${b}}{1${"0".repeat(b.length)}}`,
    )
    .trim();
function expr(tex: string): Sum | undefined {
  const halves = clean(tex).split(/\\div(?![a-zA-Z])/);
  if (halves.length === 2) {
    const [a, b] = halves.map((h) => constant(h));
    if (!a || !b || !b.size) return undefined;
    return rat(val(a).div(val(b)));
  }
  try {
    return E(clean(tex));
  } catch {
    return undefined;
  }
}
function constant(tex: string): Sum | undefined {
  const s = expr(tex);
  if (!s) return undefined;
  try {
    val(s);
    return s;
  } catch {
    return undefined;
  }
}
const lettersOf = (tex: string) =>
  new Set(
    [...tex.replace(/\\[a-zA-Z]+/g, " ").matchAll(/[a-zA-Z]/g)].map(
      (m) => m[0],
    ),
  );
/** 계산이 든 식인가(수 하나나 분수 하나가 아닌가) */
const computed = (tex: string) =>
  /\\times|\\div|\\cdot|[+()]|\d\s*-|[a-z0-9}]\s*-/.test(
    clean(tex).replace(/^-/, ""),
  ) ||
  /\\d?frac\{[^{}]*[+\-\\a-z][^{}]*\}|\\d?frac\{[^{}]*\}\{[^{}]*[+\-\\a-z][^{}]*\}/.test(
    tex,
  );

const mathOf = (text: string) =>
  [...text.matchAll(/\$([^$\n]+)\$/g)].map((m) => m[1]);
/** 보기에 적힌 값들: 범위는 끝값(문제의 문자 x, y 가 없는 변), 목록은 처음과 끝 */
export function valuesOf(choice: string): Sum[] {
  const tex = choice.replace(/\$/g, "");
  const out: Sum[] = [];
  const add = (s: Sum | undefined) => {
    if (s && !out.some((o) => same(o, s))) out.push(s);
  };
  for (const piece of tex.split(/\s*또는\s*/)) {
    const parts = piece.split(REL);
    if (parts.length > 1) {
      for (const p of parts)
        if (!/[xy]/.test(p.replace(/\\[a-zA-Z]+/g, ""))) add(expr(p));
      continue;
    }
    const list = piece.split(/,\s*/).map((p) => expr(p));
    add(list[0]);
    add(list[list.length - 1]);
  }
  return out;
}
/** 수식 하나가 계산으로 값 t 를 내는가 */
function reaches(math: string, t: Sum, choice: string): boolean {
  if (
    clean(math).replace(/\s/g, "") ===
    clean(choice.replace(/\$/g, "")).replace(/\s/g, "")
  )
    return false;
  const parts = math.split(REL).map(clean);
  const rels = [...math.matchAll(RELS)].map((m) => m[0]);
  if (parts.length < 2) return false;
  // 계산식 = t, 또는 문자 하나와 계산식(«x<5+3»)
  for (let i = 0; i + 1 < parts.length; i++) {
    for (const [lone, other] of [
      [parts[i], parts[i + 1]],
      [parts[i + 1], parts[i]],
    ])
      if (
        /^[a-z]$/.test(lone) &&
        computed(other) &&
        !lettersOf(other).has(lone)
      ) {
        const c = expr(other);
        if (c && same(c, t)) return true;
      }
    if (rels[i] !== "=") continue;
    const [a, b] = [expr(parts[i]), expr(parts[i + 1])];
    if (!a || !b || !same(a, b)) continue;
    if (
      (same(b, t) && computed(parts[i])) ||
      (same(a, t) && computed(parts[i + 1]))
    )
      return true;
  }
  // 정수 목록의 보기: 문자 하나의 범위(«x\le \dfrac{51}{5}», «3<x\le 7»)를 적으면 그 범위의 처음이나
  // 끝 정수를 낸다.
  if (!REL.test(choice.replace(/\$/g, ""))) {
    const lone = parts.findIndex((p) => /^[a-z]$/.test(p));
    const sides = parts.map((p, i) => (i === lone ? undefined : constant(p)));
    if (lone >= 0 && sides.every((s, i) => i === lone || s)) {
      const truth = (v: Sum) =>
        rels.every(
          (r, i) =>
            holds(
              r,
              i === lone ? v : sides[i]!,
              i + 1 === lone ? v : sides[i + 1]!,
            ) === true,
        );
      const one = E("1");
      if (truth(t) && (!truth(minus(t, one)) || !truth(minus(t, E("-1")))))
        return true;
    }
  }
  // 문자에 t 를 넣으면 등식이 성립하거나 부등식의 경계가 된다(문자만 홀로 선 변이 아닐 때).
  for (const l of lettersOf(math)) {
    if (parts.some((p) => p === l)) continue;
    const at = (v: Sum) => {
      const sides = parts.map((p) => {
        const s = expr(p);
        if (s) return put(s, l, v);
        const n = (() => {
          try {
            return val(v);
          } catch {
            return undefined;
          }
        })();
        return n ? constant(fillText(p, { [l]: v })) : undefined;
      });
      if (sides.some((s) => !s)) return false;
      const eq = rels.map((_, i) => same(sides[i]!, sides[i + 1]!));
      return rels.includes("=")
        ? rels.every((r, i) => r !== "=" || eq[i])
        : eq.some(Boolean);
    };
    // 항등식처럼 아무 값에서나 성립하는 것은 계산이 아니다(옆의 값 t - 1/7 에서는 성립하지 않아야 한다).
    if (
      at(t) &&
      !at(minus(t, E("\\dfrac{1}{7}"))) &&
      sameSide(parts, rels, l, t, choice)
    )
      return true;
  }
  return false;
}
/** 부등식 r 이 a, b 사이에서 참인가 */
function holds(r: string, a: Sum, b: Sum): boolean | undefined {
  try {
    const d = val(minus(a, b));
    const v = Number(d.n) / Number(d.d);
    return r === "<"
      ? v < 0
      : r === ">"
        ? v > 0
        : /\\le/.test(r)
          ? v <= 0
          : /\\ge/.test(r)
            ? v >= 0
            : undefined;
  } catch {
    return undefined;
  }
}
/**
 * 까닭의 부등식 하나(«-a+1\le 4»)가 보기(«a\ge -3»)와 같은 쪽을 내는가. 보기가 문자 하나의 한쪽 범위일
 * 때만 본다: 경계 t 의 양옆에서 두 부등식의 참과 거짓이 같아야 한다.
 */
function sameSide(
  parts: readonly string[],
  rels: readonly string[],
  l: string,
  t: Sum,
  choice: string,
): boolean {
  if (rels.length !== 1 || rels[0] === "=") return true;
  const tex = clean(choice.replace(/\$/g, ""));
  const cParts = tex.split(REL).map(clean);
  const cRels = [...tex.matchAll(RELS)].map((m) => m[0]);
  if (cParts.length !== 2 || cParts[0] !== l) return true;
  const bound = constant(cParts[1]);
  const [left, right] = parts.map(expr);
  if (!bound || !left || !right) return true;
  return [E("\\dfrac{1}{2}"), E("-\\dfrac{1}{2}")].every((h) => {
    const v = minus(t, h);
    const mine = holds(rels[0], put(left, l, v), put(right, l, v));
    // 다른 문자가 남아 참과 거짓을 정할 수 없으면 보지 않는다.
    return mine === undefined || mine === holds(cRels[0], v, bound);
  });
}
const labelsOf = (choice: string) =>
  new Set<string>(LABELS.filter((k) => choice.includes(k)));
const key = (s: Set<string>) => [...s].sort().join(",");

/** 오답의 까닭이 그 보기를 내지 못하면 그 까닭을, 내면 undefined */
export function wrongFault(
  choice: string,
  because: string,
  answer: string,
  box: boolean,
): string | undefined {
  if (box) {
    const right = labelsOf(answer);
    const got = new Set(right);
    const said = new Set<string>();
    for (const m of because.matchAll(
      /([ㄱㄴㄷㄹ])[을를] (옳다고|옳지 않다고) 보았/g,
    )) {
      if (said.has(m[1])) return `${m[1]}을 두 번 판단함`;
      said.add(m[1]);
      if (m[2] === "옳다고") got.add(m[1]);
      else got.delete(m[1]);
    }
    const want = labelsOf(choice);
    if (key(got) !== key(want)) return `적힌 판단대로면 ${key(got) || "없음"}`;
    for (const k of said)
      if (right.has(k) === want.has(k)) return `${k}은 정답과 같은 판단`;
    return undefined;
  }
  const right = valuesOf(answer);
  const mine = valuesOf(choice);
  // 수가 없는 보기(«모든 실수»)와 수가 같은 보기는 무엇을 틀렸는지를 말로 밝혀야 한다.
  const differ = mine.filter((v) => !right.some((r) => same(r, v)));
  if (!differ.length)
    return /등호|방향|포함|빠뜨|하나만|더했|셌|부등호|속하/.test(because)
      ? undefined
      : "값이 같은데 등호 · 방향을 말하지 않음";
  const maths = mathOf(because);
  const miss = differ.filter((t) => !maths.some((m) => reaches(m, t, choice)));
  return miss.length
    ? `계산이 닿지 않는 값 ${miss.map((t) => [...t].map(([k, c]) => `${c.n}/${c.d}${k.split("|")[1]}`).join("+")).join(", ")}`
    : undefined;
}

/** 객관식 한 문항의 보기로 나가는 오답 넷(가족이 고르는 것과 같은 차례 · 같은 거름) */
export function shownWrong(
  answer: string,
  wrong: readonly (readonly [string | number, string])[],
): [string, string][] {
  const seen = new Set([answerKey(answer)]);
  const out: [string, string][] = [];
  for (const [value, because] of wrong) {
    const text = fitJosa(
      typeof value === "number" || !/[$가-힣ㄱ-ㅎ]/.test(value)
        ? `$${value}$`
        : value,
    );
    const k = answerKey(text);
    if (seen.has(k) || out.length === 4) continue;
    seen.add(k);
    out.push([text, because]);
  }
  return out;
}

/** 채점 기준의 오류에 적힌 결과가 정답과 같으면 그 까닭을 */
export function errorFault(error: string, answer: string): string | undefined {
  // 오류의 결과는 마지막 수식이다(«끝점 $-8$을 … 보아 $-7$을 답했다»의 $-7$). 앞의 수식은 까닭이다.
  const last = mathOf(error).at(-1);
  return last !== undefined && answerKey(`$${last}$`) === answerKey(answer)
    ? `오류의 결과가 정답과 같음: ${last}`
    : undefined;
}
