import { geometryLabel } from "@/lib/math/geometryNotation";
import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "부채꼴의 호의 길이와 넓이";
const tex = String.raw;
const center = geometryLabel("O", "point");
const sector = geometryLabel("OAB", "polygon");
const radiusA = geometryLabel("OA", "segment");
const radiusB = geometryLabel("OB", "segment");
const arc = geometryLabel("AB", "arc");
const angle = tex`\angle ${geometryLabel("AOB", "angle")}`;

function angleAnswer(parts: number, degrees: number, length: number) {
  return tex`부채꼴은 원 넓이의 $\frac{1}{${parts}}$이다. 중심각의 크기는 $${degrees}^\circ$이고, 호 $${arc}$의 길이는 $${length}\pi$센티미터이다.`;
}

function readAreaShare(content: string) {
  const [radius, area] = read(
    content,
    /^\$\\overline\{\\mathrm\{OA\}\}=\\overline\{\\mathrm\{OB\}\}=(\d+)\$센티미터인 원 \$\\mathrm\{O\}\$에서 작은 부채꼴 \$\\mathrm\{OAB\}\$의 넓이는 \$(\d+)\\pi\$제곱센티미터이다\. 이 부채꼴이 원 전체 넓이의 얼마만큼인지 설명하고, 중심각 \$\\angle \\mathrm\{AOB\}\$의 크기와 호 \$\\overset\{\\frown\}\{\\mathrm\{AB\}\}\$의 길이를 구하시오\.$/,
  ).map(Number);
  requireCondition(radius > 0 && area > 0 && 2 * area < radius ** 2);
  const degrees = only(
    range(1, 179).filter((t) => radius * radius * t === 360 * area),
  );
  const parts = 360 / degrees;
  const length = (2 * area) / radius;
  requireCondition(Number.isInteger(parts) && Number.isInteger(length));
  return { radius, area, parts, degrees, length };
}

const areaShare: ReasoningFamily = {
  id: "reasoning-m1-basic-sector-area-share-to-angle",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "부채꼴이 원에서 차지하는 몫으로 중심각과 호 구하기",
  insight:
    "부채꼴의 넓이를 원 전체의 넓이로 나누어 그 몫을 정한다. 한 원에서 넓이와 호의 길이가 중심각에 정비례하는 성질로 각과 호를 구한다.",
  cases: [3, 4, 8, 12].flatMap((parts) =>
    range(1, 8).map((i) => {
      const radius = (parts % 2 === 0 ? parts / 2 : parts) * i;
      const total = radius ** 2;
      const area = total / parts;
      const degrees = 360 / parts;
      const length = (2 * radius) / parts;
      return {
        parameters: { radius, parts },
        branch: `한 원을 ${parts}등분한 한 조각`,
        content: tex`$${radiusA}=${radiusB}=${radius}$센티미터인 원 $${center}$에서 작은 부채꼴 $${sector}$의 넓이는 $${area}\pi$제곱센티미터이다. 이 부채꼴이 원 전체 넓이의 얼마만큼인지 설명하고, 중심각 $${angle}$의 크기와 호 $${arc}$의 길이를 구하시오.`,
        ...response(
          angleAnswer(parts, degrees, length),
          tex`반지름이 $${radius}$센티미터이므로 원 전체의 넓이는 $\pi\times ${radius}^2=${total}\pi$제곱센티미터이다.`,
          mark(
            tex`부채꼴의 넓이를 전체 넓이로 나누면 $\frac{${area}\pi}{${total}\pi}=\frac{1}{${parts}}$이다. 같은 부채꼴 $${parts}$개가 원 한 개를 채우는 몫이다.`,
            "원 전체의 넓이를 바르게 구하거나 부채꼴의 넓이를 전체 넓이로 나누는 식을 적었다.",
            "전체 넓이에 들어가는 같은 부채꼴의 개수를 먼저 구하여도 된다.",
            "부채꼴의 넓이를 원의 둘레로 나누었다.",
          ),
          tex`한 원에서 부채꼴의 넓이와 호의 길이는 모두 중심각의 크기에 정비례한다. 따라서 중심각은 한 바퀴인 $360^\circ$의 $\frac{1}{${parts}}$이고, 호의 길이도 원의 둘레의 $\frac{1}{${parts}}$이다.`,
          mark(
            tex`중심각의 크기는 $360^\circ\div ${parts}=${degrees}^\circ$이다. 원의 둘레는 $2\pi\times ${radius}=${2 * radius}\pi$센티미터이므로 호의 길이는 $${2 * radius}\pi\div ${parts}=${length}\pi$센티미터이다.`,
            "구한 몫으로 중심각 또는 호의 길이 중 하나를 바르게 계산했다.",
            "중심각을 먼저 구한 뒤 호의 길이가 원의 둘레에서 차지하는 비율을 사용해도 된다.",
            "부채꼴의 넓이 자체를 각으로 사용하거나 원의 둘레 대신 반지름을 나누었다.",
          ),
          angleAnswer(parts, degrees, length),
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { parts, degrees, length } = readAreaShare(content);
    return angleAnswer(parts, degrees, length);
  },
  methodEvidence(content) {
    const { radius, area, parts, degrees, length } = readAreaShare(content);
    return [
      [tex`\frac{${area}\pi}{${radius ** 2}\pi}=\frac{1}{${parts}}`],
      [
        tex`360^\circ\div ${parts}=${degrees}^\circ`,
        tex`${2 * radius}\pi\div ${parts}=${length}\pi`,
      ],
    ];
  },
};

function scaleAnswer(scale: number, area: number) {
  return tex`반지름의 길이는 처음의 $${scale}$배이고, 새 부채꼴의 넓이는 $${area}\pi$제곱센티미터이다.`;
}

function readArcChange(content: string) {
  const [before, area, after] = read(
    content,
    /^어느 부채꼴의 호의 길이는 \$(\d+)\\pi\$센티미터이고 넓이는 \$(\d+)\\pi\$제곱센티미터이다\. 중심각의 크기는 그대로 두고 반지름의 길이를 바꾸었더니 새 부채꼴의 호의 길이는 \$(\d+)\\pi\$센티미터이다\. 반지름의 길이가 처음의 몇 배가 되었는지와 새 부채꼴의 넓이를 구하고, 두 가지 배율이 어떻게 정해지는지 설명하시오\.$/,
  ).map(Number);
  requireCondition(before > 0 && before ** 2 < 2 * area && after > before);
  const scale = after / before;
  const firstRadius = (2 * area) / before;
  requireCondition(Number.isInteger(scale) && Number.isInteger(firstRadius));
  const newRadius = firstRadius * scale;
  return { before, after, area, scale, newArea: (newRadius * after) / 2 };
}

const arcChange: ReasoningFamily = {
  id: "reasoning-m1-basic-sector-radius-scale-from-arc",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "호의 길이 변화에서 반지름과 넓이 변화 구하기",
  insight:
    "중심각을 고정하면 호가 원의 둘레에서 차지하는 몫이 같다. 호의 길이의 비로 반지름의 배율을 찾고, 넓이가 반지름의 제곱에 따라 달라짐을 이용한다.",
  cases: [3, 4].flatMap((parts) =>
    range(1, 8).flatMap((i) =>
      [2, 3].map((scale) => {
        const radius = (parts === 3 ? 3 : 2) * i;
        const before = (2 * radius) / parts;
        const area = radius ** 2 / parts;
        const after = before * scale;
        const areaScale = scale ** 2;
        const newArea = area * areaScale;
        return {
          parameters: { before, area, after },
          branch: `반지름이 ${scale}배가 되는 경우`,
          content: tex`어느 부채꼴의 호의 길이는 $${before}\pi$센티미터이고 넓이는 $${area}\pi$제곱센티미터이다. 중심각의 크기는 그대로 두고 반지름의 길이를 바꾸었더니 새 부채꼴의 호의 길이는 $${after}\pi$센티미터이다. 반지름의 길이가 처음의 몇 배가 되었는지와 새 부채꼴의 넓이를 구하고, 두 가지 배율이 어떻게 정해지는지 설명하시오.`,
          ...response(
            scaleAnswer(scale, newArea),
            tex`두 부채꼴의 중심각이 같으므로 각 호는 자기 원의 둘레에서 같은 비율을 차지한다. 원의 둘레는 반지름에 정비례하므로 호의 길이도 반지름에 정비례한다.`,
            mark(
              tex`새 호의 길이를 처음 호의 길이로 나누면 $\frac{${after}\pi}{${before}\pi}=${scale}$이다. 따라서 반지름의 길이도 처음의 $${scale}$배이다.`,
              "호의 길이의 배율을 바르게 구했다.",
              "두 호의 길이의 비를 약분하여 두 반지름의 비로 적어도 된다.",
              "중심각이 같다는 조건을 쓰지 않고 호의 길이의 차만 비교했다.",
            ),
            tex`원의 넓이는 반지름의 제곱에 정비례한다. 부채꼴의 넓이가 각 원에서 차지하는 비율도 두 중심각이 같아서 그대로이다.`,
            mark(
              tex`따라서 부채꼴의 넓이는 $${scale}^2=${areaScale}$배가 된다. 새 부채꼴의 넓이는 $${area}\pi\times ${areaScale}=${newArea}\pi$제곱센티미터이다.`,
              "넓이의 배율을 반지름의 배율의 제곱으로 구했다.",
              "호의 길이와 반지름이 각각 같은 배율로 변하므로 두 배율을 곱해도 된다.",
              "넓이의 배율을 반지름의 배율과 같다고 보았다.",
            ),
            scaleAnswer(scale, newArea),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { scale, newArea } = readArcChange(content);
    return scaleAnswer(scale, newArea);
  },
  methodEvidence(content) {
    const { before, after, area, scale, newArea } = readArcChange(content);
    return [
      [tex`\frac{${after}\pi}{${before}\pi}=${scale}`],
      [
        tex`${scale}^2=${scale ** 2}`,
        tex`${area}\pi\times ${scale ** 2}=${newArea}\pi`,
      ],
    ];
  },
};

export const m1BasicSectorMeasure = [areaShare, arcChange];
