/**
 * 오늘 영어 — 학생 «내 학습»의 지문 풀이 쪽(원장님 2026-12-24 «내 학습에서도 영어 듣기와 지문 풀이 학습을 볼 수 있나?»).
 *
 * 🔴 문항별 정오 · 정답 · 문항 번호를 싣는 칸은 없다 — 유형마다 센 수뿐이고, 정답이 열린 과제에서만 센다.
 */
import { z } from "zod";

const count = z.number().int().min(0);
const percent = z.number().int().min(0).max(100);

const areaShape = {
  /** 한 갈래 안에서 하나뿐이다 */
  label: z.string().min(1),
  /** 푼 문항 · 그 가운데 처음 풀었을 때 맞힌 문항 */
  done: count,
  firstTry: count,
  rate: percent,
};

export const englishReadingAnalysisSchema = z.strictObject({
  /** 한 번이라도 제출한 과제 */
  tasks: count,
  /** 과제마다 가장 높은 점수의 평균 — 낸 과제가 없으면 null */
  best: percent.nullable(),
  /** 정답이 열렸고 판정이 끝난 문항 — 같은 과제의 문항은 몇 번을 다시 풀어도 하나다 */
  done: count,
  firstTry: count,
  rate: percent.nullable(),
  /** 선생님 확인을 기다려 아직 세지 않은 문항 */
  pending: count,
  /** 정답이 아직 열리지 않아 세지 않은 과제 */
  hidden: count,
  /** 잘하는 · 더 연습할 유형을 고르는 하한(문항) */
  minCount: z.number().int().min(1),
  strengths: z.array(z.strictObject(areaShape)),
  weaknesses: z.array(z.strictObject(areaShape)),
  groups: z.array(
    z.strictObject({
      axis: z.enum(["type", "answer"]),
      title: z.string().min(1),
      rows: z.array(z.strictObject(areaShape)).min(1),
    }),
  ),
});
export type EnglishReadingAnalysis = z.infer<
  typeof englishReadingAnalysisSchema
>;
