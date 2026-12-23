/**
 * 기출 보강 2차 — 공통수학 묶음 1(집합 · 경우의 수 · 방정식 · 인수분해 · 합성함수 · 행렬) 20유형.
 *
 * 답은 공식으로 내고, 시험(`gap2Common1.test.ts`)은 발문 글자와 그림의 좌표에서 수를 다시 읽어
 * 전수 열거 · 대입으로 검산한다. 그림은 081 하나다 — 곡선 식의 계수가 곧 자료라, 점선의 자리는
 * 전부 그 식에서 계산한다.
 */
import type { Rng } from "../../elementary/types";
import { type Maker, box, oneOf } from "../../middle/chooseShared";
import {
  cTex,
  listTex,
  nCr,
  nPr,
  pTex,
  sum,
  sumTex,
  timesTex,
} from "../h1Perm";
import { eul, eun, ga, gwa } from "../josa";
import {
  type Surd,
  cTex as complexTex,
  cplx,
  gcd,
  surd,
  surdTex,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  numAnswer,
  nz,
  pickDistractors,
  pickOne,
  plusConst,
  randInt,
} from "../pick";
import {
  evalAt,
  factorParen,
  factorTex,
  fromRoots,
  linTex,
  mul,
  paren,
  polyTex,
  term,
} from "../poly";
import type { HighTypeEntry } from "../types";
import { type GapBody, gapEntry } from "../gap/shared";

const C1 = "공통수학1";
const C2 = "공통수학2";

const range = (lo: number, hi: number): number[] =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const asc = (xs: readonly number[]): number[] => [...xs].sort((a, b) => a - b);
const setTex = (xs: readonly (number | string)[]): string =>
  xs.length === 0 ? "\\varnothing" : `\\{${xs.join(", ")}\\}`;
/** 조건제시법 — 우리말 조건은 수식 밖에 둔다. `head` 는 `A=` 처럼 앞에 붙는 것. */
const builder = (head: string, cond: string): string =>
  `$${head}\\{x\\mid x$는 ${cond}$\\}$`;
const divisors = (n: number): number[] =>
  range(1, n).filter((d) => n % d === 0);
const powTex = (b: number, e: number): string =>
  e === 1 ? `${b}` : `${b}^{${e}}`;

// ───────────────────────────── 001 원소의 개수 ─────────────────────────────

/** 소재 둘과 둘을 함께 부르는 말. */
const PAIRS = [
  ["도자기 체험", "목공 체험", "두 체험"],
  ["배드민턴 강좌", "탁구 강좌", "두 강좌"],
  ["천문대 견학", "박물관 견학", "두 견학"],
  ["독서 토론", "과학 토론", "두 토론"],
] as const;

function unionCount(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 3);
  const [oa, both, ob, out] = attempt(() => {
    const v = [
      randInt(rng, 4, 16),
      randInt(rng, 3, 11),
      randInt(rng, 4, 16),
      randInt(rng, 3, 11),
    ] as const;
    return new Set(v).size === 4 ? v : null;
  });
  const [a, b] = [oa + both, ob + both];
  const u = a + ob + out;
  const union = a + ob;
  const facts = { u, a, b, both, out, mode };
  const cap = "A\\cap B";
  const outC = "A^{C}\\cap B^{C}";
  const outLine = `드모르간의 법칙에서 $${outC}=(A\\cup B)^{C}$`;
  if (mode === 3) {
    const [p, q, two] = pickOne(rng, PAIRS);
    const obj = p.endsWith("좌") ? "를" : "을";
    return {
      content: `학생 $${u}$명 가운데 ${p}${obj} 신청한 학생은 $${a}$명, ${q}${obj} 신청한 학생은 $${b}$명이고, ${two}${obj} 모두 신청한 학생은 $${both}$명이다. ${two} 중 어느 것도 신청하지 않은 학생의 수를 구하시오.`,
      answer: $(out),
      solution: [
        `학생 전체의 집합을 $U$, ${p}${obj} 신청한 학생의 집합을 $A$, ${q}${obj} 신청한 학생의 집합을 $B$라 하자.`,
        `$n(A\\cup B)=n(A)+n(B)-n(${cap})=${a}+${b}-${both}=${union}$`,
        `${two} 중 어느 것도 신청하지 않은 학생의 집합은 $${outC}=(A\\cup B)^{C}$`,
        `따라서 구하는 학생의 수는 $${u}-${union}=${out}$`,
      ].join("\n"),
      difficulty: "응용",
      facts,
    };
  }
  const orC = "A^{C}\\cup B^{C}";
  const given = [
    `$n(U)=${u}$`,
    `$n(A)=${a}$`,
    `$n(B)=${b}$`,
    mode === 0
      ? `$n(${cap})=${both}$`
      : mode === 1
        ? `$n(${outC})=${out}$`
        : `$n(${orC})=${u - both}$`,
  ].join(", ");
  const steps =
    mode === 1
      ? [
          `${outLine}이므로 $n(A\\cup B)=${u}-${out}=${union}$`,
          `$n(A\\cup B)=n(A)+n(B)-n(${cap})$에서 $${union}=${a}+${b}-n(${cap})$`,
          `따라서 $n(${cap})=${a + b}-${union}=${both}$`,
        ]
      : [
          ...(mode === 2
            ? [
                `드모르간의 법칙에서 $${orC}=(${cap})^{C}$이므로 $n(${cap})=${u}-${u - both}=${both}$`,
              ]
            : []),
          `$n(A\\cup B)=n(A)+n(B)-n(${cap})=${a}+${b}-${both}=${union}$`,
          outLine,
          `따라서 $n(${outC})=${u}-${union}=${out}$`,
        ];
  return {
    content: `전체집합 $U$의 두 부분집합 $A$, $B$에 대하여 ${given}일 때, $n(${mode === 1 ? cap : outC})$의 값을 구하시오.`,
    answer: $(mode === 1 ? both : out),
    solution: steps.join("\n"),
    difficulty: mode === 0 ? "기본" : "응용",
    facts,
  };
}

// ───────────────────────────── 004 · 040 원소와 부분집합의 기호 ─────────────────────────────

/** 집합의 원소 — 수이거나 다시 집합. `[]` 는 공집합. */
type El = number | readonly El[];
const elTex = (e: El): string =>
  typeof e === "number" ? String(e) : setTex(e.map(elTex));
const key = (e: El): string =>
  typeof e === "number" ? String(e) : `{${e.map(key).sort().join(",")}}`;
const has = (A: readonly El[], x: El): boolean =>
  A.some((e) => key(e) === key(x));

/** 관계 하나 — `neg` 면 `\notin`·`\not\subset` 로 쓴다. 까닭은 언제나 참인 사실을 적는다. */
function relation(A: readonly El[], x: El, op: "in" | "sub", neg = false) {
  const t = elTex(x);
  const sym = { in: ["\\in", "\\notin"], sub: ["\\subset", "\\not\\subset"] }[
    op
  ];
  let real: boolean;
  let why: string;
  if (op === "in") {
    real = has(A, x);
    const fact = `$${t}${sym[real ? 0 : 1]} A$이다.`;
    if (typeof x === "number")
      why = real
        ? `$${t}$${eun(t)} $A$의 원소이므로 ${fact}`
        : `$${t}$${eun(t)} $A$의 원소가 아니므로 ${fact}`;
    else if (x.length === 0)
      why = real
        ? `공집합 자체가 하나의 원소로 $A$에 들어 있으므로 ${fact}`
        : `공집합 자체는 $A$의 원소가 아니므로 ${fact}`;
    else
      why = real
        ? `집합 $${t}$ 자체가 하나의 원소로 $A$에 들어 있으므로 ${fact}`
        : `집합 $${t}$ 자체는 $A$의 원소가 아니므로 ${fact}`;
  } else if (typeof x === "number") {
    real = false;
    why = `$${t}$${eun(t)} 집합이 아니라 $A$의 원소이므로 $${t}\\in A$로 나타내야 한다.`;
  } else if (x.length === 0) {
    real = true;
    why = "공집합은 모든 집합의 부분집합이므로 $\\varnothing\\subset A$이다.";
  } else {
    const miss = x.find((e) => !has(A, e));
    real = miss === undefined;
    why =
      miss === undefined
        ? `$${t}$의 원소가 모두 $A$에 속하므로 $${t}\\subset A$이다.`
        : `$${elTex(miss)}\\notin A$이므로 $${t}\\not\\subset A$이다.`;
  }
  return { t: `$${t}${sym[neg ? 1 : 0]} A$`, ok: real !== neg, why };
}

/**
 * 공용 `box` 에 하나를 더 지킨다 — 보기 하나의 참거짓만 알아서는 선택지가 하나로 안 좁혀진다.
 * 보기마다, 그 참거짓에 맞는 선택지가 정답 말고도 있어야 한다. 하나짜리 선택지는 둘까지다.
 * (common2 도 같이 쓴다)
 */
export const fairBox: typeof box = (...args) =>
  attempt(() => {
    const body = box(...args);
    const lines = body.content.split("\n");
    const items = lines.flatMap((l) => /^([ㄱ-ㅁ])\. /.exec(l)?.[1] ?? []);
    const options = lines
      .filter((l) => /^[①-⑤] /.test(l))
      .map((l) => ({ mark: l[0], has: l.slice(2).split(", ") }));
    const right = options.find((o) => o.mark === body.answer)?.has ?? [];
    const fair = items.every(
      (j) =>
        options.filter((o) => o.has.includes(j) === right.includes(j)).length >
        1,
    );
    // 하나짜리 선택지가 셋 넘게 늘어서면 두 개짜리 정답이 모양으로 드러난다
    const lone = options.filter((o) => o.has.length === 1).length;
    return fair && lone <= 2 ? body : null;
  }, 2000);

type Rel = ReturnType<typeof relation>;
/** 후보 가운데 달라는 참거짓인 것을 하나 고른다. */
const among =
  (list: readonly Rel[]): Maker =>
  (rng, ok) => {
    const fit = list.filter((r) => r.ok === ok);
    return fit.length === 0 ? null : pickOne(rng, fit);
  };

function sizeRel(A: readonly El[], wrong: readonly number[]): Rel[] {
  const why = `$A$의 원소는 $${A.map(elTex).join("$, $")}$의 $${A.length}$개이므로 $n(A)=${A.length}$이다.`;
  return [A.length, ...wrong].map((n) => ({
    t: `$n(A)=${n}$`,
    ok: n === A.length,
    why,
  }));
}

/** 집합을 원소로 갖는 집합 하나와, 주제마다 하나씩인 보기 짓는 것들. */
function nested(rng: Rng): { A: El[]; makers: Maker[] } {
  const [p, q] = asc(distinctInts(rng, 1, 9, 2)) as [number, number];
  const shapes: El[][] = [
    [[], p, [q]],
    [[], p, [p]],
    [p, q, [p, q]],
    [[], p, q, [p]],
    [[], q, [p], [p, q]],
    [p, [q], [p, q]],
    [[], [p], [p, q]],
  ];
  const A = pickOne(rng, shapes);
  const nums = A.filter((e): e is number => typeof e === "number");
  const sets = A.filter(
    (e): e is readonly El[] => typeof e !== "number" && e.length > 0,
  );
  // 집합 어디에도 안 나온 수를 대면 읽기만 해도 거짓이다 — 나온 수만 쓴다
  const seen = [p, q].filter((n) => JSON.stringify(A).includes(String(n)));
  const pool: El[] = seen.length === 2 ? [[p], [q], [p, q]] : [[p]];
  const subs: Rel[] = [
    relation(A, [A[0]!, A[A.length - 1]!], "sub"),
    relation(A, [A[0]!, A[1]!], "sub"),
    ...pool.filter((s) => !has(A, s)).map((s) => relation(A, [s], "sub")),
  ];
  const count = 2 ** A.length;
  const makers: Maker[] = [
    among([
      relation(A, [], "sub"),
      relation(A, [], "in"),
      relation(A, [], "in", true),
    ]),
    among([relation(A, [[]], "sub"), relation(A, [[]], "in")]),
    among([
      ...seen.map((n) => relation(A, n, "in")),
      ...nums.map((n) => relation(A, n, "sub")),
    ]),
    among(pool.map((s) => relation(A, s, "sub"))),
    among([
      ...pool.map((s) => relation(A, s, "in")),
      ...sets.map((s) => relation(A, s, "in", true)),
    ]),
    among(subs),
    among(sizeRel(A, [A.length - 1, A.length + 1])),
    among(
      [count, count - 1, 2 * count].map((n) => ({
        t: `집합 $A$의 부분집합의 개수는 $${n}$이다.`,
        ok: n === count,
        why: `$A$의 원소가 $${A.length}$개이므로 부분집합의 개수는 $2^{${A.length}}=${count}$이다.`,
      })),
    ),
  ];
  return { A, makers };
}

function symbolsFlat(rng: Rng): GapBody {
  if (rng() < 0.35) {
    const { A, makers } = nested(rng);
    const wrong = rng() < 0.7;
    return {
      ...oneOf(
        rng,
        `집합 $A=${elTex(A)}$에 대하여 다음 중 ${wrong ? "옳지 않은" : "옳은"} 것은?`,
        makers.slice(0, 7),
        !wrong,
        { nested: 1 },
      ),
      difficulty: "응용",
    };
  }
  const kind = randInt(rng, 0, 2);
  const n = pickOne(rng, [6, 8, 10, 14, 15, 16, 21, 22, 27]);
  const m = randInt(rng, 3, 5);
  const size = randInt(rng, 4, 5);
  const [A, shown] =
    kind === 0
      ? ([divisors(n), builder("A=", `$${n}$의 약수`)] as const)
      : kind === 1
        ? ([
            range(1, size).map((i) => i * m),
            builder("A=", `$${size * m}$ 이하의 $${m}$의 배수인 자연수`),
          ] as const)
        : (() => {
            const xs = asc(distinctInts(rng, 1, 12, randInt(rng, 3, 4)));
            return [xs, `$A=${setTex(xs)}$`] as const;
          })();
  const top = A[A.length - 1]!;
  // 원소가 아닌 수는 실제로 헷갈리는 것만 — 약수면 소인수를 나눠 갖는 수와 배수,
  // 배수면 범위를 벗어난 배수. 나열한 집합은 원소들 가까이의 수.
  const near =
    kind === 0
      ? A.filter((d) => d > 1).flatMap((d) => [2 * d, 3 * d])
      : kind === 1
        ? [top + m, top + 2 * m, top + 3 * m]
        : range(A[0]!, top + 1);
  const outside = asc([...new Set(near)]).filter(
    (x) => !A.includes(x) && (kind !== 0 || x <= 2 * n),
  );
  if (outside.length < 3) outside.push(top + 2, top + 3);
  // 보기마다 다른 수를 쓴다 — `18\notin A` 와 `\{6, 18\}\subset A` 가 나란하면 서로 답을 알려 준다
  const far = distinctInts(rng, 0, outside.length - 1, 3).map(
    (i) => outside[i]!,
  );
  const [i1, i2] = asc(distinctInts(rng, 0, A.length - 1, 2)) as [
    number,
    number,
  ];
  const [x, y] = [A[i1]!, A[i2]!];
  // 원소를 다 보여 준 집합에서 «원소가 아닌 수»는 읽기만 하면 지워진다 — 조건으로 준 집합에만 쓴다
  const hidden = kind !== 2;
  const makers: Maker[] = [
    among([
      relation(A, x, "in"),
      ...(hidden ? [relation(A, far[0]!, "in")] : []),
    ]),
    among([
      ...(hidden
        ? [relation(A, far[1]!, "in", true), relation(A, y, "in", true)]
        : []),
      relation(A, y, "sub"),
    ]),
    among([
      relation(A, [x], "sub"),
      relation(A, [x], "in"),
      relation(A, [y], "in"),
    ]),
    among([relation(A, [], "sub"), relation(A, [], "in")]),
    among([
      relation(A, [x, y], "sub"),
      relation(A, asc([y, far[2]!]), "sub"),
      relation(A, asc([x, far[2]!]), "sub"),
    ]),
    among([relation(A, A, "sub"), ...sizeRel(A, [A.length - 1, A.length + 1])]),
  ];
  const wrong = rng() < 0.75;
  const body = oneOf(
    rng,
    `집합 ${shown}에 대하여 다음 중 ${wrong ? "옳지 않은" : "옳은"} 것은?`,
    makers,
    !wrong,
    { nested: 0 },
  );
  return {
    ...body,
    solution:
      kind === 2
        ? body.solution
        : `원소를 나열하면 $A=${setTex(A)}$이다.\n${body.solution}`,
    difficulty: "기본",
  };
}

function symbolsNested(rng: Rng): GapBody {
  const { A, makers } = nested(rng);
  return {
    ...fairBox(
      rng,
      `집합 $A=${elTex(A)}$에 대하여 옳은 것만을 <보기>에서 있는 대로 고른 것은?`,
      makers,
      rng() < 0.6 ? 4 : 5,
    ),
    difficulty: "응용",
  };
}

// ───────────────────────────── 010 같은 집합과의 연산 ─────────────────────────────

function sameUnion(rng: Rng): GapBody {
  const mode = pickOne(rng, [0, 0, 1, 1, 2]);
  const u = randInt(rng, 6, 9);
  const common = randInt(rng, 1, 2);
  const onlyA = randInt(rng, 1, 2);
  const onlyB = randInt(rng, 1, 2);
  const pool = distinctInts(rng, 1, u, common + onlyA + onlyB);
  const both = pool.slice(0, common);
  const A = asc([...both, ...pool.slice(common, common + onlyA)]);
  const B = asc([...both, ...pool.slice(common + onlyA)]);
  const diff = asc(pool.slice(common));
  const rest = u - diff.length;
  const op = mode === 1 ? "\\cap" : "\\cup";
  const k = diff.length + randInt(rng, 2, rest - 1);
  const pick = k - diff.length;
  const ans = mode === 2 ? nCr(rest, pick) : 2 ** rest;
  const eq = `A${op} X=B${op} X`;
  return {
    content: `전체집합 $U=${setTex(range(1, u))}$의 두 부분집합 $A=${setTex(A)}$, $B=${setTex(B)}$에 대하여 $${eq}$${mode === 2 ? `, $n(X)=${k}$` : ""}${mode === 2 ? eul(String(k)) : "를"} 만족시키는 $U$의 부분집합 $X$의 개수를 구하시오.`,
    answer: $(ans),
    solution: [
      `두 집합 $A$, $B$ 가운데 한쪽에만 속하는 원소는 ${listTex(diff)}이다.`,
      mode === 1
        ? `이 원소가 $X$에 속하면 $A\\cap X$, $B\\cap X$ 가운데 한쪽에만 속하게 되므로 어느 것도 $X$에 속하지 않아야 한다.`
        : `이 원소가 $X$에 속하지 않으면 $A\\cup X$, $B\\cup X$ 가운데 한쪽에만 속하게 되므로 모두 $X$에 속해야 한다.`,
      `나머지 $${rest}$개의 원소는 ${mode === 1 ? "$X$에 속하는지가 두 교집합" : "$X$에 속하는지가 두 합집합"}이 같은지에 영향을 주지 않는다.`,
      mode === 2
        ? `$n(X)=${k}$이므로 나머지 원소 가운데 $${pick}$개를 택하면 되고, 구하는 집합 $X$의 개수는 $${cTex(rest, pick)}=${ans}$`
        : `따라서 집합 $X$의 개수는 원소가 $${rest}$개인 집합의 부분집합의 개수와 같으므로 $2^{${rest}}=${ans}$`,
    ].join("\n"),
    difficulty: mode === 2 ? "심화하" : "응용",
    facts: { u, rest, mode },
  };
}

// ───────────────────────────── 017 약수의 집합 ─────────────────────────────

function divisorSets(rng: Rng): GapBody {
  const mode = randInt(rng, 0, 2);
  // 답(2의 거듭제곱)이 한 값에 몰리지 않게 자유로운 원소의 개수를 먼저 고른다
  const free = randInt(rng, 2, 6);
  const { a, b, A, B } = attempt(() => {
    const b = pickOne(
      rng,
      [16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 50, 54, 56, 63],
    );
    const B = divisors(b);
    const a = pickOne(rng, B.slice(1, -1));
    const A = divisors(a);
    if (B.length - A.length !== free || A.length > 4) return null;
    return a === 4 && b === 20 ? null : { a, b, A, B };
  }, 3000);
  const without = 2 ** free;
  const all = 2 ** B.length;
  const cond = [
    "A\\cap X=A",
    "A\\cap X=\\varnothing",
    "A\\cap X\\ne \\varnothing",
  ][mode]!;
  const ans = mode === 2 ? all - without : without;
  return {
    content: `두 집합 ${builder("A=", `$${a}$의 약수`)}, ${builder("B=", `$${b}$의 약수`)}에 대하여 $${cond}$, $B\\cup X=B$를 만족시키는 집합 $X$의 개수를 구하시오.`,
    answer: $(ans),
    solution: [
      `$A=${setTex(A)}$, $B=${setTex(B)}$이고, $B\\cup X=B$에서 $X\\subset B$이다.`,
      ...(mode === 0
        ? [
            `$A\\cap X=A$에서 $A\\subset X$이므로 $A\\subset X\\subset B$이다.`,
            `$X$는 $B$의 부분집합 가운데 $${A.join("$, $")}$${eul(String(a))} 모두 원소로 갖는 집합이다.`,
            `따라서 구하는 집합 $X$의 개수는 $2^{${B.length}-${A.length}}=2^{${free}}=${ans}$`,
          ]
        : mode === 1
          ? [
              `$A\\cap X=\\varnothing$이므로 $X$는 $A$의 원소 $${A.join("$, $")}$${eul(String(a))} 하나도 갖지 않는다.`,
              `따라서 구하는 집합 $X$의 개수는 $2^{${B.length}-${A.length}}=2^{${free}}=${ans}$`,
            ]
          : [
              `$B$의 부분집합의 개수는 $2^{${B.length}}=${all}$`,
              `이 가운데 $A\\cap X=\\varnothing$인 것은 $${A.join("$, $")}$${eul(String(a))} 하나도 갖지 않는 부분집합이므로 $2^{${B.length}-${A.length}}=${without}$개이다.`,
              `따라서 구하는 집합 $X$의 개수는 $${all}-${without}=${ans}$`,
            ]),
    ].join("\n"),
    difficulty: mode === 2 ? "심화하" : "응용",
    facts: { a, b, mode },
  };
}

// ───────────────────────────── 049 집합이 아닌 모임 ─────────────────────────────

const clear =
  (make: (rng: Rng) => readonly [string, string]): Maker =>
  (rng, ok) => {
    if (!ok) return null;
    const [t, why] = make(rng);
    return { t: `${t}의 모임`, ok, why: `${why} 집합이다.` };
  };
const vague =
  (make: (rng: Rng) => readonly [string, string]): Maker =>
  (rng, ok) => {
    if (ok) return null;
    const [t, word] = make(rng);
    return {
      t: `${t}의 모임`,
      ok,
      why: `‘${word}’의 기준이 분명하지 않아 원소를 정할 수 없으므로 집합이 아니다.`,
    };
  };

const CLEAR: Maker[] = [
  clear((rng) => {
    const n = pickOne(rng, [6, 8, 14, 15, 18, 20, 21]);
    return [`$${n}$의 약수`, `$${n}$의 약수는 ${listTex(divisors(n))}뿐이므로`];
  }),
  clear((rng) => {
    const n = randInt(rng, 3, 9);
    return [
      `$${n}$의 배수`,
      `$${n}$${ro3(n)} 나누어떨어지는지로 분명하게 가릴 수 있으므로`,
    ];
  }),
  clear(() => [
    "$1$보다 작은 자연수",
    "조건을 만족시키는 자연수가 하나도 없는 공집합이므로",
  ]),
  clear((rng) => {
    const a = randInt(rng, 2, 6);
    const b = a + randInt(rng, 4, 8);
    return [
      `$${a}$보다 크고 $${b}$보다 작은 정수`,
      `$${a + 1}$부터 $${b - 1}$까지의 정수로 정해지므로`,
    ];
  }),
  clear((rng) => {
    const d = randInt(rng, 1, 9);
    return [
      `일의 자리의 숫자가 $${d}$인 자연수`,
      "일의 자리의 숫자로 분명하게 가릴 수 있으므로",
    ];
  }),
  clear((rng) => {
    const [r, s] = asc(distinctInts(rng, 1, 6, 2)) as [number, number];
    return [
      `이차방정식 $${polyTex(fromRoots([r, s]))}=0$의 해`,
      `해가 $x=${r}$, $x=${s}$뿐이므로`,
    ];
  }),
  clear((rng) => {
    const k = randInt(rng, 1, 9);
    return [
      `이차방정식 $x^{2}+${k}=0$의 실근`,
      "실근이 하나도 없는 공집합이므로",
    ];
  }),
  clear((rng) => {
    const m = randInt(rng, 3, 12);
    return [
      `우리 반 학생 중 생일이 $${m}$월인 학생`,
      "생일이 있는 달로 분명하게 가릴 수 있으므로",
    ];
  }),
  clear((rng) => {
    const h = pickOne(rng, [160, 165, 170, 175]);
    return [
      `우리 학교 학생 중 키가 $${h}\\,\\mathrm{cm}$ 이상인 학생`,
      "키를 재어 분명하게 가릴 수 있으므로",
    ];
  }),
];
/** 한 자리 수 뒤 「로/으로」. */
function ro3(n: number): string {
  return [3, 6].includes(n) ? "으로" : "로";
}
const VAGUE: Maker[] = [
  vague((rng) => [
    `$${pickOne(rng, [20, 50, 100, 1000])}$에 가까운 수`,
    "가까운",
  ]),
  vague((rng) => [
    `$\\sqrt{${pickOne(rng, [3, 5, 6, 7])}}$에 가까운 유리수`,
    "가까운",
  ]),
  vague((rng) => [pickOne(rng, ["아주 큰 자연수", "매우 큰 짝수"]), "큰"]),
  vague((rng) => [
    `우리 반에서 ${pickOne(rng, ["그림을", "춤을", "축구를", "요리를"])} 잘하는 학생`,
    "잘하는",
  ]),
  vague((rng) => [
    pickOne(rng, ["재미있는 영화", "재미있는 소설"]),
    "재미있는",
  ]),
  vague((rng) => [
    pickOne(rng, ["맛있는 과일", "우리 동네의 맛있는 음식점"]),
    "맛있는",
  ]),
  vague((rng) => [
    pickOne(rng, ["키가 큰 농구 선수", "우리 학교에서 키가 큰 학생"]),
    "키가 큰",
  ]),
  vague((rng) => [pickOne(rng, ["유명한 화가", "유명한 과학자"]), "유명한"]),
];

function notASet(rng: Rng): GapBody {
  const wrong = rng() < 0.8;
  return {
    ...oneOf(
      rng,
      `다음 중 집합${wrong ? "이 아닌" : "인"} 것은?`,
      [...CLEAR, ...VAGUE],
      !wrong,
    ),
    difficulty: "기본",
  };
}

// ───────────────────────────── 066 원소의 합의 최솟값 ─────────────────────────────

function minSum(rng: Rng): GapBody {
  return attempt(() => {
    const u = randInt(rng, 9, 12);
    const nBoth = randInt(rng, 2, 3);
    const nA = randInt(rng, 1, 3);
    const nB = randInt(rng, 1, 2);
    const pool = distinctInts(rng, 1, u, nBoth + nA + nB);
    const both = pool.slice(0, nBoth);
    const A = asc([...both, ...pool.slice(nBoth, nBoth + nA)]);
    const B = asc([...both, ...pool.slice(nBoth + nA)]);
    const D = asc(pool.slice(nBoth));
    const outside = range(1, u).filter((x) => !pool.includes(x));
    const extra = randInt(rng, 2, 3);
    if (outside.length < 2 || D.length < 3) return null;
    const m = outside[0]!;
    const left = range(1, u).filter((x) => !D.includes(x));
    // (다) 가 없어도 답이 같으면 조건이 놀고 있는 것이다
    if (left.slice(0, extra).some((x) => outside.includes(x))) return null;
    const fill = left.filter((x) => x !== m).slice(0, extra - 1);
    const k = D.length + extra;
    const X = asc([...D, m, ...fill]);
    const total = sum(X);
    return {
      content: [
        `전체집합 ${builder("U=", `$${u}$ 이하의 자연수`)}의 두 부분집합 $A=${setTex(A)}$, $B=${setTex(B)}$에 대하여 $U$의 부분집합 $X$가 다음 조건을 만족시킬 때, 집합 $X$의 모든 원소의 합의 최솟값을 구하시오.`,
        `(가) $n(X)=${k}$`,
        "(나) $A-X=B-X$",
        "(다) $(X-A)\\cap (X-B)\\ne \\varnothing$",
      ].join("\n"),
      answer: $(total),
      solution: [
        `$A$, $B$ 가운데 한쪽에만 속하는 원소가 $X$에 없으면 $A-X$와 $B-X$가 서로 달라지므로, (나)에서 ${listTex(D)}${eun(String(D[D.length - 1]))} 모두 $X$의 원소이다.`,
        `(다)에서 $(X-A)\\cap (X-B)=X-(A\\cup B)$이므로 $X$는 $A\\cup B$에 속하지 않는 원소 ${listTex(outside)} 가운데 적어도 하나를 갖는다.`,
        `합이 최소이려면 이 가운데 가장 작은 $${m}$${eul(String(m))} 택해야 한다.`,
        `(가)에서 남은 원소는 $${k}-${D.length}-1=${extra - 1}$(개)이므로 나머지 가운데 가장 작은 ${listTex(fill)}${eul(String(fill[fill.length - 1]))} 택한다.`,
        `따라서 $X=${setTex(X)}$일 때 최솟값은 $${sumTex(X)}=${total}$`,
      ].join("\n"),
      difficulty: "심화중" as const,
      facts: { u, k, m, total },
    };
  }, 5000);
}

// ───────────────────────────── 008 배수인 네 자리 자연수 ─────────────────────────────

function multipleNumbers(rng: Rng): GapBody {
  return attempt(() => {
    const k = rng() < 0.75 ? 4 : 25;
    const n = randInt(rng, 5, 7);
    const long = rng() < 0.7; // 네 자리 · 세 자리
    const D = asc([0, ...distinctInts(rng, 1, 9, n - 1)]);
    if (k === 4 && D.join("") === "012345") return null;
    const ends = D.flatMap((x) =>
      D.filter((y) => y !== x && (10 * x + y) % k === 0).map((y) => [x, y]),
    );
    const zero = ends.filter((e) => e.includes(0));
    const rest = ends.filter((e) => !e.includes(0));
    if (zero.length === 0 || rest.length < (k === 4 ? 2 : 1)) return null;
    if (ends.length > 12) return null;
    // 앞자리를 채우는 방법 — 끝의 두 자리에 0 이 있을 때와 없을 때
    const w0 = long ? (n - 2) * (n - 3) : n - 2;
    const w1 = long ? (n - 3) ** 2 : n - 3;
    const c0 = zero.length * w0;
    const c1 = rest.length * w1;
    const size = long ? "네" : "세";
    const show = (es: number[][]) =>
      es.map((e) => `$${e.join("")}$`).join(", ");
    return {
      content: `$${n}$개의 숫자 ${listTex(D)} 중에서 서로 다른 $${long ? 4 : 3}$개를 택하여 만들 수 있는 ${size} 자리 자연수 가운데 $${k}$의 배수의 개수를 구하시오.`,
      answer: $(c0 + c1),
      solution: [
        `$100$은 $${k}$의 배수이므로, 끝의 두 자리의 수가 $${k}$의 배수이면 ${size} 자리 자연수도 $${k}$의 배수이다.`,
        `끝의 두 자리에 $0$이 있는 경우는 ${show(zero)}의 $${zero.length}$가지이고, ${
          long
            ? `앞의 두 자리는 남은 $${n - 2}$개의 숫자에서 $2$개를 택하여 나열하면 되므로 $${zero.length}\\times ${pTex(n - 2, 2)}=${c0}$`
            : `백의 자리에는 남은 $${n - 2}$개의 숫자가 모두 올 수 있으므로 $${zero.length}\\times ${w0}=${c0}$`
        }`,
        `끝의 두 자리에 $0$이 없는 경우는 ${show(rest)}의 $${rest.length}$가지이고, ${
          long
            ? `천의 자리에는 $0$이 올 수 없으므로 앞의 두 자리는 $${n - 3}\\times ${n - 3}=${w1}$(가지)씩이다.`
            : `백의 자리에는 남은 숫자 중 $0$을 뺀 $${w1}$개가 올 수 있다.`
        }`,
        `즉, 이 경우의 수는 $${rest.length}\\times ${w1}=${c1}$`,
        `따라서 구하는 자연수의 개수는 $${c0}+${c1}=${c0 + c1}$`,
      ].join("\n"),
      difficulty: long ? ("심화하" as const) : ("응용" as const),
      facts: { k, n, c0, c1 },
    };
  }, 5000);
}

// ───────────────────────────── 018 조합 등식 ─────────────────────────────

function combEquation(rng: Rng): GapBody {
  return attempt(() => {
    const mode = randInt(rng, 0, 3);
    const N = randInt(rng, 4, 12);
    const c2 = (v: number) => (v * (v - 1)) / 2;
    const nC2 = cTex("n", 2);
    let eq: string;
    let steps: string[];
    /** 정리한 이차방정식의 다른 한 근 */
    let other: number;
    if (mode === 0) {
      const a = randInt(rng, 4, 7);
      const P = nPr(a, 2);
      const K = P + c2(N);
      if (a === 5 && K === 35) return null;
      eq = `${pTex(a, 2)}+${nC2}=${K}`;
      other = 1 - N;
      steps = [
        `$${pTex(a, 2)}=${a}\\times ${a - 1}=${P}$이므로 $${nC2}=${K}-${P}=${c2(N)}$`,
        `$\\dfrac{n(n-1)}{2}=${c2(N)}$에서 $n^{2}-n-${2 * c2(N)}=0$`,
      ];
    } else if (mode === 1) {
      const s = randInt(rng, 1, 3);
      const K = c2(N) + c2(N + s);
      eq = `${nC2}+${cTex(`n+${s}`, 2)}=${K}`;
      other = 1 - N - s;
      steps = [
        `$\\dfrac{n(n-1)}{2}+\\dfrac{(n+${s})${s === 1 ? "n" : `(n+${s - 1})`}}{2}=${K}$`,
        `양변에 $2$를 곱하여 정리하면 $${linTex(
          [
            [2, "n^{2}"],
            [2 * s - 2, "n"],
          ],
          s * (s - 1) - 2 * K,
        )}=0$, 즉 $${linTex(
          [
            [1, "n^{2}"],
            [s - 1, "n"],
          ],
          c2(s) - K,
        )}=0$`,
      ];
    } else if (mode === 2) {
      const s = randInt(rng, 2, 5);
      const K = c2(N + 1) - s * N;
      if (K <= 0) return null;
      eq = `${cTex("n+1", "n-1")}=${s}n+${K}`;
      other = 2 * s - 1 - N;
      steps = [
        `$${cTex("n+1", "n-1")}=${cTex("n+1", 2)}=\\dfrac{(n+1)n}{2}$이므로 $\\dfrac{n(n+1)}{2}=${s}n+${K}$`,
        `양변에 $2$를 곱하여 정리하면 $${linTex(
          [
            [1, "n^{2}"],
            [1 - 2 * s, "n"],
          ],
          -2 * K,
        )}=0$`,
      ];
    } else {
      const a = pickOne(rng, [2, 4, 6]);
      const w = 1 + a / 2;
      const K = w * N * (N - 1);
      eq = `${pTex("n", 2)}+${a}\\times ${nC2}=${K}`;
      other = 1 - N;
      steps = [
        `$n(n-1)+${a}\\times \\dfrac{n(n-1)}{2}=${K}$에서 $${w}n(n-1)=${K}$`,
        `$n(n-1)=${N * (N - 1)}$이므로 $n^{2}-n-${N * (N - 1)}=0$`,
      ];
    }
    if (other >= 0) return null;
    return {
      content: `등식 $${eq}$${eul(eq)} 만족시키는 자연수 $n$의 값을 구하시오. (단, $n\\ge 2$)`,
      answer: $(N),
      solution: [
        ...steps,
        `좌변을 인수분해하면 $${factorParen(N, "n")}${factorParen(other, "n")}=0$이므로 $n=${N}$ 또는 $n=${other}$`,
        `$n$은 $2$ 이상의 자연수이므로 $n=${N}$`,
      ].join("\n"),
      difficulty: mode === 0 ? ("기본" as const) : ("응용" as const),
      facts: { mode, n: N },
    };
  }, 2000);
}

// ───────────────────────────── 019 약수의 개수 ─────────────────────────────

const factorize = (n: number): [number, number][] =>
  [2, 3, 5, 7, 11]
    .map((p): [number, number] => {
      let e = 0;
      for (let v = n; v % p === 0; v /= p) e += 1;
      return [p, e];
    })
    .filter(([, e]) => e > 0);
const factorsTex = (n: number): string =>
  timesTex(factorize(n).map(([p, e]) => powTex(p, e)));

function divisorCount(rng: Rng): GapBody {
  const draw = (small: boolean): number =>
    attempt(() => {
      const ps = distinctInts(rng, 0, small ? 2 : 3, randInt(rng, 2, 3)).map(
        (i) => [2, 3, 5, 7][i]!,
      );
      const es = ps.map((p) => randInt(rng, 1, p === 2 ? 5 : p === 3 ? 3 : 2));
      const v = ps.reduce((s, p, i) => s * p ** es[i]!, 1);
      if (Math.max(...es) < 2 || v < 60 || v > (small ? 720 : 2000))
        return null;
      return v === 72 || v === 288 ? null : v;
    }, 1000);
  const count = (n: number) => divisors(n).length;
  /** 답이 6 · 12 에 몰린다 — 그 둘은 열에 여섯을 다시 뽑는다. */
  const common = (v: number) => (v === 6 || v === 12) && rng() < 0.6;
  /** 소인수마다 지수를 `lo..hi` 에서 고른다 — 고를 것을 늘어놓은 말과 곱의 법칙의 식. */
  const choose = (parts: readonly (readonly [number, number, number])[]) => ({
    pick: `${parts
      .map(
        ([p, lo, hi]) =>
          `$${range(lo, hi)
            .map((e) => (e === 0 ? "1" : powTex(p, e)))
            .join("$, $")}$ 중 하나`,
      )
      .join("와 ")}를 택하여 곱한 수이다.`,
    rule: timesTex(parts.map(([, lo, hi]) => hi - lo + 1)),
  });
  // 약수를 그냥 세는 것은 중1 의 일이다 — 조건이 붙은 약수나 공약수만 묻는다
  if (rng() < 0.6) {
    const { n, m, odd, total } = attempt(() => {
      const n = draw(false);
      const odd = rng() < 0.2;
      const m = odd ? 2 : pickOne(rng, [2, 2, 3, 4, 5, 6, 10, 12, 15]);
      if (n % m !== 0) return null;
      const left = factorize(n / m);
      // 조건에 든 소인수도 고를 것이 남아 있어야 한다
      if (!odd && factorize(m).some(([p]) => (n / m) % p !== 0)) return null;
      const total = odd
        ? divisors(n).filter((d) => d % 2 === 1).length
        : count(n / m);
      if (left.length < 2 || total < (odd ? 4 : 6)) return null;
      if (common(total)) return null;
      return { n, m, odd, total };
    }, 3000);
    const need = new Map(factorize(m));
    const { pick, rule } = choose(
      factorize(n)
        .filter(([p]) => !(odd && p === 2))
        .map(([p, e]) => [p, odd ? 0 : (need.get(p) ?? 0), e] as const),
    );
    const name = odd ? "홀수" : m === 2 ? "짝수" : `$${m}$의 배수`;
    const mTex =
      factorize(m).length > 1 || m === 4 ? `${m}=${factorsTex(m)}` : `${m}`;
    return {
      content: `$${n}$의 양의 약수 중에서 ${name}의 개수를 구하시오.`,
      answer: $(total),
      solution: [
        `$${n}$${eul(String(n))} 소인수분해하면 $${n}=${factorsTex(n)}$`,
        `약수가 ${name}이려면 $${mTex}$${eul(mTex)} 인수로 ${odd ? "갖지 않아야" : "가져야"} 한다.`,
        `즉, 구하는 약수는 ${pick}`,
        `따라서 곱의 법칙에 의하여 구하는 개수는 $${rule}=${total}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { n, m, odd: Number(odd) },
    };
  }
  const [a, b, g] = attempt(() => {
    const a = draw(true);
    const b = draw(true);
    const g = gcd(a, b);
    if (a === b || g === a || g === b || factorize(g).length < 2) return null;
    if (count(g) < 6 || common(count(g))) return null;
    return [a, b, g] as const;
  }, 3000);
  const { pick, rule } = choose(
    factorize(g).map(([p, e]) => [p, 0, e] as const),
  );
  return {
    content: `두 자연수 $${a}$${gwa(String(a))} $${b}$의 양의 공약수의 개수를 구하시오.`,
    answer: $(count(g)),
    solution: [
      `두 수를 소인수분해하면 $${a}=${factorsTex(a)}$, $${b}=${factorsTex(b)}$`,
      `공통인 소인수를 모두 곱하면 최대공약수는 $${factorsTex(g)}=${g}$`,
      `두 수의 공약수는 최대공약수 $${g}$의 약수와 같으므로 ${pick}`,
      `따라서 곱의 법칙에 의하여 공약수의 개수는 $${rule}=${count(g)}$`,
    ].join("\n"),
    difficulty: "응용",
    facts: { n: a, m: b },
  };
}

// ───────────────────────────── 023 두 주사위 ─────────────────────────────

function diceSum(rng: Rng): GapBody {
  const solid = (f: number) =>
    `각 면에 $1$부터 $${f}$까지의 자연수가 하나씩 적힌 정${f === 6 ? "육" : f === 8 ? "팔" : "십이"}면체 모양의`;
  const [s, t, setting] = pickOne(rng, [
    [6, 6, "서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 눈의 수의 합"],
    [6, 6, "서로 다른 두 개의 주사위를 동시에 던질 때, 나오는 눈의 수의 합"],
    [
      8,
      8,
      `${solid(8)} 서로 다른 주사위 두 개를 동시에 던질 때, 윗면에 적힌 두 수의 합`,
    ],
    [
      6,
      8,
      `${solid(6)} 주사위 한 개와 ${solid(8)} 주사위 한 개를 동시에 던질 때, 윗면에 적힌 두 수의 합`,
    ],
    [
      6,
      12,
      `${solid(6)} 주사위 한 개와 ${solid(12)} 주사위 한 개를 동시에 던질 때, 윗면에 적힌 두 수의 합`,
    ],
  ] as const);
  const single = rng() < 0.5;
  const ks: readonly number[] = single
    ? [pickOne(rng, s + t === 12 ? [4, 5] : [3, 4, 5, 6, 7])]
    : pickOne(rng, [
        [3, 5],
        [4, 5],
        [5, 6],
        [4, 6],
        [3, 4],
        [4, 7],
      ]);
  const sums = range(2, s + t).filter((v) => ks.some((k) => v % k === 0));
  const pairs = (v: number) =>
    range(1, s)
      .filter((x) => v - x >= 1 && v - x <= t)
      .map((x) => `(${x}, ${v - x})`);
  const counts = sums.map((v) => pairs(v).length);
  const total = sum(counts);
  const cond = ks.map((k) => `$${k}$의 배수`).join(" 또는 ");
  const first = sums.find((v) => pairs(v).length > 1) ?? sums[0]!;
  return {
    content: `${setting}이 ${cond}가 되는 경우의 수를 구하시오.`,
    answer: $(total),
    solution: [
      `두 수의 합은 $2$ 이상 $${s + t}$ 이하이므로 ${cond}가 되는 합은 ${listTex(sums)}이다.`,
      `합이 $${first}$인 경우를 두 수의 순서쌍으로 나타내면 $${pairs(first).join("$, $")}$의 $${pairs(first).length}$가지이다.`,
      `같은 방법으로 세면 합이 ${listTex(sums)}인 경우는 차례로 ${listTex(counts)}가지이다.`,
      `어느 두 경우도 동시에 일어나지 않으므로 합의 법칙에 의하여 구하는 경우의 수는 $${sumTex(counts)}=${total}$`,
    ].join("\n"),
    difficulty: single ? "기본" : "응용",
    facts: { s, t, total },
  };
}

// ───────────────────────────── 015 · 089 인수분해되는 연립이차방정식 ─────────────────────────────

const formTex = (p: number, r: number): string =>
  linTex([
    [1, "x^{2}"],
    [p, "xy"],
    [r, "y^{2}"],
  ]);
/** `\pm 2\sqrt{3}` — 부호를 밖으로 뺀 크기로 쓴다. */
const pm = (s: Surd): string => {
  const neg = s.a < 0 || s.b < 0;
  return `\\pm ${surdTex(neg ? surd(-s.a, -s.b, s.r, s.d) : s)}`;
};
const surdVal = (s: Surd): number => (s.a + s.b * Math.sqrt(s.r)) / s.d;
/** `k√v` */
const root = (k: number, v: number): Surd => surd(0, k, v);

/**
 * `(x-my)(x-ny)=0`, `x²+rxy+sy²=K` — 두 갈래 모두 `y²` 이 자연수 `v1`, `v2` 로 떨어진다.
 */
function factorSystem(rng: Rng, opposite: boolean, plain: boolean) {
  const m = nz(rng, -4, 4);
  const n = nz(rng, -4, 4);
  if (m === n || (opposite && m * n > 0)) return null;
  const r = plain && rng() < 0.5 ? 0 : randInt(rng, -2, 3);
  const s = plain && r === 0 && rng() < 0.6 ? 1 : randInt(rng, 1, 5);
  // 둘째 식까지 인수분해되면 어느 식을 먼저 풀지가 흐려진다
  if (r * r - 4 * s >= 0) return null;
  const [cm, cn] = [m, n].map((t) => t * t + r * t + s) as [number, number];
  const v1 = randInt(rng, 1, 16);
  const K = cm * v1;
  if (K % cn !== 0 || K < 5 || K > 120) return null;
  const v2 = K / cn;
  if (v2 > 40) return null;
  const e1 = `${formTex(-(m + n), m * n)}=0`;
  const e2 = `${formTex(r, s)}=${K}`;
  const branch = (t: number, c: number, v: number) =>
    `$x=${coefPrefix(t)}y$를 $${e2}$에 대입하면 $${coefPrefix(c)}y^{2}=${K}$에서 $y=${pm(root(1, v))}$`;
  const head = `$${e1}$의 좌변을 인수분해하면 $(${linTex([
    [1, "x"],
    [-m, "y"],
  ])})(${linTex([
    [1, "x"],
    [-n, "y"],
  ])})=0$이므로 $x=${coefPrefix(m)}y$ 또는 $x=${coefPrefix(n)}y$`;
  return {
    m,
    n,
    v1,
    v2,
    K,
    r,
    s,
    head,
    lineM: branch(m, cm, v1),
    lineN: branch(n, cn, v2),
    tex: `\\begin{cases}${e1}\\\\${e2}\\end{cases}`,
  };
}

function maxSum(rng: Rng): GapBody {
  return attempt(() => {
    const S = factorSystem(rng, false, false);
    if (!S || S.m === -1 || S.n === -1) return null;
    const { m, n, v1, v2, K } = S;
    if ((K === 14 && m * n === -2) || (K === 6 && m * n === -3)) return null;
    const p = root(Math.abs(m + 1), v1);
    const q = root(Math.abs(n + 1), v2);
    if (Math.abs(surdVal(p) - surdVal(q)) < 1e-9) return null;
    const [big, small] = surdVal(p) > surdVal(q) ? [p, q] : [q, p];
    if (big.b > 9 || (big.b !== 0 && big.r > 30)) return null;
    // 근호가 있는 답을 주로 — 정수 답은 가끔만
    if (big.b === 0 && rng() < 0.6) return null;
    const wrong = [
      small,
      root(1, v1),
      root(1, v2),
      root(Math.abs(m), v1),
      root(Math.abs(n), v2),
      root(Math.abs(m - 1), v1),
      root(Math.abs(n - 1), v2),
      root(2 * Math.abs(m + 1), v1),
      root(2 * Math.abs(n + 1), v2),
    ].filter((w) => surdVal(w) > 0);
    const distractors =
      big.b === 0
        ? undefined
        : pickDistractors(rng, surdTex(big), wrong.map(surdTex));
    if (distractors === null) return null;
    return {
      content: `연립방정식 $${S.tex}$의 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha+\\beta$의 최댓값을 구하시오.`,
      answer: $(surdTex(big)),
      ...(distractors ? { distractors } : {}),
      solution: [
        S.head,
        `${S.lineM}이고, 이때 $x+y=${coefPrefix(m + 1)}y=${pm(p)}$`,
        `${S.lineN}이고, 이때 $x+y=${coefPrefix(n + 1)}y=${pm(q)}$`,
        `$${surdTex(big)}>${surdTex(small)}$이므로 $\\alpha+\\beta$의 최댓값은 $${surdTex(big)}$`,
      ].join("\n"),
      difficulty: "응용" as const,
      facts: { m, n, K },
    };
  }, 20000);
}

function minProduct(rng: Rng): GapBody {
  const mode = rng() < 0.7 ? 0 : 1;
  return attempt(() => {
    const S = factorSystem(rng, mode === 0, true);
    if (!S) return null;
    const { m, n, v1, v2, K } = S;
    if (S.r === 0 && S.s === 1 && m * n === -3) return null;
    const stem = (v: string, ask: string) =>
      `연립방정식 $${S.tex}$의 해인 두 ${v} $x$, $y$에 대하여 $${ask}$의 최솟값을 구하시오.`;
    if (mode === 0) {
      const [p, q] = [m * v1, n * v2];
      if (Math.max(Math.abs(p), Math.abs(q)) > 40) return null;
      const min = Math.min(p, q);
      return {
        content: stem("실수", "xy"),
        answer: numAnswer(min),
        solution: [
          S.head,
          `${S.lineM}이고, 이때 $xy=${coefPrefix(m)}y^{2}=${p}$`,
          `${S.lineN}이고, 이때 $xy=${coefPrefix(n)}y^{2}=${q}$`,
          `따라서 $xy$의 최솟값은 $${min}$`,
        ].join("\n"),
        difficulty: "응용" as const,
        facts: { m, n, K, mode },
      };
    }
    const [y1, y2] = [Math.sqrt(v1), Math.sqrt(v2)];
    if (!Number.isInteger(y1) || !Number.isInteger(y2)) return null;
    if (m === 1 || n === 1) return null;
    const [p, q] = [Math.abs(m - 1) * y1, Math.abs(n - 1) * y2];
    if (p === q) return null;
    return {
      content: stem("정수", "x-y"),
      answer: numAnswer(-Math.max(p, q)),
      solution: [
        S.head,
        `${S.lineM}이고, 이때 $x-y=${coefPrefix(m - 1)}y=\\pm ${p}$`,
        `${S.lineN}이고, 이때 $x-y=${coefPrefix(n - 1)}y=\\pm ${q}$`,
        `따라서 $x-y$의 최솟값은 $${-Math.max(p, q)}$`,
      ].join("\n"),
      difficulty: "응용" as const,
      facts: { m, n, K, mode },
    };
  }, 20000);
}

// ───────────────────────────── 036 사차방정식의 두 허근 ─────────────────────────────

/** `x²+bx+c` — 실근이 없는 것. */
function noRealQuad(rng: Rng): { b: number; c: number } {
  return attempt(() => {
    const b = nz(rng, -4, 4);
    const c = randInt(rng, 2, 8);
    return b * b - 4 * c < 0 ? { b, c } : null;
  });
}

function quarticRoots(rng: Rng): GapBody {
  return attempt(() => {
    const [p, r] = distinctInts(rng, -3, 3, 2, { nonzero: true }) as [
      number,
      number,
    ];
    const { b, c } = noRealQuad(rng);
    if (p + r === 3 && p * r === 2 && b === -3 && c === 5) return null;
    const P = mul(fromRoots([p, r]), [c, b, 1]);
    if (P.some((v) => Math.abs(v) > 50)) return null;
    const cube = rng() < 0.5;
    const [S, Q] = [-b, c];
    const value = cube ? S ** 3 - 3 * Q * S : S * S - 2 * Q;
    const e = cube ? 3 : 2;
    const ask = `\\alpha^{${e}}+\\beta^{${e}}`;
    return {
      content: `사차방정식 $${polyTex(P)}=0$의 두 허근을 $\\alpha$, $\\beta$라 할 때, $${ask}$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        `$x=${p}$, $x=${r}$${eul(String(r))} 각각 대입하면 등식이 성립하므로 좌변은 $${factorTex(p)}$, $${factorTex(r)}$${eul(factorTex(r))} 인수로 갖는다.`,
        `조립제법으로 인수분해하면 $${factorParen(p)}${factorParen(r)}(${polyTex([c, b, 1])})=0$`,
        `$${polyTex([c, b, 1])}=0$의 판별식은 $${paren(b)}^{2}-4\\times ${c}=${b * b - 4 * c}<0$이므로 $\\alpha$, $\\beta$는 이 이차방정식의 두 근이다.`,
        `근과 계수의 관계에서 $\\alpha+\\beta=${S}$, $\\alpha\\beta=${Q}$`,
        cube
          ? `따라서 $${ask}=(\\alpha+\\beta)^{3}-3\\alpha\\beta(\\alpha+\\beta)=${paren(S)}^{3}-3\\times ${Q}\\times ${paren(S)}=${value}$`
          : `따라서 $${ask}=(\\alpha+\\beta)^{2}-2\\alpha\\beta=${paren(S)}^{2}-2\\times ${Q}=${value}$`,
      ].join("\n"),
      difficulty: cube ? ("심화하" as const) : ("응용" as const),
      facts: { p, r, b, c, e },
    };
  });
}

// ───────────────────────────── 072 한 허근으로 계수 구하기 ─────────────────────────────

function cubicFromRoot(rng: Rng): GapBody {
  return attempt(() => {
    const u = nz(rng, -3, 3);
    const v = randInt(rng, 1, 3);
    const t = nz(rng, -5, 5);
    const N = u * u + v * v;
    const [c, b, a] = mul([-t, 1], [N, -2 * u, 1]) as [number, number, number];
    const sign = pickOne(rng, [1, -1]);
    const z = complexTex(cplx(u, sign * v));
    const zc = complexTex(cplx(u, -sign * v));
    const mode = rng() < 0.6 ? 0 : 1;
    // 미지수 이름은 늘 a, b — 꼴 1 에서는 일차항의 계수와 상수항이다
    const [A, B] = mode === 0 ? [a, b] : [b, c];
    if (A === 0 || B === 0 || (mode === 1 && a === 0)) return null;
    if (Math.max(...[a, b, c].map(Math.abs)) > 60) return null;
    if (u === 1 && v === 1 && (t === 3 || t === 2)) return null;
    const eq =
      mode === 0
        ? `x^{3}+ax^{2}+bx${plusConst(c)}=0`
        : `x^{3}${term(a, "x^{2}")}+ax+b=0`;
    const [ask, value] = pickOne(rng, [
      ["a+b", A + B],
      ["b-a", B - A],
      ["a-b", A - B],
    ] as const);
    const sumZ = 2 * u;
    const pairLine = `(${z})(${zc})=${N}`;
    const calcA = `-(${sumZ}${plusConst(t)})=${a}`;
    const calcB = `${N}+${paren(sumZ)}\\times ${paren(t)}=${b}`;
    return {
      content: `삼차방정식 $${eq}$의 한 근이 $${z}$일 때, 두 실수 $a$, $b$에 대하여 $${ask}$의 값을 구하시오. (단, $i=\\sqrt{-1}$)`,
      answer: numAnswer(value),
      solution: [
        `계수가 모두 실수이므로 $${z}$의 켤레복소수 $${zc}$도 근이다. 나머지 한 근을 $\\gamma$라 하자.`,
        `두 허근의 합은 $${sumZ}$, 곱은 $${pairLine}$`,
        mode === 0
          ? `세 근의 곱에서 $${N}\\gamma=${-c}$이므로 $\\gamma=${t}$`
          : `세 근의 합에서 $${sumZ}+\\gamma=${-a}$이므로 $\\gamma=${t}$`,
        mode === 0
          ? `세 근의 합에서 $a=${calcA}$, 두 근끼리의 곱의 합에서 $b=${calcB}$`
          : `두 근끼리의 곱의 합에서 $a=${calcB}$, 세 근의 곱에서 $b=-(${N}\\times ${paren(t)})=${c}$`,
        `따라서 $${ask}=${value}$`,
      ].join("\n"),
      difficulty: "응용" as const,
      facts: { u, v, t, mode },
    };
  });
}

// ───────────────────────────── 047 사차식의 인수분해 ─────────────────────────────

function quarticFactor(rng: Rng): GapBody {
  return attempt(() => {
    const [s, t] = distinctInts(rng, -5, 5, 2, { nonzero: true }) as [
      number,
      number,
    ];
    const { b: c, c: d } = noRealQuad(rng);
    const P = mul(fromRoots([-s, -t]), [d, c, 1]);
    if (P.some((v) => Math.abs(v) > 70)) return null;
    const quad = `(${polyTex([d, c, 1])})`;
    const [S, T] = [factorParen(-s), factorParen(-t)];
    if (rng() < 0.6) {
      const value = s + t + c + d;
      return {
        content: `다항식 $${polyTex(P)}$${ga(polyTex(P))} $(x+a)(x+b)(x^{2}+cx+d)$로 인수분해될 때, 네 실수 $a$, $b$, $c$, $d$에 대하여 $a+b+c+d$의 값을 구하시오. (단, 이차식 $x^{2}+cx+d$는 실수의 범위에서 더 이상 인수분해되지 않는다.)`,
        answer: numAnswer(value),
        solution: [
          `$P(x)=${polyTex(P)}$${rora(polyTex(P))} 하면 $P(${-s})=0$, $P(${-t})=0$`,
          `인수정리에 의하여 $P(x)$는 $${factorTex(-s)}$, $${factorTex(-t)}$${eul(factorTex(-t))} 인수로 갖는다.`,
          `조립제법으로 인수분해하면 $P(x)=${S}${T}${quad}$`,
          `따라서 $a+b+c+d=${addTex([s, t, c, d])}=${value}$`,
        ].join("\n"),
        difficulty: "응용" as const,
        facts: { s, t, c, d, mode: 0 },
      };
    }
    const a = P[3]!;
    if (a === 0) return null;
    const value = a + t + c + d;
    const shown = `x^{4}+ax^{3}${[2, 1, 0]
      .map((i) =>
        P[i] === 0 ? "" : term(P[i]!, i === 0 ? "" : i === 1 ? "x" : "x^{2}"),
      )
      .join("")}`;
    const rest = evalAt([P[0]!, P[1]!, P[2]!, 0, 1], -s);
    return {
      content: `다항식 $${shown}$${ga(shown)} $${S}(x+b)(x^{2}+cx+d)$로 인수분해될 때, 네 실수 $a$, $b$, $c$, $d$에 대하여 $a+b+c+d$의 값을 구하시오. (단, 이차식 $x^{2}+cx+d$는 실수의 범위에서 더 이상 인수분해되지 않는다.)`,
      answer: numAnswer(value),
      solution: [
        `$P(x)=${shown}$${rora(shown)} 하면 $${factorTex(-s)}$${ga(factorTex(-s))} 인수이므로 $P(${-s})=0$`,
        `$${linTex([[(-s) ** 3, "a"]], rest)}=0$에서 $a=${a}$`,
        `$P(x)=${polyTex(P)}$에서 $P(${-t})=0$이므로 $${factorTex(-t)}$도 인수이다.`,
        `조립제법으로 인수분해하면 $P(x)=${S}${T}${quad}$이므로 $b=${t}$, $c=${c}$, $d=${d}$`,
        `따라서 $a+b+c+d=${addTex([a, t, c, d])}=${value}$`,
      ].join("\n"),
      difficulty: "심화하" as const,
      facts: { s, t, c, d, mode: 1 },
    };
  }, 1000);
}
/** 다항식 뒤 「라/이라」. */
const rora = (tex: string): string => (ga(tex) === "가" ? "라" : "이라");
/** `3+(-2)+1+4` */
const addTex = (xs: readonly number[]): string =>
  xs.map((x, i) => (i === 0 ? String(x) : `+${paren(x)}`)).join("");

// ───────────────────────────── 086 완전제곱식 만들기 ─────────────────────────────

function fourFactors(rng: Rng): GapBody {
  return attempt(() => {
    const s = nz(rng, -5, 9);
    const a = randInt(rng, -5, 6);
    const b = randInt(rng, -5, 6);
    const four = [a, s - a, b, s - b];
    if (new Set(four).size < 4 || four.some((v) => Math.abs(v) > 7))
      return null;
    const sorted = asc(four).join();
    if (["1,2,3,4", "2,3,4,5", "-2,1,2,5"].includes(sorted)) return null;
    const [p1, p2] = [a * (s - a), b * (s - b)];
    const h = (p1 + p2) / 2;
    if (!Number.isInteger(h) || h === 0) return null;
    const k = ((p1 - p2) / 2) ** 2;
    if (k > 144) return null;
    const f = [h, s, 1];
    const t = pickOne(rng, [-2, -1, 1, 2]);
    const ft = evalAt(f, t);
    if (ft === 0) return null;
    const withK = rng() < 0.5;
    const fac = (c: number) => factorParen(-c);
    // 인수 x 는 맨 앞에 — `(x+1)x(x+2)` 로 쓰지 않는다
    const order = asc(four).sort((x, y) => Number(y === 0) - Number(x === 0));
    const inX = (p: number) => (p === 0 ? "X" : `(X${plusConst(p)})`);
    const pair = (x: number, y: number) =>
      x === 0
        ? `${fac(x)}${fac(y)}`
        : y === 0
          ? `${fac(y)}${fac(x)}`
          : `${fac(Math.min(x, y))}${fac(Math.max(x, y))}`;
    const u = polyTex([0, s, 1]);
    const value = withK ? k + ft : ft;
    return {
      content: `다항식 $${order.map(fac).join("")}+k$가 최고차항의 계수가 $1$인 이차식 $f(x)$의 제곱으로 인수분해될 때, ${withK ? `$k+f(${t})$의 값을` : `$f(${t})$의 값을`} 구하시오. (단, $k$는 상수이다.)`,
      answer: numAnswer(value),
      solution: [
        `상수항의 합이 $${s}$${ro3Num(s)} 같은 것끼리 묶으면 $\\{${pair(a, s - a)}\\}\\{${pair(b, s - b)}\\}+k=(${polyTex([p1, s, 1])})(${polyTex([p2, s, 1])})+k$`,
        `$${u}=X$라 하면 $${inX(p1)}${inX(p2)}+k=${linTex(
          [
            [1, "X^{2}"],
            [p1 + p2, "X"],
          ],
          p1 * p2,
        )}+k$`,
        `이 식이 완전제곱식이려면 $${p1 * p2 === 0 ? "" : `${p1 * p2}+`}k=${paren(h)}^{2}$이어야 하므로 $k=${k}$`,
        `이때 주어진 식은 $(X${plusConst(h)})^{2}=(${polyTex(f)})^{2}$이므로 $f(x)=${polyTex(f)}$`,
        withK
          ? `$f(${t})=${ft}$이므로 $k+f(${t})=${k}+${paren(ft)}=${value}$`
          : `따라서 $f(${t})=${ft}$`,
      ].join("\n"),
      difficulty: "심화하" as const,
      facts: { s, k, h, t },
    };
  }, 5000);
}
const ro3Num = (n: number): string =>
  /[036]$/.test(String(n)) ? "으로" : "로";

// ───────────────────────────── 080 합성함수의 역함수 ─────────────────────────────

function inverseOfComposite(rng: Rng): GapBody {
  return attempt(() => {
    const line = () => {
      const a = pickOne(rng, [-5, -4, -3, -2, 2, 3, 4, 5]);
      return { a, b: nz(rng, -7, 7) };
    };
    const [f, g] = [line(), line()];
    if (f.a === g.a) return null;
    const p = nz(rng, -5, 6);
    const at = (h: { a: number; b: number }, x: number) => h.a * x + h.b;
    const inv = (h: { a: number; b: number }, y: number) => (y - h.b) / h.a;
    const o = "\\circ ";
    const tex = (h: { a: number; b: number }) => polyTex([h.b, h.a]);
    const mode = randInt(rng, 0, 3);
    const forms = [
      {
        ask: `f${o}(f${o}g)^{-1}${o}f`,
        law: `(f${o}g)^{-1}=g^{-1}${o}f^{-1}`,
        full: `f${o}g^{-1}${o}f^{-1}${o}f`,
        short: `f${o}g^{-1}`,
        mid: inv(g, p),
        out: (m: number) => at(f, m),
        first: "g",
        last: "f",
      },
      {
        ask: `f${o}(g^{-1}${o}f)^{-1}${o}f`,
        law: `(g^{-1}${o}f)^{-1}=f^{-1}${o}g`,
        full: `f${o}f^{-1}${o}g${o}f`,
        short: `g${o}f`,
        mid: at(f, p),
        out: (m: number) => at(g, m),
        first: "",
        last: "g",
      },
      {
        ask: `g${o}(f${o}g)^{-1}${o}g`,
        law: `(f${o}g)^{-1}=g^{-1}${o}f^{-1}`,
        full: `g${o}g^{-1}${o}f^{-1}${o}g`,
        short: `f^{-1}${o}g`,
        mid: at(g, p),
        out: (m: number) => inv(f, m),
        first: "",
        last: "f",
      },
      {
        ask: `f^{-1}${o}(g${o}f^{-1})^{-1}${o}f`,
        law: `(g${o}f^{-1})^{-1}=f${o}g^{-1}`,
        full: `f^{-1}${o}f${o}g^{-1}${o}f`,
        short: `g^{-1}${o}f`,
        mid: at(f, p),
        out: (m: number) => inv(g, m),
        first: "",
        last: "g",
      },
    ] as const;
    const F = forms[mode]!;
    const mid = F.mid;
    const value = F.out(mid);
    if (!Number.isInteger(mid) || !Number.isInteger(value)) return null;
    if (Math.abs(value) > 60 || mid === 0 || mid === p || value === p)
      return null;
    const G = (n: string) => (n === "f" ? f : g);
    /** `h^{-1}(y)=x` 를 정의에서 구하는 말. */
    const invLine = (n: string, y: number, x: number) =>
      `$${n}^{-1}(${y})=k$라 하면 $${n}(k)=${y}$, 즉 $${linTex([[G(n).a, "k"]], G(n).b)}=${y}$에서 $k=${x}$`;
    const steps =
      mode === 0
        ? [invLine("g", p, mid), `따라서 구하는 값은 $f(${mid})=${value}$`]
        : mode === 1
          ? [`$f(${p})=${mid}$이므로 구하는 값은 $g(${mid})=${value}$`]
          : [
              `$${mode === 2 ? "g" : "f"}(${p})=${mid}$이므로 구하는 값은 $${F.last}^{-1}(${mid})$이다.`,
              `${invLine(F.last, mid, value)}이므로 구하는 값은 $${value}$`,
            ];
    return {
      content: `두 함수 $f(x)=${tex(f)}$, $g(x)=${tex(g)}$에 대하여 $(${F.ask})(${p})$의 값을 구하시오.`,
      answer: numAnswer(value),
      solution: [
        `합성함수의 역함수의 성질에서 $${F.law}$`,
        `주어진 함수는 $${F.full}$이고, $${/f\\circ f\^|f\^\{-1\}\\circ f/.test(F.full) ? "f" : "g"}$와 그 역함수의 합성은 항등함수이므로 간단히 하면 $${F.short}$이다.`,
        ...steps,
      ].join("\n"),
      difficulty: "응용" as const,
      facts: { fa: f.a, fb: f.b, ga: g.a, gb: g.b, p, mode },
    };
  }, 3000);
}

// ───────────────────────────── 081 그래프와 y=x ─────────────────────────────

const L5 = ["a", "b", "c", "d", "e"] as const;
const round = (v: number, d = 3): number => Number(v.toFixed(d));

/**
 * 계단이 다섯 칸 서는 증가함수 `y=αx²+βx+γ`. `up` 이면 `y=x` 위쪽(f(a)=b), 아니면 아래쪽(f(b)=a).
 */
function staircase(rng: Rng, up: boolean) {
  return attempt(() => {
    const u = (lo: number, hi: number) => lo + rng() * (hi - lo);
    const q2 = round(up ? -u(0.01, 0.045) : u(0.01, 0.045));
    const q1 = round(up ? u(0.9, 1.35) : u(0.5, 1));
    const q0 = round(up ? u(1, 2.4) : u(-1.6, 0.4));
    const f = (x: number) => (q2 * x + q1) * x + q0;
    const seq = [up ? u(0.9, 1.5) : u(8.4, 9.3)];
    for (let i = 0; i < 4; i += 1) seq.push(f(seq[i]!));
    const ts = up ? seq : [...seq].reverse();
    const gaps = ts.slice(1).map((t, i) => t - ts[i]!);
    if (gaps.some((g) => g < 1.35 || g > 2.7)) return null;
    if (Math.max(...gaps) - Math.min(...gaps) < 0.25) return null;
    if (ts[0]! < 0.9 || ts[4]! > 9.3) return null;
    const domain: [number, number] = up
      ? [round(ts[0]! - 0.6), round(ts[3]! + 0.6)]
      : [round(ts[1]! - 0.5), round(ts[4]! + 0.3)];
    if (f(domain[0]) < 0.25 || f(domain[1]) > 10) return null;
    if (2 * q2 * domain[0] + q1 < 0.2 || 2 * q2 * domain[1] + q1 < 0.2)
      return null;
    return { coefficients: [q2, q1, q0], f, ts, domain };
  }, 20000);
}

function readGraph(rng: Rng): GapBody {
  const up = rng() < 0.5;
  const { coefficients, f, ts, domain } = staircase(rng, up);
  const step = up ? 1 : -1;
  const name = (i: number) => L5[i]!;
  const comp = (n: number) => Array(n).fill("f").join("\\circ ");
  const O = [0, 0];
  const segments: Record<string, unknown>[] = [
    { from: O, to: [10.2, 10.2], strokeWidth: 1.4 },
  ];
  ts.forEach((t, i) => {
    const hasF = up ? i < 4 : i > 0;
    // 세로 점선은 x축에서 그래프와 직선 y=x 가운데 먼 쪽까지, 가로 점선은 그래프에서 직선까지
    const top = Math.max(t, hasF ? f(t) : 0);
    const at = round(t, 4);
    segments.push({
      from: [at, 0],
      to: [at, round(top, 4)],
      dashed: true,
      strokeWidth: 0.9,
    });
    if (hasF)
      segments.push({
        from: [at, round(f(t), 4)],
        to: [round(f(t), 4), round(f(t), 4)],
        dashed: true,
        strokeWidth: 0.9,
      });
  });
  const end = [domain[1], round(f(domain[1]))];
  const figureSpec = {
    version: "graph-1",
    xRange: [-0.9, 11],
    yRange: [-1.1, 11],
    width: 340,
    height: 340,
    curves: [{ coefficients, domain }],
    segments,
    labels: [
      { at: O, text: "$O$", dx: -9, dy: 16 },
      ...ts.map((t, i) => ({
        at: [round(t, 4), 0],
        text: `$${name(i)}$`,
        dy: 16,
      })),
      up
        ? { at: end, text: "$y=f(x)$", dx: -8, dy: -8, anchor: "end" }
        : { at: end, text: "$y=f(x)$", dx: 7, dy: 8, anchor: "start" },
      up
        ? { at: [10.2, 10.2], text: "$y=x$", dx: 7, dy: 8, anchor: "start" }
        : { at: [10.2, 10.2], text: "$y=x$", dx: -10, dy: 0, anchor: "end" },
    ],
    // 오른쪽 끝의 식 이름이 점선 · 직선과 겹치지 않고 들어갈 자리
    marginRight: 48,
  };
  // 한 항 — 합성 n번(또는 그 역함수)에 넣을 문자와 결과
  const part = (inverse: boolean, n: number) => {
    const move = (inverse ? -1 : 1) * step * n;
    const from = pickOne(
      rng,
      [0, 1, 2, 3, 4].filter((i) => i + move >= 0 && i + move <= 4),
    );
    const to = from + move;
    const tex = `(${comp(n)})${inverse ? "^{-1}" : ""}(${name(from)})`;
    // f 를 차례로 따라간다. 역함수면 결과에서 출발해 from 에 닿는다
    const start = inverse ? to : from;
    const chain = Array.from({ length: n }, (_, j) => {
      const x = start + step * j;
      return `f(${name(x)})=${name(x + step)}`;
    });
    if (inverse) chain.reverse();
    const why = inverse
      ? `$${tex}=k$라 하면 $(${comp(n)})(k)=${name(from)}$이고, $${chain.join("$, $")}$이므로 $k=${name(to)}$`
      : `$${chain.join("$, $")}$이므로 $${tex}=${name(to)}$`;
    return { tex, to, why };
  };
  const single = rng() < 0.45;
  const { parts, answer } = attempt(() => {
    const parts = single
      ? [part(true, randInt(rng, 2, 3))]
      : [part(false, randInt(rng, 2, 3)), part(true, randInt(rng, 1, 2))];
    // f^{-1} 하나는 괄호 없이 쓴다
    const tos = asc(parts.map((p) => p.to));
    if (new Set(tos).size < tos.length) return null;
    return { parts, answer: tos.map(name).join("+") };
  });
  const clean = (t: string) => t.replace(/\(f\)/g, "f");
  const others = single
    ? L5.filter((l) => l !== answer)
    : L5.flatMap((x, i) => L5.slice(i + 1).map((y) => `${x}+${y}`));
  const distractors = pickDistractors(rng, answer, others);
  if (!distractors) throw new Error("문자 보기가 모자랍니다");
  const read = (up ? ts.slice(0, 4) : ts.slice(1)).map((_, i) => {
    const x = up ? i : i + 1;
    return `$f(${name(x)})=${name(x + step)}$`;
  });
  return {
    content: `역함수가 존재하는 함수 $y=f(x)$의 그래프와 직선 $y=x$가 그림과 같을 때, $${clean(parts.map((p) => p.tex).join("+"))}$의 값을 구하시오. (단, 모든 점선은 $x$축 또는 $y$축에 평행하다.)`,
    answer: $(answer),
    distractors,
    solution: [
      `직선 $y=x$ 위의 점은 $x$좌표와 $y$좌표가 같으므로, 점선을 따라 읽으면 ${read.join(", ")}`,
      ...parts.map((p) => clean(p.why)),
      ...(single ? [] : [`따라서 구하는 값은 $${answer}$`]),
    ].join("\n"),
    difficulty: single ? "응용" : "심화하",
    facts: { up: Number(up), single: Number(single) },
    figureSpec,
  };
}

// ───────────────────────────── 048 행렬의 모든 성분의 합 ─────────────────────────────

type Mat = number[][];
const matTex = (m: Mat): string =>
  `\\begin{pmatrix}${m.map((r) => r.join("&")).join("\\\\")}\\end{pmatrix}`;
const blend = (k: number, A: Mat, l: number, B: Mat): Mat =>
  A.map((r, i) => r.map((v, j) => k * v + l * B[i]![j]!));

function matrixSum(rng: Rng): GapBody {
  return attempt(() => {
    const cols = pickOne(rng, [2, 2, 3]);
    const draw = (): Mat =>
      range(1, 2).map(() => range(1, cols).map(() => randInt(rng, -5, 6)));
    const mode = randInt(rng, 0, 3);
    let [A, B] = [draw(), draw()];
    const k = randInt(rng, 2, 4);
    const l = randInt(rng, 2, 5);
    let X: Mat;
    let ask: string;
    let steps: string[];
    const AB = (p: number, q: number) =>
      linTex([
        [p, "A"],
        [q, "B"],
      ]);
    if (mode === 0) {
      const [p, q] = pickOne(rng, [
        [k, -l],
        [k, l],
        [1, -l],
        [k, -1],
      ] as const);
      X = blend(p, A, q, B);
      ask = `행렬 $${AB(p, q)}$의 모든 성분의 합을`;
      steps = [`$${AB(p, q)}=${matTex(X)}$`];
    } else if (mode === 1) {
      const p = pickOne(rng, [1, 2, -2, 3]);
      X = blend(-p, A, l, B);
      ask = `$X${term(p, "A")}=${l}B$를 만족시키는 행렬 $X$의 모든 성분의 합을`;
      steps = [
        `$X${term(p, "A")}=${l}B$에서 $X=${AB(-p, l)}$`,
        `따라서 $X=${matTex(X)}$`,
      ];
    } else if (mode === 2) {
      X = blend(k, A, l, B);
      const m = k - 1;
      // k(X-A)=mX+lB 이면 X=kA+lB
      ask = `$${k}(X-A)=${coefPrefix(m)}X+${l}B$를 만족시키는 행렬 $X$의 모든 성분의 합을`;
      steps = [
        `$${k}X-${k}A=${coefPrefix(m)}X+${l}B$에서 $X=${AB(k, l)}$`,
        `따라서 $X=${matTex(X)}$`,
      ];
    } else {
      const Y = draw();
      X = draw();
      A = blend(1, X, 1, Y);
      B = blend(1, X, -1, Y);
      ask = `$X+Y=A$, $X-Y=B$를 만족시키는 두 행렬 $X$, $Y$가 있다. 행렬 $X$의 모든 성분의 합을`;
      steps = [
        `두 식을 변끼리 더하면 $2X=A+B$이므로 $X=\\dfrac{1}{2}(A+B)$`,
        `$A+B=${matTex(blend(1, A, 1, B))}$이므로 $X=${matTex(X)}$`,
      ];
    }
    const flat = X.flat();
    const total = sum(flat);
    if (flat.filter((v) => v === 0).length > 1) return null;
    if ([A, B].some((m) => m.flat().filter((v) => v === 0).length > 1))
      return null;
    return {
      content: `두 행렬 $A=${matTex(A)}$, $B=${matTex(B)}$에 대하여 ${ask} 구하시오.`,
      answer: numAnswer(total),
      solution: [
        ...steps,
        `모든 성분의 합은 $${addTex(flat.filter((v) => v !== 0))}=${total}$`,
      ].join("\n"),
      difficulty: mode === 0 ? ("기본" as const) : ("응용" as const),
      facts: { mode, total },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_COMMON_1: HighTypeEntry[] = [
  gapEntry(
    C2,
    "유한집합의 원소의 개수",
    "H1-001",
    "합집합·교집합의 원소 개수 구하기",
    unionCount,
  ),
  gapEntry(
    C2,
    "집합 사이의 포함관계",
    "H1-004",
    "원소·부분집합 기호의 옳고 그름",
    symbolsFlat,
  ),
  gapEntry(
    C2,
    "합집합과 교집합",
    "H1-010",
    "집합의 연산 조건을 만족하는 집합의 개수",
    sameUnion,
  ),
  gapEntry(
    C2,
    "합집합과 교집합",
    "H1-017",
    "약수의 집합 사이에 낀 집합의 개수",
    divisorSets,
  ),
  gapEntry(
    C2,
    "집합 사이의 포함관계",
    "H1-040",
    "집합을 원소로 갖는 집합의 기호 판별",
    symbolsNested,
  ),
  gapEntry(
    C2,
    "집합의 뜻과 표현",
    "H1-049",
    "집합이 아닌 모임 고르기",
    notASet,
  ),
  gapEntry(
    C2,
    "여집합과 차집합",
    "H1-066",
    "차집합 조건을 만족하는 집합의 원소 합 최소",
    minSum,
  ),
  gapEntry(
    C1,
    "순열",
    "H1-008",
    "숫자를 골라 만든 자연수 중 배수의 개수",
    multipleNumbers,
  ),
  gapEntry(
    C1,
    "조합",
    "H1-018",
    "조합 등식을 만족하는 자연수 구하기",
    combEquation,
  ),
  gapEntry(
    C1,
    "경우의 수",
    "H1-019",
    "자연수의 양의 약수의 개수",
    divisorCount,
  ),
  gapEntry(
    C1,
    "경우의 수",
    "H1-023",
    "두 주사위 눈의 합이 배수인 경우의 수",
    diceSum,
  ),
  gapEntry(
    C1,
    "미지수가 2개인 연립이차방정식(2)",
    "H1-015",
    "인수분해되는 연립이차방정식 해의 합의 최댓값",
    maxSum,
  ),
  gapEntry(
    C1,
    "삼차방정식과 사차방정식(1)",
    "H1-036",
    "사차방정식의 두 허근의 대칭식의 값",
    quarticRoots,
  ),
  gapEntry(
    C1,
    "삼차방정식의 근과 계수의 관계",
    "H1-072",
    "한 허근으로 삼차방정식의 계수 구하기",
    cubicFromRoot,
  ),
  gapEntry(
    C1,
    "미지수가 2개인 연립이차방정식(2)",
    "H1-089",
    "인수분해되는 연립이차방정식",
    minProduct,
  ),
  gapEntry(
    C1,
    "복잡한 식의 인수분해(2)",
    "H1-047",
    "사차식의 인수분해와 계수의 합",
    quarticFactor,
  ),
  gapEntry(
    C1,
    "복잡한 식의 인수분해(1)",
    "H1-086",
    "네 일차식의 곱을 완전제곱식으로 만들기",
    fourFactors,
  ),
  gapEntry(
    C2,
    "역함수(2)",
    "H1-080",
    "합성함수의 역함수를 포함한 함숫값",
    inverseOfComposite,
  ),
  gapEntry(
    C2,
    "역함수(2)",
    "H1-081",
    "그래프와 직선으로 합성·역함수 값 읽기",
    readGraph,
  ),
  gapEntry(
    C1,
    "행렬의 덧셈, 뺄셈과 실수배",
    "H1-048",
    "행렬의 연산 결과의 모든 성분의 합",
    matrixSum,
  ),
];
