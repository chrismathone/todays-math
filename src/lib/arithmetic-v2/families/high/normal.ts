import type { ArithmeticV2Answer, ArithmeticV2Definition } from "../../types";
import {
  listed,
  numberAnswer,
  q,
  readSurd,
  shown,
  surd,
  surdAnswer,
  withEul,
  type Q,
} from "./algebraShared";
import { near, thin } from "./calculusShared";
import { rowsOf, view } from "./common2Shared";
import { namedAnswer, range, rational, readNamed, once } from "./core";
import {
  B,
  BAR,
  below,
  between,
  countWords,
  decimal,
  decimalAnswer,
  distribution,
  E,
  fr,
  HAT,
  is,
  isDecimal,
  it,
  ital,
  LE,
  meanOf,
  N,
  Pr,
  SD,
  slice,
  sliceAgain,
  SLICES,
  spread,
  tableNote,
  unitOf,
  V,
  varianceOf,
} from "./statisticsShared";

const normal = unitOf("정규분포");
const sample = unitOf("모평균과 표본평균");
const meanGuess = unitOf("모평균의 추정");
const ratioGuess = unitOf("모비율의 추정");

const X = it("X");
const Z = (t: boolean) => ital("Z", t);
const MEAN = `$${BAR(true)}$`;
const RATIO = `$${HAT(true)}$`;
/** 표에서 읽어야 하는 넓이의 끝. */
const ends = (kind: number, a: number, b: number) =>
  kind === 0 ? [a, b] : [a];
/** 표준편차 s 의 u/2 배만큼 떨어진 값. */
const point = (m: number, s: number, u: number) => m + (u * s) / 2;

// ───────────────────────── 정규분포 ─────────────────────────

const standardProbability = normal(
  "ps-standard-normal-probability",
  "표준정규분포에서 확률 구하기",
  "표준정규분포의 그래프가 세로축에 대하여 대칭임을 이용하여 주어진 확률을 더하거나 뺍니다.",
  () => SLICES.filter(([kind, a]) => kind > 0 || a !== 0).map((v) => [...v]),
  ([kind, a, b]) =>
    view(
      `다음 확률을 구하시오. ${tableNote(...ends(kind, a, b))}`,
      (t) => between(kind, decimal(a * 5, 1), decimal(b * 5, 1), t, Z(t)),
      () => decimalAnswer(slice(kind, a, b), 4),
      (answer) => isDecimal(answer, sliceAgain(kind, a, b) / 10000),
    ),
);
/** [평균, 표준편차] */
const SETTINGS = once(() =>
  rowsOf(
    [
      [10, 12, 20, 25, 30, 40, 50, 60, 70, 75, 80, 100, 120],
      [1, 2, 3, 4, 5, 6, 8, 10, 12],
    ],
    ([m, s]) => m >= 3 * s + 1,
  ),
);
const NORMALS = once(() =>
  SETTINGS().flatMap(([m, s]) =>
    SLICES.filter(
      (v) =>
        ends(v[0], v[1], v[2]).every((u) => (u * s) % 2 === 0) &&
        thin(9, m, s, ...v),
    ).map((v) => [m, s, ...v]),
  ),
);
const inX = (
  [m, s, kind, a, b]: readonly number[],
  t: boolean,
  name = ital("X", t),
) => between(kind, String(point(m, s, a)), String(point(m, s, b)), t, name);
const standardize = normal(
  "ps-normal-standardize",
  "정규분포의 확률을 표준정규분포의 확률로 바꾸기",
  "확률변수의 값에서 평균을 뺀 뒤 표준편차로 나눕니다.",
  () => NORMALS().filter((v) => v[2] === 0 && thin(3, 1, ...v)),
  (v) => {
    const [m, s, , a, b] = v;
    const names = ["a", "b"];
    return view(
      `정규분포 $${N(m, s, true)}$을 따르는 확률변수 ${X}를 표준화한 확률변수를 ${it("Z")}라 할 때, 다음 등식을 만족시키는 두 상수 $a$, $b$의 값을 각각 구하시오. (단, 두 범위는 같은 사건을 나타낸다.)`,
      (t) => `${inX(v, t)}=${between(0, "a", "b", t, Z(t))}`,
      () => namedAnswer(names, [rational(a, 2), rational(b, 2)]),
      (answer) => {
        const p = readNamed(answer, names)?.map(
          ([n, d]) => Number(n) / Number(d),
        );
        return (
          !!p &&
          near(p[0] * s + m, point(m, s, a), 1e-9) &&
          near(p[1] * s + m, point(m, s, b), 1e-9)
        );
      },
    );
  },
);
/** 밀도를 직접 적분한 값 (넷째 자리까지). */
const tableRead = (z: number) => below(Math.round(z * 2));
const normalProbability = normal(
  "ps-normal-probability",
  "정규분포에서 확률 구하기",
  "표준화하여 표준정규분포의 확률로 바꾼 뒤 주어진 확률을 이용합니다.",
  () => NORMALS(),
  (v) => {
    const [m, s, kind, a, b] = v;
    return view(
      `확률변수 ${X}가 정규분포 $${N(m, s, true)}$을 따를 때, 다음 확률을 구하시오. ${tableNote(...ends(kind, a, b))}`,
      (t) => inX(v, t),
      () => decimalAnswer(slice(kind, a, b), 4),
      (answer) => {
        const [low, high] = [point(m, s, a), point(m, s, b)].map((x) =>
          tableRead((x - m) / s),
        );
        return isDecimal(
          answer,
          (kind === 0 ? high - low : kind === 1 ? 10000 - low : low) / 10000,
        );
      },
    );
  },
);
const symmetryMean = normal(
  "ps-normal-symmetry-mean",
  "정규분포의 대칭성으로 평균 구하기",
  "두 확률이 같으면 두 값의 한가운데가 평균입니다.",
  // [작은 값, 큰 값, 부등호의 방향]
  () =>
    rowsOf(
      [range(2, 40), range(4, 80), [0, 1]],
      ([a, b, o]) => b > a + 2 && b - a < 41 && thin(16, a, b, o),
    ),
  ([a, b, o]) =>
    view(
      `정규분포를 따르는 확률변수 ${X}에 대하여 다음이 성립할 때, ${X}의 평균을 구하시오.`,
      (t) =>
        o
          ? `${between(1, String(a), "", t)}=${between(2, String(b), "", t)}`
          : `${between(2, String(a), "", t)}=${between(1, String(b), "", t)}`,
      () => numberAnswer(a + b, 2),
      (answer) => {
        // 평균에서 두 값까지의 거리가 같고 방향이 반대인가.
        const m = Number(answer.exact[0]) / Number(answer.exact[1]);
        return near(m - a, b - m, 1e-9);
      },
    ),
);
/** 표준정규분포의 누적확률 — 밀도를 잘게 나누어 적분한다. */
const cumulative = (z: number) => {
  const n = 200;
  const h = z / n;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += h * Math.exp(-(((i + 0.5) * h) ** 2) / 2);
  return 0.5 + sum / Math.sqrt(2 * Math.PI);
};
const symmetryProbability = normal(
  "ps-normal-symmetry-probability",
  "정규분포의 대칭성으로 확률 구하기",
  "평균을 기준으로 양쪽의 확률이 각각 0.5임을 이용합니다.",
  // [평균, 떨어진 거리, 주어진 확률 × 100, 묻는 범위]
  () =>
    rowsOf(
      [
        [10, 20, 30, 40, 50, 60, 80, 100],
        [2, 3, 4, 5, 6, 8],
        [60, 65, 70, 72, 75, 78, 80, 84, 85, 88, 90, 92, 95, 96, 98],
        range(0, 3),
      ],
      ([m, d, p, o]) => thin(15, m, d, p, o),
    ),
  ([m, d, p, o]) => {
    const asked = (t: boolean) =>
      o === 0
        ? between(0, String(m), String(m + d), t)
        : o === 1
          ? between(2, String(m - d), "", t)
          : o === 2
            ? between(0, String(m - d), String(m + d), t)
            : between(1, String(m - d), "", t);
    return view(
      `평균이 $${m}$인 정규분포를 따르는 확률변수 ${X}에 대하여 다음이 성립할 때, $${asked(true)}$의 값을 구하시오.`,
      (t) => `${between(2, String(m + d), "", t)}=${decimal(p, 2)}`,
      () => decimalAnswer([p - 50, 100 - p, 2 * p - 100, p][o], 2),
      (answer) => {
        // 주어진 확률에 맞는 표준편차를 찾아 다시 적분한다.
        let [low, high] = [0, 4];
        for (let i = 0; i < 50; i++) {
          const z = (low + high) / 2;
          if (cumulative(z) < p / 100) low = z;
          else high = z;
        }
        const [up, down] = [cumulative(low), cumulative(-low)];
        const v = [up - 0.5, down, up - down, 1 - down][o];
        const got = Number(answer.exact[0]) / 100;
        return (
          answer.exact[1] === "2" &&
          Math.abs(got - v) < 1e-6 &&
          isDecimal(answer, got)
        );
      },
    );
  },
);
const boundary = normal(
  "ps-normal-find-boundary",
  "확률이 주어질 때 확률변수의 값 구하기",
  "주어진 확률에 맞는 표준정규분포의 값을 찾아 표준화한 식과 비교합니다.",
  // [평균, 표준편차, 종류(1 이상, 2 이하), u]
  () =>
    SETTINGS().flatMap(([m, s]) =>
      rowsOf([
        [1, 2],
        [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6],
      ])
        .filter(([kind, u]) => (u * s) % 2 === 0 && thin(6, m, s, kind, u))
        .map((v) => [m, s, ...v]),
    ),
  ([m, s, kind, u]) =>
    view(
      `확률변수 ${X}가 정규분포 $${N(m, s, true)}$을 따를 때, 다음 등식을 만족시키는 상수 $k$의 값을 구하시오. ${tableNote(u)}`,
      (t) => `${between(kind, "k", "", t)}=${decimal(slice(kind, u, 0), 4)}`,
      () => numberAnswer(point(m, s, u)),
      (answer) => {
        const right = sliceAgain(kind, u, 0);
        const works = range(-6, 6).filter(
          (v) => sliceAgain(kind, v, 0) === right,
        );
        return works.length === 1 && is(answer, m + (works[0] * s) / 2);
      },
    ),
);
/** 평균과 표준편차가 정수인 이항분포 [n, 분자, 분모, 평균, 표준편차]. */
const APPROX = once(() =>
  rowsOf([range(36, 1200), range(1, 9), [2, 3, 4, 5, 6, 10]], ([n, a, b]) => {
    if (a >= b || q(a, b)[1] !== b || (n * a) % b) return false;
    const s = Math.sqrt((n * a * (b - a)) / (b * b));
    return Number.isInteger(s) && s > 1 && (n * a) / b >= 5 && s < 16;
  }).map(([n, a, b]) => [
    n,
    a,
    b,
    (n * a) / b,
    Math.sqrt((n * a * (b - a)) / (b * b)),
  ]),
);
const lawOf = ([n, a, b]: readonly number[], t: boolean) =>
  B(n, fr([a, b], t), t);
/** 정규분포를 적는 답 [평균, 표준편차의 분자, 분모]. */
const laws = shown(
  "expression",
  ([m, s, d], t) =>
    N(
      m,
      d === 1
        ? s
        : t
          ? `\\left(${fr([s, d], t)}\\right)`
          : `(${fr([s, d], t)})`,
      t,
    ),
  ([, s, d, ...rest]) =>
    rest.length === 0 && d > 0 && s > 0 && q(s, d)[1] === d,
);
const approximation = normal(
  "ps-binomial-to-normal",
  "이항분포를 정규분포로 근사하기",
  "이항분포의 평균과 분산을 구하여 같은 평균과 분산을 갖는 정규분포로 나타냅니다.",
  () => APPROX(),
  (v) =>
    view(
      `확률변수 ${X}가 다음 이항분포를 따를 때, ${X}가 근사적으로 따르는 정규분포를 $${N("m", "\\sigma", true)}$ 꼴로 나타내시오.`,
      (t) => lawOf(v, t),
      () => laws.write(v[3], v[4], 1),
      (answer) => {
        const p = laws.read(answer);
        const [n, a, b] = v;
        // 한 번의 시행(0 또는 1)의 평균과 분산을 n 배 한다.
        const [m, s] = spread([0, 1], [1 - a / b, a / b]);
        return (
          !!p &&
          near(p[0], n * m, 1e-9) &&
          near((p[1] / p[2]) ** 2, n * s, 1e-9)
        );
      },
    ),
);
const approximateProbability = normal(
  "ps-binomial-normal-probability",
  "이항분포의 확률을 정규분포로 구하기",
  "근사하는 정규분포를 구한 뒤 표준화합니다.",
  () =>
    APPROX().flatMap((v) =>
      SLICES.filter(
        (w) =>
          ends(w[0], w[1], w[2]).every((u) => (u * v[4]) % 2 === 0) &&
          thin(22, v[0], v[1], v[2], ...w),
      ).map((w) => [...v, ...w]),
    ),
  ([n, a, b, m, s, kind, u, w]) =>
    view(
      `확률변수 ${X}가 이항분포 $${lawOf([n, a, b], true)}$${withEul(a)} 따를 때, 정규분포를 이용하여 다음 확률을 구하시오. ${tableNote(...ends(kind, u, w))}`,
      (t) => inX([m, s, kind, u, w], t),
      () => decimalAnswer(slice(kind, u, w), 4),
      (answer) => {
        const [mean, variance] = spread([0, 1], [1 - a / b, a / b]);
        const z = (x: number) => (x - n * mean) / Math.sqrt(n * variance);
        const [low, high] = [point(m, s, u), point(m, s, w)].map((x) =>
          tableRead(z(x)),
        );
        return isDecimal(
          answer,
          (kind === 0 ? high - low : kind === 1 ? 10000 - low : low) / 10000,
        );
      },
    ),
);

// ───────────────────────── 표본평균 ─────────────────────────

const MOMENT = [E, V, SD];
const SAMPLE =
  "모평균이 $m$, 모표준편차가 $\\sigma$인 모집단에서 크기가 $n$인 표본을 임의추출할 때, 표본평균을";
const known = (list: readonly (readonly [string, string])[], t: boolean) =>
  listed(
    list.map(([name, v]) => `${name === "σ" && t ? "\\sigma" : name}=${v}`),
    t,
  );
const surdOr = (kind: number, v: Q) =>
  kind < 2 ? numberAnswer(...v) : surdAnswer(surd(0, 1, v[0] * v[1], v[1]));
const surdIs = (answer: ArithmeticV2Answer, kind: number, x: number) =>
  kind < 2 ? is(answer, x) : near(readSurd(answer), x, 1e-9);
const sampleMoments = sample(
  "ps-sample-mean-moments",
  "표본평균의 평균, 분산, 표준편차 구하기",
  "표본평균의 평균은 모평균과 같고, 분산은 모분산을 표본의 크기로 나눈 값, 표준편차는 분산의 양의 제곱근입니다.",
  // [종류, 모평균, 모표준편차, 표본의 크기]
  () =>
    rowsOf(
      [
        range(0, 2),
        [10, 20, 35, 50, 60, 80, 100],
        [2, 3, 4, 5, 6, 8, 10, 12],
        [4, 8, 9, 12, 16, 18, 25, 32, 36, 49, 50, 64, 81, 100],
      ],
      (v) => thin(12, ...v),
    ),
  ([kind, m, s, n]) =>
    view(
      `${SAMPLE} ${MEAN}라 하자. 다음과 같을 때, $${MOMENT[kind](BAR(true), true)}$의 값을 구하시오.`,
      (t) =>
        known(
          [
            ["m", String(m)],
            ["σ", String(s)],
            ["n", String(n)],
          ],
          t,
        ),
      () => surdOr(kind, kind ? q(s * s, n) : [m, 1]),
      (answer) => {
        // 분산은 뽑은 값마다 더해진다. 합을 n 으로 나눈다.
        let [mean, variance] = [0, 0];
        for (let i = 0; i < n; i++) {
          mean += m / n;
          variance += (s / n) ** 2;
        }
        return surdIs(
          answer,
          kind,
          [mean, variance, Math.sqrt(variance)][kind],
        );
      },
    ),
);
/** [모평균, 모표준편차, √n] */
const SAMPLES = once(() =>
  rowsOf(
    [
      [20, 30, 45, 50, 60, 75, 80, 100, 120],
      [2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 18, 20],
      [2, 3, 4, 5, 6, 7, 8, 10],
    ],
    ([m, s, r]) => m >= 2 * s && q(s, r)[1] < 4,
  ),
);
const sampleLaw = sample(
  "ps-sample-mean-distribution",
  "표본평균이 따르는 정규분포 구하기",
  "평균은 그대로이고 표준편차는 표본의 크기의 양의 제곱근으로 나눕니다.",
  () => SAMPLES().filter((v) => thin(4, 3, ...v)),
  ([m, s, r]) =>
    view(
      `다음 정규분포를 따르는 모집단에서 크기가 $${r * r}$인 표본을 임의추출할 때, 표본평균 ${MEAN}가 따르는 정규분포를 구하시오.`,
      (t) => N(m, s, t),
      () => laws.write(m, ...q(s, r)),
      (answer) => {
        const v = laws.read(answer);
        return (
          !!v && v[0] === m && near((v[1] / v[2]) ** 2 * r * r, s * s, 1e-9)
        );
      },
    ),
);
const sampleProbability = sample(
  "ps-sample-mean-probability",
  "표본평균의 확률 구하기",
  "표본평균이 따르는 정규분포를 구한 뒤 표준화합니다.",
  () =>
    SAMPLES()
      .filter(([, s, r]) => s % r === 0)
      .flatMap(([m, s, r]) =>
        SLICES.filter(
          (w) =>
            ends(w[0], w[1], w[2]).every((u) => (u * (s / r)) % 2 === 0) &&
            thin(13, m, s, r, ...w),
        ).map((w) => [m, s, r, ...w]),
      ),
  ([m, s, r, kind, a, b]) =>
    view(
      `정규분포 $${N(m, s, true)}$을 따르는 모집단에서 크기가 $${r * r}$인 표본을 임의추출할 때, 표본평균 ${MEAN}에 대하여 다음 확률을 구하시오. ${tableNote(...ends(kind, a, b))}`,
      (t) => inX([m, s / r, kind, a, b], t, BAR(t)),
      () => decimalAnswer(slice(kind, a, b), 4),
      (answer) => {
        const spreadOf = Math.sqrt((s * s) / (r * r));
        const [low, high] = [point(m, s / r, a), point(m, s / r, b)].map((x) =>
          tableRead((x - m) / spreadOf),
        );
        return isDecimal(
          answer,
          (kind === 0 ? high - low : kind === 1 ? 10000 - low : low) / 10000,
        );
      },
    ),
);
const POPULATIONS: readonly number[][] = [
  [0, 1, 2],
  [1, 2, 3],
  [1, 3, 5],
  [2, 4, 6],
  [0, 2, 4],
  [1, 2, 3, 4],
  [0, 1, 2, 3],
];
const sampleTable = sample(
  "ps-sample-mean-from-table",
  "모집단의 확률분포표에서 표본평균의 평균, 분산 구하기",
  "모집단의 평균과 분산을 먼저 구한 뒤 표본의 크기를 이용합니다.",
  // [모집단, 종류, n, 무게 …]
  () =>
    POPULATIONS.flatMap((xs, i) =>
      [4, 5, 6, 8, 10].flatMap((D) =>
        rowsOf(
          [
            [0, 1],
            [2, 3, 4, 5, 6, 8, 9, 10],
            ...xs.map(() => range(1, D - xs.length + 1)),
          ],
          ([kind, n, ...w]) =>
            w.reduce((s, k) => s + k, 0) === D &&
            w.some((k) => q(k, D)[1] === D) &&
            meanOf(xs, w)[1] < 3 &&
            // 평균은 표본의 크기와 상관없으므로 표마다 크기를 하나만 쓴다.
            (kind
              ? thin(7, i, kind, n, ...w)
              : n === 2 + ((i + 3 * w[0] + w[1]) % 5)),
        ).map((v) => [i, ...v]),
      ),
    ),
  ([i, kind, n, ...w]) => {
    const xs = POPULATIONS[i];
    const D = w.reduce((s, k) => s + k, 0);
    return view(
      `모집단의 확률변수 ${X}의 확률분포가 다음 표와 같다. 이 모집단에서 크기가 $${n}$인 표본을 임의추출할 때, 표본평균 ${MEAN}에 대하여 $${MOMENT[kind](BAR(true), true)}$의 값을 구하시오.`,
      (t) =>
        distribution(
          xs,
          w.map((k) => fr(q(k, D), t)),
          t,
        ),
      () => {
        const [a, b] = varianceOf(xs, w);
        return numberAnswer(...(kind ? q(a, b * n) : meanOf(xs, w)));
      },
      (answer) => {
        // 표본을 하나씩 더해 가며 합의 분포를 쌓고, n 으로 나누어 평균과 분산을 구한다.
        let sums = new Map([[0, 1]]);
        for (let k = 0; k < n; k++) {
          const next = new Map<number, number>();
          for (const [s, p] of sums)
            xs.forEach((x, j) =>
              next.set(s + x, (next.get(s + x) ?? 0) + (p * w[j]) / D),
            );
          sums = next;
        }
        const list = [...sums];
        return is(
          answer,
          spread(
            list.map(([s]) => s / n),
            list.map(([, p]) => p),
          )[kind],
        );
      },
    );
  },
);
const sampleChance = sample(
  "ps-sample-mean-small-population",
  "복원추출한 표본평균의 확률 구하기",
  "표본평균이 주어진 값이 되는 순서쌍을 모두 찾습니다.",
  // [n, 합, 수 …]
  () =>
    [2, 3].flatMap((n) =>
      [
        [1, 2, 3],
        [1, 3, 5],
        [2, 4, 6],
        [0, 1, 2],
        [1, 2, 3, 4],
        [1, 3, 5, 7],
        [2, 4, 6, 8],
        [1, 1, 2],
        [1, 2, 2, 3],
        [1, 1, 3, 5],
        [2, 2, 4, 6],
        [1, 2, 3, 4, 5],
        [1, 1, 2, 3],
        [2, 4, 4, 6],
      ].flatMap((xs) =>
        range(n * Math.min(...xs), n * Math.max(...xs))
          .filter(
            (sum) =>
              countWords(
                xs.length,
                n,
                (v) => v.reduce((s, i) => s + xs[i], 0) === sum,
              ) > 1 && (n === 2 ? true : sum % 3 === 0),
          )
          .map((sum) => [n, sum, ...xs]),
      ),
    ),
  ([n, sum, ...xs]) =>
    view(
      `다음 수가 하나씩 적힌 공 $${xs.length}$개가 들어 있는 주머니에서 임의로 공을 한 개씩 $${n}$번 복원추출할 때, 꺼낸 공에 적힌 수의 평균을 ${MEAN}라 하자. $${Pr(`${BAR(true)}=${fr(q(sum, n), true)}`, true)}$의 값을 구하시오.`,
      (t) => xs.join(t ? ",\\ " : ", "),
      () =>
        numberAnswer(
          countWords(
            xs.length,
            n,
            (v) => v.reduce((s, i) => s + xs[i], 0) === sum,
          ),
          xs.length ** n,
        ),
      (answer) => {
        // 처음 하나를 정하고 나머지의 합을 되풀이해 센다.
        const ways = (k: number, left: number): number =>
          k === 0
            ? left === 0
              ? 1
              : 0
            : xs.reduce((s, x) => s + ways(k - 1, left - x), 0);
        return is(answer, ways(n, sum) / xs.length ** n);
      },
    ),
);
const sampleSize = sample(
  "ps-sample-mean-find-size",
  "표본평균의 분산이나 표준편차로 표본의 크기 구하기",
  "표본평균의 분산이나 표준편차를 표본의 크기에 대한 식으로 나타냅니다.",
  // [종류(1 분산, 2 표준편차), σ, n]
  () =>
    rowsOf(
      [
        [1, 2],
        [2, 3, 4, 5, 6, 8, 10, 12, 15, 20],
        [4, 9, 16, 25, 36, 49, 64, 100, 8, 12, 20, 50],
      ],
      ([kind, s, n]) =>
        kind === 1
          ? q(s * s, n)[1] < 5
          : Number.isInteger(Math.sqrt(n)) && q(s, Math.sqrt(n))[1] < 6,
    ),
  ([kind, s, n]) =>
    view(
      `모표준편차가 $${s}$인 모집단에서 크기가 $n$인 표본을 임의추출할 때, 표본평균 ${MEAN}에 대하여 다음이 성립한다. 자연수 $n$의 값을 구하시오.`,
      (t) =>
        `${MOMENT[kind](BAR(t), t)}=${fr(kind === 1 ? q(s * s, n) : q(s, Math.sqrt(n)), t)}`,
      () => numberAnswer(n),
      (answer) => {
        const f = (x: number) => (kind === 1 ? (s * s) / x : s / Math.sqrt(x));
        const works = range(1, 200).filter((x) => near(f(x), f(n), 1e-9));
        return works.length === 1 && is(answer, works[0]);
      },
    ),
);

// ───────────────────────── 추정 ─────────────────────────

/** 신뢰도: [%, z × 100] */
const LEVELS = [
  [95, 196],
  [99, 258],
] as const;
const levelNote = (l: number) =>
  `(단, ${it("Z")}가 표준정규분포를 따르는 확률변수일 때, $${Pr(`|{Z}|${LE(true)}${decimal(LEVELS[l][1], 2)}`, true)}=0.${LEVELS[l][0]}$로 계산한다.)`;
/** 신뢰구간: [아래 끝, 위 끝, 소수 자릿수] */
const interval = (name: string) => {
  const form = shown(
    "expression",
    ([a, b, s], t) => `${decimal(a, s)}${LE(t)}${name}${LE(t)}${decimal(b, s)}`,
    (v) => v.length === 3 && v[1] > v[0] && v[2] >= 0 && v[2] <= 6,
  );
  return {
    ...form,
    /** 중심과 (구간의 절반). */
    middle(answer: ArithmeticV2Answer) {
      const v = form.read(answer);
      if (!v) return null;
      const [a, b] = [v[0] / 10 ** v[2], v[1] / 10 ** v[2]];
      return [(a + b) / 2, (b - a) / 2] as const;
    },
  };
};
const forMean = interval("m");
const forRatio = interval("p");
/** [신뢰도, 표본평균, 표준편차, √n]. 표준편차 ÷ √n 이 0.1 의 배수다. */
const GUESSES = once(() =>
  rowsOf(
    [
      [0, 1],
      [20, 35, 48, 50, 64, 70, 82, 100, 120, 165, 200, 250],
      [2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20, 24, 30],
      [4, 5, 6, 7, 8, 9, 10, 12, 15, 20],
    ],
    ([, m, s, r]) => (10 * s) % r === 0 && m >= 4 * s,
  ),
);
const meanInterval = meanGuess(
  "ps-confidence-interval-mean",
  "모평균의 신뢰구간 구하기",
  "표본평균에서 신뢰도에 알맞은 수와 표본평균의 표준편차의 곱을 빼고 더합니다.",
  () => GUESSES().filter((v) => thin(4, ...v)),
  ([l, m, s, r]) =>
    view(
      `정규분포를 따르고 모표준편차가 $\\sigma$인 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 표본평균이 $\\overline{x}$이다. 다음과 같을 때, 모평균 $m$에 대한 신뢰도 $${LEVELS[l][0]}\\%$의 신뢰구간을 구하시오. ${levelNote(l)}`,
      (t) =>
        known(
          [
            [t ? "\\overline{x}" : "x\u0304", String(m)],
            ["σ", String(s)],
            ["n", String(r * r)],
          ],
          t,
        ),
      () => {
        const half = LEVELS[l][1] * ((10 * s) / r);
        return forMean.write(m * 1000 - half, m * 1000 + half, 3);
      },
      (answer) => {
        const v = forMean.middle(answer);
        return (
          !!v &&
          near(v[0], m, 1e-9) &&
          near((v[1] * Math.sqrt(r * r)) / s, LEVELS[l][1] / 100, 1e-9)
        );
      },
    ),
);
const meanLength = meanGuess(
  "ps-confidence-interval-length",
  "모평균의 신뢰구간의 길이 구하기",
  "신뢰구간의 길이는 신뢰도에 알맞은 수와 표본평균의 표준편차의 곱의 2배입니다.",
  () =>
    GUESSES()
      .filter((v) => v[1] === 120)
      .map(([l, , s, r]) => [l, s, r]),
  ([l, s, r]) =>
    view(
      `정규분포를 따르고 모표준편차가 $\\sigma$인 모집단에서 크기가 $n$인 표본을 임의추출하여 모평균을 신뢰도 $${LEVELS[l][0]}\\%$로 추정한다. 다음과 같을 때, 신뢰구간의 길이를 구하시오. ${levelNote(l)}`,
      (t) =>
        known(
          [
            ["σ", String(s)],
            ["n", String(r * r)],
          ],
          t,
        ),
      () => decimalAnswer(2 * LEVELS[l][1] * ((10 * s) / r), 3),
      (answer) => {
        const reach = ((LEVELS[l][1] / 100) * s) / Math.sqrt(r * r);
        return isDecimal(answer, 500 + reach - (500 - reach));
      },
    ),
);
const meanSize = meanGuess(
  "ps-confidence-interval-find-size",
  "신뢰구간의 길이로 표본의 크기 구하기",
  "신뢰구간의 길이를 표본의 크기에 대한 식으로 나타내어 방정식을 풉니다.",
  () =>
    GUESSES()
      .filter((v) => v[1] === 250)
      .map(([l, , s, r]) => [l, s, r]),
  ([l, s, r]) =>
    view(
      `정규분포를 따르고 모표준편차가 $${s}$인 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 모평균에 대한 신뢰도 $${LEVELS[l][0]}\\%$의 신뢰구간의 길이가 다음과 같다. 자연수 $n$의 값을 구하시오. ${levelNote(l)}`,
      (t) => {
        const v = decimal(2 * LEVELS[l][1] * ((10 * s) / r), 3);
        return t ? `{${v}}` : v;
      },
      () => numberAnswer(r * r),
      (answer) => {
        const length = (n: number) =>
          (2 * LEVELS[l][1] * s) / 100 / Math.sqrt(n);
        const works = range(1, 500).filter((n) =>
          near(length(n), length(r * r), 1e-9),
        );
        return works.length === 1 && is(answer, works[0]);
      },
    ),
);
const meanBack = meanGuess(
  "ps-confidence-interval-find-mean",
  "신뢰구간에서 표본평균과 모표준편차 구하기",
  "신뢰구간의 한가운데가 표본평균이고, 길이에서 모표준편차를 구합니다.",
  () => GUESSES().filter((v) => thin(5, 3, ...v)),
  ([l, m, s, r]) => {
    return view(
      `정규분포를 따르고 모표준편차가 $\\sigma$인 모집단에서 크기가 $${r * r}$인 표본을 임의추출하여 구한 표본평균이 $\\overline{x}$이다. 모평균 $m$에 대한 신뢰도 $${LEVELS[l][0]}\\%$의 신뢰구간이 다음과 같을 때, $\\overline{x}$, $\\sigma$의 값을 각각 구하시오. ${levelNote(l)}`,
      (t) => {
        const half = LEVELS[l][1] * ((10 * s) / r);
        return `${decimal(m * 1000 - half, 3)}${LE(t)}m${LE(t)}${decimal(m * 1000 + half, 3)}`;
      },
      () => centreAnswer.write(m, s),
      (answer) => {
        const v = centreAnswer.read(answer);
        if (!v) return false;
        const half = LEVELS[l][1] * ((10 * s) / r);
        const reach = ((LEVELS[l][1] / 100) * v[1]) / r;
        return (
          near(v[0] - reach, (m * 1000 - half) / 1000, 1e-9) &&
          near(v[0] + reach, (m * 1000 + half) / 1000, 1e-9)
        );
      },
    );
  },
);
const centreAnswer = shown(
  "expression",
  ([m, s], t) =>
    t ? `\\overline{x}=${m},\\ \\sigma=${s}` : `x\u0304=${m}, σ=${s}`,
  (v) => v.length === 2,
);

// ───────────────────────── 모비율 ─────────────────────────

/** [모비율 × 100, 표본의 크기, 표준편차 × 10000] */
const RATIOS = once(() =>
  rowsOf(
    [
      [10, 20, 36, 50, 64, 80, 90],
      [64, 100, 144, 196, 225, 256, 400, 625, 900, 1600, 2500, 3600],
    ],
    ([p, n]) => {
      const s = (Math.sqrt(p * (100 - p)) * 100) / Math.sqrt(n);
      return (
        Math.abs(s - Math.round(s)) < 1e-9 &&
        Math.round(s) % 5 === 0 &&
        // 표본비율이 실제로 나올 수 있어야 한다.
        (p * n) % 100 === 0 &&
        (p * n) / 100 >= 5 &&
        ((100 - p) * n) / 100 >= 5
      );
    },
  ).map(([p, n]) => [
    p,
    n,
    Math.round((Math.sqrt(p * (100 - p)) * 100) / Math.sqrt(n)),
  ]),
);
const ratioValue = ratioGuess(
  "ps-sample-proportion-value",
  "표본비율 구하기",
  "표본의 크기에 대한 사건이 일어난 횟수의 비율을 구합니다.",
  () =>
    rowsOf(
      [[50, 80, 100, 120, 150, 200, 250, 300, 400, 500], range(1, 19)],
      ([n, k]) => (n * k) % 20 === 0,
    ),
  ([n, k]) =>
    view(
      `어떤 모집단에서 크기가 $n$인 표본을 임의추출하였더니 어떤 사건이 일어난 횟수가 ${X}였다. 다음과 같을 때, 표본비율 ${RATIO}의 값을 구하시오.`,
      (t) =>
        known(
          [
            ["n", String(n)],
            [ital("X", t), String((n * k) / 20)],
          ],
          t,
        ),
      () => numberAnswer(k, 20),
      (answer) => is(answer, (n * k) / 20 / n),
    ),
);
const RATIO_MOMENTS = once(() =>
  rowsOf(
    [
      range(0, 2),
      [2, 3, 4, 5, 10],
      range(1, 9),
      [
        20, 24, 25, 32, 36, 48, 50, 54, 60, 64, 72, 80, 96, 100, 144, 150, 200,
        300, 400,
      ],
    ],
    ([kind, b, a, n]) => {
      if (a >= b || q(a, b)[1] !== b || (kind === 0 && n % 25)) return false;
      const [x, y] = q(a * (b - a), b * b * n);
      return surd(0, 1, x * y, y)[2] < 11 && thin(3, kind, b, a, n);
    },
  ),
);
const ratioMoments = ratioGuess(
  "ps-sample-proportion-moments",
  "표본비율의 평균, 분산, 표준편차 구하기",
  "표본비율의 평균은 모비율과 같고, 분산은 모비율과 1에서 모비율을 뺀 수의 곱을 표본의 크기로 나눈 값, 표준편차는 분산의 양의 제곱근입니다.",
  () => RATIO_MOMENTS(),
  ([kind, b, a, n]) =>
    view(
      `모비율이 $p$인 모집단에서 크기가 $n$인 표본을 임의추출할 때, 표본비율을 ${RATIO}이라 하자. 다음과 같을 때, $${MOMENT[kind](HAT(true), true)}$의 값을 구하시오.`,
      (t) =>
        known(
          [
            ["p", fr([a, b], t)],
            ["n", String(n)],
          ],
          t,
        ),
      () => surdOr(kind, kind ? q(a * (b - a), b * b * n) : [a, b]),
      (answer) => {
        // 뽑은 사람마다 0 또는 1 인 값의 평균으로 본다.
        const [m, v] = spread([0, 1], [1 - a / b, a / b]);
        return surdIs(answer, kind, [m, v / n, Math.sqrt(v / n)][kind]);
      },
    ),
);
const ratioProbability = ratioGuess(
  "ps-sample-proportion-probability",
  "표본비율의 확률 구하기",
  "표본의 크기가 충분히 크므로 표본비율이 정규분포를 따르는 것으로 보고 표준화합니다.",
  () =>
    RATIOS().flatMap((v) =>
      SLICES.filter(
        (w) =>
          ends(w[0], w[1], w[2]).every((u) => {
            const x = v[0] * 100 + (u * v[2]) / 2;
            return Number.isInteger(x) && x > 0 && x < 10000;
          }) && thin(9, ...v, ...w),
      ).map((w) => [...v, ...w]),
    ),
  ([p, n, s, kind, a, b]) => {
    const at = (u: number) => decimal(p * 100 + (u * s) / 2, 4);
    return view(
      `모비율이 $${decimal(p, 2)}$인 모집단에서 크기가 $${n}$인 표본을 임의추출할 때, 정규분포를 이용하여 표본비율 ${RATIO}에 대한 다음 확률을 구하시오. ${tableNote(...ends(kind, a, b))}`,
      (t) => between(kind, at(a), at(b), t, HAT(t)),
      () => decimalAnswer(slice(kind, a, b), 4),
      (answer) => {
        const [m, v] = spread([0, 1], [1 - p / 100, p / 100]);
        const [low, high] = [a, b].map((u) =>
          tableRead((Number(at(u)) - m) / Math.sqrt(v / n)),
        );
        return isDecimal(
          answer,
          (kind === 0 ? high - low : kind === 1 ? 10000 - low : low) / 10000,
        );
      },
    );
  },
);
const RATIO_ROWS = once(() =>
  rowsOf([[0, 1], range(0, RATIOS().length - 1)]).map(([l, i]) => [
    l,
    ...RATIOS()[i],
  ]),
);
const ratioInterval = ratioGuess(
  "ps-confidence-interval-proportion",
  "모비율의 신뢰구간 구하기",
  "표본비율에서 신뢰도에 알맞은 수와 표본비율로 구한 표준편차의 곱을 빼고 더합니다.",
  () =>
    RATIO_ROWS().filter(([l, p, , s]) => {
      const half = LEVELS[l][1] * s;
      return p * 10000 - half > 0 && p * 10000 + half < 1000000;
    }),
  ([l, p, n, s]) =>
    view(
      `어떤 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 표본비율이 ${RATIO}이다. 다음과 같을 때, 모비율 $p$에 대한 신뢰도 $${LEVELS[l][0]}\\%$의 신뢰구간을 구하시오. ${levelNote(l)}`,
      (t) =>
        known(
          [
            [HAT(t), decimal(p, 2)],
            ["n", String(n)],
          ],
          t,
        ),
      () =>
        forRatio.write(
          p * 10000 - LEVELS[l][1] * s,
          p * 10000 + LEVELS[l][1] * s,
          6,
        ),
      (answer) => {
        const v = forRatio.middle(answer);
        const x = p / 100;
        return (
          !!v &&
          near(v[0], x, 1e-9) &&
          near(v[1], (LEVELS[l][1] / 100) * Math.sqrt((x * (1 - x)) / n), 1e-9)
        );
      },
    ),
);
const ratioSize = ratioGuess(
  "ps-confidence-interval-proportion-find-size",
  "모비율의 신뢰구간의 길이로 표본의 크기 구하기",
  "신뢰구간의 길이를 표본의 크기에 대한 식으로 나타내어 방정식을 풉니다.",
  () => RATIO_ROWS(),
  ([l, p, n, s]) =>
    view(
      `어떤 모집단에서 크기가 $n$인 표본을 임의추출하여 구한 표본비율이 $${decimal(p, 2)}$이고, 모비율에 대한 신뢰도 $${LEVELS[l][0]}\\%$의 신뢰구간의 길이가 다음과 같다. 자연수 $n$의 값을 구하시오. ${levelNote(l)}`,
      (t) => {
        const v = decimal(2 * LEVELS[l][1] * s, 6);
        return t ? `{${v}}` : v;
      },
      () => numberAnswer(n),
      (answer) => {
        const x = p / 100;
        const length = (k: number) =>
          ((2 * LEVELS[l][1]) / 100) * Math.sqrt((x * (1 - x)) / k);
        const right = (2 * LEVELS[l][1] * s) / 1e6;
        const works = range(1, 4000).filter((k) =>
          near(length(k), right, 1e-9),
        );
        return works.length === 1 && is(answer, works[0]);
      },
    ),
);

export const HIGH_NORMAL_DEFINITIONS: readonly ArithmeticV2Definition[] = [
  standardProbability,
  standardize,
  normalProbability,
  symmetryMean,
  symmetryProbability,
  boundary,
  approximation,
  approximateProbability,
  sampleMoments,
  sampleLaw,
  sampleProbability,
  sampleTable,
  sampleChance,
  sampleSize,
  meanInterval,
  meanLength,
  meanSize,
  meanBack,
  ratioValue,
  ratioMoments,
  ratioProbability,
  ratioInterval,
  ratioSize,
];
