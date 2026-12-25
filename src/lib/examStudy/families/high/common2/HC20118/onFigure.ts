/**
 * 18-2 옮긴 점이 도형 위에 있을 조건 (기본 · 객관식 · 그림 없음). 설계 §2 · 묶음 «점» · 총괄 HC20118 지시 2.
 *
 * 판단: 점 (x, y) 를 x축의 방향으로 m, y축의 방향으로 n 만큼 옮기면 (x + m, y + n) 이다. 한 좌표가 상수 a 인 점을 옮긴 점을 도형의 방정식에
 * 대입해 a 를 구한다.
 * 갈래: 직선 위(a 가 하나) / 원 위(a 가 둘 — 발문이 «양수 a» · «모든 a 의 값의 합» · «곱» 가운데 하나를 정한다).
 * 보기(끝까지 셈한 값): 옮기기 전 점을 대입 · 거꾸로 옮김 · m, n 을 맞바꿈 · x 만 · y 만 옮김 · (원) 음수인 값 · 합과 곱을 바꿈 — 앞에서부터
 * 서로 다른 넷. 옮기기 전 점을 대입한 값이 정답과 같은 문항은 뺀다. 부호만 다른 짝이 보기에 하나뿐이고 그 짝에 정답이 들면 뺀다.
 * 같은 문항 열쇠: 옮김 (|m|, |n|) 과 도형의 꼴 — `h2f18:on:…`.
 */
import { eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  circleText,
  gcd2,
  lineOf,
  moveKey,
  moveText,
  par,
  pick,
  plusText,
  pt,
  readEq,
  readLine,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "translate-point-on";
/**
 * 갈래(0 직선 · 1 원) · 상수의 자리(0 x좌표 · 1 y좌표) · 묻는 것(직선 0 · 원 0 양수 · 1 합 · 2 곱) · 다른 좌표 g · 옮김 (m, n) ·
 * 도형(직선 px + qy + c = 0 의 p, q, c · 원의 중심 h, j 와 r²)
 */
type Args = [
  br: number,
  side: number,
  ask: number,
  g: number,
  m: number,
  n: number,
  f1: number,
  f2: number,
  f3: number,
];
const BRANCH = ["직선 위", "원 위"] as const;

/** 옮김 (dm, dn) 으로 셈한 a 의 값들(정수가 아니면 빈 목록) */
function roots(g: Args, dm: number, dn: number): number[] {
  const [br, side, , gg, , , f1, f2, f3] = g;
  // 옮긴 점의 정한 좌표 · 상수 쪽의 더하는 양
  const fixed = side === 0 ? gg + dn : gg + dm;
  const add = side === 0 ? dm : dn;
  if (br === 0) {
    const [p, q, c] = [f1, f2, f3];
    const [ca, cf] = side === 0 ? [p, q] : [q, p];
    if (ca === 0) return [];
    const top = -c - cf * fixed - ca * add;
    return top % ca === 0 ? [top / ca] : [];
  }
  const [h, j, R] = [f1, f2, f3];
  const [ch, cf] = side === 0 ? [h, j] : [j, h];
  const w = R - (fixed - cf) ** 2;
  if (w <= 0) return [];
  const s = Math.round(Math.sqrt(w));
  if (s * s !== w) return [];
  return [ch - add - s, ch - add + s];
}

/** 묻는 것에 맞춘 값(정해지지 않으면 NaN) */
function askOf(br: number, ask: number, r: number[]): number {
  if (br === 0) return r.length === 1 ? r[0]! : NaN;
  if (r.length !== 2) return NaN;
  const [r1, r2] = r as [number, number];
  if (ask === 0) {
    const pos = r.filter((x) => x > 0);
    return pos.length === 1 && r.every((x) => x !== 0) ? pos[0]! : NaN;
  }
  if (ask === 3) return r1 === r2 ? NaN : Math.min(r1, r2);
  return ask === 1 ? r1 + r2 : r1 * r2;
}

function solve(...g: Args) {
  const [br, side, ask, , m, n] = g;
  const r = roots(g, m, n);
  const value = askOf(br, ask, r);
  const v = (dm: number, dn: number) => askOf(br, ask, roots(g, dm, dn));
  void side;
  const slips: [string, number][] = [["still", v(0, 0)]];
  // 최솟값: 두 값 가운데 큰 값을 고른 실수를 옮김 실수보다 먼저 든다(첫 검토 8)
  if (br === 1 && ask === 3 && r.length === 2)
    slips.push(["other", Math.max(r[0]!, r[1]!)]);
  slips.push(
    ["reverse", v(-m, -n)],
    ["swap", v(n, m)],
    ["xOnly", v(m, 0)],
    ["yOnly", v(0, n)],
  );
  if (br === 1 && r.length === 2) {
    const [r1, r2] = r as [number, number];
    // 양수를 물을 때 음수 보기는 풀지 않고 지워진다(첫 검토 2) — 한 성분을 거꾸로 옮긴 값을 든다
    if (ask === 0) slips.push(["yBack", v(m, -n)], ["xBack", v(-m, n)]);
    else if (ask !== 3) slips.push(["kind", ask === 1 ? r1 * r2 : r1 + r2]);
    // 원의 중심의 부호를 반대로 읽음
    const flip: Args = [...g];
    [flip[6], flip[7]] = [-g[6], -g[7]];
    slips.push(["center", askOf(br, ask, roots(flip, m, n))]);
  }
  return { r, value, slips };
}

/** 보기에 들 오답(앞에서부터 서로 다른 넷) */
function shown(...g: Args): [string, number][] {
  const s = solve(...g);
  const seen = new Set([s.value]);
  const out: [string, number][] = [];
  for (const [k, w] of s.slips) {
    if (!Number.isFinite(w) || seen.has(w)) continue;
    seen.add(w);
    out.push([k, w]);
    if (out.length === 4) break;
  }
  return out;
}

function bad(...g: Args): string | false {
  const [br, side, ask, gg, m, n, f1, f2, f3] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (side !== 0 && side !== 1) return "상수의 자리";
  if (br === 0 ? ask !== 0 : ask < 0 || ask > 3) return "묻는 것";
  if (m === 0 || n === 0) return "한 성분이 0";
  if (gg === 0) return "주어진 점이 축 위";
  const fixed = side === 0 ? gg + n : gg + m;
  if (fixed === 0) return "옮긴 점이 축 위";
  if (br === 0) {
    const [p, q] = [f1, f2];
    if (p <= 0 || q === 0 || gcd2(p, Math.abs(q)) !== 1) return "직선의 꼴";
  } else {
    if (usedBefore(f1, f2, f3)) return "앞 차시의 원";
    // 옮긴 점의 정한 좌표가 중심과 같으면 그 항이 0 — 0 을 더하는 식
    if (fixed === (side === 0 ? f2 : f1)) return "0 을 더하는 식";
    // 상수 쪽에서 m − h(또는 n − j) 가 0 이면 (a)² 꼴
    if ((side === 0 ? m - f1 : n - f2) === 0) return "(a)² 꼴";
  }
  const s = solve(...g);
  if (!Number.isFinite(s.value)) return "값이 정해지지 않음";
  if (s.value === 0) return "답이 0";
  if (Math.abs(s.value) > 30) return "답이 큼";
  if (s.r.some((x) => x === 0 || Math.abs(x) > 12))
    return "a 의 값이 0 이거나 큼";
  // 옮기기 전 점을 대입한 값이 있어야 하고 정답과 달라야 한다(지시 2)
  const still = s.slips[0]![1];
  if (!Number.isFinite(still)) return "옮기기 전 점의 값이 없음";
  if (still === s.value) return "옮기기 전 점을 대입해도 맞음";
  // 한 성분을 옮기지 않거나 거꾸로 옮겨도 맞으면 핵심 실수가 보기에서 걸러지지 않는다(첫 검토 8)
  const v = (dm: number, dn: number) => askOf(br, ask, roots(g, dm, dn));
  if ([v(m, 0), v(0, n), v(-m, n), v(m, -n)].includes(s.value))
    return "한 성분만 옮겨도 맞음";
  const w = shown(...g);
  if (w.length < 4) return "보기가 넷이 아님";
  if (w.some(([, x]) => Math.abs(x) > 40)) return "보기의 수가 큼";
  // 부호만 다른 짝이 하나뿐이고 그 짝에 정답이 들면 정답이 드러난다(지시 2)
  const vals = [s.value, ...w.map(([, x]) => x)];
  const pairs = vals.filter((x) => x > 0 && vals.includes(-x));
  if (pairs.length === 1 && pairs[0] === Math.abs(s.value))
    return "부호만 다른 짝이 정답 하나";
  const printed = [gg, m, n, f1, f2, f3].map(Math.abs);
  if (printed.includes(Math.abs(s.value))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
/** 거름을 지난 후보 전부(갈래 · 물음마다 고루 섞은 차례) */
export const candidates = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    const moves = span(-4, 4);
    for (const side of [0, 1])
      for (const gg of span(-5, 5))
        for (const m of moves)
          for (const n of moves) {
            if (!gg || !m || !n) continue;
            for (const p of span(1, 4))
              for (const q of span(-4, 4))
                for (const c of span(-9, 9)) {
                  if (!q) continue;
                  const g: Args = [0, side, 0, gg, m, n, p, q, c];
                  if (roots(g, m, n).length !== 1) continue;
                  if (!bad(...g)) list.push(g);
                }
            for (const h of span(-3, 3))
              for (const j of span(-3, 3))
                for (const R of span(2, 30)) {
                  const g0: Args = [1, side, 0, gg, m, n, h, j, R];
                  if (roots(g0, m, n).length !== 2) continue;
                  for (const ask of [0, 1, 2, 3]) {
                    const g: Args = [1, side, ask, gg, m, n, h, j, R];
                    if (!bad(...g)) list.push(g);
                  }
                }
          }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    // 직선 넷 · 원 넷(합 · 양수 · 곱 · 합 — 한쪽만 구해도 맞는 «양수»는 원 갈래의 절반 아래)
    const lanes = [
      lane((g) => g[0] === 0 && g[1] === 0, "l0"),
      lane((g) => g[0] === 1 && g[2] === 1, "c+"),
      lane((g) => g[0] === 0 && g[1] === 1, "l1"),
      lane((g) => g[0] === 1 && g[2] === 0, "cp"),
      lane((g) => g[0] === 0 && g[1] === 0, "l0b"),
      lane((g) => g[0] === 1 && g[2] === 2, "c*"),
      lane((g) => g[0] === 0 && g[1] === 1, "l1b"),
      lane((g) => g[0] === 1 && g[2] === 1, "c+b"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/**
 * 고르는 모음. 첫 검토(총괄 msg_f5cfd75bc5d0 2 · 5): 10 번째 문항(검토 번호 8)은 x 쪽을 옮기지 않아도 합이 맞아 «최솟값»으로 묻고,
 * 12 번째(검토 번호 2)는 음수 보기 대신 y 쪽을 거꾸로 옮긴 값을 든다. 거름과 보기가 바뀌면 고르는 차례가 흔들리므로
 * 검토를 지난 여섯 문항과 바꾼 두 문항으로 모음을 묶는다. 새로 고를 때는 `candidates`.
 */
let picked: Args[] | undefined;
export const all = () => (picked ??= PINNED.filter((g) => !bad(...g)));
const PINNED: Args[] = [
  [0, 0, 0, -4, 2, -2, 2, 3, 4],
  [1, 1, 3, -1, -3, 2, 0, -2, 17],
  [0, 0, 0, -1, 1, 2, 1, -3, -8],
  [1, 1, 0, -4, 3, -2, 1, -1, 29],
  [0, 1, 0, -3, 4, 2, 1, 1, 4],
  [1, 1, 2, 1, 3, -1, 0, 2, 17],
  [0, 0, 0, -4, 2, 1, 1, 2, -4],
  [1, 0, 2, 5, -1, -4, 3, 0, 26],
];

const pointText = (side: number, gg: number) =>
  side === 0 ? `(a, ${gg})` : `(${gg}, a)`;
const figText = (br: number, f1: number, f2: number, f3: number) =>
  br === 0 ? lineOf(f1, f2, f3) : circleText(f1, f2, f3);
function slotsOf(...g: Args): string[] {
  const [br, side, , gg, m, n, f1, f2, f3] = g;
  return [pointText(side, gg), String(m), String(n), figText(br, f1, f2, f3)];
}
/** 발문의 꼴: 0 직선 · 1 원 양수 · 2 원 합 · 3 원 곱 · 4 원 최솟값 */
const formOf = (br: number, ask: number) => (br === 0 ? 0 : 1 + ask);

const HEAD =
  "점 $@$를 $x$축의 방향으로 $@$만큼, $y$축의 방향으로 $@$만큼 평행이동한 점이";

/** 계수 × 글(계수 ±1 은 부호만) */
const times = (c: number, t: string) =>
  c === 1 ? t : c === -1 ? `-${t}` : `${c}${t}`;
/** 뒤에 붙는 수의 글(0 이면 비움) */
const signed = (v: number) => (v === 0 ? "" : v > 0 ? `+${v}` : `${v}`);

export const onFigure = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "옮긴 점이 도형 위에 있을 조건",
  ability: "calculation",
  plan: "상수가 든 점을 먼저 옮겨 옮긴 점의 좌표를 쓰고, 그 좌표를 도형의 방정식에 대입해 상수를 구한다.",
  why: "도형 위에 있는 것은 옮긴 점이다 — 옮기기 전 점을 대입하면 옮기지 않은 도형과의 관계를 구하게 된다.",
  concepts: [1],
  pre: [],
  bundle: "점",
  prompt: [
    `${HEAD} 직선 $@$ 위에 있을 때, 상수 $a$의 값은?`,
    `${HEAD} 원 $@$ 위에 있을 때, 양수 $a$의 값은?`,
    `${HEAD} 원 $@$ 위에 있을 때, 모든 상수 $a$의 값의 합은?`,
    `${HEAD} 원 $@$ 위에 있을 때, 모든 상수 $a$의 값의 곱은?`,
    `${HEAD} 원 $@$ 위에 있을 때, 실수 $a$의 최솟값은?`,
  ],
  args: [],
  more: {
    domain:
      "옮김 (m, n) 은 −4 ~ 4 이고 0 이 아니다 · 점의 다른 좌표 −5 ~ 5(0 아님) · 옮긴 점은 축 위가 아니다 · 직선 px + qy + c = 0(1 ≤ p ≤ 4 · q ≠ 0 · 서로소 · |c| ≤ 9) · 원은 중심 −3 ~ 3 · r² 2 ~ 30(앞 차시가 쓴 원은 뺀다) · a 의 값은 0 이 아닌 정수(절댓값 12 이하) · 답은 0 이 아니고 절댓값 30 이하",
    when: "옮기기 전 점을 대입한 값 · 거꾸로 옮긴 값 · m, n 을 맞바꾼 값 · x 만 · y 만 옮긴 값 · (원) 음수인 값 · 합과 곱을 바꾼 값 가운데 서로 다른 넷이 정답과 다르고, 옮기기 전 점의 값이 있다.",
    branch: BRANCH.join(" / "),
    load: "점의 평행이동 · 직선 · 원의 방정식에 대입",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, , , , m, n, f1, f2, f3] = a;
      const fig =
        br === 0
          ? `${[Math.abs(f1), Math.abs(f2)].sort((x, y) => x - y).join(",")},${Math.abs(f3)}`
          : `${f3}`;
      return [`h2f18:on:${br}|${moveKey(m, n)}|${fig}`];
    },
    count: 8,
    audit(...a) {
      const got = byText(formOf(a[0], a[2]), slotsOf(...a));
      return got.answer !== solve(...a).value && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(점을 옮김)을 빼면 옮기기 전 점을 대입한 값
    drop: (...a) => `$${solve(...a).slips[0]![1]}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, side, ask, gg, m, n, f1, f2, f3] = g;
    const s = solve(...g);
    const P = pointText(side, gg);
    const moved =
      side === 0
        ? `(${plusText("a", m)}, ${plusText(gg, n)})`
        : `(${plusText(gg, m)}, ${plusText("a", n)})`;
    const fixed = side === 0 ? gg + n : gg + m;
    const movedShort =
      side === 0
        ? `(${plusText("a", m)}, ${fixed})`
        : `(${fixed}, ${plusText("a", n)})`;
    // 실수로 대입한 점(정한 좌표는 셈한 수로 — 정리되지 않은 «-4+3» 을 남기지 않는다)
    const back = (dm: number, dn: number) =>
      side === 0
        ? `(${dm ? plusText("a", dm) : "a"}, ${gg + dn})`
        : `(${gg + dm}, ${dn ? plusText("a", dn) : "a"})`;
    const reason: Record<string, string> = {
      still: `평행이동하기 전의 점 $${P}$를 그대로 대입하였다.`,
      reverse: `점을 반대 방향으로 옮겨 $${back(-m, -n)}$를 대입하였다.`,
      swap: `$x$축 · $y$축의 방향으로 옮기는 양을 맞바꾸어 $${back(n, m)}$를 대입하였다.`,
      xOnly: `$x$좌표만 옮기고 $y$좌표는 그대로 두어 $${back(m, 0)}$를 대입하였다.`,
      yOnly: `$y$좌표만 옮기고 $x$좌표는 그대로 두어 $${back(0, n)}$를 대입하였다.`,
      other: `두 값 가운데 큰 값을 골랐다.`,
      yBack: `$y$축의 방향으로 거꾸로 옮겨 $${back(m, -n)}$를 대입하였다.`,
      xBack: `$x$축의 방향으로 거꾸로 옮겨 $${back(-m, n)}$를 대입하였다.`,
      kind:
        ask === 1
          ? `두 값의 합 대신 곱을 구하였다.`
          : `두 값의 곱 대신 합을 구하였다.`,
      center: `원의 중심을 $${pt(-f1, -f2)}$로 부호를 바꾸어 읽었다.`,
    };
    const wrong: Wrong[] = shown(...g).map(([k, w]) => [`$${w}$`, reason[k]!]);
    const steps: string[] = [
      `점 $${P}$를 ${moveText(m, n)} 평행이동한 점은 $${moved}$, 곧 $${movedShort}$이다.`,
    ];
    if (br === 0) {
      const [p, q, c] = [f1, f2, f3];
      const [ca, cf, add] = side === 0 ? [p, q, m] : [q, p, n];
      // 계수가 1 이면 괄호 없이
      const aPart =
        ca === 1 ? plusText("a", add) : times(ca, `(${plusText("a", add)})`);
      const fPart = cf * fixed;
      const subst =
        side === 0
          ? `${aPart}${signed(fPart)}${signed(c)}`
          : `${fPart}${aPart.startsWith("-") ? aPart : `+${aPart}`}${signed(c)}`;
      const rhs = -c - fPart - ca * add;
      const ans = s.value;
      steps.push(
        `이 점이 직선 $${lineOf(p, q, c)}$ 위에 있으므로 $${subst}=0$이다.`,
        ca === 1
          ? `정리하면 $a=${ans}$이다.`
          : `정리하면 $${times(ca, "a")}=${rhs}$이므로 $a=${ans}$이다.`,
      );
    } else {
      const [h, j, R] = [f1, f2, f3];
      const [ch, cf, add] = side === 0 ? [h, j, m] : [j, h, n];
      const inner = plusText("a", add - ch);
      const u = fixed - cf;
      const sq = R - u * u;
      const sr = Math.round(Math.sqrt(sq));
      const [r1, r2] = s.r as [number, number];
      const sqPart = `(${inner})^{2}`;
      const uPart = `${par(u)}^{2}`;
      steps.push(
        side === 0
          ? `이 점이 원 $${circleText(h, j, R)}$ 위에 있으므로 $${sqPart}+${uPart}=${R}$이다.`
          : `이 점이 원 $${circleText(h, j, R)}$ 위에 있으므로 $${uPart}+${sqPart}=${R}$이다.`,
        `$${sqPart}=${sq}$에서 $${inner}=${sr}$ 또는 $${inner}=${-sr}$이므로 $a=${r1}$ 또는 $a=${r2}$이다.`,
        ask === 0
          ? `이 가운데 양수는 $a=${s.value}$이다.`
          : ask === 3
            ? `따라서 실수 $a$의 최솟값은 $${s.value}$이다.`
            : ask === 1
              ? `따라서 모든 $a$의 값의 합은 $${r1}+${par(r2)}=${s.value}$이다.`
              : `따라서 모든 $a$의 값의 곱은 $${r1}\\times ${par(r2)}=${s.value}$이다.`,
      );
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, ask),
      slots: slotsOf(...g),
      answer: `$${s.value}$`,
      wrong,
      steps,
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    return res(num(got.answer), ...got.roots.map((r) => [eq("a", r)]));
  },
});

/** 인쇄된 점 · 옮김 · 도형으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const P = slots[0]!.trim();
  const mx = /^\(a, (-?\d+)\)$/.exec(P);
  const my = /^\((-?\d+), a\)$/.exec(P);
  need(!!mx || !!my, "점을 읽을 수 없습니다.");
  const side = mx ? 0 : 1;
  const gg = Number((mx ?? my)![1]);
  const [m, n] = [Number(slots[1]), Number(slots[2])];
  need(Number.isInteger(m) && Number.isInteger(n), "옮김을 읽을 수 없습니다.");
  // 옮긴 점: 상수 쪽은 a + (더하는 양), 다른 쪽은 정한 수
  const add = side === 0 ? m : n;
  const fixed = side === 0 ? gg + n : gg + m;
  let roots: number[];
  if (form === 0) {
    const [p, q, c] = readLine(slots[3]!);
    const [ca, cf] = side === 0 ? [p, q] : [q, p];
    need(ca !== 0, "상수의 계수가 0 입니다.");
    roots = [(-c - cf * fixed) / ca - add];
  } else {
    const c = readEq(slots[3]!.trim());
    const [ch, cf] = side === 0 ? [c.h, c.k] : [c.k, c.h];
    const w = c.r2 - (fixed - cf) ** 2;
    need(w > 0, "옮긴 점이 원 위에 올 수 없습니다.");
    const s = Math.sqrt(w);
    roots = [ch - add - s, ch - add + s];
  }
  const [r1, r2] = roots as [number, number];
  const answer =
    form === 0
      ? r1
      : form === 1
        ? Math.max(r1, r2)
        : form === 2
          ? r1 + r2
          : form === 3
            ? r1 * r2
            : Math.min(r1, r2);
  return { answer, roots };
}
