import {
  PRODUCTION_JOB_PREFIX,
  type ProductionEntry,
  type ProductionList,
  type ProductionRow,
} from "@/contracts/conceptProduction.contract";
import type { AdminLectureRowLike } from "./adminBoard";
import { checkPublish } from "./publishGate";
import { planRegistration, type PlannedDraft } from "./registerPlan";
import { digest } from "./productionSignature";
import { mismatch } from "./unitStatus";

export type ProductionUnit = {
  id: string;
  grade: string;
  chapter: string;
  section: string;
  problemCodePrefix: string;
};
type Target = {
  unitId: string;
  draft: PlannedDraft;
  videoSha256: string;
  existing: AdminLectureRowLike | null;
};
type Plan = { rows: ProductionRow[]; targets: Map<string, Target> };

export const jobFor = (id: string) => PRODUCTION_JOB_PREFIX + id;
export const idFor = (job: string | null) =>
  job?.startsWith(PRODUCTION_JOB_PREFIX)
    ? job.slice(PRODUCTION_JOB_PREFIX.length)
    : null;

/** 제작 목록과 이미 등록한 강의가 같은 공개 범위만 허용한다. 주소가 없는 초안은 따로 판정한다. */
export function uploadPrivacyIssue(entry: ProductionEntry): string | null {
  return entry.upload && entry.upload.privacyStatus !== "unlisted"
    ? "일부 공개 확인 필요"
    : null;
}

/** 입력에서 정한 초를 등록 CLI와 같은 파서로 넘긴다. 원본 영상의 길이는 전송 도구가 확인한다. */
function sourceOf(e: ProductionEntry) {
  return {
    source: e.lectureId,
    raw: JSON.stringify({
      jobId: jobFor(e.lectureId),
      unitCode: e.unitCode,
      lessonTitle: e.title,
      totalFrames: e.seconds,
      fps: 1,
      video_url: e.upload?.url ?? null,
      disclosure: e.disclosure,
    }),
  };
}

/** 등록과 주소 보충의 유일한 판정. 미리 보기·쓰기 모두 이 결과에서 고른 항목만 쓴다. */
export function planProduction(
  list: ProductionList,
  units: ProductionUnit[],
  existing: AdminLectureRowLike[],
  anchors: Record<string, string>,
): Plan {
  const byCode = new Map(units.map((u) => [u.problemCodePrefix, u]));
  const labels = new Map(
    units.map((u) => [u.problemCodePrefix, u.grade + " · " + u.section]),
  );
  const byJob = new Map(existing.map((e) => [e.sourceJobId, e]));
  const taken = new Set(existing.map((e) => e.videoUrl).filter(Boolean));
  const seen = new Set<string>(),
    duplicates = new Set<string>();
  for (const e of list.entries) {
    if (!e.upload) continue;
    if (seen.has(e.upload.url)) duplicates.add(e.upload.url);
    seen.add(e.upload.url);
  }
  const targets = new Map<string, Target>();
  const rows = list.entries.map((e): ProductionRow => {
    const unit = byCode.get(e.unitCode);
    const old = byJob.get(jobFor(e.lectureId)) ?? null;
    const address = e.upload?.url ?? null;
    const row = (
      action: ProductionRow["action"],
      reason: string,
      warnings: string[] = [],
    ): ProductionRow => ({
      lectureId: e.lectureId,
      unitCode: e.unitCode,
      title: e.title,
      seconds: e.seconds,
      grade: unit?.grade ?? "",
      chapter: unit?.chapter ?? "",
      section: unit?.section ?? "",
      videoUrl: action === "mismatch" || action === "blocked" ? null : address,
      privacy: e.upload?.privacyStatus ?? null,
      status: old?.status ?? null,
      action,
      reason,
      ready: action === "create" || action === "attach",
      warnings,
    });
    if (
      mismatch(e) ||
      (old?.videoUrl && old.videoUrl !== address) ||
      (old && anchors[old.id] && anchors[old.id] !== e.videoSha256)
    )
      return row("mismatch", "영상 불일치");
    const privacyIssue = uploadPrivacyIssue(e);
    if (privacyIssue) return row("blocked", privacyIssue);
    if (!unit) return row("blocked", "차시 확인 필요");
    // 같은 주소의 다른 업로드가 비공개일 수 있다. 기등록 행도 주소를 노출하지 않는다.
    if (address && duplicates.has(address))
      return row("blocked", "같은 영상 주소 있음");
    if (old?.status === "published") return row("skip", "이미 게시");
    if (old?.status === "archived") return row("skip", "내림 유지");
    if (old?.videoUrl) return row("skip", "주소 연결 완료");
    if (old && !address) return row("skip", "기존 초안 유지");
    if (address && taken.has(address))
      return row("blocked", "같은 영상 주소 있음");
    // 같은 작업 이름만으로 빈 주소를 채울 수 없다. 직접 만든 초안과 제작 판의 연결이 남아 있어야 한다.
    if (
      old &&
      (old.unitId !== unit.id ||
        old.title !== e.title ||
        old.seconds !== e.seconds ||
        old.disclosure !== e.disclosure ||
        anchors[old.id] !== e.videoSha256)
    ) {
      return row("blocked", "기존 초안의 제작본 확인 필요");
    }
    const proposal = planRegistration({
      sources: [sourceOf(e)],
      units: labels,
      existing: old ? existing.filter((prev) => prev.id !== old.id) : existing,
    });
    if (!proposal.ok) return row("blocked", proposal.message);
    const step = proposal.steps[0]!;
    if (step.kind !== "create")
      return row("blocked", step.kind === "fail" ? step.reason : "이미 등록");
    const gate = checkPublish({
      ...step.draft,
      reviewedAt: old?.reviewedAt ?? null,
    });
    const blockers = gate.blockers.filter(
      (b) => address || b.code !== "video_missing",
    );
    if (blockers.length)
      return row("blocked", blockers.map((b) => b.message).join(" "));
    targets.set(e.lectureId, {
      unitId: unit.id,
      draft: step.draft,
      existing: old,
      videoSha256: e.videoSha256,
    });
    if (!address) return row("draft", "초안만 가능");
    return row(
      old ? "attach" : "create",
      old ? "초안에 주소 연결" : "새로 등록",
      gate.warnings.map((w) => w.message),
    );
  });
  return { rows, targets };
}

export function selectBatch(plan: Plan, ids: string[]) {
  const wanted = new Set(ids);
  if (!wanted.size || wanted.size !== ids.length) return null;
  const rows = plan.rows.filter(
    (r) => wanted.has(r.lectureId) && plan.targets.has(r.lectureId),
  );
  if (rows.length !== ids.length) return null;
  const targets = rows.map((r) => plan.targets.get(r.lectureId)!);
  return { rows, targets, planId: digest({ rows, targets }) };
}
