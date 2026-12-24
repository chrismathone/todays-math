/**
 * **읽기만** — 에이와 지점(침산) 반에 보고서 진도로 자동 초안을 세운다면 «무엇이 서고, 담임이 보나»를 잰다.
 * 시험지 · 회차 행을 만들지 않는다(`planAutoDraft`).
 *
 *   npx tsx --conditions=react-server scripts/qa/report-autodraft/verify-branch-dryrun.ts [--day YYYY-MM-DD]
 *
 * 출제 계정은 `AUTO_DRAFT_OWNER_EMAIL`(운영 cron 과 같은 값). `AUTO_DRAFT_EYWA_CLASSES=all` 을 이 프로세스에만 켠다.
 *
 * ⚠️ 로컬에는 에이와에 연결 임대(60초)를 새로 묻는 키가 없다 — 연결 검사에서 **임대만** 빼고(켜짐 · 건강 · 활성 ·
 *    반 열림은 그대로) 잰다. 담임이 보는지도 같은 까닭으로 «권한 함수 실행» 대신 **그 판정의 재료**로 잰다:
 *    `accessibleClassesWhere` 는 담임에게 `class_membership` 이 있고(해지 · 기간 밖 아님) 그 칸에 `test:read` 가
 *    있는 반을 준다(`membershipAllows`) — 시험지 목록(`accessibleTestsWhere`)은 그 반 범위 그대로다.
 *    실제 실행은 운영에서 한 반으로 한 번 더 본다.
 */
process.env.AUTO_DRAFT_EYWA_CLASSES = "all";

import { db } from "@/lib/db";
import { membershipAllows } from "@/lib/eywa/relationPolicy";
import { resolveAutoDraftOwner } from "@/lib/tests/autoDraftOwner";
import { autoDraftClassAllowed } from "@/lib/tests/autoDraftScope";
import { planAutoDraft } from "@/lib/tests/runAutoDraft";

const argv = process.argv.slice(2);
const dayIdx = argv.indexOf("--day");
const day =
  dayIdx >= 0 && /^\d{4}-\d{2}-\d{2}$/.test(argv[dayIdx + 1] ?? "")
    ? argv[dayIdx + 1]!
    : "2026-12-23";

async function main() {
  const resolved = await resolveAutoDraftOwner();
  if (!resolved.ok) throw new Error(resolved.message);
  const owner = resolved.owner;
  const binding = await db.eywaBinding.findFirstOrThrow({
    where: { retiredAt: null },
  });
  const classes = await db.class.findMany({
    where: { eywaBindingId: binding.id, active: true },
    select: { id: true, name: true },
  });
  console.log(
    `기준일 ${day} · 출제 계정 관리자 ${owner.isAdmin} · 에이와 반 ${classes.length} · 연결 켜짐 ${binding.enabled} 건강 ${binding.healthy} ${binding.mode}`,
  );

  const { summary, planned } = await planAutoDraft({
    day,
    owner,
    classIds: classes.map((c) => c.id),
    // 임대만 뺀 연결 검사(위 ⚠️)
    bindingAllowed: async (cls) =>
      autoDraftClassAllowed(cls) &&
      cls.active !== false &&
      !(cls.closedAt && cls.closedAt.getTime() <= Date.now()) &&
      binding.enabled &&
      binding.healthy &&
      binding.mode === "active",
  });
  const reasons: Record<string, number> = {};
  for (const s of summary.skips) {
    const k = `${s.testType}/${s.reason}`;
    reasons[k] = (reasons[k] ?? 0) + 1;
  }
  console.log(
    `드라이런: 대상 ${summary.targets} · 세울 시험지 ${summary.created} · 건너뜀 ${summary.skipped}`,
    reasons,
  );

  const byClass = new Map<string, typeof planned>();
  for (const p of planned)
    byClass.set(p.classId, [...(byClass.get(p.classId) ?? []), p]);
  const names = new Map(classes.map((c) => [c.id, c.name]));

  let unseen = 0;
  for (const [classId, drafts] of byClass) {
    const members = await db.classMembership.findMany({
      where: { classId, revokedAt: null },
      select: {
        role: true,
        startsOn: true,
        endsOn: true,
        revokedAt: true,
        capabilities: true,
        user: { select: { name: true, deletedAt: true } },
      },
    });
    const seers = members.filter(
      (m) => !m.user.deletedAt && membershipAllows(m, "test:read"),
    );
    if (seers.length === 0) unseen += 1;
    const daily = drafts.filter((d) => d.testType === "daily").length;
    console.log(
      `  ${names.get(classId)} — 일일 ${daily} · 확인 ${drafts.length - daily} · 볼 수 있는 교사 ${
        seers.map((m) => `${m.user.name ?? "?"}(${m.role})`).join(", ") ||
        "없음"
      }`,
    );
  }
  console.log(`초안이 설 반 ${byClass.size} · 볼 교사가 없는 반 ${unseen}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
