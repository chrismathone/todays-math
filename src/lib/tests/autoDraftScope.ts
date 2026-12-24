import type { Class, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { refreshManagedBinding } from "@/lib/eywa/managedAccounts";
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
  let binding = await client.eywaBinding.findUnique({
    where: { id: cls.eywaBindingId },
  });
  // 🔴 연결 임대는 60초다(`LEASE_MS`) — 동기화할 때만 늘어나 아침 회차 때는 거의 늘 끝나 있다. 다른 권한 검사
  //    (`studentClassIds` 등)처럼 끝났으면 에이와에 새로 묻는다. 트랜잭션 안(client ≠ db)에서는 묻지 않는다 —
  //    갱신은 연결 행을 잠그는 제 트랜잭션을 연다. 회차는 출제 직전에 트랜잭션 밖에서 이것을 먼저 부른다.
  if (
    client === db &&
    binding &&
    !binding.retiredAt &&
    (!binding.leaseExpiresAt || binding.leaseExpiresAt.getTime() <= Date.now())
  ) {
    try {
      await refreshManagedBinding(binding.id);
    } catch {
      return false;
    }
    binding = await db.eywaBinding.findUnique({ where: { id: binding.id } });
  }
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
