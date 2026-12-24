/**
 * HC10231 이차방정식의 실근의 부호 — 심화상.
 *
 * 판단이 셋 이상 겹치는 문항: 이차항의 계수가 0인 경우까지 보는 방정식, 사차방정식에 대한 <보기>,
 * k마다 음수인 근의 개수를 더하는 값, 두 방정식 가운데 하나만, 제곱근의 합이 주어진 두 양수인 근,
 * 네 실근의 곱이 주어진 사차방정식.
 */
import { eq, minus, n, need, rat, res, scale, times } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { Qn, atK, integersIn, intBelow, kSigns, qNum, qTex, readEq, region, regionText, rootSigns, signsOf, tri, twoSigns, zerosOf, type RootSigns } from "./check";
import { DOUBLE, bothOf, intList, zeroRows } from "./c31a";
import {
  AB,
  DISC,
  DISC_K,
  PROD,
  SOLVE_QUAD,
  SUM,
  VIETA,
  VIETA_K,
  and,
  andAll,
  bounded,
  discP,
  eqT,
  ft,
  intsIn,
  lineK,
  minusSet,
  or,
  point,
  sameSet,
  setT,
  solveK,
  vieta,
  type KSet,
} from "./c31kit";
import { asT, pointSetT, posCount, quartT, xCount } from "./c31d";
import { P, coP, factorK, judged, kroots, listT, texts, type Claim, type Co } from "./kit";

const QUARTIC = "h1-02-15-c1";
const QUARTIC_COUNT = "h1-02-15-c2";
/** 분수일 수 있는 수의 글 */
const num = (v: number) => (v < 0 ? `-${ft(-v)}` : ft(v));
/** 수 p 를 k 의 식 q 로 나눈 글 */
const fracNum = (p: number, q: P) => (p < 0 ? `-\\dfrac{${-p}}{${q.tex}}` : `\\dfrac{${p}}{${q.tex}}`);
/** 오답 범위의 글 목록 */
const setTexts = (right: string, list: readonly (readonly [KSet, string])[]) =>
  texts(
    right,
    list.filter(([s]) => s.length > 0).map(([s, why]) => [pointSetT(s), why] as const),
  );

export const c31e: readonly HighSpec[] = [
  /* ── 심화상 ── */
  spec({
    key: "letter-leading-exactly-one-positive-root-range",
    format: "객관식",
    difficulty: "심화상",
    title: "이차항의 계수가 0인 경우까지 보는 방정식에서 양수인 실근이 하나뿐일 조건",
    ability: "reasoning",
    plan: "이차항의 계수가 0인 k, 두 근의 곱이 음수인 k, 한 근이 0인 k, 양수인 중근을 갖는 k를 따로 구해 합친다.",
    why: "«방정식»이므로 일차방정식이 되는 k를 따로 보아야 하고, 곱이 음수인 범위 밖에서도 한 근이 0이고 다른 근이 양수이거나 중근이 양수이면 양수인 실근이 하나뿐이므로 네 경우를 모두 따져야 한다.",
    concepts: [1, 2],
    pre: [DISC_K, VIETA_K, SOLVE_QUAD],
    prompt: "$x$에 대한 방정식 $@=0$의 서로 다른 실근 가운데 양수인 것이 하나뿐이도록 하는 실수 $k$의 값의 범위는?",
    args: [
      // 검토(2026-12-24): 마지막 문항과 같은 문항 열쇠(직각삼각형 3:4 의 비)라 7:24 의 비로 바꾸었다.
      [-7, 12, 0],
      [-2, -3, 6],
      [-1, -6, 4],
      [-5, 4, 10],
      [2, -4, -4],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      // (k-a)x^2-2bx+k-c=0. k=a 이면 -2bx+a-c=0
      need(a !== c && b !== 0, "모양이 맞지 않습니다.");
      const A = P.v("k").minus(a);
      const B = P.num(-2 * b);
      const C = P.v("k").minus(c);
      const d = discP(A, B, C);
      const dz = [...new Set(kroots(d.poly))].sort((x, y) => x - y);
      need(dz.length === 2 && dz.every(Number.isInteger), "중근을 갖는 k 가 정수 둘이어야 합니다.");
      const x0 = (a - c) / (2 * b);
      const o = (2 * b) / (c - a);
      const dbl = (k: number) => b / (k - a);
      const inter = solveK(A.times(C), "<");
      const lin = x0 > 0;
      need(lin !== o > 0, "끝 하나만 들어가야 합니다.");
      const end = lin ? a : c;
      const good = dz.filter((k) => dbl(k) > 0);
      const bad = dz.filter((k) => dbl(k) < 0);
      need(good.length === 1 && bad.length === 1, "양수인 중근과 음수인 중근이 하나씩이어야 합니다.");
      const ans = or(or(inter, point(end)), point(good[0]));
      const right = pointSetT(ans);
      const linT = eqT(P.num(0), P.num(-2 * b), P.num(a - c)).replace(/^\+/, "");
      const wrongs: [KSet, string][] = [
        [inter, "두 근의 부호가 서로 다른 경우만 세었다."],
        [
          or(inter, point(good[0])),
          lin ? `이차항의 계수가 $0$인 $k=${a}$를 따지지 않았다.` : `한 근이 $0$이고 다른 근이 양수인 $k=${c}$를 빠뜨렸다.`,
        ],
        [or(inter, point(end)), "양수인 중근을 갖는 경우를 빠뜨렸다."],
        [or(or(inter, point(end)), or(point(dz[0]), point(dz[1]))), "판별식이 $0$인 두 $k$를 중근의 부호를 따지지 않고 모두 넣었다."],
        [
          or(or(inter, or(point(a), point(c))), point(good[0])),
          `일차방정식이 되는 $k=${a}$와 한 근이 $0$인 $k=${c}$를 근의 부호를 따지지 않고 모두 넣었다.`,
        ],
        [or(or(inter, point(end)), point(bad[0])), "중근의 부호를 거꾸로 보아 음수인 중근을 갖는 경우를 넣었다."],
      ];
      return {
        branch: lin ? "일차방정식인 k가 들어감" : "한 근이 0인 k가 들어감",
        slots: [eqT(A, B, C)],
        answer: right,
        steps: [
          `$k=${a}$이면 일차방정식 $${linT}=0$이고, 근은 $x=${num(x0)}$이다. ${lin ? `양수이므로 $k=${a}$는 조건에 맞는다.` : `음수이므로 $k=${a}$는 조건에 맞지 않는다.`}`,
          `$k\\ne ${a}$이면 이차방정식이고, 두 근을 ${AB}라 하면 $${SUM}=${fracNum(2 * b, A)}$, $${PROD}=\\dfrac{${C.tex}}{${A.tex}}$이다.`,
          `두 근의 부호가 서로 다르면 양수인 근이 하나뿐이다. $${PROD}<0$이려면 분자와 분모의 부호가 달라야 하므로 $${factorK(A.times(C))}<0$, 곧 ${setT(inter)}이다.`,
          `한 근이 $0$이면 $k=${c}$이고, 다른 근은 $${SUM}=${num(o)}$이다. ${o > 0 ? `양수이므로 $k=${c}$는 조건에 맞는다.` : `음수이므로 양수인 근이 없어 $k=${c}$는 조건에 맞지 않는다.`}`,
          `$${PROD}>0$이면 두 근의 부호가 같으므로 양수인 실근이 하나뿐인 것은 양수인 중근을 가질 때뿐이다. $${d.name}=${d.chain}=0$, 곧 $${factorK(d.poly)}=0$에서 $k=${dz[0]}$ 또는 $k=${dz[1]}$이다. 중근은 $x=\\dfrac{${SUM}}{2}=${fracNum(b, A)}$이므로 $k=${good[0]}$이면 $x=${num(dbl(good[0]))}$로 양수이고, $k=${bad[0]}$이면 $x=${num(dbl(bad[0]))}$로 음수여서 버린다.`,
          `따라서 구하는 범위는 ${right}이다.`,
        ],
        wrong: setTexts(right, wrongs),
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kSigns(g, (r) => r.kind === "roots" && posCount(r) === 1, false);
      const [A, B, C] = tri(g);
      const D = minus(times(B, B), scale(times(A, C), 4));
      return res(regionText(ps), [...zerosOf(A).exact.map(rat), ...zerosOf(C).exact.map(rat), ...zerosOf(D).exact.map(rat)]);
    },
  }),
  spec({
    key: "judge-quartic-root-count-claims",
    format: "객관식",
    difficulty: "심화상",
    title: "치환한 이차방정식의 근의 부호로 사차방정식의 실근의 개수에 대한 설명 판단하기",
    ability: "reasoning",
    plan: "x^2=t로 놓고 t의 근의 부호와 개수로 x의 실근의 개수를 정한 뒤, 보기마다 필요한 경우를 골라 따진다.",
    why: "실근이 네 개 · 세 개 · 두 개인 경우를 각각 t의 근의 부호로 옮겨야 하고, 특히 두 개인 경우에는 곱이 음수인 경우 말고 양수인 중근을 갖는 경우까지 보아야 한다.",
    concepts: [1, 2],
    pre: [QUARTIC, QUARTIC_COUNT, DISC, VIETA, SOLVE_QUAD],
    idle: {
      slots: [2],
      why: "ㄷ에 적힌 값은 옳은지 그른지만 정하므로, 옳지 않은 값을 다른 옳지 않은 값으로 바꾸면 답이 같다.",
    },
    prompt:
      "$x$에 대한 사차방정식 $@=0$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\nㄱ. $k=@$이면 서로 다른 실근이 네 개이다.\nㄴ. 서로 다른 실근이 세 개가 되도록 하는 $k$가 있다.\nㄷ. 서로 다른 실근이 두 개가 되도록 하는 정수 $k$의 최댓값은 $@$이다.",
    args: [
      // 검토(2026-12-24): 다른 문항과 같은 문항 열쇠라 바꾸었다.
      [-1, -5, 9, 12, false, 1],
      [1, -2, 4, -4, true, 2],
      [1, 3, 9, 8, false, 3],
      [-1, 2, 16, 3, true, 4],
      [2, -4, 3, 9, true, 5],
    ] as [a: number, c: number, m: number, K1: number, t3: boolean, place: number][],
    make(a: number, c: number, m: number, K1: number, t3: boolean, place: number) {
      // x^4-2(k-a)x^2+m(k-c)=0, t 의 두 근의 합 2(k-a), 곱 m(k-c)
      need(m > 0 && a !== c, "모양이 맞지 않습니다.");
      const B = P.v("k").minus(a).times(-2);
      const C = P.v("k").minus(c).times(m);
      const v = vieta(1, B, C);
      const at = (f: P, k: number) => f.put("k", k).n;
      const [dv, sv, mv] = [at(v.d.poly, K1), at(v.S, K1), at(v.M, K1)];
      const t1 = dv > 0 && sv > 0 && mv > 0;
      const t2 = c > a;
      const dz = [...new Set(kroots(v.d.poly))].sort((x, y) => x - y);
      need(dz.length === 2 && dz.every(Number.isInteger), "중근을 갖는 k 가 정수 둘이어야 합니다.");
      const good = dz.filter((k) => k > a);
      const top = Math.max(c - 1, ...good);
      need(top > c - 1, "양수인 중근이 최댓값을 바꾸어야 합니다.");
      const V = t3 ? top : c - 1;
      const why1 = t1
        ? "판별식 · 두 근의 합 · 두 근의 곱이 모두 양수인데도 실근이 네 개가 아니라고 보았다."
        : dv === 0
          ? "판별식이 $0$이어서 $t$가 중근을 갖는데도 실근이 네 개라고 보았다."
          : mv < 0
            ? "$t$의 두 근의 곱이 음수여서 양수인 근이 하나뿐인데도 실근이 네 개라고 보았다."
            : "판별식이 음수인데도 두 근의 합과 곱의 부호만 보았다.";
      const claims: Claim[] = [
        ["", t1, "", why1],
        [
          "",
          t2,
          "",
          t2 ? `$t=0$이 근이 되는 $k=${c}$에서 다른 근이 양수인 것을 따지지 않았다.` : `$t=0$이 근이 되는 $k=${c}$에서 다른 근이 음수여서 실근이 $x=0$ 하나뿐인 것을 따지지 않았다.`,
        ],
        [
          "",
          t3,
          "",
          t3 ? `양수인 중근을 갖는 경우를 빠뜨려 최댓값을 $${c - 1}$로 보았다.` : "양수인 중근을 갖는 경우를 빠뜨렸다.",
        ],
      ];
      const { answer, wrong } = judged(claims, place);
      const tEq = eqT(P.num(1), B, C).replace(/x/g, "t");
      return {
        branch: t2 ? "세 실근을 갖는 k가 있음" : "세 실근을 갖는 k가 없음",
        slots: [quartT(B, C), K1, V],
        answer,
        steps: [
          `$x^2=t$로 놓으면 $${tEq}=0$이다. $t$의 양수인 근 하나에서 실근이 두 개, $t=0$에서 실근 $x=0$ 하나가 나오고, $t$의 음수인 근에서는 실근이 없다. $t$의 두 근을 ${AB}라 하면 $${SUM}=${v.S.tex}$, $${PROD}=${v.M.tex}$, $${v.d.name}=${v.d.chain}$이다.`,
          `ㄱ. $k=${K1}$이면 $${v.d.name}=${dv}$, $${SUM}=${sv}$, $${PROD}=${mv}$이다. ${
            t1
              ? "$t$가 서로 다른 두 양수인 근을 가지므로 서로 다른 실근이 네 개이다. ㄱ은 옳다."
              : dv === 0
                ? "$t$가 양수인 중근을 가지므로 서로 다른 실근은 두 개이다. ㄱ은 옳지 않다."
                : mv < 0
                  ? "$t$의 양수인 근이 하나뿐이므로 서로 다른 실근은 두 개이다. ㄱ은 옳지 않다."
                  : "$t$가 실근을 갖지 않으므로 $x$도 실근이 없다. ㄱ은 옳지 않다."
          }`,
          `ㄴ. 서로 다른 실근이 세 개이려면 $t$의 한 근이 $0$이고 다른 근이 양수여야 한다. $${PROD}=0$에서 $k=${c}$이고, 이때 다른 근은 $${SUM}=${2 * (c - a)}$이다. ${
            t2 ? "양수이므로 실근은 세 개이다. ㄴ은 옳다." : "음수이므로 실근은 $x=0$ 하나뿐이다. ㄴ은 옳지 않다."
          }`,
          `ㄷ. 서로 다른 실근이 두 개이려면 $t$의 두 근의 부호가 서로 다르거나 $t$가 양수인 중근을 가져야 한다. $${PROD}<0$에서 $k<${c}$이다. $${v.d.name}=0$, 곧 $${factorK(v.d.poly)}=0$에서 $k=${dz[0]}$ 또는 $k=${dz[1]}$이고, 중근은 $t=${v.S.over(2).tex}$이므로 ${dz
            .map((k) => `$k=${k}$이면 $t=${k - a}$`)
            .join(", ")}이다. 양수인 중근을 갖는 것은 ${good.map((k) => `$k=${k}$`).join(", ")}일 때이고, $k<${c}$인 정수의 최댓값 $${c - 1}$과 견주면 정수 $k$의 최댓값은 $${top}$이다. ${t3 ? "ㄷ은 옳다." : `최댓값은 $${V}$가 아니므로 ㄷ은 옳지 않다.`}`,
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([f, K1, V]) {
      const g = asT(`${f}=0`);
      const [A, B, C] = tri(g);
      const k1 = Qn(Number(K1));
      const one = xCount(rootSigns([atK(A, k1), atK(B, k1), atK(C, k1)])) === 4;
      const two = kSigns(g, (r) => xCount(r) === 3, true).length > 0;
      const ps = kSigns(g, (r) => xCount(r) === 2, true);
      const last = ps[ps.length - 1];
      need(!!last.hi, "위로 끝없는 범위입니다.");
      const top = last.lo && last.lo.eq(last.hi!) ? qNum(last.lo) : intBelow({ v: last.hi!, inc: last.hiIn });
      const three = top === Number(V);
      const chosen = [one, two, three];
      const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
      const pick = sets.find((s) => [0, 1, 2].every((i) => s.includes(i) === chosen[i]));
      need(!!pick, "옳은 것이 없습니다.");
      const D = minus(times(B, B), scale(times(A, C), 4));
      return res(pick!.map((i) => "ㄱㄴㄷ"[i]).join(", "), [
        ...zerosOf(D).exact.map(rat),
        ...zerosOf(C).exact.map(rat),
        eq(SUM, scale(B, -1)),
        eq("\\dfrac{D}{4}", atK(D, k1).div(Qn(4))),
      ]);
    },
  }),
  spec({
    key: "negative-root-count-sum-value",
    format: "단답형",
    difficulty: "심화상",
    title: "k마다 음수인 실근의 개수를 구해 더한 값",
    ability: "problem_solving",
    plan: "두 근의 곱이 음수 · 0 · 양수인 k로 나누고, 곱이 양수인 k에서는 판별식과 두 근의 합으로 음수인 근의 개수를 정해 더한다.",
    why: "곱의 부호만으로 개수가 정해지는 k와, 판별식이 음수 · 0 · 양수인지와 합의 부호까지 보아야 하는 k를 갈라야 하고, 중근과 한 근이 0인 경우의 개수를 따로 세어야 한다.",
    concepts: [1, 2],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt:
      "정수 $k$에 대하여 $x$에 대한 이차방정식 $@=0$의 서로 다른 실근 가운데 음수인 것의 개수를 $N(k)$라 할 때, $N(@)+N(@)+\\cdots+N(@)$의 값을 구하시오.",
    args: [
      // 검토(2026-12-24): 합이 음수이고 실근이 없는 k 가 범위에 드는 문항으로 바꾸었다(판별식을 빼면 합이 달라진다).
      // 공개 전 재검토(2026-12-24): 다섯 문항 모두 곱이 양수이고 실근이 있는 k 에서 합이 늘 음수라 합의 부호를 안 봐도 같았다.
      // 두 근이 모두 양수인 k 가 범위에 드는 수로 다섯을 다시 골랐다.
      // 합의 부호를 거꾸로 읽거나 곱이 음수인 k 를 합의 부호로 읽어도 값이 달라지도록 했다.
      [[-3, 1, -5], 3, 8, 3, 0, 10],
      [[-3, 1, -4], 1, 8, 3, -3, 9],
      [[-2, 1, -4], 2, 8, 1, -2, 9],
      [[3, 1, -6], 1, 8, 2, -1, 11],
      [[2, 1, -6], 1, 8, 1, -2, 10],
    ] as [B: Co, p: number, q: number, m: number, lo: number, hi: number][],
    make(B0: Co, p: number, q: number, m: number, lo: number, hi: number) {
      const B = coP(B0);
      const C = P.v("k").minus(p).times(P.v("k").minus(q)).times(m);
      const v = vieta(1, B, C);
      const at = (f: P, k: number) => f.put("k", k).n;
      const ks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      const count = (k: number): number => {
        const [s, mm, dd] = [at(v.S, k), at(v.M, k), at(v.d.poly, k)];
        if (mm < 0) return 1;
        if (mm === 0) return s < 0 ? 1 : 0;
        if (dd < 0) return 0;
        if (dd === 0) return s < 0 ? 1 : 0;
        return s < 0 ? 2 : 0;
      };
      const Ns = ks.map(count);
      const total = Ns.reduce((x, y) => x + y, 0);
      const neg = ks.filter((k) => at(v.M, k) < 0);
      const zero = ks.filter((k) => at(v.M, k) === 0);
      const rest = ks.filter((k) => at(v.M, k) > 0);
      need(neg.length >= 2 && zero.length === 2 && rest.length >= 2 && rest.length <= 5, "경우가 고루 있어야 합니다.");
      need(rest.some((k) => count(k) === 2) && rest.some((k) => count(k) === 0), "곱이 양수인 쪽에 두 개와 없음이 함께 있어야 합니다.");
      need(new Set(zero.map(count)).size === 2, "곱이 0 인 두 k 의 개수가 달라야 합니다.");
      need(zero.every((k) => at(v.S, k) !== 0), "곱이 0 인 k 에서 0 이 중근이면 안 됩니다.");
      // 검토(2026-12-24): 곱이 양수인 k 에서 판별식을 보지 않고 합의 부호로만 세면 답이 달라야 한다(합이 음수인데 실근이 없는 k 가 범위에 있어야 한다).
      need(rest.some((k) => at(v.d.poly, k) < 0 && at(v.S, k) < 0), "합이 음수이고 실근이 없는 k 가 있어야 합니다.");
      const noD = ks.map((k) => (at(v.M, k) > 0 && at(v.d.poly, k) < 0 ? (at(v.S, k) < 0 ? 2 : 0) : count(k))).reduce((x, y) => x + y, 0);
      need(noD !== total, "판별식을 빼고 센 값이 같습니다.");
      // 공개 전 재검토(2026-12-24): 곱이 양수이고 실근이 있는 k 에서 합의 부호를 보지 않고 음수인 근으로 센 풀이도 값이 달라야 한다
      // (두 근이 모두 양수이거나 양수인 중근을 갖는 k 가 범위에 있어야 한다).
      const noS = ks.map((k) => (at(v.M, k) > 0 && at(v.d.poly, k) >= 0 ? (at(v.d.poly, k) === 0 ? 1 : 2) : count(k))).reduce((x, y) => x + y, 0);
      need(noS !== total, "합의 부호를 빼고 센 값이 같습니다.");
      // 합의 부호를 거꾸로 읽은 풀이 · 곱이 음수인 k 를 합의 부호로 읽은 풀이도 값이 달라야 하고,
      // 양수인 중근을 갖는 k 가 있으면 중근을 «실근 없음»으로 읽어도 같으므로 두지 않는다.
      const flipS = ks
        .map((k) => {
          const [s, mm, dd] = [at(v.S, k), at(v.M, k), at(v.d.poly, k)];
          if (mm === 0) return s > 0 ? 1 : 0;
          if (mm > 0 && dd >= 0) return s > 0 ? (dd === 0 ? 1 : 2) : 0;
          return count(k);
        })
        .reduce((x, y) => x + y, 0);
      need(flipS !== total, "합의 부호를 거꾸로 읽어도 값이 같습니다.");
      const noP = ks.map((k) => (at(v.M, k) < 0 && at(v.S, k) !== 0 ? (at(v.S, k) < 0 ? 2 : 0) : count(k))).reduce((x, y) => x + y, 0);
      need(noP !== total, "곱을 보지 않고 합의 부호로 읽어도 값이 같습니다.");
      need(!ks.some((k) => at(v.d.poly, k) === 0 && at(v.S, k) > 0), "양수인 중근을 갖는 k 가 범위에 있습니다.");
      const Mneg = lineK(v.M, "<", PROD);
      const restT = rest
        .map((k) => {
          const [dd, s] = [at(v.d.poly, k), at(v.S, k)];
          const why = dd < 0 ? "실근이 없다" : dd === 0 ? (s < 0 ? "음수인 중근을 갖는다" : "양수인 중근을 갖는다") : s < 0 ? "두 근이 모두 음수이다" : "두 근이 모두 양수이다";
          return `$k=${k}$이면 $${v.d.name}=${dd}$, $${SUM}=${s}$이므로 ${why}`;
        })
        .join(". ");
      return {
        // 공개 전 재검토(2026-12-24) 뒤 다섯 문항이 모두 곱이 양수인 k 를 양쪽에 두어, 두 근이 모두 양수인 k 의 자리로 가른다.
        branch: rest.some((k) => at(v.d.poly, k) > 0 && at(v.S, k) > 0 && k > neg[0]) ? "두 근이 모두 양수인 k가 위쪽" : "두 근이 모두 양수인 k가 아래쪽",
        slots: [v.text, lo, lo + 1, hi],
        answer: `$${total}$`,
        steps: [
          `두 근을 ${AB}라 하면 근과 계수의 관계에 따라 $${SUM}=${v.S.tex}$, $${PROD}=${v.M.tex}$이고, 판별식은 $${v.d.name}=${v.d.chain}$이다.`,
          `$${PROD}<0$이면 두 근의 부호가 서로 다르므로 음수인 근은 하나이다. ${Mneg.text}이므로 $k=${lo}$부터 $k=${hi}$까지의 정수 가운데 ${listT(neg)}에서 $N(k)=1$이다.`,
          `$${PROD}=0$이면 한 근이 $0$이고 다른 근은 $${SUM}$이다. ${zero
            .map((k) => `$k=${k}$이면 다른 근이 $${at(v.S, k)}$이므로 $N(${k})=${count(k)}$`)
            .join(", ")}이다.`,
          `$${PROD}>0$이면 두 근의 부호가 같으므로 판별식과 두 근의 합을 함께 본다. ${restT}. 곧 ${rest.map((k) => `$N(${k})=${count(k)}$`).join(", ")}이다.`,
          `따라서 $N(${lo})+N(${lo + 1})+\\cdots+N(${hi})$의 값은 $N(k)$가 $0$이 아닌 것만 더한 $${Ns.filter((v) => v > 0).join("+")}=${total}$이다.`,
        ],
      };
    },
    check([f, lo, next, hi]) {
      need(Number(next) === Number(lo) + 1, "더하는 차례가 이어지지 않습니다.");
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      let total = 0;
      for (let k = Number(lo); k <= Number(hi); k++) {
        const q = Qn(k);
        total += signsOf(rootSigns([atK(A, q), atK(B, q), atK(C, q)])).filter((s) => s < 0).length;
      }
      return res(n(total), [eq("k", Number(lo)), eq("k", Number(hi)), ...zerosOf(C).exact.map(rat), eq(SUM, scale(B, -1)), eq(PROD, C)]);
    },
  }),
  spec({
    key: "only-one-equation-both-positive-integer-count",
    format: "단답형",
    difficulty: "심화상",
    title: "양수인 두 근을 갖는 것과 부호가 다르고 양수인 근이 더 큰 두 근을 갖는 것 가운데 하나만 성립할 정수 k의 값의 합",
    ability: "problem_solving",
    plan: "앞의 방정식은 판별식 · 합 · 곱의 세 조건으로 «두 근이 모두 양수일» 범위를, 뒤의 방정식은 판별식 없이 곱과 합의 두 조건으로 «부호가 서로 다르고 양수인 근의 절댓값이 더 클» 범위를 구한 뒤, 한쪽에만 드는 정수를 모두 더한다.",
    why: "두 방정식에 필요한 조건이 다르다는 것을 가려 앞에는 판별식을 넣고 뒤에는 넣지 않아야 하고, «하나만»이므로 두 범위의 합에서 공통부분을 빼야 하며, 앞의 범위의 끝의 등호를 판별식과 곱의 조건으로 갈라야 더하는 정수가 바르게 정해진다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    // 검토(2026-12-24): 개수를 물으면 판별식의 등호 · 곱의 등호를 틀린 풀이가 같은 개수를 냈다. 정수의 합을 묻는다.
    // 공개 전 재검토(2026-12-24): 두 방정식에 같은 조건(양수인 두 근)을 묻던 판은 심화중의 «적어도 하나»(101~105)와 판단이 같았다.
    // 뒤 방정식에 «부호가 서로 다른 두 근»을 물어, 두 방정식에 쓰는 조건이 다른 판단을 더했다.
    prompt: `$x$에 대한 이차방정식 $@=0$이 양수인 두 근을 갖는 것과, $x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고 양수인 근의 절댓값이 음수인 근의 절댓값보다 큰 것 가운데 하나만 성립하도록 하는 모든 정수 $k$의 값의 합을 구하시오. ${DOUBLE}`,
    args: [
      // 앞 방정식은 k 를 옮겨도 서로 다르고(t, c, w-b), 뒤 방정식도 그렇다(m, p+b2, q+b2).
      [[-2, 1, 4], [-1, 1, -8], [-2, 1, -2], 1, 1, 9],
      [[-2, 1, -3], [-1, 1, -9], [-2, 1, -1], 1, -1, 6],
      [[-2, 1, 3], [-2, 1, -9], [-2, 1, -4], 1, 2, 10],
      [[-2, 1, -2], [-3, 1, -8], [-2, 1, -3], 1, -1, 6],
      [[-4, 1, 3], [-2, 1, -7], [-2, 1, -5], 1, 0, 8],
    ] as [B1: Co, C1: Co, B2: Co, m: number, p: number, q: number][],
    make(B1: Co, C1: Co, B2: Co, m: number, p: number, q: number) {
      need(m > 0 && p < q, "m>0, p<q 로 둡니다.");
      const a = (() => {
        const v = vieta(1, coP(B1), coP(C1));
        const D = lineK(v.d.poly, ">=", v.d.name);
        const S = lineK(v.S, ">", SUM);
        const M = lineK(v.M, ">", PROD);
        const set = andAll(D.set, S.set, M.set);
        need(bounded(set) && set.length >= 1, "범위가 끝없습니다.");
        need(!sameSet(and(S.set, M.set), set), "판별식이 범위를 좁혀야 합니다.");
        // 판별식의 등호를 뺀 · 판별식을 뺀 · 합을 뺀 · 곱을 뺀 · 곱에 등호를 넣은 범위
        const loose = [
          andAll(solveK(v.d.poly, ">"), S.set, M.set),
          and(S.set, M.set),
          and(D.set, M.set),
          and(D.set, S.set),
          andAll(D.set, S.set, solveK(v.M, ">=")),
        ];
        return { v, D, S, M, set, loose };
      })();
      // 뒤의 방정식: 두 근의 곱이 음수이면 판별식은 저절로 양수이다.
      const v2 = vieta(1, coP(B2), P.v("k").minus(p).times(P.v("k").minus(q)).times(m));
      const M2 = lineK(v2.M, "<", "\\gamma\\delta");
      const S2 = lineK(v2.S, ">", "\\gamma+\\delta");
      const b = { v: v2, set: and(M2.set, S2.set) };
      need(b.set.length === 1, "뒤의 범위가 한 구간이어야 합니다.");
      need(!sameSet(M2.set, b.set) && !sameSet(S2.set, b.set), "뒤 방정식의 합과 곱이 모두 범위를 좁혀야 합니다.");
      const both = and(a.set, b.set);
      const ia = intsIn(a.set);
      const ib = intsIn(b.set);
      const ic = intsIn(both);
      need(ic.length >= 1 && ic.length < Math.min(ia.length, ib.length), "두 범위가 겹치고 어느 한쪽이 다른 쪽을 품지 않아야 합니다.");
      const onlyOf = (x: KSet, y: KSet) => or(minusSet(x, y), minusSet(y, x));
      const only = onlyOf(a.set, b.set);
      const ks = intsIn(only);
      need(ks.length >= 3, "더하는 정수가 너무 적습니다.");
      const total = ks.reduce((x, y) => x + y, 0);
      const sumOf = (x: KSet) => (bounded(x) ? intsIn(x).reduce((s, y) => s + y, 0) : NaN);
      // 앞 방정식의 조건을 틀린 풀이 · 뒤 방정식의 곱에 등호를 넣은 풀이 · 두 범위를 합치기만 한 풀이 · 공통부분만 센 풀이가
      // 모두 다른 합을 내야 한다.
      a.loose.forEach((x, i) => need(sumOf(onlyOf(x, b.set)) !== total, `조건 ${i + 1}을 바꾼 풀이가 같은 합을 냅니다.`));
      need(sumOf(onlyOf(a.set, and(solveK(v2.M, "<="), S2.set))) !== total, "뒤 방정식의 곱에 등호를 넣어도 합이 같습니다.");
      need(sumOf(onlyOf(a.set, M2.set)) !== total, "뒤 방정식의 합의 조건을 빼도 합이 같습니다.");
      need(sumOf(onlyOf(a.set, and(M2.set, solveK(v2.S, "<")))) !== total, "뒤 방정식의 합의 부호를 거꾸로 해도 합이 같습니다.");
      need(sumOf(or(a.set, b.set)) !== total, "공통부분을 빼지 않아도 합이 같습니다.");
      need(sumOf(both) !== total, "공통부분만 세어도 합이 같습니다.");
      return {
        branch: a.set[0][0] < b.set[0][0] ? "앞의 범위가 왼쪽에서 시작" : "앞의 범위가 오른쪽에서 시작",
        slots: [a.v.text, b.v.text],
        answer: `$${total}$`,
        steps: [
          "앞의 방정식의 두 근이 모두 양수이려면 판별식 $D\\ge 0$이고 두 근의 합과 곱이 모두 양수여야 한다. 뒤의 방정식의 두 근의 부호가 서로 다르고 양수인 근의 절댓값이 더 크려면 두 근의 곱이 음수이고 두 근의 합이 양수여야 하며, 곱이 음수이면 판별식은 저절로 양수이므로 판별식은 따지지 않는다.",
          `이차방정식 $${a.v.text}=0$의 두 근을 ${AB}라 하면 ${a.D.text}이고, ${a.S.text}, ${a.M.text}이므로 ${setT(a.set)}이다.`,
          `이차방정식 $${b.v.text}=0$의 두 근을 $\\gamma$, $\\delta$라 하면 근과 계수의 관계에 따라 ${M2.text}이고, ${S2.text}이므로 ${setT(b.set)}이다.`,
          `두 범위에 함께 드는 ${setT(both)}의 정수 ${listT(ic)}에서는 두 가지가 모두 성립하므로 뺀다. 한 범위에만 드는 정수는 ${intList(ks)}이다.`,
          `따라서 구하는 합은 $${ks.filter((k) => k !== 0).join("+").replace(/\+-/g, "-")}=${total}$이다.`,
        ],
      };
    },
    check([f1, f2]) {
      const [g1, g2] = [readEq(`${f1}=0`), readEq(`${f2}=0`)];
      const [t1, t2] = [tri(g1), tri(g2)];
      const at = (t: ReturnType<typeof tri>, v: ReturnType<typeof Qn>) => rootSigns([atK(t[0], v), atK(t[1], v), atK(t[2], v)]);
      const events = [t1, t2].flatMap(([A, B, C]) => [A, B, C, minus(times(scale(A, 4), C), times(B, B))]);
      const opposite = (r: RootSigns) => {
        const t = twoSigns(r);
        return !!t && t[0] * t[1] < 0;
      };
      // 두 근의 부호가 다르고 양수인 근의 절댓값이 더 크다: 두 근의 합 -B/A 가 양수
      const posWins = (v: ReturnType<typeof Qn>) => opposite(at(t2, v)) && qNum(atK(t2[1], v)) / qNum(atK(t2[0], v)) < 0;
      const ps = region((v) => bothOf(1)(at(t1, v)) !== posWins(v), events);
      return res(n(integersIn(ps).reduce((s: number, k: number) => s + k, 0)), [
        ...zeroRows(g1).flat(),
        ...zerosOf(t2[2]).exact.map(rat),
        ...zerosOf(t2[1]).exact.map(rat),
        eq(SUM, scale(t1[1], -1)),
        eq(PROD, t1[2]),
        eq("\\gamma+\\delta", scale(t2[1], -1)),
        eq("\\gamma\\delta", t2[2]),
      ]);
    },
  }),
  spec({
    key: "root-sqrt-sum-both-positive-value-written",
    format: "서술형",
    difficulty: "심화상",
    title: "두 양수인 근의 제곱근의 합이 주어진 이차방정식의 k",
    ability: "reasoning",
    plan: "제곱근의 합을 제곱해 두 근의 합과 곱의 식으로 바꾸고, 다시 제곱하기 전의 부호 조건과 두 근이 모두 양수일 조건으로 후보를 거른다.",
    why: "제곱을 두 번 하므로 √(αβ)≥0이어야 한다는 조건이 숨고, 그 조건이나 판별식을 어기는 후보가 생긴다. 두 후보를 까닭과 함께 가려야 한다.",
    concepts: [2],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: `$x$에 대한 이차방정식 $@=0$의 두 근 $\\alpha$, $\\beta$가 모두 양수이고 $\\sqrt{\\alpha}+\\sqrt{\\beta}=@$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    args: [
      [0, 2, 1, 4],
      [0, 6, -9, 4],
      [-8, -8, 3, 6],
      [-3, -9, 4, 6],
      [-5, 3, 5, 6],
    ] as [a: number, c: number, m: number, w: number][],
    make(a: number, c: number, m: number, w: number) {
      // x^2-2(k-a)x+m(k-c)=0: α+β=2(k-a), αβ=m(k-c). (√α+√β)^2=α+β+2√(αβ)=w^2
      need(m !== 0 && w > 0, "모양이 맞지 않습니다.");
      const B = P.v("k").minus(a).times(-2);
      const C = P.v("k").minus(c).times(m);
      const v = vieta(1, B, C);
      const W = w * w;
      const R = v.S.times(-1).plus(W); // w^2-(α+β)
      const poly = v.M.times(4).minus(R.times(R));
      const rs = [...new Set(kroots(poly))].sort((x, y) => x - y);
      need(rs.length === 2 && rs.every(Number.isInteger), "후보가 정수 둘이어야 합니다.");
      const at = (f: P, k: number) => f.put("k", k).n;
      const ok = (k: number) => at(R, k) >= 0 && at(v.d.poly, k) >= 0 && at(v.S, k) > 0 && at(v.M, k) > 0;
      const good = rs.filter(ok);
      need(good.length === 1, "한 후보만 남아야 합니다.");
      const r = good[0];
      const bad = rs.find((k) => k !== r)!;
      const byR = at(R, bad) < 0;
      need(byR || at(v.d.poly, bad) < 0, "버리는 까닭이 제곱 조건이나 판별식이어야 합니다.");
      need(at(v.S, bad) > 0 && at(v.M, bad) > 0, "버리는 후보에서도 합과 곱은 양수여야 합니다.");
      const Rset = solveK(R, ">=");
      const ineq = setT(Rset);
      // 기준 2 의 흔한 오류(우변을 제곱하지 않음)가 답을 내면 안 된다.
      need(at(v.M, r) * 4 !== at(R, r), "우변을 제곱하지 않은 풀이가 답을 냅니다.");
      return {
        branch: byR ? "제곱 전 부호로 버림" : "판별식으로 버림",
        slots: [v.text, w],
        answer: `$k=${r}$`,
        steps: [
          `두 근이 모두 양수이므로 판별식 $D\\ge 0$이고 두 근의 합과 곱이 모두 양수여야 한다.`,
          [
            `$\\alpha>0$, $\\beta>0$이므로 $\\sqrt{\\alpha}\\sqrt{\\beta}=\\sqrt{${PROD}}$이다. $\\sqrt{\\alpha}+\\sqrt{\\beta}=${w}$의 양변을 제곱하면 $${SUM}+2\\sqrt{${PROD}}=${W}$이다. 근과 계수의 관계에 따라 $${SUM}=${v.S.tex}$, $${PROD}=${v.M.tex}$이므로 $2\\sqrt{${PROD}}=${R.tex}$이다.`,
            "양변을 제곱했으나 $\\sqrt{\\alpha}\\sqrt{\\beta}$를 두 근의 곱으로 나타내지 못했다.",
            "$\\sqrt{\\alpha}=p$, $\\sqrt{\\beta}=q$로 놓고 $p+q$와 $pq$로 나타내어도 같은 식을 얻는다.",
            `$(\\sqrt{\\alpha}+\\sqrt{\\beta})^2$을 $${SUM}$로 계산했다.`,
          ],
          [
            `$2\\sqrt{${PROD}}\\ge 0$이므로 $${R.tex}\\ge 0$, 곧 ${ineq}이어야 한다. 이 조건 아래에서 다시 제곱하면 $4(${v.M.tex})=(${R.tex})^2$, 곧 $${factorK(poly)}=0$에서 $k=${rs[0]}$ 또는 $k=${rs[1]}$이다.`,
            "다시 제곱해 후보를 구했으나 제곱하기 전의 식이 $0$ 이상이어야 한다는 조건을 쓰지 않았다.",
            // 공개 전 재검토(2026-12-24): 버리는 후보가 실근을 갖지 않으면 √α+√β 를 구해 견줄 수 없다.
            byR
              ? "다시 제곱해 얻은 후보마다 부호 조건 대신 $\\sqrt{\\alpha}+\\sqrt{\\beta}$를 직접 구해 견주어도 된다."
              : `다시 제곱해 얻은 후보마다 방정식을 직접 풀어 두 근이 양수인 실수인지, $\\sqrt{\\alpha}+\\sqrt{\\beta}=${w}$인지 확인해도 된다.`,
            `$2\\sqrt{${PROD}}=${R.tex}$의 좌변만 제곱하고 우변을 제곱하지 않아 $4(${v.M.tex})=${R.tex}$로 놓았다.`,
          ],
          [
            `$k=${r}$이면 $${v.d.name}=${at(v.d.poly, r)}$, $${SUM}=${at(v.S, r)}$, $${PROD}=${at(v.M, r)}$이고 $${R.tex}=${at(R, r)}$이므로 조건에 맞는다. $k=${bad}$이면 ${
              byR
                ? `$${SUM}=${at(v.S, bad)}$, $${PROD}=${at(v.M, bad)}$이지만 $${R.tex}=${at(R, bad)}<0$이어서 제곱하기 전의 식이 성립하지 않으므로 버린다.`
                : `$${R.tex}=${at(R, bad)}$이지만 $${v.d.name}=${at(v.d.poly, bad)}<0$이어서 실근을 갖지 않으므로 버린다.`
            }`,
            "두 후보 가운데 하나를 버렸으나 그 까닭을 밝히지 않았다.",
            `$k=${bad}$일 때의 방정식을 직접 풀어 조건에 맞지 않음을 보여도 된다.`,
            byR ? "제곱하기 전의 부호 조건을 따지지 않아 두 값을 모두 답으로 적었다." : "판별식을 따지지 않아 두 값을 모두 답으로 적었다.",
          ],
          // 검토(2026-12-24): «따라서 k=r» 은 정답 기준과 같아 따로 기준을 두지 않는다.
          `따라서 $k=${r}$이다.`,
        ],
      };
    },
    check([f, w]) {
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      const W = Number(w);
      // 후보: (α+β+2√(αβ)) = W^2 를 제곱근 없이 4C = (W^2+B)^2 로 바꾼 식의 근. 거르기는 두 근을 직접 구해 √의 합을 잰다.
      const S = scale(B, -1);
      const poly = minus(scale(C, 4), times(minus(scale(A, W * W), S), minus(scale(A, W * W), S)));
      const ks = zerosOf(poly).exact.filter((k) => {
        const [a, b, c] = [qNum(atK(A, k)), qNum(atK(B, k)), qNum(atK(C, k))];
        const d = b * b - 4 * a * c;
        if (d < 0) return false;
        const x1 = (-b - Math.sqrt(d)) / (2 * a);
        const x2 = (-b + Math.sqrt(d)) / (2 * a);
        return x1 > 0 && x2 > 0 && Math.abs(Math.sqrt(x1) + Math.sqrt(x2) - W) < 1e-9;
      });
      need(ks.length === 1, "하나로 정해지지 않습니다.");
      const D = minus(times(B, B), scale(times(A, C), 4));
      return res(
        `$k=${qTex(ks[0])}$`,
        [eq(SUM, S), eq(PROD, C), rat(Qn(W * W))],
        zerosOf(poly).exact.map(rat),
        [rat(ks[0]), eq("\\dfrac{D}{4}", atK(D, ks[0]).div(Qn(4)))],
      );
    },
  }),
  spec({
    key: "quartic-four-roots-product-value-written",
    format: "서술형",
    // 검토(2026-12-24): 후보 둘을 곱의 식으로 구해 하나를 합의 부호로 버리는 판단이 심화상의 다른 유형보다 적어 심화중으로 옮겼다
    // (심화중 서술형의 |x| 치환 유형을 심화상으로 올려 칸마다 두 유형을 지킨다).
    difficulty: "심화중",
    title: "서로 다른 네 실근의 곱이 주어진 사차방정식의 k",
    ability: "reasoning",
    plan: "x^2=t로 놓아 네 실근의 곱을 t의 두 근의 곱으로 바꾸어 후보를 구하고, t가 서로 다른 두 양수인 근을 가질 조건으로 거른다.",
    why: "네 실근 ±√t₁, ±√t₂의 곱이 t의 두 근의 곱과 같다는 것을 보여야 하고, 곱의 조건만으로 구한 후보 가운데 판별식이나 두 근의 합의 조건을 어기는 것을 버려야 한다.",
    concepts: [1, 2],
    pre: [QUARTIC, QUARTIC_COUNT, DISC, VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 사차방정식 $@=0$이 서로 다른 네 실근을 갖고 네 실근의 곱이 $@$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    args: [
      // 검토(2026-12-24): 버리는 후보가 판별식으로 떨어지던 셋을 합의 부호로 떨어지는 문항으로 바꾸었다.
      [-1, -4, 4, 7, -1],
      [2, -1, 6, 6, 1],
      [0, -5, 3, 8, 1],
      [1, -3, 6, 9, -1],
      [1, -1, 3, 3, -1],
    ] as [a: number, p: number, q: number, m: number, sg: number][],
    make(a: number, p: number, q: number, m: number, sg: number) {
      // x^4-2sg(k-a)x^2+(k-p)(k-q)+m=0: t 의 두 근의 합 2sg(k-a), 곱 (k-p)(k-q)+m.
      // sg=1 이면 남는 후보가 큰 쪽, sg=-1 이면 작은 쪽이다(합과 판별식이 k 에 대해 같은 쪽으로 움직인다).
      need(m > 0 && p !== q && Math.abs(sg) === 1, "모양이 맞지 않습니다.");
      const B = P.v("k").minus(a).times(-2 * sg);
      const C = P.v("k").minus(p).times(P.v("k").minus(q)).plus(m);
      const v = vieta(1, B, C);
      const at = (f: P, k: number) => f.put("k", k).n;
      const ok = (k: number) => at(v.d.poly, k) > 0 && at(v.S, k) > 0 && at(v.M, k) > 0;
      const rs = [p, q].sort((x, y) => x - y);
      const good = rs.filter(ok);
      need(good.length === 1, "한 후보만 남아야 합니다.");
      const r = good[0];
      const bad = rs.find((k) => k !== r)!;
      const byS = at(v.S, bad) <= 0;
      // 검토(2026-12-24): 판별식으로 버리는 후보면 «판별식의 조건만 세운» 풀이가 답을 맞힌다. 버리는 후보는 합의 부호로만 떨어져야 한다.
      need(byS && at(v.d.poly, bad) > 0, "버리는 후보는 판별식은 양수이고 두 근의 합으로 떨어져야 합니다.");
      const tEq = eqT(P.num(1), B, C).replace(/x/g, "t");
      const poly = C.minus(m);
      return {
        branch: r === rs[1] ? "큰 후보가 남음" : "작은 후보가 남음",
        slots: [quartT(B, C), m],
        answer: `$k=${r}$`,
        steps: [
          [
            `$x^2=t$로 놓으면 $${tEq}=0$이다. 서로 다른 네 실근을 가지려면 $t$가 서로 다른 두 양수인 근을 가져야 하므로, $t$의 두 근을 ${AB}라 할 때 $${v.d.name}>0$, $${SUM}>0$, $${PROD}>0$이어야 한다. 근과 계수의 관계에 따라 $${SUM}=${v.S.tex}$, $${PROD}=${v.M.tex}$이다.`,
            "치환했으나 서로 다른 네 실근이 될 조건을 $t$의 근으로 옮기지 못했다.",
            "$t$의 두 양수인 근에서 실근이 두 개씩 나온다는 것을 그래프로 설명해도 된다.",
            "$t$가 실근을 갖기만 하면 된다고 보아 판별식의 조건만 세웠다.",
          ],
          [
            `네 실근은 $\\pm\\sqrt{\\alpha}$, $\\pm\\sqrt{\\beta}$이므로 네 실근의 곱은 $(\\sqrt{\\alpha})(-\\sqrt{\\alpha})(\\sqrt{\\beta})(-\\sqrt{\\beta})=${PROD}$이다. 곧 $${PROD}=${m}$이다.`,
            "네 실근을 $t$의 근으로 나타냈으나 그 곱을 두 근의 곱으로 바꾸지 못했다.",
            "사차방정식의 네 실근의 곱이 상수항과 같다는 것을 써도 된다.",
            `네 실근의 곱을 $-${PROD}$로 계산했다.`,
          ],
          [
            `$${v.M.tex}=${m}$, 곧 $${factorK(poly)}=0$에서 $k=${rs[0]}$ 또는 $k=${rs[1]}$이다.`,
            "곱의 식을 세웠으나 $k$의 값을 구하지 못했다.",
            "근의 공식으로 $k$의 값을 구해도 된다.",
            `$${v.M.tex}=${m}$에서 우변의 $${m}$을 옮기지 않고 $${v.M.tex}=0$으로 풀었다.`,
          ],
          [
            `$k=${r}$이면 $${v.d.name}=${at(v.d.poly, r)}$, $${SUM}=${at(v.S, r)}$, $${PROD}=${m}$로 모두 양수이므로 조건에 맞는다. $k=${bad}$이면 ${
              byS
                ? `$${SUM}=${at(v.S, bad)}$이어서 $t$의 두 근이 모두 음수이므로 실근이 없어 버린다.`
                : `$${v.d.name}=${at(v.d.poly, bad)}$이어서 $t$가 서로 다른 두 실근을 갖지 않으므로 버린다.`
            }`,
            "두 후보 가운데 하나를 버렸으나 그 까닭을 밝히지 않았다.",
            `$k=${bad}$일 때의 사차방정식을 직접 풀어 서로 다른 네 실근을 갖지 않음을 보여도 된다.`,
            byS ? "두 근의 합의 조건을 따지지 않아 두 값을 모두 답으로 적었다." : "판별식의 조건을 따지지 않아 두 값을 모두 답으로 적었다.",
          ],
          `따라서 $k=${r}$이다.`,
        ],
      };
    },
    check([f, m]) {
      const g = asT(`${f}=0`);
      const [A, B, C] = tri(g);
      const poly = minus(C, scale(A, Number(m)));
      const ks = zerosOf(poly).exact.filter((k) => xCount(rootSigns([atK(A, k), atK(B, k), atK(C, k)])) === 4);
      need(ks.length === 1, "하나로 정해지지 않습니다.");
      const D = minus(times(B, B), scale(times(A, C), 4));
      return res(
        `$k=${qTex(ks[0])}$`,
        [eq(SUM, scale(B, -1)), eq(PROD, C)],
        [rat(Qn(Number(m)))],
        zerosOf(poly).exact.map(rat),
        [eq("\\dfrac{D}{4}", atK(D, ks[0]).div(Qn(4))), rat(ks[0])],
      );
    },
  }),
];
