import { normalizeTaskText } from "@/lib/examStudy/identity";

type PrintedItem = {
  question: string;
  choices: readonly string[];
  solution: string;
  figureKind?: unknown;
};

const plane =
  /좌표평면|좌표축|직교좌표|좌표가|[xy]\s*(?:축|좌표|절편)|(?:가로|세로)\s*(?:축|좌표)|사분면|산점도|도수분포다각형|히스토그램|그래프|(?:점|[A-Z])\s*\([^(),]+,[^(),]+\)/;
const barePoint =
  /\(\s*[-+]?\s*(?:\d+(?:\.\d+)?|[a-z])\s*,\s*[-+]?\s*(?:\d+(?:\.\d+)?|[a-z])\s*\)/;
const figure =
  /삼각형|사각형|사다리꼴|다각형|도형|선분|빗변|밑변|대각선|반지름|지름|원호|원의|수선|\\(?:triangle|overline|square)\b/;
const areaOrPerimeter = /넓이|면적|둘레|겉넓이|원주/;
const distanceBetween =
  /(?:두\s*점|두\s*꼭짓점|원점과\s*(?:점|꼭짓점)|점과\s*(?:점|직선)|점\s*[A-Z][^.!?]{0,32}?(?:와|과)\s*(?:(?:점\s*)?[A-Z]|직선(?!\s*[xy]\s*축))).{0,64}?사이\s*(?:의\s*)?거리/;
const distanceFrom =
  /(?:원점|점\s*[A-Z])(?:에서|으로부터)\s*(?:점\s*|직선(?!\s*[xy]\s*축)\s*|[A-Z][( ])[^!?.]{0,48}?까지\s*(?:의\s*)?거리/;
const segmentLength =
  /(?:선분|대각선|빗변|밑변|수선|\\overline\s*\{[^{}]+\}|[A-Z]{2})[^.?!]{0,20}?의\s*길이/;
const sumOfSquaresUnderRadical =
  /\\sqrt\s*\{[^$!?]{0,65}\^(?:\{2\}|2)[^$!?]{0,30}\+[^$!?]{0,40}\^(?:\{2\}|2)/;
const lengthTarget =
  /(?:길이|거리|반지름|지름)(?:의 (?:차|합|비|최댓값|최솟값))?(?:는|를|을|이)?\s*(?:[?？]|몇|얼마|구하|비교하)|(?:좌표의 차|좌표를 빼|밑변과 높이|가로와 세로)[^.?!]{0,40}(?:넓이|둘레|길이를 구)/;
const measuredFigure =
  /(?:선분\s*[A-Z]{2}|\\overline\s*\{[^{}]+\})\s*(?:=|<|>|:)|(?:직사각형|정사각형|삼각형|사다리꼴)의\s*(?:가로|세로|한 변|높이)(?:의)?\s*길이[^.?!]{0,24}(?:몇\s*배|가장|의\s*비)/;
const axisOnlyDistance =
  /(?:(?:수직선|[xy]\s*축)\s*위(?:의)?(?:에\s*있는)?|[xy]\s*축과\s*만나는)\s*두\s*점[^.?!]{0,64}?사이\s*(?:의\s*)?거리/g;

/** D-100(3). Follow the printed calculation, including a condition or
 * alternate method in the solution. A coordinate boundary, intercept, data
 * reading, or number-line distance by itself does not construct a metric. */
export function coordinateGeometryViolation(item: PrintedItem) {
  const clean = (text: string) =>
    normalizeTaskText(text)
      .replace(/\\(?:mathrm|text|textnormal|textrm)\{([^{}]*)\}/g, "$1")
      .replaceAll("$", "");
  const question = clean([item.question, ...item.choices].join("\n"));
  const solution = clean(item.solution);
  const text = question + "\n" + solution;
  const pointContext = /두\s*점|꼭짓점|끝점|양\s*끝|지나는|좌표/.test(text);
  if (
    !plane.test(text) &&
    !(pointContext && barePoint.test(text)) &&
    item.figureKind !== "linearGraph"
  )
    return;
  const geometry = figure.test(text);
  const areaOnAxes =
    geometry || /그래프|절편|히스토그램|도수분포다각형/.test(text);
  const evidence = (part: string) => {
    const metric = part.replace(axisOnlyDistance, "");
    return (
      (areaOnAxes && areaOrPerimeter.test(metric)) ||
      distanceBetween.test(metric) ||
      distanceFrom.test(metric) ||
      segmentLength.test(metric) ||
      sumOfSquaresUnderRadical.test(metric) ||
      measuredFigure.test(metric) ||
      (geometry && lengthTarget.test(metric))
    );
  };
  const fields = [
    ...(evidence(question) ? ["발문·보기"] : []),
    ...(evidence(solution) ? ["풀이"] : []),
  ];
  return fields.length ? fields : undefined;
}
