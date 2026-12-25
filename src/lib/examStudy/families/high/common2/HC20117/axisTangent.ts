/**
 * 17-5 한 접선이 좌표축에 나란한 경우의 두 접선 (응용 · 객관식 · 그림 없음). 설계 §2 · 묶음 «접선» · 총괄 HC20117 지시 4.
 *
 * 판단: 원 밖의 점 P(a, b) 를 지나는 세로선 x = a(또는 가로선 y = b)와 중심 사이의 거리가 반지름과 같으면 그 직선이 접선이다.
 * 기울기 m 으로 둔 접선 y − b = m(x − a) 는 기울기가 없는 세로선을 나타내지 못하므로 따로 살핀다 — 거리 = r 을 제곱해 정리한
 * (u² − r²)m² − 2uv·m + (v² − r²) = 0 은 세로 갈래에서 m² 항이 없어 일차방정식이 되고, 가로 갈래에서 m = 0 이 한 근이다.
 * 발문은 «접선의 방정식을 모두 구한 것»을 묻는다. 보기(끝까지 셈한 접선의 모음):
 *   정답 {Z, L} · {L}(축에 나란한 접선을 빠뜨림) · {Z, L'}(기울기를 역수로) · {L'}(둘 다) · {W, L'}(Z 대신 점을 지나는 다른 축의 직선, 기울기를 역수로).
 *   Z 는 축에 나란한 접선, W 는 점을 지나는 다른 축의 직선, L 은 다른 접선, L' 은 기울기가 L 의 역수인 직선.
 *   직선 하나 · 둘인 보기가 섞여 꼴로 지워지지 않고, 보기마다의 직선을 세어도 정답이 가리켜지지 않는다(L' 셋 · Z, L 둘 · W 하나).
 *   L 과 L' 의 기울기는 부호가 같아 부호로 남는 정답이 없다.
 * 갈래: 세로 접선 / 가로 접선. 원은 원점 중심 · 중심이 원점이 아닌 것을 섞는다. 반지름은 정수.
 * 같은 문항 열쇠: 17-1 의 `h2f17:out:…` · 17-2 ~ 17-4 의 `h2f17:len:…`.
 */
import { E, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { canon } from "./slopeSum";
import {
  circleText,
  gcd2,
  pick,
  pt,
  readEq,
  scrub,
  slopeText,
  span,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-out-axis";
/** 갈래(0 세로 접선 · 1 가로 접선) · 중심 · 중심에서 점까지 (u, v) · 반지름 */
type Args = [br: number, h: number, k: number, u: number, v: number, r: number];
const BRANCH = ["세로 접선", "가로 접선"] as const;

/** 다른 접선의 기울기 [분자, 분모](분모 양수 · 약분) */
function slopeOf(
  br: number,
  u: number,
  v: number,
  R: number,
): [number, number] {
  // 세로: −2uv·m + v² − R = 0 → m = (v² − R)/(2uv) · 가로: (u² − R)m − 2uv = 0 → m = 2uv/(u² − R)
  let [p, q] = br === 0 ? [v * v - R, 2 * u * v] : [2 * u * v, u * u - R];
  if (q < 0) [p, q] = [-p, -q];
  const g = gcd2(Math.abs(p), q) || 1;
  return [p / g, q / g];
}
/** 점 (a, b) 를 지나고 기울기가 p/q 인 직선의 글 */
export function lineThrough(a: number, b: number, p: number, q: number) {
  const n = surd(b * q - p * a, q, 1);
  const m = slopeText(p, q, true);
  const nt = n.text;
  if (nt === "0") return `y=${m}x`;
  return `y=${m}x${nt.startsWith("-") ? nt : `+${nt}`}`;
}

function solve(...g: Args) {
  const [br, h, k, u, v, r] = g;
  const R = r * r;
  const [a, b] = [h + u, k + v];
  const [p, q] = slopeOf(br, u, v, R);
  // 역수의 기울기(분모 양수)
  const [pr, qr] = p < 0 ? [-q, -p] : [q, p];
  const Z = br === 0 ? `x=${a}` : `y=${b}`;
  const W = br === 0 ? `y=${b}` : `x=${a}`;
  const L = lineThrough(a, b, p, q);
  const L2 = lineThrough(a, b, pr, qr);
  return { R, a, b, p, q, pr, qr, Z, W, L, L2 };
}

function bad(...g: Args): string | false {
  const [br, h, k, u, v, r] = g;
  if (br !== 0 && br !== 1) return "갈래";
  const R = r * r;
  const [along, other] = br === 0 ? [u, v] : [v, u];
  if (Math.abs(along) !== r) return "축에 나란한 접선이 없음";
  if (other === 0) return "점이 원 위";
  if (other * other === R) return "두 접선이 모두 축에 나란함";
  if (u * u + v * v > 80) return "점이 멂";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  const s = solve(...g);
  if (s.p === 0) return "다른 접선도 축에 나란함";
  if (Math.abs(s.p) === s.q) return "기울기가 ±1(역수가 같은 직선)";
  if (s.q > 12 || Math.abs(s.p) > 12) return "기울기의 수가 큼";
  const [a, b] = [s.a, s.b];
  if (Math.abs(a) > 9 || Math.abs(b) > 9) return "점의 좌표가 큼";
  // y절편의 분모
  const nden = (pp: number, qq: number) => {
    const top = b * qq - pp * a;
    return qq / (gcd2(Math.abs(top), qq) || qq);
  };
  if (nden(s.p, s.q) > 12 || nden(s.pr, s.qr) > 12) return "y절편의 분모가 큼";
  if (s.L === s.L2) return "역수의 직선이 같음";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const r of span(1, 5))
      for (const h of span(-3, 3))
        for (const k of span(-3, 3))
          for (const u of span(-8, 8))
            for (const v of span(-8, 8))
              for (const br of [0, 1]) {
                const g: Args = [br, h, k, u, v, r];
                if (!bad(...g)) list.push(g);
              }
    const origin = (g: Args) => g[1] === 0 && g[2] === 0;
    const lane = (br: number, o: boolean, tag: string) =>
      pick(
        list.filter((g) => g[0] === br && origin(g) === o),
        `${KEY}:${tag}`,
        30,
      );
    const lanes = [
      lane(0, false, "vm"),
      lane(1, false, "hm"),
      lane(0, true, "vo"),
      lane(1, true, "ho"),
      lane(0, false, "vm2"),
      lane(1, false, "hm2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const pair = (x: string, y: string) => `$${x}$, $${y}$`;
const one = (x: string) => `$${x}$`;
/** (x − a) · (y − b) 의 글 */
const minus = (v: string, w: number) =>
  w === 0 ? v : w > 0 ? `${v}-${w}` : `${v}+${-w}`;

export const axisTangent = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "한 접선이 좌표축에 나란한 경우의 두 접선",
  ability: "understanding",
  plan: "점을 지나는 세로선 · 가로선과 중심 사이의 거리를 먼저 반지름과 견주어 축에 나란한 접선을 찾고, 나머지 접선은 기울기를 m 으로 두어 거리 = 반지름 에서 구한다.",
  why: "기울기를 m 으로 둔 직선은 세로선을 나타내지 못한다 — 원 밖의 점에서 그은 두 접선 가운데 하나가 세로선이면 m 의 방정식에서 그 접선이 빠진다.",
  concepts: [1],
  pre: [],
  bundle: "접선",
  prompt: ["점 $@$에서 원 $@$에 그은 접선의 방정식을 모두 구한 것은?"],
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −3 ~ 3) · 반지름 1 ~ 5(앞 차시가 쓴 원은 뺀다) · 점은 중심에서 가로(세로 갈래) 또는 세로(가로 갈래)로 반지름만큼 떨어지고 다른 쪽은 0 도 반지름도 아님 · 다른 접선의 기울기가 ±1 이 아니고 분자 · 분모 12 이하 · y절편의 분모 12 이하",
    when: "보기 다섯(정답 · 축에 나란한 접선을 빠뜨림 · 기울기를 역수로 · 둘 다 · 다른 축의 직선과 역수)이 모두 다르다.",
    branch: BRANCH.join(" / "),
    load: "점과 직선 사이의 거리 · 기울기가 없는 직선 · 이차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , u, v, r] = a;
      const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
      return [
        `h2f17:out:${canon(u, v, r * r)}`,
        `h2f17:len:${r * r}|${p}|${q}`,
      ];
    },
    count: 6,
    audit(...a) {
      const s = solve(...a);
      const got = byText(pt(s.a, s.b), circleText(a[1], a[2], s.R));
      return got.answer !== pair(s.Z, s.L) && "다시 구한 접선이 정답과 다르다";
    },
    // 묶음의 바탕(축에 나란한 직선을 따로 살핌)을 빼면 접선 하나
    drop: (...a) => one(solve(...a).L),
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, u, v, r] = g;
    const s = solve(...g);
    const C = circleText(h, k, s.R);
    const m = slopeText(s.p, s.q);
    const zName = br === 0 ? "세로선" : "가로선";
    const wName = br === 0 ? "가로선" : "세로선";
    const wrong: Wrong[] = [
      [
        one(s.L),
        br === 0
          ? // 점의 x좌표가 0 이면 m(x−0) 이 아니라 mx(첫 검토 9)
            `접선을 $y-${s.b < 0 ? `(${s.b})` : s.b}=${s.a === 0 ? "mx" : `m(x-${s.a < 0 ? `(${s.a})` : s.a})`}$로만 두어 기울기가 없는 접선 $${s.Z}$를 빠뜨렸다.`
          : `$m$에 대한 방정식의 양변을 $m$으로 나누어 $m=0$인 접선 $${s.Z}$를 빠뜨렸다.`,
      ],
      [
        pair(s.Z, s.L2),
        `$m$에 대한 방정식을 풀 때 계수의 자리를 바꿔 기울기를 $${m}$의 역수로 놓았다.`,
      ],
      [
        one(s.L2),
        `축에 나란한 접선 $${s.Z}$를 빠뜨리고, 기울기도 $${m}$의 역수로 놓았다.`,
      ],
      [
        pair(s.W, s.L2),
        `점을 지나는 ${zName} 대신 ${wName} $${s.W}$를 접선으로 보고, 기울기도 $${m}$의 역수로 놓았다.`,
      ],
    ];
    const { R } = s;
    const dist = br === 0 ? Math.abs(s.a - h) : Math.abs(s.b - k);
    const xa = minus("x", s.a);
    const yb = minus("y", s.b);
    const quad =
      br === 0
        ? `${-2 * u * v}m+${v * v - R}=0`.replace("+-", "-")
        : `${u * u - R}m^{2}${-2 * u * v < 0 ? "" : "+"}${-2 * u * v}m=0`;
    const solveText =
      br === 0
        ? `$m^{2}$의 항이 없어져 $${quad}$이므로 $m=${m}$이다. 기울기가 없는 접선 $${s.Z}$는 이 식에서 나오지 않는다.`
        : `$${quad}$에서 $m=0$ 또는 $m=${m}$이고, $m=0$인 직선은 가로선 $${s.Z}$이다.`;
    return scrub({
      branch: BRANCH[br]!,
      slots: [pt(s.a, s.b), C],
      answer: pair(s.Z, s.L),
      wrong,
      steps: [
        `원의 중심은 $${pt(h, k)}$, 반지름의 길이는 $${r}$이다. 점 $${pt(s.a, s.b)}$를 지나는 ${zName} $${s.Z}$와 중심 사이의 거리는 $${dist}$로 반지름의 길이와 같으므로 $${s.Z}$는 접선이다.`,
        `다른 접선은 기울기를 $m$으로 두어 $${yb}=${s.a === 0 ? "mx" : `m(${xa})`}$라 하면, 중심과 이 직선 사이의 거리가 $${r}$이므로 $\\dfrac{|${polyLin(-u, v)}|}{\\sqrt{m^{2}+1}}=${r}$이다.`,
        `양변을 제곱하여 정리하면 ${solveText}`,
        `따라서 접선의 방정식은 $${s.Z}$, $${s.L}$이다.`,
      ],
    });
  },
  check([P0, C0]) {
    const got = byText(String(P0), String(C0));
    // 사실: 다른 접선의 기울기
    return res(got.answer, [E(got.m)]);
  },
});

/** −u·m + v 의 글(m 의 계수 ±1 은 부호만) */
export function polyLin(cm: number, c0: number) {
  const mPart = cm === 1 ? "m" : cm === -1 ? "-m" : `${cm}m`;
  return c0 === 0 ? mPart : `${mPart}${c0 > 0 ? "+" : ""}${c0}`;
}

/** 인쇄된 점과 원으로(저작 쪽 셈을 부르지 않는다) */
function byText(P0: string, C0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [a, b] = [Number(m![1]), Number(m![2])];
  const [u, v] = [a - c.h, b - c.k];
  const R = c.r2;
  need(u * u + v * v > R, "점이 원 밖에 있지 않습니다.");
  const br = u * u === R ? 0 : v * v === R ? 1 : -1;
  need(br >= 0, "축에 나란한 접선이 없습니다.");
  const [p, q] = slopeOf(br, u, v, R);
  const Z = br === 0 ? `x=${a}` : `y=${b}`;
  return { answer: pair(Z, lineThrough(a, b, p, q)), m: slopeText(p, q) };
}
