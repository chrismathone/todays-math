import { readNumbers } from "@/lib/examStudy/families/multipleChoice/shared";
import { construction } from "./constructions";

const tex = String.raw;
const rates = "연립방정식의 활용(일, 속력)";
const mixtures = "연립방정식의 활용(농도, 비율, 합금)";

export const DECEMBER_15_RATE_AND_ALLOY_CONSTRUCTIONS = [
  construction({
    key: "recover-work-rates-and-count-overlap-when-reviewers-start-at-opposite-ends",
    title: "양 끝에서 시작한 두 검토가 겹치는 장수 구하기",
    grade: "중2",
    section: rates,
    difficulty: "심화상",
    basis:
      "서로 다른 두 작업 기록에서 각 처리 속도를 구한 뒤, 시작 시간이 다른 검토에서 중복한 부분을 계산한다.",
    stem: "서류 $240$장이 번호 순으로 쌓여 있다. 가는 작은 번호부터, 나는 큰 번호부터 한 장씩 일정한 속도로 검토한다. 두 사람이 동시에 시작하면 서로 겹치지 않게 전체를 검토하는 데 $10$분 걸린다. 따로 검토하면 가가 $7$분 검토한 장수와 나가 $5$분 검토한 장수가 같다. 새로 검토를 시작할 때 나는 가보다 $3$분 늦게 시작하고, 둘 다 가의 시작 시각에서 $14$분 뒤에 멈춘다. 이미 상대가 본 서류도 자기 순서에 오면 검토한다. 두 사람 모두 검토한 서류는 몇 장인가?",
    answer: 54,
    distractors: [24, 42, 70, 84],
    solution:
      "가, 나가 분당 검토하는 장수를 각각 $x,y$라 하면 $10(x+y)=240$이고 $7x=5y$이다. 따라서 $x+y=24$에서 $x=10$, $y=14$이다. 새 검토에서 가는 $14$분 동안 $140$장, 나는 $11$분 동안 $154$장을 본다. 양 끝에서 검토하므로 두 장수의 합 $294$에서 전체 장수 $240$을 빼면 중복은 $54$장이다.",
    solve(stem) {
      const [pages, together, aMinutes, bMinutes, delay, finish] = readNumbers(
        stem,
        /서류 \$(\d+)\$장.*\$(\d+)\$분 걸린다.*가가 \$(\d+)\$분.*나가 \$(\d+)\$분.*가보다 \$(\d+)\$분 늦게.*\$(\d+)\$분 뒤에 멈춘다/,
      );
      const a = ((pages / together) * bMinutes) / (aMinutes + bMinutes);
      const b = (a * aMinutes) / bMinutes;
      const firstEnd = Math.min(pages, a * finish);
      const lastStart = Math.max(0, pages - b * (finish - delay));
      return Math.max(0, firstEnd - lastStart);
    },
  }),
  construction({
    key: "restore-river-speeds-from-a-boat-returning-to-a-drifting-object",
    title: "표류통을 다시 만난 기록으로 배의 상류 이동 시간 구하기",
    grade: "중2",
    section: rates,
    difficulty: "심화상",
    basis:
      "표류통을 기준으로 멀어진 거리와 가까워진 거리가 같다는 조건으로 돌아오는 시간을 먼저 정한다.",
    stem: tex`일정한 빠르기로 흐르는 강에서 표류통이 물과 같은 속도로 떠내려간다. 배는 표류통 바로 옆에서 출발해 하류로 $8$분 동안 $720\,\mathrm{m}$를 간 뒤 즉시 상류로 방향을 바꾸었다. 배가 표류통을 다시 만난 곳은 배의 출발 지점에서 하류로 $160\,\mathrm{m}$ 떨어진 곳이다. 배는 물에 대한 속력을 처음부터 일정하게 유지했다. 같은 속력으로 강에서 상류로 $490\,\mathrm{m}$ 가려면 몇 분 걸리는가?`,
    answer: 7,
    distractors: [5, 6, 8, 9],
    solution: tex`표류통을 기준으로 배가 멀어질 때와 가까워질 때의 속력은 배의 물에 대한 속력으로 같다. 따라서 방향을 바꾼 뒤에도 $8$분 만에 다시 만난다. 물에 대한 배의 분속을 $u$, 물의 분속을 $v$라 하면 하류 이동에서 $8(u+v)=720$, 표류통 이동에서 $16v=160$이다. 그러므로 $v=10$, $u=80$이다. 상류로 갈 때 바닥에 대한 분속은 $u-v=70\,\mathrm{m}$이므로 $490/70=7$분 걸린다.`,
    solve(stem) {
      const [duration, out, meeting, target] = readNumbers(
        stem,
        /하류로 \$(\d+)\$분 동안 \$(\d+)\\,\\mathrm\{m\}\$를.*하류로 \$(\d+)\\,\\mathrm\{m\}\$ 떨어진.*상류로 \$(\d+)\\,\\mathrm\{m\}\$ 가려면/,
      );
      const returnDistance = out - meeting;
      return returnDistance > 0 ? (target * duration) / returnDistance : NaN;
    },
  }),
  construction({
    key: "infer-original-brine-by-comparing-pure-salt-and-pure-water-trials",
    title: "소금과 물을 따로 넣어 본 기록으로 원래 농도 구하기",
    grade: "중2",
    section: mixtures,
    difficulty: "심화상",
    basis:
      "처음 질량과 소금량이 같은 두 표본에서 각각 달라지는 양을 구분해 원래 농도를 복원한다.",
    stem: tex`처음 질량과 농도가 같은 소금물 두 통이 있다. 첫째 통에 소금만 $40\,\mathrm{g}$ 넣어 모두 녹이니 농도가 $25\%$가 되었다. 둘째 통에 물만 $50\,\mathrm{g}$ 넣으니 농도가 $8\%$가 되었다. 처음 소금물의 농도는 몇 퍼센트인가?`,
    answer: 10,
    distractors: [8, 12, 16, 20],
    solution: tex`각 통에 처음 있던 소금물을 $x\,\mathrm{g}$, 소금을 $y\,\mathrm{g}$이라 하자. 첫째는 소금과 전체 무게가 모두 늘어 $y+40=0.25(x+40)$이다. 둘째는 전체 무게만 늘어 $y=0.08(x+50)$이다. 두 식을 정리하면 $y=0.25x-30$, $y=0.08x+4$이다. 따라서 $0.17x=34$에서 $x=200$, $y=20$이므로 원래 농도는 $10\%$이다.`,
    solve(stem) {
      const [addedSalt, rateSalt, addedWater, rateWater] = readNumbers(
        stem,
        /소금만 \$(\d+)\\,\\mathrm\{g\}\$.*농도가 \$(\d+)\\%\$.*물만 \$(\d+)\\,\\mathrm\{g\}\$.*농도가 \$(\d+)\\%\$/,
      );
      const initialMass =
        ((100 - rateSalt) * addedSalt + rateWater * addedWater) /
        (rateSalt - rateWater);
      if (initialMass <= 0) return NaN;
      return (rateWater * (initialMass + addedWater)) / initialMass;
    },
  }),
  construction({
    key: "recover-original-zinc-from-alloys-with-different-zinc-loss-fractions",
    title: "두 합금에서 아연을 다른 비율로 제거하기 전의 아연량 구하기",
    grade: "중2",
    section: mixtures,
    difficulty: "심화상",
    basis:
      "제거 비율을 합금 전체에 적용하지 않고 아연 무게에만 적용해 남은 양과 구리량을 각각 식으로 나타낸다.",
    stem: tex`가 합금은 무게의 $60\%$가 구리, 나 합금은 무게의 $40\%$가 구리이다. 구리 외의 성분은 모두 아연이다. 가에서는 가에 있던 아연의 $\dfrac12$을, 나에서는 나에 있던 아연의 $\dfrac14$을 제거했다. 구리는 그대로 남았다. 남은 합금을 모두 합치니 무게가 $250\,\mathrm{g}$이고 그중 구리가 $56\%$였다. 두 합금에 처음 들어 있던 아연의 무게를 합하면 몇 $\mathrm{g}$인가?`,
    answer: 160,
    distractors: [110, 140, 150, 180],
    solution: tex`처음 가, 나의 합금 무게를 $x,y$라 하자. 남은 구리는 $250\cdot0.56=140\,\mathrm{g}$이므로 $0.6x+0.4y=140$이다. 가에서는 처음 무게의 $0.4\cdot(1/2)=0.2$가, 나에서는 $0.6\cdot(1/4)=0.15$가 빠지므로 $0.8x+0.85y=250$이다. 두 식의 양변에 각각 $5$, $20$을 곱하면 $3x+2y=700$, $16x+17y=5000$이다. 첫째 식의 $16$배에서 둘째 식의 $3$배를 빼면 $-19y=-3800$이므로 $y=200$, $x=100$이다. 처음 아연은 $0.4\cdot100+0.6\cdot200=160\,\mathrm{g}$이다.`,
    solve(stem) {
      const [a, b, p, q, r, s, weight, rate] = readNumbers(
        stem,
        /무게의 \$(\d+)\\%\$가 구리.*무게의 \$(\d+)\\%\$가 구리.*\\dfrac(\d)(\d).*\\dfrac(\d)(\d).*무게가 \$(\d+)\\,\\mathrm\{g\}\$.*구리가 \$(\d+)\\%\$/,
      );
      const keptA = ((100 - a) * (q - p)) / q;
      const keptB = ((100 - b) * (s - r)) / s;
      const copper = weight * rate;
      const zinc = weight * (100 - rate);
      const determinant = a * keptB - b * keptA;
      if (!determinant) return NaN;
      const x = (copper * keptB - zinc * b) / determinant;
      const y = (a * zinc - keptA * copper) / determinant;
      return x > 0 && y > 0 ? ((100 - a) * x + (100 - b) * y) / 100 : NaN;
    },
  }),
];
