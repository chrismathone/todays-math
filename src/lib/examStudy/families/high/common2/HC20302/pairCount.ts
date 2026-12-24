/**
 * 심화상 · 객관식(통합 — HC10224 연립일차부등식) — 구간별 일차함수가 실수 전체에서 실수 전체로의 일대일대응이 되는
 * 정수 a 와 자연수 b 의 순서쌍 (a, b) 의 개수.
 * 결정적인 판단 셋: ① 경계 x=k 에서 두 식의 값이 같아야 한다(빈 곳 · 겹침이 없게) — b 가 a 로 정해진다.
 * ② 두 기울기 a+s, t−a 의 부호가 같아야 한다 — a 의 범위(모두 양수 · 모두 음수로 나눈다). ③ b 가 자연수 — a 의 범위가
 * 한쪽에서 더 좁아진다. 세 조건을 함께 만족시키는 정수 a 마다 순서쌍이 하나씩이다.
 * 오답: 기울기가 0 인 끝값을 넣음 · b 의 조건을 빠뜨림 · b=0 을 넣음 · 이어짐의 식에서 부호를 바꿈.
 */
import { need, res } from "../../check";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import { fracText, pinned, steady } from "./kit";

const FUNC = "h2-03-01-c1";
const SYSTEM = "h1-02-24-c2";

/** x≥k 에서 (a+s)x+b, x<k 에서 (t−a)x+c */
type A = [s: number, t: number, c: number, k: number];
const p1 = (s: number) =>
  s ? `(a${s > 0 ? "+" : "-"}${Math.abs(s)})x+b` : "ax+b";
const p2 = (t: number, c: number) =>
  `${t ? `(${t}-a)x` : "-ax"}${c > 0 ? "+" : "-"}${Math.abs(c)}`;
/** 이어짐에서 정한 b(a 의 함수) */
const bOf = (s: number, t: number, c: number, k: number, a: number) =>
  (t - a) * k + c - (a + s) * k;
/** 조건에 맞는 a 의 모임. 끝값 · b 의 조건 · b 의 하한 · 이어짐의 부호를 바꿔 가며 오답을 만든다. */
function pairs(
  s: number,
  t: number,
  c: number,
  k: number,
  o: {
    closed?: boolean;
    noB?: boolean;
    zero?: boolean;
    flip?: boolean;
    one?: boolean;
    /** b≥1 을 거꾸로 풀어 b≤1 */
    turn?: boolean;
    /** b≥1 에서 등호를 빼 b>1 */
    strict?: boolean;
    /** 이어짐의 식에서 ak 를 한쪽만 옮겨 b=b0−ka */
    half?: boolean;
    /** 둘째 기울기 t−a 의 부등식을 풀 때 부등호의 방향을 바꿈(t−a>0 → a>t) */
    dir?: boolean;
  } = {},
) {
  const out: number[] = [];
  // 정답에서 살아 있는 경우: −s<t 이면 두 기울기가 모두 양수(−s<a<t), 아니면 모두 음수(t<a<−s)
  const up = s + t > 0;
  for (let a = -40; a <= 40; a++) {
    const g = (a + s) * (t - a);
    if (o.dir) {
      if (up ? !(a + s > 0 && a > t) : !(a + s < 0 && a < t)) continue;
    } else if (
      o.one ? (up ? a + s <= 0 : a + s >= 0) : o.closed ? g < 0 : g <= 0
    )
      continue;
    const b = o.flip
      ? (t - a) * k + c + (a + s) * k
      : o.half
        ? (t - s) * k + c - k * a
        : bOf(s, t, c, k, a);
    if (o.turn) {
      if (b > 1) continue;
    } else if (!o.noB && (o.zero ? b < 0 : o.strict ? b <= 1 : b < 1)) continue;
    out.push(a);
  }
  return out;
}
/** 인쇄된 두 식과 경계를 읽어 정수 a, 자연수 b 를 모두 넣어 보고(경계의 이어짐 · 기울기의 부호) 순서쌍을 센다. */
function readCount([e1, k1, e2, k2]: readonly string[]): number {
  const k = Number(k1);
  need(k === Number(k2), "경계가 다르다");
  const m1 = /^(?:\(a([+-]\d+)\)|a)x\+b$/.exec(String(e1).trim());
  const m2 = /^(?:\((-?\d+)-a\)|-a)x([+-]\d+)$/.exec(String(e2).trim());
  need(!!m1 && !!m2, "식을 읽지 못했다");
  const s = Number(m1![1] ?? 0);
  const [t, c] = [Number(m2![1] ?? 0), Number(m2![2])];
  // 정수 a 마다 이어짐에서 b 가 하나로 정해진다(b=(t−a)k+c−(a+s)k) — 그 b 가 자연수이고 두 기울기의 부호가 같으면 센다.
  let count = 0;
  for (let a = -40; a <= 40; a++) {
    const [u, v] = [a + s, t - a];
    if (u * v > 0 && v * k + c - u * k >= 1) count++;
  }
  return count;
}
/** 흔한 오류와 그 답(유한한 것만, 정답과 다르고 서로 다른 것 — 앞의 것이 먼저) */
function slips(s: number, t: number, c: number, k: number): [number, string][] {
  const w = (v: number) => (v < 0 ? `(${v})` : `${v}`);
  const all: [number[], string][] = [
    [
      pairs(s, t, c, k, { noB: true }),
      "$b$가 자연수라는 조건을 빠뜨리고 기울기의 조건만 보았다.",
    ],
    [
      pairs(s, t, c, k, { turn: true }),
      "$b\\ge 1$을 $a$에 대하여 풀 때 부등호의 방향을 거꾸로 하였다.",
    ],
    [
      pairs(s, t, c, k, { closed: true }),
      "기울기가 $0$이 되는 끝값까지 넣었다. 그때는 한 범위에서 함숫값이 하나뿐이다.",
    ],
    [
      pairs(s, t, c, k, { dir: true }),
      `$x<${k}$의 기울기 $${t}-a$에 대한 부등식을 풀 때 부등호의 방향을 바꾸지 않아 $a$의 범위를 잘못 구했다.`,
    ],
    [
      pairs(s, t, c, k, { strict: true }),
      "$b\\ge 1$에서 등호를 빼 $b=1$인 순서쌍을 세지 않았다.",
    ],
    [pairs(s, t, c, k, { zero: true }), "$b=0$도 자연수로 보아 넣었다."],
    [
      pairs(s, t, c, k, { flip: true }),
      `경계에서 두 식의 값을 같게 놓을 때 $(a${s ? (s > 0 ? `+${s}` : `${s}`) : ""})\\times ${w(k)}$의 부호를 바꾸어 $b$를 잘못 구했다.`,
    ],
    [
      pairs(s, t, c, k, { one: true }),
      `$x\\ge ${k}$의 기울기 $a${s ? (s > 0 ? `+${s}` : `${s}`) : ""}$의 부호만 보고 다른 기울기를 보지 않았다.`,
    ],
    [
      pairs(s, t, c, k, { half: true }),
      `경계에서 두 식의 값을 같게 놓을 때 $a$가 든 두 항 가운데 하나만 옮겨 $b$를 잘못 구했다.`,
    ],
    [
      pairs(s, t, c, k, { strict: true, closed: true }),
      "기울기가 $0$이 되는 끝값을 넣고, $b\\ge 1$에서 등호를 빼 $b=1$인 순서쌍을 세지 않았다.",
    ],
    [
      pairs(s, t, c, k, { noB: true, closed: true }),
      "$b$의 조건을 빠뜨리고 기울기가 $0$이 되는 끝값까지 넣었다.",
    ],
    [
      pairs(s, t, c, k, { closed: true, zero: true }),
      "기울기가 $0$이 되는 끝값과 $b=0$까지 넣었다.",
    ],
  ];
  const right = pairs(s, t, c, k).length;
  const seen = new Set([right]);
  const found: [number, string][] = [];
  for (const [as, why] of all) {
    if (as.includes(-40) || as.includes(40) || !as.length) continue;
    if (seen.has(as.length)) continue;
    seen.add(as.length);
    found.push([as.length, why]);
  }
  // 살아 있는 경우가 «모두 음수» 이면, 일대일대응을 «증가» 로만 본 학생은 순서쌍이 없다고 답한다.
  if (s + t < 0 && !seen.has(0))
    found.push([
      0,
      "일대일대응이면 증가하는 함수라고 보아 두 기울기가 모두 양수인 경우만 풀었다. 그런 $a$는 없다.",
    ]);
  // 보기는 수의 차례로 놓이므로, 정답보다 작은 오답을 몇 개 쓸지를 문항마다 정해 정답 번호가 한쪽에 몰리지 않게 한다.
  const small = found.filter(([v]) => v < right);
  const large = found.filter(([v]) => v > right);
  const want = (((s * 7 + t * 5 + c * 3 + k * 11) % 5) + 5) % 5;
  const take = Math.max(Math.min(want, small.length), 4 - large.length);
  return [...small.slice(0, take), ...large.slice(0, 4 - take)];
}

/** x 와 y 를 함께 늘려(x=λu, y=λv, b=λb') 같아지는 문항의 열쇠 — k, c 가 함께 λ 배, 개수는 그대로 */
const scaleKey = (s: number, t: number, c: number, k: number) =>
  `${t + s}|${c / Math.abs(k)}|${pairs(s, t, c, k).length}`;

export const pairCount = spec<A>({
  key: "piecewise-bijection-integer-pairs",
  format: "객관식",
  difficulty: "심화상",
  title: "구간별 일차함수가 일대일대응이 되는 정수의 순서쌍의 개수",
  ability: "problem_solving",
  plan: "경계에서 두 식의 값이 같다는 식으로 b 를 a 로 나타내고, 두 기울기의 부호 조건과 b 가 자연수라는 조건을 연립하여 정수 a 를 센다.",
  why: "구간별 일차함수가 일대일대응이려면 그래프가 경계에서 이어지고(빈 곳 · 겹침이 없음) 두 기울기의 부호가 같아야 한다. 여기에 b 의 조건이 더해져 연립부등식이 된다.",
  concepts: [2, 5],
  pre: [FUNC, SYSTEM],
  bundle: "조각마다 단조 + 이음매",
  prompt:
    "함수 $f(x)=\\begin{cases} @ & (x\\ge @) \\\\ @ & (x<@) \\end{cases}$가 실수 전체의 집합에서 실수 전체의 집합으로의 일대일대응이 되도록 하는 정수 $a$와 자연수 $b$의 순서쌍 $(a, b)$의 개수는?",
  args: [],
  more: {
    domain: "s · t 는 −4 ~ 6, c 는 −6 ~ 8(0 아님), 경계 k 는 1 · 2 · −1",
    when: "순서쌍이 둘 ~ 여섯이고, 끝값을 넣은 개수 · b 의 조건을 뺀 개수 · b=0 을 넣은 개수 · 이어짐의 부호를 바꾼 개수가 정답과 서로 다르다.",
    branch: "두 기울기가 모두 양수 / 모두 음수",
    load: "a 의 범위의 정수 열 이하",
    // 정답이 ① 에 서는 후보(오답이 모두 정답보다 크다 — 드물다)를 앞에 둔다. 재검토 5 의 거름 뒤로 정답 번호가 ②③ 에
    // 몰렸다(«모두 음수» 이면 «증가로만 본» 오답 0 이 늘 정답보다 작아 ① 이 될 수 없다).
    each: () => {
      const all = spread(
        grid(
          [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
          [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6],
          [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8],
          [1, 2, -1],
        ),
        "h2-0302-pair-count",
      ) as A[];
      const first = (a: A) => {
        const right = pairs(...a).length;
        return slips(...a).every(([v]) => v > right);
      };
      const ordered = [...all.filter(first), ...all.filter((a) => !first(a))];
      // 3b13bc954 재검토를 지난 문항 — 글자까지 그대로 둔다(`pinned`). 118번 [−2, −4, 2, 1] 은 113번 [−2, −4, 4, 2] 와
      // x · y 를 함께 두 배로 늘린 같은 문항이고 답(3)도 같아, 같은 «모두 음수» 갈래의 [−4, −1, 6, 2] 로 바꿨다(재검토 3 —
      // 118번이 이 유형의 하나뿐인 정답 ③ 이라 빼기만 하면 정답 번호가 ① · ② 둘뿐이다).
      return pinned(ordered, [
        "[6,2,4,1]",
        "[-4,-1,6,2]",
        "[6,3,3,-1]",
        "[-2,-4,4,2]",
        "[2,5,3,1]",
        "[-3,-3,8,2]",
        "[5,4,5,1]",
      ]);
    },
    test: (s, t, c, k) => {
      const n0 = pairs(s, t, c, k).length;
      const noB = pairs(s, t, c, k, { noB: true }).length;
      return (
        ((n0 < 2 || n0 > 6) && "개수") ||
        (noB > 10 && "a 의 범위가 넓음") ||
        (noB === n0 && "b 의 조건이 걸러 내지 않음") ||
        // b≥1 을 a 에 대하여 풀 때 부등호를 거꾸로 해도 개수가 같으면 그 실수로도 정답이 나온다(재검토 5).
        (pairs(s, t, c, k, { turn: true }).length === n0 &&
          "부등호를 거꾸로 해도 같음") ||
        (slips(s, t, c, k).length < 4 && "서로 다른 오답이 넷 미만") ||
        (-s === t && "기울기의 두 끝값이 같음") ||
        // 묶이지 않은 쪽 끝값의 수를 바꾸어도 개수가 같으면 그 수는 답을 정하지 않는다 — 발문의 수 하나하나가 답을 정하게 한다.
        (steady(
          [p1(s), `${k}`, p2(t, c), `${k}`],
          (sl) => `${readCount(sl)}`,
        ) &&
          "수 하나를 바꾸어도 답이 같음")
      );
    },
    twin: (...a) => a.join("|"),
    // a 를 옮기면(a → a−s) 첫 기울기가 a, 둘째가 T−a(T=t+s)가 되고 b=Tk+c−2ak 이다. 여기서 a → T−a(두 기울기의 자리
    // 바꿈)로 옮기면 b=T(−k)+c−2(−k)a 가 되어 경계의 부호만 바뀐다(재검토 1 — a→−a−2 와 두 조각의 자리 바꿈으로 같은 짝).
    // |k|, T, c 가 같으면 같은 문항이다.
    // x 와 y 를 함께 늘리면(x=λu, y=λv, b=λb') 경계 k 와 상수 c 가 함께 λ 배 — c/|k| 가 같고 개수도 같으면 같은 문항이다
    // (재검토 3: 113 · 118, 정답이 둘 다 3).
    same: (s, t, c, k) => [
      `h2f2:pair-count:${Math.abs(k)}|${t + s}|${c}`,
      `h2f2:pair-count-scale:${scaleKey(s, t, c, k)}`,
    ],
    count: 8,
    drop: (s, t, c, k) => `$${pairs(s, t, c, k, { noB: true }).length}$`,
    audit: (s, t, c, k) => {
      // 정수 a, 자연수 b 를 모두 넣어 경계의 이어짐과 두 기울기의 부호를 직접 확인해 센다.
      let count = 0;
      for (let a = -40; a <= 40; a++)
        for (let b = 1; b <= 200; b++) {
          const [u, v] = [a + s, t - a];
          if (u * v <= 0) continue;
          if ((a + s) * k + b !== (t - a) * k + c) continue;
          count++;
        }
      return count !== pairs(s, t, c, k).length && "직접 센 개수와 다름";
    },
  },
  make(s, t, c, k) {
    const as = pairs(s, t, c, k);
    const up = as[0]! + s > 0;
    const w = (v: number) => (v < 0 ? `(${v})` : `${v}`);
    const k2 = 2 * k;
    const b0 = (t - s) * k + c;
    // b=b0−2ka 의 글
    const bText = `${b0 ? b0 : ""}${-k2 > 0 ? (b0 ? "+" : "") : "-"}${Math.abs(k2)}a`;
    // b=b0−2ka ≥ 1 ⇔ 2ka ≤ b0−1 (k<0 이면 나눌 때 부등호가 바뀐다)
    const bound =
      k > 0 ? `a\\le ${fracText(b0 - 1, k2)}` : `a\\ge ${fracText(b0 - 1, k2)}`;
    const [lo, hi] = up ? [-s, t] : [t, -s];
    const list = as.map((a) => `(${a}, ${bOf(s, t, c, k, a)})`).join(", ");
    const wrongs = slips(s, t, c, k);
    return {
      branch: up ? "두 기울기가 모두 양수" : "두 기울기가 모두 음수",
      slots: [p1(s), `${k}`, p2(t, c), `${k}`],
      answer: `$${as.length}$`,
      steps: [
        `일대일대응이려면 $y=f(x)$의 그래프가 $x=${k}$에서 이어져야 한다. 이어지지 않으면 치역에 빈 곳이 생기거나 같은 함숫값이 두 번 나온다.`,
        `$x=${k}$에서 두 식의 값이 같으므로 $${w(k)}(a${s ? (s > 0 ? `+${s}` : `${s}`) : ""})+b=${w(k)}(${t}-a)${c > 0 ? `+${c}` : `${c}`}$이고, $b=${bText}$이다.`,
        `두 기울기 $a${s ? (s > 0 ? `+${s}` : `${s}`) : ""}$, $${t}-a$의 부호가 같아야 한다. 모두 ${up ? "양수" : "음수"}이면 $${lo}<a<${hi}$이고, 모두 ${up ? "음수" : "양수"}인 $a$는 없다.`,
        `$b$가 자연수이므로 $${bText}\\ge 1$에서 $${bound}$이다.`,
        `두 조건을 함께 만족시키는 정수 $a$는 ${as.map((a) => `$${a}$`).join(", ")}이고, 순서쌍은 $${list}$이다. 따라서 개수는 $${as.length}$이다.`,
      ],
      wrong: wrongs.map(([v, why]) => [`$${v}$`, why] as const),
    };
  },
  check(slots, _form, choices) {
    const count = readCount(slots.map(String));
    const ok = choices.filter((x) => x.trim() === `$${count}$`);
    need(ok.length === 1, `개수와 같은 보기가 ${ok.length}개`);
    return res(ok[0]!, []);
  },
});
