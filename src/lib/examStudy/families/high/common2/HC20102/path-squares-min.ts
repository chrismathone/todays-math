/**
 * 2-7 x축 위의 점 P 와 y축 위의 점 Q 에 대한 AP²+PQ²+QB² 의 최솟값 — 서술 (응용 · 서술형 · 그림 없음). 설계 §2
 * (★ HC10213).
 *
 * 묶음 L «x축과 y축 위의 두 점»의 첫 유형. 판단: P(p, 0) · Q(0, q) 로 놓으면 세 거리의 제곱의 합은 p 만의 이차식과 q 만의
 * 이차식의 합이고, 두 식은 서로 관계없이 각각 꼭짓점에서 가장 작으므로 합도 그때 가장 작다.
 * 막을 오해: PQ² 을 빠뜨림(AP²+QB² 만 최소로) · 완전제곱식에서 2 를 묶지 않아 p=a₁, q=b₂(두 수선의 발)에서 최소라 함.
 * 갈래: 최소가 되는 P 와 Q 의 좌표의 부호가 같음 / 다름(완전제곱식의 부호가 갈린다).
 * 그림은 두지 않는다(좌표가 발문에 다 있다 — 이 차시의 다른 유형과 같다).
 *
 * 같은 수: 축 대칭(좌표의 부호) · y=x 대칭(A(a₁, a₂), B(b₁, b₂) → A(b₂, b₁), B(a₂, a₁)) · 배수를 지운 네 절댓값.
 *
 * 재검토 HC20102a(채점): 기준 2 는 기준 1 의 식에 기댄다 — 기준 1 의 식을 잘못 정리해 최솟값이 틀려도 그 식에서 바르게 이어
 * 구했으면 만점이다(한 번의 실수를 두 번 깎지 않는다).
 */
import { E, eq, int, n, need, res } from "../../check";
import { spec } from "../../spec";
import { P, gcd, pick, quad, seg, square } from "./kit";

const KEY = "path-squares-min";
/** A(a1, a2), B(b1, b2) — 최소가 되는 P(a1/2, 0), Q(0, b2/2) 의 좌표가 정수가 되도록 a1, b2 는 짝수 */
type Args = [a1: number, a2: number, b1: number, b2: number];
const BRANCH = ["P 와 Q 의 좌표의 부호가 같음", "P 와 Q 의 좌표의 부호가 다름"];

function parts(...[a1, a2, b1, b2]: Args) {
  const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
  const p = a1 / 2;
  const q = b2 / 2;
  const m = a2 * a2 + b1 * b1 + (a1 * a1 + b2 * b2) / 2;
  return {
    K,
    p,
    q,
    m,
    // PQ² 을 빠뜨림
    noPQ: a2 * a2 + b1 * b1,
    // 2 를 묶지 않아 p=a1, q=b2 에서 최소라 함
    feet: a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2,
  };
}

function bad(...x: Args): string | false {
  const [a1, a2, b1, b2] = x;
  const c = parts(...x);
  if (a1 % 2 || b2 % 2) return "최소가 되는 점의 좌표가 정수가 아니다";
  if ([a1, a2, b1, b2].includes(0)) return "점이 축 위에 있다";
  if (c.m > 60) return "최솟값이 크다";
  if (x.map(Math.abs).includes(c.m)) return "답이 발문에 있는 수다";
  if ([c.noPQ, c.feet].includes(c.m)) return "틀린 풀이의 값이 정답과 같다";
  if (Math.abs(a1) === Math.abs(b2) && Math.abs(a2) === Math.abs(b1))
    return "두 점이 y=x 에 대칭인 짜임이다";
  return false;
}

function keyOf(...[a1, a2, b1, b2]: Args) {
  const v = [a1, a2, b1, b2].map(Math.abs);
  const g = v.reduce((s, t) => gcd(s, t));
  const one = v.map((t) => t / g);
  const two = [one[3], one[2], one[1], one[0]];
  return `psm:${[one.join(","), two.join(",")].sort()[0]}`;
}

export const pathSquaresMin = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "응용",
  title:
    "x축 위의 점과 y축 위의 점을 지나는 거리의 제곱의 합의 최솟값 — 과정 서술",
  ability: "reasoning",
  plan: "x축 위의 점 P 와 y축 위의 점 Q 의 좌표를 문자 p, q 로 놓아 세 거리의 제곱의 합을 p 만의 이차식과 q 만의 이차식의 합으로 정리하고, 두 식을 각각 완전제곱식으로 고쳐 함께 가장 작아지는 때의 값을 구한다.",
  why: "움직이는 점이 둘이어도 합이 두 문자 각각의 이차식으로 나뉘면, 두 식이 따로 가장 작아질 때 합도 가장 작다는 판단으로 최솟값을 구한다.",
  concepts: [1],
  pre: ["h1-02-13-c2"],
  bundle: "x축과 y축 위의 두 점",
  prompt: `두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("P")}$, $y$축 위의 점 $${P("Q")}$에 대하여 $${seg("AP")}^2+${seg("PQ")}^2+${seg("QB")}^2$의 최솟값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "A(a₁, a₂) · B(b₁, b₂) 의 a₁, b₂ 는 0 이 아닌 짝수 -6 ~ 6, a₂, b₁ 은 0 이 아닌 -5 ~ 5",
    when: "최솟값이 60 이하이고 발문에 없는 수다. PQ² 을 빠뜨린 값 · p=a₁, q=b₂ 에서 잰 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "최솟값 60 이하",
    each: () => {
      const E2 = [-6, -4, -2, 2, 4, 6];
      const R = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
      const out: Args[] = [];
      for (const a1 of E2)
        for (const a2 of R)
          for (const b1 of R)
            for (const b2 of E2) {
              const x: Args = [a1, a2, b1, b2];
              if (!bad(...x)) out.push(x);
            }
      return pick(out, KEY);
    },
    test: (...x) => bad(...x),
    twin: (...x) => [keyOf(...x), `psm-ans:${parts(...x).m}`],
    same: (...x) => [keyOf(...x)],
    count: 8,
    audit: (...x) => {
      const [a1, a2, b1, b2] = x;
      const c = parts(...x);
      // 다른 길: p, q 를 격자로 촘촘히 움직여 가장 작은 값을 잰다
      let lo = Infinity;
      for (let i = -80; i <= 80; i++)
        for (let j = -80; j <= 80; j++) {
          const [p, q] = [i / 10, j / 10];
          lo = Math.min(
            lo,
            (p - a1) ** 2 + a2 * a2 + p * p + q * q + b1 * b1 + (q - b2) ** 2,
          );
        }
      return Math.abs(lo - c.m) < 1e-9 ? false : "격자에서 잰 최솟값이 다르다";
    },
  },
  make(...x) {
    const [a1, a2, b1, b2] = x;
    const c = parts(...x);
    const sum = `${seg("AP")}^2+${seg("PQ")}^2+${seg("QB")}^2`;
    const sq = (v: string, k: number) =>
      `(${v}${k > 0 ? "-" : "+"}${Math.abs(k)})^2`;
    const wide = `${quad("p", 2, -2 * a1, 0)}+${quad("q", 2, -2 * b2, c.K)}`;
    const narrow = `${square("p", 2, c.p, 0)}+${square("q", 2, c.q, c.m)}`;
    return {
      branch: BRANCH[c.p * c.q > 0 ? 0 : 1]!,
      slots: [a1, a2, b1, b2],
      answer: `$${c.m}$`,
      steps: [
        `$x$축 위의 점 $${P("P")}$의 좌표를 $(p, 0)$, $y$축 위의 점 $${P("Q")}$의 좌표를 $(0, q)$라 하고, $${sum}$을 $p$, $q$의 식으로 나타낸다.`,
        [
          `$${seg("AP")}^2=${sq("p", a1)}+${a2 * a2}$, $${seg("PQ")}^2=p^2+q^2$, $${seg("QB")}^2=${b1 * b1}+${sq("q", b2)}$이므로 $${sum}=${wide}$이다.`,
          "세 거리의 제곱을 썼으나 더해 정리하지 않았거나, 정리하면서 계수나 상수항 하나를 틀렸다.",
          "$p$에 관한 항과 $q$에 관한 항을 따로 묶어 정리해도 된다.",
          `$${seg("PQ")}^2$을 빠뜨려 $${seg("AP")}^2+${seg("QB")}^2$만 최소로 하여 $${c.noPQ}$를 답했다.`,
          [],
          { evidence: `$${sum}$을 $p$, $q$의 식으로 정리한 식` },
        ],
        [
          `$${sum}=${narrow}$이다. $p$에 관한 식과 $q$에 관한 식은 서로 관계없이 정해지고, 각각 $p=${c.p}$, $q=${c.q}$일 때 가장 작으므로 합은 이때 최솟값 $${c.m}$을 가진다.`,
          "완전제곱식으로 고쳤으나 최솟값을 틀렸거나, 두 식이 따로 가장 작아질 때 합도 가장 작다는 까닭을 쓰지 않았다. 앞의 식에서 바르게 이어 구했으면 만점이다.",
          "$p$만의 이차식과 $q$만의 이차식의 꼭짓점을 따로 구해 두 최솟값을 더해도 된다.",
          `$2$를 묶지 않고 $p=${a1}$, $q=${b2}$에서 가장 작다고 하여 $${c.feet}$를 답했다.`,
          [0],
          { evidence: "완전제곱식과 가장 작아지는 $p$, $q$의 값" },
        ],
        `이때 두 점은 $${P("P")}(${c.p}, 0)$, $${P("Q")}(0, ${c.q})$이다.`,
        `따라서 구하는 최솟값은 $${c.m}$이다.`,
      ],
    };
  },
  check(slots) {
    const [a1, a2, b1, b2] = slots.map(int);
    // 다른 길: p 만의 식 f(p) = (p−a1)² + p² 과 q 만의 식 g(q) = q² + (q−b2)² 의 꼭짓점을 세 점의 값의 차로 구한다
    const vertex = (f: (t: number) => number) => {
      const [y0, y1, y2] = [f(0), f(1), f(2)];
      const A = (y2 - 2 * y1 + y0) / 2;
      const B = y1 - y0 - A;
      need(A > 0, "아래로 볼록하지 않습니다.");
      return -B / (2 * A);
    };
    const p = vertex((t) => (t - a1) ** 2 + t * t);
    const q = vertex((t) => t * t + (t - b2) ** 2);
    const at =
      (p - a1) ** 2 + a2 * a2 + p * p + q * q + b1 * b1 + (q - b2) ** 2;
    const t2 = (v: number) => (v < 0 ? `(${v})` : `${v}`);
    return res(
      at,
      [E(`(p-${t2(a1)})^2+${t2(a2)}^2+p^2+q^2+${t2(b1)}^2+(q-${t2(b2)})^2`)],
      [eq("p", n(p)), eq("q", n(q))],
    );
  },
});
