import { read, written } from "../foundations/shared";
import { mark, proof, response } from "../lessons/shared";

const tex = String.raw;
const angle = (arc: number, radius: number) => (arc * 180) / radius;
function result(a: number, b: number, arc: number, other: number) {
  const longer =
    arc === other
      ? "두 호의 길이는 같다."
      : `${arc > other ? "가" : "나"}의 호가 더 길다.`;
  const wider =
    a === b
      ? "두 중심각의 크기는 같다."
      : `${a > b ? "가" : "나"}의 중심각이 더 크다.`;
  const match =
    arc === other || a === b
      ? ""
      : (arc - other) * (a - b) > 0
        ? " 호가 더 긴 쪽에서 중심각도 더 크다."
        : " 호가 더 긴 쪽에서 중심각은 더 작다.";
  return tex`가, 나의 중심각은 각각 $${a}^\circ$, $${b}^\circ$이다. ${longer} ${wider}${match}`;
}

function print(r: number, s: number, totalArc: number, totalArea: number) {
  return tex`두 종이 부채꼴 가, 나의 반지름은 각각 $${r}$ 센티미터, $${s}$ 센티미터이다. 두 호의 길이의 합은 $${totalArc}\pi$ 센티미터이고 두 넓이의 합은 $${totalArea}\pi$ 제곱센티미터이다. 두 부채꼴의 중심각을 각각 구하고, 호가 더 긴 쪽과 중심각이 더 큰 쪽이 일치하는지 확인하시오.`;
}

function make(r: number, s: number, a: number, b: number) {
  const arc = (r * a) / 180;
  const other = (s * b) / 180;
  const totalArc = arc + other;
  const totalArea = (r * arc + s * other) / 2;
  const baseline = (r * totalArc) / 2;
  const answer = result(a, b, arc, other);
  return {
    parameters: { r, s, totalArc, totalArea },
    branch:
      a === b
        ? "중심각이 같음"
        : arc === other
          ? "호의 길이가 같음"
          : (a - b) * (arc - other) > 0
            ? "비교 순서가 같음"
            : "비교 순서가 다름",
    content: print(r, s, totalArc, totalArea),
    ...response(
      answer,
      "부채꼴의 넓이는 반지름과 호의 길이를 곱한 값의 절반이다.",
      mark(
        tex`두 호 모두 가와 같은 반지름에 놓였다고 생각하면, 넓이의 합은 $\frac{1}{2}\times ${r}\times ${totalArc}\pi=${baseline}\pi$ 제곱센티미터이다.`,
        "두 호의 길이의 합을 작은 반지름 쪽 부채꼴의 호로 보는 생각을 밝혔다.",
        "두 호의 길이를 각각 문자로 두고 길이의 합과 넓이의 합을 식으로 나타내도 된다.",
        "반지름을 같게 두고 구한 넓이를 실제 넓이의 합으로 보았다.",
      ),
      mark(
        tex`실제 넓이는 이보다 $${totalArea - baseline}\pi$ 제곱센티미터 더 크다. 나의 반지름만 $${s - r}$ 센티미터 더 길므로, 이 넓이의 차는 나의 호의 길이에 $\frac{${s - r}}{2}$를 곱한 값이다. 따라서 나의 호는 $${other}\pi$ 센티미터이고 가의 호는 $${totalArc}\pi-${other}\pi=${arc}\pi$ 센티미터이다.`,
        "초과한 넓이를 두 반지름의 차와 나의 호의 길이로 나타냈다.",
        "넓이 합의 두 배에서 작은 반지름과 호의 길이 합의 곱을 빼도 된다.",
        "초과한 넓이를 큰 반지름만으로 나누었다.",
      ),
      "각 호가 자기 원의 둘레에서 차지하는 비율은 중심각이 한 바퀴에서 차지하는 비율과 같다.",
      mark(
        tex`가의 중심각은 $360^\circ\times\frac{${arc}\pi}{${2 * r}\pi}=${a}^\circ$이고, 나의 중심각은 $360^\circ\times\frac{${other}\pi}{${2 * s}\pi}=${b}^\circ$이다. ${answer}`,
        "두 부채꼴 중 하나의 중심각을 그 원의 둘레와 호의 길이로 구했다.",
        "같은 반지름에서 중심각과 호의 길이가 정비례하는 관계를 써도 된다.",
        "두 부채꼴의 호를 같은 원의 둘레로 나누었다.",
      ),
    ),
  };
}

export const sectorBudget = written({
  id: "reasoning-m1-lower-sector-budget",
  grade: "중1",
  section: "부채꼴의 호의 길이와 넓이",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "길이와 넓이의 합으로 두 중심각 복원하기",
  insight:
    "작은 반지름을 기준으로 넓이를 비교해 큰 반지름 쪽 호의 몫을 분리하고, 각 호를 자기 원의 둘레와 비교한다.",
  prerequisites: ["m1-06-05-c2"],
  cases: [
    make(12, 24, 120, 90),
    make(12, 18, 120, 60),
    make(18, 24, 60, 60),
    make(6, 12, 150, 90),
    make(18, 30, 120, 60),
    make(12, 30, 90, 120),
    make(6, 18, 120, 120),
    make(24, 30, 150, 120),
  ],
  inspect(content) {
    const [r, s, length, area] = read(
      content,
      /^두 종이 부채꼴 가, 나의 반지름은 각각 \$(\d+)\$ 센티미터, \$(\d+)\$ 센티미터이다\. 두 호의 길이의 합은 \$(\d+)\\pi\$ 센티미터이고 두 넓이의 합은 \$(\d+)\\pi\$ 제곱센티미터이다\. 두 부채꼴의 중심각을 각각 구하고, 호가 더 긴 쪽과 중심각이 더 큰 쪽이 일치하는지 확인하시오\.$/u,
    ).map(Number);
    const other = (2 * area - r * length) / (s - r);
    const arc = length - other;
    return proof(
      result(angle(arc, r), angle(other, s), arc, other),
      tex`=${(r * length) / 2}\pi`,
      [tex`$${other}\pi$`, tex`=${arc}\pi`],
      [tex`=${angle(arc, r)}^\circ`, tex`=${angle(other, s)}^\circ`],
    );
  },
});
