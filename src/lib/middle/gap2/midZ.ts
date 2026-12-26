/** 중3-2 원주각과 원주각의 활용 — 중학 보강 4차 r21 */
import type { TypeEntry } from "../types";
import { mul, type Rad } from "./midD";
import { type Built, fixedCatalog } from "./midKit";
import { fig, ol, R, leg, div, T, type XY } from "./midV";
import { bw, fit, withCircle } from "./midW";
import { midGapEntry } from "./shared";

type Drawing = Record<string, unknown>;
function circleFig(d: Parameters<typeof fig>[0], on: string) {
  const f = fit(withCircle(fig(d), "O", on)) as Drawing & {
    points: Record<string, object>;
  };

  for (const k of Object.keys(f.labels as object))
    f.points[k] = { ...f.points[k], dot: true };
  return f;
}

// 같은 지름에서 나오는 서로 다른 직각삼각형 두 개. 두 현의 순서를 바꿔도 같은 문항이다.
const FOOT_ROWS = [
  [65, 39, 25],
  [65, 52, 16],
  [85, 75, 51],
  [85, 51, 36],
  [85, 68, 36],
  [65, 56, 39],
] as const;
function footItem([d, c, e]: (typeof FOOT_ROWS)[number]): Built {
  const bc = leg(R(d), R(c)),
    bd = leg(R(d), R(e));
  const product = (p: Rad, q: Rad) => div(mul(p, q), R(d));
  const want = product(bc, bd);
  const point = (k: number, sign: number): XY => [
    (k * k) / d,
    (sign * k * Math.sqrt(d * d - k * k)) / d,
  ];
  const C = point(c, 1),
    D = point(e, -1);
  const u = D[0] - C[0],
    v = D[1] - C[1];
  const t = ((d - C[0]) * u - C[1] * v) / (u * u + v * v);
  const spec = circleFig(
    {
      pts: {
        O: [d / 2, 0],
        A: [0, 0],
        B: [d, 0],
        C,
        D,
        H: [C[0] + t * u, C[1] + t * v],
      },
      segs: ["AB", "AC", "AD", "CH", "HD", "BH"],
      names: "OABCDH",
      sides: { A: 180, B: 0, O: 90, C: 90, D: 270, H: 180 },
      rights: [["C", "H", "B"]],
      size: 224,
    },
    "A",
  );
  if (c === 60)
    spec.labels = {
      ...(spec.labels as object),
      H: { text: "H", dx: -12, dy: 5 },
    };
  const core = "BD 대신 AD를 닮음비에 넣음";
  return bw(
    `foot|${Math.min(c, e) / d}|${Math.max(c, e) / d}`,
    "foot",
    want,
    [
      { name: core, x: product(bc, R(e)) },
      { name: "BC 대신 AC를 씀", x: product(R(c), bd) },
      { name: "두 직각삼각형에서 모두 다른 변을 고름", x: R(c * e, d) },
      { name: "두 직각삼각형을 합동으로 봄", x: bd },
      { name: "위쪽과 아래쪽 삼각형이 같다고 봄", x: product(bc, bc) },
    ],
    core,
    `원 $O$의 지름 $AB$의 길이가 $${d}$이다. 직선 $AB$의 서로 다른 쪽에 있는 원 위의 두 점 $C$, $D$에 대하여 $${ol("AC")}=${c}$, $${ol("AD")}=${e}$이다. 점 $B$에서 현 $CD$에 내린 수선의 발을 $H$라 할 때, 선분 $BH$의 길이를 구하시오.`,
    [
      `두 선분 $BC$, $BD$를 긋자. 지름 $AB$에 대한 원주각은 직각이므로 $\\angle ACB=\\angle ADB=90^\\circ$이다.`,
      `피타고라스 정리에 의하여 $${ol("BC")}=\\sqrt{${d}^{2}-${c}^{2}}=${T(bc)}$, $${ol("BD")}=\\sqrt{${d}^{2}-${e}^{2}}=${T(bd)}$이다.`,
      `$\\angle BCH$와 $\\angle BAD$는 같은 호 $BD$에 대한 원주각이므로 크기가 같다.`,
      `또 $\\angle BHC=\\angle BDA=90^\\circ$이므로 $\\triangle BCH\\sim\\triangle BAD$이다.`,
      `$${ol("BH")}:${ol("BD")}=${ol("BC")}:${ol("BA")}$이므로 $${ol("BH")}=\\dfrac{${T(bd)}\\times${T(bc)}}{${d}}=${T(want)}$이다.`,
    ],
    { fig: spec },
  );
}
export const FOOT_CATALOG = fixedCatalog(FOOT_ROWS, footItem);

export const GAP2_MID_Z: TypeEntry[] = [
  midGapEntry(
    "중3",
    "원주각",
    "M3-155",
    "지름의 두 쪽에 놓인 두 현과 수선의 길이",
    FOOT_CATALOG.pick,
  ),
];
