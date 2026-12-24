/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 응용.
 *
 * 열린 끝에서의 등호, 해가 없을 조건, 두 그래프의 위아래, 범위에서 값의 부호가 둘 다 나올 조건, 끝의 조건을 함께
 * 만족시키는(또는 어느 하나를 만족시키는) 일차항의 계수를 다룬다.
 */
import { E, eq, rat, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { endsOf, highEnd, intBelow, integersIn, kOnSpan, lowEnd, regionText, spanN, type Piece } from "./check";
import { MEET_LINE, SOLVE_QUAD } from "./c28a";
import { axisOf, endFacts } from "./c29a";
import { ALL_REAL, H_AXIS, H_MINMAX, at, countBetween, kc, quadK, quadN, sgnF, side, spanT, vtxK } from "./c29kit";
import { P, after, ft, pick } from "./kit";

/** 양 끝의 거리와 값을 견주는 문장 */
function compare(name: string, lo: number, hi: number, h: number, vLo: string, vHi: string, far: number) {
  return `양 끝에서의 값은 $${name}(${lo})=${vLo}$, $${name}(${hi})=${vHi}$이다. 축에서 $x=${lo}$까지의 거리는 $${ft(h - lo)}$, $x=${hi}$까지의 거리는 $${ft(hi - h)}$이므로 축에서 더 먼 끝은 $x=${far}$이다.`;
}

export const c29b: readonly HighSpec[] = [
  spec({
    key: "open-range-endpoint-extreme",
    format: "객관식",
    difficulty: "응용",
    title: "끝이 열린 범위에서 부호가 일정한 이차식의 상수항 k의 최댓값 또는 최솟값",
    ability: "understanding",
    plan: "그래프의 값은 축에서 더 먼 끝으로 갈수록 커지거나 작아지고, 그 끝이 범위에 들지 않으므로 끝에서의 값이 0이어도 된다.",
    why: "축에서 먼 끝을 고르는 일과 열린 끝에서 등호를 넣는 일, 두 가지를 판단한다.",
    concepts: [1],
    pre: [H_MINMAX],
    prompt: [
      "$@<x<@$인 모든 실수 $x$에 대하여 이차부등식 $@<0$이 성립하도록 하는 실수 $k$의 최댓값은?",
      "$@\\le x<@$인 모든 실수 $x$에 대하여 이차부등식 $@<0$이 성립하도록 하는 실수 $k$의 최댓값은?",
      "$@<x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@<0$이 성립하도록 하는 실수 $k$의 최댓값은?",
      "$@<x<@$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 최솟값은?",
      "$@\\le x<@$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 최솟값은?",
      "$@<x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 최솟값은?",
    ],
    args: [
      [0, -3, 5, 1, -6, 0],
      [1, 1, 5, 1, -3, 1],
      [3, 1, 4, -1, 7, 2],
      [5, -6, 2, -1, -2, 3],
      [3, -5, 2, -1, 2, 4],
    ] as [form: number, lo: number, hi: number, a: number, b: number, under: number][],
    make(form: number, lo: number, hi: number, a: number, b: number, under: number) {
      const up = form < 3;
      const h = -b / (2 * a);
      if (!(h > lo && h < hi) || (up ? a <= 0 : a >= 0)) throw Error("축이 범위 안에 있지 않거나 볼록한 방향이 물음과 다릅니다.");
      const [dl, dh] = [h - lo, hi - h];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const loIn = form % 3 === 1;
      const hiIn = form % 3 === 2;
      if ((far === lo && loIn) || (far === hi && hiIn)) throw Error("축에서 먼 끝이 닫혀 있습니다.");
      const fF = at(a, b, 0, far);
      const v = -fF;
      const inner = far < h ? far + 1 : far - 1;
      const span = spanT(lo, loIn, hi, hiIn);
      const [opp, ask, grow] = up ? [">", "최댓값", "커진다"] : ["<", "최솟값", "작아진다"];
      const weak = up ? "\\le " : "\\ge ";
      const bound = weak;
      const zr = up ? "$0$ 이하가" : "$0$ 이상이";
      return {
        branch: up ? "아래로 볼록, 축에서 먼 끝이 열려 있음" : "위로 볼록, 축에서 먼 끝이 열려 있음",
        form,
        slots: [lo, hi, quadK(a, b)],
        answer: `$${v}$`,
        steps: [
          `$f(x)=${quadK(a, b)}$라 하면 $f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프는 ${up ? "아래로" : "위로"} 볼록하고 축은 직선 $x=${ft(h)}$이다. $x$가 축에서 멀어질수록 $f(x)$의 값이 ${grow}.`,
          compare("f", lo, hi, h, kc(at(a, b, 0, lo)), kc(at(a, b, 0, hi)), far),
          `끝 $x=${far}$${after(far, "은는")} 범위에 들지 않으므로 $${span}$인 모든 $x$에서 $f(x)${up ? "<" : ">"}f(${far})$이다. 따라서 $f(${far})${weak}0$이면 부등식이 성립하고, $f(${far})${opp}0$이면 $x=${far}$에 가까운 범위의 $x$에서 $f(x)${opp}0$이 되어 성립하지 않는다.`,
          `$f(${far})=${kc(fF)}${weak}0$에서 $k${bound}${v}$이므로 $k$의 ${ask}은 $${v}$이다.`,
        ],
        wrong: pick(
          v,
          [
            [-at(a, b, 0, near), `축에 더 가까운 끝 $x=${near}$에서의 값이 ${zr} 되도록 했다.`],
            [a * h * h, `범위를 보지 않고 꼭짓점에서의 값 $f(${ft(h)})=k${sgnF(-a * h * h)}$${after(-a * h * h)} ${zr} 되도록 했다.`],
            [-(a * far * far - b * far), `$f(${far})$${after(far, "을를")} 계산할 때 일차항의 부호를 바꾸어 넣었다.`],
            [fF, `$f(${far})${weak}0$을 $k$에 대하여 풀 때 상수항을 옮기면서 부호를 바꾸지 않았다.`],
            [-at(a, b, 0, inner), `끝 $x=${far}$${after(far)} 범위에 들지 않으므로 범위 안에서 가장 가까운 정수 $x=${inner}$에서의 값이 ${zr} 되도록 했다.`],
          ],
          under,
        ),
      };
    },
    check([lo, hi, f], form) {
      const up = form < 3;
      const g = E(f);
      const ps = kOnSpan(g, up ? "<" : ">", spanN(lo, form % 3 === 1, hi, form % 3 === 2), "all", true);
      return res(rat((up ? highEnd(ps) : lowEnd(ps)).v), [eq("x", axisOf(g)), ...endFacts(g, [lo, hi])]);
    },
  }),
  spec({
    key: "half-line-no-solution-maximum",
    format: "객관식",
    difficulty: "응용",
    title: "한쪽으로 끝없는 범위에 해가 없는 위로 볼록한 이차부등식의 상수항 k의 최댓값",
    ability: "understanding",
    plan: "범위에 해가 없다는 것을 범위의 모든 x에서 반대 부등식이 성립한다는 것으로 바꾸고, 축이 범위 밖이므로 끝에서의 값으로 정한다.",
    why: "«해가 없다»를 반대 부등식으로 바꾸는 일과 끝에서의 등호를 정하는 일, 두 가지를 판단한다.",
    concepts: [2],
    pre: [H_MINMAX, ALL_REAL],
    prompt: [
      "이차부등식 $@>0$을 만족시키는 $x$ 가운데 $x\\ge @$인 것이 없도록 하는 실수 $k$의 최댓값은?",
      "이차부등식 $@\\ge 0$을 만족시키는 $x$ 가운데 $x\\ge @$인 것이 없도록 하는 정수 $k$의 최댓값은?",
      "이차부등식 $@\\ge 0$을 만족시키는 $x$ 가운데 $x>@$인 것이 없도록 하는 실수 $k$의 최댓값은?",
      "이차부등식 $@>0$을 만족시키는 $x$ 가운데 $x\\le @$인 것이 없도록 하는 실수 $k$의 최댓값은?",
      "이차부등식 $@\\ge 0$을 만족시키는 $x$ 가운데 $x\\le @$인 것이 없도록 하는 정수 $k$의 최댓값은?",
    ],
    args: [
      [1, 4, -1, 5, 0],
      [2, 2, -1, 3, 1],
      [4, -6, -1, -3, 2],
      [3, -3, -1, 1, 3],
      [0, 1, -1, -3, 4],
    ] as [form: number, p: number, a: number, b: number, under: number][],
    make(form: number, p: number, a: number, b: number, under: number) {
      const right = form < 3;
      const strictRel = form === 0 || form === 3;
      const open = form === 2;
      const h = -b / (2 * a);
      if (a >= 0 || (right ? h >= p : h <= p)) throw Error("축이 범위 밖에 있는 위로 볼록한 식이 아닙니다.");
      const fp = at(a, b, 0, p);
      const v = -fp;
      // 해가 없으려면 범위의 모든 x 에서 f(x)<=0(>0 의 해가 없을 때) 또는 f(x)<0(>=0 의 해가 없을 때)
      const needStrict = !strictRel && !open;
      // 등호가 빠지는 형만 정수를 묻는다. k<w 에서 가장 큰 정수, 실수를 물으면 경계 그대로
      const top = (w: number, strict: boolean) =>
        !needStrict ? w : strict && Number.isInteger(w) ? w - 1 : Math.floor(w);
      const ans = top(v, needStrict);
      const whole = (b * b) / (4 * a);
      const span = spanT(right ? p : null, !open, right ? null : p, !open);
      const r = strictRel ? ">" : "\\ge ";
      const opp = strictRel ? "\\le " : "<";
      const fT = quadK(a, b);
      const next = right ? p + 1 : p - 1;
      // 끝에서의 값이 만족시켜야 하는 조건의 말: 열린 끝이거나 >0 의 해가 없을 때는 0 이하, 그 밖에는 음수
      const zr = open || strictRel ? "$0$ 이하가" : "음수가";
      return {
        branch: open ? "열린 끝" : needStrict ? "닫힌 끝, 등호 없는 조건" : "닫힌 끝, 등호 있는 조건",
        form,
        slots: [fT, p],
        answer: `$${ans}$`,
        steps: [
          `$f(x)=${fT}$라 하면, $${span}$에 $f(x)${r}0$인 $x$가 없다는 것은 이 범위의 모든 $x$에서 $f(x)${opp}0$이라는 것이다.`,
          `$f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프는 위로 볼록하고 축은 직선 $x=${ft(h)}$이다. 범위는 축의 ${side(right)}에 있으므로 이 범위에서 $x$가 $${p}$에서 멀어질수록 $f(x)$의 값이 작아진다.`,
          open
            ? `끝 $x=${p}$${after(p, "은는")} 범위에 들지 않으므로 범위의 모든 $x$에서 $f(x)<f(${p})$이다. 따라서 $f(${p})\\le 0$이면 된다. $f(${p})>0$이면 $x=${p}$에 가까운 범위의 $x$에서 $f(x)>0$이 된다.`
            : `따라서 범위에서 $f(x)$의 최댓값은 $f(${p})$이고, $f(${p})${opp}0$이어야 한다.`,
          `$f(${p})=${kc(fp)}${open ? "\\le " : opp}0$에서 $k${open || !needStrict ? "\\le " : "<"}${v}$이므로 ${needStrict ? "정수 " : ""}$k$의 최댓값은 $${ans}$이다.`,
        ],
        wrong: pick(
          ans,
          [
            needStrict
              ? [v, `$f(${p})=0$이면 $x=${p}$에서 $f(x)=0$이 되어 부등식의 해가 생기는데도 등호를 넣어 $k\\le ${v}$로 놓았다.`]
              : [v - 1, open ? `끝 $x=${p}$${after(p)} 범위에 들지 않는데도 $f(${p})<0$이어야 한다고 보고, $k<${v}$에서 가장 큰 정수를 골랐다.` : `$f(${p})=0$일 때도 $f(x)>0$인 $x$가 생긴다고 보고, $k<${v}$에서 가장 큰 정수를 골랐다.`],
            [
              top(whole, !strictRel),
              `범위를 보지 않고 모든 실수 $x$에서 해가 없을 조건을 꼭짓점의 값으로 세워, 꼭짓점에서의 값이 ${zr} 되도록 했다.${needStrict ? ` 그리고 $k<${ft(whole)}$에서 가장 큰 정수를 골랐다.` : ""}`,
            ],
            [top(-(a * p * p - b * p), needStrict), `$f(${p})$${after(p, "을를")} 계산할 때 일차항의 부호를 바꾸어 넣었다.${needStrict ? ` 그리고 $k<${-(a * p * p - b * p)}$에서 가장 큰 정수를 골랐다.` : ""}`],
            [top(fp, needStrict), `$f(${p})${open ? "\\le " : opp}0$을 $k$에 대하여 풀 때 상수항을 옮기면서 부호를 바꾸지 않았다.${needStrict ? ` 그리고 $k<${fp}$에서 가장 큰 정수를 골랐다.` : ""}`],
            [top(-at(a, b, 0, next), needStrict), `범위의 끝 $x=${p}$ 대신 그다음 정수 $x=${next}$에서의 값이 ${zr} 되도록 했다.${needStrict ? ` 그리고 $k<${-at(a, b, 0, next)}$에서 가장 큰 정수를 골랐다.` : ""}`],
          ],
          under,
        ),
      };
    },
    check([f, p], form) {
      const right = form < 3;
      const open = form === 2;
      const strictRel = form === 0 || form === 3;
      const g = E(f);
      const span = spanN(right ? p : null, !open, right ? null : p, !open);
      // 해가 있는 k 를 구하고 그 나머지를 본다: 해가 없을 조건 = 모든 x 에서 반대 부등식
      const ps = kOnSpan(g, strictRel ? "\\le" : "<", span, "all", true);
      const end = highEnd(ps);
      return res(form === 1 || form === 4 ? intBelow(end) : rat(end.v), [eq("x", axisOf(g)), ...endFacts(g, [p])]);
    },
  }),
  spec({
    key: "parabola-below-parabola-on-range",
    format: "단답형",
    difficulty: "응용",
    title: "닫힌 범위에서 한 포물선이 다른 포물선보다 아래쪽에 있도록 하는 정수 k의 최댓값",
    ability: "understanding",
    plan: "두 식의 차를 하나의 이차식으로 놓고, 차의 이차항의 계수의 부호로 볼록한 방향을 정한 뒤 축의 위치에 따라 범위에서의 최솟값이 생기는 곳을 고른다.",
    why: "두 이차항의 계수를 견주어 차가 어느 쪽으로 볼록한지 정하는 일, 아래로 볼록하면 축이 범위 안에 있는지까지 보아 최솟값이 생기는 곳을 고르는 일, 두 가지를 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS, MEET_LINE],
    prompt: [
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 이차함수 $y=@$의 그래프보다 항상 아래쪽에 있도록 하는 정수 $k$의 최댓값을 구하시오.",
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 이차함수 $y=@$의 그래프보다 위쪽에 있는 부분이 없도록 하는 실수 $k$의 최댓값을 구하시오.",
    ],
    args: [
      [0, -1, 3, [3, -1], [1, 1, 3]],
      [1, -3, 2, [1, -2], [3, 2, 1]],
      [0, 0, 4, [1, 3], [5, -1, 5]],
      [1, -3, 1, [1, 1], [2, -3, 5]],
      [0, -2, 2, [4, 1], [1, -3, 2]],
    ] as [form: number, lo: number, hi: number, f: [a: number, b: number], g: [a: number, b: number, c: number]][],
    make(form: number, lo: number, hi: number, [a1, b1]: [number, number], [a2, b2, c2]: [number, number, number]) {
      const strict = form === 0;
      const [A, B] = [a2 - a1, b2 - b1];
      if (A === 0) throw Error("차가 이차식이 아닙니다.");
      const h = -B / (2 * A);
      if (h === lo || h === hi) throw Error("축이 범위의 끝에 있습니다.");
      const inside = h > lo && h < hi;
      const [dl, dh] = [Math.abs(h - lo), Math.abs(hi - h)];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      if (A < 0 && !inside) throw Error("위로 볼록한 차는 축을 범위 안에 둡니다.");
      // d(x) = g - f = A x^2 + B x + c2 - k
      const dv = (x: number) => at(A, B, c2, x);
      const at0 = A < 0 ? far : inside ? h : near;
      const v = dv(at0);
      // 등호가 없으면 끝값이 빠지므로 정수의 최댓값을, 등호가 있으면 실수의 최댓값을 묻는다.
      const ans = strict ? (Number.isInteger(v) ? v - 1 : Math.floor(v)) : v;
      const fT = quadK(a1, b1);
      const gT = quadN([a2, b2, c2]);
      const dT = P.coef([A, B, c2]).minus(P.v("k")).tex;
      const mk = (x: number) => P.num(dv(x)).minus(P.v("k")).tex;
      const r = strict ? ">" : "\\ge ";
      const ro = after(A) === "가" || [1, 7, 8].includes(Math.abs(A) % 10) ? "로" : "으로";
      const lead2 = `이차항의 계수가 $${a2}-${a1 < 0 ? `(${a1})` : a1}=${A}$${ro.slice(0, -1)}`;
      const shape =
        A < 0
          ? `$d(x)$는 ${lead2}로 음수이므로 그래프가 위로 볼록하고, 축은 직선 $x=${ft(h)}$이다. $x$가 축에서 멀어질수록 $d(x)$의 값이 작아지므로 최솟값은 양 끝 가운데 축에서 더 먼 쪽에서 생긴다.`
          : inside
            ? `$d(x)$는 ${lead2}로 양수이므로 그래프가 아래로 볼록하고, 축 $x=${ft(h)}$${after(h)} 범위 안에 있으므로 최솟값은 꼭짓점에서의 값이다.`
            : `$d(x)$는 ${lead2}로 양수이므로 그래프가 아래로 볼록하고, 축 $x=${ft(h)}$${after(h)} 범위의 ${side(h > hi)}에 있으므로 최솟값은 양 끝 가운데 축에 더 가까운 쪽에서 생긴다.`;
      const where =
        A < 0
          ? compare("d", lo, hi, h, mk(lo), mk(hi), far)
          : inside
            ? `꼭짓점에서의 값은 $d(${ft(h)})=${mk(h)}$이고, 양 끝에서의 값 $d(${lo})=${mk(lo)}$, $d(${hi})=${mk(hi)}$은 이보다 크다.`
            : `양 끝에서의 값은 $d(${lo})=${mk(lo)}$, $d(${hi})=${mk(hi)}$이고, 축에 더 가까운 끝은 $x=${near}$이다.`;
      return {
        branch: A < 0 ? "차가 위로 볼록" : inside ? "차가 아래로 볼록 · 축이 범위 안" : "차가 아래로 볼록 · 축이 범위 밖",
        form,
        slots: [lo, hi, fT, gT],
        answer: `$${ft(ans)}$`,
        steps: [
          `두 그래프의 $y$좌표의 차를 $d(x)=(${gT})-(${fT})=${dT}$${c2 !== 0 && after(c2) === "이" ? "이라" : "라"} 하면, $${lo}\\le x\\le ${hi}$인 모든 $x$에서 $d(x)${r}0$이어야 하므로 범위에서 $d(x)$의 최솟값이 ${strict ? "양수" : "$0$ 이상"}이면 된다.`,
          shape,
          where,
          `따라서 최솟값은 $${mk(at0)}$이고, $${mk(at0)}${r}0$에서 $k${strict ? "<" : "\\le "}${ft(v)}$이므로 ${strict ? "정수 " : ""}$k$의 최댓값은 $${ft(ans)}$이다.`,
        ],
      };
    },
    check([lo, hi, f, g], form) {
      const d = E(`${g}-(${f})`);
      const ps = kOnSpan(d, form === 0 ? ">" : "\\ge", spanN(lo, true, hi, true), "all", false);
      return res(form === 0 ? intBelow(highEnd(ps)) : rat(highEnd(ps).v), [eq("x", axisOf(d)), ...endFacts(d, [lo, hi], "d"), rat(highEnd(ps).v)]);
    },
  }),
  spec({
    key: "both-signs-on-range-integer-count",
    format: "단답형",
    difficulty: "응용",
    title: "닫힌 범위에서 이차식의 값이 양수인 곳과 음수인 곳이 모두 있는 정수 k의 개수",
    ability: "problem_solving",
    plan: "범위에서 음수인 값이 있으려면 최솟값이 음수, 양수인 값이 있으려면 최댓값이 양수여야 하므로 최솟값과 최댓값을 따로 구한다.",
    why: "최솟값이 생기는 자리와 최댓값이 생기는 자리를 각각 정해야 한다.",
    concepts: [2],
    pre: [H_MINMAX],
    prompt: [
      "이차함수 $f(x)=@$에 대하여 $@\\le x\\le @$인 범위에 부등식 $f(x)<0$을 만족시키는 $x$와 부등식 $f(x)>0$을 만족시키는 $x$가 모두 있도록 하는 정수 $k$의 개수를 구하시오.",
      "이차함수 $f(x)=@$에 대하여 $@\\le x\\le @$인 범위에 부등식 $f(x)\\le 0$을 만족시키는 $x$와 부등식 $f(x)\\ge 0$을 만족시키는 $x$가 모두 있도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [0, -1, 4, 1, -2],
      [1, -1, 3, 1, -4],
      [0, -3, 2, 1, -1],
      [1, -1, 2, 1, -6],
      [0, 1, 3, 1, 2],
    ] as [form: number, lo: number, hi: number, a: number, b: number][],
    make(form: number, lo: number, hi: number, a: number, b: number) {
      const strict = form === 0;
      const h = -b / (2 * a);
      const inside = h > lo && h < hi;
      const [dl, dh] = [Math.abs(h - lo), Math.abs(hi - h)];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const minAt = inside ? h : near;
      const [mn, mx] = [at(a, b, 0, minAt), at(a, b, 0, far)];
      // -mx < k < -mn (등호 없음), -mx <= k <= -mn (등호 있음)
      const [L, U] = [-mx, -mn];
      const count = countBetween(L, !strict, U, !strict);
      if (count <= 0) throw Error("정수 k가 없습니다.");
      const fT = quadK(a, b);
      const [lt, gt] = strict ? ["<", ">"] : ["\\le ", "\\ge "];
      const first = Number.isInteger(L) ? (strict ? L + 1 : L) : Math.ceil(L);
      return {
        branch: inside ? "축이 범위 안" : "축이 범위 밖",
        form,
        slots: [fT, lo, hi],
        answer: `$${count}$`,
        steps: [
          `범위에 $f(x)${lt}0$인 $x$가 있으려면 범위에서의 최솟값이 ${strict ? "음수" : "$0$ 이하"}이고, $f(x)${gt}0$인 $x$가 있으려면 최댓값이 ${strict ? "양수" : "$0$ 이상"}이어야 한다.`,
          `$f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프는 아래로 볼록하고 축은 직선 $x=${ft(h)}$이다. ${
            inside
              ? `축이 범위 안에 있으므로 최솟값은 꼭짓점에서의 값 $${kc(mn)}$이다.`
              : `축이 범위의 ${side(lo < h)}에 있으므로 최솟값은 축에 가까운 끝 $x=${near}$에서의 값 $f(${near})=${kc(mn)}$이다.`
          }`,
          `최댓값은 양 끝 가운데 축에서 더 먼 쪽에서 생긴다. 양 끝에서의 값은 $f(${lo})=${kc(at(a, b, 0, lo))}$, $f(${hi})=${kc(at(a, b, 0, hi))}$이므로 최댓값은 $f(${far})=${kc(mx)}$이다.`,
          `$${kc(mn)}${lt}0$에서 $k${lt}${ft(U)}$, $${kc(mx)}${gt}0$에서 $k${gt}${ft(L)}$이므로 $${ft(L)}${lt}k${lt}${ft(U)}$이고, 정수 $k$는 $${first}$부터 $${first + count - 1}$까지 $${count}$개이다.`,
        ],
      };
    },
    check([f, lo, hi], form) {
      const strict = form === 0;
      const g = E(f);
      const span = spanN(lo, true, hi, true);
      const neg = kOnSpan(g, strict ? "<" : "\\le", span, "some", true);
      const pos = kOnSpan(g, strict ? ">" : "\\ge", span, "some", true);
      const both = integersIn([{ lo: lowEnd(pos).v, loIn: lowEnd(pos).inc, hi: highEnd(neg).v, hiIn: highEnd(neg).inc }]);
      return res(both.length, [rat(lowEnd(pos).v), rat(highEnd(neg).v), ...endFacts(g, [lo, hi])]);
    },
  }),
  spec({
    key: "parabola-below-line-slope-written",
    format: "서술형",
    difficulty: "응용",
    title: "닫힌 범위에서 포물선이 직선보다 아래쪽에 있도록 하는 기울기 m의 범위",
    ability: "reasoning",
    plan: "차의 식은 아래로 볼록하므로 닫힌 범위에서의 최댓값이 양 끝 가운데 한 곳의 값이고, 축이 m에 따라 움직이므로 두 끝의 조건을 모두 세운다.",
    why: "두 끝의 조건이 모두 필요하고 충분함을 밝히고, 두 일차부등식의 공통부분을 구한다.",
    concepts: [1],
    pre: [H_MINMAX, MEET_LINE],
    prompt: [
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 직선 $y=mx@$보다 항상 아래쪽에 있도록 하는 실수 $m$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 직선 $y=mx@$보다 위쪽에 있는 부분이 없도록 하는 실수 $m$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, -1, 2, [1, 0, -1], 4],
      [1, -2, 1, [1, -1, -3], 4],
      [0, -1, 3, [1, 2, 0], 4],
      [1, -3, 1, [2, 0, -5], 4],
      [0, -2, 3, [1, 1, 2], 10],
    ] as [form: number, lo: number, hi: number, f: [a: number, b: number, c: number], n: number][],
    make(form: number, lo: number, hi: number, [a, b, c]: [number, number, number], n: number) {
      const strict = form === 0;
      // g(x) = f(x) - (mx+n) = a x^2 + (b-m) x + c - n
      const C = c - n;
      const gAt = (x: number) => P.v("m").times(-x).plus(a * x * x + b * x + C);
      // x > 0: m > (a x^2 + b x + C)/x, x < 0: m < (a x^2 + b x + C)/x
      const bound = (x: number) => (a * x * x + b * x + C) / x;
      if (!(lo < 0 && hi > 0)) throw Error("범위가 0을 품어야 두 끝의 조건이 모두 답을 정합니다.");
      const conds = [lo, hi].map((x) => ({ x, v: bound(x), lower: x > 0 }));
      const lowers = conds.filter((q) => q.lower).map((q) => q.v);
      const uppers = conds.filter((q) => !q.lower).map((q) => q.v);
      const L = lowers.length ? Math.max(...lowers) : null;
      const U = uppers.length ? Math.min(...uppers) : null;
      if (L !== null && U !== null && L >= U) throw Error("m이 없습니다.");
      if (lowers.length === 2 && lowers[0] === lowers[1]) throw Error("두 끝의 조건이 같습니다.");
      if (uppers.length === 2 && uppers[0] === uppers[1]) throw Error("두 끝의 조건이 같습니다.");
      const r = strict ? "<" : "\\le ";
      const ans = `$${L !== null && U !== null ? `${ft(L)}${r}m${r}${ft(U)}` : L !== null ? `m${strict ? ">" : "\\ge "}${ft(L)}` : `m${r}${ft(U!)}`}$`;
      const fT = quadN([a, b, c]);
      const nT = n < 0 ? `${n}` : `+${n}`;
      const gT = P.coef([a, b, C]).minus(P.v("m").times(P.v("x"))).tex;
      const condT = (q: { x: number; v: number; lower: boolean }) =>
        `$g(${q.x})${r}0$에서 $m${q.lower ? (strict ? ">" : "\\ge ") : r}${ft(q.v)}$`;
      return {
        branch: strict ? "등호 없음" : "등호 포함",
        form,
        slots: [lo, hi, fT, nT],
        answer: ans,
        steps: [
          [
            `$g(x)=(${fT})-(mx${nT})=${gT}$라 하면, $${lo}\\le x\\le ${hi}$인 모든 $x$에서 $g(x)${r}0$이어야 한다.`,
            "차의 식은 세웠으나 범위에서 어떤 부등식이 성립해야 하는지 밝히지 못했다.",
            `부등식 $${fT}${r}mx${nT}$을 이항하여 바로 세워도 된다.`,
            "직선의 식에서 이차함수의 식을 빼고 부등호의 방향은 그대로 두었다.",
          ],
          [
            `$g(x)$는 이차항의 계수가 양수이므로 그래프가 아래로 볼록하고, $x$가 축에서 멀어질수록 값이 커진다. 따라서 닫힌 범위에서 $g(x)$의 최댓값은 양 끝 가운데 한 곳의 값이고, 축의 위치는 $m$에 따라 달라지므로 두 끝에서의 값 $g(${lo})=${gAt(lo).tex}$, $g(${hi})=${gAt(hi).tex}$이 모두 ${strict ? "음수" : "$0$ 이하"}이어야 한다. 두 끝에서 성립하면 최댓값에서 성립하므로 범위 전체에서 성립한다.`,
            "양 끝의 값을 보아야 함은 밝혔으나 그것으로 충분한 까닭을 밝히지 못했다.",
            `축이 범위의 왼쪽, 안, 오른쪽에 있는 경우로 나누어 각각 최댓값을 구해도 같은 조건이 나온다.`,
            "꼭짓점에서의 값이 음수일 조건을 세웠다.",
          ],
          [
            `${condT(conds[0])}이고, ${condT(conds[1])}이다.`,
            "두 끝에서의 부등식은 세웠으나 $m$에 대하여 풀지 못했다.",
            `두 끝에서의 부등식을 각각 $m$에 대한 일차부등식으로 정리해도 된다.`,
            `음수인 $x$로 나누면서 부등호의 방향을 바꾸지 않았다.`,
          ],
          ...(L !== null && U !== null ? [`$${ft(L)}<${ft(U)}$이므로 두 조건을 함께 만족시키는 $m$이 있다.`] : []),
          `두 조건을 함께 만족시키는 $m$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([lo, hi, f, nT], form) {
      // 기울기 m 을 k 로 읽어 범위를 다시 세운다.
      const g = E(`${f}-(kx${nT})`);
      const ps = kOnSpan(g, form === 0 ? "<" : "\\le", spanN(lo, true, hi, true), "all", false);
      const gm = E(`${f}-(mx${nT})`);
      return res(regionText(ps, "m"), [gm], endFacts(gm, [lo, hi], "g"), endsAsFacts(ps));
    },
  }),
  spec({
    key: "has-solution-endpoints-or-written",
    format: "서술형",
    difficulty: "응용",
    title: "닫힌 범위에 해가 있는 이차부등식의 일차항의 계수 k의 범위",
    ability: "reasoning",
    plan: "아래로 볼록한 그래프의 최댓값은 양 끝 가운데 한 곳의 값이므로, 두 끝 가운데 어느 한 곳에서라도 부등식이 성립하면 된다.",
    why: "«해가 있다»를 최댓값의 조건으로 바꾸고, 두 끝의 조건을 «또는»으로 묶는 까닭을 밝힌다.",
    concepts: [2],
    pre: [H_MINMAX, SOLVE_QUAD],
    prompt: [
      "이차부등식 $@\\ge 0$을 만족시키는 $x$가 $@\\le x\\le @$인 범위에 적어도 하나 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "이차부등식 $@>0$을 만족시키는 $x$가 $@\\le x\\le @$인 범위에 적어도 하나 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, -1, 2, 1, -4],
      [1, -3, 1, 1, -6],
      [0, -2, 3, 1, -10],
      [1, -1, 4, 1, -8],
      [0, -4, 2, 2, -20],
    ] as [form: number, lo: number, hi: number, a: number, c: number][],
    make(form: number, lo: number, hi: number, a: number, c: number) {
      const strict = form === 1;
      if (!(lo < 0 && hi > 0) || c >= 0) throw Error("범위가 0을 품고 상수항이 음수여야 합니다.");
      const f = P.coef([a, 0, c]).plus(P.v("k").times(P.v("x")));
      const vLo = P.v("k").times(lo).plus(a * lo * lo + c);
      const vHi = P.v("k").times(hi).plus(a * hi * hi + c);
      // lo<0: f(lo)>=0 -> k <= (a lo^2 + c)/(-lo)... 정리: lo k + (a lo^2 + c) >= 0 -> k <= -(a lo^2 + c)/lo
      const U = -(a * lo * lo + c) / lo;
      const L = -(a * hi * hi + c) / hi;
      if (U >= L) throw Error("두 조건이 모든 실수를 덮습니다.");
      const r = strict ? ">" : "\\ge ";
      const lt = strict ? "<" : "\\le ";
      const ans = `$k${lt}${ft(U)}$ 또는 $k${r}${ft(L)}$`;
      return {
        branch: strict ? "등호 없음" : "등호 포함",
        form,
        slots: [f.tex, lo, hi],
        answer: ans,
        steps: [
          [
            `$f(x)=${f.tex}$라 하면, 범위에 $f(x)${r}0$인 $x$가 있으려면 범위에서 $f(x)$의 최댓값이 ${strict ? "양수" : "$0$ 이상"}이면 된다. 최댓값이 그렇지 않으면 범위의 모든 $x$에서 $f(x)$가 ${strict ? "$0$ 이하" : "음수"}이다.`,
            "최댓값을 보아야 함은 밝혔으나 그 까닭을 밝히지 못했다.",
            `범위의 모든 $x$에서 $f(x)${strict ? "\\le " : "<"}0$일 조건을 구한 뒤 그 나머지를 답으로 해도 된다.`,
            "해가 있을 조건을 범위의 모든 $x$에서 부등식이 성립할 조건으로 바꾸어 세웠다.",
          ],
          [
            `이차항의 계수가 양수이므로 그래프는 아래로 볼록하고, $x$가 축에서 멀어질수록 $f(x)$의 값이 커진다. 따라서 닫힌 범위에서 최댓값은 양 끝에서의 값 $f(${lo})=${vLo.tex}$, $f(${hi})=${vHi.tex}$ 가운데 한 곳의 값이므로, 둘 가운데 하나가 ${strict ? "양수" : "$0$ 이상"}이면 된다.`,
            "양 끝의 값을 보아야 함은 밝혔으나 두 조건을 «또는»으로 묶어야 함을 밝히지 못했다.",
            `축이 범위의 왼쪽, 안, 오른쪽에 있는 경우로 나누어 각각 최댓값을 구해도 된다. 두 끝에서 모두 $f(x)${strict ? "\\le " : "<"}0$일 조건, 곧 반대 조건 둘의 공통부분을 구해 그 나머지를 택해도 만점이다.`,
            `해가 있을 조건 $f(${lo})${strict ? ">" : "\\ge "}0$, $f(${hi})${strict ? ">" : "\\ge "}0$을 모두 만족시켜야 한다고 보고 두 조건의 공통부분을 구했다.`,
          ],
          [
            `$f(${lo})${r}0$에서 $k${lt}${ft(U)}$이고, $f(${hi})${r}0$에서 $k${r}${ft(L)}$이다.`,
            "두 끝에서의 부등식은 세웠으나 $k$에 대하여 풀지 못했다.",
            `$k$에 대한 일차부등식 둘을 수직선에 나타내어 정해도 된다.`,
            "음수인 수로 나누면서 부등호의 방향을 바꾸지 않았다.",
          ],
          `$${ft(U)}<${ft(L)}$이므로 두 범위는 겹치지 않고, 어느 한쪽에 드는 $k$이면 된다.`,
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f, lo, hi], form) {
      const g = E(f);
      const ps = kOnSpan(g, form === 1 ? ">" : "\\ge", spanN(lo, true, hi, true), "some", true);
      return res(regionText(ps), [g], endFacts(g, [lo, hi]), endsAsFacts(ps));
    },
  }),
];

/** 범위 조각의 끝을 사실로 */
const endsAsFacts = (ps: readonly Piece[]) => endsOf(ps).map(rat);
