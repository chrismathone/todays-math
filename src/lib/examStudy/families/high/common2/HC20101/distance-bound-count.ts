/**
 * 1-19 ★ 두 점 사이의 거리가 주어진 범위에 있도록 하는 정수 a 의 개수 (심화하 · 객관식 · 그림 없음 — 문자가 든 점). 설계 §1 #19.
 *
 * 판단 둘: ① 거리의 부등식은 양변이 음이 아니므로 제곱하여 (a−m)² 의 부등식으로 바꾼다(한 좌표의 차의 제곱을 뺀다).
 * ② t=a−m 의 정수를 셀 때 경계가 정수인지(등호가 있는지) · 무리수인지를 갈라 |t| 의 상한을 정하고, 아래쪽 범위가 있으면
 * 안쪽의 정수를 뺀다.
 * 갈래: 경계가 정수이고 등호가 있다 / 경계가 정수이고 등호가 없다 / 경계가 무리수 / 거리가 두 값 사이.
 *
 * 같은 수: 평행이동(m) · 좌표의 맞바꿈 · 차의 부호를 지우면 (한 좌표의 차의 제곱, 경계의 제곱들, 등호)가 남는다.
 * 오답: 등호를 반대로 · 한 좌표의 차의 제곱을 빼지 않음 · t≥0 쪽만 · t=0 을 빠뜨림 · 안쪽 범위를 빼지 않음 · 안쪽 경계를
 * 반대로. 설명대로 다시 센 값이 보기의 수와 같은지 `audit` 이 센다.
 */
import { E, eq, int, need, product, res } from "../../check";
import { aim, seat } from "../../more";
import { sgn } from "../../mp";
import { spec, type Fact, type Wrong } from "../../spec";
import { P, isSquare, pick, rt, wr } from "./kit";

const KEY = "distance-bound-count";
/**
 * side 0: A(a, c) — B(m, o) · side 1: A(c, a) — B(o, m). mode 0: AB ≤ d · 1: AB < d · 2: d₁ < AB ≤ d.
 * K 는 d² , L 은 d₁²(mode 2 만).
 */
type Args = [side: number, c: number, m: number, o: number, mode: number, K: number, L: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const MID = [-3, -2, -1, 1, 2, 3];
const BRANCH = [
  "경계가 정수이고 등호가 있다",
  "경계가 정수이고 등호가 없다",
  "경계가 무리수",
  "거리가 두 값 사이",
];

/** t² ≤ R(strict 면 <) 인 정수 t 의 |t| 의 상한 */
const lim = (r: number, strict: boolean) => {
  if (r < 0) return -1;
  const f = Math.floor(Math.sqrt(r) + 1e-9);
  return strict && f * f === r ? f - 1 : f;
};
/** t² ≤ R(strict 면 <) 인 정수 t 의 개수 */
const cnt = (r: number, strict: boolean) => {
  const m = lim(r, strict);
  return m < 0 ? 0 : 2 * m + 1;
};
/** 정답: 조건을 만족하는 정수 a 의 개수 */
function countOf(...a: Args) {
  const [, c, , o, mode, K, L] = a;
  const e2 = (c - o) ** 2;
  if (mode < 2) return cnt(K - e2, mode === 1);
  // L < AB² ≤ K: 바깥 개수에서 t² ≤ L − e² 인 개수를 뺀다
  return cnt(K - e2, false) - cnt(L - e2, false);
}
/** 다른 길: 정수 a 를 차례로 넣어 거리의 제곱으로 센다 */
function brute(...a: Args) {
  const [side, c, m, o, mode, K, L] = a;
  let n = 0;
  for (let v = -60; v <= 60; v++) {
    const [x, y, bx, by] = side === 0 ? [v, c, m, o] : [c, v, o, m];
    const d2 = (x - bx) ** 2 + (y - by) ** 2;
    if (mode === 0 ? d2 <= K : mode === 1 ? d2 < K : L < d2 && d2 <= K) n++;
  }
  return n;
}

/** 오답 — 값 · 까닭 · 설명대로 다시 센 값 */
function slips(...a: Args) {
  const [, c, , o, mode, K, L] = a;
  const e2 = (c - o) ** 2;
  const R2 = K - e2;
  const strict = mode === 1;
  const out: { v: number; why: string; again: number }[] = [];
  const t = `t`;
  if (mode < 2) {
    const m = lim(R2, strict);
    if (isSquare(R2))
      out.push({
        v: cnt(R2, !strict),
        why: strict
          ? `$${t}^2<${R2}$를 $${t}^2\\le ${R2}$로 보아 $${t}=\\pm${Math.sqrt(R2)}$까지 세었다.`
          : `$${t}^2\\le ${R2}$를 $${t}^2<${R2}$로 보아 $${t}=\\pm${Math.sqrt(R2)}$를 빼었다.`,
        again: 2 * (strict ? m + 1 : m - 1) + 1,
      });
    out.push({
      v: cnt(K, strict),
      why: `$(${c}-${wr(o)})^2=${e2}$을 빼지 않고 $${t}^2${strict ? "<" : "\\le"} ${K}$로 세었다.`,
      again: 2 * lim(K, strict) + 1,
    });
    if (!isSquare(R2))
      out.push({
        v: 2 * (m + 1) + 1,
        why: `$\\sqrt{${R2}}$를 $${m + 1}$로 올려 어림하여 $${t}=\\pm${m + 1}$까지 세었다.`,
        again: 2 * (lim(R2, false) + 1) + 1,
      });
    if (2 * R2 + 1 <= 30)
      out.push({
        v: strict ? 2 * R2 - 1 : 2 * R2 + 1,
        why: `$${t}^2${strict ? "<" : "\\le"} ${R2}$에서 제곱근을 구하지 않고 $|${t}|${strict ? "<" : "\\le"} ${R2}$인 정수를 세었다.`,
        again: 2 * (strict ? R2 - 1 : R2) + 1,
      });
    // 재검토 14 — 정답이 ① · ⑤ 에도 서도록 큰 쪽 · 작은 쪽의 실수를 하나씩 더한다
    out.push({
      v: cnt(K + e2, strict),
      why: `$(${c}-${wr(o)})^2=${e2}$을 이항할 때 부호를 바꾸지 않아 $${t}^2${strict ? "<" : "\\le"} ${K}+${e2}=${K + e2}$로 세었다.`,
      again: 2 * lim(K + e2, strict) + 1,
    });
    {
      // 거리의 제곱이 아니라 거리에서 좌표의 차를 빼어 |t| ≤ √K − |c − o| 로 봄
      const gap = Math.sqrt(K) - Math.abs(c - o);
      const exact = Math.abs(gap - Math.round(gap)) < 1e-12;
      const lim0 = strict && exact ? Math.round(gap) - 1 : Math.floor(gap + (exact ? 1e-12 : 0));
      if (gap > 0)
        out.push({
          v: 2 * lim0 + 1,
          why: `거리의 제곱 대신 거리에서 좌표의 차 $${Math.abs(c - o)}$를 빼어 $|${t}|${strict ? "<" : "\\le"} ${rt(K)}-${Math.abs(c - o)}$인 정수를 세었다.`,
          again: (() => {
            let k = 0;
            for (let s = -30; s <= 30; s++) if (strict ? Math.abs(s) < gap - 1e-12 : Math.abs(s) <= gap + 1e-12) k++;
            return k;
          })(),
        });
    }
    out.push({
      v: m + 1,
      why: `$${t}\\ge 0$인 쪽만 세어 음수인 $${t}$를 빠뜨렸다.`,
      again: m + 1,
    });
    out.push({
      v: 2 * m,
      why: `$${t}=0$을 빠뜨리고 $${t}=\\pm1$부터 $${t}=\\pm${m}$까지만 세었다.`,
      again: 2 * m,
    });
    return out;
  }
  const R1 = L - e2;
  const [m2, m1] = [lim(R2, false), lim(R1, false)];
  out.push({
    v: cnt(R2, false),
    why: `아래쪽 조건 $${R1}<${t}^2$을 쓰지 않고 $${t}^2\\le ${R2}$만 세었다.`,
    again: 2 * m2 + 1,
  });
  if (isSquare(R1))
    out.push({
      v: cnt(R2, false) - cnt(R1, true),
      why: `$${R1}<${t}^2$을 $${R1}\\le ${t}^2$으로 보아 $${t}=\\pm${Math.sqrt(R1)}$까지 남겼다.`,
      again: 2 * m2 + 1 - (2 * (m1 - 1) + 1),
    });
  out.push({
    v: cnt(K, false) - cnt(L, false),
    why: `$(${c}-${wr(o)})^2=${e2}$을 빼지 않고 $${L}<${t}^2\\le ${K}$로 세었다.`,
    again: 2 * lim(K, false) + 1 - (2 * lim(L, false) + 1),
  });
  out.push({
    v: m2 - m1,
    why: `$${t}>0$인 쪽만 세어 음수인 $${t}$를 빠뜨렸다.`,
    again: m2 - m1,
  });
  return out;
}
const distinct = (...a: Args) => {
  const seen = new Set<number>([countOf(...a)]);
  return slips(...a).filter((s) => s.v > 0 && !seen.has(s.v) && !!seen.add(s.v));
};
/** `aim` 이 세울 정답 번호의 자리(0 ~ 4 — 정답보다 작은 보기의 수) */
const place = (...a: Args) => {
  const n = countOf(...a);
  const v = distinct(...a).map((s) => s.v);
  const lo = v.filter((x) => x < n).length;
  const hi = v.length - lo;
  return Math.max(4 - hi, Math.min(seat([...a]), lo));
};
const branchOf = (...a: Args) => {
  const [, c, , o, mode, K] = a;
  if (mode === 2) return 3;
  return isSquare(K - (c - o) ** 2) ? (mode === 1 ? 1 : 0) : 2;
};
const keyOf = (...a: Args) => {
  const [, c, , o, mode, K, L] = a;
  return `bound:${(c - o) ** 2}:${mode}:${K}:${mode === 2 ? L : 0}`;
};
/** |t| ≤ m 의 까닭 한 줄(경계가 정수인지 · 무리수인지) */
function why(r: number, strict: boolean, x: string) {
  const rel = strict ? "<" : "\\le";
  const m = lim(r, strict);
  if (isSquare(r))
    return `$${x}^2${rel} ${r}$에서 $-${Math.sqrt(r)}${rel} ${x}${rel} ${Math.sqrt(r)}$이므로 정수 $${x}$는 $-${m}$부터 $${m}$까지 $${2 * m + 1}$개이다.`;
  return `$${x}^2${rel} ${r}$에서 $-\\sqrt{${r}}${rel} ${x}${rel} \\sqrt{${r}}$이고 $${m}<\\sqrt{${r}}<${m + 1}$이므로 정수 $${x}$는 $-${m}$부터 $${m}$까지 $${2 * m + 1}$개이다.`;
}

export const distanceBoundCount = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화하",
  title: "거리가 주어진 범위에 있도록 하는 정수의 개수",
  ability: "reasoning",
  plan: "거리의 부등식의 양변을 제곱하여 한 좌표의 차의 제곱에 대한 부등식으로 바꾸고, 경계가 정수인지 · 등호가 있는지 · 아래쪽 범위가 있는지를 갈라 정수의 개수를 센다.",
  why: "거리의 부등식을 제곱으로 바꾸는 판단과, 경계와 등호를 따라 정수를 세는 판단이 함께 든다. 아래쪽 범위가 있으면 안쪽의 정수를 빼야 한다.",
  concepts: [2],
  pre: ["HC10226"],
  prompt: [
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$ 사이의 거리가 $@$ 이하가 되도록 하는 정수 $a$의 개수는?`,
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$ 사이의 거리가 $@$보다 작도록 하는 정수 $a$의 개수는?`,
    `좌표평면 위의 두 점 $${P("A")}(a, @)$, $${P("B")}(@, @)$ 사이의 거리가 $@$보다 크고 $@$ 이하가 되도록 하는 정수 $a$의 개수는?`,
    `좌표평면 위의 두 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$ 사이의 거리가 $@$ 이하가 되도록 하는 정수 $a$의 개수는?`,
    `좌표평면 위의 두 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$ 사이의 거리가 $@$보다 작도록 하는 정수 $a$의 개수는?`,
    `좌표평면 위의 두 점 $${P("A")}(@, a)$, $${P("B")}(@, @)$ 사이의 거리가 $@$보다 크고 $@$ 이하가 되도록 하는 정수 $a$의 개수는?`,
  ],
  args: [],
  more: {
    domain: "점의 좌표는 0 이 아닌 -6 ~ 6 의 정수(문자의 짝인 좌표는 -3 ~ 3), 거리의 제곱은 100 이하",
    when: "한 좌표의 차가 0 이 아니다. 개수는 3 ~ 15. 아래쪽 범위가 있으면 안쪽에 정수가 있다. 서로 다른 오답 넷 이상.",
    branch: BRANCH.join(" / "),
    load: "경계의 제곱(한 좌표의 차의 제곱을 뺀 것)은 2 ~ 40",
    each: () => {
      const out: Args[] = [];
      for (const side of [0, 1])
        for (const c of R)
          for (const o of R)
            for (const m of MID) {
              const e2 = (c - o) ** 2;
              for (let r2 = 2; r2 <= 40; r2++) {
                const K = r2 + e2;
                if (K > 100) break;
                out.push([side, c, m, o, 0, K, 0], [side, c, m, o, 1, K, 0]);
                for (const r1 of [1, 2, 3, 4, 5, 8, 9, 10])
                  if (r1 < r2 - 2) out.push([side, c, m, o, 2, K, r1 + e2]);
              }
            }
      // 정답이 ① · ⑤ 에 서는 후보는 드물어 고르는 창에 들지 않았다 — 앞으로 세운다(재검토 14)
      const ends = (a: Args) => [0, 4].includes(seat([...a])) && place(...a) === seat([...a]);
      const list = pick(out, KEY, 6000);
      return [...list.filter(ends), ...list.filter((a) => !ends(a))];
    },
    test: (...a) => {
      const [, c, m, o, mode, K, L] = a;
      const e2 = (c - o) ** 2;
      const n = countOf(...a);
      return (
        (e2 === 0 && "한 좌표의 차가 0 이다") ||
        (m === o && "문자의 짝인 좌표가 다른 좌표와 같다") ||
        ((n < 3 || n > 15) && "개수가 맞지 않다") ||
        (mode === 2 && lim(L - e2, false) < 1 && "안쪽 범위에 0 이 아닌 정수가 없다") ||
        (mode === 1 && !isSquare(K - e2) && "경계가 무리수인데 등호가 없다(등호의 판단이 없다)") ||
        ((mode < 2 ? cnt(K, mode === 1) : cnt(K, false) - cnt(L, false)) === n &&
          "한 좌표의 차의 제곱을 빼지 않아도 개수가 같다") ||
        (mode === 2 && cnt(K - e2, false) - cnt(L - e2, true) === n && "안쪽 경계를 반대로 보아도 개수가 같다") ||
        (distinct(...a).length < 4 && "서로 다른 오답이 넷이 안 된다") ||
        // 재검토 14: 정답 번호가 ③ 에 몰렸다 — 조건마다 정한 자리(`seat`)에 정답이 서는 것만(작은 오답 · 큰 오답이 그만큼 있는 것)
        (place(...a) !== seat([...a]) && "정답 번호가 정한 자리에 서지 않는다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    audit(...a) {
      if (brute(...a) !== countOf(...a)) return "정답을 다른 길로 센 값과 다르다";
      for (const s of slips(...a))
        if (s.v !== s.again) return `오답 설명대로 다시 센 값이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make(...a) {
    const [side, c, m, o, mode, K, L] = a;
    const e2 = (c - o) ** 2;
    const n = countOf(...a);
    const x = `a${sgn(-m)}`;
    const sqA = `(${x})^2`;
    const AB = `\\overline{${P("AB")}}`;
    const diff =
      side === 0
        ? `$${AB}^2=${sqA}+(${c}-${wr(o)})^2$이고 $(${c}-${wr(o)})^2=${e2}$이다.`
        : `$${AB}^2=(${c}-${wr(o)})^2+${sqA}$이고 $(${c}-${wr(o)})^2=${e2}$이다.`;
    const steps: string[] = [diff];
    if (mode < 2) {
      const strict = mode === 1;
      const rel = strict ? "<" : "\\le";
      const R2 = K - e2;
      steps.push(
        `$${AB}${rel} ${rt(K)}$의 양변이 음이 아니므로 제곱하여도 부등호의 방향이 같다. $${sqA}+${e2}${rel} ${K}$에서 $${K}-${e2}=${R2}$이므로 $${sqA}${rel} ${R2}$이다.`,
        `$t=${x}$라 하면 ${why(R2, strict, "t")}`,
        `$a=t${sgn(m)}$이므로 정수 $a$는 $${m - lim(R2, strict)}\\le a\\le ${m + lim(R2, strict)}$인 $${n}$개이다.`,
      );
    } else {
      const [R1, R2] = [L - e2, K - e2];
      steps.push(
        `$${rt(L)}<${AB}\\le ${rt(K)}$의 각 변이 양수이므로 제곱하면 $${L}<${sqA}+${e2}\\le ${K}$이다. $${L}-${e2}=${R1}$, $${K}-${e2}=${R2}$이므로 $${R1}<${sqA}\\le ${R2}$이다.`,
        `$t=${x}$라 하면 ${why(R2, false, "t")}`,
        `그 가운데 $${R1}<t^2$을 만족하지 않는 것은 ${why(R1, false, "t")}`,
        `따라서 $${R1}<t^2\\le ${R2}$인 정수 $t$는 $${cnt(R2, false)}-${cnt(R1, false)}=${n}$개이다. $a=t${sgn(m)}$이므로 정수 $a$는 $${m - lim(R2, false)}$ 이상 $${m + lim(R2, false)}$ 이하의 정수 가운데 $${m - lim(R1, false)}$ 이상 $${m + lim(R1, false)}$ 이하인 것을 뺀 $${n}$개이다.`,
      );
    }
    const wrong: Wrong[] = distinct(...a).map((w) => [`$${w.v}$`, w.why]);
    const slots =
      mode < 2 ? [c, m, o, rt(K)] : [c, m, o, rt(L), rt(K)];
    return aim(
      {
        branch: BRANCH[branchOf(...a)]!,
        form: side * 3 + mode,
        slots: side === 0 ? slots : [c, o, m, ...slots.slice(3)],
        answer: `$${n}$`,
        steps,
        wrong,
      },
      seat([...a]),
    );
  },
  check(slots, form) {
    const side = form >= 3 ? 1 : 0;
    const mode = form % 3;
    const sq = (s: string) => int(product(E(s), E(s)));
    // 틀 0 ~ 2: A(a, C), B(M, O) · 틀 3 ~ 5: A(C, a), B(O, M)
    const [C, U, V] = slots.slice(0, 3).map(int);
    const [M, O] = side === 0 ? [U, V] : [V, U];
    const K = sq(slots[mode === 2 ? 4 : 3]!);
    const L = mode === 2 ? sq(slots[3]!) : 0;
    need(K > 0 && L >= 0 && L < K, "거리의 범위가 맞지 않습니다.");
    const n = brute(side, C, M, O, mode, K, L);
    need(n > 0, "정수가 없습니다.");
    // 중간값: 한 좌표의 차의 제곱 · 경계의 제곱 · a 의 범위의 양 끝(평행이동을 따라 바뀐다)
    const e2 = (C - O) ** 2;
    const top = lim(K - e2, mode === 1);
    // 경계의 제곱은 `K-e²=…` 으로 쓴 곳에서만 찾는다(작은 수가 «5개» 같은 다른 자리와 우연히 맞지 않게).
    const facts: Fact[] = [e2, eq(`${K}-${e2}`, K - e2), M - top, M + top];
    if (mode === 2) {
      const low = lim(L - e2, false);
      facts.push(eq(`${L}-${e2}`, L - e2), M - low, M + low);
    }
    return res(E(String(n)), facts);
  },
});
