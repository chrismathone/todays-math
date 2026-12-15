import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;

export const DECEMBER_15_EQUATION_AND_EQUALITY_CONSTRUCTIONS = [
  construction({
    key: "collect-natural-roots-as-an-equation-coefficient-ranges-across-zero",
    title: "일차항의 계수가 0을 지날 때 가능한 자연수 해 모으기",
    grade: "중1",
    section: "방정식과 그 해",
    difficulty: "심화상",
    basis:
      "분모가 될 계수가 0인 경우를 따로 보고, 정수 몫이면서 자연수가 되는 모든 해를 찾는다.",
    stem: tex`$1\le k\le13$인 정수 $k$로 등식 $(k-4)x=5k-12$를 만든다. 이 등식을 참이 되게 하는 자연수 $x$를 모든 $k$에 대해 모으고, 같은 수는 한 번만 센다. 모은 수의 합은?`,
    answer: 36,
    distractors: [30, 33, 35, 41],
    solution: tex`$k=4$에서는 등식이 $0=8$이므로 해가 없다. 나머지는 $x=5+8/(k-4)$이다. $k-4$가 $-3$ 이상 $9$ 이하인 $8$의 약수 또는 그 약수의 반대 수여야 하므로 $-2,-1,1,2,4,8$을 확인한다. 각각의 $x$는 $1,-3,13,9,7,6$이다. 자연수만 모으면 $1,13,9,7,6$이고, 합은 $36$이다.`,
    solve(stem) {
      const [low, high, offset, scale, constant] = readNumbers(
        stem,
        /\$(\d+)\\le k\\le(\d+)\$.*\$\(k-(\d+)\)x=(\d+)k-(\d+)\$/,
      );
      const roots = new Set<number>();
      for (let k = low; k <= high; k++) {
        const value = (scale * k - constant) / (k - offset);
        if (Number.isSafeInteger(value) && value > 0) roots.add(value);
      }
      return [...roots].reduce((total, value) => total + value, 0);
    },
  }),
  construction({
    key: "fit-a-third-equation-root-at-any-position-in-an-equally-spaced-list",
    title: "서로 간격이 같은 세 해에서 미정인 방정식의 상수 복원",
    grade: "중1",
    section: "방정식과 그 해",
    difficulty: "심화상",
    basis:
      "미정인 방정식의 해가 세 해의 가운데나 양쪽 끝에 놓일 가능성을 모두 고려한다.",
    stem: "세 방정식 $2x-3=1$, $3x+4=34$, $5x+a=20$의 해는 모두 다르다. 세 해를 작은 수부터 쓰면 이웃한 두 수의 차가 두 곳에서 서로 같다. 가능한 모든 $a$의 값을 더하면?",
    answer: -30,
    distractors: [-80, -20, -10, 40],
    solution:
      "앞의 두 방정식의 해는 각각 $2,10$이다. 셋째 해가 가운데라면 $(2+10)/2=6$이고, 가장 작다면 $2-8=-6$, 가장 크다면 $10+8=18$이다. $5x+a=20$에 각각 대입하면 가능한 $a$는 $-10,50,-70$이다. 이들을 더하면 $-30$이다.",
    solve(stem) {
      const [a, b, c, d, e, f, g, h] = readNumbers(
        stem,
        /\$(\d+)x-(\d+)=(\d+)\$, \$(\d+)x\+(\d+)=(\d+)\$, \$(\d+)x\+a=(\d+)\$/,
      );
      const x = (c + b) / a;
      const y = (f - e) / d;
      const gap = Math.abs(x - y);
      const roots = [
        x + (y - x) / 2,
        Math.min(x, y) - gap,
        Math.max(x, y) + gap,
      ];
      return new Set(roots).size === 3
        ? roots.reduce((total, root) => total + h - g * root, 0)
        : NaN;
    },
  }),
  construction({
    key: "align-a-shared-quantity-in-two-equalities-with-different-multipliers",
    title: "두 등식에서 공통인 양의 배수를 맞춰 세 양 비교하기",
    grade: "중1",
    section: "등식의 성질",
    difficulty: "심화상",
    basis:
      "두 등식의 양변에 각각 알맞은 수를 곱해 공통량을 맞춘 뒤 합과 차를 구한다.",
    stem: "양수 $a,b,c$에 대하여 $2a=3b$, $4b=5c$이다. $a$가 $c$보다 $14$ 클 때, $a+b+c$의 값은?",
    answer: 66,
    distractors: [46, 52, 59, 72],
    solution:
      "$2a=3b$의 양변에 $4$를 곱하면 $8a=12b$이고, $4b=5c$의 양변에 $3$을 곱하면 $12b=15c$이다. 그래서 $8a=15c$이다. $a=c+14$를 대입하면 $8c+112=15c$이므로 $c=16$, $a=30$이다. $4b=5c$에서 $b=20$을 얻으므로 세 수의 합은 $66$이다.",
    solve(stem) {
      const [aSide, bSide, bOther, cSide, gap] = readNumbers(
        stem,
        /\$(\d+)a=(\d+)b\$, \$(\d+)b=(\d+)c\$.*\$a\$가 \$c\$보다 \$(\d+)\$/,
      );
      const aPerB = bSide / aSide;
      const cPerB = bOther / cSide;
      const b = gap / (aPerB - cPerB);
      return b * (aPerB + 1 + cPerB);
    },
  }),
  construction({
    key: "restore-an-equality-by-moving-a-load-while-preserving-the-total",
    title: "추를 옮겨 양쪽 무게의 합을 유지하면서 다시 맞추기",
    grade: "중1",
    section: "등식의 성질",
    difficulty: "심화상",
    basis:
      "각 장치의 양쪽 무게가 같다는 조건으로 처음 무게를 복원하고, 옮기면 무게 차가 두 배만큼 줄어드는 점을 이용한다.",
    stem: tex`저울 두 대의 네 접시 각각에 같은 무게의 물질을 담았다. 접시 자체의 무게는 모두 같다. 첫째 저울에서는 왼쪽 접시의 물질을 처음의 $\dfrac13$만 남기고 $8$ g을 더했다. 오른쪽 접시의 물질은 처음의 $\dfrac12$만 남기고 $4$ g을 뺐더니 양쪽 무게가 같았다. 둘째 저울에서는 왼쪽 접시의 물질을 처음의 $\dfrac12$만, 오른쪽은 처음의 $\dfrac23$만 남겼다. 둘째 저울의 오른쪽 접시에서 왼쪽으로 몇 g을 옮기면 양쪽 무게가 같아지는가?`,
    answer: 6,
    distractors: [4, 8, 12, 36],
    solution: tex`처음 각 접시에 들어 있던 물질을 $w$ g이라 하면 첫째 저울에서 $w/3+8=w/2-4$이다. 양변에 $6$을 곱하고 정리하면 $w=72$이다. 둘째 저울에 남은 양은 왼쪽이 $36$ g, 오른쪽이 $48$ g이다. 오른쪽에서 $t$ g을 옮기면 왼쪽은 $36+t$, 오른쪽은 $48-t$가 된다. 두 식을 같게 놓으면 $2t=12$이므로 $6$ g을 옮기면 된다.`,
    solve(stem) {
      const [p, q, plus, r, s, minus, u, v, m, n] = readNumbers(
        stem,
        /\\dfrac(\d)(\d)\$만 남기고 \$(\d+)\$ g을 더했다.*\\dfrac(\d)(\d)\$만 남기고 \$(\d+)\$ g을 뺐더니.*\\dfrac(\d)(\d)\$만, 오른쪽은 처음의 \$\\dfrac(\d)(\d)\$만 남겼다/,
      );
      const weight = ((plus + minus) * q * s) / (r * q - p * s);
      const left = (weight * u) / v;
      const right = (weight * m) / n;
      return (left + right) / 2 - left;
    },
  }),
];
