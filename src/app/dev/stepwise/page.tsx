import { notFound } from "next/navigation";
import { connection } from "next/server";
import { StepwiseDemo } from "@/components/stepwise/StepwiseDemo";
import { devPageVisible } from "@/lib/devPageAccess";

/**
 * 단계별 풀이 고르기 — 시안 (2026-11-25). 학생에게는 아직 열지 않는다.
 *
 * 운영 빌드에 든다(2026-12-11 — 원장님이 SRS 에서 이 화면을 찾으셨다 · «개발 화면 바로가기»의 맨 위 줄).
 * 운영에서는 로그인한 최고관리자에게만 열린다 — 화면 가드는 로그인한 원장까지 보고, 그 앞의 관문
 * (`accountRouteAccess.ts`)이 로그인한 계정 가운데 최고관리자만 `/dev` 에 들인다. 학생 세션은 `user` 가 없어 여기서 404.
 * 자료를 읽지 않는다 — 문제는 엔진(`src/lib/stepwise/`)이 씨앗으로 짓고, 판 그림은 공개 그림이다.
 */
export default async function StepwiseDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  const params = await searchParams;
  const seed = Number(typeof params.seed === "string" ? params.seed : NaN);
  return (
    <StepwiseDemo initialSeed={Number.isInteger(seed) ? seed : 20261125} />
  );
}
