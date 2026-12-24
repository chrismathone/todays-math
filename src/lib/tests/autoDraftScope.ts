import type { Class, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { EYWA_SYNC_CLASSES } from "@/lib/eywa/syncScope";

// Deliberately NOT scopedClassIds(): import overrides must never expand automatic generation.
const approved = new Set(EYWA_SYNC_CLASSES.map((c) => c.eywaClassId));

/**
 * `AUTO_DRAFT_EYWA_CLASSES=all` — 손 목록 밖의 eywa 반도 자동 출제에 연다(2026-12-24 · 침산 보고서 진도).
 * 그래도 아래 `autoDraftBindingAllowed` 의 연결 검사(켜짐 · 건강 · 임대 유효)는 그대로 지난다 —
 * eywa 쪽에서 «오늘 수학 연결»을 끈 학원의 반은 열리지 않는다. 값이 없으면 지금처럼 손 목록만.
 */
const allEywaClasses = () =>
  (process.env.AUTO_DRAFT_EYWA_CLASSES ?? "").trim() === "all";

export function autoDraftClassAllowed(
  cls: Pick<Class, "eywaClassId">,
): boolean {
  return !cls.eywaClassId || allEywaClasses() || approved.has(cls.eywaClassId);
}

export async function autoDraftBindingAllowed(
  cls: Pick<Class, "eywaClassId" | "eywaBindingId"> &
    Partial<Pick<Class, "active" | "closedAt">>,
  client: Pick<Prisma.TransactionClient, "eywaBinding"> = db,
): Promise<boolean> {
  if (!autoDraftClassAllowed(cls)) return false;
  if (
    cls.active === false ||
    (cls.closedAt && cls.closedAt.getTime() <= Date.now())
  )
    return false;
  if (!cls.eywaBindingId) return true;
  const binding = await client.eywaBinding.findUnique({
    where: { id: cls.eywaBindingId },
  });
  return (
    !!binding &&
    binding.enabled &&
    binding.healthy &&
    binding.mode === "active" &&
    !binding.retiredAt &&
    !!binding.leaseExpiresAt &&
    binding.leaseExpiresAt.getTime() > Date.now()
  );
}
