export {
  advanced,
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
  signed,
} from "../m2Bridge/common";

export const inequalities = "부등식";
export const averages = "일차부등식의 활용(수, 평균, 정가)";
export const salinity = "일차부등식의 활용(농도)";
export const systems = "여러 가지 연립방정식의 풀이";
export const special = "해가 특수한 연립방정식";
export const mixtures = "연립방정식의 활용(농도, 비율, 합금)";

export const less = (closed: boolean) => (closed ? "\\le " : "<");
export const grams = (n: number | string) => `$${n}\\,\\mathrm{g}$`;
export const percent = (n: number | string) => `$${n}\\%$`;
