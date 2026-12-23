import { after } from "next/server";
import { db } from "@/lib/db";
import { bindingConfigs, sourceRequest } from "./managedTransport";

export const RESULTS_WAKE_PATH =
  "/api/integrations/todays-math/v2/results-wake";

/**
 * 채점을 저장한 뒤 에이와에 «결과가 바뀌었으니 가져가라»는 신호를 보낸다(2026-10-17 · 원장님 «섞는 방식»).
 * 신호에는 내용이 없다 — 에이와가 서명된 결과 피드(`/api/integrations/eywa/v2/results`)로 직접 끌어간다.
 *
 * 🔴 응답이 나간 뒤(`after`)에 보내고 실패는 삼킨다 — 신호가 늦거나 빠져도 채점 저장은 그대로이고,
 *    에이와의 1시간 안전망 cron 이 같은 결과를 가져간다. 연결 없는 반 · 예측 문제지는 보내지 않는다.
 */
export function wakeEywaResults(testId: string): void {
  wake(async () => {
    const test = await db.test.findUnique({
      where: { id: testId },
      select: {
        predictionRunId: true,
        class: { select: { eywaBindingId: true } },
      },
    });
    return test && !test.predictionRunId ? test.class?.eywaBindingId : null;
  });
}

/**
 * 영어 지문 과제를 학생이 냈거나 교사가 판정을 저장한 뒤 — 같은 신호를 그 학생의 연결로 보낸다. 신호에는 연결 번호뿐이라
 * 무엇이 바뀌었는지는 에이와가 결과 피드(`/v2/results` · `/v2/english-results`)의 지문을 견줘서 안다.
 * 🔴 여기서 영어 모듈을 부르지 않는다 — 수학 채점 라우트가 이 파일을 읽는다(영어 울타리).
 */
export function wakeEywaStudentResults(studentId: string): void {
  wake(
    async () =>
      (
        await db.student.findUnique({
          where: { id: studentId },
          select: { eywaBindingId: true },
        })
      )?.eywaBindingId,
  );
}

/**
 * 영어 지문 과제를 취소한 뒤 — 과제의 지점에 이어진 연결로 같은 신호를 보낸다(연결은 지점마다 하나다). 받은 학생 하나를 골라 보내면
 * 그 학생이 에이와에 없는 학생일 때 신호가 가지 않는다.
 * 끊겼거나(`retiredAt`) 꺼졌거나 아직 시험 중(`mode`)인 연결에는 보내지 않는다. 상태 확인의 만료(`leaseExpiresAt` · `healthy`)는
 * 보지 않는다 — 에이와가 결과를 가져갈 때 `requireActiveBinding` 이 새로 확인하고, 여기서 막으면 한동안 조용했던 지점의 신호가 빠진다.
 */
export function wakeEywaBranchResults(branchId: string): void {
  wake(async () => {
    const binding = await db.eywaBinding.findUnique({
      where: { targetBranchId: branchId },
      select: { id: true, retiredAt: true, enabled: true, mode: true },
    });
    return binding &&
      !binding.retiredAt &&
      binding.enabled &&
      binding.mode === "active"
      ? binding.id
      : null;
  });
}

/**
 * 영어 듣기 과제를 취소한 뒤 — 받은 학생들의 연결마다 같은 신호를 한 번씩 보낸다. 듣기 과제의 지점 칸은 **낸 교사의** 지점이라
 * (다른 지점의 서비스 관리자가 이 지점 반에 낼 수 있다) `wakeEywaBranchResults` 로는 받은 쪽에 안 갈 수 있다.
 * 학생 목록은 부르는 쪽이 함수로 준다 — 응답이 나간 뒤에 읽고, 여기서는 영어 표를 모른다.
 */
export function wakeEywaStudentsResults(
  findStudentIds: () => Promise<readonly string[]>,
): void {
  wake(async () => {
    const students = await db.student.findMany({
      where: { id: { in: [...(await findStudentIds())] } },
      select: { eywaBindingId: true },
    });
    return students.map((s) => s.eywaBindingId);
  });
}

type Found = string | null | undefined;
type FindBinding = () => Promise<Found | Found[]>;

function wake(find: FindBinding): void {
  try {
    after(() => send(find));
  } catch {
    // 요청 밖(시험 · 스크립트)에서 불리면 `after` 가 던진다 — 신호는 덤이라 조용히 건너뛴다.
  }
}

async function send(find: FindBinding): Promise<void> {
  try {
    for (const bindingId of new Set([await find()].flat()))
      if (bindingId) await sendTo(bindingId);
  } catch {
    // 누구에게 보낼지 못 찾았다 — 아래와 같은 까닭으로 삼킨다.
  }
}

async function sendTo(bindingId: string): Promise<void> {
  try {
    const config = bindingConfigs(bindingId).find(
      (c) => c.bindingId === bindingId,
    );
    if (!config) return;
    await sourceRequest(config, "control", RESULTS_WAKE_PATH, { bindingId });
  } catch {
    // 안전망 cron 이 있다 — 채점 화면에 오류를 내지 않는다.
  }
}
