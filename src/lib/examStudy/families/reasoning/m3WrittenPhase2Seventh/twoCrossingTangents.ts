import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { angle, deg, line, ray, roman } from "../m3Cyclic/shared";

const tex = String.raw;
const [A, B, C, D] = Array.from("ABCD", roman);
const ab = line("AB");
const [acb, adb] = ["ACB", "ADB"].map(angle);

function prompt(alpha: number, beta: number, observed: number) {
  return tex`서로 다른 두 원이 점 $${A}$, $${B}$에서 만난다. 첫째 원 위의 점 $${C}$와 둘째 원 위의 점 $${D}$는 모두 $${A}$, $${B}$와 다르다. $${acb}=${deg(alpha)}$, $${adb}=${deg(beta)}$이다. 두 원에 점 $${A}$에서 각각 접선을 그었더니 두 접선이 이루는 예각이 $${deg(observed)}$였다. 점 $${C}$와 점 $${D}$는 직선 $${ab}$의 같은 쪽에 있는지 반대쪽에 있는지 판단하시오. 두 점이 같은 쪽인 배치와 반대쪽인 배치에서 두 접선이 이루는 예각을 각각 근거와 함께 구하시오.`;
}

function answerFor(same: number, opposite: number, observed: number) {
  return tex`같은 쪽인 배치에서는 $${deg(same)}$, 반대쪽인 배치에서는 $${deg(opposite)}$이다. 주어진 기록에서는 두 점이 직선 $${ab}$의 ${observed === same ? "같은 쪽" : "반대쪽"}에 있다.`;
}

function make(alpha: number, beta: number, observersSameSide: boolean) {
  const same = beta - alpha;
  const sum = alpha + beta;
  const opposite = Math.min(sum, 180 - sum);
  const observed = observersSameSide ? same : opposite;
  const answer = answerFor(same, opposite, observed);
  return {
    parameters: { alpha, beta, observed },
    branch: observersSameSide
      ? "두 관찰점이 현의 같은 쪽"
      : "두 관찰점이 현의 반대쪽",
    content: prompt(alpha, beta, observed),
    ...response(
      answer,
      "현이 놓인 직선을 기준으로 각 접선에서 예각이 생기는 쪽을 정한다.",
      mark(
        tex`두 원주각은 모두 예각이므로 각각의 원에서 바라보는 호는 짧은 호이다. 점 $${C}$와 점 $${D}$는 각자가 바라보는 짧은 호와 직선 $${ab}$의 반대쪽에 있다. 각 접선에서 반직선 $${ray("AB")}$와 예각을 이루는 쪽의 반직선을 고른다. 접선과 현이 이루는 각의 성질에 따라 이 두 예각은 각각 $${deg(alpha)}$와 $${deg(beta)}$이며, 그 안에 각 원의 짧은 호가 놓인다. 따라서 고른 접선의 반직선은 해당 관찰점의 반대쪽에 놓인다.`,
        "접선과 현이 이루는 예각 두 개를 구하거나, 예각 안의 짧은 호가 관찰점의 반대쪽에 있음을 설명했다.",
        "접선과 현이 만드는 두 각에 각각 대응하는 호를 표시한 뒤 예각에 맞는 쪽을 선택해도 된다.",
        "접선과 현이 이루는 예각 안에 원주각의 꼭짓점이 있다고 보았다.",
      ),
      mark(
        tex`두 관찰점이 같은 쪽이면 고른 두 접선의 반직선도 서로 같은 쪽에 있다. 두 반직선이 이루는 각은 두 예각의 차인 $${deg(beta)}-${deg(alpha)}=${deg(same)}$이다. 이 값이 예각이므로 같은 쪽 배치의 답이다.`,
        "같은 쪽에서 두 각의 차를 사용해야 한다고 설명했다.",
        "두 반직선 중 하나에서 다른 반직선까지 돌린 각을 구해도 된다.",
        "같은 쪽인 배치에서 두 각을 더했다.",
      ),
      mark(
        tex`두 관찰점이 반대쪽이면 고른 두 접선의 반직선도 서로 반대쪽에 있다. 반직선 $${ray("AB")}$를 사이에 둔 각은 $${deg(alpha)}+${deg(beta)}=${deg(sum)}$이다. ${
          sum < 90
            ? tex`이 각이 예각이므로 반대쪽 배치의 답은 $${deg(opposite)}$이다.`
            : tex`이 각이 둔각이므로 반대쪽 배치의 예각은 그 보각인 $180^{\circ}-${deg(sum)}=${deg(opposite)}$이다.`
        } 두 배치의 예각은 서로 다르다. 주어진 $${deg(observed)}$는 ${observed === same ? "같은 쪽" : "반대쪽"} 배치와 일치한다.`,
        "반대쪽에서 두 각을 더했으며, 최종 예각이나 배치 판단에 일부 오류가 있다.",
        "고른 두 접선의 반직선으로 생기는 각과 그 보각을 모두 쓴 뒤 작은 쪽을 골라도 된다.",
        "더한 값이 둔각일 때에도 이를 두 직선이 이루는 예각으로 적었다.",
      ),
      answer,
    ),
  };
}

export const twoCrossingTangents = written({
  id: "reasoning-m3-lower-cyclic-crossing-tangent-rays",
  grade: "중3",
  section: "원주각의 활용",
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  prerequisites: ["m1-05-02-c4", "m3-06-02-c1", "m3-06-03-c2", "m3-06-03-c3"],
  title: "두 원의 교점에서 만나는 접선과 관찰점의 위치",
  insight:
    "접선과 현이 이루는 예각으로 각 접선의 방향을 정한다. 관찰점의 배치에 따라 접선 방향의 차 또는 합이 생기고, 합이 둔각이면 보각으로 읽는다.",
  cases: [
    [24, 39, true],
    [28, 51, false],
    [18, 58, true],
    [31, 47, false],
    [35, 67, true],
    [42, 64, false],
    [31, 74, true],
    [56, 71, false],
  ].map(([alpha, beta, same]) =>
    make(Number(alpha), Number(beta), Boolean(same)),
  ),
  inspect(content) {
    const [alpha, beta, observed] = [
      ...content.matchAll(/(\d+)\^\{\\circ\}\$/g),
    ].map((hit) => Number(hit[1]));
    const same = beta - alpha;
    const sum = alpha + beta;
    const opposite = Math.min(sum, 180 - sum);
    requireCondition(
      alpha > 0 &&
        beta > alpha &&
        beta < 90 &&
        sum !== 90 &&
        (observed === same || observed === opposite) &&
        content === prompt(alpha, beta, observed),
    );
    return proof(
      answerFor(same, opposite, observed),
      ["짧은 호", "해당 관찰점의 반대쪽"],
      [tex`=${deg(same)}$`, "차"],
      [tex`=${deg(sum)}$`, sum > 90 ? "보각" : "예각"],
    );
  },
});
