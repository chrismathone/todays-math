/**
 * 4-22 GA² + GB² + GC² 로 두 변의 길이의 제곱의 합 (심화중 · 단답형 · 그림 없음). 설계 §4(원 #27 — 객관식을 단답형으로:
 * 오답이 모두 정답의 정해진 배수가 되어 보기로 쓸 수 없다).
 *
 * 묶음 «중선의 2:1»: 두 가지를 함께 읽어야 한다 — ① 무게중심은 중선을 2:1 로 내분하므로 GA² = ⁴⁄₉·AM² 이고, 중선 정리로
 * AM² = (2AB² + 2AC² − BC²)/4 이다. 세 중선을 더하면 GA² + GB² + GC² = (AB² + BC² + CA²)/3 ② 두 꼭짓점 B, C 의
 * 좌표로 BC² 를 재어 AB² + AC² = 3k − BC² 를 얻는다. 꼭짓점 A 의 좌표는 몰라도 된다. `drop` 은 무게중심을 중선의 중점으로
 * 본 풀이(GA² = ¼·AM², 합 = 3(AB²+BC²+CA²)/16)의 답이다.
 * 갈래: 변 BC 의 길이가 자연수 / 무리수.
 *
 * 흔한 오류(모두 정답과 다르게 거른다): 3 을 곱하지 않음(k − BC²) · 중선의 길이의 제곱의 합으로 봄(¾ 배) · 중점으로 봄(`drop`).
 *
 * 같은 수: k 와 변 BC 의 길이의 제곱.
 */
import { int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, d2, ft, isSquare, mix, seg, triangles, wr, type Pt } from "./kit";

const KEY = "centroid-squares";
/** B(bx, by), C(cx, cy), 3k = AB² + BC² + CA² 인 k 의 3 배 */
type Args = [bx: number, by: number, cx: number, cy: number, k3: number];

const parts = (...[bx, by, cx, cy, k3]: Args) => {
  const bc2 = (cx - bx) ** 2 + (cy - by) ** 2;
  const k = k3 / 3;
  return { bc2, k, ans: 3 * k - bc2 };
};
function slips(...x: Args): number[] {
  const { bc2, k } = parts(...x);
  return [
    k - bc2, // 3 을 곱하지 않음
    (4 * k) / 3 - bc2, // 중선의 길이의 제곱의 합으로 봄: ΣAM² = k → Σ변² = 4k/3
    (16 * k) / 3 - bc2, // 중점으로 봄: ΣGA² = 3Σ/16 → Σ = 16k/3
  ];
}
function bad(...x: Args): string | false {
  const [bx, by, cx, cy] = x;
  const { bc2, k, ans } = parts(...x);
  return (
    (!Number.isInteger(k) && "k 가 정수가 아니다") ||
    ((bx === cx || by === cy) && "두 점 B, C 의 한 좌표가 같다") ||
    ([bx, by, cx, cy].some((v) => v === 0) && "좌표에 0 이 있다") ||
    (k > 120 && "k 가 크다") ||
    (slips(...x).some((v) => Math.abs(v - ans) < 1e-9) &&
      "흔한 오류가 정답과 같다") ||
    (ans <= bc2 / 2 && "꼭짓점 A 가 없다") ||
    (bc2 > 100 && "변 BC 가 길다")
  );
}
function candidates(): Args[] {
  const out: Args[] = [];
  const seen = new Set<string>();
  for (const [A, B, C] of triangles(6, 1)) {
    const s = d2(A, B) + d2(B, C) + d2(C, A);
    if (s % 3 !== 0) continue;
    const x: Args = [B[0], B[1], C[0], C[1], s];
    const key = x.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(x);
  }
  return out;
}
const keyOf = (...x: Args) => `csq:${x[4]}:${parts(...x).bc2}`;
const branchOf = (...x: Args) =>
  isSquare(parts(...x).bc2)
    ? "변 BC 의 길이가 자연수"
    : "변 BC 의 길이가 무리수";

export const centroidSquares = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화중",
  title: "GA² + GB² + GC² 로 두 변의 길이의 제곱의 합",
  ability: "reasoning",
  plan: "무게중심이 중선을 2:1 로 내분한다는 것과 중선 정리로 GA² + GB² + GC² 를 세 변의 길이의 제곱의 합으로 나타내고, 두 꼭짓점 B, C 의 좌표로 BC² 를 구해 AB² + AC² 를 구한다.",
  why: "세 중선에 중선 정리와 2:1 의 성질을 함께 써야 무게중심까지의 거리의 제곱의 합이 세 변의 길이의 제곱의 합으로 바뀐다. 꼭짓점 A 의 좌표 없이 풀린다는 것을 읽어야 한다.",
  concepts: [2],
  pre: ["h2-01-01-c2"],
  bundle: "중선의 2:1",
  prompt: `두 점 $${P("B")}(@, @)$, $${P("C")}(@, @)$과 점 $${P("A")}$를 꼭짓점으로 하는 삼각형 $${P("ABC")}$의 무게중심을 $${P("G")}$라 하자. $${seg("GA")}^2+${seg("GB")}^2+${seg("GC")}^2=@$일 때, $${seg("AB")}^2+${seg("AC")}^2$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "B, C 는 정수 좌표의 삼각형(꼭짓점의 좌표 절댓값 1 ~ 6, 세 각 25° 이상)에서 고르고, k 는 그 삼각형의 세 변의 길이의 제곱의 합의 ⅓",
    when: "k 는 120 이하의 자연수이다. 흔한 오류 셋이 정답과 다르고, AB² + AC² 가 BC²/2 보다 커서 꼭짓점 A 가 있다.",
    branch: "변 BC 의 길이가 자연수 / 무리수",
    load: "k 120 이하, BC² 100 이하",
    each: () =>
      mix(candidates(), KEY)
        .filter((x) => !bad(...x))
        .slice(0, 3000),
    test: (...x) => bad(...x),
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    // 무게중심을 중선의 중점으로 보면 합이 3(AB²+BC²+CA²)/16 이다.
    drop: (...x) => `$${ft(slips(...x)[2])}$`,
    audit(...x) {
      // 다른 길: 꼭짓점 A 를 실제로 하나 세워(AB = AC 인 점) 무게중심까지의 거리의 제곱을 더한다.
      const [bx, by, cx, cy] = x;
      const { k, ans } = parts(...x);
      const M: Pt = [(bx + cx) / 2, (by + cy) / 2];
      const bc2 = (cx - bx) ** 2 + (cy - by) ** 2;
      const h = Math.sqrt(ans / 2 - bc2 / 4);
      const len = Math.sqrt(bc2);
      const A: Pt = [
        M[0] - ((cy - by) / len) * h,
        M[1] + ((cx - bx) / len) * h,
      ];
      const G: Pt = [(A[0] + bx + cx) / 3, (A[1] + by + cy) / 3];
      const sum = d2(G, A) + d2(G, [bx, by]) + d2(G, [cx, cy]);
      if (Math.abs(sum - k) > 1e-6) return "세운 꼭짓점의 합이 k 가 아니다";
      return false;
    },
  },
  make(...x) {
    const [bx, by, cx, cy] = x;
    const { bc2, k, ans } = parts(...x);
    return {
      branch: branchOf(...x),
      slots: [bx, by, cx, cy, k],
      answer: `$${ans}$`,
      steps: [
        `변 $${seg("BC")}$의 중점을 $${P("M")}$이라 하면 중선 정리에서 $${seg("AM")}^2=\\dfrac{2${seg("AB")}^2+2${seg("AC")}^2-${seg("BC")}^2}{4}$이고, $${seg("GA")}=\\dfrac{2}{3}${seg("AM")}$이므로 $${seg("GA")}^2=\\dfrac{2${seg("AB")}^2+2${seg("AC")}^2-${seg("BC")}^2}{9}$이다.`,
        `$${seg("GB")}^2$, $${seg("GC")}^2$도 같은 꼴이므로 세 식을 더하면 $${seg("GA")}^2+${seg("GB")}^2+${seg("GC")}^2=\\dfrac{${seg("AB")}^2+${seg("BC")}^2+${seg("CA")}^2}{3}$이다.`,
        `$${seg("BC")}^2=(${cx}-${wr(bx)})^2+(${cy}-${wr(by)})^2=${bc2}$이다.`,
        `$${seg("AB")}^2+${seg("AC")}^2+${bc2}=3\\times ${k}=${3 * k}$이므로 $${seg("AB")}^2+${seg("AC")}^2=${ans}$이다.`,
      ],
    };
  },
  check(slots) {
    const [bx, by, cx, cy, k] = slots.map(int);
    need(k > 0, "k 가 양수가 아닙니다.");
    // 다른 길: 꼭짓점 A 를 좌표로 세운다. AB² + AC² = s 인 점은 많지만 그중 변 BC 의 수직이등분선 위의 점을 잡아
    // ΣGA² 가 k 가 되는 s 를 이분법으로 찾고, 그 값이 정수인지 본다(공식을 쓰지 않는다).
    const bc2 = (cx - bx) ** 2 + (cy - by) ** 2;
    const len = Math.sqrt(bc2);
    const sumAt = (s: number) => {
      const h = Math.sqrt(Math.max(0, s / 2 - bc2 / 4));
      const A: Pt = [
        (bx + cx) / 2 - ((cy - by) / len) * h,
        (by + cy) / 2 + ((cx - bx) / len) * h,
      ];
      const G: Pt = [(A[0] + bx + cx) / 3, (A[1] + by + cy) / 3];
      return d2(G, A) + d2(G, [bx, by]) + d2(G, [cx, cy]);
    };
    let [lo, hi] = [bc2 / 2, 4000];
    need(sumAt(hi) > k && sumAt(lo) < k, "꼭짓점 A 가 없습니다.");
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (sumAt(mid) < k) lo = mid;
      else hi = mid;
    }
    const value = Math.round(lo);
    need(Math.abs(value - lo) < 1e-6, "AB² + AC² 가 정수가 아닙니다.");
    return res(`$${value}$`, [n(bc2, 1)], [n(value + bc2, 1)]);
  },
});
