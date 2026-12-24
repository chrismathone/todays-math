/**
 * HC10107 항등식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `p07.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는 `x07extra.ts`에 둔다.
 * 갈래가 둘인 유형은 공개한 다섯 문항이 3 : 2로 갈려 있어 «한 갈래 절반 이하»를 지키며 더할 수 있는 수가 9이다.
 *
 * 늘리지 않은 공개 유형(까닭)
 * - three-values-are-enough: 정답 a, b, c가 발문의 우변 식의 계수 그대로다(발문에 준 것이 정답).
 * - all-polynomials-with-a-square-rule: 조건이 곱한 수 k 하나이고, f(x)/k로 바꾸면 모든 k가 같은 문제다(상수배만 다른 짝).
 * - count-integer-factorizations: 넓혀도(x⁴+sx²+t, s는 ±40, t는 ±144) 순서쌍의 수가 2나 6뿐이어서, 공개한 판에
 *   이미 둘씩 있는 답이 «같은 답 삼분의 일» 상한에 걸린다. 오답도 «하나를 빠뜨렸다»처럼 개수가 나오는지 알 수 없는
 *   설명이어서, 경우를 빼거나 잘못 센 실제 개수로 다시 지어 보았으나 쓸 수 있는 조건이 두셋뿐이었다.
 *
 * 객관식의 오답은 `audit`이 설명대로 다시 계산한 값과 견준다. 검산 쪽 도구(`check.ts`)로 따로 계산한다.
 */
import { E, coef, identity, int, ints, minus, plus, power, put, scale, times, x as X0 } from "../check";
import { aim, rebox, remark, retext, rewrong, seat } from "../more";
import { P, p, sgn } from "../mp";
import { more, type HighCase, type HighExpansion, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { p07 } from "./p07";
import { x07Extra } from "./x07extra";
import { eulOf, josaBranches, roOf } from "./xkit";

const C =(...cs: number[]) => P.coef(cs);
/**
 * 저작한 오답 앞의 n개만 남기고 정답 자리를 조건마다 돌린다(객관식). 뒤에 붙은 이웃한 수(`near`)를 먼저 걷는다:
 * `aim`이 차례를 바꾸면 채운 값이 앞으로 나와도 `realWrong`이 알아보지 못한다.
 */
const own = (n: number) => ({
  patch: (item: HighCase, ...args: unknown[]) =>
    aim({ ...item, wrong: (item.wrong ?? []).slice(0, n) }, seat(args)),
});
/** 이름이 같은 오답을 뺀다. */
const drop = (item: HighCase, because: string): HighCase => ({
  ...item,
  wrong: (item.wrong ?? []).filter(([, b]) => b !== because),
});
/** 오답 목록에서 앞의 서로 다른 넷의 [값, 까닭] */
const firstFour = (item: HighCase): Wrong[] => {
  const seen = new Set([String(item.answer).replace(/\$/g, "")]);
  const out: Wrong[] = [];
  for (const w of item.wrong ?? []) {
    const k = String(w[0]).replace(/\$/g, "");
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(w);
    if (out.length === 4) break;
  }
  return out;
};
/**
 * 오답의 값이 설명대로 계산한 값과 같은지. 다르면 그 까닭. 보기로 쓰일 수 있는 모든 오답을 본다(정답 자리를 돌리면
 * 뒤의 오답도 보기가 된다). 그래서 넘기는 `item`에는 이웃한 수로 채운 오답을 걷어 둔다.
 */
const mismatch = (item: HighCase, expect: Readonly<Record<string, number | string>>) => {
  if (firstFour(item).length < 4) return "서로 다른 오답이 넷이 아님";
  for (const [v, why] of item.wrong ?? []) {
    if (!(why in expect)) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const want = expect[why];
    const same =
      typeof want === "number"
        ? Number(String(v).replace(/\$/g, "")) === want
        : String(v).replace(/\$/g, "") === want;
    if (!same) return `«${why}»대로 하면 ${want}인데 보기는 ${v}`;
  }
  return false;
};
const valueAt = (text: string, v: number) => int(put(E(text), "x", v));

/** which-identities의 한 줄: 좌변, 좌변을 정리한 식, 우변 */
type Row = readonly [string, string, string];
/** 좌변의 꼴마다 바르게 정리한 식과, 흔히 잘못 정리한 식 */
function rowsOf(): Row[][] {
  const out: Row[][] = [];
  for (const a of [1, 2, 3, 4, 5]) {
    const s = C(1, 2 * a, a * a).tex;
    out.push([
      [`(x+${a})^2`, s, s],
      [`(x+${a})^2`, s, C(1, 0, a * a).tex],
      [`(x-${a})^2`, C(1, -2 * a, a * a).tex, C(1, -2 * a, a * a).tex],
      [`(x-${a})^2`, C(1, -2 * a, a * a).tex, C(1, 0, -a * a).tex],
    ]);
    const d = C(1, 0, -a * a).tex;
    out.push([
      [`(x+${a})(x-${a})`, d, d],
      [`(x+${a})(x-${a})`, d, C(1, 0, a * a).tex],
    ]);
  }
  for (const [k, a, b] of [
    [2, 3, 1],
    [3, -1, 4],
    [4, 2, -5],
    [2, -3, 5],
    [3, 2, -4],
  ]) {
    const s = C(k, k * a + b).tex;
    const l = `${k}(x${sgn(a)})${sgn(b)}`;
    out.push([
      [l, s, s],
      [l, s, C(k, a + b).tex],
    ]);
  }
  for (const [a, b] of [
    [1, 3],
    [2, -5],
    [-1, 4],
    [3, 4],
    [-2, -3],
  ]) {
    const s = C(1, a + b, a * b).tex;
    const l = `(x${sgn(a)})(x${sgn(b)})`;
    out.push([
      [l, s, s],
      [l, s, C(1, a * b, a + b).tex],
    ]);
  }
  for (const [a, b] of [
    [2, 3],
    [-3, 1],
    [4, -2],
  ]) {
    const s = C(1, a + b, 0).tex;
    const l = `x(x${sgn(a)})${sgn(b)}x`;
    out.push([
      [l, s, s],
      [l, s, C(1, a * b, 0).tex],
    ]);
  }
  return out;
}


export const x07: HighExpansion = {
  lesson: "HC10107",
  // 갈래 이름의 조사(«계수이 양수» → «계수가 양수»)를 늘린 판에서만 맞춘다(둘째 검토 12).
  more: josaBranches({
    "fill-the-blank": more<[number, number, number]>({
      domain: "(x+a)(x+b)+mx에서 a, b는 ±1~6, m은 ±1~5",
      when:
        "빈칸의 식 x+(a+b+m)의 상수가 0이 아니다. 두 수의 차례만 바꾼 것은 같은 문항이다. 빈칸의 식이 발문의 괄호 x+a, x+b와 같으면(m=-a 또는 m=-b) 발문에 준 식이 정답이라 뺀다.",
      branch: "완전제곱식의 전개 / 두 일차식의 곱의 전개",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(6), nonzero(5)).filter(
            ([a, b, m]) => a <= b && a + b + m !== 0 && m !== -a && m !== -b,
          ),
          "fill-the-blank",
        ),
      count: 9,
      twin: (a, b, m) => `${Math.min(a, b)},${Math.max(a, b)},${m}`,
      // «덧셈을 잘못했다»는 어떤 잘못인지 말하지 않는다.
      patch: (item, a, b, m) => aim(drop(item, "덧셈을 잘못했다."), seat([a, b, m])),
      audit(a, b, m) {
        // 검산 쪽 도구로 좌변을 펼쳐 일차항의 계수를 읽고, 잘못마다 빈칸의 식을 다시 만든다.
        const l = plus(times(E(`x+(${a})`), E(`x+(${b})`)), scale(X0, m));
        const product = int(coef(times(E(`x+(${a})`), E(`x+(${b})`)), "x", 1));
        if (int(coef(l, "x", 1)) !== product + m) return "좌변의 일차항";
        const at = (k: number) => `x${sgn(k)}`;
        const item = drop(x07Spec("fill-the-blank", a, b, m), "덧셈을 잘못했다.");
        return mismatch(item, {
          "곱을 전개한 뒤에 남은 일차항을 더하지 않았다.": at(product),
          "남은 일차항의 부호를 반대로 보았다.": at(product - m),
          "곱을 전개할 때 생기는 일차항을 빠뜨렸다.": at(m),
          "일차항의 계수를 두 수의 곱으로 썼다.": at(int(coef(times(E(`x+(${a})`), E(`x+(${b})`)), "x", 0)) + m),
        });
      },
    }),
    "which-identities": more<[Row, Row, Row]>({
      domain: "좌변의 꼴 다섯(완전제곱, 합차, 분배, 두 일차식의 곱, 묶은 곱)과 수, 우변은 바르게 정리한 식 또는 흔히 잘못 정리한 식",
      when: "세 줄의 좌변의 꼴이 서로 다르다. 항등식이 하나 또는 둘이다.",
      branch: "옳은 것이 둘 / 옳은 것이 하나",
      load: "계수의 절댓값 25 이하",
      each: function* () {
        const groups = rowsOf();
        const forms = groups.map((g) => g[0][0].replace(/\d+/g, "#"));
        const triples = spread(
          grid(span(0, groups.length - 1), span(0, groups.length - 1), span(0, groups.length - 1), span(0, 7)),
          "which-identities",
        );
        for (const [i, j, k, bits] of triples) {
          if (new Set([forms[i], forms[j], forms[k]]).size < 3) continue;
          const pick = (g: Row[][], at: number, bit: number) => {
            const rows = g[at];
            const good = rows.filter(([, a, b]) => p(a).eq(p(b)));
            const bad = rows.filter(([, a, b]) => !p(a).eq(p(b)));
            return bit ? good[(at + i) % good.length] : bad[(at + j) % bad.length];
          };
          const r = [pick(groups, i, bits & 1), pick(groups, j, bits & 2), pick(groups, k, bits & 4)] as const;
          const ok = r.filter(([, a, b]) => p(a).eq(p(b))).length;
          if (ok === 0 || ok === 3) continue;
          yield [r[0], r[1], r[2]] as [Row, Row, Row];
        }
      },
      count: 9,
      // 오답 설명이 그 묶음이 거꾸로 읽은 진술을 모두 적고, 옳지 않은 줄을 옳다고 본 까닭(그 줄의 잘못된 전개)을
      // 함께 적는다. 해설 끝에 결론 줄을 더한다.
      patch: (item, ...rows) => boxWithWhy(item, rows),
      audit(...rows) {
        for (const [l, a] of rows) if (!p(a).eq(P.of(expand(l)))) return `정리한 식이 틀림 ${l}`;
        // 옳지 않은 줄은 오답 설명이 적은 잘못대로 펼치면 그 우변이 나와야 한다.
        for (const row of rows) {
          const [l, a, b] = row;
          if (p(a).eq(p(b))) continue;
          if (mistaken(l, badWhy(row)) !== p(b).tex) return `잘못된 전개의 설명과 우변이 다름 ${l}`;
        }
        // 옳지 않은 줄의 우변에서 수 하나를 바꾼 식이 다른 줄의 식과 같으면, 그 수를 바꾸어도 해설의 식이 맞아
        // 보여 변조 시험이 그 수를 «답에 닿지 않는 수»로 읽는다.
        const all = new Set(rows.flatMap(([, a, b]) => [p(a).tex, p(b).tex]));
        for (const [, a, b] of rows) {
          if (p(a).eq(p(b))) continue;
          const cs = [2, 1, 0].map((e) => p(b).at("x", e).n);
          for (const [i, c] of cs.entries())
            for (const d of [-c, c + 1, c - 1]) {
              const next = P.coef(cs.map((v, j) => (j === i ? d : v))).tex;
              if (next !== p(b).tex && all.has(next)) return `옳지 않은 우변을 조금 바꾼 식이 다른 줄에 있음 ${next}`;
            }
        }
        return false;
      },
    }),
    "all-coefficients-zero": more<[number, number]>({
      domain: "s, t는 ±2~9",
      when: "두 수의 차례만 바꾼 것은 답이 같은 같은 꼴이므로 하나만 둔다.",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "답의 절댓값 81 이하",
      each: () => spread(grid(nonzero(9), nonzero(9)).filter(([s, t]) => Math.abs(s) > 1 && Math.abs(t) > 1), "all-coefficients-zero"),
      count: 9,
      // 두 수의 부호를 함께 바꾼 것(답 st가 같다)도 같은 문항으로 본다(검토 31/36).
      twin: (s, t) => `${[Math.abs(s), Math.abs(t)].sort((u, v) => u - v)}|${Math.sign(s * t)}`,
    }),
    "value-does-not-change": more<[number, number, number]>({
      domain: "m, c는 ±1~9, a는 2~7",
      when: "a, b, c가 모두 0이 아니다. a가 음수이면 해설의 «a-a»에 부호가 겹친다.",
      branch: "일차항의 계수가 양수 / 음수",
      load: "답의 절댓값 25 이하",
      each: () => spread(grid(nonzero(9), nonzero(9), span(2, 7)), "value-does-not-change"),
      count: 9,
      // 일차항의 부호만 바꾼 것은 같은 문항이다(검토 48/49).
      twin: (m, c, a) => `${Math.abs(m)},${c},${a}`,
    }),
    "two-ways-to-find-constants": more<[number, number, number]>({
      domain: "f(x)=mx+c에서 m은 ±2~6, c는 ±1~9, 일차식 x-h에서 h는 ±1~5",
      when: "b=mh+c가 0이 아니다(b를 구하는 식이 남는다).",
      branch: "일차식이 0이 되는 값이 양수 / 음수",
      load: "b의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(9), nonzero(5)).filter(
            ([m, c, h]) => Math.abs(m) > 1 && m * h + c !== 0,
          ),
          "two-ways-to-find-constants",
        ),
      count: 9,
      // 일차식 x-h의 부호만 바꾼 것(평행이동)은 같은 문항이다(검토 77/80).
      twin: (m, c, h) => `${m}|${c}|${Math.abs(h)}`,
      // 기준 3의 «앞에서 구한 b의 값을 쓰지 않았다»는 무엇이 틀리는지 말하지 않는다. 실제로 틀리는 일로 적는다.
      patch: (item) => remark(item, 3, 3, "$a+b$의 값을 그대로 $a$의 값으로 썼다."),
    }),
    "holds-at-two-values-only": more<[number, number, number, number, number]>({
      domain: "두 값 u<v는 -3~4, 우변 mx+c에서 m은 ±1~4, c는 -5~5, 묻는 값 w는 -3~4",
      when: "w는 u, v와 다르다. 두 값의 차례만 바꾼 것은 같은 문항이다.",
      branch: "좌변의 값이 더 큼 / 우변의 값이 더 큼",
      load: "값의 절댓값 60 이하",
      each: () =>
        spread(
          grid(span(-3, 4), span(-3, 4), nonzero(4), span(-5, 5), span(-3, 4)).filter(
            // u, v가 0이면 해설에 «(x)»가 남는다. w가 0이면 묻는 값이 발문의 두 상수항 그대로다(검토 67 · 69 · 70 · 73).
            ([u, v, , , w]) => u < v && u && v && w && w !== u && w !== v,
          ),
          "holds-at-two-values-only",
        ),
      count: 9,
      patch(item, u, v, m, c, w) {
        const d = (w - u) * (w - v);
        // 공개한 판의 대안(«x²의 계수가 다름»)은 묻는 값을 구하지 않는다. 묻는 값에 이르는 대안으로 바꾼다.
        const alt = remark(
          item,
          2,
          2,
          `두 변의 차가 $(x${sgn(-u)})(x${sgn(-v)})$임을 이용하여 $x=${w}$에서 그 값 $${d}$를 구하고, 우변의 값에 더하여 좌변의 값을 구해도 된다.`,
        );
        // 기준 1의 만점은 «두 값에서 성립하는 것만으로는 항등식이라 할 수 없다»는 판단이 중심이다(둘째 검토 7).
        // 부분 점수는 두 값을 확인했으나 그 판단을 쓰지 않은 상태, 허용 풀이에도 판단을 넣는다.
        const first = alt.steps[1];
        if (typeof first === "string") throw Error("holds-at-two-values-only 기준 1");
        const pair = `$x=${u}$, $x=${v}$`;
        const full = `${first[0]} 항등식은 모든 $x$에서 성립해야 하므로, 이처럼 ${pair}의 두 값에서 성립한다는 것만으로는 항등식이라고 할 수 없다.`;
        let next = remark(alt, 1, 0, full);
        next = remark(next, 1, 1, "두 값을 양변에 대입하여 성립함을 확인하였으나, 그것만으로는 항등식이라 할 수 없다는 판단을 쓰지 않았다.");
        // 만점은 판단이다 — 대입 계산이 없어도 그 판단이 있으면 만점임을 밝힌다(마지막 검토 4). 만점 글은 해설에도
        // 찍히므로 채점에만 보이는 허용 풀이 칸에 적는다. 해설과 기준 2의 «그러나»는 앞의 판단과 맞서지 않으므로
        // «실제로»로 쓴다.
        next = remark(
          next,
          1,
          2,
          `두 값을 대입한 계산이 없어도 «두 값에서 성립한다는 것만으로는 항등식이라 할 수 없다»는 판단이 있으면 만점이다. 두 변의 차에 ${pair}를 대입하여 $0$이 됨을 보이고, 다른 값에서는 $0$이 아닐 수 있으므로 두 값만으로는 항등식이라 할 수 없다고 써도 된다.`,
        );
        return retext(next, `그러나 $x=${w}$일 때`, `실제로 $x=${w}$일 때`);
      },
      // 두 변의 차 (x-u)(x-v)가 같으면 m · c와 묻는 값만 다른 같은 계산이다(둘째 검토 5 — 75/69 · 72/71 ·
      // 70/공개-24). 차의 두 근으로 가른다.
      twin: (u, v) => `${Math.min(u, v)},${Math.max(u, v)}`,
    }),
    "undo-a-substitution": more<[number, number, number, number]>({
      domain: "f(x+h)=ax²+bx+c에서 h는 ±1~4, a는 1~3과 -2, -3, b는 ±2~6, c는 ±1~7",
      when: "계수가 ±1이면 «1(x-h)»가 해설에 남으므로 a=-1, b=±1은 두지 않는다.",
      branch: "더한 수가 양수 / 음수",
      load: "계수의 절댓값 60 이하",
      each: () =>
        spread(
          grid(nonzero(4), [1, 2, 3, -2, -3], nonzero(6), nonzero(7)).filter(([, , b]) => Math.abs(b) > 1),
          "undo-a-substitution",
        ),
      count: 9,
      // 우변이 같고 옮기는 수 h만 다른 것은 같은 계산이다(둘째 검토 4 — 96/98).
      twin: (_h, a, b, c) => `${a}|${b}|${c}`,
      // «상수항을 잘못 정리했다»는 어떤 잘못인지 말하지 않는다. «식 전체에서 수를 빼면»은 f(x-k) 꼴(h<0)에서는
      // 실제로 k를 더한 값이라 말과 값이 어긋났다(검토 95④ 등). 그 수와 더하기 · 빼기를 h의 부호로 적는다.
      patch: (item, h, a, b, c) => aim(shiftWhy(drop(item, "상수항을 잘못 정리했다."), h), seat([h, a, b, c])),
      audit(h, a, b, c) {
        const g = E(`(${a})x^2+(${b})x+(${c})`);
        const T = E(`x-(${h})`);
        const tx = (s: ReturnType<typeof E>) => P.coef([2, 1, 0].map((e) => int(coef(s, "x", e)))).tex;
        const item = shiftWhy(drop(x07Spec("undo-a-substitution", h, a, b, c), "상수항을 잘못 정리했다."), h);
        return mismatch(item, {
          "대입할 식의 부호를 반대로 하였다.": tx(put(g, "x", E(`x+(${h})`))),
          "이차항에만 대입하고 일차항은 그대로 두었다.": tx(plus(scale(power(T, 2), a), E(`(${b})x+(${c})`))),
          "일차항에만 대입하고 이차항은 그대로 두었다.": tx(plus(E(`(${a})x^2+(${c})`), scale(T, b))),
          // f(x+h)의 h가 양수이면 h를 빼고, 음수이면 -h를 더한 식
          [shiftSay(h)]: tx(h > 0 ? minus(g, E(`${h}`)) : plus(g, E(`${-h}`))),
        });
      },
    }),
    "constant-ratio": more<[number, number, number]>({
      domain: "분모 mx+c에서 m은 2~6, c는 ±1~6, 일정한 값 k는 ±2~5",
      when: "오답 넷(k, -mk, m, ck)이 정답 mk와 서로 다를 때만 쓴다.",
      branch: "일정한 값이 양수 / 음수",
      load: "a의 절댓값 30 이하",
      each: () => spread(grid(span(2, 6), nonzero(6), nonzero(5)).filter(([, , k]) => Math.abs(k) > 1), "constant-ratio"),
      count: 9,
      // 일정한 값의 부호만 바꾼 것(분자의 상수항 부호가 함께 바뀜)과 분모의 상수항 부호를 함께 바꾼 것은 같은
      // 문항이다(검토 86/93).
      // 분모의 x의 계수 m과 일정한 값 k가 같으면 분모를 평행이동한 것(c만 다름)이고 답 mk까지 같다(둘째 검토 4 — 93/87).
      // x를 λx로 바꾼 것(m만 λ배 — 마지막 검토 2 · 87/85, 93/공개-35)은 분모의 상수항과 일정한 값이 같다.
      twin: (m, c, k) => [`${m}|${Math.abs(k)}`, `c${Math.abs(c)}|${Math.abs(k)}`],
      // «분자의 상수항과 계수가 같다고 보았다»는 무엇이 같은지 말하지 않는다. 그 값(ck)이 나오는 생각으로 적는다.
      patch: (item, m, c, k) =>
        own(4).patch(rewrong(item, "분자의 상수항과 계수가 같다고 보았다.", "분자의 상수항을 $a$의 값으로 보았다."), m, c, k),
      audit(m, c, k) {
        const item = rewrong(x07Spec("constant-ratio", m, c, k), "분자의 상수항과 계수가 같다고 보았다.", "분자의 상수항을 $a$의 값으로 보았다.");
        // 상수항을 비교한 식의 부호를 바꾸면 k 대신 -k
        const [, k2] = ints(identity(minus(E(`ax+(${c * k})`), times(E("k"), E(`(${m})x-(${c})`)))), ["a", "k"]);
        return mismatch(item, {
          "일정한 값을 그대로 답했다.": k,
          "상수항을 비교할 때 부호를 잘못 보았다.": m * k2,
          "분자와 분모의 일차항의 계수가 같다고 보았다.": m,
          "분자의 상수항을 $a$의 값으로 보았다.": c * k,
        });
      },
    }),
    "identity-in-two-letters": more<[number, number, number, number]>({
      domain: "x+sy, x+ty에서 s, t는 ±1~4(서로 다름), a, b는 ±1~6",
      when: "두 일차식과 상수의 짝을 맞바꾼 것은 같은 문항이다.",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), nonzero(6), nonzero(6)).filter(([s, t]) => s !== t),
          "identity-in-two-letters",
        ),
      count: 9,
      twin: (s, t, a, b) => [`${s}:${a}`, `${t}:${b}`].sort().join("|"),
    }),
    "replace-x-by-minus-x": more<[number, number, number, number, number]>({
      domain: "f(x)+kf(-x)에서 k는 2~4, f(x)=ax²+bx+c에서 a는 ±1~3, b는 ±1~4, c는 ±1~5, 묻는 값은 ±1~3",
      when: "k가 음수이면 «+-»가 되므로 양수만 둔다. 답에 쓰이는 f(v)가 같은 두 조건은 하나만 둔다.",
      branch: "대입하는 값이 양수 / 음수",
      load: "우변의 계수의 절댓값 60 이하",
      each: () => spread(grid([2, 3, 4], nonzero(3), nonzero(4), nonzero(5), nonzero(3)), "replace-x-by-minus-x"),
      count: 9,
      // 상수항 c(답을 c만큼 옮길 뿐)와 묻는 값, x를 -x로 바꾼 것(b의 부호)만 다른 것은 같은 문항이다
      // (검토 125/130 · 128/공개-50).
      twin: (k, a, b) => `${k},${a},${Math.abs(b)}`,
    }),
    "from-three-values": more<[number, number, number, number, number, number]>({
      domain: "세 값 u, v, w는 -3~4에서 서로 다르게, a는 ±1~3, b는 ±1~4, c는 ±1~5",
      when:
        "채점 기준의 오류대로 하면 정답이 나오지 않아야 한다: v-u가 1이면 «곱하지 않았다»가 정답을 내고, c가 a나 b와 같으면 «f(u)를 a나 b로 보았다»가 정답을 낸다.",
      branch: "이차항의 계수가 양수 / 음수",
      load: "함숫값의 절댓값 80 이하",
      each: () =>
        spread(
          grid(span(-3, 4), span(-3, 4), span(-3, 4), nonzero(3), nonzero(4), nonzero(5)).filter(
            // u, v가 0이면 «(x)»가 남는다.
            ([u, v, w]) => new Set([u, v, w]).size === 3 && u && v,
          ),
          "from-three-values",
        ),
      test: (u, v, w, a, b, c) =>
        (v - u === 1 && "오류가 정답을 냄") || ((c === a || c === b) && "오류가 정답을 냄"),
      count: 9,
    }),
    "square-of-a-linear-expression": more<[number, number]>({
      domain: "a는 2~7, b는 ±1~7",
      when: "a가 1이면 해설에 «(1x)²»이 남는다.",
      branch: "좌변의 상수항이 양수 / 음수",
      load: "계수의 절댓값 100 이하",
      each: () => spread(grid(span(2, 7), nonzero(7)), "square-of-a-linear-expression"),
      count: 9,
    }),
    "square-of-a-quadratic": more<[number, number]>({
      domain: "(x²+ax+b)²에서 a, b는 ±1~5",
      when: "오답 넷이 서로 다르고 정답과 다를 때만 쓴다(b=1이면 «제곱하지 않았다»가 «2배를 빠뜨렸다»와 겹칠 수 있다).",
      branch: "이차식의 상수항이 양수 / 음수",
      load: "답의 절댓값 75 이하",
      each: () => spread(grid(nonzero(5), nonzero(5)), "square-of-a-quadratic"),
      // 검토: 심화하 표시보다 쉽다. 늘린 판은 공개한 판과 표시가 같아야 하므로 표시는 두고 늘린 수를 9에서 줄인다.
      count: 3,
      // 공개한 네 오답은 모두 정답보다 작거나(셋) 부호에 따라 갈려(하나) 정답이 ④ · ⑤에만 놓였다. 정답보다 클 수
      // 있는 잘못 하나(x²의 계수에서 2b를 b로 봄)를 더해 다섯 가운데 넷을 고른다.
      patch: (item, a, b) =>
        aim(
          {
            ...item,
            wrong: [
              ...(item.wrong ?? []).slice(0, 4),
              [4 * a * b + 4 * b * b, `$x^2$의 계수를 $a^2+b$로 보아 $b=${2 * b}$로 구했다.`],
            ],
          },
          seat([a, b]),
        ),
      audit(a, b) {
        const all = power(E(`x^2+(${a})x+(${b})`), 2);
        const [q, s, t] = [0, 1, 2].map((e) => int(coef(all, "x", e)));
        const half = t - a * a;
        return mismatch(x07Spec("square-of-a-quadratic", a, b), {
          "일차항의 계수에서 $2$배를 빠뜨렸다.": s / 2 + q,
          "상수항의 부호를 반대로 보았다.": s - q,
          "상수항을 더하지 않았다.": s,
          "상수항을 제곱하지 않았다.": s + b,
          [`$x^2$의 계수를 $a^2+b$로 보아 $b=${half}$로 구했다.`]: 2 * a * half + half * half,
        });
      },
    }),
    "cyclic-coefficients": more<[number, number, number]>({
      domain: "a, b, c는 ±1~5",
      when: "세 계수 a+b, b+c, c+a가 모두 0이 아니다.",
      branch: "세 상수의 곱이 양수 / 음수",
      load: "곱의 절댓값 125 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(5)).filter(([a, b, c]) => a + b && b + c && c + a),
          "cyclic-coefficients",
        ),
      // 검토: 심화하 표시보다 쉽다. 표시는 두고 늘린 수를 9에서 줄인다.
      count: 3,
      // «한 상수의 부호를 잘못 구했다»는 어떤 잘못인지 말하지 않는다. -abc가 나오는 한 단계로 적는다.
      patch: (item, a, b, c) =>
        own(4).patch(rewrong(item, "한 상수의 부호를 잘못 구했다.", CYCLIC), a, b, c),
      audit(a, b, c) {
        const [u, v, w] = [a + b, b + c, c + a];
        const s = (u + v + w) / 2;
        return mismatch(rewrong(x07Spec("cyclic-coefficients", a, b, c), "한 상수의 부호를 잘못 구했다.", CYCLIC), {
          [CYCLIC]: a * b * (u - s),
          "세 계수를 그대로 곱했다.": u * v * w,
          "세 상수의 합을 답했다.": (u + v + w) / 2,
          "세 식을 더한 값을 답했다.": u + v + w,
        });
      },
    }),
    "product-of-two-letter-factors": more<[number, number, number, number]>({
      domain: "x+sy+a, x+ty+b에서 s, t는 ±1~3(서로 다름), a, b는 ±1~6",
      when: "두 인수를 맞바꾼 것은 같은 문항이다.",
      branch: "두 상수의 부호가 같음 / 다름",
      load: "계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(6), nonzero(6)).filter(([s, t]) => s !== t),
          "product-of-two-letter-factors",
        ),
      // 검토: 심화하 표시보다 쉽다(207~215). 표시는 두고 늘린 수를 9에서 줄인다.
      count: 3,
      twin: (s, t, a, b) => [`${s}:${a}`, `${t}:${b}`].sort().join("|"),
    }),
    "remove-the-unknown-polynomial": more<[number, number, number, number, number, number]>({
      domain: "(x-u)f(x)+c(x-w)에서 u, w는 ±1~4(서로 다름), f(x)=ax+b에서 a는 ±1~3, b는 ±1~5, c는 ±1~4, 묻는 값은 ±1~3",
      when: "u와 w가 같으면 c를 구할 수 없다.",
      branch: "상수가 양수 / 음수",
      load: "우변의 계수의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(4), nonzero(3), nonzero(5), nonzero(4), nonzero(3)).filter(([u, w]) => u !== w),
          "remove-the-unknown-polynomial",
        ),
      count: 9,
      // u-w가 ±1이면 «-c=-4이고, c=4이다»가 «c=-4이고, c=-4이다»처럼 같은 말을 되풀이한다(검토 221).
      patch: (item) => retext(item, /\$c=(-?\d+)\$이고, \$c=\1\$이다\./, "$c=$1$이다."),
    }),
    "unchanged-by-minus-x": more<[number, number, number, number, number]>({
      domain: "s는 ±1~5, m은 ±1~6, t는 ±1~6, r은 ±1~9, 묻는 값 v는 1~3",
      when: "f가 짝함수이므로 v와 -v는 같은 값이다. 양수만 둔다. a, b를 정하는 s, t가 같은 두 조건은 하나만 둔다.",
      branch: "첫째 상수가 양수 / 음수",
      load: "f(v)의 절댓값 200 이하",
      each: () => spread(grid(nonzero(5), nonzero(6), nonzero(6), nonzero(9), [1, 2, 3]), "unchanged-by-minus-x"),
      // 검토: 심화하 표시보다 쉽다(244~252). 표시는 두고 늘린 수를 9에서 줄인다.
      count: 3,
      twin: (s, m, t) => `${s},${t}`,
    }),
    "natural-number-coefficients": more<[number, number]>({
      domain: "mx²+sx+c에서 m은 2~4, s는 m+1~18",
      when: "자연수 순서쌍이 둘 이상 일곱 이하이다.",
      branch: "같은 값을 주는 두 경우가 있음 / 경우마다 값이 다름",
      load: "순서쌍 일곱 개 이하",
      each: () => spread(grid([2, 3, 4], span(3, 18)), "natural-number-coefficients"),
      test(m, s) {
        const n = span(1, s).filter((b) => s - m * b > 0).length;
        return (n < 2 || n > 7) && "경우의 수가 맞지 않음";
      },
      count: 9,
      patch: (item, m, s) => naturalCases(item, m, s),
      audit(m, s) {
        // 기준 3의 «오류»대로 하면 답이 달라지는가.
        const pairs = span(1, s).map((b) => [s - m * b, b]).filter(([a]) => a > 0);
        const set = (v: number[]) => [...new Set(v)].sort((u, w) => u - w).join(",");
        const right = set(pairs.map(([a, b]) => a * b));
        const steps = naturalCases(x07Spec("natural-number-coefficients", m, s), m, s).steps;
        const [two, three] = [steps[2], steps[3]];
        if (typeof two === "string" || typeof three === "string") return "기준 2 · 3이 채점 줄이 아님";
        if (!three[3].includes("$a+b$로 구하였다")) return "기준 3의 오류가 다름";
        if (set(pairs.map(([a, b]) => a + b)) === right) return "기준 3의 오류대로 해도 정답";
        const miss = /\$b=(\d+)\$인 경우를 빠뜨렸다/.exec(two[3]);
        if (miss && set(pairs.filter(([, b]) => b !== Number(miss[1])).map(([a, b]) => a * b)) === right)
          return "기준 2의 오류대로 해도 정답";
        return false;
      },
    }),
    "constant-under-a-condition": more<[number, number, number]>({
      // 답 a+b+c=a(1+m)²는 s와 관계없고 a의 배수이다. 그래서 서로 다른 문항은 m마다 하나뿐이다(검토 259/261 ·
      // 257/공개-93). 공개한 판이 m=1, ±2, ±3을 썼으므로 m을 ±4~6으로 넓힌다. m=-1이면 답이 늘 0이다(검토 253 · 258).
      domain: "x+my=s에서 m은 ±4~6, s는 ±1~4, a는 ±1~3",
      when: "오답은 잘못된 한 단계를 끝까지 이어 계산한 값이다. m=-1이면 답이 수와 관계없이 0이라 두지 않는다.",
      branch: "조건식의 y의 계수가 양수 / 음수",
      load: "일정한 값의 절댓값 50 이하",
      each: () => spread(grid([4, -4, 5, -5, 6, -6], nonzero(4), nonzero(3)), "constant-under-a-condition"),
      test: (m, s, a) => Math.abs(a * s * s) > 50 && "일정한 값이 큼",
      // y의 계수의 부호만 바꾼 것(229/233 · 230/231)도 같은 계산이다(둘째 검토 6 · 13). |m|마다 하나만 두어 4, 5, 6의
      // 셋이다. 공개한 판이 y의 계수가 양수 셋 · 음수 둘이라 양수 하나 · 음수 둘을 더한다.
      count: 3,
      twin: (m) => `${Math.abs(m)}`,
      // 공개한 판의 «2배를 빠뜨렸다», «부호를 잘못 옮겼다»는 그 잘못으로 구한 b로 c를 다시 구하면 보기의 값이
      // 나오지 않는다. 잘못된 한 단계를 끝까지 이어 계산한 값으로 오답을 다시 짓는다.
      patch: (item, m, s, a) => aim({ ...item, wrong: underWrongs(m, s, a) }, seat([m, s, a])),
      audit(m, s, a) {
        // 검산 쪽 도구로, 각 잘못을 넣은 풀이를 따로 계산한다.
        const solveWith = (sub: string) => {
          const f = minus(put(E("ax^2+bxy+cy^2"), "x", E(sub)), E(`${a * s * s}`));
          const [A, B, Cc] = ints(identity(f, "y"), ["a", "b", "c"]);
          return A + B + Cc;
        };
        const right = solveWith(`${s}-(${m})y`);
        const flipped = solveWith(`${s}+(${m})y`);
        // y의 계수에서 2배를 빠뜨림: b=ma, c는 y²의 계수 am²-bm+c=0에서
        const b1 = m * a;
        const c1 = b1 * m - a * m * m;
        // y²의 계수에서 c를 옮길 때 부호를 바꿈
        const c2 = a * m * m - 2 * m * a * m;
        const expect: Record<string, number> = {
          [U.half]: a + b1 + c1,
          [U.flip]: flipped,
          [U.value]: a * s * s,
          [U.skip]: right - 2 * m * a,
          [U.cSign]: a + 2 * m * a + c2,
        };
        return mismatch({ branch: "", slots: [], steps: [], answer: `$${right}$`, wrong: underWrongs(m, s, a) }, expect);
      },
    }),
    "degree-comes-first": more<[number, number, number, number]>({
      domain: "최고차항의 계수 a는 1~3, 일차항의 계수 b는 ±1~4, 상수항 c는 ±1~5, 묻는 값 v는 ±1~3",
      when: "b-c가 0이면 우변의 x²의 항이 없어진다(그래도 성립). 오답 넷이 서로 다를 때만 쓴다.",
      branch: "일차항의 계수가 양수 / 음수",
      load: "f(v)의 절댓값 60 이하",
      each: () => spread(grid([1, 2, 3], nonzero(4), nonzero(5), nonzero(3)), "degree-comes-first"),
      count: 9,
      // «f(x)를 일차식으로 보았다»만으로는 bv+c가 나오는지 알 수 없다. 그 값이 나오는 생각을 적는다.
      patch: (item, a, b, c, v) =>
        own(4).patch(
          rewrong(item, "$f(x)$를 일차식으로 보았다.", "최고차항의 계수를 쓰지 않고 $f(x)=px+q$로 놓아 $x^3$의 계수와 상수항으로 $p$, $q$를 구했다."),
          a, b, c, v,
        ),
      audit(a, b, c, v) {
        const at = (cs: number[]) => valueAt(P.coef(cs).tex, v);
        const item = rewrong(
          x07Spec("degree-comes-first", a, b, c, v),
          "$f(x)$를 일차식으로 보았다.",
          "최고차항의 계수를 쓰지 않고 $f(x)=px+q$로 놓아 $x^3$의 계수와 상수항으로 $p$, $q$를 구했다.",
        );
        return mismatch(item, {
          "$x^3$의 계수를 비교할 때 부호를 잘못 보았다.": at([a, -b, c]),
          "상수항을 비교할 때 부호를 잘못 보았다.": at([a, b, -c]),
          "최고차항의 계수를 쓰지 않고 $f(x)=px+q$로 놓아 $x^3$의 계수와 상수항으로 $p$, $q$를 구했다.": at([b, c]),
          "상수항을 더하지 않았다.": at([a, b, 0]),
        });
      },
    }),
    "sum-rule-with-cross-term": more<[number, number, number, number]>({
      domain: "xy의 계수 k는 ±2, ±4, ±6, 상수 d는 ±1~5, f(1)은 ±1~6, 묻는 값 N은 3~5",
      when: "f(x)의 이차항의 계수 k/2가 정수이다.",
      branch: "두 문자의 곱의 계수가 양수 / 음수",
      load: "f(N)의 절댓값 150 이하",
      each: () => spread(grid([2, 4, 6, -2, -4, -6], nonzero(5), nonzero(6), [3, 4, 5]), "sum-rule-with-cross-term"),
      // 검토: 심화중 표시보다 쉽다(291~299). 표시는 두고 늘린 수를 9에서 줄인다.
      count: 3,
    }),
    "two-quadratics-in-one-identity": more<[number, number, number, number]>({
      domain: "u, w는 ±1~5(서로 다름), h는 ±1~5, 묻는 값 v는 ±1~4",
      when: "u와 w가 같으면 등식이 항상 성립하여 g(x)가 정해지지 않는다.",
      branch: "두 수의 부호가 같음 / 다름",
      load: "g(v)의 절댓값 80 이하",
      each: () =>
        spread(
          grid(nonzero(5), nonzero(5), nonzero(5), nonzero(4)).filter(([u, w]) => u !== w),
          "two-quadratics-in-one-identity",
        ),
      count: 9,
    }),
    "root-that-ignores-the-parameter": more<[number, number, number]>({
      domain: "고정된 근 r은 ±1~4, k의 계수 g는 ±2, ±4, ±6, s는 ±1~9",
      when: "g가 짝수여야 최솟값이 정수이다.",
      branch: "고정된 근이 양수 / 음수",
      load: "상수의 절댓값 80 이하",
      each: () => spread(grid(nonzero(4), [2, 4, 6, -2, -4, -6], nonzero(9)), "root-that-ignores-the-parameter"),
      // (|p|, |a|)로 가르면 공개한 다섯을 빼고 남는 조건이 일곱이다(마지막 검토 3).
      count: 7,
      // p(=r)와 a(=gr)가 같으면 k²의 계수와 k의 계수가 같고 상수항만 다른 같은 계산이다(둘째 검토 2 — 301/공개-113 ·
      // 296/공개-111 · 295/297).
      // k의 부호를 바꾼 것(g와 상수의 부호)도 같은 계산이다(마지막 검토 3 — 293/296, 301/공개-115). p와 a의 절댓값으로 가른다.
      twin: (r, g) => `${Math.abs(r)}|${Math.abs(g * r)}`,
      // 완전제곱식과 최솟값은 채점 줄 밖에 있었다(검토 329~337). 셋째 채점 줄이 나머지 한 근부터 최솟값까지를 보게 한다.
      patch: (item, r, g, s) => leastStep(item, r, g, s),
    }),
    /* values-linked-by-an-identity는 늘리지 않는다(둘째 검토 1 — 314/공개-128 · 315/공개-129): f의 배수 K, 더하는 끝 N,
     * 묻는 값을 빼면 문항은 0이 되는 값의 개수 m 하나로 갈리는데, 공개한 판이 m=2, 3, 4를 모두 썼다. */
    "square-equals-multiple-plus-quartic": more<[number, number, number, number]>({
      domain: "m은 ±1~4, a는 ±1~3, b는 ±1~4, 묻는 값 v는 ±1~3",
      when: "{f(x)-m}²이 우변과 같아지도록 우변을 만든다.",
      branch: "다항식의 일차항의 계수가 양수 / 음수",
      load: "f(v)의 절댓값 60 이하",
      each: () => spread(grid(nonzero(4), nonzero(3), nonzero(4), nonzero(3)), "square-equals-multiple-plus-quartic"),
      count: 9,
      // x를 -x로 바꾼 것(a의 부호)과 묻는 값만 다른 것은 같은 문항이다(검토 390↔393 · 389/394). 완전제곱식
      // {f(x)-m}²=(x²+ax+b)²이 같고 m만 다른 것도 같은 계산이다(둘째 검토 4 — 346/공개-138).
      twin: (_m, a, b) => `${Math.abs(a)}|${b}`,
    }),
    "reversed-coefficients": more<[number, number, number, number]>({
      domain: "a는 ±1~3, b는 ±1~3, c는 ±1~5, 묻는 값 v는 -2, ±3",
      when: "주어진 값 1, -1, 2와 다른 값을 묻는다.",
      branch: "홀수 차수의 항의 계수가 양수 / 음수",
      load: "f(v)의 절댓값 300 이하",
      each: () => spread(grid(nonzero(3), nonzero(3), nonzero(5), [-2, 3, -3]), "reversed-coefficients"),
      count: 9,
      // 묻는 값만 다른 것(검토 378=공개-131), x를 -x로 바꾼 것(b의 부호), 상수배인 것은 같은 문항이다.
      twin: (a, b, c) => {
        const g = gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c));
        const s = Math.sign(a) * g;
        return `${a / s}|${Math.abs(b / s)}|${c / s}`;
      },
    }),
    "unchanged-by-reflection": more<[number, number, number]>({
      domain: "s는 ±1~5(1 제외), b는 ±1~4, d는 ±1~6",
      when: "s가 1이면 f(1)=f(0)이어서 b가 정해지지 않는다.",
      branch: "대입하는 식의 상수항이 양수 / 음수",
      load: "f(1)의 절댓값 40 이하",
      each: () => spread(grid(nonzero(5).filter((s) => s !== 1), nonzero(4), nonzero(6)), "unchanged-by-reflection"),
      // 대입하는 식 s-x가 같으면 f(x)=b(x²-sx)+d의 b · d만 다른 같은 계산이다(둘째 검토 3 — 369/370 · 368 · 371 ·
      // 373/공개-149 · 366/공개-146 · 365/367 · 372/공개-148). s마다 하나만 두고, 공개한 판이 s=2, 3, 4, -1, -2를
      // 썼으므로 5, -3, -4, -5가 남는다. 갈래(s의 부호)마다 절반(8의 절반 4) 이하를 지키면 셋이다.
      count: 3,
      twin: (s) => `${s}`,
      // 기준 3의 «c를 b로 나타낸 식을 쓰지 않았다»는 무엇이 틀리는지 말하지 않는다(검토 405~413).
      patch: (item, s, b, d) => remark(item, 2, 3, reflectSlip(s, b, d)),
    }),
  }),
  extra: x07Extra,
};

/* ── 객관식 오답을 다시 짓는 데 쓰는 것 ── */

const CYCLIC = "$c$를 구할 때 $(a+b+c)-(a+b)$ 대신 $(a+b)-(a+b+c)$를 계산했다.";

const U = {
  half: "$y$의 계수를 비교할 때 $2$배를 빠뜨려 $b$를 구하고, 그 $b$로 $y^2$의 계수에서 $c$를 구했다.",
  flip: "조건식을 $x$에 대하여 풀 때 $y$의 항의 부호를 바꾸지 않고 대입했다.",
  value: "일정한 값을 그대로 답했다.",
  skip: "$b$의 값을 더하지 않았다.",
  cSign: "$y^2$의 계수를 비교한 식에서 $c$를 이항할 때 부호를 바꾸지 않았다.",
} as const;
function underWrongs(m: number, s: number, a: number): Wrong[] {
  const b = 2 * m * a;
  const c = m * m * a;
  const b1 = m * a;
  const flipped = a * (1 - m) * (1 - m);
  return [
    [a + b1 + (b1 * m - a * m * m), U.half],
    [flipped, U.flip],
    [a * s * s, U.value],
    [a + c, U.skip],
    [a + b + (a * m * m - b * m), U.cSign],
  ];
}


/* ── HC10107 독립 검토를 반영하며 더한 것 ── */

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 수 뒤의 목적격 조사(1, 3, 6, 7, 8, 0으로 끝나면 «을») */
const eul = (k: number) => ([0, 1, 3, 6, 7, 8].includes(Math.abs(k) % 10) ? "을" : "를");

/** undo-a-substitution: f(x+h)의 h를 «빼면», f(x-k)의 k를 «더하면» */
const shiftSay = (h: number) =>
  h > 0 ? `식 전체에서 $${h}$${eul(h)} 빼면 된다고 보았다.` : `식 전체에 $${-h}$${eul(-h)} 더하면 된다고 보았다.`;
const shiftWhy = (item: HighCase, h: number) => rewrong(item, "식 전체에서 수를 빼면 된다고 보았다.", shiftSay(h));

/**
 * unchanged-by-reflection 기준 3의 흔한 오류: c=-sb를 부호를 바꾸어 c=sb로 대입한 식. s=-1이면 c=b라 부호를 바꾸면
 * 1+s=0이 되어 b가 나오지 않으므로, f(1)의 식에서 d를 빼지 않은 잘못으로 적는다(둘째 검토 10 — 372).
 */
function reflectSlip(s: number, b: number, d: number): string {
  const f1 = b * (1 - s) + d;
  const cb = (k: number) => (k === 1 ? "b" : k === -1 ? "-b" : `${k}b`);
  if (s === -1) return `$f(1)=${f1}$에서 $d$를 빼지 않고 $b+c=${f1}$${roOf(f1)} 놓아 $2b=${f1}$${eulOf(f1)} 풀었다.`;
  return `$c=${cb(-s)}$ 대신 부호를 바꾼 $c=${cb(s)}$를 대입하여 $${cb(1 + s)}=${f1 - d}$${roOf(f1 - d)} $b$를 구하였다.`;
}

/**
 * which-identities: 옳은 줄을 옳지 않다고 본 까닭. 그 줄의 수로 적은 한 번의 계산 실수이다(다른 줄에 같은 방식을
 * 쓰라는 뜻이 아니어서 다른 보기의 판단과 부딪치지 않는다 — 둘째 검토 11).
 */
function slipWhy([l]: Row): string {
  const ns = [...l.matchAll(/([+-]?)(\d+)/g)].map((m) => (m[1] === "-" ? -1 : 1) * Number(m[2]));
  if (/^\(x[+-]\d\)\^2$/.test(l)) {
    const a = ns[0];
    const half = P.coef([a, 0]).tex;
    return `$${l}$의 가운데 항을 $${P.coef([2 * a, 0]).tex}$ 대신 $${half}$로 계산하여`;
  }
  if (/^\(x\+(\d)\)\(x-\1\)$/.test(l))
    return `$${l}$의 상수항을 $${ns[0] * ns[1]}$ 대신 $${ns[0] * ns[0]}$${roOf(ns[0] * ns[0])} 계산하여`;
  if (/^\d\(x/.test(l)) return `$${l}$에서 괄호 앞의 $${ns[0]}$${eulOf(ns[0])} $${ns[1]}$에 곱하지 않아`;
  if (/^x\(x/.test(l)) return `$${l}$의 일차항의 계수를 $${ns[0] + ns[1]}$ 대신 $${ns[0] * ns[1]}$${roOf(ns[0] * ns[1])} 계산하여`;
  return `$${l}$의 상수항을 $${ns[0] * ns[1]}$ 대신 $${ns[0] + ns[1]}$${roOf(ns[0] + ns[1])} 계산하여`;
}

/** which-identities: 옳지 않은 줄을 옳다고 볼 때 그 줄에서 저지른 잘못 */
function badWhy([l]: Row): string {
  if (/^\(x-\d\)\^2$/.test(l)) return "제곱을 전개할 때 가운데 항을 빠뜨리고 상수항의 부호를 바꾸어";
  if (/\)\^2$/.test(l)) return "제곱을 전개할 때 가운데 항을 빠뜨려";
  if (/^\(x\+(\d)\)\(x-\1\)$/.test(l)) return "상수항인 두 수의 곱의 부호를 잘못 보아";
  if (/^\d\(x/.test(l)) return "괄호 앞의 수를 상수항에 곱하지 않아";
  if (/^x\(x/.test(l)) return "일차항의 계수를 두 수의 합 대신 곱으로 보아";
  return "일차항의 계수와 상수항에서 두 수의 합과 곱을 맞바꾸어";
}
/** which-identities: 좌변 `l`을 설명 `why`의 잘못대로 펼친 식(검산용 — 좌변의 수를 다시 읽어 따로 계산한다) */
function mistaken(l: string, why: string): string {
  const ns = [...l.matchAll(/([+-]?)(\d+)/g)].map((m) => (m[1] === "-" ? -1 : 1) * Number(m[2]));
  if (why.includes("가운데 항을 빠뜨리고")) return C(1, 0, -(ns[0] * ns[0])).tex; // (x-a)²에서 2ax를 빼고 a²의 부호를 바꿈
  if (why.includes("가운데 항을")) return C(1, 0, ns[0] * ns[0]).tex; // (x+a)²에서 2ax를 뺌
  if (why.includes("곱의 부호")) return C(1, 0, -ns[0] * ns[1]).tex; // (x+a)(x-a)의 상수항 -a²의 부호를 바꿈
  if (why.includes("괄호 앞의 수")) return C(ns[0], ns[1] + ns[2]).tex; // k(x+a)+b에서 a에 k를 곱하지 않음
  if (why.includes("곱으로")) return C(1, ns[0] * ns[1], 0).tex; // x(x+a)+bx의 일차항을 ab로 봄
  return C(1, ns[0] * ns[1], ns[0] + ns[1]).tex; // (x+a)(x+b)의 합과 곱을 맞바꿈
}
/**
 * which-identities: `rebox`로 오답 묶음과 차례를 정한 뒤, 옳지 않은 줄을 옳다고 본 까닭을 그 줄의 잘못된 전개로
 * 적는다. 해설 끝에 결론 줄을 더한다.
 */
function boxWithWhy(item: HighCase, rows: readonly Row[]): HighCase {
  const names = ["ㄱ", "ㄴ", "ㄷ"];
  const ok = rows.map(([, a, b]) => p(a).eq(p(b)));
  const boxed = rebox(item, ok, rows);
  const why = (label: string) => {
    const s = label.split(", ").map((t) => names.indexOf(t));
    const yes = [0, 1, 2].filter((i) => s.includes(i) && !ok[i]);
    const no = [0, 1, 2].filter((i) => !s.includes(i) && ok[i]);
    const part = [0, 1, 2]
      .filter((i) => yes.includes(i) || no.includes(i))
      .map((i) =>
        yes.includes(i)
          ? `${names[i]}은 ${badWhy(rows[i])} 옳다고 보았`
          : `${names[i]}은 옳은데 ${slipWhy(rows[i])} 옳지 않다고 보았`,
      );
    return `${part.join("고, ")}다.`;
  };
  const truth = names.filter((_, i) => ok[i]).join(", ");
  return {
    ...boxed,
    wrong: (boxed.wrong ?? []).map(([label]) => [label, why(String(label))] as Wrong),
    steps: [...boxed.steps, `따라서 $x$에 대한 항등식인 것은 ${truth}이다.`],
  };
}

/**
 * natural-number-coefficients: 기준 2 · 3의 부분 점수를 덜 한 상태로, 기준 3의 «오류»를 빠뜨리면 답이 달라지는
 * 경우(그 c가 한 번만 나오는 b)로 못 박는다. 그런 경우가 없으면(모든 c가 둘씩) c를 a+b로 구한 잘못으로 적는다.
 * 경우마다 c가 모두 같으면 «두 경우 모두»로 쓴다.
 */
function naturalCases(item: HighCase, m: number, s: number): HighCase {
  const pairs = span(1, s).map((b) => [s - m * b, b]).filter(([a]) => a > 0);
  const products = pairs.map(([a, b]) => a * b);
  const once = pairs.find(([a, b]) => products.filter((v) => v === a * b).length === 1);
  let next = remark(remark(item, 2, 1, "일부 경우만 구하였다."), 3, 1, "일부 순서쌍의 곱만 구하였다.");
  // 경우를 빠뜨린 잘못은 경우를 세는 기준 2의 것이다(둘째 검토 8). 기준 3은 c를 구하는 식의 잘못이다.
  if (once) next = remark(next, 2, 3, `$b=${once[1]}$인 경우를 빠뜨렸다.`);
  next = remark(next, 3, 3, "$c$를 $ab$ 대신 $a+b$로 구하였다.");
  if (new Set(products).size === 1) {
    const all = pairs.length === 2 ? "두" : `${pairs.length}`;
    next = remark(next, 3, 0, `${all} 경우 모두 $c=ab=${products[0]}$이다.`);
  }
  return next;
}

/**
 * root-that-ignores-the-parameter: 셋째 채점 줄이 나머지 한 근을 구한 뒤 완전제곱식으로 고쳐 최솟값까지 이르게
 * 하고, 채점 줄 밖에 있던 두 줄을 결론 한 줄로 바꾼다.
 */
function leastStep(item: HighCase, r: number, g: number, s: number): HighCase {
  const other = P.coef([1, g, s - r], "k");
  const h = g / 2;
  const least = s - r - h * h;
  const third = item.steps[2];
  if (typeof third === "string") throw Error("root-that-ignores-the-parameter 기준 3");
  const square = `(k${sgn(h)})^2${least ? sgn(least) : ""}`;
  const next: [string, string, string, string] = [
    `${third[0]} 완전제곱식을 이용하여 고치면 $${other.tex}=${square}$이고, $(k${sgn(h)})^2$은 $0$ 이상이므로 나머지 한 근은 $k=${-h}$일 때 최소이고, 최솟값은 $${least}$이다.`,
    "나머지 한 근을 $k$의 식으로 나타내었으나 최솟값을 구하지 않았다.",
    `좌변을 $x${sgn(-r)}$로 직접 나누어 몫에서 나머지 한 근을 구한 뒤 완전제곱식으로 고쳐도 된다.`,
    `완전제곱식으로 고칠 때 $${h * h}$${eul(h * h)} 빼지 않아 최솟값을 $${s - r}$로 구하였다.`,
  ];
  const [p0, p1] = item.steps;
  return {
    ...item,
    steps: [
      "$x=p$가 실수 $k$의 값에 관계없이 근이므로, $x=p$를 대입한 등식은 $k$에 대한 항등식이다.",
      p0,
      p1,
      next,
      // 묻는 것(p, a, b의 값과 최솟값)을 한 문장에 모두 적는다(둘째 검토 9).
      `따라서 ${String(item.answer).split(", 최솟값")[0]}이고, 나머지 한 근의 최솟값은 $${least}$이다.`,
    ],
  };
}

/** which-identities의 좌변을 펼친 글(검산 쪽 도구로) */
function expand(l: string): string {
  const s = E(l);
  return P.coef([2, 1, 0].map((e) => int(coef(s, "x", e)))).tex;
}

/* 공개한 유형의 풀이 함수를 감사에서 부른다(늘린 판의 글과 같은 함수). */
function x07Spec(key: string, ...args: unknown[]): HighCase {
  const s = p07.specs.find((v) => v.key === key);
  if (!s) throw Error(key);
  const item = (s.make as (...a: unknown[]) => HighCase)(...args);
  // 이웃한 수로 채운 오답(`near`)은 늘린 판에서 걷으므로(`own`) 감사하지 않는다.
  return NEAR.has(key) ? { ...item, wrong: (item.wrong ?? []).slice(0, 4) } : item;
}
const NEAR = new Set([
  "constant-ratio",
  "square-of-a-quadratic",
  "cyclic-coefficients",
  "degree-comes-first",
  "values-linked-by-an-identity",
]);
