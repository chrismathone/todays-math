import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const segment = (name: string) => `\\overline{\\mathrm{${name}}}`;
const degrees = (values: readonly number[]) =>
  values.map((value) => `${value}^\\circ`).join(", ");
const rightTriangles = [
  [5, 12, 13],
  [7, 24, 25],
  [9, 40, 41],
] as const;

export const M2_SIMILARITY_EVIDENCE_MCQ = [
  nativeNumericChoice({
    key: "similarity-observations-with-one-or-two-triangles",
    title: "두 변과 끼인각이 아닌 각으로 닮음이 정해지는 범위",
    grade: "중2",
    section: "삼각형의 닮음 조건",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "같은 두 변과 끼인각이 아닌 각에서 가능한 점의 수를 나누고, 두 위치가 가능할 때 각의 종류로 닮지 않음을 증명한다.",
    make(rng) {
      const [small, large, hypotenuse] = pick(rng, rightTriangles);
      const scale = intBetween(rng, 3, 6);
      const oh = small * scale,
        bh = large * scale,
        ob = hypotenuse * scale;
      const low = bh - intBetween(rng, 2, 7);
      const high = ob + intBetween(rng, 2, 10);
      const answer = high - ob + 2;
      return {
        parameters: { oh, bh, ob, low, high },
        stem: `점 $\\mathrm{O}$에서 시작하는 반직선 밖에 점 $\\mathrm{B}$가 있다. $\\mathrm{B}$에서 그 반직선에 내린 수선의 발 $\\mathrm{H}$는 $\\mathrm{O}$와 다르다. $${segment("OH")}=${oh}$, $${segment("BH")}=${bh}$, $${segment("OB")}=${ob}$이다. 반직선 위에서 $\\mathrm{O}$와 다른 점 $\\mathrm{P}$를 골라 $${segment("BP")}=r$인 삼각형 $\\mathrm{OBP}$를 만든다. $${low}\\leq r\\leq ${high}$인 정수 $r$ 중 삼각형을 적어도 하나 만들 수 있고, 만들 수 있는 삼각형이 모두 서로 닮는 경우는 몇 개인가?`,
        answer,
        distractors: [answer - 1, answer + 1, high - bh + 1, high - low + 1],
        solution: `점 $\\mathrm{P}$는 $\\mathrm{B}$를 중심으로 하고 반지름이 $r$인 원과 주어진 반직선의 교점이다. 수선 $${segment("BH")}$가 중심에서 직선까지의 가장 짧은 거리이므로 $r<${bh}$이면 교점이 없고, $r=${bh}$이면 $\\mathrm{H}$만 가능하다. $r>${bh}$이면 원이 직선을 가르고, 두 교점은 수선 $${segment("BH")}$를 기준으로 서로 대칭이다.\n\n$${bh}<r<${ob}$이면 $\\mathrm{H}$는 원의 안쪽, $\\mathrm{O}$는 바깥쪽이므로 $\\mathrm{O}$ 쪽 교점은 두 점 사이에 있다. $r=${ob}$이면 그 교점이 $\\mathrm{O}$이므로 고를 수 없다. $r>${ob}$이면 $\\mathrm{O}$도 원의 안쪽이어서 그 교점은 $\\mathrm{O}$ 너머에 있다. 따라서 $${bh}<r<${ob}$에서만 두 삼각형을 만들 수 있다.\n\n두 위치가 가능할 때 $\\mathrm{H}$ 앞의 점에서는 $\\angle\\mathrm{HPB}$가 예각이고 $\\mathrm{P}$에서 $\\mathrm{H}$와 $\\mathrm{O}$가 반대 방향에 있으므로 $\\angle\\mathrm{OPB}$는 둔각이다. $\\mathrm{H}$를 지난 점은 $\\mathrm{H}$에서 앞의 점까지와 같은 거리만큼 떨어져 있으므로 $${segment("OP")}<2\\times${oh}\\leq ${bh}<${ob}$이다. 또한 $${segment("BP")}<${ob}$이므로 가장 긴 변은 $${segment("OB")}$이고, 이에 마주 보는 가장 큰 각은 $\\angle\\mathrm{OPB}$이다. 이 위치에서는 $\\mathrm{P}$에서 $\\mathrm{O}$와 $\\mathrm{H}$가 같은 방향이므로 이 각은 직각삼각형 $\\mathrm{BHP}$의 예각 $\\angle\\mathrm{HPB}$와 같다. 한 삼각형은 둔각삼각형이고 다른 하나는 예각삼각형이므로 서로 닮지 않는다. 한 삼각형만 만들어지는 조건은 $r=${bh}$ 또는 $${ob}\\leq r\\leq ${high}$이다. 따라서 $1+(${high}-${ob}+1)=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const [base, height, fixed, low, high] = readNumbers(
        stem,
        /\\overline\{\\mathrm\{OH\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BH\}\}=(\d+)\$, \$\\overline\{\\mathrm\{OB\}\}=(\d+)\$.*\$(\d+)\\leq r\\leq (\d+)\$/,
      );
      let count = 0;
      for (let side = low; side <= high; side++) {
        if (side < height) continue;
        const gap = Math.sqrt(side ** 2 - height ** 2);
        const positions = [...new Set([base - gap, base + gap])].filter(
          (v) => v > 0,
        );
        const triples = positions.map((v) =>
          [fixed, side, v].sort((a, b) => a - b),
        );
        const [first, second] = triples;
        if (
          first &&
          (!second ||
            first.every(
              (n, i) => Math.abs(n * second[0] - second[i] * first[0]) < 1e-8,
            ))
        )
          count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "similarity-two-angle-patterns-with-hidden-order",
    title: "두 후보 모형에서 각의 차로 꼭짓점 대응 복원",
    grade: "중2",
    section: "삼각형의 닮음 조건",
    difficulty: "심화상",
    directSelectionOnly: true,
    choiceUnit: "^\\circ",
    basis:
      "두 각의 가중합을 내각의 합으로 바꾸어 두 꼭짓점의 각 차를 얻고, 대응 순서가 없는 각 목록에서 가능한 쌍을 좁힌다.",
    make(rng) {
      const step = intBetween(rng, 5, 25);
      const sign = pick(rng, [-1, 1]);
      const first = [60 - step, 60, 60 + step];
      const second = [60 - 2 * step, 60, 60 + 2 * step];
      const weighted = 180 + sign * 2 * step;
      const cutoff = 60 - sign * intBetween(rng, 1, step - 1);
      const bound = sign === 1 ? "\\leq" : "\\geq";
      const dFirst = 60 + sign * step;
      const fFirst = 60 - sign * step;
      const dRejected = 60 + sign * 2 * step;
      const fSecond = 60 - sign * 2 * step;
      const answer = dFirst + 60;
      return {
        parameters: { first, second, weighted, cutoff, bound },
        stem: `두 삼각형 모형 가, 나의 세 내각은 각각 $${degrees(first)}$, $${degrees(second)}$이다. 삼각형 $\\mathrm{DEF}$는 두 모형 중 하나와 닮았으나 꼭짓점의 대응 순서는 모른다. $2\\angle\\mathrm{D}+\\angle\\mathrm{E}=${weighted}^\\circ$이고 $\\angle\\mathrm{F}${bound} ${cutoff}^\\circ$일 때 가능한 서로 다른 $\\angle\\mathrm{D}$의 크기를 모두 더하면?`,
        answer,
        distractors: [60, dFirst, 120 - sign * step, 120 + sign * 2 * step],
        solution: `$\\angle\\mathrm{D}+\\angle\\mathrm{E}+\\angle\\mathrm{F}=180^\\circ$이므로 기록에서 이 식을 빼면 $\\angle\\mathrm{D}-\\angle\\mathrm{F}=(${weighted}-180)^\\circ=${sign * 2 * step}^\\circ$이다. 삼각형이 닮으면 세 내각의 크기는 순서만 달라질 수 있다. 따라서 각 모형에서 이 차를 만드는 $(\\angle\\mathrm{D},\\angle\\mathrm{F})$를 찾는다.\n\n모형 가에서 차의 절댓값이 $${2 * step}^\\circ$가 되는 것은 양 끝의 각뿐이다. 부호까지 맞는 쌍은 $(${dFirst}^\\circ,${fFirst}^\\circ)$이고 둘째 각이 범위에 맞는다. 모형 나에서는 이 차의 절댓값을 만들려면 $60^\\circ$와 그 이웃 각을 골라야 한다. 부호를 맞춘 쌍은 $(60^\\circ,${fSecond}^\\circ)$와 $(${dRejected}^\\circ,60^\\circ)$이며, 이 중 첫 쌍만 $\\angle\\mathrm{F}${bound} ${cutoff}^\\circ$를 만족한다. 각 쌍에서 남은 각을 $\\angle\\mathrm{E}$에 놓으면 세 각이 대응하고, 처음 식도 성립한다. 따라서 합은 $${dFirst}^\\circ+60^\\circ=${answer}^\\circ$이다.`,
      };
    },
    solve(stem) {
      const given = stem.match(/세 내각은 각각 \$([^$]+)\$, \$([^$]+)\$이다\./);
      if (!given) return NaN;
      const bound = stem.match(
        /\$\\angle\\mathrm\{F\}(\\leq|\\geq) (\d+)\^\\circ\$/,
      );
      if (!bound) return NaN;
      const [total] = readNumbers(
        stem,
        /2\\angle\\mathrm\{D\}\+\\angle\\mathrm\{E\}=(\d+)\^\\circ/,
      );
      const values = new Set<number>();
      for (const list of given
        .slice(1)
        .map((record) =>
          [...record.matchAll(/(\d+)\^\\circ/g)].map(([, value]) =>
            Number(value),
          ),
        ))
        for (const [i, d] of list.entries())
          for (const [j, e] of list.entries()) {
            if (i === j || 2 * d + e !== total) continue;
            const f = 180 - d - e;
            if (
              bound[1] === "\\leq"
                ? f <= Number(bound[2])
                : f >= Number(bound[2])
            )
              values.add(d);
          }
      return [...values].reduce((sum, value) => sum + value, 0);
    },
  }),
];
