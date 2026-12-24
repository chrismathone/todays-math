/**
 * 다섯 과목 새 판 — 대수 «호도법» 한 유형. 다른 파일의 본보기다.
 */
import { type Q, q, qMul, qSub } from "../../numbers";
import type { HighProblem } from "../../types";
import { fact, type FiveBook, type FivePatch } from "./shared";

/** `\dfrac{3\pi}{2}` · `8\pi` · `\pi` — 처음 판의 정답과 같은 꼴 */
function piTex(x: Q): string {
  const n = x.n === 1 ? "\\pi" : `${x.n}\\pi`;
  return x.d === 1 ? n : `\\dfrac{${n}}{${x.d}}`;
}

// ── AL-003 부채꼴의 호의 길이와 넓이 ──
function sector(p: HighProblem): FivePatch {
  const [r, n, d, askArc] = [
    fact(p, "r"),
    fact(p, "n"),
    fact(p, "d"),
    fact(p, "askArc"),
  ];
  const theta = q(n, d);
  const arc = qMul(q(r), theta);
  const area = qMul(q(r * r, 2), theta);
  const half = q(1, 2);
  if (askArc)
    return {
      branch: "호의 길이",
      mistakes: [
        [piTex(area), "호의 길이 대신 넓이의 공식을 썼다"],
        [
          piTex(qSub(q(2 * r), arc)),
          "부채꼴을 잘라 내고 남은 쪽의 호의 길이를 구했다",
        ],
        [piTex(qMul(half, arc)), "넓이의 공식처럼 1/2을 곱했다"],
        [piTex(qMul(q(2), arc)), "반지름의 길이 대신 지름의 길이를 곱했다"],
        [piTex(qMul(q(r), arc)), "반지름의 길이를 제곱하여 곱했다"],
      ],
    };
  const rest = qSub(q(r * r), area);
  const near = rest.n / rest.d < (12 * area.n) / area.d;
  return {
    branch: "넓이",
    mistakes: [
      [piTex(arc), "넓이 대신 호의 길이를 구했다"],
      [piTex(qMul(q(2), area)), "공식의 1/2을 빠뜨렸다"],
      ...(near
        ? ([
            [piTex(rest), "부채꼴을 잘라 내고 남은 쪽의 넓이를 구했다"],
          ] as const)
        : []),
      [piTex(qMul(half, arc)), "반지름의 길이를 제곱하지 않았다"],
      [piTex(qMul(half, area)), "1/2을 두 번 곱했다"],
    ],
  };
}

export const BOOK: FiveBook = {
  "AL-003": { section: "호도법", patch: sector },
};
