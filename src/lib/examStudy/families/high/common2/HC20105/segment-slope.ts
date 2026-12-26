/**
 * 5-30 한 점을 지나는 직선이 선분과 만나는 기울기의 최댓값 · 최솟값 (응용 · 단답형 · 그림 ○ 선분). 설계 §2.
 *
 * 묶음 «선분과 만나는 직선의 기울기»의 첫 유형. 판단: 지나는 점 P 가 선분의 왼쪽(또는 오른쪽)에 있으면, 직선이 선분 위의 점을
 * 지날 때의 기울기는 끝점 A 에서 B 까지 움직이며 한쪽으로만 변하므로, 최댓값 · 최솟값은 두 끝점을 지날 때의 기울기이다.
 * 그림은 일을 한다 — 선분의 두 끝점의 좌표는 그림에서만 읽는다(5-2 와 같은 짜임). 지나는 점은 발문에 준다(설계 §2 끝 —
 * 정점을 찾는 판단은 없다).
 * 막을 오해: 기울기를 거꾸로(x좌표의 차를 y좌표의 차로) · 선분 AB 자체의 기울기 · y절편을 빼고 원점에서 잰 기울기 —
 * 그 값으로 구한 답이 정답과 같은 조건은 고르지 않는다(`test`).
 *
 * 갈래: 원점을 지나는 직선 / y절편이 주어진 직선. 묻는 것: 최댓값과 최솟값의 합 · 곱.
 * 같은 수: 지나는 점과 두 끝점의 배치(지나는 점을 원점으로 옮긴 뒤 대칭 여덟 · 배수 · 두 끝점의 맞바꿈).
 */
import { withGraph } from "../../graph";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import {
  P,
  close,
  denOf,
  drawnOf,
  figure,
  ft,
  num,
  planeKey,
  readNamed,
  readText,
  sampled,
  seg,
  shows,
  wr,
} from "./kit";

const KEY = "segment-slope";
/** A, B, 지나는 점의 y절편 k(0 이면 원점), 묻는 것(0 합 · 1 곱) */
type Args = [ax: number, ay: number, bx: number, by: number, k: number, ask: number];
const NAMES = ["A", "B"] as const;
const R = [-6, -5, -4, -3, -2, 2, 3, 4, 5, 6];

const ends = (...[ax, ay, bx, by]: Args): [Pt, Pt] => [
  [ax, ay],
  [bx, by],
];
/** 점 (0, k) 와 점 p 를 잇는 직선의 기울기 */
const slopeTo = (k: number, p: Pt) => (p[1] - k) / p[0];
const valueOf = (s: number, t: number, ask: number) => (ask === 0 ? s + t : s * t);
const optOf = (pts: readonly Pt[]) => ({
  dots: pts.map((at, i) => ({ at, name: NAMES[i]! })),
  lines: [[pts[0]!, pts[1]!] as const],
});
const keyOf = (...a: Args) => {
  const [A, B] = ends(...a);
  const k = a[4];
  return `I30:${a[5]}:${planeKey(
    [
      [0, 0],
      [A[0], A[1] - k],
      [B[0], B[1] - k],
    ],
    { scale: true, orders: [[0, 1, 2], [0, 2, 1]] },
  )}`;
};
const lineText = (k: number) => (k === 0 ? "y=mx" : `y=mx${k > 0 ? "+" : ""}${k}`);

export const segmentSlope = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "한 점을 지나는 직선이 선분과 만날 때 기울기의 최댓값과 최솟값",
  ability: "reasoning",
  plan: "지나는 점이 선분의 한쪽에 있으므로 직선이 선분과 만나는 기울기는 두 끝점을 지날 때의 기울기 사이에 있다. 두 끝점을 지나는 기울기를 구해 최댓값과 최솟값으로 쓴다.",
  why: "한 점을 지나는 직선이 선분 위의 점을 지나도록 돌릴 때, 기울기가 두 끝점에서 가장 크고 작다는 판단 하나에 두 점을 지나는 직선의 기울기 계산이 더해진다.",
  concepts: [2],
  pre: [],
  bundle: "선분과 만나는 직선의 기울기",
  figure: { only: "선분 AB 와 두 끝점 A, B 의 좌표" },
  prompt: [
    `그림과 같이 좌표평면 위에 선분 $${seg("AB")}$가 있다. 직선 $@$가 선분 $${seg("AB")}$와 만나도록 하는 실수 $m$의 최댓값을 $M$, 최솟값을 $N$이라 할 때, $M+N$의 값을 구하시오.`,
    `그림과 같이 좌표평면 위에 선분 $${seg("AB")}$가 있다. 직선 $@$가 선분 $${seg("AB")}$와 만나도록 하는 실수 $m$의 최댓값을 $M$, 최솟값을 $N$이라 할 때, $MN$의 값을 구하시오.`,
  ],
  args: [],
  more: {
    domain: "두 끝점의 좌표는 절댓값 2 ~ 6 의 정수, y절편 k 는 0 또는 절댓값 1 ~ 4 의 정수",
    when: "두 끝점의 x좌표는 부호가 같고(선분이 y축과 만나지 않는다) x좌표끼리 · y좌표끼리 다르다. 지나는 점 (0, k) 는 직선 AB 위에 있지 않다. 두 끝점의 기울기는 0 이 아니고 분모 6 이하, 답은 0 이 아니고 분모 6 이하. 기울기를 거꾸로 · 선분 AB 의 기울기 · y절편을 뺀 기울기로 구한 답이 정답과 다르다. 그림의 이름표가 붐비지 않는다.",
    branch: "원점을 지나는 직선 / y절편이 주어진 직선",
    load: "답의 절댓값 12 이하",
    each: () =>
      sampled(KEY, 9000, (one): Args => {
        const k = one([0, 0, 0, -4, -3, -2, -1, 1, 2, 3, 4]);
        return [one(R), one(R), one(R), one(R), k, one([0, 1])];
      }),
    test: (...a) => {
      const [A, B] = ends(...a);
      const [k, ask] = [a[4], a[5]];
      if (Math.sign(A[0]) !== Math.sign(B[0])) return "선분이 y축과 만난다";
      if (A[0] === B[0] || A[1] === B[1]) return "끝점의 좌표가 겹친다";
      if (A[0] > B[0]) return "A 를 왼쪽에";
      // (0, k) 가 직선 AB 위에 있으면 직선이 하나뿐이다.
      if (close((B[1] - A[1]) * (0 - A[0]) - (B[0] - A[0]) * (k - A[1]), 0)) return "지나는 점이 직선 AB 위";
      const [s, t] = [slopeTo(k, A), slopeTo(k, B)];
      if ([s, t].some((v) => close(v, 0) || denOf(v) > 6)) return "끝점의 기울기가 간단하지 않다";
      const v = valueOf(s, t, ask);
      if (close(v, 0) || denOf(v) > 6 || Math.abs(v) > 12) return "답이 간단하지 않다";
      // 막을 오해: 기울기를 거꾸로 · 선분 AB 의 기울기를 한쪽에 · y절편을 뺀(원점에서 잰) 기울기
      const ab = (B[1] - A[1]) / (B[0] - A[0]);
      const slips = [valueOf(1 / s, 1 / t, ask), valueOf(ab, s, ask), valueOf(ab, t, ask), valueOf(A[1] / A[0], B[1] / B[0], ask)];
      if (slips.some((w) => close(w, v))) return "오해한 기울기로도 같은 답";
      try {
        figure(optOf([A, B]));
      } catch {
        return "그림의 이름표가 붐빈다";
      }
      return false;
    },
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    count: 8,
    // 더해지는 판단을 빼면: 기울기를 거꾸로(x좌표의 차 ÷ y좌표의 차) 구한다.
    drop: (...a) => {
      const [A, B] = ends(...a);
      const k = a[4];
      return `$${ft(valueOf(1 / slopeTo(k, A), 1 / slopeTo(k, B), a[5]))}$`;
    },
  },
  make(...a) {
    const [A, B] = ends(...a);
    const [k, ask] = [a[4], a[5]];
    const [s, t] = [slopeTo(k, A), slopeTo(k, B)];
    const [hi, lo] = s > t ? [s, t] : [t, s];
    const v = valueOf(s, t, ask);
    const Pk = `(0, ${k})`;
    const from = (p: Pt, name: string) =>
      `점 $${P(name)}$를 지날 때 기울기는 $\\dfrac{${k === 0 ? ft(p[1]) : `${ft(p[1])}-${wr(k)}`}}{${ft(p[0])}}=${ft(slopeTo(k, p))}$`;
    const side = A[0] > 0 ? "오른쪽" : "왼쪽";
    return {
      branch: k === 0 ? "원점을 지나는 직선" : "y절편이 주어진 직선",
      form: ask,
      slots: [lineText(k)],
      answer: `$${ft(v)}$`,
      steps: [
        readText(optOf([A, B]).dots),
        `${k === 0 ? `직선 $y=mx$는 원점을 지나고` : `직선 $${lineText(k)}$의 $y$절편은 $${k}$이므로 이 직선은 점 $${Pk}$를 지나고`}, 선분 $${seg("AB")}$는 이 점의 ${side}에 있다. 직선이 선분 위의 점을 지나도록 ${k === 0 ? "원점" : `점 $${Pk}$`}을 중심으로 돌리면 기울기는 점 $${P("A")}$를 지날 때와 점 $${P("B")}$를 지날 때 사이에서 변하므로, 최댓값과 최솟값은 두 끝점을 지날 때의 기울기이다.`,
        `${from(A, "A")}이고, ${from(B, "B")}이다.`,
        `따라서 $M=${ft(hi)}$, $N=${ft(lo)}$이므로 ${ask === 0 ? `$M+N=${ft(hi)}+${wr(lo)}=${ft(v)}$` : `$MN=${ft(hi)}\\times ${wr(lo)}=${ft(v)}$`}이다.`,
      ],
      figure: figure(optOf([A, B])),
    };
  },
  check(slots, form, _c, g, raw) {
    const pts = readNamed(g, raw, NAMES);
    const opt = optOf(pts);
    if (!shows(g, opt.dots)) throw Error("그림에 두 끝점이 다 없습니다.");
    const text = String(slots[0]).replace(/\s/g, "");
    const mk = /^y=mx([+-]\d+)?$/.exec(text);
    if (!mk) throw Error("직선의 꼴을 읽을 수 없습니다.");
    const k = mk[1] ? num(mk[1]) : 0;
    const [A, B] = pts as [Pt, Pt];
    if (Math.sign(A[0]) !== Math.sign(B[0])) throw Error("선분이 y축과 만나 기울기의 최댓값이 없습니다.");
    // 다른 길: 선분 위의 점 A + λ(B − A) (0 ≤ λ ≤ 1) 를 지나는 기울기를 잘게 재어 가장 큰 값과 작은 값을 고른다.
    const vals = Array.from({ length: 401 }, (_, i) => {
      const l = i / 400;
      const x = A[0] + l * (B[0] - A[0]);
      const y = A[1] + l * (B[1] - A[1]);
      return (y - k) / x;
    });
    const [hi, lo] = [Math.max(...vals), Math.min(...vals)];
    const v = form === 0 ? hi + lo : hi * lo;
    return withGraph({ answer: `$${ft(v)}$`, facts: [] }, drawnOf(opt));
  },
});
