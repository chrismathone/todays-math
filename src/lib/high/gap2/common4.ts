/**
 * 고등 보강 4차 — 공통수학1 두 유형 (2026-12-25). 시험지 · 어려운 문제집에 대어 보아 은행에 없던 것.
 * 번호는 111번부터다. 객관식과 단답만 낸다(고등 서술형은 승인 명부에 묶여 있다).
 *
 * 🔴 발문은 답을 정하는 값(`facts`)만으로 짓는다 — 값이 같은 두 변형이 글자만 달라 실리지 않게.
 */
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { distractorsByValue, type Valued } from "../gap/algebraCalculusB";
import { q, qAdd, qMul, qSub, qTex, qValue, type Q } from "../numbers";
import { $, attempt, pickOne, randInt } from "../pick";
import { factorParen, factorTex } from "../poly";
import { eul, eun, ro } from "../josa";
import type { HighTypeEntry } from "../types";

const qv = (x: Q): Valued => [qTex(x), qValue(x)] as const;
/** `k` 를 곱하는 계수 — `\dfrac{2}{3}` · `-3` · 1 은 쓰지 않는다. */
const coefTex = (c: Q) => (c.n === c.d ? "" : c.n === -c.d ? "-" : qTex(c));
const plus = (k: number) => (k < 0 ? `${k}` : `+${k}`);
/** `\sqrt{n}` — 제곱수면 수로, 제곱인수는 밖으로. */
function rootTex(n: number): string {
  let [out, inside] = [1, n];
  for (let f = 2; f * f <= inside; f += 1)
    while (inside % (f * f) === 0) {
      inside /= f * f;
      out *= f;
    }
  if (inside === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${inside}}`;
}

// ───────────────────────────── H1-111 P(x){P(x)-k} 가 나누어떨어질 조건 ─────────────────────────────

function divisibleProduct(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const r = randInt(rng, -3, 5);
    const a = randInt(rng, -3, 5);
    const b = randInt(rng, -3, 5);
    if (new Set([r, a, b]).size < 3 || a > b) return null;
    const k = pickOne(rng, [-12, -8, -6, -4, -3, -2, 2, 3, 4, 6, 8, 12]);
    const m = randInt(rng, -2, 6);
    if ([r, a, b].includes(m)) return null;
    const form = pickOne(rng, [0, 0, 1, 2]);
    // 세 경우 — (P(a), P(b)) = (0, k) · (k, 0) · (k, k). (0, 0) 은 근이 셋이라 버린다.
    const c1 = q(k, (b - r) * (b - a));
    const c2 = q(k, (a - r) * (a - b));
    const c3 = q(-k, (r - a) * (r - b));
    const at1 = qMul(c1, q((m - r) * (m - a)));
    const at2 = qMul(c2, q((m - r) * (m - b)));
    const at3 = qAdd(qMul(c3, q((m - a) * (m - b))), q(k));
    for (const c of [c1, c2, c3, at1, at2, at3]) if (c.d > 6) return null;
    const total = qAdd(qAdd(at1, at2), at3);
    const lead = qAdd(qAdd(c1, c2), c3);
    const ats = [at1, at2, at3];
    const best = ats.reduce((x, y) => (qValue(y) > qValue(x) ? y : x));
    if (new Set(ats.map(qValue)).size < 3) return null;
    const ans = form === 0 ? total : form === 1 ? lead : best;
    if (ans.n === 0) return null;
    const ask =
      form === 0
        ? `$P(${m})$의 값의 합`
        : form === 1
          ? `$x^{2}$의 계수의 합`
          : `$P(${m})$의 값 중 가장 큰 값`;
    const cands: Valued[] =
      form === 0
        ? [
            qv(qAdd(at1, at2)), // (k, k) 를 빠뜨린 값
            qv(qSub(total, qMul(q(2), at3))), // P(r)=0 에서 c 의 부호를 거꾸로 셈한 값
            qv(at3),
            qv(qAdd(at1, at3)),
            qv(qAdd(total, q(k))),
          ]
        : form === 1
          ? [
              qv(qAdd(c1, c2)), // (k, k) 를 빠뜨린 값
              qv(qSub(lead, qMul(q(2), c3))), // 부호를 거꾸로 셈한 값
              qv(c3),
              qv(qMul(lead, q(-1))),
              qv(qAdd(c1, c3)),
            ]
          : [
              ...ats.filter((x) => x !== best).map(qv), // 다른 경우의 값
              qv(total),
              qv(qAdd(best, q(k))),
              qv(qSub(qMul(q(2), at3), best)),
            ];
    const distractors = distractorsByValue(rng, qTex(ans), qValue(ans), cands);
    if (!distractors) return null;
    const P = (c: Q, x1: number, x2: number, tail = "") =>
      `${coefTex(c)}${factorParen(x1)}${factorParen(x2)}${tail}`;
    return {
      content: [
        `다음 조건을 만족시키는 모든 이차다항식 $P(x)$에 대하여 ${ask}을 구하시오.`,
        `(가) $P(x)$는 $${factorTex(r)}$${ro(factorTex(r))} 나누어떨어진다.`,
        `(나) $P(x)\\{P(x)${plus(-k)}\\}$는 $${factorParen(a)}${factorParen(b)}$${ro(factorParen(b))} 나누어떨어진다.`,
      ].join("\n"),
      answer: $(qTex(ans)),
      distractors,
      solution: [
        `(나)에서 $P(${a})\\{P(${a})${plus(-k)}\\}=0$, $P(${b})\\{P(${b})${plus(-k)}\\}=0$이므로 $P(${a})$, $P(${b})$${eun(`P(${b})`)} 각각 $0$ 또는 $${k}$이다.`,
        `$P(${a})=P(${b})=0$이면 $P(x)$가 서로 다른 세 일차식으로 나누어떨어지므로 이차다항식이 아니다.`,
        `$P(${a})=0$, $P(${b})=${k}$일 때 $P(x)=c${factorParen(r)}${factorParen(a)}$에서 $c=${qTex(c1)}$이므로 $P(x)=${P(c1, r, a)}$`,
        `$P(${a})=${k}$, $P(${b})=0$일 때 $P(x)=c${factorParen(r)}${factorParen(b)}$에서 $c=${qTex(c2)}$이므로 $P(x)=${P(c2, r, b)}$`,
        `$P(${a})=P(${b})=${k}$일 때 $P(x)=c${factorParen(a)}${factorParen(b)}${plus(k)}$이고 $P(${r})=0$에서 $c=${qTex(c3)}$이므로 $P(x)=${P(c3, a, b, plus(k))}$`,
        form === 1
          ? `따라서 $x^{2}$의 계수의 합은 $${qTex(c1)}+${par(c2)}+${par(c3)}=${qTex(lead)}$`
          : `$P(${m})$의 값은 차례로 $${qTex(at1)}$, $${qTex(at2)}$, $${qTex(at3)}$이므로 구하는 값은 $${qTex(ans)}$이다.`,
      ].join("\n"),
      difficulty: "심화상",
      facts: { r, a, b, k, m: form === 1 ? 0 : m, form },
    };
  }, 3000);
}
const par = (x: Q) => (x.n < 0 ? `\\left(${qTex(x)}\\right)` : qTex(x));

// ───────────────────────────── H1-112 두 이차함수와 실근의 개수 h(t) ─────────────────────────────

function rootCount(rng: Rng): GapBody {
  return attempt((): GapBody | null => {
    const p = randInt(rng, -3, 6);
    const m = randInt(rng, -6, 6);
    const M = m + randInt(rng, 3, 12);
    // `+0` 이 지면에 남지 않게 — 축 · 최솟값 · 최댓값은 0 이 아니다.
    if (p === 0 || m === 0 || M === 0) return null;
    const form = pickOne(rng, [0, 0, 1, 2]);
    const c = randInt(rng, -3, 7);
    if (c === p) return null;
    const S = 3 * p;
    const d = c - p;
    const f = `$f(x)$`;
    const head = [
      `이차항의 계수가 $1$인 이차함수 ${f}와 이차항의 계수가 $-1$인 이차함수 $g(x)$에 대하여 $x$에 대한 방정식 $\\{f(x)-t\\}\\{g(x)-t\\}=0$의 서로 다른 실근의 개수를 $h(t)$라 하자. 두 함수 $f(x)$, $g(x)$가 다음 조건을 만족시킨다.`,
      `(가) $f(x)$의 최솟값은 $${m}$, $g(x)$의 최댓값은 $${M}$이다.`,
      `(나) $${m}<t<${M}$에서 $h(t)$의 최솟값은 $2$이다.`,
    ];
    const axis = [
      `두 그래프의 축이 다르면 $${m}<t<${M}$일 때 $f(x)=t$, $g(x)=t$의 공통인 근은 많아야 하나이므로 $h(t)\\ge 3$이다.`,
      `(나)에서 두 그래프의 축이 같으므로 축을 $x=p$라 하면 $f(x)=(x-p)^{2}${plus(m)}$, $g(x)=-(x-p)^{2}${plus(M)}$`,
    ];
    if (form === 2) {
      // (다) 없이 — h(t)=4 인 정수 t 의 개수
      const mid = (m + M) / 2;
      const inside = M - m - 1;
      const ans = inside - (Number.isInteger(mid) ? 1 : 0);
      if (ans <= 0) return null;
      const nums = [
        inside, // h(t)=2 인 자리를 빼지 않은 값
        inside + 2, // 양 끝을 넣은 값
        ans - 1,
        ans + 1,
        ans + 2,
        ans - 2,
      ];
      const cands: Valued[] = nums
        .filter((v) => v > 0)
        .map((v) => [`${v}`, v] as const);
      const distractors = distractorsByValue(rng, String(ans), ans, cands);
      if (!distractors) return null;
      return {
        content: [
          ...head,
          `$h(t)=4$를 만족시키는 정수 $t$의 개수를 구하시오.`,
        ].join("\n"),
        answer: $(ans),
        distractors,
        solution: [
          ...axis,
          `$${m}<t<${M}$일 때 $f(x)=t$의 근은 $p\\pm\\sqrt{t${plus(-m)}}$, $g(x)=t$의 근은 $p\\pm\\sqrt{${M}-t}$이다.`,
          `두 방정식의 근이 같아지는 것은 $t${plus(-m)}=${M}-t$, 즉 $t=${qTex(q(m + M, 2))}$일 때뿐이고 그때 $h(t)=2$, 나머지에서 $h(t)=4$이다.`,
          `$${m}<t<${M}$인 정수 $t$는 $${inside}$개${Number.isInteger(mid) ? `이고 그중 $t=${mid}$${eul(String(mid))} 빼면` : "이므로"} 구하는 개수는 $${ans}$이다.`,
        ].join("\n"),
        difficulty: "심화상",
        facts: { m, M, form },
      };
    }
    const third = `(다) 방정식 $\\{f(x)${plus(-m)}\\}\\{g(x)${plus(-m)}\\}=0$의 서로 다른 실근의 합은 $${S}$이다.`;
    const find = [
      `$f(x)=${m}$의 근은 $x=p$, $g(x)=${m}$의 근은 $x=p\\pm ${rootTex(M - m)}$이므로 (다)에서 $3p=${S}$, $p=${p}$`,
    ];
    if (form === 0) {
      const ans = 2 * d * d + m - M;
      if (ans === 0) return null;
      const wrongP = S / 2; // 실근의 합을 2p 로 본 값
      const cands: Valued[] = [
        [`${m + M}`, m + M], // f(c)+g(c)
        [`${2 * d * d - m + M}`, 2 * d * d - m + M], // 부호를 거꾸로 둔 값
        [`${d * d + m - M}`, d * d + m - M], // 이차항을 한 번만 센 값
        [`${2 * (c - wrongP) ** 2 + m - M}`, 2 * (c - wrongP) ** 2 + m - M],
        [`${ans + 2}`, ans + 2],
      ];
      const distractors = distractorsByValue(
        rng,
        String(ans),
        ans,
        cands.filter(([, v]) => Number.isInteger(v)),
      );
      if (!distractors) return null;
      return {
        content: [...head, third, `$f(${c})-g(${c})$의 값을 구하시오.`].join(
          "\n",
        ),
        answer: $(ans),
        distractors,
        solution: [
          ...axis,
          ...find,
          `$f(${c})-g(${c})=2\\times(${c}${plus(-p)})^{2}${plus(m)}-${par(q(M))}=${ans}$`,
        ].join("\n"),
        difficulty: "심화상",
        facts: { p, m, M, c, form },
      };
    }
    const ans = M - d * d;
    if (ans === 0) return null;
    const wrongP = S / 2;
    const cands: Valued[] = [
      [`${M + d * d}`, M + d * d], // 이차항의 부호를 놓친 값
      [`${m - d * d}`, m - d * d], // 최댓값 대신 최솟값을 쓴 값
      [`${M - (c - wrongP) ** 2}`, M - (c - wrongP) ** 2], // 실근의 합을 2p 로 본 값
      [`${m + d * d}`, m + d * d], // f(c)
      [`${ans + 1}`, ans + 1],
    ];
    const distractors = distractorsByValue(
      rng,
      String(ans),
      ans,
      cands.filter(([, v]) => Number.isInteger(v)),
    );
    if (!distractors) return null;
    return {
      content: [...head, third, `$g(${c})$의 값을 구하시오.`].join("\n"),
      answer: $(ans),
      distractors,
      solution: [
        ...axis,
        ...find,
        `$g(${c})=-(${c}${plus(-p)})^{2}${plus(M)}=${ans}$`,
      ].join("\n"),
      difficulty: "심화상",
      facts: { p, m, M, c, form },
    };
  }, 3000);
}

export const GAP2_COMMON_4: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "나머지와 인수정리(2)",
    "H1-111",
    "P(x){P(x)-k}가 나누어떨어질 조건으로 다항식 정하기",
    divisibleProduct,
  ),
  gapEntry(
    "공통수학1",
    "이차방정식과 이차함수의 관계",
    "H1-112",
    "두 이차함수와 실근의 개수 h(t)",
    rootCount,
  ),
];
