import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

export const M1_MODELS_UPPER_MCQ = [
  nativeNumericChoice({
    key: "age-ratios-two-recorded-years",
    title: "가족 기록에 나온 두 나이 비율로 현재 나이 복원",
    grade: "중1",
    section: "일차방정식의 활용(나이, 과부족, 예금)",
    difficulty: "심화중",
    basis:
      "서로 다른 시점의 나이 비율에서 일정한 나이 차를 복원하고 현재 시점으로 이동한다.",
    make(rng) {
      const d = intBetween(rng, 4, 12);
      const t = intBetween(rng, 1, d - 1);
      return {
        parameters: { d, t },
        stem: `형의 나이가 동생 나이의 $3$배였던 해로부터 $${d}$년이 지나자 형의 나이는 동생 나이의 $2$배가 되었다. 그 뒤 $${t}$년이 지난 지금, 형과 동생의 나이의 합은 몇 살인가? (단, 두 사람의 나이는 해가 지날 때마다 한 살씩 늘어난다.)`,
        answer: 6 * d + 2 * t,
        distractors: [4 * d, 6 * d, 4 * d + 2 * t, 6 * d + t],
        solution: `처음 기록에서 동생이 $x$살이면 형은 $3x$살이다. $${d}$년 뒤의 나이에서 $3x+${d}=2(x+${d})$이므로 $x=${d}$이다. 그때부터 현재까지는 모두 $${d + t}$년이 흘렀으므로 현재 동생은 $${2 * d + t}$살, 형은 $${4 * d + t}$살이다. 나이의 합은 $${6 * d + 2 * t}$살이다.`,
      };
    },
    solve(stem) {
      const [d, t] = readNumbers(
        stem,
        /해로부터 \$(\d+)\$년.*그 뒤 \$(\d+)\$년/,
      );
      for (let younger = 1; younger <= 3 * d; younger++) {
        const older = 3 * younger;
        if (older + d === 2 * (younger + d))
          return older + younger + 2 * (d + t);
      }
      return NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-coupon-policies-profit",
    title: "두 할인 정책에서 같은 총이익이 나오는 판매량",
    grade: "중1",
    section: "일차방정식의 활용(증가와 감소, 원가와 정가)",
    difficulty: "심화상",
    basis:
      "정가에서 전체 이익을 먼저 계산한 뒤 할인액과 부대비용이 다른 두 정책을 각각 역산한다.",
    make(rng) {
      const k = intBetween(rng, 1, 5);
      const m = intBetween(rng, 5, 12);
      const feeUnits = intBetween(rng, 2, m - 1);
      const n = 4 * m + intBetween(rng, 3, 12);
      const list = 6000 * k;
      const cost = 4000 * k;
      const profit = (list - cost) * n - 1200 * k * m;
      return {
        parameters: { k, m, feeUnits, n },
        stem: `원가가 한 개에 $${cost}$원인 물건을 $${n}$개 들여와 모두 팔았다. 정가는 개당 $${list}$원이다. 정가로 판 나머지와 달리 일부 물건에는 가 또는 나 중 한 가지 정책만 적용했다. 가는 해당 물건에 $20\\%$ 할인, 나는 해당 물건에 $10\\%$ 할인과 전체 판매에 한 번만 드는 비용 $${600 * k * feeUnits}$원을 적용한다. 최종 이익이 $${profit}$원일 때, 각 정책을 썼을 경우 할인한 개수를 더하면?`,
        answer: 3 * m - feeUnits,
        distractors: [m, 2 * m - feeUnits, 3 * m, 3 * m + feeUnits],
        solution: `모두 정가로 팔면 이익은 $${list - cost}\\times${n}=${(list - cost) * n}$원이다. 실제 이익은 이보다 $${1200 * k * m}$원 적다. 가에서는 할인 개당 이익이 $${1200 * k}$원씩 줄므로 $${m}$개에 할인했다. 나에서는 먼저 전체 비용 $${600 * k * feeUnits}$원을 빼고 나머지 이익 감소를 개당 할인액 $${600 * k}$원으로 나누면 $${2 * m - feeUnits}$개이다. 두 개수를 더하면 $${3 * m - feeUnits}$개이다.`,
      };
    },
    solve(stem) {
      const [cost, n, list, fee, profit] = readNumbers(
        stem,
        /한 개에 \$(\d+)\$원인.*\$(\d+)\$개 들여와.*정가는 개당 \$(\d+)\$원.*비용 \$(\d+)\$원.*이익이 \$(\d+)\$/,
      );
      let answer = 0;
      for (let a = 1; a < n; a++) {
        if (list * (n - a) + (list * 80 * a) / 100 - cost * n === profit)
          answer += a;
        if (list * (n - a) + (list * 90 * a) / 100 - cost * n - fee === profit)
          answer += a;
      }
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "round-trip-time-sign-cases",
    title: "왕복 시간 차만 알 때 두 가지 구간 길이",
    grade: "중1",
    section: "일차방정식의 활용(거리, 속력, 시간)",
    difficulty: "심화상",
    basis:
      "같은 두 구간을 왕복할 때 적용하는 속력을 구별하고, 어느 방향이 더 오래 걸렸는지에 따라 두 방정식을 푼다.",
    make(rng) {
      const v = intBetween(rng, 30, 55);
      const u = intBetween(rng, 2, 7);
      const w = v * (4 * u + 3);
      const D = 7 * w;
      const t = 7 * u;
      const delta = 6 * v * u;
      return {
        parameters: { v, u, D },
        stem: `$\\overline{\\mathrm{AB}}$ 길이 $${D}\\,\\mathrm{m}$인 직선 길에서 지점 $\\mathrm{P}$는 양 끝점 사이에 있다. 갈 때는 $\\mathrm{A}$에서 $\\mathrm{P}$까지 분속 $${2 * v}\\,\\mathrm{m}$, $\\mathrm{P}$에서 $\\mathrm{B}$까지 분속 $${v}\\,\\mathrm{m}$로 이동한다. 돌아올 때는 $\\mathrm{B}$에서 $\\mathrm{P}$까지 분속 $${3 * v}\\,\\mathrm{m}$, $\\mathrm{P}$에서 $\\mathrm{A}$까지 분속 $${v}\\,\\mathrm{m}$로 이동한다. 갈 때와 돌아올 때 걸린 시간의 차가 $${t}$분일 때, 가능한 두 $\\overline{\\mathrm{AP}}$ 길이의 차는 몇 $\\mathrm{m}$인가?`,
        answer: 2 * delta,
        distractors: [delta, 2 * w, 4 * w, 14 * v * u],
        solution: `$\\overline{\\mathrm{AP}}=x$라 하면 $\\overline{\\mathrm{PB}}=${D}-x$이다. 가는 시간에서 돌아오는 시간을 빼면 $\\dfrac{x}{${2 * v}}+\\dfrac{${D}-x}{${v}}-\\left(\\dfrac{${D}-x}{${3 * v}}+\\dfrac{x}{${v}}\\right)=\\dfrac{${4 * D}-7x}{${6 * v}}$이다. 시간 차가 $${t}$분이므로 이 값은 $${t}$ 또는 $-${t}$이다. 두 식에서 $x=${4 * w - delta}$와 $x=${4 * w + delta}$가 나오고, 둘 다 $0$과 $${D}$ 사이이다. 두 길이의 차는 $${2 * delta}\\,\\mathrm{m}$이다.`,
      };
    },
    solve(stem) {
      const [D, a, b, c, d, t] = readNumbers(
        stem,
        /길이 \$(\d+)\\,\\mathrm\{m\}\$.*분속 \$(\d+)\\,\\mathrm\{m\}\$.*분속 \$(\d+)\\,\\mathrm\{m\}\$.*분속 \$(\d+)\\,\\mathrm\{m\}\$.*분속 \$(\d+)\\,\\mathrm\{m\}\$.*차가 \$(\d+)\$분/,
      );
      const hits = [];
      for (let x = 1; x < D; x++)
        if (
          Math.abs(Math.abs(x / a + (D - x) / b - (D - x) / c - x / d) - t) <
          1e-9
        )
          hits.push(x);
      return hits.length === 2 ? hits[1] - hits[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "two-replacement-mixtures-same-target",
    title: "두 가지 보충액으로 같은 농도를 만드는 덜어낼 양",
    grade: "중1",
    section: "일차방정식의 활용(도형, 농도, 일)",
    difficulty: "심화상",
    basis:
      "처음 용액을 덜어 낸 뒤 남은 소금의 양을 구하고 두 보충액에 따른 방정식을 각각 풀어 합친다.",
    make(rng) {
      const k = intBetween(rng, 3, 14);
      const d = intBetween(rng, 4, 7);
      const n = 100 * k;
      return {
        parameters: { k, d },
        stem: `농도가 $20\\%$인 소금물 $${n}\\,\\mathrm{g}$에서 일부를 덜어 내고 같은 질량의 액체를 보충해 농도를 $${20 - d}\\%$로 맞춘다. 어떤 경우에는 물로 보충하고, 다른 경우에는 $10\\%$ 소금물로 보충한다. 두 경우에 각각 처음 덜어 내야 하는 양을 더하면 몇 $\\mathrm{g}$인가?`,
        answer: 15 * k * d,
        distractors: [5 * k * d, 10 * k * d, 20 * k * d, 15 * k * (20 - d)],
        solution: `완성한 소금물도 $${n}\\,\\mathrm{g}$이므로 소금은 처음보다 $${k * d}\\,\\mathrm{g}$ 줄어야 한다. $x\\,\\mathrm{g}$을 덜면 소금 $0.2x\\,\\mathrm{g}$이 빠진다. 물을 보충할 때에는 소금이 추가되지 않아 $0.2x=${k * d}$에서 $x=${5 * k * d}$이다. $10\\%$ 소금물로 보충하면 소금 $0.1x\\,\\mathrm{g}$이 돌아오므로 $0.2x-0.1x=${k * d}$에서 $x=${10 * k * d}$이다. 따라서 두 양의 합은 $${15 * k * d}\\,\\mathrm{g}$이다.`,
      };
    },
    solve(stem) {
      const [n, t] = readNumbers(
        stem,
        /소금물 \$(\d+)\\,\\mathrm\{g\}\$.*농도를 \$(\d+)\\%/,
      );
      let total = 0;
      for (let x = 1; x < n; x++) {
        const remain = 20 * (n - x);
        if (remain === t * n) total += x;
        if (remain + 10 * x === t * n) total += x;
      }
      return total;
    },
  }),
  nativeNumericChoice({
    key: "clock-drift-with-repair-pause",
    title: "수리 시간까지 고려해 두 시계 표시가 같아지는 때",
    grade: "중1",
    section: "일차방정식의 활용(비율, 시계, 규칙)",
    difficulty: "심화중",
    basis:
      "멈춘 시간과 움직인 시간을 분리하고 초 단위로 바꾼 두 시계 표시를 하나의 방정식으로 연결한다.",
    make(rng) {
      const f = intBetween(rng, 3, 7);
      const s = intBetween(rng, 2, 5);
      const stop = intBetween(rng, 2, 4);
      const deficit = stop * (60 + f);
      const t = Math.ceil(deficit / (f + s)) + intBetween(rng, 6, 16);
      const lag = (f + s) * t - deficit;
      return {
        parameters: { f, s, stop, lag },
        stem: `기준 시각에 시계 가의 표시가 시계 나보다 $${lag}$초 느렸다. 기준 시각부터 가는 $${stop}$분 동안 멈춘 뒤 실제 $1$분마다 $${60 + f}$초씩 나아가고, 나는 계속 실제 $1$분마다 $${60 - s}$초씩 나아간다. 기준 시각에서 몇 분 후 두 시계의 표시가 처음 같아지는가? (단, 두 시계의 표시는 자정을 지나지 않는다.)`,
        answer: t,
        distractors: [t - stop, t + stop, t - 2 * stop, t + 2 * stop],
        solution: `기준 시각 이후 $t$분이 지나면, 재가동한 가의 표시에는 $${60 + f}(t-${stop})$초가 더해지고, 나의 표시에는 $${60 - s}t$초가 더해진다. 가는 처음에 $${lag}$초 뒤처져 있었으므로 두 증가량의 차가 $${lag}$초여야 한다. $${60 + f}(t-${stop})-${60 - s}t=${lag}$에서 $${f + s}t=${(f + s) * t}$이므로 $t=${t}$분이다. 이 시각 이후에는 가가 더 빠르게 가므로 첫 일치 시각이다.`,
      };
    },
    solve(stem) {
      const [lag, stop, a, b] = readNumbers(
        stem,
        /시계 나보다 \$(\d+)\$초.*가는 \$(\d+)\$분 동안 멈춘 뒤 실제 \$1\$분마다 \$(\d+)\$초.*나는 계속 실제 \$1\$분마다 \$(\d+)\$초/,
      );
      let g = -lag,
        n = 0;
      for (let t = 1; t <= 120; t++) {
        if (t > stop) g += a;
        n += b;
        if (g === n) return t;
      }
      return NaN;
    },
  }),
];
